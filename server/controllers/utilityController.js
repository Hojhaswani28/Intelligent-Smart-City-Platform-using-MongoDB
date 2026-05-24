const asyncHandler = require('express-async-handler');
const UtilityReport = require('../models/UtilityReport');

// @desc    Create new utility report
// @route   POST /api/utility
// @access  Private
const createUtilityReport = asyncHandler(async (req, res) => {
    const { type, area, description, issueType, duration, image } = req.body;

    const report = await UtilityReport.create({
        userId: req.user._id,
        type,
        area: req.user.area, // Rigid area isolation
        description,
        issueType,
        duration,
        image,
    });

    // Intelligence: If repeated reports -> auto confirm outage
    const recentReportsCount = await UtilityReport.countDocuments({
        area,
        type,
        status: 'Pending',
    });

    const io = req.app.get('socketio');
    if (io) {
        if (recentReportsCount >= 3) {
            await UtilityReport.updateMany(
                { area, type, status: 'Pending' },
                { status: 'In Progress', isAutoConfirmed: true }
            );
            io.emit('utilityAlert', { area, type, message: `Confirmed ${type} outage in ${area}` });
        }
        io.emit('newReport', { type: 'Utility', area: req.user.area, user: req.user.name });
    }

    res.status(201).json(report);
});

// @desc    Get all utility reports
// @route   GET /api/utility
// @access  Private
const getUtilityReports = asyncHandler(async (req, res) => {
    // Isolation: Admin sees all in area, Citizen sees only their OWN
    let query = { area: req.user.area };
    if (req.user.role !== 'Admin') {
        query.userId = req.user._id;
    }
    const reports = await UtilityReport.find(query).populate('userId', 'name email');
    res.json(reports);
});

// @desc    Update utility report (Admin)
// @route   PUT /api/utility/:id
// @access  Private/Admin
const updateUtilityReport = asyncHandler(async (req, res) => {
    const { status, maintenanceNotes, isRead } = req.body;
    console.log(`Updating Utility Report ${req.params.id}:`, req.body);

    const report = await UtilityReport.findById(req.params.id);

    if (report) {
        if (status) {
            console.log(`Updating status for Utility ${report._id}: ${report.status} -> ${status}`);
            report.status = status;
        }
        if (maintenanceNotes !== undefined) report.maintenanceNotes = maintenanceNotes;
        if (isRead !== undefined) report.isRead = isRead;

        const updatedReport = await report.save();
        console.log('Utility report updated and saved');

        const io = req.app.get('socketio');
        if (io) {
            io.emit('reportUpdated', {
                id: updatedReport._id,
                status: updatedReport.status,
                module: 'Utility',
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
    createUtilityReport,
    getUtilityReports,
    updateUtilityReport,
};
