const express = require('express');
const dotenv = require('dotenv');
const cors = require('cors');
const http = require('http');
const { Server } = require('socket.io');
const connectDB = require('./config/db');
const { notFound, errorHandler } = require('./middleware/errorMiddleware');

dotenv.config();

connectDB();

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
    cors: {
        origin: '*',
    },
});

app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

// Routes
app.use('/api/users', require('./routes/userRoutes'));
app.use('/api/traffic', require('./routes/trafficRoutes'));
app.use('/api/waste', require('./routes/wasteRoutes'));
app.use('/api/utility', require('./routes/utilityRoutes'));
app.use('/api/safety', require('./routes/safetyRoutes'));
app.use('/api/announcements', require('./routes/announcementRoutes'));
app.use('/api/feedback', require('./routes/feedbackRoutes'));
app.use('/api/city-score', require('./routes/cityScoreRoutes'));
app.use('/api/events', require('./routes/eventRoutes'));
app.use('/api/commerce', require('./routes/commerceRoutes'));
app.use('/api/bookings', require('./routes/bookingRoutes'));
app.use('/api/notifications', require('./routes/notificationRoutes'));
app.use('/api/gov-services', require('./routes/govServiceRoutes'));
app.use('/api/emergency', require('./routes/emergencyRoutes'));
app.use('/api/transport', require('./routes/transportRoutes'));
app.use('/api/smart-transport', require('./routes/smartTransportRoutes'));

app.use('/uploads', express.static('uploads'));

app.get('/', (req, res) => {
    res.send('Smart City API is running...');
});

// Socket.io
io.on('connection', (socket) => {
    console.log('A user connected:', socket.id);

    socket.on('disconnect', () => {
        console.log('User disconnected');
    });
});

// Make io accessible to our routers
app.set('socketio', io);

app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

server.listen(PORT, console.log(`Server running in ${process.env.NODE_ENV} mode on port ${PORT}`));
