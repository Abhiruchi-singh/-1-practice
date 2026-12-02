const db = require('../../config/db');

/**
 * Mirror a WhatsApp message into the legacy aks_user_* tables so the classic
 * Client Chat screen (contact list, conversation pane, unread badge) stays fed.
 *
 * wa_api_messages stays the source of truth — every failure here is logged and
 * swallowed, never breaking the send/webhook path. Deduped on
 * aks_user_conversation.message_id so Meta retries can't double-write.
 *
 * Maintains two legacy touch points per message:
 *   - aks_user_contacts      created if missing; last_conversation + `update`
 *                            always refreshed, unread_count bumped for inbound
 *   - aks_user_conversation  the message row itself
 */
async function mirrorToLegacyConversation({ ownerUserId, contact, message, metaMessageId, sender, messageType, replyToMetaId }) {
    try {
        if (!ownerUserId || !contact || !metaMessageId) return;
        const inbound = String(sender) === '2';
        const digits = String(contact).replace(/\D/g, '');
        const localNumber = digits.length > 10 ? digits.slice(-10) : digits;
        const countryCode = digits.length > 10 ? digits.slice(0, digits.length - 10) : '';
        // Media/system rows can carry no text — show a placeholder so the
        // contact list never renders "No messages yet" for a real message.
        const displayMessage = message
            ?? (messageType && messageType !== 'text' ? `[${messageType}]` : null);

        const [[contactRow]] = await db.query(
            `SELECT pk_contact_id FROM aks_user_contacts
              WHERE fk_user_id = ?
                AND RIGHT(CONCAT(COALESCE(country_code, ''), contact_number), 10) = ?
              ORDER BY pk_contact_id DESC LIMIT 1`,
            [ownerUserId, localNumber]
        );

        let contactId = contactRow?.pk_contact_id;
        let contactCreated = false;
        if (!contactId) {
            const [ins] = await db.query(
                `INSERT INTO aks_user_contacts
                   (fk_user_id, status, contact_name, country_code, contact_number,
                    last_conversation, unread_count, indate, \`update\`)
                 VALUES (?, 'Y', ?, ?, ?, ?, ?, NOW(), NOW())`,
                [ownerUserId, digits, countryCode, localNumber, displayMessage, inbound ? 1 : 0]
            );
            contactId = ins.insertId;
            contactCreated = true;
        }

        // Dedup only Meta ids — wamids are unique per message and are what
        // webhook retries carry. Legacy callers reusing track ids as
        // messageId must keep their write-every-call semantics.
        const [conv] = await db.query(
            `INSERT INTO aks_user_conversation
               (fk_client_id, fk_contact_id, message, status, contact_no, sender,
                message_type, reply_to_message, message_id, indate, \`update\`)
             SELECT ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW() FROM DUAL
             WHERE ? NOT LIKE 'wamid.%'
                OR NOT EXISTS (SELECT 1 FROM aks_user_conversation WHERE message_id = ?)`,
            [ownerUserId, contactId, displayMessage, inbound ? 'received' : 'accepted', contact,
             String(sender), messageType || 'text', replyToMetaId || null,
             metaMessageId, metaMessageId, metaMessageId]
        );

        // Refresh the contact only when a real new row landed — retries that hit
        // the NOT EXISTS guard must not double-count the unread badge.
        if (!contactCreated && conv.affectedRows) {
            await db.query(
                `UPDATE aks_user_contacts
                    SET last_conversation = ?, \`update\` = NOW(),
                        unread_count = COALESCE(unread_count, 0) + ?
                  WHERE pk_contact_id = ?`,
                [displayMessage, inbound ? 1 : 0, contactId]
            );
        }
    } catch (err) {
        console.error('[legacyConversationMirror] mirror failed:', err.message);
    }
}

/**
 * Resolve the owner pk_user_id for the legacy tables. Callers variously pass a
 * us_code ("A1035"), a pk_user_id, or a phone_no_id in the userid slot.
 */
async function resolveOwnerUserId(userid) {
    const [[user]] = await db.query(
        'SELECT pk_user_id FROM aks_user_login WHERE us_code = ? OR pk_user_id = ? LIMIT 1',
        [userid, userid]
    );
    if (user?.pk_user_id) return user.pk_user_id;
    const [[cred]] = await db.query(
        'SELECT fk_user_id AS pk_user_id FROM aks_whatsapp_credentials WHERE phone_no_id = ? LIMIT 1',
        [userid]
    );
    return cred?.pk_user_id || null;
}

module.exports = { mirrorToLegacyConversation, resolveOwnerUserId };
