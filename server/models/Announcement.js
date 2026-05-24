const mongoose = require('mongoose');

const announcementSchema = mongoose.Schema(
    {
        title: {
            type: String,
            required: true,
        },
        content: {
            type: String,
            required: true,
        },
        priority: {
            type: String,
            required: true,
            enum: ['Low', 'Medium', 'High', 'Critical'],
        },
        area: {
            type: String,
            default: 'All',
        },
        expiryDate: {
            type: Date,
        },
        isPinned: {
            type: Boolean,
            default: false,
        },
        isScheduled: {
            type: Boolean,
            default: false,
        },
        publishDate: {
            type: Date,
            default: Date.now,
        },
    },
    {
        timestamps: true,
    }
);

const Announcement = mongoose.model('Announcement', announcementSchema);

module.exports = Announcement;
