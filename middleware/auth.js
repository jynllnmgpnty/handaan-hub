const jwt = require('jsonwebtoken');
const env = require('../config/env');
const { query } = require('../config/db');
const { AppError } = require('./errorHandler');

function extractToken(req) {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  if (req.cookies && req.cookies.hh_token) {
    return req.cookies.hh_token;
  }
  return null;
}

async function loadUserFromToken(token) {
  const decoded = jwt.verify(token, env.jwtSecret);
  const { rows } = await query(
    `SELECT id, full_name, email, phone, role, barangay, account_status, created_at
     FROM users
     WHERE id = $1`,
    [decoded.sub]
  );

  if (rows.length === 0) {
    throw new AppError('User account no longer exists.', 401);
  }

  const user = rows[0];
  if (user.account_status !== 'active') {
    throw new AppError('Your account is suspended or inactive. Contact an administrator.', 403);
  }

  return user;
}

async function authenticate(req, res, next) {
  try {
    const token = extractToken(req);
    if (!token) {
      return next(new AppError('Authentication required. Please log in.', 401));
    }

    req.user = await loadUserFromToken(token);
    return next();
  } catch (err) {
    if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
      return next(new AppError('Invalid or expired session token. Please log in again.', 401));
    }
    return next(err);
  }
}

async function optionalAuth(req, _res, next) {
  try {
    const token = extractToken(req);
    if (token) {
      req.user = await loadUserFromToken(token);
    }
  } catch (_err) {
    req.user = null;
  }
  return next();
}

function authorize(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new AppError('Authentication required.', 401));
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new AppError(
          `Access denied. This action requires role: ${allowedRoles.join(' or ')}.`,
          403
        )
      );
    }
    return next();
  };
}

module.exports = {
  authenticate,
  optionalAuth,
  authorize,
  extractToken,
};
