const { query, withTransaction } = require('../config/db');
const { AppError, asyncHandler } = require('../middleware/errorHandler');
const { isValidUuid, sanitizeString } = require('../utils/validators');
const { logAudit, createNotification } = require('../services/auditService');

const ALLOWED_METHODS = ['Cash', 'GCash', 'Maya', 'Bank Transfer'];

const listPayments = asyncHandler(async (req, res) => {
  const conditions = [];
  const params = [];

  if (req.user.role === 'host') {
    params.push(req.user.id);
    conditions.push(`p.payer_id = $${params.length}`);
  } else if (req.user.role === 'lender') {
    params.push(req.user.id);
    conditions.push(`b.lender_id = $${params.length}`);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const { rows } = await query(
    `SELECT p.*,
            b.start_date, b.end_date, b.booking_status, b.total_amount AS booking_total,
            e.equipment_name,
            payer.full_name AS payer_name, payer.email AS payer_email,
            lender.full_name AS lender_name,
            verifier.full_name AS verifier_name
     FROM payments p
     JOIN bookings b ON b.id = p.booking_id
     JOIN equipment e ON e.id = b.equipment_id
     JOIN users payer ON payer.id = p.payer_id
     JOIN users lender ON lender.id = b.lender_id
     LEFT JOIN users verifier ON verifier.id = p.verified_by
     ${whereClause}
     ORDER BY p.created_at DESC`,
    params
  );

  res.status(200).json({
    success: true,
    message: 'Payment records retrieved.',
    data: rows,
  });
});

const submitPayment = asyncHandler(async (req, res) => {
  const bookingId = sanitizeString(req.body.booking_id, 60);
  const paymentMethod = sanitizeString(req.body.payment_method, 30);
  const referenceNumber = sanitizeString(req.body.reference_number || '', 120);
  const proofUrl = req.file
    ? `/uploads/${req.file.filename}`
    : sanitizeString(req.body.proof_of_payment_url || '', 500);

  if (!isValidUuid(bookingId)) {
    throw new AppError('Valid booking_id is required.', 400);
  }
  if (!ALLOWED_METHODS.includes(paymentMethod)) {
    throw new AppError(`Payment method must be one of: ${ALLOWED_METHODS.join(', ')}.`, 400);
  }
  if (paymentMethod !== 'Cash' && !referenceNumber && !proofUrl) {
    throw new AppError(
      'Please provide a reference number or proof of payment for digital/bank transfers.',
      400
    );
  }

  const payment = await withTransaction(async (client) => {
    const { rows: bookingRows } = await client.query(
      `SELECT b.*, e.equipment_name
       FROM bookings b
       JOIN equipment e ON e.id = b.equipment_id
       WHERE b.id = $1
       FOR UPDATE`,
      [bookingId]
    );

    if (bookingRows.length === 0) {
      throw new AppError('Booking not found.', 404);
    }

    const booking = bookingRows[0];
    if (req.user.role !== 'admin' && booking.host_id !== req.user.id) {
      throw new AppError('You can only submit payment for your own bookings.', 403);
    }

    if (['Rejected', 'Cancelled', 'Completed'].includes(booking.booking_status)) {
      throw new AppError(
        `Cannot submit payment for a booking with status "${booking.booking_status}".`,
        400
      );
    }

    const { rows: existingPayments } = await client.query(
      'SELECT * FROM payments WHERE booking_id = $1 FOR UPDATE',
      [bookingId]
    );

    let savedPayment;
    if (existingPayments.length > 0) {
      const existing = existingPayments[0];
      if (!['Unpaid', 'Rejected'].includes(existing.payment_status)) {
        throw new AppError(
          `A payment record already exists for this booking (Status: ${existing.payment_status}).`,
          409
        );
      }

      const { rows: updatedRows } = await client.query(
        `UPDATE payments
         SET payment_method = $1,
             reference_number = $2,
             proof_of_payment_url = COALESCE($3, proof_of_payment_url),
             amount = $4,
             payment_status = 'Pending Verification',
             verified_by = NULL,
             verified_at = NULL
         WHERE id = $5
         RETURNING *`,
        [
          paymentMethod,
          referenceNumber || null,
          proofUrl || null,
          booking.total_amount,
          existing.id,
        ]
      );
      savedPayment = updatedRows[0];
    } else {
      const { rows: insertedRows } = await client.query(
        `INSERT INTO payments (
           booking_id, payer_id, payment_method, reference_number,
           proof_of_payment_url, amount, payment_status
         )
         VALUES ($1, $2, $3, $4, $5, $6, 'Pending Verification')
         RETURNING *`,
        [
          bookingId,
          booking.host_id,
          paymentMethod,
          referenceNumber || null,
          proofUrl || null,
          booking.total_amount,
        ]
      );
      savedPayment = insertedRows[0];
    }

    await createNotification(
      {
        userId: booking.lender_id,
        title: 'Payment Submitted for Verification',
        message: `Host submitted a ${paymentMethod} payment (₱${Number(booking.total_amount).toLocaleString()}) for ${booking.equipment_name}.`,
      },
      client
    );

    await logAudit(
      {
        userId: req.user.id,
        action: 'PAYMENT_SUBMITTED',
        entityType: 'payment',
        entityId: savedPayment.id,
        details: { booking_id: bookingId, payment_method: paymentMethod, amount: booking.total_amount },
      },
      client
    );

    return savedPayment;
  });

  res.status(201).json({
    success: true,
    message: 'Payment submitted and awaiting verification.',
    data: payment,
  });
});

const verifyPayment = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!isValidUuid(id)) {
    throw new AppError('Invalid payment ID.', 400);
  }

  const nextStatus = sanitizeString(req.body.payment_status, 30);
  if (!['Verified', 'Rejected', 'Refunded'].includes(nextStatus)) {
    throw new AppError('payment_status must be Verified, Rejected, or Refunded.', 400);
  }

  const updated = await withTransaction(async (client) => {
    const { rows: paymentRows } = await client.query(
      `SELECT p.*, b.lender_id, b.host_id, b.booking_status, e.equipment_name
       FROM payments p
       JOIN bookings b ON b.id = p.booking_id
       JOIN equipment e ON e.id = b.equipment_id
       WHERE p.id = $1
       FOR UPDATE`,
      [id]
    );

    if (paymentRows.length === 0) {
      throw new AppError('Payment record not found.', 404);
    }

    const payment = paymentRows[0];
    if (req.user.role !== 'admin' && payment.lender_id !== req.user.id) {
      throw new AppError('Only an Admin or the booking Lender can verify this payment.', 403);
    }

    const { rows: updatedRows } = await client.query(
      `UPDATE payments
       SET payment_status = $1,
           verified_by = $2,
           verified_at = NOW()
       WHERE id = $3
       RETURNING *`,
      [nextStatus, req.user.id, id]
    );

    // Automatically confirm booking if payment is verified and booking is Approved or Awaiting Payment
    if (
      nextStatus === 'Verified' &&
      ['Approved', 'Awaiting Payment'].includes(payment.booking_status)
    ) {
      await client.query(
        `UPDATE bookings SET booking_status = 'Confirmed' WHERE id = $1`,
        [payment.booking_id]
      );
    }

    await createNotification(
      {
        userId: payment.host_id,
        title: `Payment ${nextStatus}`,
        message: `Your payment for ${payment.equipment_name} was marked as "${nextStatus}".`,
      },
      client
    );

    await logAudit(
      {
        userId: req.user.id,
        action: 'PAYMENT_VERIFIED',
        entityType: 'payment',
        entityId: id,
        details: { payment_status: nextStatus, booking_id: payment.booking_id },
      },
      client
    );

    return updatedRows[0];
  });

  res.status(200).json({
    success: true,
    message: `Payment marked as ${nextStatus}.`,
    data: updated,
  });
});

module.exports = {
  listPayments,
  submitPayment,
  verifyPayment,
};
