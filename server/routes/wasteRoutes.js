const express = require('express');
const router = express.Router();
const {
    createWasteReport,
    getWasteReports,
    updateWasteReport,
} = require('../controllers/wasteController');
const { protect, admin } = require('../middleware/authMiddleware');

router.route('/').get(protect, getWasteReports).post(protect, createWasteReport);
router.route('/:id').put(protect, admin, updateWasteReport);

module.exports = router;
