const mongoose = require('mongoose');

const orderSchema = new mongoose.Schema(
    {
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            required: true,
            ref: 'User',
        },
        items: [
            {
                productId: {
                    type: mongoose.Schema.Types.ObjectId,
                    required: true,
                    ref: 'Product',
                },
                name: { type: String, required: true },
                quantity: { type: Number, required: true },
                price: { type: Number, required: true },
            },
        ],
        totalPrice: {
            type: Number,
            required: true,
        },
        status: {
            type: String,
            required: true,
            enum: ['Processing', 'Delivered', 'Cancelled'],
            default: 'Processing',
        },
        area: {
            type: String,
            required: true,
            lowercase: true,
            trim: true,
        },
        rating: {
            type: Number,
            min: 1,
            max: 5,
        },
        feedback: {
            type: String,
        },
        letter: {
            type: String,
        },
        doorNumber: { type: String, required: true },
        fullAddress: { type: String, required: true },
        landmark: { type: String, required: true },
        phone: { type: String, required: true },
        pincode: { type: String, required: true },
        payment_method: { type: String, default: 'COD' },
        payment_status: { type: String, default: 'Pending' },
    },
    {
        timestamps: true,
    }
);

const Order = mongoose.model('Order', orderSchema);

module.exports = Order;
