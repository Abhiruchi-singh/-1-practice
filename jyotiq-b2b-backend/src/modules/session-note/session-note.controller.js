const asyncHandler = require('../../common/utils/async-handler');
const { sendSuccess } = require('../../common/utils/api-response');
const sessionNoteService = require('./session-note.service');

const createNote = asyncHandler(async (req, res) => {
  const result = await sessionNoteService.createNote(
    req.body,
    req.user,
    { ipAddress: req.ip }
  );

  return sendSuccess(res, result, 'Note created successfully.', 201);
});

const getNotesByBookingId = asyncHandler(async (req, res) => {
  const result = await sessionNoteService.getNotesByBookingId(
    Number(req.params.bookingId)
  );

  return sendSuccess(res, result, 'Request successful.', 200);
});

const deleteNote = asyncHandler(async (req, res) => {
  const result = await sessionNoteService.deleteNote(
    Number(req.params.noteId),
    req.user,
    { ipAddress: req.ip }
  );

  return sendSuccess(res, result, 'Note deleted successfully.', 200);
});

module.exports = {
  createNote,
  getNotesByBookingId,
  deleteNote
};