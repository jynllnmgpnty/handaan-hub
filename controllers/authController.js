const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const env = require('../config/env');
const { query, withTransaction } = require('../config/db');
const { AppError, asyncHandler } = require('../middleware/errorHandler');
const { isValidEmail, sanitizeString } = require('../utils/validators');
const { normalizeTanauanAddress } = require('../config/tanauanBarangays');
const { logAudit, createNotification } = require('../services/auditService');

function signToken(user) {
  return jwt.sign(
    {
      sub: user.id,
      role: user.role,
      email: user.email,
    },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn }
  );
}

function setAuthCookie(res, token) {
  res.cookie('hh_token', token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.cookieSecure,
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
}

const register = asyncHandler(async (req, res) => {
  const fullName = sanitizeString(req.body.full_name, 120);
  const email = sanitizeString(req.body.email, 255).toLowerCase();
  const password = typeof req.body.password === 'string' ? req.body.password : '';
  const phone = sanitizeString(req.body.phone, 30);
  const role = sanitizeString(req.body.role || 'host', 20).toLowerCase();
  const barangay = sanitizeString(req.body.barangay, 120);

  if (!fullName || fullName.length < 2) {
    throw new AppError('Full name is required (at least 2 characters).', 400);
  }
  if (!isValidEmail(email)) {
    throw new AppError('Please provide a valid email address.', 400);
  }
  if (phone && !/^09\d{9}$/.test(phone)) {
    throw new AppError('Phone number must be exactly 11 digits starting with 09 (e.g. 09171234567).', 400);
  }
  if (password.length < 8) {
    throw new AppError('Password must be at least 8 characters long.', 400);
  }
  if (role === 'admin') {
    throw new AppError('Admin accounts cannot be created through public registration.', 403);
  }
  if (!['host', 'lender'].includes(role)) {
    throw new AppError('Role must be either host or lender.', 400);
  }
  const normalizedAddress = normalizeTanauanAddress(barangay);
  if (!normalizedAddress) {
    throw new AppError(
      'Registration is only available for residents of Tanauan City, Batangas. Please select a valid Tanauan City barangay.',
      400
    );
  }

  const existing = await query('SELECT id FROM users WHERE email = $1', [email]);
  if (existing.rows.length > 0) {
    throw new AppError('An account with this email already exists.', 409);
  }

  const passwordHash = await bcrypt.hash(password, 10);

  const user = await withTransaction(async (client) => {
    const { rows } = await client.query(
      `INSERT INTO users (full_name, email, password_hash, phone, role, barangay, account_status)
       VALUES ($1, $2, $3, $4, $5, $6, 'active')
       RETURNING id, full_name, email, phone, role, barangay, account_status, created_at`,
      [fullName, email, passwordHash, phone || null, role, normalizedAddress]
    );
    const created = rows[0];

    await logAudit(
      {
        userId: created.id,
        action: 'USER_REGISTERED',
        entityType: 'user',
        entityId: created.id,
        details: { role: created.role, barangay: created.barangay },
      },
      client
    );

    await createNotification(
      {
        userId: created.id,
        title: 'Welcome to Handaan Hub!',
        message:
          role === 'lender'
            ? 'Your Lender account is ready. Add your celebration equipment listings to start receiving requests.'
            : 'Your Host account is ready. Browse celebration equipment from trusted neighbors in your barangay.',
      },
      client
    );

    return created;
  });

  const token = signToken(user);
  setAuthCookie(res, token);

  res.status(201).json({
    success: true,
    message: 'Registration successful.',
    data: { user, token },
  });
});

const login = asyncHandler(async (req, res) => {
  const email = sanitizeString(req.body.email, 255).toLowerCase();
  const password = typeof req.body.password === 'string' ? req.body.password : '';

  if (!email || !password) {
    throw new AppError('Email and password are required.', 400);
  }

  const { rows } = await query(
    `SELECT id, full_name, email, password_hash, phone, role, barangay, account_status, created_at
     FROM users
     WHERE email = $1`,
    [email]
  );

  if (rows.length === 0) {
    throw new AppError('Invalid email or password.', 401);
  }

  const userRow = rows[0];
  const passwordMatches = await bcrypt.compare(password, userRow.password_hash);
  if (!passwordMatches) {
    throw new AppError('Invalid email or password.', 401);
  }

  if (userRow.account_status !== 'active') {
    throw new AppError('Your account is suspended or inactive. Contact an administrator.', 403);
  }

  const user = {
    id: userRow.id,
    full_name: userRow.full_name,
    email: userRow.email,
    phone: userRow.phone,
    role: userRow.role,
    barangay: userRow.barangay,
    account_status: userRow.account_status,
    created_at: userRow.created_at,
  };

  await logAudit({
    userId: user.id,
    action: 'USER_LOGIN',
    entityType: 'user',
    entityId: user.id,
  });

  const token = signToken(user);
  setAuthCookie(res, token);

  res.status(200).json({
    success: true,
    message: 'Login successful.',
    data: { user, token },
  });
});

const logout = asyncHandler(async (_req, res) => {
  res.clearCookie('hh_token', {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.cookieSecure,
  });
  res.status(200).json({
    success: true,
    message: 'Logged out successfully.',
  });
});

const getMe = asyncHandler(async (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Authenticated user retrieved.',
    data: { user: req.user },
  });
});

module.exports = {
  register,
  login,
  logout,
  getMe,
};
