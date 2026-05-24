const mongoose = require('mongoose');

const transportCommentSchema = new mongoose.Schema({
    routeId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'TransportRoute',
        required: true,
    },
    stopId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'TransportStop',
    },
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
    },
    message: {
        type: String,
        required: true,
    },
    timestamp: {
        type: Date,
        default: Date.now
    }
}, {
    timestamps: true
});

module.exports = mongoose.model('TransportComment', transportCommentSchema);
