const asyncHandler = require('express-async-handler');
const Product = require('../models/Product');
const Order = require('../models/Order');
const User = require('../models/User');

// @desc    Get products in area
// @route   GET /api/products
// @access  Private
const getProducts = asyncHandler(async (req, res) => {
    // Relaxed filtering: Allow all users to see all products city-wide
    const query = {};
    const products = await Product.find(query);
    res.json(products);
});

// @desc    Create product (Admin)
// @route   POST /api/products
// @access  Private/Admin
const createProduct = asyncHandler(async (req, res) => {
    const { name, category, price, location, vendor, image } = req.body;

    const product = await Product.create({
        name,
        category,
        price,
        location,
        vendor,
        image,
        area: req.user.area,
    });

    res.status(201).json(product);
});

// @desc    Create new order
// @route   POST /api/orders
// @access  Private
const createOrder = asyncHandler(async (req, res) => {
    const { 
        items, totalPrice, letter, doorNumber, fullAddress, landmark, phone, pincode,
        payment_method, payment_status 
    } = req.body;
    console.log('--- NEW ORDER INCOMING ---');
    console.log('Payment:', { payment_method, payment_status });

    if (!items || items.length === 0) {
        res.status(400);
        throw new Error('No items in order');
    }

    const order = await Order.create({
        userId: req.user._id,
        items,
        totalPrice,
        area: req.user.area,
        status: 'Processing',
        letter,
        doorNumber,
        fullAddress,
        landmark,
        phone,
        pincode,
        payment_method,
        payment_status,
    });

    const io = req.app.get('socketio');
    if (io) {
        io.emit('newOrder', {
            orderId: order._id,
            area: order.area,
            totalPrice: order.totalPrice,
        });
    }

    res.status(201).json(order);
});

// @desc    Get user orders
// @route   GET /api/orders
// @access  Private
const getMyOrders = asyncHandler(async (req, res) => {
    const orders = await Order.find({ userId: req.user._id }).sort({ createdAt: -1 });
    res.json(orders);
});

// @desc    Get all orders (Admin)
// @route   GET /api/orders/admin
// @access  Private/Admin
const getAllOrders = asyncHandler(async (req, res) => {
    // Relaxed filtering: Allow admins to manage orders city-wide
    const orders = await Order.find({})
        .populate('userId', 'name area')
        .sort({ createdAt: -1 });
    res.json(orders);
});

// @desc    Update order status (Admin)
// @route   PUT /api/orders/:id
// @access  Private/Admin
const updateOrderStatus = asyncHandler(async (req, res) => {
    const { status } = req.body;
    const order = await Order.findById(req.params.id);

    if (!order) {
        res.status(404);
        throw new Error('Order not found');
    }

    order.status = status;
    if (status === 'Delivered' && (order.payment_method === 'COD' || order.paymentMethod === 'COD')) {
        order.payment_status = 'Paid';
        if (order.paymentStatus) order.paymentStatus = 'Paid';
    }
    const updatedOrder = await order.save();

    const io = req.app.get('socketio');
    if (io) {
        io.emit('orderUpdated', {
            orderId: updatedOrder._id,
            status: updatedOrder.status,
            userId: updatedOrder.userId,
        });
    }

    res.json(updatedOrder);
});

// @desc    Update order feedback
// @route   PUT /api/orders/:id/feedback
// @access  Private
const updateOrderFeedback = asyncHandler(async (req, res) => {
    const { rating, feedback } = req.body;
    const order = await Order.findById(req.params.id);

    if (!order) {
        res.status(404);
        throw new Error('Order not found');
    }

    if (order.userId.toString() !== req.user._id.toString()) {
        res.status(401);
        throw new Error('Not authorized');
    }

    order.rating = rating;
    order.feedback = feedback;
    const updatedOrder = await order.save();

    res.json(updatedOrder);
});

module.exports = {
    getProducts,
    createProduct,
    createOrder,
    getMyOrders,
    getAllOrders,
    updateOrderStatus,
    updateOrderFeedback,
};
