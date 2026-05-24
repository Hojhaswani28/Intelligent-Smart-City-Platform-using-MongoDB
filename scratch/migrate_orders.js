const mongoose = require('mongoose');
const dotenv = require('dotenv');
const Order = require('./server/models/Order');

dotenv.config({ path: './server/.env' });

async function migrate() {
    try {
        await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/smart-city');
        console.log('Connected to DB');

        const orders = await Order.find();
        let updatedCount = 0;

        for (let order of orders) {
            let changed = false;
            
            // Check for old fields (they might still exist in the doc even if not in the schema)
            const raw = order.toObject();
            
            if (!raw.payment_method && raw.paymentMethod) {
                order.payment_method = raw.paymentMethod;
                changed = true;
            } else if (!raw.payment_method) {
                order.payment_method = 'COD';
                changed = true;
            }

            if (!raw.payment_status && raw.paymentStatus) {
                order.payment_status = raw.paymentStatus;
                changed = true;
            } else if (!raw.payment_status) {
                order.payment_status = 'Pending';
                changed = true;
            }

            if (changed) {
                await order.save();
                updatedCount++;
            }
        }

        console.log(`Migration complete. Updated ${updatedCount} orders.`);
        process.exit(0);
    } catch (err) {
        console.error('Migration failed:', err);
        process.exit(1);
    }
}

migrate();
