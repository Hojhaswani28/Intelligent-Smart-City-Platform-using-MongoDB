const asyncHandler = require('express-async-handler');
const WasteReport = require('../models/WasteReport');

// @desc    Create new waste report
// @route   POST /api/waste
// @access  Private
const createWasteReport = asyncHandler(async (req, res) => {
    const { wardNumber, area, description, image } = req.body;

    const report = await WasteReport.create({
        userId: req.user._id,
        wardNumber,
        area: req.user.area, // Rigid area isolation
        description,
        image,
    });

    // Intelligence: If 3+ complaints same ward -> mark "Risk Zone"
    const recentReportsCount = await WasteReport.countDocuments({
        wardNumber,
        status: 'Pending',
    });

    const io = req.app.get('socketio');
    if (io) {
        if (recentReportsCount >= 3) {
            await WasteReport.updateMany(
                { wardNumber, status: 'Pending' },
                { isRiskZone: true }
            );
            io.emit('wasteAlert', { wardNumber, message: `Waste Risk Zone detected in Ward ${wardNumber}` });
        }
        io.emit('newReport', { type: 'Waste', area: req.user.area, user: req.user.name });
    }

    res.status(201).json(report);
});

// @desc    Get all waste reports
// @route   GET /api/waste
// @access  Private
const getWasteReports = asyncHandler(async (req, res) => {
    // Isolation: Admin sees all in area, Citizen sees only their OWN
    let query = { area: req.user.area };
    if (req.user.role !== 'Admin') {
        query.userId = req.user._id;
    }
    const reports = await WasteReport.find(query).populate('userId', 'name email');
    res.json(reports);
});

// @desc    Update waste report (Admin)
// @route   PUT /api/waste/:id
// @access  Private/Admin
const updateWasteReport = asyncHandler(async (req, res) => {
    const { status, isRead } = req.body;
    console.log(`Updating Waste Report ${req.params.id}:`, req.body);

    const report = await WasteReport.findById(req.params.id);

    if (report) {
        if (status) {
            console.log(`Updating status for Waste ${report._id}: ${report.status} -> ${status}`);
            report.status = status;
            if (status === 'Completed') {
                const diff = Math.abs(new Date() - report.createdAt);
                report.responseTime = Math.floor(diff / (1000 * 60));
            }
        }
        if (isRead !== undefined) report.isRead = isRead;

        const updatedReport = await report.save();
        console.log('Waste report updated and saved');

        const io = req.app.get('socketio');
        if (io) {
            io.emit('reportUpdated', {
                id: updatedReport._id,
                status: updatedReport.status,
                module: 'Waste',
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
    createWasteReport,
    getWasteReports,
    updateWasteReport,
};
