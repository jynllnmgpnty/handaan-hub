const express = require('express');
const reviewController = require('../controllers/reviewController');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();

router.get('/', reviewController.listReviews);
router.post('/', authenticate, authorize('host', 'admin'), reviewController.createReview);

module.exports = router;
