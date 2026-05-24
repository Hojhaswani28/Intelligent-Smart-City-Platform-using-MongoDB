const TransportRoute = require('../models/TransportRoute');
const TransportStop = require('../models/TransportStop');
const TransportComment = require('../models/TransportComment');
const asyncHandler = require('express-async-handler');

// @desc    Create a new route
// @route   POST /api/transport/routes
// @access  Admin
const createRoute = asyncHandler(async (req, res) => {
    const { startLocation, destination } = req.body;
    const route = await TransportRoute.create({ startLocation, destination });
    res.status(201).json(route);
});

// @desc    Get all routes
// @route   GET /api/transport/routes
// @access  Private
const getRoutes = asyncHandler(async (req, res) => {
    const routes = await TransportRoute.find({ isActive: true });
    res.json(routes);
});

// @desc    Delete a route (soft delete)
// @route   DELETE /api/transport/routes/:id
// @access  Admin
const deleteRoute = asyncHandler(async (req, res) => {
    const route = await TransportRoute.findById(req.params.id);
    if (route) {
        route.isActive = false;
        await route.save();
        // Also remove all stops for that route
        await TransportStop.deleteMany({ routeId: route._id });
        res.json({ message: 'Route deleted' });
    } else {
        res.status(404);
        throw new Error('Route not found');
    }
});

// @desc    Add a stop to a route
// @route   POST /api/transport/stops
// @access  Admin
const addStop = asyncHandler(async (req, res) => {
    const { routeId, name, latitude, longitude, stopOrder } = req.body;
    const stop = await TransportStop.create({ 
        routeId, 
        name, 
        latitude: parseFloat(latitude), 
        longitude: parseFloat(longitude), 
        stopOrder: parseInt(stopOrder) 
    });
    res.status(201).json(stop);
});

// @desc    Get stops for a route
// @route   GET /api/transport/routes/:id/stops
// @access  Private
const getStops = asyncHandler(async (req, res) => {
    const stops = await TransportStop.find({ routeId: req.params.id }).sort('stopOrder');
    res.json(stops);
});

// @desc    Update a stop
// @route   PUT /api/transport/stops/:id
// @access  Admin
const updateStop = asyncHandler(async (req, res) => {
    const { name, latitude, longitude, stopOrder } = req.body;
    const stop = await TransportStop.findById(req.params.id);
    if (stop) {
        if (name !== undefined) stop.name = name;
        if (latitude !== undefined) stop.latitude = parseFloat(latitude);
        if (longitude !== undefined) stop.longitude = parseFloat(longitude);
        if (stopOrder !== undefined) stop.stopOrder = parseInt(stopOrder);
        const updated = await stop.save();
        res.json(updated);
    } else {
        res.status(404);
        throw new Error('Stop not found');
    }
});

// @desc    Delete a stop
// @route   DELETE /api/transport/stops/:id
// @access  Admin
const deleteStop = asyncHandler(async (req, res) => {
    const stop = await TransportStop.findById(req.params.id);
    if (stop) {
        await stop.deleteOne();
        res.json({ message: 'Stop removed' });
    } else {
        res.status(404);
        throw new Error('Stop not found');
    }
});

// @desc    Post a comment on a route
// @route   POST /api/transport/comments
// @access  Private
const addComment = asyncHandler(async (req, res) => {
    const { routeId, stopId, message } = req.body;
    const comment = await TransportComment.create({
        routeId,
        stopId: stopId || undefined,
        userId: req.user._id,
        message
    });
    
    const populatedComment = await TransportComment.findById(comment._id).populate('userId', 'name');
    
    // Emit via socket if available
    const io = req.app.get('socketio');
    if (io) {
        io.emit('newTransportComment', populatedComment);
    }

    res.status(201).json(populatedComment);
});

// @desc    Get comments for a route
// @route   GET /api/transport/routes/:id/comments
// @access  Private
const getComments = asyncHandler(async (req, res) => {
    const comments = await TransportComment.find({ routeId: req.params.id })
        .populate('userId', 'name')
        .populate('stopId', 'name')
        .sort('-createdAt')
        .limit(50);
    res.json(comments);
});

// @desc    Update stop order (bulk reorder)
// @route   PUT /api/transport/stops/reorder
// @access  Admin
const reorderStops = asyncHandler(async (req, res) => {
    const { stops } = req.body; // Array of { _id, stopOrder }
    const updatePromises = stops.map(stop => 
        TransportStop.findByIdAndUpdate(stop._id, { stopOrder: stop.stopOrder })
    );
    await Promise.all(updatePromises);
    res.json({ message: 'Stops reordered' });
});

module.exports = {
    createRoute,
    getRoutes,
    deleteRoute,
    addStop,
    getStops,
    updateStop,
    deleteStop,
    addComment,
    getComments,
    reorderStops
};
