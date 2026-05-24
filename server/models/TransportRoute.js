const mongoose = require('mongoose');

const transportRouteSchema = new mongoose.Schema({
    startLocation: {
        type: String,
        required: true,
    },
    destination: {
        type: String,
        required: true,
    },
    isActive: {
        type: Boolean,
        default: true
    }
}, {
    timestamps: true
});

module.exports = mongoose.model('TransportRoute', transportRouteSchema);
