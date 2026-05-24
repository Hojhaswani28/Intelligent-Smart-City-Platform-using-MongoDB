require('dotenv').config();
const mongoose = require('mongoose');

// Use a simplified schema for migration to avoid validation errors
const orderSchema = new mongoose.Schema({}, { strict: false });
const Order = mongoose.model('Order_Migration', orderSchema, 'orders');

const migrate = async () => {
    try {
        await mongoose.connect('mongodb://localhost:27017/smartcity');
        console.log('Connected to Database');

        const result = await Order.updateMany(
            { doorNumber: { $exists: false } },
            {
                $set: {
                    doorNumber: "LEGACY-001",
                    fullAddress: "Pre-existing order in system",
                    landmark: "System Migration",
                    phone: "9999999999",
                    pincode: "000000"
                }
            }
        );

        console.log(`Successfully migrated ${result.modifiedCount} orders.`);
        process.exit(0);
    } catch (err) {
        console.error('Migration failed:', err);
        process.exit(1);
    }
};

migrate();
