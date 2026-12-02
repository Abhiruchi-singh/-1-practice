/**
 * Campaign Draft Service (Task #46)
 * Handles auto-save, retrieval, listing, deletion, and cleanup of Campaign Wizard drafts
 * with strict multi-tenant isolation, safe JSON parsing, and dual response envelopes.
 */

const db = require('../../../../config/db');

function safeJsonParse(data) {
    if (typeof data === 'object' && data !== null) return data;
    if (typeof data !== 'string') return {};
    try {
        let parsed = JSON.parse(data);
        // Handle double-encoded JSON strings
        if (typeof parsed === 'string') {
            try {
                parsed = JSON.parse(parsed);
            } catch (_) {}
        }
        return (typeof parsed === 'object' && parsed !== null) ? parsed : {};
    } catch (_) {
        return {};
    }
}

/**
 * Sanitizes and normalizes draft ID inputs. Handles integers, numeric strings, and prefixed IDs (e.g. "draft_113").
 */
function parseDraftId(id) {
    if (id === null || id === undefined || id === '') return null;
    if (typeof id === 'number' && Number.isFinite(id) && id > 0) return Math.floor(id);
    if (typeof id === 'string') {
        const clean = id.trim().replace(/^draft_/i, '');
        const parsed = parseInt(clean, 10);
        return (!isNaN(parsed) && parsed > 0) ? parsed : null;
    }
    return null;
}

const campaignDraftService = {
    parseDraftId,
    safeJsonParse,

    /**
     * Save or update a campaign wizard draft.
     * Returns full draft object with { id, draftId, campaignName, currentStep, templateId, templateName, draftPayload, updatedAt }.
     */
    async saveDraft(userId, tenantId, draftData, currentStep = 1, draftId = null) {
        if (!userId) {
            return {
                status: false,
                code: 'VALIDATION_ERROR',
                message: 'userId is required',
                responseCode: '01',
                responseMessage: 'userId is required',
                data: null
            };
        }

        let serializedData = '{}';
        if (typeof draftData === 'object' && draftData !== null) {
            serializedData = JSON.stringify(draftData);
        } else if (typeof draftData === 'string' && draftData.trim()) {
            serializedData = draftData.trim();
        }

        const step = Number(currentStep) || 1;
        const uid = String(userId);
        const tid = tenantId ? String(tenantId) : uid;
        const parsedPayload = safeJsonParse(serializedData);

        try {
            let finalDraftId = null;
            let isUpdate = false;
            const targetId = parseDraftId(draftId);

            if (draftId !== null && draftId !== undefined && draftId !== '' && !targetId) {
                return {
                    status: false,
                    code: 'NOT_FOUND',
                    message: `Draft #${draftId} not found`,
                    responseCode: '04',
                    responseMessage: `Draft #${draftId} not found`,
                    data: null
                };
            }

            if (targetId && targetId > 0) {
                const [existing] = await db.query(
                    `SELECT id, user_id, tenant_id FROM aks_campaign_drafts WHERE id = ?`,
                    [targetId]
                );

                if (!existing || existing.length === 0) {
                    return {
                        status: false,
                        code: 'NOT_FOUND',
                        message: `Draft #${targetId} not found`,
                        responseCode: '04',
                        responseMessage: `Draft #${targetId} not found`,
                        data: null
                    };
                }

                const existingRow = existing[0];
                const rowUid = String(existingRow.user_id);
                const rowTid = existingRow.tenant_id ? String(existingRow.tenant_id) : rowUid;
                const isAuthorized = (rowUid === uid || rowTid === tid || rowUid === tid || rowTid === uid);

                if (!isAuthorized) {
                    return {
                        status: false,
                        code: 'NOT_FOUND',
                        message: `Draft #${targetId} not found or unauthorized`,
                        responseCode: '04',
                        responseMessage: `Draft #${targetId} not found or unauthorized`,
                        data: null
                    };
                }

                await db.query(
                    `UPDATE aks_campaign_drafts
                        SET draft_data = ?,
                            current_step = ?,
                            status = 'ACTIVE',
                            updated_at = NOW()
                      WHERE id = ? AND (user_id = ? OR tenant_id = ? OR user_id = ? OR tenant_id = ?)`,
                    [serializedData, step, targetId, uid, tid, tid, uid]
                );

                finalDraftId = targetId;
                isUpdate = true;
            } else {
                const [insertRes] = await db.query(
                    `INSERT INTO aks_campaign_drafts (
                        user_id, tenant_id, draft_data, current_step, status, created_at, updated_at
                    ) VALUES (?, ?, ?, ?, 'ACTIVE', NOW(), NOW())`,
                    [uid, tid, serializedData, step]
                );
                finalDraftId = insertRes.insertId;
                isUpdate = false;
            }

            const cName = parsedPayload.campaignName || parsedPayload.campaign_name || parsedPayload.name || `Draft #${finalDraftId}`;
            const tId = parsedPayload.templateId || parsedPayload.template_id || parsedPayload.template || null;
            const tName = parsedPayload.templateName || parsedPayload.template_name || parsedPayload.template || null;
            const updatedAt = new Date().toISOString();

            const returnDraft = {
                id: finalDraftId,
                draftId: finalDraftId,
                userId: uid,
                tenantId: tid,
                campaignName: cName,
                campaign_name: cName,
                currentStep: step,
                current_step: step,
                templateId: tId,
                template_id: tId,
                templateName: tName,
                template_name: tName,
                draftPayload: parsedPayload,
                draftData: parsedPayload,
                status: 'ACTIVE',
                updatedAt,
                updated_at: updatedAt
            };

            return {
                status: true,
                code: isUpdate ? 'UPDATED' : 'CREATED',
                message: isUpdate ? 'Draft updated successfully' : 'Draft saved successfully',
                responseCode: '00',
                responseMessage: isUpdate ? 'Draft updated successfully' : 'Draft saved successfully',
                id: finalDraftId,
                draftId: finalDraftId,
                currentStep: step,
                campaignName: cName,
                templateId: tId,
                templateName: tName,
                draftPayload: parsedPayload,
                draftData: parsedPayload,
                updatedAt,
                draft: returnDraft,
                data: returnDraft
            };
        } catch (err) {
            console.error('[campaignDraftService.saveDraft] Error:', err.message);
            return {
                status: false,
                code: 'SERVER_ERROR',
                message: err.message,
                responseCode: '01',
                responseMessage: err.message,
                data: null
            };
        }
    },

    /**
     * Get a specific draft by ID, or the most recent draft for the user.
     * Returns dual envelope with draft and data pointing to the full draft object.
     */
    async getDraft(userId, tenantId, draftId = null) {
        if (!userId) {
            return {
                status: false,
                code: 'VALIDATION_ERROR',
                message: 'userId is required',
                responseCode: '01',
                responseMessage: 'userId is required',
                draft: null,
                data: null
            };
        }

        const uid = String(userId);
        const tid = tenantId ? String(tenantId) : uid;

        try {
            let query = `
                SELECT id, user_id, tenant_id, draft_data, current_step, status, created_at, updated_at
                  FROM aks_campaign_drafts
                 WHERE (user_id = ? OR tenant_id = ? OR user_id = ? OR tenant_id = ?)
                   AND status = 'ACTIVE'
            `;
            const params = [uid, tid, tid, uid];

            const cleanDraftId = parseDraftId(draftId);
            if (draftId !== null && draftId !== undefined && draftId !== '' && !cleanDraftId) {
                return {
                    status: false,
                    code: 'NOT_FOUND',
                    message: 'No draft found',
                    responseCode: '04',
                    responseMessage: 'No draft found',
                    draft: null,
                    data: null
                };
            }

            if (cleanDraftId && cleanDraftId > 0) {
                query += ` AND id = ? LIMIT 1`;
                params.push(cleanDraftId);
            } else {
                query += ` ORDER BY updated_at DESC LIMIT 1`;
            }

            const [rows] = await db.query(query, params);
            if (!rows || rows.length === 0) {
                return {
                    status: false,
                    code: 'NOT_FOUND',
                    message: 'No draft found',
                    responseCode: '04',
                    responseMessage: 'No draft found',
                    draft: null,
                    data: null
                };
            }

            const row = rows[0];
            const parsedPayload = safeJsonParse(row.draft_data);
            const cName = parsedPayload.campaignName || parsedPayload.campaign_name || parsedPayload.name || `Draft #${row.id}`;
            const tId = parsedPayload.templateId || parsedPayload.template_id || parsedPayload.template || null;
            const tName = parsedPayload.templateName || parsedPayload.template_name || parsedPayload.template || null;

            const draftObj = {
                id: row.id,
                draftId: row.id,
                userId: row.user_id,
                tenantId: row.tenant_id,
                currentStep: row.current_step,
                current_step: row.current_step,
                campaignName: cName,
                campaign_name: cName,
                templateId: tId,
                template_id: tId,
                templateName: tName,
                template_name: tName,
                draftPayload: parsedPayload,
                draftData: parsedPayload,
                status: row.status || 'ACTIVE',
                createdAt: row.created_at,
                created_at: row.created_at,
                updatedAt: row.updated_at,
                updated_at: row.updated_at
            };

            return {
                status: true,
                code: 'SUCCESS',
                responseCode: '00',
                responseMessage: 'Draft retrieved successfully',
                id: row.id,
                draftId: row.id,
                currentStep: row.current_step,
                campaignName: cName,
                templateId: tId,
                templateName: tName,
                draftPayload: parsedPayload,
                draftData: parsedPayload,
                updatedAt: row.updated_at,
                draft: draftObj,
                data: draftObj
            };
        } catch (err) {
            console.error('[campaignDraftService.getDraft] Error:', err.message);
            return {
                status: false,
                code: 'SERVER_ERROR',
                message: err.message,
                responseCode: '01',
                responseMessage: err.message,
                draft: null,
                data: null
            };
        }
    },

    /**
     * List all active drafts for this user/tenant with summary details and parsed draftData/draftPayload JSON.
     * Returns dual envelope with drafts and data array.
     */
    async listDrafts(userId, tenantId, options = {}) {
        if (!userId) {
            return {
                status: false,
                code: 'VALIDATION_ERROR',
                message: 'userId is required',
                responseCode: '01',
                responseMessage: 'userId is required',
                drafts: [],
                data: [],
                pagination: { page: 1, limit: 20, total: 0, totalPages: 0 }
            };
        }

        const uid = String(userId);
        const tid = tenantId ? String(tenantId) : uid;
        const page = Math.max(1, Number(options.page) || 1);
        const limit = Math.max(1, Math.min(100, Number(options.limit) || 20));
        const offset = (page - 1) * limit;

        try {
            const [countRows] = await db.query(
                `SELECT COUNT(*) AS total FROM aks_campaign_drafts WHERE (user_id = ? OR tenant_id = ? OR user_id = ? OR tenant_id = ?) AND status = 'ACTIVE'`,
                [uid, tid, tid, uid]
            );
            const total = countRows?.[0]?.total || 0;

            const [rows] = await db.query(
                `SELECT id, user_id, tenant_id, draft_data, current_step, status, created_at, updated_at
                   FROM aks_campaign_drafts
                  WHERE (user_id = ? OR tenant_id = ? OR user_id = ? OR tenant_id = ?)
                    AND status = 'ACTIVE'
                  ORDER BY updated_at DESC
                  LIMIT ? OFFSET ?`,
                [uid, tid, tid, uid, limit, offset]
            );

            const drafts = (rows || []).map(r => {
                const parsed = safeJsonParse(r.draft_data);
                const recipients = Array.isArray(parsed.selectedContacts)
                    ? parsed.selectedContacts
                    : (Array.isArray(parsed.members) ? parsed.members : []);
                const cName = parsed.name || parsed.campaignName || parsed.campaign_name || `Draft #${r.id}`;
                const tId = parsed.templateId || parsed.template_id || parsed.template || null;
                const tName = parsed.templateName || parsed.template_name || parsed.template || null;

                return {
                    id: r.id,
                    draftId: r.id,
                    campaignName: cName,
                    campaign_name: cName,
                    templateId: tId,
                    template_id: tId,
                    templateName: tName,
                    template_name: tName,
                    channel: parsed.channel || 'WHATSAPP',
                    currentStep: r.current_step,
                    current_step: r.current_step,
                    totalRecipients: recipients.length,
                    total_recipients: recipients.length,
                    draftData: parsed,
                    draftPayload: parsed,
                    status: r.status || 'ACTIVE',
                    createdAt: r.created_at,
                    created_at: r.created_at,
                    updatedAt: r.updated_at,
                    updated_at: r.updated_at
                };
            });

            return {
                status: true,
                code: 'SUCCESS',
                responseCode: '00',
                responseMessage: 'Drafts retrieved successfully',
                drafts,
                data: drafts,
                pagination: {
                    page,
                    limit,
                    total,
                    totalPages: Math.ceil(total / limit)
                }
            };
        } catch (err) {
            console.error('[campaignDraftService.listDrafts] Error:', err.message);
            return {
                status: false,
                code: 'SERVER_ERROR',
                message: err.message,
                responseCode: '01',
                responseMessage: err.message,
                drafts: [],
                data: [],
                pagination: { page, limit, total: 0, totalPages: 0 }
            };
        }
    },

    /**
     * Delete a single draft by ID.
     * Returns dual envelope with code: 'DELETED' and responseCode: '00', data: { draftId, deleted: true }.
     */
    async deleteDraft(userId, tenantId, draftId) {
        if (!userId || !draftId) {
            return {
                status: false,
                code: 'VALIDATION_ERROR',
                message: 'userId and draftId are required',
                responseCode: '01',
                responseMessage: 'userId and draftId are required',
                data: null
            };
        }

        const cleanDraftId = parseDraftId(draftId);
        if (!cleanDraftId) {
            return {
                status: false,
                code: 'NOT_FOUND',
                message: 'Draft not found or unauthorized',
                responseCode: '04',
                responseMessage: 'Draft not found or unauthorized',
                data: null
            };
        }

        const uid = String(userId);
        const tid = tenantId ? String(tenantId) : uid;

        try {
            const [res] = await db.query(
                `DELETE FROM aks_campaign_drafts WHERE id = ? AND (user_id = ? OR tenant_id = ? OR user_id = ? OR tenant_id = ?)`,
                [cleanDraftId, uid, tid, tid, uid]
            );

            if ((res?.affectedRows || 0) === 0) {
                return {
                    status: false,
                    code: 'NOT_FOUND',
                    message: 'Draft not found or unauthorized',
                    responseCode: '04',
                    responseMessage: 'Draft not found or unauthorized',
                    data: null
                };
            }

            return {
                status: true,
                code: 'DELETED',
                message: 'Draft deleted successfully',
                responseCode: '00',
                responseMessage: 'Draft deleted successfully',
                affectedRows: res?.affectedRows || 0,
                data: {
                    draftId: cleanDraftId,
                    deleted: true
                }
            };
        } catch (err) {
            console.error('[campaignDraftService.deleteDraft] Error:', err.message);
            return {
                status: false,
                code: 'SERVER_ERROR',
                message: err.message,
                responseCode: '01',
                responseMessage: err.message,
                data: null
            };
        }
    },

    /**
     * Delete abandoned drafts older than daysOld days (default 30).
     */
    async cleanupExpiredDrafts(daysOld = 30) {
        const days = Math.max(1, Number(daysOld) || 30);
        try {
            const [res] = await db.query(
                `DELETE FROM aks_campaign_drafts WHERE updated_at < DATE_SUB(NOW(), INTERVAL ? DAY)`,
                [days]
            );
            return {
                status: true,
                code: 'CLEANED',
                message: `Cleaned up abandoned drafts older than ${days} days`,
                responseCode: '00',
                responseMessage: `Cleaned up abandoned drafts older than ${days} days`,
                affectedRows: res?.affectedRows || 0,
                deletedCount: res?.affectedRows || 0
            };
        } catch (err) {
            console.error('[campaignDraftService.cleanupExpiredDrafts] Error:', err.message);
            return {
                status: false,
                code: 'SERVER_ERROR',
                message: err.message,
                responseCode: '01',
                responseMessage: err.message,
                affectedRows: 0,
                deletedCount: 0
            };
        }
    }
};

module.exports = campaignDraftService;
