const express = require('express');
const authRoutes = require('./authRoutes');
const userRoutes = require('./userRoutes');
const equipmentRoutes = require('./equipmentRoutes');
const bookingRoutes = require('./bookingRoutes');
const paymentRoutes = require('./paymentRoutes');
const reviewRoutes = require('./reviewRoutes');
const adminRoutes = require('./adminRoutes');
const userController = require('../controllers/userController');
const adminController = require('../controllers/adminController');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/equipment', equipmentRoutes);
router.use('/bookings', bookingRoutes);
router.use('/payments', paymentRoutes);
router.use('/reviews', reviewRoutes);
router.use('/admin', adminRoutes);

router.get('/notifications', authenticate, userController.getNotifications);
router.patch('/notifications/read-all', authenticate, userController.markAllNotificationsRead);
router.patch('/notifications/:id/read', authenticate, userController.markNotificationRead);
router.post('/reports', authenticate, adminController.createReport);

module.exports = router;
