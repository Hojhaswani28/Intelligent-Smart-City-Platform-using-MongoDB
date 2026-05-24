const mongoose = require('mongoose');

const bookingSchema = mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        required: true,
        ref: 'User'
    },
    serviceType: {
        type: String,
        required: true,
        enum: ['Electrician', 'Water Services']
    },
    description: {
        type: String,
        required: true
    },
    preferredDate: {
        type: Date,
        required: true
    },
    preferredTimeSlot: {
        type: String,
        required: true
    },
    address: {
        type: String,
        required: true
    },
    phone: {
        type: String,
        required: true
    },
    priority: {
        type: String,
        required: true,
        enum: ['Normal', 'Urgent'],
        default: 'Normal'
    },
    status: {
        type: String,
        required: true,
        enum: ['Pending', 'Approved', 'On the Way', 'In Progress', 'Completed', 'Rejected', 'Reschedule Requested', 'Rescheduled'],
        default: 'Pending'
    },
    requestedDate: {
        type: Date
    },
    requestedTimeSlot: {
        type: String
    },
    assignedPerson: {
        type: String,
        default: ''
    },
    assignedPersonPhone: {
        type: String,
        default: ''
    },
    problemImage: {
        type: String, // Base64
        default: ''
    },
    completionImage: {
        type: String, // Base64
        default: ''
    },
    rating: {
        type: Number,
        min: 0,
        max: 5,
        default: 0
    },
    feedback: {
        type: String,
        default: ''
    },
    area: {
        type: String,
        required: true
    }
}, {
    timestamps: true
});

const Booking = mongoose.model('Booking', bookingSchema);

module.exports = Booking;
