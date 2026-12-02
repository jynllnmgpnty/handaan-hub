const { query, withTransaction } = require('../config/db');
const { AppError, asyncHandler } = require('../middleware/errorHandler');
const {
  isValidUuid,
  calculateRentalDuration,
  sanitizeString,
} = require('../utils/validators');
const { normalizeTanauanAddress } = require('../config/tanauanBarangays');
const { logAudit, createNotification } = require('../services/auditService');

const ALLOWED_TRANSITIONS = {
  Pending: ['Approved', 'Awaiting Payment', 'Rejected', 'Cancelled'],
  Approved: ['Awaiting Payment', 'Confirmed', 'Cancelled'],
  'Awaiting Payment': ['Confirmed', 'Cancelled'],
  Confirmed: ['Ready for Pickup', 'Out for Delivery', 'Active Rental', 'Cancelled'],
  'Ready for Pickup': ['Active Rental', 'Completed'],
  'Out for Delivery': ['Active Rental', 'Completed'],
  'Active Rental': ['Completed'],
  Rejected: [],
  Completed: [],
  Cancelled: [],
};

const listBookings = asyncHandler(async (req, res) => {
  const statusFilter = sanitizeString(req.query.status || '', 40);
  const search = sanitizeString(req.query.search || '', 120);

  const conditions = [];
  const params = [];

  if (req.user.role === 'host') {
    params.push(req.user.id);
    conditions.push(`b.host_id = $${params.length}`);
  } else if (req.user.role === 'lender') {
    params.push(req.user.id);
    conditions.push(`b.lender_id = $${params.length}`);
  }

  if (statusFilter) {
    params.push(statusFilter);
    conditions.push(`b.booking_status = $${params.length}`);
  }

  if (search) {
    params.push(`%${search}%`);
    conditions.push(
      `(e.equipment_name ILIKE $${params.length} OR b.event_type ILIKE $${params.length} OR b.event_location ILIKE $${params.length})`
    );
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const { rows } = await query(
    `SELECT b.*,
            e.equipment_name, e.image_url AS equipment_image, e.barangay AS equipment_barangay,
            h.full_name AS host_name, h.phone AS host_phone, h.email AS host_email,
            l.full_name AS lender_name, l.phone AS lender_phone, l.barangay AS lender_barangay,
            p.id AS payment_id, p.payment_method, p.payment_status, p.reference_number, p.proof_of_payment_url,
            r.id AS review_id, r.rating AS review_rating
     FROM bookings b
     JOIN equipment e ON e.id = b.equipment_id
     JOIN users h ON h.id = b.host_id
     JOIN users l ON l.id = b.lender_id
     LEFT JOIN payments p ON p.booking_id = b.id
     LEFT JOIN reviews r ON r.booking_id = b.id
     ${whereClause}
     ORDER BY b.created_at DESC`,
    params
  );

  res.status(200).json({
    success: true,
    message: 'Bookings retrieved.',
    data: rows,
  });
});

const getBookingById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!isValidUuid(id)) {
    throw new AppError('Invalid booking ID.', 400);
  }

  const { rows } = await query(
    `SELECT b.*,
            e.equipment_name, e.image_url AS equipment_image, e.barangay AS equipment_barangay,
            h.full_name AS host_name, h.phone AS host_phone, h.email AS host_email,
            l.full_name AS lender_name, l.phone AS lender_phone, l.barangay AS lender_barangay,
            p.id AS payment_id, p.payment_method, p.payment_status, p.reference_number, p.proof_of_payment_url,
            r.id AS review_id, r.rating AS review_rating, r.comment AS review_comment
     FROM bookings b
     JOIN equipment e ON e.id = b.equipment_id
     JOIN users h ON h.id = b.host_id
     JOIN users l ON l.id = b.lender_id
     LEFT JOIN payments p ON p.booking_id = b.id
     LEFT JOIN reviews r ON r.booking_id = b.id
     WHERE b.id = $1`,
    [id]
  );

  if (rows.length === 0) {
    throw new AppError('Booking not found.', 404);
  }

  const booking = rows[0];
  if (
    req.user.role !== 'admin' &&
    booking.host_id !== req.user.id &&
    booking.lender_id !== req.user.id
  ) {
    throw new AppError('You are not authorized to view this booking.', 403);
  }

  res.status(200).json({
    success: true,
    message: 'Booking details retrieved.',
    data: booking,
  });
});

const createBooking = asyncHandler(async (req, res) => {
  if (req.user.role !== 'admin' && !normalizeTanauanAddress(req.user.barangay)) {
    throw new AppError(
      'Your account address is outside Tanauan City, Batangas. Please update your address to a Tanauan City barangay in your Profile before renting equipment.',
      403
    );
  }

  const equipmentId = sanitizeString(req.body.equipment_id, 60);
  const startDate = sanitizeString(req.body.start_date, 20);
  const endDate = sanitizeString(req.body.end_date, 20);
  const quantity = parseInt(req.body.quantity, 10);
  const eventType = sanitizeString(req.body.event_type, 100);
  const eventLocation = sanitizeString(req.body.event_location, 255);
  const additionalInstructions = sanitizeString(req.body.additional_instructions || '', 1000);

  if (!isValidUuid(equipmentId)) {
    throw new AppError('Please provide a valid equipment_id.', 400);
  }

  const duration = calculateRentalDuration(startDate, endDate);
  if (duration === null) {
    throw new AppError('Valid start_date and end_date (YYYY-MM-DD) are required.', 400);
  }
  if (duration < 1) {
    throw new AppError('End date must be on or after the start date.', 400);
  }

  const todayStr = new Date().toISOString().slice(0, 10);
  if (startDate < todayStr) {
    throw new AppError('Start date cannot be in the past.', 400);
  }

  if (!Number.isInteger(quantity) || quantity <= 0) {
    throw new AppError('Quantity must be a positive whole number.', 400);
  }
  if (!eventType) {
    throw new AppError('Event type is required.', 400);
  }
  if (!eventLocation) {
    throw new AppError('Event location is required.', 400);
  }

  const booking = await withTransaction(async (client) => {
    // Lock equipment row to prevent concurrent double-booking race conditions
    const { rows: eqRows } = await client.query(
      `SELECT id, lender_id, equipment_name, rental_price, available_quantity, listing_status
       FROM equipment
       WHERE id = $1
       FOR UPDATE`,
      [equipmentId]
    );

    if (eqRows.length === 0) {
      throw new AppError('Equipment listing not found.', 404);
    }

    const eq = eqRows[0];
    if (eq.listing_status !== 'approved' || eq.available_quantity <= 0) {
      throw new AppError('This equipment is currently unavailable for booking.', 400);
    }

    if (eq.lender_id === req.user.id) {
      throw new AppError('You cannot book your own equipment listing.', 400);
    }

    // Check overlapping reserved quantity for the requested date range
    const { rows: overlapRows } = await client.query(
      `SELECT COALESCE(SUM(quantity), 0)::int AS reserved_qty
       FROM bookings
       WHERE equipment_id = $1
         AND booking_status NOT IN ('Rejected', 'Cancelled', 'Completed')
         AND NOT (end_date < $2::date OR start_date > $3::date)`,
      [equipmentId, startDate, endDate]
    );

    const reservedQty = overlapRows[0].reserved_qty;
    const remainingQty = eq.available_quantity - reservedQty;

    if (quantity > remainingQty) {
      throw new AppError(
        remainingQty <= 0
          ? 'No units are available for the selected dates. Please choose different dates.'
          : `Only ${remainingQty} unit(s) available for the selected dates.`,
        409
      );
    }

    const dailyPrice = Number(eq.rental_price);
    const totalAmount = Number((dailyPrice * quantity * duration).toFixed(2));

    const { rows: insertedRows } = await client.query(
      `INSERT INTO bookings (
         host_id, equipment_id, lender_id, start_date, end_date, quantity,
         event_type, event_location, additional_instructions,
         rental_duration, daily_price, total_amount, booking_status
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, 'Pending')
       RETURNING *`,
      [
        req.user.id,
        equipmentId,
        eq.lender_id,
        startDate,
        endDate,
        quantity,
        eventType,
        eventLocation,
        additionalInstructions || null,
        duration,
        dailyPrice,
        totalAmount,
      ]
    );

    const created = insertedRows[0];

    await createNotification(
      {
        userId: eq.lender_id,
        title: 'New Booking Request',
        message: `${req.user.full_name} requested ${quantity}x ${eq.equipment_name} (${startDate} to ${endDate}).`,
      },
      client
    );

    await logAudit(
      {
        userId: req.user.id,
        action: 'BOOKING_CREATED',
        entityType: 'booking',
        entityId: created.id,
        details: {
          equipment_id: equipmentId,
          quantity,
          rental_duration: duration,
          total_amount: totalAmount,
        },
      },
      client
    );

    return created;
  });

  res.status(201).json({
    success: true,
    message: 'Booking created successfully.',
    data: booking,
  });
});

const updateBookingStatus = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!isValidUuid(id)) {
    throw new AppError('Invalid booking ID.', 400);
  }

  const nextStatus = sanitizeString(req.body.booking_status, 30);
  if (!nextStatus) {
    throw new AppError('booking_status is required.', 400);
  }

  const updated = await withTransaction(async (client) => {
    const { rows: bookingRows } = await client.query(
      `SELECT b.*, e.equipment_name
       FROM bookings b
       JOIN equipment e ON e.id = b.equipment_id
       WHERE b.id = $1
       FOR UPDATE`,
      [id]
    );

    if (bookingRows.length === 0) {
      throw new AppError('Booking not found.', 404);
    }

    const booking = bookingRows[0];
    const isAdmin = req.user.role === 'admin';
    const isLenderOwner = req.user.role === 'lender' && booking.lender_id === req.user.id;
    const isHostOwner = req.user.role === 'host' && booking.host_id === req.user.id;

    if (!isAdmin && !isLenderOwner && !isHostOwner) {
      throw new AppError('You are not authorized to update this booking.', 403);
    }

    // Host can only cancel eligible bookings
    if (isHostOwner && !isAdmin) {
      if (nextStatus !== 'Cancelled') {
        throw new AppError('Hosts can only cancel their eligible booking requests.', 403);
      }
      if (!['Pending', 'Approved', 'Awaiting Payment'].includes(booking.booking_status)) {
        throw new AppError(
          `Cannot cancel a booking that is already "${booking.booking_status}".`,
          400
        );
      }
    }

    const allowedNext = ALLOWED_TRANSITIONS[booking.booking_status] || [];
    if (!allowedNext.includes(nextStatus)) {
      throw new AppError(
        `Invalid status transition from "${booking.booking_status}" to "${nextStatus}".`,
        400
      );
    }

    const { rows: updatedRows } = await client.query(
      `UPDATE bookings
       SET booking_status = $1
       WHERE id = $2
       RETURNING *`,
      [nextStatus, id]
    );

    const notifyUserId = isHostOwner ? booking.lender_id : booking.host_id;
    await createNotification(
      {
        userId: notifyUserId,
        title: `Booking ${nextStatus}`,
        message: `Booking for ${booking.equipment_name} has been updated to "${nextStatus}".`,
      },
      client
    );

    await logAudit(
      {
        userId: req.user.id,
        action: 'BOOKING_STATUS_UPDATED',
        entityType: 'booking',
        entityId: id,
        details: { from: booking.booking_status, to: nextStatus },
      },
      client
    );

    return updatedRows[0];
  });

  res.status(200).json({
    success: true,
    message: `Booking status updated to ${nextStatus}.`,
    data: updated,
  });
});

module.exports = {
  listBookings,
  getBookingById,
  createBooking,
  updateBookingStatus,
};
