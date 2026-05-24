const mongoose = require('mongoose');

const trafficReportSchema = mongoose.Schema(
    {
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            required: true,
            ref: 'User',
        },
        area: {
            type: String,
            required: true,
        },
        description: {
            type: String,
            required: true,
        },
        congestionLevel: {
            type: String,
            required: true,
            enum: ['Low', 'Medium', 'High'],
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
        isHighRisk: {
            type: Boolean,
            default: false,
        },
        isRead: {
            type: Boolean,
            default: false,
        },
        adminNotes: {
            type: String,
        },
        department: {
            type: String,
        },
    },
    {
        timestamps: true,
    }
);

const TrafficReport = mongoose.model('TrafficReport', trafficReportSchema);

module.exports = TrafficReport;
