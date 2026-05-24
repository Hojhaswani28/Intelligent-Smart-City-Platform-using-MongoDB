const mongoose = require('mongoose');
const Bus = require('./server/models/Bus');
require('dotenv').config({ path: './server/.env' });

async function checkBuses() {
    try {
        await mongoose.connect(process.env.MONGO_URI);
        console.log('Connected to DB');
        const buses = await Bus.find({});
        console.log('Current Buses:', JSON.stringify(buses, null, 2));
        mongoose.disconnect();
    } catch (err) {
        console.error('Error:', err);
    }
}

checkBuses();
