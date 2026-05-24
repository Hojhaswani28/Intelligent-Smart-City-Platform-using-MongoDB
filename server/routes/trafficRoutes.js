const express = require('express');
const router = express.Router();
const {
    createTrafficReport,
    getTrafficReports,
    updateTrafficReportStatus,
} = require('../controllers/trafficController');
const { protect, admin } = require('../middleware/authMiddleware');

router.route('/').get(protect, getTrafficReports).post(protect, createTrafficReport);
router.route('/:id').put(protect, admin, updateTrafficReportStatus);

module.exports = router;
