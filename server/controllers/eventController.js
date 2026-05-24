const asyncHandler = require('express-async-handler');
const Event = require('../models/Event');
const Comment = require('../models/Comment');

// @desc    Create new event (Admin)
// @route   POST /api/events
// @access  Private/Admin
const createEvent = asyncHandler(async (req, res) => {
    const { title, description, date, time, location, category, priority } = req.body;

    if (!req.user || !req.user.area) {
        res.status(401);
        throw new Error('User context or area missing');
    }

    const event = await Event.create({
        title,
        description,
        date,
        time,
        location,
        category,
        priority: priority || 'Medium',
        area: req.user.area,
        creator: req.user._id,
    });

    const populatedEvent = await Event.findById(event._id).populate('creator', 'name');

    const io = req.app.get('socketio');
    if (io) {
        io.emit('newEvent', {
            _id: populatedEvent._id,
            title: populatedEvent.title,
            description: populatedEvent.description,
            date: populatedEvent.date,
            time: populatedEvent.time,
            location: populatedEvent.location,
            category: populatedEvent.category,
            priority: populatedEvent.priority,
            area: populatedEvent.area,
            creator: populatedEvent.creator,
        });
    }

    res.status(201).json(populatedEvent);
});

// @desc    Get all events in area
// @route   GET /api/events
// @access  Private
const getEvents = asyncHandler(async (req, res) => {
    // Relaxed filtering: Allow all users to see all events
    // Previously: const query = req.user.role === 'Admin' ? {} : { area: { $regex: req.user.area || '', $options: 'i' } };
    const query = {};
    const events = await Event.find(query)
        .populate('creator', 'name')
        .sort({ createdAt: -1 });
    console.log(`Fetched ${events.length} events for user ${req.user.name} (${req.user.role})`);
    res.json(events);
});

// @desc    Post comment on event
// @route   POST /api/events/:id/comments
// @access  Private
const postComment = asyncHandler(async (req, res) => {
    const { text } = req.body;
    const event = await Event.findById(req.params.id);

    if (!event) {
        res.status(404);
        throw new Error('Event not found');
    }

    const comment = await Comment.create({
        eventId: req.params.id,
        userId: req.user._id,
        text,
    });

    const io = req.app.get('socketio');
    if (io) {
        const commentData = {
            _id: comment._id,
            eventId: req.params.id,
            eventTitle: event.title,
            userId: req.user._id,
            userName: req.user.name,
            text,
            createdAt: comment.createdAt,
            area: event.area
        };
        io.emit('newComment', commentData);
        io.emit('globalComment', commentData); // For Admin global view
    }

    res.status(201).json(comment);
});

// @desc    Get comments for event
// @route   GET /api/events/:id/comments
// @access  Private
const getComments = asyncHandler(async (req, res) => {
    const comments = await Comment.find({ eventId: req.params.id })
        .populate('userId', 'name')
        .sort({ createdAt: 1 });
    res.json(comments);
});

module.exports = {
    createEvent,
    getEvents,
    postComment,
    getComments,
};
