const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema(
    {
        sender: {
            type: mongoose.Schema.Types.ObjectId,
            required: true,
            ref: 'User',
        },
        senderName: {
            type: String,
            required: true,
        },
        receiverRole: {
            type: String,
            required: true,
            enum: ['Admin', 'Citizen'],
        },
        content: {
            type: String,
            required: true,
        },
        area: {
            type: String,
            required: true,
            lowercase: true,
            trim: true,
        },
    },
    {
        timestamps: true,
    }
);

const Message = mongoose.model('Message', messageSchema);

module.exports = Message;
