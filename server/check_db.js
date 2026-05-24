const mongoose = require('mongoose');
const dotenv = require('dotenv');

dotenv.config();

const Event = require('./models/Event');
const User = require('./models/User');
const Product = require('./models/Product');

const checkDB = async () => {
    try {
        await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/smartcity');
        console.log('Connected to MongoDB');

        const events = await Event.find({});
        console.log(`Total events in database: ${events.length}`);

        const products = await Product.find({});
        console.log(`Total products in database: ${products.length}`);
        products.forEach(p => console.log(`Product: ${p.name}, Area: ${p.area}, Price: ${p.price}`));

        if (events.length > 0) {
            events.forEach((e, i) => {
                console.log(`Event ${i + 1}: ${e.title} (Area: ${e.area}, Creator ID: ${e.creator})`);
            });
        } else {
            console.log('NO EVENTS FOUND IN DATABASE');
        }

        const users = await User.find({});
        console.log(`Total users: ${users.length}`);
        users.forEach(u => console.log(`User: ${u.name}, Email: ${u.email}, Area: ${u.area}, Role: ${u.role}`));

        const admins = await User.find({ role: 'Admin' });
        console.log(`Total admins: ${admins.length}`);
        if (admins.length > 0) {
            admins.forEach(admin => console.log(`Admin: ${admin.name}, Email: ${admin.email}`));
        }

        process.exit(0);
    } catch (error) {
        console.error('Error checking DB:', error);
        process.exit(1);
    }
};

checkDB();
