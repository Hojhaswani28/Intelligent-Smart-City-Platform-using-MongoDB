const jwt = require('jsonwebtoken');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.join(__dirname, '.env') });

const secret = process.env.JWT_SECRET || 'supersecretkey123';
const id = '6991522498514e72a320ee9c'; // Use an existing user ID from previous check

const token = jwt.sign({ id }, secret, { expiresIn: '1d' });
console.log(token);
