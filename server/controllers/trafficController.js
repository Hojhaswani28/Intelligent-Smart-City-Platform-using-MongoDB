const asyncHandler = require('express-async-handler');
const TrafficReport = require('../models/TrafficReport');

// @desc    Create new traffic report
// @route   POST /api/traffic
// @access  Private
const createTrafficReport = asyncHandler(async (req, res) => {
    const { area, description, congestionLevel, image } = req.body;

    const report = await TrafficReport.create({
        userId: req.user._id,
        area: req.user.area, // Rigid area isolation
        description,
        congestionLevel,
        image,
    });

    // Intelligence: If 5+ reports within 30 mins in same area -> auto mark "High Risk"
    const thirtyMinsAgo = new Date(Date.now() - 30 * 60 * 1000);
    const recentReportsCount = await TrafficReport.countDocuments({
        area,
        createdAt: { $gte: thirtyMinsAgo },
    });

    const io = req.app.get('socketio');
    if (io) {
        if (recentReportsCount >= 5) {
            await TrafficReport.updateMany(
                { area, createdAt: { $gte: thirtyMinsAgo } },
                { isHighRisk: true }
            );
            io.emit('trafficAlert', { area, message: `High Traffic Risk detected in ${area}` });
        }
        io.emit('newReport', { type: 'Traffic', area: req.user.area, user: req.user.name });
    }

    res.status(201).json(report);
});

// @desc    Get all traffic reports
// @route   GET /api/traffic
// @access  Private
const getTrafficReports = asyncHandler(async (req, res) => {
    // Isolation: Admin sees all in area, Citizen sees only their OWN
    let query = { area: req.user.area };
    if (req.user.role !== 'Admin') {
        query.userId = req.user._id;
    }
    const reports = await TrafficReport.find(query).populate('userId', 'name email');
    res.json(reports);
});

// @desc    Update traffic report status (Admin)
// @route   PUT /api/traffic/:id
// @access  Private/Admin
const updateTrafficReportStatus = asyncHandler(async (req, res) => {
    const { status, adminNotes, department, isRead } = req.body;
    console.log(`Updating Traffic Report ${req.params.id}:`, req.body);

    const report = await TrafficReport.findById(req.params.id);

    if (report) {
        if (status) {
            console.log(`Changing status from ${report.status} to ${status}`);
            report.status = status;
        }
        if (adminNotes !== undefined) report.adminNotes = adminNotes;
        if (department !== undefined) report.department = department;
        if (isRead !== undefined) report.isRead = isRead;

        const updatedReport = await report.save();
        console.log('Traffic report saved successfully');

        const io = req.app.get('socketio');
        if (io) {
            io.emit('reportUpdated', {
                id: updatedReport._id,
                status: updatedReport.status,
                module: 'Traffic',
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
    createTrafficReport,
    getTrafficReports,
    updateTrafficReportStatus,
};
