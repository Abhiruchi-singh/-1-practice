const { v4: uuidv4 } = require('uuid');
const { withTransaction } = require('../../infrastructure/database/transaction-manager');
const AppError = require('../../common/errors/app-error');
const designStudioRepository = require('./design-studio.repository');
const authRepository = require('../auth/auth.repository');
const { graph } = require('./design-studio.graph');

const generate = async (payload, currentUser, meta) => {
  const threadUuid = uuidv4();
  
  const result = await withTransaction(async (connection) => {
    let businessProfileId = payload.business_profile_id;
    let pillars = null;
    if (businessProfileId) {
      pillars = await designStudioRepository.getPillarsByBusiness(businessProfileId, connection);
    }
    
    if (!pillars || Number(pillars.tenant_id) !== Number(currentUser.tenantId)) {
      // Fallback: Check if this tenant already has a business profile
      const existingId = await designStudioRepository.getBusinessProfileIdByTenant(currentUser.tenantId, connection);
      if (existingId) {
        businessProfileId = existingId;
        pillars = await designStudioRepository.getPillarsByBusiness(businessProfileId, connection);
      } else {
        // Auto-create a brand new blank profile for the tenant
        const newProfile = await designStudioRepository.upsertBusinessProfile(
          {
            tenantId: currentUser.tenantId
          },
          connection
        );
        pillars = newProfile;
        businessProfileId = newProfile.business_profile_id || newProfile.id;
      }
    }

    if (Number(pillars.tenant_id) !== Number(currentUser.tenantId)) {
      throw new AppError('Access denied.', 403, '06');
    }

    const thread = await designStudioRepository.createThread(
      {
        uuid: threadUuid,
        tenantId: currentUser.tenantId,
        businessProfileId,
        scenarioType: payload.input_type,
        userInput: {
          raw_text: payload.raw_text,
          image_url: payload.image_url,
          channel: payload.channel
        }
      },
      connection
    );

    await authRepository.insertAuditLog(
      {
        tenantId: currentUser.tenantId,
        userId: currentUser.userId,
        eventName: 'design_studio.thread_created',
        entityType: 'DS_THREAD',
        entityId: String(thread.id),
        payloadJson: payload,
        ipAddress: meta.ipAddress
      },
      connection
    );

    return { thread, pillars, businessProfileId };
  });

  // Construct LangGraph initial state object
  const initialState = {
    thread_uuid: threadUuid,
    tenant_id: currentUser.tenantId,
    business_profile_id: result.businessProfileId,
    input_type: payload.input_type,
    user_input: {
      raw_text: payload.raw_text,
      image_url: payload.image_url,
      channel: payload.channel
    },
    pillars: result.pillars,
    status: 'pending',
    retry_count: 0,
    start_time: Date.now()
  };

  // Run LangGraph asynchronously in background
  graph.invoke(initialState, { configurable: { thread_id: threadUuid } })
    .then((finalState) => {
      console.log('[LangGraph invoke completed for thread]:', threadUuid, 'Final status:', finalState.status);
    })
    .catch(async (err) => {
      console.error('[LangGraph invoke failed for thread]:', threadUuid, err);
      await designStudioRepository.updateThreadStatus(threadUuid, 'failed', err.message);
    });

  return {
    threadUuid,
    status: 'pending'
  };
};

const getStatus = async (threadUuid, currentUser) => {
  const thread = await designStudioRepository.getThreadByUuid(threadUuid);
  if (!thread) {
    throw new AppError('Thread not found.', 404, '01');
  }

  // Multi-tenant isolation check
  if (Number(thread.tenant_id) !== Number(currentUser.tenantId)) {
    throw new AppError('Access denied.', 403, '06');
  }

  const clarifyingQuestions = typeof thread.clarifying_questions === 'string'
    ? JSON.parse(thread.clarifying_questions)
    : thread.clarifying_questions;
    
  const composedTemplate = typeof thread.composed_template === 'string'
    ? JSON.parse(thread.composed_template)
    : thread.composed_template;

  return {
    threadUuid: thread.uuid,
    status: thread.status,
    error_message: thread.error_message,
    clarifying_questions: clarifyingQuestions || null,
    composed_template: composedTemplate || null
  };
};

const resume = async (threadUuid, payload, currentUser, meta) => {
  const { answers } = payload;

  const result = await withTransaction(async (connection) => {
    const thread = await designStudioRepository.getThreadByUuid(threadUuid, connection);
    if (!thread) {
      throw new AppError('Thread not found.', 404, '01');
    }

    if (Number(thread.tenant_id) !== Number(currentUser.tenantId)) {
      throw new AppError('Access denied.', 403, '06');
    }

    if (thread.status !== 'clarifying') {
      throw new AppError('Thread is not in clarifying state.', 409, '01');
    }

    // Save answers and transition status to generating
    const questions = typeof thread.clarifying_questions === 'string'
      ? JSON.parse(thread.clarifying_questions)
      : thread.clarifying_questions;

    await designStudioRepository.saveClarification(
      threadUuid,
      questions,
      answers,
      connection
    );

    await designStudioRepository.updateThreadStatus(threadUuid, 'generating', null, connection);

    await authRepository.insertAuditLog(
      {
        tenantId: currentUser.tenantId,
        userId: currentUser.userId,
        eventName: 'design_studio.thread_resumed',
        entityType: 'DS_THREAD',
        entityId: String(thread.id),
        payloadJson: { answers },
        ipAddress: meta.ipAddress
      },
      connection
    );

    return thread;
  });

  // Resume LangGraph execution by invoking with updated state inputs
  graph.invoke(
    {
      clarification_answers: answers,
      status: 'generating',
      start_time: Date.now()
    },
    { configurable: { thread_id: threadUuid } }
  )
    .then((finalState) => {
      console.log('[LangGraph resume completed for thread]:', threadUuid, 'Final status:', finalState.status);
    })
    .catch(async (err) => {
      console.error('[LangGraph resume failed for thread]:', threadUuid, err);
      await designStudioRepository.updateThreadStatus(threadUuid, 'failed', err.message);
    });

  return {
    threadUuid,
    status: 'generating'
  };
};

const retry = async (threadUuid, payload, currentUser, meta) => {
  const { aspect, feedback, specific_changes } = payload;

  const result = await withTransaction(async (connection) => {
    const thread = await designStudioRepository.getThreadByUuid(threadUuid, connection);
    if (!thread) {
      throw new AppError('Thread not found.', 404, '01');
    }

    if (Number(thread.tenant_id) !== Number(currentUser.tenantId)) {
      throw new AppError('Access denied.', 403, '06');
    }

    if (thread.status !== 'review' && thread.status !== 'failed') {
      throw new AppError('Thread must be in review or failed state to retry.', 409, '01');
    }

    const currentRetryCount = await designStudioRepository.incrementRetryCount(threadUuid, connection);
    if (currentRetryCount > 5) {
      throw new AppError('Maximum retry limit of 5 exceeded.', 400, '01');
    }

    await designStudioRepository.updateThreadStatus(threadUuid, 'generating', null, connection);

    await authRepository.insertAuditLog(
      {
        tenantId: currentUser.tenantId,
        userId: currentUser.userId,
        eventName: 'design_studio.thread_retried',
        entityType: 'DS_THREAD',
        entityId: String(thread.id),
        payloadJson: payload,
        ipAddress: meta.ipAddress
      },
      connection
    );

    return { thread, currentRetryCount };
  });

  // Retry LangGraph execution by sending feedback inputs
  graph.invoke(
    {
      retry_feedback: { aspect, feedback, specific_changes },
      status: 'generating',
      retry_count: result.currentRetryCount,
      start_time: Date.now()
    },
    { configurable: { thread_id: threadUuid } }
  )
    .then((finalState) => {
      console.log('[LangGraph retry completed for thread]:', threadUuid, 'Final status:', finalState.status);
    })
    .catch(async (err) => {
      console.error('[LangGraph retry failed for thread]:', threadUuid, err);
      await designStudioRepository.updateThreadStatus(threadUuid, 'failed', err.message);
    });

  return {
    threadUuid,
    status: 'generating'
  };
};


const getPillars = async (businessProfileId, currentUser) => {
  const pillars = await designStudioRepository.getPillarsByBusiness(businessProfileId);
  if (!pillars) {
    throw new AppError('Business profile not found.', 404, '01');
  }

  if (Number(pillars.tenant_id) !== Number(currentUser.tenantId)) {
    throw new AppError('Access denied.', 403, '06');
  }

  return pillars;
};

const upsertPillars = async (businessProfileId, payload, currentUser, meta) => {
  const result = await withTransaction(async (connection) => {
    const existingPillars = await designStudioRepository.getPillarsByBusiness(businessProfileId, connection);
    if (existingPillars && Number(existingPillars.tenant_id) !== Number(currentUser.tenantId)) {
      throw new AppError('Access denied.', 403, '06');
    }

    const updatedPillars = await designStudioRepository.upsertBusinessProfile(
      {
        ...payload,
        tenantId: currentUser.tenantId
      },
      connection
    );

    await authRepository.insertAuditLog(
      {
        tenantId: currentUser.tenantId,
        userId: currentUser.userId,
        eventName: 'design_studio.pillars_upserted',
        entityType: 'DS_PILLARS',
        entityId: String(businessProfileId),
        payloadJson: payload,
        ipAddress: meta.ipAddress
      },
      connection
    );

    return updatedPillars;
  });

  return result;
};

const listThreads = async (tenantId, page = 1, limit = 10) => {
  const offset = (page - 1) * limit;
  return designStudioRepository.listThreadsByTenant(tenantId, limit, offset);
};

const getTemplate = async (threadUuid, currentUser) => {
  const thread = await designStudioRepository.getThreadByUuid(threadUuid);
  if (!thread) {
    throw new AppError('Thread not found.', 404, '01');
  }

  if (Number(thread.tenant_id) !== Number(currentUser.tenantId)) {
    throw new AppError('Access denied.', 403, '06');
  }

  const composedTemplate = typeof thread.composed_template === 'string'
    ? JSON.parse(thread.composed_template)
    : thread.composed_template;

  return {
    composed_template: composedTemplate || null
  };
};

module.exports = {
  generate,
  getStatus,
  resume,
  retry,
  getPillars,
  upsertPillars,
  listThreads,
  getTemplate
};
