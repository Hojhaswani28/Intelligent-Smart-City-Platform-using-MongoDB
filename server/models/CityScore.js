const mongoose = require('mongoose');

const cityScoreSchema = mongoose.Schema(
    {
        score: {
            type: Number,
            required: true,
            default: 100,
        },
        month: {
            type: String,
            required: true,
        },
        year: {
            type: Number,
            required: true,
        },
        weightFactors: {
            traffic: { type: Number, default: 1 },
            waste: { type: Number, default: 1 },
            utility: { type: Number, default: 1 },
            safety: { type: Number, default: 1 },
        },
        totalComplaints: {
            type: Number,
            default: 0,
        },
    },
    {
        timestamps: true,
    }
);

const CityScore = mongoose.model('CityScore', cityScoreSchema);

module.exports = CityScore;
