const asyncHandler = require('express-async-handler');
const CityScore = require('../models/CityScore');
const TrafficReport = require('../models/TrafficReport');
const WasteReport = require('../models/WasteReport');
const UtilityReport = require('../models/UtilityReport');
const SafetyReport = require('../models/SafetyReport');

// @desc    Calculate and get city health score
// @route   GET /api/city-score
// @access  Private
const getCityHealthScore = asyncHandler(async (req, res) => {
    const now = new Date();
    const month = now.toLocaleString('default', { month: 'long' });
    const year = now.getFullYear();

    // Find or create current month's score entry
    let cityScore = await CityScore.findOne({ month, year });
    if (!cityScore) {
        cityScore = await CityScore.create({ month, year, score: 100 });
    }

    // Calculate Total Pending Complaints
    const trafficCount = await TrafficReport.countDocuments({ status: { $ne: 'Completed' } });
    const wasteCount = await WasteReport.countDocuments({ status: { $ne: 'Resolved' } });
    const utilityCount = await UtilityReport.countDocuments({ status: { $ne: 'Resolved' } });
    const safetyCount = await SafetyReport.countDocuments({ status: { $ne: 'Closed' } });

    const totalComplaints = trafficCount + wasteCount + utilityCount + safetyCount;

    // Health Score = 100 - (Total complaints * weight factor)
    // Simple calculation for demo
    const weightFactor = 0.5;
    const newScore = Math.max(0, 100 - (totalComplaints * weightFactor));

    cityScore.score = newScore;
    cityScore.totalComplaints = totalComplaints;
    await cityScore.save();

    res.json({
        score: newScore,
        totalComplaints,
        month,
        year,
        breakdown: { trafficCount, wasteCount, utilityCount, safetyCount }
    });
});

module.exports = { getCityHealthScore };
