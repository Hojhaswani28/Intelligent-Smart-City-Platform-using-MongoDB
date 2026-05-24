const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const {
    createBooking,
    getMyBookings,
    getAllBookings,
    updateBookingStatus,
    rescheduleBooking,
    confirmReschedule,
    rateBooking
} = require('../controllers/bookingController');

router.route('/')
    .post(protect, createBooking)
    .get(protect, getMyBookings);

router.get('/admin', protect, getAllBookings);

router.route('/:id')
    .put(protect, updateBookingStatus);

router.put('/:id/reschedule', protect, rescheduleBooking);
router.put('/:id/confirm-reschedule', protect, confirmReschedule);
router.put('/:id/rate', protect, rateBooking);

module.exports = router;
