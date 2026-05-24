const mongoose = require('mongoose');

const govServiceSchema = mongoose.Schema(
    {
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            required: true,
            ref: 'User',
        },
        applicationId: {
            type: String,
            required: true,
            unique: true,
        },
        serviceType: {
            type: String,
            required: true,
            enum: ['Birth Certificate', 'Income Certificate', 'ID Proof'],
        },
        formData: {
            type: Map,
            of: String,
            required: true,
        },
        document: {
            type: String, // base64 string
            required: true,
        },
        status: {
            type: String,
            required: true,
            enum: ['Pending', 'Approved', 'Rejected'],
            default: 'Pending',
        },
        adminReason: {
            type: String,
            default: '',
        },
        submissionTime: {
            type: Date,
            default: Date.now,
        },
        actionTime: {
            type: Date,
        },
    },
    {
        timestamps: true,
    }
);

const GovService = mongoose.model('GovService', govServiceSchema);

module.exports = GovService;
