const asyncHandler = require('express-async-handler');
const Message = require('../models/Message');

// @desc    Get chat messages for an area
// @route   GET /api/chat
// @access  Private
const getMessages = asyncHandler(async (req, res) => {
    const messages = await Message.find({ area: req.user.area.toLowerCase() })
        .sort({ createdAt: 1 })
        .limit(100);
    res.json(messages);
});

// @desc    Save a new message
// @route   POST /api/chat
// @access  Private
const sendMessage = asyncHandler(async (req, res) => {
    const { content, receiverRole } = req.body;

    if (!content) {
        res.status(400);
        throw new Error('Message content is required');
    }

    const message = await Message.create({
        sender: req.user._id,
        senderName: req.user.name,
        receiverRole: receiverRole || (req.user.role === 'Admin' ? 'Citizen' : 'Admin'),
        content,
        area: req.user.area.toLowerCase(),
    });

    res.status(201).json(message);
});

module.exports = {
    getMessages,
    sendMessage,
};
