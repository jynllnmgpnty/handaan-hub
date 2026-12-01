const express = require('express');
const path = require('path');
const cors = require('cors');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');
const rateLimit = require('express-rate-limit');
const env = require('./config/env');
const { testConnection } = require('./config/db');
const apiRouter = require('./routes/apiRouter');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');

const app = express();

// Trust proxy when deployed behind Render's reverse proxy
app.set('trust proxy', 1);

// Security headers (CSP disabled to allow Bootstrap 5 & Google Fonts CDNs)
app.use(
  helmet({
    contentSecurityPolicy: false,
    crossOriginEmbedderPolicy: false,
  })
);

app.use(
  cors({
    origin: env.corsOrigin === '*' ? true : env.corsOrigin.split(',').map((o) => o.trim()),
    credentials: true,
  })
);

app.use(cookieParser());
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true, limit: '2mb' }));

// Rate limiting for auth endpoints
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many authentication attempts. Please try again later.',
  },
});
app.use('/api/auth', authLimiter);

// Static files
app.use(express.static(path.join(__dirname, 'public')));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Health check endpoint for Render
app.get('/health', async (_req, res) => {
  try {
    const dbInfo = await testConnection();
    res.status(200).json({
      success: true,
      status: 'ok',
      service: 'Handaan Hub API',
      database: 'connected',
      timestamp: dbInfo.server_time,
    });
  } catch (err) {
    res.status(503).json({
      success: false,
      status: 'degraded',
      service: 'Handaan Hub API',
      database: 'disconnected',
      message: err.message,
    });
  }
});

// REST API routes
app.use('/api', apiRouter);

// Frontend HTML routes
const sendView = (relativePath) => (_req, res) => {
  res.sendFile(path.join(__dirname, 'views', relativePath));
};

app.get('/', sendView('public/index.html'));
app.get('/marketplace', sendView('public/marketplace.html'));
app.get('/equipment/:id', sendView('public/equipment-detail.html'));
app.get('/login', sendView('public/login.html'));
app.get('/register', sendView('public/register.html'));
app.get('/host/dashboard', sendView('host/dashboard.html'));
app.get('/lender/dashboard', sendView('lender/dashboard.html'));
app.get('/admin/dashboard', sendView('admin/dashboard.html'));

// Error handling
app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
