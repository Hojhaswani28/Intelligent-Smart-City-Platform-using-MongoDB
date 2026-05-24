const asyncHandler = require('express-async-handler');
const Route = require('../models/SmartTransportRoute');
const Stop = require('../models/SmartTransportStop');

// @desc    Get all routes
// @route   GET /api/smart-transport/routes
// @access  Public
const getRoutes = asyncHandler(async (req, res) => {
    const routes = await Route.find({}).sort({ createdAt: -1 });
    res.json(routes);
});

// @desc    Create a route
// @route   POST /api/smart-transport/routes
// @access  Private/Admin
const createRoute = asyncHandler(async (req, res) => {
    const { startLocation, destination } = req.body;
    const route = await Route.create({ startLocation, destination });
    res.status(201).json(route);
});

// @desc    Delete a route
// @route   DELETE /api/smart-transport/routes/:id
// @access  Private/Admin
const deleteRoute = asyncHandler(async (req, res) => {
    const route = await Route.findById(req.params.id);
    if (!route) {
        res.status(404);
        throw new Error('Route not found');
    }
    await Stop.deleteMany({ routeId: route._id });
    await route.deleteOne();
    res.json({ message: 'Route and associated stops removed' });
});

// @desc    Get stops for a route
// @route   GET /api/smart-transport/routes/:id/stops
// @access  Public
const getStops = asyncHandler(async (req, res) => {
    const stops = await Stop.find({ routeId: req.params.id }).sort({ stopOrder: 1 });
    res.json(stops);
});

// @desc    Add a stop
// @route   POST /api/smart-transport/stops
// @access  Private/Admin
const addStop = asyncHandler(async (req, res) => {
    const { routeId, name, latitude, longitude, stopOrder, timeToNext } = req.body;

    const stop = await Stop.create({
        routeId,
        name,
        latitude,
        longitude,
        stopOrder,
        timeToNext: timeToNext !== undefined ? timeToNext : 300
    });

    res.status(201).json(stop);
});

// @desc    Update a stop
// @route   PUT /api/smart-transport/stops/:id
// @access  Private/Admin
const updateStop = asyncHandler(async (req, res) => {
    const { name, latitude, longitude, timeToNext } = req.body;
    const stop = await Stop.findById(req.params.id);

    if (!stop) {
        res.status(404);
        throw new Error('Stop not found');
    }

    stop.name = name || stop.name;
    stop.latitude = latitude || stop.latitude;
    stop.longitude = longitude || stop.longitude;
    if (timeToNext !== undefined) {
        stop.timeToNext = timeToNext;
    }

    const updatedStop = await stop.save();
    res.json(updatedStop);
});

// @desc    Delete a stop
// @route   DELETE /api/smart-transport/stops/:id
// @access  Private/Admin
const deleteStop = asyncHandler(async (req, res) => {
    const stop = await Stop.findById(req.params.id);
    if (!stop) {
        res.status(404);
        throw new Error('Stop not found');
    }
    await stop.deleteOne();
    res.json({ message: 'Stop removed' });
});

// @desc    Reorder stops
// @route   PUT /api/smart-transport/stops/reorder
// @access  Private/Admin
const reorderStops = asyncHandler(async (req, res) => {
    const { stops } = req.body; // array of { _id, stopOrder }
    
    if (stops && stops.length > 0) {
        for (const stopData of stops) {
            await Stop.findByIdAndUpdate(stopData._id, { stopOrder: stopData.stopOrder });
        }
        res.json({ message: 'Stops reordered successfully' });
    } else {
        res.status(400);
        throw new Error('No stops provided');
    }
});

module.exports = {
    getRoutes,
    createRoute,
    deleteRoute,
    getStops,
    addStop,
    updateStop,
    deleteStop,
    reorderStops
};
