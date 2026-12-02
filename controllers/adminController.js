const { query } = require('../config/db');
const { AppError, asyncHandler } = require('../middleware/errorHandler');
const { isValidUuid, sanitizeString } = require('../utils/validators');
const { logAudit, createNotification } = require('../services/auditService');

const getStats = asyncHandler(async (_req, res) => {
  const [usersRes, eqRes, bookingsRes, paymentsRes] = await Promise.all([
    query(`
      SELECT
        COUNT(*)::int AS total_users,
        COUNT(*) FILTER (WHERE role = 'host')::int AS total_hosts,
        COUNT(*) FILTER (WHERE role = 'lender')::int AS total_lenders,
        COUNT(*) FILTER (WHERE role = 'admin')::int AS total_admins
      FROM users
    `),
    query(`
      SELECT
        COUNT(*)::int AS total_equipment,
        COUNT(*) FILTER (WHERE listing_status = 'pending')::int AS pending_approvals,
        COUNT(*) FILTER (WHERE listing_status = 'approved')::int AS approved_equipment
      FROM equipment
    `),
    query(`
      SELECT
        COUNT(*)::int AS total_bookings,
        COUNT(*) FILTER (WHERE booking_status = 'Pending')::int AS pending_bookings,
        COUNT(*) FILTER (WHERE booking_status = 'Completed')::int AS completed_bookings,
        COUNT(*) FILTER (WHERE booking_status IN ('Confirmed', 'Ready for Pickup', 'Out for Delivery', 'Active Rental'))::int AS active_bookings
      FROM bookings
    `),
    query(`
      SELECT
        COUNT(*)::int AS total_transactions,
        COALESCE(SUM(amount) FILTER (WHERE payment_status = 'Verified'), 0)::numeric(12,2) AS total_verified_amount
      FROM payments
    `),
  ]);

  res.status(200).json({
    success: true,
    message: 'Platform statistics retrieved.',
    data: {
      ...usersRes.rows[0],
      ...eqRes.rows[0],
      ...bookingsRes.rows[0],
      ...paymentsRes.rows[0],
    },
  });
});

const listUsers = asyncHandler(async (req, res) => {
  const role = sanitizeString(req.query.role || '', 20);
  const search = sanitizeString(req.query.search || '', 120);

  const conditions = [];
  const params = [];

  if (role) {
    params.push(role);
    conditions.push(`role = $${params.length}`);
  }
  if (search) {
    params.push(`%${search}%`);
    conditions.push(`(full_name ILIKE $${params.length} OR email ILIKE $${params.length} OR barangay ILIKE $${params.length})`);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const { rows } = await query(
    `SELECT id, full_name, email, phone, role, barangay, account_status, created_at
     FROM users
     ${whereClause}
     ORDER BY created_at DESC`,
    params
  );

  res.status(200).json({
    success: true,
    message: 'Users retrieved.',
    data: rows,
  });
});

const updateUserStatus = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!isValidUuid(id)) {
    throw new AppError('Invalid user ID.', 400);
  }

  if (id === req.user.id) {
    throw new AppError('You cannot change your own account status.', 400);
  }

  const accountStatus = sanitizeString(req.body.account_status, 20).toLowerCase();
  if (!['active', 'suspended', 'pending'].includes(accountStatus)) {
    throw new AppError('Invalid account_status.', 400);
  }

  const { rows } = await query(
    `UPDATE users
     SET account_status = $1
     WHERE id = $2
     RETURNING id, full_name, email, role, account_status`,
    [accountStatus, id]
  );

  if (rows.length === 0) {
    throw new AppError('User not found.', 404);
  }

  await logAudit({
    userId: req.user.id,
    action: 'USER_STATUS_UPDATED',
    entityType: 'user',
    entityId: id,
    details: { account_status: accountStatus },
  });

  res.status(200).json({
    success: true,
    message: `User status updated to ${accountStatus}.`,
    data: rows[0],
  });
});

const updateEquipmentStatus = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!isValidUuid(id)) {
    throw new AppError('Invalid equipment ID.', 400);
  }

  const listingStatus = sanitizeString(req.body.listing_status, 20).toLowerCase();
  if (!['pending', 'approved', 'rejected', 'inactive'].includes(listingStatus)) {
    throw new AppError('Invalid listing_status.', 400);
  }

  const { rows } = await query(
    `UPDATE equipment
     SET listing_status = $1
     WHERE id = $2
     RETURNING *`,
    [listingStatus, id]
  );

  if (rows.length === 0) {
    throw new AppError('Equipment listing not found.', 404);
  }

  const eq = rows[0];
  await createNotification({
    userId: eq.lender_id,
    title: `Listing ${listingStatus.charAt(0).toUpperCase() + listingStatus.slice(1)}`,
    message: `Your equipment listing "${eq.equipment_name}" was marked as ${listingStatus} by Admin.`,
  });

  await logAudit({
    userId: req.user.id,
    action: 'EQUIPMENT_MODERATION',
    entityType: 'equipment',
    entityId: id,
    details: { listing_status: listingStatus },
  });

  res.status(200).json({
    success: true,
    message: `Equipment listing ${listingStatus}.`,
    data: eq,
  });
});

const createCategory = asyncHandler(async (req, res) => {
  const categoryName = sanitizeString(req.body.category_name, 100);
  const description = sanitizeString(req.body.description || '', 500);

  if (!categoryName || categoryName.length < 3) {
    throw new AppError('Category name is required (at least 3 characters).', 400);
  }

  const { rows } = await query(
    `INSERT INTO equipment_categories (category_name, description)
     VALUES ($1, $2)
     RETURNING *`,
    [categoryName, description || null]
  );

  await logAudit({
    userId: req.user.id,
    action: 'CATEGORY_CREATED',
    entityType: 'equipment_category',
    entityId: rows[0].id,
    details: { category_name: categoryName },
  });

  res.status(201).json({
    success: true,
    message: 'Category created successfully.',
    data: rows[0],
  });
});

const getAuditLogs = asyncHandler(async (req, res) => {
  const entityType = sanitizeString(req.query.entity_type || '', 50);
  const role = sanitizeString(req.query.role || '', 20).toLowerCase();
  const action = sanitizeString(req.query.action || '', 100);
  const search = sanitizeString(req.query.search || '', 120);

  const conditions = [];
  const params = [];

  if (entityType) {
    params.push(entityType);
    conditions.push(`a.entity_type = $${params.length}`);
  }
  if (role) {
    params.push(role);
    conditions.push(`u.role = $${params.length}`);
  }
  if (action) {
    params.push(action);
    conditions.push(`a.action = $${params.length}`);
  }
  if (search) {
    params.push(`%${search}%`);
    conditions.push(
      `(a.action ILIKE $${params.length} OR a.entity_type ILIKE $${params.length} OR COALESCE(u.full_name, '') ILIKE $${params.length})`
    );
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const { rows } = await query(
    `SELECT a.*, u.full_name AS actor_name, u.role AS actor_role
     FROM audit_logs a
     LEFT JOIN users u ON u.id = a.user_id
     ${whereClause}
     ORDER BY a.created_at DESC
     LIMIT 200`,
    params
  );

  res.status(200).json({
    success: true,
    message: 'Audit logs retrieved.',
    data: rows,
  });
});

const createReport = asyncHandler(async (req, res) => {
  const entityType = sanitizeString(req.body.entity_type, 30);
  const entityId = sanitizeString(req.body.entity_id, 60);
  const reason = sanitizeString(req.body.reason, 1000);

  if (!['equipment', 'booking', 'user'].includes(entityType)) {
    throw new AppError('entity_type must be equipment, booking, or user.', 400);
  }
  if (!isValidUuid(entityId)) {
    throw new AppError('Valid entity_id is required.', 400);
  }
  if (!reason || reason.length < 5) {
    throw new AppError('Please provide a clear reason (at least 5 characters).', 400);
  }

  const { rows } = await query(
    `INSERT INTO reports (reporter_id, entity_type, entity_id, reason)
     VALUES ($1, $2, $3, $4)
     RETURNING *`,
    [req.user.id, entityType, entityId, reason]
  );

  await logAudit({
    userId: req.user.id,
    action: 'REPORT_SUBMITTED',
    entityType,
    entityId,
    details: { report_id: rows[0].id },
  });

  res.status(201).json({
    success: true,
    message: 'Report submitted for administrator review.',
    data: rows[0],
  });
});

const listReports = asyncHandler(async (_req, res) => {
  const { rows } = await query(
    `SELECT r.*, u.full_name AS reporter_name, u.role AS reporter_role
     FROM reports r
     JOIN users u ON u.id = r.reporter_id
     ORDER BY r.created_at DESC`
  );

  res.status(200).json({
    success: true,
    message: 'Reports retrieved.',
    data: rows,
  });
});

const updateReportStatus = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!isValidUuid(id)) {
    throw new AppError('Invalid report ID.', 400);
  }

  const status = sanitizeString(req.body.status, 20);
  const adminNotes = sanitizeString(req.body.admin_notes || '', 500);

  if (!['open', 'reviewed', 'resolved', 'dismissed'].includes(status)) {
    throw new AppError('Invalid report status.', 400);
  }

  const { rows } = await query(
    `UPDATE reports
     SET status = $1, admin_notes = $2
     WHERE id = $3
     RETURNING *`,
    [status, adminNotes || null, id]
  );

  if (rows.length === 0) {
    throw new AppError('Report not found.', 404);
  }

  await logAudit({
    userId: req.user.id,
    action: 'REPORT_UPDATED',
    entityType: 'report',
    entityId: id,
    details: { status },
  });

  res.status(200).json({
    success: true,
    message: 'Report updated.',
    data: rows[0],
  });
});

module.exports = {
  getStats,
  listUsers,
  updateUserStatus,
  updateEquipmentStatus,
  createCategory,
  getAuditLogs,
  createReport,
  listReports,
  updateReportStatus,
};
