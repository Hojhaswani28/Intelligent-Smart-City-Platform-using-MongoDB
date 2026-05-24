const asyncHandler = require('express-async-handler');
const Feedback = require('../models/Feedback');

// @desc    Create new feedback
const createFeedback = asyncHandler(async (req, res) => {
    const { serviceType, rating, comment } = req.body;

    const feedback = await Feedback.create({
        userId: req.user._id,
        serviceType,
        rating,
        comment,
    });

    res.status(201).json(feedback);
});

// @desc    Get all feedback
const getAllFeedback = asyncHandler(async (req, res) => {
    const feedbacks = await Feedback.find({}).populate('userId', 'name email');
    res.json(feedbacks);
});

module.exports = { createFeedback, getAllFeedback };
