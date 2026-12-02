const { callProcedure } = require('../../infrastructure/database/stored-procedure');

const createNote = async (payload, connection) => {
  const result = await callProcedure(
    'sp_session_note_create',
    [
      payload.bookingId,
      payload.noteText,
      payload.createdBy
    ],
    connection
  );

  return result[0][0] || null;
};

const getNotesByBookingId = async (bookingId) => {
  const result = await callProcedure(
    'sp_session_note_get_by_booking_id',
    [bookingId]
  );

  return result[0] || [];
};

const deleteNote = async (noteId, connection) => {
  const result = await callProcedure(
    'sp_session_note_delete',
    [noteId],
    connection
  );

  return result[0][0] || null;
};

module.exports = {
  createNote,
  getNotesByBookingId,
  deleteNote
};