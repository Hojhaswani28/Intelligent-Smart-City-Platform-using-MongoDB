const Booking = require('../models/Booking');
const Notification = require('../models/Notification');
const User = require('../models/User');

// @desc Create a new booking
// @route POST /api/bookings
const createBooking = async (req, res) => {
    try {
        const { serviceType, description, preferredDate, preferredTimeSlot, address, phone, priority, problemImage } = req.body;
        const booking = await Booking.create({
            userId: req.user._id,
            serviceType,
            description,
            preferredDate,
            preferredTimeSlot,
            address,
            phone,
            priority: priority || 'Normal',
            problemImage: problemImage || '',
            area: req.user.area
        });
        
        // Notify admin of new booking
        const io = req.app.get('socketio');
        
        // Create notifications for all admins
        const admins = await User.find({ role: 'Admin' });
        const adminNotifications = admins.map(admin => ({
            userId: admin._id,
            title: 'New Service Request',
            message: `A new ${serviceType} request has been submitted by ${req.user.name}.`,
            type: 'booking'
        }));
        await Notification.insertMany(adminNotifications);

        if (io) {
            io.emit('newBooking', booking);
            io.emit('newNotification'); // Trigger navbar refresh
        }

        res.status(201).json(booking);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc Get current user bookings
// @route GET /api/bookings
const getMyBookings = async (req, res) => {
    try {
        const bookings = await Booking.find({ userId: req.user._id }).sort({ createdAt: -1 });
        res.json(bookings);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc Get all bookings (Admin)
// @route GET /api/bookings/admin
const getAllBookings = async (req, res) => {
    try {
        if (req.user.role !== 'Admin') {
            return res.status(403).json({ message: 'Not authorized' });
        }
        const bookings = await Booking.find({}).populate('userId', 'name email').sort({ createdAt: -1 });
        res.json(bookings);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc Update booking status/assignment
// @route PUT /api/bookings/:id
const updateBookingStatus = async (req, res) => {
    try {
        if (req.user.role !== 'Admin') {
            return res.status(403).json({ message: 'Not authorized' });
        }
        const booking = await Booking.findById(req.params.id);
        if (booking) {
            booking.status = req.body.status || booking.status;
            booking.assignedPerson = req.body.assignedPerson || booking.assignedPerson;
            booking.assignedPersonPhone = req.body.assignedPersonPhone || booking.assignedPersonPhone;
            booking.completionImage = req.body.completionImage || booking.completionImage;
            const updatedBooking = await booking.save();

            // Notify user of update
            const io = req.app.get('socketio');
            
            let notificationTitle = 'Booking Update';
            let notificationMessage = `Your ${booking.serviceType} request status is now: ${booking.status}.`;

            if (req.body.assignedPerson) {
                notificationTitle = 'Technician Assigned';
                notificationMessage = `${req.body.assignedPerson} has been assigned to your ${booking.serviceType} request.`;
            } else if (booking.status === 'On the Way') {
                notificationTitle = 'Technician En Route';
                notificationMessage = `The technician is on the way to your location for ${booking.serviceType} service.`;
            } else if (booking.status === 'In Progress') {
                notificationTitle = 'Service Started';
                notificationMessage = `The technician has started work on your ${booking.serviceType} request.`;
            } else if (booking.status === 'Completed') {
                notificationTitle = 'Service Completed';
                notificationMessage = `Your ${booking.serviceType} request has been marked as completed. Please provide feedback!`;
            }

            // Create notification for the citizen
            await Notification.create({
                userId: booking.userId,
                title: notificationTitle,
                message: notificationMessage,
                type: 'booking'
            });

            // If completed, also notify the admin
            if (booking.status === 'Completed') {
                await Notification.create({
                    userId: req.user._id, // The admin
                    title: 'Task Finalized',
                    message: `Service for ${booking.serviceType} has been successfully completed and verified.`,
                    type: 'booking'
                });
            }

            if (io) {
                io.emit('bookingUpdated', updatedBooking);
                io.emit('newNotification'); // Trigger navbar refresh
            }

            res.json(updatedBooking);
        } else {
            res.status(404).json({ message: 'Booking not found' });
        }
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc Reschedule a booking
// @route PUT /api/bookings/:id/reschedule
const rescheduleBooking = async (req, res) => {
    try {
        const { preferredDate, preferredTimeSlot } = req.body;
        const booking = await Booking.findById(req.params.id);

        if (!booking) {
            return res.status(404).json({ message: 'Booking not found' });
        }

        if (booking.userId.toString() !== req.user._id.toString()) {
            return res.status(403).json({ message: 'Not authorized' });
        }

        if (booking.status === 'Completed' || booking.status === 'On the Way' || booking.status === 'In Progress') {
            return res.status(400).json({ message: 'Cannot reschedule a service that is already on the way, in progress, or completed' });
        }

        booking.requestedDate = preferredDate;
        booking.requestedTimeSlot = preferredTimeSlot;
        booking.status = 'Reschedule Requested';
        const updatedBooking = await booking.save();

        // Notify admin of reschedule request
        const io = req.app.get('socketio');
        const admins = await User.find({ role: 'Admin' });
        const adminNotifications = admins.map(admin => ({
            userId: admin._id,
            title: 'Reschedule Requested',
            message: `${req.user.name} requested to reschedule their ${booking.serviceType} appointment.`,
            type: 'booking'
        }));
        await Notification.insertMany(adminNotifications);

        if (io) {
            io.emit('bookingUpdated', updatedBooking);
            io.emit('newNotification');
        }

        res.json(updatedBooking);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc Admin confirms or modifies reschedule request
// @route PUT /api/bookings/:id/confirm-reschedule
const confirmReschedule = async (req, res) => {
    try {
        if (req.user.role !== 'Admin') {
            return res.status(403).json({ message: 'Not authorized' });
        }

        const { preferredDate, preferredTimeSlot } = req.body;
        const booking = await Booking.findById(req.params.id);

        if (!booking) {
            return res.status(404).json({ message: 'Booking not found' });
        }

        // Use admin provided values OR citizen's requested values
        booking.preferredDate = preferredDate || booking.requestedDate || booking.preferredDate;
        booking.preferredTimeSlot = preferredTimeSlot || booking.requestedTimeSlot || booking.preferredTimeSlot;
        
        booking.status = 'Rescheduled';
        // Clear requested fields
        booking.requestedDate = undefined;
        booking.requestedTimeSlot = undefined;
        
        const updatedBooking = await booking.save();

        // Notify citizen of update
        const io = req.app.get('socketio');
        await Notification.create({
            userId: booking.userId,
            title: 'Booking Rescheduled',
            message: `Your reschedule request for ${booking.serviceType} has been approved/confirmed for ${new Date(booking.preferredDate).toLocaleDateString()} at ${booking.preferredTimeSlot}.`,
            type: 'booking'
        });

        if (io) {
            io.emit('bookingUpdated', updatedBooking);
            io.emit('newNotification');
        }

        res.json(updatedBooking);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc Rate and provide feedback for a booking
// @route PUT /api/bookings/:id/rate
const rateBooking = async (req, res) => {
    try {
        const { rating, feedback } = req.body;
        const booking = await Booking.findById(req.params.id);

        if (!booking) {
            return res.status(404).json({ message: 'Booking not found' });
        }

        if (booking.userId.toString() !== req.user._id.toString()) {
            return res.status(403).json({ message: 'Not authorized' });
        }

        if (booking.status !== 'Completed') {
            return res.status(400).json({ message: 'Can only rate completed services' });
        }

        booking.rating = rating;
        booking.feedback = feedback;
        const updatedBooking = await booking.save();

        // Notify admin of rating
        const io = req.app.get('socketio');
        const admins = await User.find({ role: 'Admin' });
        const adminNotifications = admins.map(admin => ({
            userId: admin._id,
            title: 'New Service Rating',
            message: `${req.user.name} gave a ${rating}-star rating for ${booking.serviceType}.`,
            type: 'booking'
        }));
        await Notification.insertMany(adminNotifications);

        if (io) {
            io.emit('bookingUpdated', updatedBooking);
            io.emit('newNotification');
        }

        res.json(updatedBooking);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

module.exports = {
    createBooking,
    getMyBookings,
    getAllBookings,
    updateBookingStatus,
    rescheduleBooking,
    confirmReschedule,
    rateBooking
};
