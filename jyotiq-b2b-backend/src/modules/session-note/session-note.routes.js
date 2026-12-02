const express = require('express');
const authMiddleware = require('../../middlewares/auth.middleware');
const sessionNoteController = require('./session-note.controller');
const { validateCreateNote } = require('./session-note.validator');

const router = express.Router();

router.post(
  '/',
  authMiddleware,
  validateCreateNote,
  sessionNoteController.createNote
);

router.get(
  '/bookings/:bookingId',
  authMiddleware,
  sessionNoteController.getNotesByBookingId
);

router.delete(
  '/:noteId',
  authMiddleware,
  sessionNoteController.deleteNote
);

module.exports = router;