const express = require('express');
const router = express.Router();
const { getCityHealthScore } = require('../controllers/cityScoreController');
const { protect } = require('../middleware/authMiddleware');

router.get('/', protect, getCityHealthScore);

module.exports = router;
