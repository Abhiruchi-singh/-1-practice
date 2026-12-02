const env = require('../../config/env');
const eventBus = require('./in-memory-event-bus');
const outboxRepository = require('./outbox.repository');

const dispatchPendingEvents = async () => {
  try {
    const events = await outboxRepository.fetchPendingEvents(env.outboxBatchSize);

    for (const event of events) {
      try {
        await eventBus.publish({
          eventId: event.event_id,
          eventName: event.event_name,
          eventVersion: event.event_version,
          tenantId: event.tenant_id,
          aggregateType: event.aggregate_type,
          aggregateId: event.aggregate_id,
          payload: JSON.parse(event.payload_json || '{}'),
          headers: JSON.parse(event.headers_json || '{}'),
          occurredAt: event.created_at
        });

        await outboxRepository.markEventProcessed(event.id);
      } catch (error) {
        await outboxRepository.markEventFailed(event.id, error.message);
      }
    }
  } catch (error) {
    console.error('Outbox dispatcher failed', error.message);
  }
};

const startOutboxDispatcher = () => {
  setInterval(dispatchPendingEvents, env.outboxPollIntervalMs);
};

module.exports = {
  startOutboxDispatcher,
  dispatchPendingEvents
};
