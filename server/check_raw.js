require('dotenv').config();
const mongoose = require('mongoose');

const check = async () => {
    try {
        await mongoose.connect('mongodb://localhost:27017/city-system');
        const Order = mongoose.connection.db.collection('orders');
        const sample = await Order.findOne({});
        console.log('Sample Order:', JSON.stringify(sample, null, 2));
        process.exit(0);
    } catch (err) {
        console.error(err);
        process.exit(1);
    }
};

check();
