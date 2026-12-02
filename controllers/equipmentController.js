const { query, withTransaction } = require('../config/db');
const { AppError, asyncHandler } = require('../middleware/errorHandler');
const { isValidUuid, sanitizeString } = require('../utils/validators');
const { normalizeTanauanAddress } = require('../config/tanauanBarangays');
const { logAudit, createNotification } = require('../services/auditService');

const getCategories = asyncHandler(async (_req, res) => {
  const { rows } = await query(
    `SELECT c.id, c.category_name, c.description,
            COUNT(e.id) FILTER (WHERE e.listing_status = 'approved')::int AS equipment_count
     FROM equipment_categories c
     LEFT JOIN equipment e ON e.category_id = c.id
     GROUP BY c.id
     ORDER BY c.id ASC`
  );

  res.status(200).json({
    success: true,
    message: 'Equipment categories retrieved.',
    data: rows,
  });
});

const listEquipment = asyncHandler(async (req, res) => {
  const search = sanitizeString(req.query.search || '', 120);
  const category = req.query.category ? sanitizeString(req.query.category, 100) : '';
  const barangay = sanitizeString(req.query.barangay || '', 120);
  const sort = sanitizeString(req.query.sort || 'newest', 30);
  const mine = req.query.mine === 'true';
  const showAll = req.query.all === 'true';
  const availableOnly = req.query.availableOnly === 'true';
  const statusFilter = sanitizeString(req.query.status || '', 30);

  const conditions = [];
  const params = [];

  if (mine) {
    if (!req.user) {
      throw new AppError('Authentication required to view your listings.', 401);
    }
    params.push(req.user.id);
    conditions.push(`e.lender_id = $${params.length}`);
  } else if (showAll && req.user && req.user.role === 'admin') {
    if (statusFilter) {
      params.push(statusFilter);
      conditions.push(`e.listing_status = $${params.length}`);
    }
  } else {
    conditions.push(`e.listing_status = 'approved'`);
  }

  if (search) {
    params.push(`%${search}%`);
    conditions.push(
      `(e.equipment_name ILIKE $${params.length} OR e.description ILIKE $${params.length})`
    );
  }

  if (category) {
    if (/^\d+$/.test(category)) {
      params.push(parseInt(category, 10));
      conditions.push(`e.category_id = $${params.length}`);
    } else {
      params.push(`%${category}%`);
      conditions.push(`c.category_name ILIKE $${params.length}`);
    }
  }

  if (barangay) {
    params.push(`%${barangay}%`);
    conditions.push(`e.barangay ILIKE $${params.length}`);
  }

  if (availableOnly) {
    conditions.push(`e.available_quantity > 0`);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  let orderBy = 'e.created_at DESC';
  if (sort === 'price_asc') orderBy = 'e.rental_price ASC';
  else if (sort === 'price_desc') orderBy = 'e.rental_price DESC';
  else if (sort === 'name_asc') orderBy = 'e.equipment_name ASC';

  const { rows } = await query(
    `SELECT e.id, e.lender_id, e.category_id, c.category_name,
            e.equipment_name, e.description, e.rental_price, e.price_unit,
            e.available_quantity, e.barangay, e.image_url, e.listing_status,
            e.created_at, e.updated_at,
            u.full_name AS lender_name, u.barangay AS lender_barangay,
            COALESCE(ROUND(AVG(r.rating)::numeric, 1), 0)::float AS avg_rating,
            COUNT(DISTINCT r.id)::int AS review_count
     FROM equipment e
     JOIN equipment_categories c ON c.id = e.category_id
     JOIN users u ON u.id = e.lender_id
     LEFT JOIN reviews r ON r.equipment_id = e.id
     ${whereClause}
     GROUP BY e.id, c.category_name, u.full_name, u.barangay
     ORDER BY ${orderBy}`,
    params
  );

  res.status(200).json({
    success: true,
    message: 'Equipment listings retrieved.',
    data: rows,
  });
});

const getEquipmentById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!isValidUuid(id)) {
    throw new AppError('Invalid equipment ID.', 400);
  }

  const { rows } = await query(
    `SELECT e.id, e.lender_id, e.category_id, c.category_name,
            e.equipment_name, e.description, e.rental_price, e.price_unit,
            e.available_quantity, e.barangay, e.image_url, e.listing_status,
            e.created_at, e.updated_at,
            u.full_name AS lender_name, u.phone AS lender_phone, u.barangay AS lender_barangay,
            COALESCE(ROUND(AVG(r.rating)::numeric, 1), 0)::float AS avg_rating,
            COUNT(DISTINCT r.id)::int AS review_count
     FROM equipment e
     JOIN equipment_categories c ON c.id = e.category_id
     JOIN users u ON u.id = e.lender_id
     LEFT JOIN reviews r ON r.equipment_id = e.id
     WHERE e.id = $1
     GROUP BY e.id, c.category_name, u.full_name, u.phone, u.barangay`,
    [id]
  );

  if (rows.length === 0) {
    throw new AppError('Equipment listing not found.', 404);
  }

  const item = rows[0];
  const isOwnerOrAdmin =
    req.user && (req.user.role === 'admin' || req.user.id === item.lender_id);
  if (item.listing_status !== 'approved' && !isOwnerOrAdmin) {
    throw new AppError('Equipment listing is not available.', 404);
  }

  const { rows: reviews } = await query(
    `SELECT r.id, r.rating, r.comment, r.created_at, u.full_name AS host_name
     FROM reviews r
     JOIN users u ON u.id = r.host_id
     WHERE r.equipment_id = $1
     ORDER BY r.created_at DESC
     LIMIT 20`,
    [id]
  );

  const { rows: reservations } = await query(
    `SELECT start_date, end_date, quantity, booking_status
     FROM bookings
     WHERE equipment_id = $1
       AND booking_status NOT IN ('Rejected', 'Cancelled', 'Completed')
       AND end_date >= CURRENT_DATE
     ORDER BY start_date ASC`,
    [id]
  );

  res.status(200).json({
    success: true,
    message: 'Equipment details retrieved.',
    data: {
      ...item,
      reviews,
      upcoming_reservations: reservations,
    },
  });
});

const createEquipment = asyncHandler(async (req, res) => {
  if (req.user.role !== 'admin' && !normalizeTanauanAddress(req.user.barangay)) {
    throw new AppError(
      'Your account address is outside Tanauan City, Batangas. Please update your address to a Tanauan City barangay in your Profile before lending equipment.',
      403
    );
  }

  const equipmentName = sanitizeString(req.body.equipment_name, 160);
  const description = sanitizeString(req.body.description, 2000);
  const categoryId = parseInt(req.body.category_id, 10);
  const rentalPrice = parseFloat(req.body.rental_price);
  const availableQuantity = parseInt(req.body.available_quantity, 10);
  const barangay = sanitizeString(req.body.barangay || req.user.barangay, 120);
  const priceUnit = sanitizeString(req.body.price_unit || 'per day', 20) || 'per day';
  let imageUrl = req.file
    ? `/uploads/${req.file.filename}`
    : sanitizeString(req.body.image_url || '', 500);

  const CATEGORY_DEFAULT_IMAGES = {
    1: '/images/equipment/monoblock-chairs.jpg',
    2: '/images/equipment/party-tent.jpg',
    3: '/images/equipment/videoke.jpg',
    4: '/images/equipment/cooking-pot.jpg',
    5: '/images/equipment/backdrop-arch.jpg',
    6: '/images/equipment/misting-fan.jpg',
  };

  if (!imageUrl) {
    imageUrl = CATEGORY_DEFAULT_IMAGES[categoryId] || '/images/equipment/party-tent.jpg';
  }

  if (!equipmentName || equipmentName.length < 3) {
    throw new AppError('Equipment name is required (at least 3 characters).', 400);
  }
  if (!description || description.length < 10) {
    throw new AppError('Description is required (at least 10 characters).', 400);
  }
  if (!Number.isInteger(categoryId) || categoryId <= 0) {
    throw new AppError('Please select a valid equipment category.', 400);
  }
  if (!Number.isFinite(rentalPrice) || rentalPrice <= 0) {
    throw new AppError('Rental price must be greater than 0.', 400);
  }
  if (!Number.isInteger(availableQuantity) || availableQuantity < 0) {
    throw new AppError('Available quantity must be 0 or greater.', 400);
  }
  if (!barangay) {
    throw new AppError('Barangay / location is required.', 400);
  }

  const catCheck = await query('SELECT id FROM equipment_categories WHERE id = $1', [categoryId]);
  if (catCheck.rows.length === 0) {
    throw new AppError('Selected category does not exist.', 400);
  }

  const initialStatus = req.user.role === 'admin' ? 'approved' : 'pending';

  const created = await withTransaction(async (client) => {
    const { rows } = await client.query(
      `INSERT INTO equipment (
         lender_id, category_id, equipment_name, description,
         rental_price, price_unit, available_quantity, barangay, image_url, listing_status
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
       RETURNING *`,
      [
        req.user.id,
        categoryId,
        equipmentName,
        description,
        rentalPrice,
        priceUnit,
        availableQuantity,
        barangay,
        imageUrl,
        initialStatus,
      ]
    );
    const eq = rows[0];

    await logAudit(
      {
        userId: req.user.id,
        action: 'EQUIPMENT_CREATED',
        entityType: 'equipment',
        entityId: eq.id,
        details: { equipment_name: eq.equipment_name, listing_status: eq.listing_status },
      },
      client
    );

    if (initialStatus === 'pending') {
      const { rows: admins } = await client.query(
        `SELECT id FROM users WHERE role = 'admin' AND account_status = 'active'`
      );
      for (const admin of admins) {
        await createNotification(
          {
            userId: admin.id,
            title: 'New Equipment Listing Pending Approval',
            message: `${req.user.full_name} submitted "${eq.equipment_name}" for review.`,
          },
          client
        );
      }
    }

    return eq;
  });

  res.status(201).json({
    success: true,
    message:
      initialStatus === 'pending'
        ? 'Equipment listing created and submitted for admin approval.'
        : 'Equipment listing created and published.',
    data: created,
  });
});

const updateEquipment = asyncHandler(async (req, res) => {
  if (req.user.role !== 'admin' && !normalizeTanauanAddress(req.user.barangay)) {
    throw new AppError(
      'Your account address is outside Tanauan City, Batangas. Please update your address to a Tanauan City barangay in your Profile before managing listings.',
      403
    );
  }

  const { id } = req.params;
  if (!isValidUuid(id)) {
    throw new AppError('Invalid equipment ID.', 400);
  }

  const { rows: existingRows } = await query('SELECT * FROM equipment WHERE id = $1', [id]);
  if (existingRows.length === 0) {
    throw new AppError('Equipment listing not found.', 404);
  }

  const existing = existingRows[0];
  if (req.user.role !== 'admin' && existing.lender_id !== req.user.id) {
    throw new AppError('You do not have permission to update this equipment listing.', 403);
  }

  const equipmentName =
    req.body.equipment_name !== undefined
      ? sanitizeString(req.body.equipment_name, 160)
      : existing.equipment_name;
  const description =
    req.body.description !== undefined
      ? sanitizeString(req.body.description, 2000)
      : existing.description;
  const categoryId =
    req.body.category_id !== undefined ? parseInt(req.body.category_id, 10) : existing.category_id;
  const rentalPrice =
    req.body.rental_price !== undefined ? parseFloat(req.body.rental_price) : Number(existing.rental_price);
  const availableQuantity =
    req.body.available_quantity !== undefined
      ? parseInt(req.body.available_quantity, 10)
      : existing.available_quantity;
  const barangay =
    req.body.barangay !== undefined ? sanitizeString(req.body.barangay, 120) : existing.barangay;

  let imageUrl = existing.image_url;
  if (req.file) {
    imageUrl = `/uploads/${req.file.filename}`;
  } else if (req.body.image_url !== undefined && sanitizeString(req.body.image_url, 500)) {
    imageUrl = sanitizeString(req.body.image_url, 500);
  }

  let listingStatus = existing.listing_status;
  if (req.body.listing_status !== undefined) {
    const requestedStatus = sanitizeString(req.body.listing_status, 20).toLowerCase();
    if (req.user.role === 'admin') {
      if (!['pending', 'approved', 'rejected', 'inactive'].includes(requestedStatus)) {
        throw new AppError('Invalid listing status.', 400);
      }
      listingStatus = requestedStatus;
    } else {
      // Lenders may deactivate or re-submit for approval, or reactivate if previously approved
      if (requestedStatus === 'inactive') {
        listingStatus = 'inactive';
      } else if (requestedStatus === 'pending' || requestedStatus === 'approved') {
        if (existing.listing_status === 'inactive') {
          listingStatus = 'approved';
        } else if (existing.listing_status === 'rejected') {
          listingStatus = 'pending';
        } else {
          listingStatus = existing.listing_status;
        }
      } else {
        throw new AppError('Lenders can only deactivate or resubmit their listings.', 403);
      }
    }
  }

  if (!equipmentName || equipmentName.length < 3) {
    throw new AppError('Equipment name must be at least 3 characters.', 400);
  }
  if (!description || description.length < 10) {
    throw new AppError('Description must be at least 10 characters.', 400);
  }
  if (!Number.isFinite(rentalPrice) || rentalPrice <= 0) {
    throw new AppError('Rental price must be greater than 0.', 400);
  }
  if (!Number.isInteger(availableQuantity) || availableQuantity < 0) {
    throw new AppError('Available quantity must be 0 or greater.', 400);
  }

  const { rows } = await query(
    `UPDATE equipment
     SET equipment_name = $1,
         description = $2,
         category_id = $3,
         rental_price = $4,
         available_quantity = $5,
         barangay = $6,
         image_url = $7,
         listing_status = $8
     WHERE id = $9
     RETURNING *`,
    [
      equipmentName,
      description,
      categoryId,
      rentalPrice,
      availableQuantity,
      barangay,
      imageUrl,
      listingStatus,
      id,
    ]
  );

  await logAudit({
    userId: req.user.id,
    action: 'EQUIPMENT_UPDATED',
    entityType: 'equipment',
    entityId: id,
    details: { listing_status: listingStatus, rental_price: rentalPrice, available_quantity: availableQuantity },
  });

  res.status(200).json({
    success: true,
    message: 'Equipment listing updated successfully.',
    data: rows[0],
  });
});

const deleteEquipment = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!isValidUuid(id)) {
    throw new AppError('Invalid equipment ID.', 400);
  }

  const { rows: existingRows } = await query('SELECT * FROM equipment WHERE id = $1', [id]);
  if (existingRows.length === 0) {
    throw new AppError('Equipment listing not found.', 404);
  }

  const existing = existingRows[0];
  if (req.user.role !== 'admin' && existing.lender_id !== req.user.id) {
    throw new AppError('You do not have permission to delete this listing.', 403);
  }

  const activeBookings = await query(
    `SELECT COUNT(*)::int AS cnt
     FROM bookings
     WHERE equipment_id = $1
       AND booking_status NOT IN ('Rejected', 'Cancelled', 'Completed')`,
    [id]
  );

  if (activeBookings.rows[0].cnt > 0) {
    throw new AppError(
      'Cannot delete equipment with ongoing or pending bookings. Deactivate it instead.',
      409
    );
  }

  await query(`UPDATE equipment SET listing_status = 'inactive' WHERE id = $1`, [id]);

  await logAudit({
    userId: req.user.id,
    action: 'EQUIPMENT_DEACTIVATED',
    entityType: 'equipment',
    entityId: id,
  });

  res.status(200).json({
    success: true,
    message: 'Equipment listing deactivated.',
  });
});

module.exports = {
  getCategories,
  listEquipment,
  getEquipmentById,
  createEquipment,
  updateEquipment,
  deleteEquipment,
};
