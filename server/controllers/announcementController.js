const asyncHandler = require('express-async-handler');
const Announcement = require('../models/Announcement');

// @desc    Create new announcement (Admin)
const createAnnouncement = asyncHandler(async (req, res) => {
    const { title, content, priority, area, expiryDate, isPinned } = req.body;

    const announcement = await Announcement.create({
        title,
        content,
        priority,
        area: req.user.area, // Rigid area isolation
        expiryDate,
        isPinned,
    });

    const io = req.app.get('socketio');
    io.emit('announcement', announcement);

    res.status(201).json(announcement);
});

// @desc    Get all announcements
const getAnnouncements = asyncHandler(async (req, res) => {
    // Show announcements for user's area OR global ('All')
    const announcements = await Announcement.find({
        $or: [{ area: req.user.area }, { area: 'All' }]
    }).sort({ isPinned: -1, createdAt: -1 });
    res.json(announcements);
});

module.exports = { createAnnouncement, getAnnouncements };
