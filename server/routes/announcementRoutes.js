const express = require('express');
const router = express.Router();
const { createAnnouncement, getAnnouncements } = require('../controllers/announcementController');
const { protect, admin } = require('../middleware/authMiddleware');

router.route('/').get(protect, getAnnouncements).post(protect, admin, createAnnouncement);

module.exports = router;
