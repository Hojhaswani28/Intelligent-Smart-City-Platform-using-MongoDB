const express = require('express');
const router = express.Router();
const {
    applyForService,
    getUserApplications,
    getAllApplications,
    updateApplicationStatus,
} = require('../controllers/govServiceController');
const { protect, admin } = require('../middleware/authMiddleware');

router.post('/', protect, applyForService);
router.get('/', protect, admin, getAllApplications); // Add fallback for base GET to show all for admin or empty
router.get('/my', protect, getUserApplications);
router.get('/admin', protect, admin, getAllApplications);
router.put('/:id', protect, admin, updateApplicationStatus);

module.exports = router;
