const mongoose = require('mongoose');

const productSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
        },
        category: {
            type: String,
            required: true,
        },
        price: {
            type: Number,
            required: true,
        },
        availability: {
            type: Boolean,
            default: true,
        },
        location: {
            type: String,
            required: true,
        },
        area: {
            type: String,
            required: true,
            lowercase: true,
            trim: true,
        },
        vendor: {
            type: String,
            required: true,
        },
        image: {
            type: String,
        },
    },
    {
        timestamps: true,
    }
);

const Product = mongoose.model('Product', productSchema);

module.exports = Product;
