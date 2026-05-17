/* ============================================================
   NEXORA CLIMATE AI — middleware/auth.js
   JWT Authentication Middleware
   Designed & Developed by Zohaib Khan (ZK)
   ============================================================ */

'use strict';

const jwt  = require('jsonwebtoken');
const User = require('../models/User');

/**
 * Protect routes — requires valid JWT token
 * Usage: router.get('/route', protect, handler)
 */
const protect = async (req, res, next) => {
  let token;

  // Extract token from Authorization header
  if (req.headers.authorization?.startsWith('Bearer ')) {
    token = req.headers.authorization.split(' ')[1];
  }
  // Alternatively from cookie (if using cookie-based auth)
  else if (req.cookies?.nexora_token) {
    token = req.cookies.nexora_token;
  }

  if (!token) {
    return res.status(401).json({
      success: false,
      message: 'Authentication required. Please log in.',
    });
  }

  try {
    // Verify token
    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET || 'nexora_fallback_secret'
    );

    // Attach user to request (without password)
    req.user = await User.findById(decoded.id).select('-password');

    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'User account not found. Please log in again.',
      });
    }

    if (!req.user.isActive) {
      return res.status(403).json({
        success: false,
        message: 'Account has been suspended. Contact support.',
      });
    }

    next();
  } catch (err) {
    const message = err.name === 'TokenExpiredError'
      ? 'Session expired. Please log in again.'
      : 'Invalid token. Please log in again.';

    return res.status(401).json({ success: false, message });
  }
};

/**
 * Optional auth — attaches user if token present, but doesn't block
 * Usage: router.get('/route', optionalAuth, handler)
 */
const optionalAuth = async (req, res, next) => {
  let token;
  if (req.headers.authorization?.startsWith('Bearer ')) {
    token = req.headers.authorization.split(' ')[1];
  }
  if (token) {
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET || 'nexora_fallback_secret');
      req.user = await User.findById(decoded.id).select('-password');
    } catch {
      // Invalid token — continue without user
      req.user = null;
    }
  }
  next();
};

/**
 * Authorization by plan level
 * Usage: router.post('/route', protect, authorize('pro', 'enterprise'), handler)
 */
const authorize = (...plans) => {
  return (req, res, next) => {
    if (!plans.includes(req.user.plan)) {
      return res.status(403).json({
        success: false,
        message: `This feature requires a ${plans.join(' or ')} plan. Upgrade at nexora-climate.ai/pricing`,
        upgradeUrl: '/pricing',
      });
    }
    next();
  };
};

module.exports = { protect, optionalAuth, authorize };