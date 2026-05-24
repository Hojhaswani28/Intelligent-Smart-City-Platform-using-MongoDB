const GovService = require('../models/GovService');
const crypto = require('crypto');

// @desc    Apply for a government service
// @route   POST /api/gov-services
// @access  Private
const applyForService = async (req, res) => {
    try {
        const { serviceType, formData, document } = req.body;

        if (!serviceType || !formData || !document) {
            return res.status(400).json({ message: 'Please provide all required fields' });
        }

        // Generate a unique Application ID
        const applicationId = `GOV-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;

        const application = await GovService.create({
            userId: req.user._id,
            applicationId,
            serviceType,
            formData,
            document,
        });

        res.status(201).json(application);
    } catch (error) {
        res.status(500).json({ message: 'Server error while submitting application' });
    }
};

// @desc    Get user's applications
// @route   GET /api/gov-services/my
// @access  Private
const getUserApplications = async (req, res) => {
    try {
        const applications = await GovService.find({ userId: req.user._id }).sort({ createdAt: -1 });
        res.json(applications);
    } catch (error) {
        res.status(500).json({ message: 'Server error while fetching applications' });
    }
};

// @desc    Get all applications (Admin)
// @route   GET /api/gov-services/admin
// @access  Private/Admin
const getAllApplications = async (req, res) => {
    try {
        const applications = await GovService.find({}).populate('userId', 'name email area').sort({ createdAt: -1 });
        res.json(applications);
    } catch (error) {
        res.status(500).json({ message: 'Server error while fetching applications' });
    }
};

// @desc    Update application status (Admin)
// @route   PUT /api/gov-services/:id
// @access  Private/Admin
const updateApplicationStatus = async (req, res) => {
    try {
        const { status, adminReason } = req.body;
        const application = await GovService.findById(req.params.id);

        if (!application) {
            return res.status(404).json({ message: 'Application not found' });
        }

        application.status = status || application.status;
        application.adminReason = adminReason || application.adminReason;
        application.actionTime = Date.now();

        const updatedApplication = await application.save();

        // Emit socket notification (if applicable)
        const io = req.app.get('socketio');
        io.emit('govServiceUpdated', updatedApplication);

        res.json(updatedApplication);
    } catch (error) {
        res.status(500).json({ message: 'Server error while updating application' });
    }
};

module.exports = {
    applyForService,
    getUserApplications,
    getAllApplications,
    updateApplicationStatus,
};
