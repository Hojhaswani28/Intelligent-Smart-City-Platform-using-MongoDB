const mongoose = require('mongoose');

const smartTransportRouteSchema = new mongoose.Schema({
    startLocation: {
        type: String,
        required: true,
    },
    destination: {
        type: String,
        required: true,
    },
    createdAt: {
        type: Date,
        default: Date.now,
    },
}, { timestamps: true });

module.exports = mongoose.model('SmartTransportRoute', smartTransportRouteSchema);
