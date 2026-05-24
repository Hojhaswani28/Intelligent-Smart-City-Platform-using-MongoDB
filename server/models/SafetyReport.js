const mongoose = require('mongoose');

const safetyReportSchema = mongoose.Schema(
    {
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            required: true,
            ref: 'User',
        },
        type: {
            type: String,
            required: true,
            enum: ['Flood', 'Fire', 'Crime', 'Accident'],
        },
        severity: {
            type: String,
            required: true,
            enum: ['Low', 'Medium', 'High', 'Critical'],
        },
        area: {
            type: String,
            required: true,
        },
        description: {
            type: String,
            required: true,
        },
        evidence: {
            type: String,
        },
        image: {
            type: String,
        },
        status: {
            type: String,
            required: true,
            enum: ['Pending', 'In Progress', 'Completed'],
            default: 'Pending',
            trim: true
        },
        isRead: {
            type: Boolean,
            default: false,
        },
    },
    {
        timestamps: true,
    }
);

const SafetyReport = mongoose.model('SafetyReport', safetyReportSchema);

module.exports = SafetyReport;
