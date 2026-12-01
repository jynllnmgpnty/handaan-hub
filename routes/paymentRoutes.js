const express = require('express');
const paymentController = require('../controllers/paymentController');
const { authenticate, authorize } = require('../middleware/auth');
const { uploadImage } = require('../middleware/upload');

const router = express.Router();

router.use(authenticate);
router.get('/', paymentController.listPayments);
router.post(
  '/',
  authorize('host', 'admin'),
  uploadImage.single('proof'),
  paymentController.submitPayment
);
router.patch(
  '/:id/verify',
  authorize('lender', 'admin'),
  paymentController.verifyPayment
);

module.exports = router;
