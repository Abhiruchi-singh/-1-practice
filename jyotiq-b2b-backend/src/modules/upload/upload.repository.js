
const { callProcedure } = require('../../infrastructure/database/stored-procedure');

/**
 * Persist a CDN upload record.
 * Calls: sp_media_save_upload
 */
const saveMedia = async ({ tenant_id, file_name, original_name, url, file_type, size_bytes, uploaded_by }) => {
    const result = await callProcedure('sp_media_save_upload', [
        tenant_id,
        file_name,
        original_name,
        url,
        file_type,
        size_bytes,
        uploaded_by
    ]);
    return result[0]?.[0] || null;
};

/**
 * Fetch paginated media list for a tenant.
 * Calls: sp_media_get_all
 * Returns: { data: [], total_count: N }
 */
const getAllMedia = async ({ tenant_id, file_type = null, limit = 50, offset = 0 }) => {
    const result = await callProcedure('sp_media_get_all', [
        tenant_id,
        file_type,
        limit,
        offset
    ]);

    // result[0] = rows, result[1] = [{ total_count }]
    return {
        data:        result[0] || [],
        total_count: result[1]?.[0]?.total_count ?? 0
    };
};

module.exports = { saveMedia, getAllMedia };
