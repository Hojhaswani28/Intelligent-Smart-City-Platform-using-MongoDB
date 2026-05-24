const express = require('express');
const router = express.Router();
const {
  createEmergency,
  getEmergencies,
  getMyEmergencies,
  updateEmergencyStatus,
  upload,
} = require('../controllers/emergencyController');
const { protect } = require('../middleware/authMiddleware');

router.post('/', protect, upload.single('audio'), createEmergency);
router.get('/', protect, getEmergencies);
router.get('/me', protect, getMyEmergencies);
router.put('/:id', protect, updateEmergencyStatus);

module.exports = router;
