const bcrypt = require('bcryptjs');
const { query } = require('../config/db');
const { AppError, asyncHandler } = require('../middleware/errorHandler');
const { sanitizeString, isValidUuid } = require('../utils/validators');
const { normalizeTanauanAddress } = require('../config/tanauanBarangays');
const { logAudit } = require('../services/auditService');

const getProfile = asyncHandler(async (req, res) => {
  res.status(200).json({
    success: true,
    message: 'User profile retrieved.',
    data: req.user,
  });
});

const updateProfile = asyncHandler(async (req, res) => {
  const fullName = sanitizeString(req.body.full_name, 120);
  const phone = sanitizeString(req.body.phone, 30);
  const barangay = sanitizeString(req.body.barangay, 120);
  const currentPassword = req.body.current_password;
  const newPassword = req.body.new_password;

  if (!fullName || fullName.length < 2) {
    throw new AppError('Full name must be at least 2 characters.', 400);
  }
  if (!barangay) {
    throw new AppError('Barangay / location is required.', 400);
  }

  let savedBarangay = barangay;
  if (req.user.role !== 'admin') {
    const normalized = normalizeTanauanAddress(barangay);
    if (!normalized) {
      throw new AppError(
        'Please select a valid barangay in Tanauan City, Batangas.',
        400
      );
    }
    savedBarangay = normalized;
  }

  let newPasswordHash = null;
  if (newPassword) {
    if (!currentPassword) {
      throw new AppError('Current password is required to set a new password.', 400);
    }
    if (typeof newPassword !== 'string' || newPassword.length < 8) {
      throw new AppError('New password must be at least 8 characters long.', 400);
    }

    const { rows: userRows } = await query('SELECT password_hash FROM users WHERE id = $1', [
      req.user.id,
    ]);
    const valid = await bcrypt.compare(currentPassword, userRows[0].password_hash);
    if (!valid) {
      throw new AppError('Current password is incorrect.', 400);
    }
    newPasswordHash = await bcrypt.hash(newPassword, 10);
  }

  const { rows } = await query(
    `UPDATE users
     SET full_name = $1,
         phone = $2,
         barangay = $3,
         password_hash = COALESCE($4, password_hash)
     WHERE id = $5
     RETURNING id, full_name, email, phone, role, barangay, account_status, created_at, updated_at`,
    [fullName, phone || null, savedBarangay, newPasswordHash, req.user.id]
  );

  // Clear any previous out-of-area notice once updated to a valid Tanauan City address
  if (normalizeTanauanAddress(savedBarangay)) {
    await query(
      "UPDATE notifications SET is_read = true WHERE user_id = $1 AND title = 'Service Area Notice — Tanauan City Only'",
      [req.user.id]
    );
  }

  await logAudit({
    userId: req.user.id,
    action: 'PROFILE_UPDATED',
    entityType: 'user',
    entityId: req.user.id,
  });

  res.status(200).json({
    success: true,
    message: 'Profile updated successfully.',
    data: rows[0],
  });
});

const getNotifications = asyncHandler(async (req, res) => {
  const { rows } = await query(
    `SELECT id, title, message, is_read, created_at
     FROM notifications
     WHERE user_id = $1
     ORDER BY created_at DESC
     LIMIT 30`,
    [req.user.id]
  );

  res.status(200).json({
    success: true,
    message: 'Notifications retrieved.',
    data: rows,
  });
});

const markNotificationRead = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!isValidUuid(id)) {
    throw new AppError('Invalid notification ID.', 400);
  }

  const { rows } = await query(
    `UPDATE notifications
     SET is_read = true
     WHERE id = $1 AND user_id = $2
     RETURNING id, is_read`,
    [id, req.user.id]
  );

  if (rows.length === 0) {
    throw new AppError('Notification not found.', 404);
  }

  res.status(200).json({
    success: true,
    message: 'Notification marked as read.',
    data: rows[0],
  });
});

const markAllNotificationsRead = asyncHandler(async (req, res) => {
  await query('UPDATE notifications SET is_read = true WHERE user_id = $1', [req.user.id]);
  res.status(200).json({
    success: true,
    message: 'All notifications marked as read.',
  });
});

module.exports = {
  getProfile,
  updateProfile,
  getNotifications,
  markNotificationRead,
  markAllNotificationsRead,
};
