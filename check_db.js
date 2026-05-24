const mongoose = require('mongoose');
const dotenv = require('dotenv');
const path = require('path');

// Load env from the server directory
dotenv.config({ path: path.join(__dirname, 'server', '.env') });

const Event = require('./server/models/Event');
const User = require('./server/models/User');

const checkDB = async () => {
    try {
        await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/smartcity');
        console.log('Connected to MongoDB');

        const events = await Event.find({});
        console.log(`Total events in database: ${events.length}`);

        if (events.length > 0) {
            events.forEach((e, i) => {
                console.log(`Event ${i + 1}: ${e.title} (Area: ${e.area}, Creator ID: ${e.creator})`);
            });
        }

        const admins = await User.find({ role: 'Admin' });
        console.log(`Total admins: ${admins.length}`);

        process.exit(0);
    } catch (error) {
        console.error('Error checking DB:', error);
        process.exit(1);
    }
};

checkDB();
