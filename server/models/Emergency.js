const mongoose = require('mongoose');

const emergencySchema = mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      ref: 'User',
    },
    type: {
      type: String,
      required: true,
      enum: ['Ambulance', 'Police', 'Fire Service', 'SOS'],
    },
    status: {
      type: String,
      required: true,
      enum: ['Pending', 'Dispatched', 'Resolved'],
      default: 'Pending',
    },
    priority: {
      type: Number,
      default: 0, // 1 for SOS
    },
    isSOS: {
      type: Boolean,
      default: false,
    },
    audioUrl: {
      type: String,
    },
    area: {
      type: String,
    },
  },
  {
    timestamps: true,
  }
);

const Emergency = mongoose.model('Emergency', emergencySchema);

module.exports = Emergency;
