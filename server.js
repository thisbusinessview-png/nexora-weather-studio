/* ============================================================
   NEXORA CLIMATE AI — server.js
   Main Express Application Entry Point
   Designed & Developed by Zohaib Khan (ZK)
   ============================================================ */

'use strict';

require('dotenv').config();

const express     = require('express');
const cors        = require('cors');
const helmet      = require('helmet');
const morgan      = require('morgan');
const rateLimit   = require('express-rate-limit');
const connectDB   = require('./config/db');

// ── Route Imports ────────────────────────────────────────────
const authRoutes    = require('./routes/auth');
const weatherRoutes = require('./routes/weather');

// ── Initialize Express ───────────────────────────────────────
const app = express();

// ── Connect to MongoDB Atlas ─────────────────────────────────
connectDB();

/* ── Global Middleware ─────────────────────────────────────── */

// Security headers
app.use(helmet({
  crossOriginEmbedderPolicy: false,
  contentSecurityPolicy: false, // Disable for API-only server
}));

// CORS configuration
app.use(cors({
  origin: [
    process.env.FRONTEND_URL || 'http://localhost:3000',
    'http://127.0.0.1:5500',  // Live Server (VS Code)
    'http://localhost:5500',
    'http://localhost:8080',
  ],
  methods:     ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true,
}));

// Body parsing
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// HTTP request logging (only in development)
if (process.env.NODE_ENV !== 'production') {
  app.use(morgan('dev'));
}

// Global rate limiter
const globalLimiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000, // 15 min
  max:      parseInt(process.env.RATE_LIMIT_MAX) || 100,
  standardHeaders: true,
  legacyHeaders:   false,
  message: {
    success: false,
    message: 'Too many requests from this IP. Please try again in 15 minutes.',
  },
});
app.use('/api/', globalLimiter);

/* ── API Routes ────────────────────────────────────────────── */
app.use('/api/auth',    authRoutes);
app.use('/api/weather', weatherRoutes);

/* ── Health Check ──────────────────────────────────────────── */
app.get('/api/health', (req, res) => {
  res.json({
    success:   true,
    service:   'NEXORA Climate AI API',
    version:   '1.0.0',
    status:    'operational',
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || 'development',
    author: 'Zohaib Khan (ZK)',
  });
});

/* ── Root Route ────────────────────────────────────────────── */
app.get('/', (req, res) => {
  res.json({
    success: true,
    message: '🌍 Welcome to NEXORA Climate AI API',
    docs:    '/api/health',
    author:  'Zohaib Khan (ZK)',
  });
});

/* ── 404 Handler ───────────────────────────────────────────── */
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
});

/* ── Global Error Handler ──────────────────────────────────── */
app.use((err, req, res, next) => {
  console.error('❌ Global Error:', err.stack);

  const statusCode = err.statusCode || 500;
  res.status(statusCode).json({
    success: false,
    message: process.env.NODE_ENV === 'production'
      ? 'Internal server error. Please try again.'
      : err.message,
    ...(process.env.NODE_ENV !== 'production' && { stack: err.stack }),
  });
});

/* ── Start Server ──────────────────────────────────────────── */
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log('\n╔══════════════════════════════════════════════╗');
  console.log('║        NEXORA CLIMATE AI — SERVER            ║');
  console.log('╠══════════════════════════════════════════════╣');
  console.log(`║  🚀 Server running on port ${PORT}              ║`);
  console.log(`║  🌍 Environment: ${process.env.NODE_ENV || 'development'}                 ║`);
  console.log(`║  🔗 Health: http://localhost:${PORT}/api/health  ║`);
  console.log('║  👨‍💻 Designed by: Zohaib Khan (ZK)            ║');
  console.log('╚══════════════════════════════════════════════╝\n');
});

// Handle unhandled promise rejections
process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled Rejection at:', promise, 'reason:', reason);
  process.exit(1);
});

module.exports = app;