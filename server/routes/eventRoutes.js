const express = require('express');
const router = express.Router();
const {
    createEvent,
    getEvents,
    postComment,
    getComments,
} = require('../controllers/eventController');
const { protect, admin } = require('../middleware/authMiddleware');

router.get('/', protect, getEvents);
router.post('/', protect, admin, createEvent);

router.get('/:id/comments', protect, getComments);
router.post('/:id/comments', protect, postComment);

module.exports = router;
