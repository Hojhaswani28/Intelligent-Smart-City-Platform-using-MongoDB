const express = require('express');
const router = express.Router();
const {
    createUtilityReport,
    getUtilityReports,
    updateUtilityReport,
} = require('../controllers/utilityController');
const { protect, admin } = require('../middleware/authMiddleware');

router.route('/').get(protect, getUtilityReports).post(protect, createUtilityReport);
router.route('/:id').put(protect, admin, updateUtilityReport);

module.exports = router;
