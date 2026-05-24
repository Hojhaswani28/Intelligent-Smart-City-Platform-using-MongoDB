const asyncHandler = require('express-async-handler');
const Emergency = require('../models/Emergency');
const path = require('path');
const fs = require('fs');
const multer = require('multer');

// Multer Config
const storage = multer.diskStorage({
  destination(req, file, cb) {
    const dir = 'uploads/emergency';
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    cb(null, dir);
  },
  filename(req, file, cb) {
    cb(
      null,
      `${file.fieldname}-${Date.now()}${path.extname(file.originalname)}`
    );
  },
});

const upload = multer({
  storage,
  fileFilter: function (req, file, cb) {
    checkFileType(file, cb);
  },
});

function checkFileType(file, cb) {
  const filetypes = /mp3|wav|ogg|mpeg|webm/;
  const extname = filetypes.test(path.extname(file.originalname).toLowerCase());
  const mimetype = filetypes.test(file.mimetype);

  if (extname && mimetype) {
    return cb(null, true);
  } else {
    cb('Error: Audio Only!');
  }
}

// @desc    Create emergency request
// @route   POST /api/emergency
// @access  Private
const createEmergency = asyncHandler(async (req, res) => {
  const { type, isSOS } = req.body;
  const audioUrl = req.file ? `/uploads/emergency/${req.file.filename}` : null;

  const emergency = await Emergency.create({
    userId: req.user._id,
    type: isSOS === 'true' || isSOS === true ? 'SOS' : type,
    isSOS: isSOS === 'true' || isSOS === true,
    priority: (isSOS === 'true' || isSOS === true) ? 1 : 0,
    audioUrl,
    area: req.user.area,
    status: 'Pending',
  });

  const io = req.app.get('socketio');
  if (io) {
    io.emit('newEmergency', {
      ...emergency._doc,
      userName: req.user.name,
    });
  }

  res.status(201).json(emergency);
});

// @desc    Get all emergencies (Admin)
// @route   GET /api/emergency
// @access  Private/Admin
const getEmergencies = asyncHandler(async (req, res) => {
  const emergencies = await Emergency.find({})
    .populate('userId', 'name email area')
    .sort({ priority: -1, createdAt: -1 });
  res.json(emergencies);
});

// @desc    Get current user's emergencies (Citizen)
// @route   GET /api/emergency/me
// @access  Private
const getMyEmergencies = asyncHandler(async (req, res) => {
  const emergencies = await Emergency.find({ userId: req.user._id })
    .sort({ createdAt: -1 });
  res.json(emergencies);
});

// @desc    Update emergency status
// @route   PUT /api/emergency/:id
// @access  Private/Admin
const updateEmergencyStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;
  const emergency = await Emergency.findById(req.params.id);

  if (emergency) {
    emergency.status = status;
    const updatedEmergency = await emergency.save();
    
    const io = req.app.get('socketio');
    if (io) {
      io.emit('emergencyUpdated', updatedEmergency);
    }
    
    res.json(updatedEmergency);
  } else {
    res.status(404);
    throw new Error('Emergency not found');
  }
});

module.exports = {
  createEmergency,
  getEmergencies,
  getMyEmergencies,
  updateEmergencyStatus,
  upload,
};
