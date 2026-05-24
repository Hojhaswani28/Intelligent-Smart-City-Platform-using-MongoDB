const mongoose = require('mongoose');

const wasteReportSchema = mongoose.Schema(
    {
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            required: true,
            ref: 'User',
        },
        wardNumber: {
            type: String,
            required: true,
        },
        area: {
            type: String,
            required: true,
        },
        description: {
            type: String,
            required: true,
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
        isRiskZone: {
            type: Boolean,
            default: false,
        },
        isRead: {
            type: Boolean,
            default: false,
        },
        responseTime: {
            type: Number, // in minutes
        },
    },
    {
        timestamps: true,
    }
);

const WasteReport = mongoose.model('WasteReport', wasteReportSchema);

module.exports = WasteReport;
