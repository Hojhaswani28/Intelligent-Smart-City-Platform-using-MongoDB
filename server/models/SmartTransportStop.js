const mongoose = require('mongoose');

const smartTransportStopSchema = new mongoose.Schema({
    routeId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'SmartTransportRoute',
        required: true,
    },
    name: {
        type: String,
        required: true,
    },
    latitude: {
        type: Number,
        required: true,
    },
    longitude: {
        type: Number,
        required: true,
    },
    stopOrder: {
        type: Number,
        required: true,
    },
    timeToNext: {
        type: Number,
        default: 300, // Default to 300 seconds (5 mins) to next stop
    }
}, { timestamps: true });

module.exports = mongoose.model('SmartTransportStop', smartTransportStopSchema);
