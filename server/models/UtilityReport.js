const mongoose = require('mongoose');

const utilityReportSchema = mongoose.Schema(
    {
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            required: true,
            ref: 'User',
        },
        type: {
            type: String,
            required: true,
            enum: ['Water', 'Electricity'],
        },
        area: {
            type: String,
            required: true,
        },
        description: {
            type: String,
            required: true,
        },
        issueType: {
            type: String,
            required: true,
        },
        image: {
            type: String,
        },
        duration: {
            type: String,
        },
        status: {
            type: String,
            required: true,
            enum: ['Pending', 'In Progress', 'Completed'],
            default: 'Pending',
            trim: true
        },
        maintenanceNotes: {
            type: String,
        },
        isAutoConfirmed: {
            type: Boolean,
            default: false,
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

const UtilityReport = mongoose.model('UtilityReport', utilityReportSchema);

module.exports = UtilityReport;
