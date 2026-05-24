const asyncHandler = require('express-async-handler');
const SafetyReport = require('../models/SafetyReport');

// @desc    Create new safety report
// @route   POST /api/safety
// @access  Private
const createSafetyReport = asyncHandler(async (req, res) => {
    const { type, severity, area, description, evidence, image } = req.body;

    const report = await SafetyReport.create({
        userId: req.user._id,
        type,
        severity,
        area: req.user.area, // Rigid area isolation
        description,
        evidence,
        image,
    });

    // Intelligence: Auto-upgrade severity if repeated reports
    const recentReportsCount = await SafetyReport.countDocuments({
        area,
        type,
        status: 'Pending',
    });

    const io = req.app.get('socketio');
    if (io) {
        if (recentReportsCount >= 3) {
            report.severity = 'Critical';
            await report.save();
            io.emit('safetyAlert', { area, type, message: `CRITICAL Safety alert in ${area}: ${type}` });
        }
        io.emit('newReport', { type: 'Safety', area: req.user.area, user: req.user.name });
    }

    res.status(201).json(report);
});

// @desc    Get all safety reports
// @route   GET /api/safety
// @access  Private
const getSafetyReports = asyncHandler(async (req, res) => {
    // Isolation: Admin sees all in area, Citizen sees only their OWN
    let query = { area: req.user.area };
    if (req.user.role !== 'Admin') {
        query.userId = req.user._id;
    }
    const reports = await SafetyReport.find(query).populate('userId', 'name email');
    res.json(reports);
});

// @desc    Verify/Update safety report (Admin)
// @route   PUT /api/safety/:id
// @access  Private/Admin
const updateSafetyStatus = asyncHandler(async (req, res) => {
    const { status, severity, isRead } = req.body;
    console.log(`Updating Safety Report ${req.params.id}:`, req.body);

    const report = await SafetyReport.findById(req.params.id);

    if (report) {
        if (status) {
            console.log(`Updating status for Safety ${report._id}: ${report.status} -> ${status}`);
            report.status = status;
        }
        if (severity !== undefined) report.severity = severity;
        if (isRead !== undefined) report.isRead = isRead;

        const updatedReport = await report.save();
        console.log('Safety report updated and saved');

        const io = req.app.get('socketio');
        if (io) {
            io.emit('reportUpdated', {
                id: updatedReport._id,
                status: updatedReport.status,
                module: 'Safety',
                area: updatedReport.area
            });
        }

        res.json(updatedReport);
    } else {
        res.status(404);
        throw new Error('Report not found');
    }
});

module.exports = {
    createSafetyReport,
    getSafetyReports,
    updateSafetyStatus,
};
