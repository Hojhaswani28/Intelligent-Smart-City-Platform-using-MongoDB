const express = require('express');
const router = express.Router();
const { createFeedback, getAllFeedback } = require('../controllers/feedbackController');
const { protect } = require('../middleware/authMiddleware');

router.route('/').get(protect, getAllFeedback).post(protect, createFeedback);

module.exports = router;
