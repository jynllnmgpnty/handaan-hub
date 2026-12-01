const { query, withTransaction } = require('../config/db');
const { AppError, asyncHandler } = require('../middleware/errorHandler');
const { isValidUuid, sanitizeString } = require('../utils/validators');
const { logAudit, createNotification } = require('../services/auditService');

const listReviews = asyncHandler(async (req, res) => {
  const equipmentId = sanitizeString(req.query.equipment_id || '', 60);
  const lenderId = sanitizeString(req.query.lender_id || '', 60);

  const conditions = [];
  const params = [];

  if (equipmentId) {
    if (!isValidUuid(equipmentId)) throw new AppError('Invalid equipment_id.', 400);
    params.push(equipmentId);
    conditions.push(`r.equipment_id = $${params.length}`);
  }
  if (lenderId) {
    if (!isValidUuid(lenderId)) throw new AppError('Invalid lender_id.', 400);
    params.push(lenderId);
    conditions.push(`r.lender_id = $${params.length}`);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const { rows } = await query(
    `SELECT r.*, u.full_name AS host_name, e.equipment_name, l.full_name AS lender_name
     FROM reviews r
     JOIN users u ON u.id = r.host_id
     JOIN equipment e ON e.id = r.equipment_id
     JOIN users l ON l.id = r.lender_id
     ${whereClause}
     ORDER BY r.created_at DESC
     LIMIT 50`,
    params
  );

  res.status(200).json({
    success: true,
    message: 'Reviews retrieved.',
    data: rows,
  });
});

const createReview = asyncHandler(async (req, res) => {
  const bookingId = sanitizeString(req.body.booking_id, 60);
  const rating = parseInt(req.body.rating, 10);
  const comment = sanitizeString(req.body.comment || '', 1000);

  if (!isValidUuid(bookingId)) {
    throw new AppError('Valid booking_id is required.', 400);
  }
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    throw new AppError('Rating must be a whole number from 1 to 5.', 400);
  }

  const review = await withTransaction(async (client) => {
    const { rows: bookingRows } = await client.query(
      `SELECT b.*, e.equipment_name
       FROM bookings b
       JOIN equipment e ON e.id = b.equipment_id
       WHERE b.id = $1`,
      [bookingId]
    );

    if (bookingRows.length === 0) {
      throw new AppError('Booking not found.', 404);
    }

    const booking = bookingRows[0];
    if (booking.host_id !== req.user.id && req.user.role !== 'admin') {
      throw new AppError('You can only review your own completed bookings.', 403);
    }
    if (booking.booking_status !== 'Completed') {
      throw new AppError('Reviews can only be submitted after a booking is Completed.', 400);
    }

    const { rows: existing } = await client.query(
      'SELECT id FROM reviews WHERE booking_id = $1',
      [bookingId]
    );
    if (existing.length > 0) {
      throw new AppError('You have already submitted a review for this booking.', 409);
    }

    const { rows: inserted } = await client.query(
      `INSERT INTO reviews (booking_id, host_id, lender_id, equipment_id, rating, comment)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [bookingId, booking.host_id, booking.lender_id, booking.equipment_id, rating, comment || null]
    );

    await createNotification(
      {
        userId: booking.lender_id,
        title: 'New Equipment Review',
        message: `${req.user.full_name} rated ${booking.equipment_name} ${rating}/5 stars.`,
      },
      client
    );

    await logAudit(
      {
        userId: req.user.id,
        action: 'REVIEW_CREATED',
        entityType: 'review',
        entityId: inserted[0].id,
        details: { booking_id: bookingId, rating },
      },
      client
    );

    return inserted[0];
  });

  res.status(201).json({
    success: true,
    message: 'Review submitted successfully.',
    data: review,
  });
});

module.exports = {
  listReviews,
  createReview,
};
