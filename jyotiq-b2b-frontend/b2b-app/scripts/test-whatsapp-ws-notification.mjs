/**
 * Validates notification logic against captured GrovIT WebSocket payloads.
 * Run: node scripts/test-whatsapp-ws-notification.mjs
 */
import { resolveIncomingMessageNotification } from '../src/utils/whatsappWebSocketEvent.js';

const activeOtherChat = { mobile_no: '919999999999' };
const activeSameChat = { mobile_no: '917524807719' };
const contacts = [{ id: 1, name: 'Radha krishna Singh', mobile: '917524807719' }];

const incomingMessage = {
    type: 'incoming_message',
    phoneNumberId: '1020569384461562',
    waId: '917524807719',
    contactName: 'Radha krishna Singh',
    messageType: 'text',
    messageBody: 'Hii',
    waMessageId: 'wamid.TEST_INCOMING_1',
    userId: 'A1001',
    ts: 1781179079062,
};

const messageStatus = {
    type: 'message_status',
    messageId: 'wamid.STATUS_1',
    recipientId: '917524807719',
    status: 'sent',
    ts: 1781179082831,
};

function assert(condition, message) {
    if (!condition) {
        console.error('FAIL:', message);
        process.exit(1);
    }
    console.log('PASS:', message);
}

const notify = resolveIncomingMessageNotification(incomingMessage, {
    activeContact: activeOtherChat,
    contacts,
});
assert(notify?.message === 'New message from Radha krishna Singh', 'incoming_message notifies with correct name');

const duplicate = resolveIncomingMessageNotification(incomingMessage, {
    activeContact: activeOtherChat,
    contacts,
});
assert(duplicate === null, 'same waMessageId does not notify twice');

const statusNotify = resolveIncomingMessageNotification(messageStatus, {
    activeContact: activeOtherChat,
    contacts,
});
assert(statusNotify === null, 'message_status is ignored');

const sameChat = resolveIncomingMessageNotification(
    { ...incomingMessage, waMessageId: 'wamid.TEST_INCOMING_2' },
    { activeContact: activeSameChat, contacts },
);
assert(sameChat === null, 'no toast when viewing the same chat');

const secondMessage = resolveIncomingMessageNotification(
    { ...incomingMessage, waMessageId: 'wamid.TEST_INCOMING_3', messageBody: 'Hello again' },
    { activeContact: activeOtherChat, contacts },
);
assert(secondMessage?.message === 'New message from Radha krishna Singh', 'second unique message still notifies');

console.log('\nAll notification tests passed.');
