const express = require('express');
const router = express.Router();
const {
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
} = require('../controllers/transportController');
const { protect, admin } = require('../middleware/authMiddleware');

// Route endpoints
router.route('/routes')
    .get(protect, getRoutes)
    .post(protect, admin, createRoute);

router.route('/routes/:id')
    .delete(protect, admin, deleteRoute);

router.route('/routes/:id/stops')
    .get(protect, getStops);

router.route('/routes/:id/comments')
    .get(protect, getComments);

// Stop endpoints
router.route('/stops')
    .post(protect, admin, addStop);

router.route('/stops/reorder')
    .put(protect, admin, reorderStops);

router.route('/stops/:id')
    .put(protect, admin, updateStop)
    .delete(protect, admin, deleteStop);

// Comment endpoints
router.route('/comments')
    .post(protect, addComment);

module.exports = router;
