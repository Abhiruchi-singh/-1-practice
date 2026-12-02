const { withTransaction } = require('../../infrastructure/database/transaction-manager');
const AppError = require('../../common/errors/app-error');
const sessionNoteRepository = require('./session-note.repository');
const authRepository = require('../auth/auth.repository');

const createNote = async (payload, currentUser, meta) => {
  return withTransaction(async (connection) => {
    const created = await sessionNoteRepository.createNote(
      {
        bookingId: payload.bookingId,
        noteText: payload.noteText,
        createdBy: currentUser.userId
      },
      connection
    );

    await authRepository.insertAuditLog(
      {
        userId: currentUser.userId,
        eventName: 'session_note.created',
        entityType: 'SESSION_NOTE',
        entityId: String(created.id),
        payloadJson: {
          bookingId: created.booking_id
        },
        ipAddress: meta.ipAddress
      },
      connection
    );

    return created;
  });
};

const getNotesByBookingId = async (bookingId) => {
  return sessionNoteRepository.getNotesByBookingId(bookingId);
};

const deleteNote = async (noteId, currentUser, meta) => {
  return withTransaction(async (connection) => {
    const deleted = await sessionNoteRepository.deleteNote(noteId, connection);

    if (!deleted || Number(deleted.affected_rows) === 0) {
      throw new AppError('Note not found.', 404, '04');
    }

    await authRepository.insertAuditLog(
      {
        userId: currentUser.userId,
        eventName: 'session_note.deleted',
        entityType: 'SESSION_NOTE',
        entityId: String(noteId),
        payloadJson: {},
        ipAddress: meta.ipAddress
      },
      connection
    );

    return { noteId };
  });
};

module.exports = {
  createNote,
  getNotesByBookingId,
  deleteNote
};