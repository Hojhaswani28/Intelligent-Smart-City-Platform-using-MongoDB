const express = require('express');
const router = express.Router();
const {
    getProducts,
    createProduct,
    createOrder,
    getMyOrders,
    getAllOrders,
    updateOrderStatus,
    updateOrderFeedback,
} = require('../controllers/commerceController');
const { protect, admin } = require('../middleware/authMiddleware');

router.get('/products', protect, getProducts);
router.post('/products', protect, admin, createProduct);

router.post('/orders', protect, createOrder);
router.get('/orders', protect, getMyOrders);
router.get('/orders/admin', protect, admin, getAllOrders);
router.put('/orders/:id', protect, admin, updateOrderStatus);
router.put('/orders/:id/feedback', protect, updateOrderFeedback);

module.exports = router;
