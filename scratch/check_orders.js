const mongoose = require('mongoose');
const Order = require('./server/models/Order');
const dotenv = require('dotenv');

dotenv.config({ path: './server/.env' });

async function checkOrders() {
    try {
        await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/smart-city');
        console.log('Connected to DB');
        
        const orders = await Order.find().sort({ createdAt: -1 }).limit(5);
        console.log('Last 5 orders:');
        orders.forEach(o => {
            console.log(`ID: ${o._id}, Status: ${o.payment_status}, Method: ${o.payment_method}`);
        });
        
        process.exit(0);
    } catch (err) {
        console.error(err);
        process.exit(1);
    }
}

checkOrders();
