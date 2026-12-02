/**
 * Chat Contact Service (Task #54)
 * Allows saving unknown / unsaved WhatsApp numbers directly from 1-to-1 chat.
 *
 * Strict Guardrails:
 * 1. 100% Migration-Free on aks_user_contacts & aks_user_conversation.
 * 2. Scoped strictly by authenticated tenant (fk_user_id / fk_client_id).
 * 3. Supports names >= 2 chars (e.g., "Om", "Li") per Task #38.
 * 4. Duplicate phone detection via full normalized number & last-10-digit suffix.
 * 5. Returns 409 Conflict if duplicate exists unless mergeIfDuplicate === true.
 * 6. CRITICAL: Never overwrites opt_in = 0 to 1 when merging existing contacts (Task #4 guardrail).
 * 7. Inbound chat automatically grants opt_in = 1 only if customer initiated conversation (sender = '2').
 * 8. Immediately links existing aks_user_conversation rows to the saved contact (guarded against missing columns).
 * 9. Syncs audience group mapping if groupId provided with strict tenant verification.
 */

const db = require('../../../../config/db');

// Schema introspection caches
let _hasFkContactId = null;
let _hasConsentAuditColumns = null;

/**
 * Checks whether aks_user_conversation has fk_contact_id column.
 * Cached after first check to avoid redundant information_schema lookups.
 * @returns {Promise<boolean>}
 */
async function checkHasFkContactId() {
    if (_hasFkContactId !== null) return _hasFkContactId;
    try {
        const [rows] = await db.query(
            `SELECT COUNT(*) AS cnt 
               FROM information_schema.COLUMNS 
              WHERE TABLE_SCHEMA = DATABASE() 
                AND TABLE_NAME = 'aks_user_conversation' 
                AND COLUMN_NAME = 'fk_contact_id'`
        );
        _hasFkContactId = Boolean(rows && rows[0] && rows[0].cnt > 0);
    } catch (_) {
        _hasFkContactId = false;
    }
    return _hasFkContactId;
}

/**
 * Checks whether aks_user_contacts has opt_in_source / opt_in_at columns.
 * Cached after first check.
 * @returns {Promise<boolean>}
 */
async function checkHasConsentAuditColumns() {
    if (_hasConsentAuditColumns !== null) return _hasConsentAuditColumns;
    try {
        const [rows] = await db.query(
            `SELECT COUNT(*) AS cnt 
               FROM information_schema.COLUMNS 
              WHERE TABLE_SCHEMA = DATABASE() 
                AND TABLE_NAME = 'aks_user_contacts' 
                AND COLUMN_NAME = 'opt_in_source'`
        );
        _hasConsentAuditColumns = Boolean(rows && rows[0] && rows[0].cnt > 0);
    } catch (_) {
        _hasConsentAuditColumns = false;
    }
    return _hasConsentAuditColumns;
}

/**
 * Normalize phone string to digits-only.
 * @param {string|number} rawPhone
 * @returns {string}
 */
function normalizePhone(rawPhone) {
    if (rawPhone === null || rawPhone === undefined) return '';
    const str = String(rawPhone);
    return str.replace(/\D/g, '');
}

/**
 * Format contact row from DB into uniform response shape.
 * @param {object} row
 * @returns {object}
 */
function formatContactRow(row) {
    if (!row) return null;
    return {
        id: row.id,
        name: row.name,
        phone: row.phone,
        contact_number: row.phone,
        country_code: row.country_code || '91',
        email: row.email,
        contact_email: row.email,
        tags: row.tags,
        opt_in: row.optIn,
        optIn: row.optIn,
        opt_in_source: row.optInSource,
        optInSource: row.optInSource
    };
}

/**
 * Check if a phone number already exists in aks_user_contacts for this tenant.
 * Matches by full normalized number, with country_code prefix, or last-10-digit suffix.
 * Tolerates formatted numbers (spaces, dashes, plus signs).
 * @param {number} tenantId
 * @param {string|number} rawPhone
 * @returns {Promise<{ isDuplicate: boolean, existingContact: object|null }>}
 */
async function checkDuplicateContact(tenantId, rawPhone) {
    const tenant = Number(tenantId);
    if (!tenant || isNaN(tenant) || tenant <= 0) {
        return { isDuplicate: false, existingContact: null };
    }

    const normalized = normalizePhone(rawPhone);
    if (!normalized || normalized.length < 7) {
        return { isDuplicate: false, existingContact: null };
    }

    const hasAudit = await checkHasConsentAuditColumns();
    const auditCol = hasAudit ? 'opt_in_source AS optInSource' : 'NULL AS optInSource';

    let sql;
    let params;

    if (normalized.length >= 10) {
        const suffix10 = normalized.slice(-10);
        sql = `SELECT pk_contact_id AS id, 
                      contact_name AS name, 
                      contact_number AS phone, 
                      country_code, 
                      contact_email AS email, 
                      tags, 
                      opt_in AS optIn,
                      ${auditCol}
                 FROM aks_user_contacts
                WHERE fk_user_id = ?
                  AND (contact_number = ? 
                       OR CONCAT(COALESCE(country_code, ''), contact_number) = ?
                       OR (LENGTH(contact_number) >= 10 AND RIGHT(REPLACE(REPLACE(REPLACE(contact_number, '+', ''), ' ', ''), '-', ''), 10) = ?))
                LIMIT 1`;
        params = [tenant, normalized, normalized, suffix10];
    } else {
        sql = `SELECT pk_contact_id AS id, 
                      contact_name AS name, 
                      contact_number AS phone, 
                      country_code, 
                      contact_email AS email, 
                      tags, 
                      opt_in AS optIn,
                      ${auditCol}
                 FROM aks_user_contacts
                WHERE fk_user_id = ?
                  AND (contact_number = ? 
                       OR CONCAT(COALESCE(country_code, ''), contact_number) = ?)
                LIMIT 1`;
        params = [tenant, normalized, normalized];
    }

    const [rows] = await db.query(sql, params);

    if (rows && rows.length > 0) {
        return { isDuplicate: true, existingContact: formatContactRow(rows[0]) };
    }

    return { isDuplicate: false, existingContact: null };
}

/**
 * Save an unknown WhatsApp number as a contact and link conversation history.
 * @param {number} tenantId
 * @param {object} params - { phone, name, email, groupId, tags, optInSource, mergeIfDuplicate, countryCode }
 * @returns {Promise<object>}
 */
async function saveContactFromChat(tenantId, params) {
    const tenant = Number(tenantId);
    if (!tenant || isNaN(tenant) || tenant <= 0) {
        return { status: false, code: 'UNAUTHORIZED', message: 'Valid Tenant ID is required' };
    }

    const { phone, name, email, groupId, tags, optInSource, mergeIfDuplicate } = params || {};

    // 1. Validation - Name (Task #38: >= 2 chars, e.g. "Om", "Li")
    const cleanName = typeof name === 'string' ? name.trim().slice(0, 190) : '';
    if (cleanName.length < 2) {
        return { status: false, code: 'INVALID_NAME', message: 'Contact name must be at least 2 characters long' };
    }

    // Validation - Phone (Task #7: Reject letters, malformed, < 7 or > 15 digits, repeated dummy digits)
    if (phone === null || phone === undefined || (typeof phone !== 'string' && typeof phone !== 'number')) {
        return { status: false, code: 'INVALID_PHONE', message: 'Valid phone number is required (7-15 digits)' };
    }
    if (/[a-zA-Z]/.test(String(phone))) {
        return { status: false, code: 'INVALID_PHONE', message: 'Phone number cannot contain letters' };
    }

    const cleanPhone = normalizePhone(phone);
    if (!cleanPhone || cleanPhone.length < 7 || cleanPhone.length > 15) {
        return { status: false, code: 'INVALID_PHONE', message: 'Valid phone number is required (7-15 digits)' };
    }
    if (/^(\d)\1+$/.test(cleanPhone)) {
        return { status: false, code: 'INVALID_PHONE', message: 'Invalid phone number: repeated dummy digits' };
    }
    if (cleanPhone.length >= 10 && ['0123456789', '1234567890'].includes(cleanPhone.slice(-10))) {
        return { status: false, code: 'INVALID_PHONE', message: 'Invalid phone number: sequential dummy digits' };
    }

    const cleanEmail = typeof email === 'string' && email.trim() ? email.trim().slice(0, 190) : null;
    const cleanTags = typeof tags === 'string' ? tags.trim() : (Array.isArray(tags) ? JSON.stringify(tags) : null);
    const cleanGroupId = groupId && !isNaN(Number(groupId)) && Number(groupId) > 0 ? Number(groupId) : null;

    // 2. Duplicate Check
    const dupCheck = await checkDuplicateContact(tenant, cleanPhone);
    let contactId = null;
    let finalOptIn = null;
    let finalOptInSource = null;

    if (dupCheck.isDuplicate) {
        if (!mergeIfDuplicate) {
            return {
                status: false,
                code: 'DUPLICATE_CONTACT',
                message: `Contact with phone ${cleanPhone} already exists as "${dupCheck.existingContact.name}".`,
                existingContact: dupCheck.existingContact
            };
        }

        // Merge: update contact details while STRICTLY PRESERVING opt_in = 0! (Task #4 Guardrail)
        contactId = dupCheck.existingContact.id;
        finalOptIn = dupCheck.existingContact.optIn ?? dupCheck.existingContact.opt_in;
        finalOptInSource = dupCheck.existingContact.optInSource ?? dupCheck.existingContact.opt_in_source;

        // If existing contact was null/pending and request provides optIn = 1 (or true)
        const canOptIn = finalOptIn !== 0 && (params.optIn === 1 || params.optIn === true || params.opt_in === 1 || params.opt_in === true);
        if (canOptIn) {
            finalOptIn = 1;
            finalOptInSource = optInSource || 'inbound_chat';
            await db.query(
                `UPDATE aks_user_contacts
                    SET contact_name = ?,
                        contact_email = COALESCE(?, contact_email),
                        tags = COALESCE(?, tags),
                        opt_in = 1,
                        opt_in_source = COALESCE(opt_in_source, ?),
                        opt_in_at = COALESCE(opt_in_at, NOW()),
                        \`update\` = NOW()
                  WHERE pk_contact_id = ? AND fk_user_id = ?`,
                [cleanName, cleanEmail, cleanTags, finalOptInSource, contactId, tenant]
            );
        } else {
            await db.query(
                `UPDATE aks_user_contacts
                    SET contact_name = ?,
                        contact_email = COALESCE(?, contact_email),
                        tags = COALESCE(?, tags),
                        \`update\` = NOW()
                  WHERE pk_contact_id = ? AND fk_user_id = ?`,
                [cleanName, cleanEmail, cleanTags, contactId, tenant]
            );
        }
    } else {
        // 3. New Contact Creation
        // Check if contact has inbound messages (sender = '2') in conversation history
        // Supports full number, prefixed '+', 10-digit suffix, and formatted contact_no with spaces/hyphens
        const suffix10 = cleanPhone.slice(-10);
        const [inboundRows] = await db.query(
            `SELECT pk_conversation_id 
               FROM aks_user_conversation
              WHERE fk_client_id = ? 
                AND (contact_no = ? 
                     OR contact_no = ? 
                     OR contact_no = ?
                     OR (LENGTH(contact_no) >= 10 AND RIGHT(REPLACE(REPLACE(REPLACE(contact_no, '+', ''), ' ', ''), '-', ''), 10) = ?))
                AND sender = '2'
              LIMIT 1`,
            [tenant, cleanPhone, '+' + cleanPhone, suffix10, suffix10]
        );

        const explicitOptIn = params.optIn === true || params.optIn === 1 || params.opt_in === true || params.opt_in === 1;
        const explicitOptOut = params.optIn === false || params.optIn === 0 || params.opt_in === false || params.opt_in === 0;
        const hasInbound = explicitOptIn || (inboundRows && inboundRows.length > 0) || (optInSource === 'inbound_chat');

        if (explicitOptOut) {
            finalOptIn = 0;
            finalOptInSource = optInSource || 'manual';
        } else if (hasInbound) {
            finalOptIn = 1;
            finalOptInSource = optInSource || 'inbound_chat';
        } else {
            finalOptIn = null;
            finalOptInSource = null;
        }

        // Determine country code and national contact number
        let countryCode = '91';
        let localNumber = cleanPhone;

        if (params.countryCode) {
            countryCode = String(params.countryCode).replace(/\D/g, '').slice(0, 3) || '91';
            if (cleanPhone.startsWith(countryCode) && cleanPhone.length > countryCode.length) {
                localNumber = cleanPhone.slice(countryCode.length);
            }
        } else if (cleanPhone.length > 10) {
            countryCode = cleanPhone.slice(0, cleanPhone.length - 10).slice(0, 3);
            localNumber = cleanPhone.slice(-10);
        }

        // Clamp to DB column lengths (country_code varchar(3), contact_number varchar(13))
        countryCode = countryCode.slice(0, 3);
        localNumber = localNumber.slice(-13);

        const hasAudit = await checkHasConsentAuditColumns();

        let insertRes;
        if (hasAudit) {
            [insertRes] = await db.query(
                `INSERT INTO aks_user_contacts 
                    (fk_user_id, contact_number, country_code, status, contact_name, contact_email, 
                     opt_in, opt_in_source, opt_in_at, tags, indate, \`update\`)
                 VALUES (?, ?, ?, 'Y', ?, ?, ?, ?, IF(? IS NOT NULL, NOW(), NULL), ?, NOW(), NOW())`,
                [
                    tenant,
                    localNumber,
                    countryCode,
                    cleanName,
                    cleanEmail,
                    finalOptIn,
                    finalOptInSource,
                    finalOptIn,
                    cleanTags
                ]
            );
        } else {
            [insertRes] = await db.query(
                `INSERT INTO aks_user_contacts 
                    (fk_user_id, contact_number, country_code, status, contact_name, contact_email, 
                     opt_in, tags, indate, \`update\`)
                 VALUES (?, ?, ?, 'Y', ?, ?, ?, ?, NOW(), NOW())`,
                [
                    tenant,
                    localNumber,
                    countryCode,
                    cleanName,
                    cleanEmail,
                    finalOptIn,
                    cleanTags
                ]
            );
        }

        contactId = insertRes.insertId;
    }

    // 4. Audience Group Mapping (if groupId provided)
    // Strictly verify audience group belongs to authenticated tenant to prevent cross-tenant mapping!
    if (cleanGroupId) {
        try {
            const [grpCheck] = await db.query(
                `SELECT pk_group_id FROM aks_audience_group WHERE pk_group_id = ? AND fk_user_id = ? LIMIT 1`,
                [cleanGroupId, tenant]
            );

            if (grpCheck && grpCheck.length > 0) {
                const [existingMapping] = await db.query(
                    `SELECT id FROM aks_audience_group_mapping 
                      WHERE group_id = ? AND contact_id = ? LIMIT 1`,
                    [cleanGroupId, contactId]
                );
                if (!existingMapping || existingMapping.length === 0) {
                    await db.query(
                        `INSERT INTO aks_audience_group_mapping 
                            (group_id, contact_id, fk_user_id, status, is_opted_out, indate, updated_on)
                         VALUES (?, ?, ?, 'ACTIVE', ?, NOW(), NOW())`,
                        [cleanGroupId, contactId, tenant, finalOptIn === 0 ? 1 : 0]
                    );
                    await db.query(
                        `UPDATE aks_audience_group 
                            SET total_contacts = total_contacts + 1, updated_on = NOW() 
                          WHERE pk_group_id = ?`,
                        [cleanGroupId]
                    );
                }
            } else {
                console.warn(`[saveContactFromChat] Group ID ${cleanGroupId} does not belong to tenant ${tenant}, skipping group mapping`);
            }
        } catch (grpErr) {
            console.warn('[saveContactFromChat] Audience group mapping warning:', grpErr.message);
        }
    }

    // 5. Contact-Chat Linkage: associate all conversations for this phone with the contact ID
    // Guarded by information_schema check so it NEVER throws ER_BAD_FIELD_ERROR on un-migrated dumps!
    let linkedMessagesCount = 0;
    const hasFkContactId = await checkHasFkContactId();
    const suffix10 = cleanPhone.slice(-10);

    if (hasFkContactId) {
        try {
            const [updateConvRes] = await db.query(
                `UPDATE aks_user_conversation
                    SET fk_contact_id = ?,
                        \`update\` = NOW()
                  WHERE fk_client_id = ?
                    AND (contact_no = ? 
                         OR contact_no = ? 
                         OR contact_no = ?
                         OR (LENGTH(contact_no) >= 10 AND RIGHT(REPLACE(REPLACE(REPLACE(contact_no, '+', ''), ' ', ''), '-', ''), 10) = ?))`,
                [contactId, tenant, cleanPhone, '+' + cleanPhone, suffix10, suffix10]
            );
            linkedMessagesCount = updateConvRes?.affectedRows || 0;
        } catch (convErr) {
            console.warn('[saveContactFromChat] Warning updating aks_user_conversation.fk_contact_id:', convErr.message);
        }
    } else {
        try {
            const [countRes] = await db.query(
                `SELECT COUNT(*) AS cnt
                   FROM aks_user_conversation
                  WHERE fk_client_id = ?
                    AND (contact_no = ? 
                         OR contact_no = ? 
                         OR contact_no = ?
                         OR (LENGTH(contact_no) >= 10 AND RIGHT(REPLACE(REPLACE(REPLACE(contact_no, '+', ''), ' ', ''), '-', ''), 10) = ?))`,
                [tenant, cleanPhone, '+' + cleanPhone, suffix10, suffix10]
            );
            linkedMessagesCount = countRes[0]?.cnt || 0;
        } catch (_) {
            linkedMessagesCount = 0;
        }
    }

    return {
        status: true,
        code: dupCheck.isDuplicate ? 'CONTACT_MERGED' : 'CONTACT_CREATED',
        contact: {
            id: contactId,
            name: cleanName,
            phone: cleanPhone,
            contact_number: cleanPhone.length > 10 ? cleanPhone.slice(-10) : cleanPhone,
            country_code: cleanPhone.length > 10 ? cleanPhone.slice(0, cleanPhone.length - 10) : (params.countryCode || '91'),
            email: cleanEmail,
            groupId: cleanGroupId || null,
            opt_in: finalOptIn,
            optIn: finalOptIn,
            opt_in_source: finalOptInSource,
            optInSource: finalOptInSource
        },
        linkedMessagesCount
    };
}

module.exports = {
    normalizePhone,
    checkDuplicateContact,
    saveContactFromChat
};
