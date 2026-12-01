const express = require('express');
const bookingController = require('../controllers/bookingController');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();

router.use(authenticate);
router.get('/', bookingController.listBookings);
router.get('/:id', bookingController.getBookingById);
router.post('/', authorize('host', 'admin'), bookingController.createBooking);
router.patch('/:id/status', bookingController.updateBookingStatus);

module.exports = router;
