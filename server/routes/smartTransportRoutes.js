const express = require('express');
const router = express.Router();
const { protect, admin } = require('../middleware/authMiddleware');
const {
    getRoutes,
    createRoute,
    deleteRoute,
    getStops,
    addStop,
    updateStop,
    deleteStop,
    reorderStops
} = require('../controllers/smartTransportController');

router.route('/routes')
    .get(protect, getRoutes)
    .post(protect, admin, createRoute);

router.route('/routes/:id')
    .delete(protect, admin, deleteRoute);

router.route('/routes/:id/stops')
    .get(protect, getStops);

router.route('/stops')
    .post(protect, admin, addStop);

router.route('/stops/reorder')
    .put(protect, admin, reorderStops);

router.route('/stops/:id')
    .put(protect, admin, updateStop)
    .delete(protect, admin, deleteStop);

module.exports = router;
