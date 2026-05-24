const express = require('express');
const router = express.Router();
const {
    createSafetyReport,
    getSafetyReports,
    updateSafetyStatus,
} = require('../controllers/safetyController');
const { protect, admin } = require('../middleware/authMiddleware');

router.route('/').get(protect, getSafetyReports).post(protect, createSafetyReport);
router.route('/:id').put(protect, admin, updateSafetyStatus);

module.exports = router;
