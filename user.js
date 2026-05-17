/* ============================================================
   NEXORA CLIMATE AI — models/User.js
   Mongoose User Schema & Model
   Designed & Developed by Zohaib Khan (ZK)
   ============================================================ */

'use strict';

const mongoose = require('mongoose');
const bcrypt   = require('bcryptjs');
const jwt      = require('jsonwebtoken');

const UserSchema = new mongoose.Schema(
  {
    // ── Basic Info ────────────────────────────────────────────
    name: {
      type: String, required: [true, 'Name is required'],
      trim: true, maxlength: [60, 'Name cannot exceed 60 characters'],
    },
    email: {
      type: String, required: [true, 'Email is required'],
      unique: true, lowercase: true, trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please enter a valid email'],
    },
    password: {
      type: String, required: [true, 'Password is required'],
      minlength: [8, 'Password must be at least 8 characters'],
      select: false, // Never return password in queries
    },
    avatar: {
      type: String,
      default: null,
    },

    // ── Subscription ──────────────────────────────────────────
    plan: {
      type: String, enum: ['free', 'pro', 'enterprise'],
      default: 'free',
    },

    // ── User Preferences ──────────────────────────────────────
    preferences: {
      unit:        { type: String, enum: ['metric', 'imperial'], default: 'metric' },
      theme:       { type: String, enum: ['dark', 'light'], default: 'dark' },
      language:    { type: String, default: 'en' },
      notifications: { type: Boolean, default: true },
    },

    // ── Favorite Cities ───────────────────────────────────────
    favoriteCities: [
      {
        name:      { type: String, required: true },
        country:   { type: String },
        lat:       { type: Number },
        lon:       { type: Number },
        addedAt:   { type: Date, default: Date.now },
      },
    ],

    // ── Search History ────────────────────────────────────────
    searchHistory: [
      {
        city:       { type: String },
        searchedAt: { type: Date, default: Date.now },
      },
    ],

    // ── Account Status ────────────────────────────────────────
    isVerified:    { type: Boolean, default: false },
    isActive:      { type: Boolean, default: true },
    lastLogin:     { type: Date },
    loginCount:    { type: Number, default: 0 },

    // ── Password Reset ────────────────────────────────────────
    resetPasswordToken:   { type: String },
    resetPasswordExpires: { type: Date },
  },
  {
    timestamps: true, // Adds createdAt & updatedAt
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

/* ── Indexes ─────────────────────────────────────────────── */
UserSchema.index({ email: 1 });
UserSchema.index({ createdAt: -1 });

/* ── Pre-save Hook: Hash Password ────────────────────────── */
UserSchema.pre('save', async function (next) {
  // Only hash if password field was modified
  if (!this.isModified('password')) return next();

  try {
    const salt = await bcrypt.genSalt(12);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (err) {
    next(err);
  }
});

/* ── Instance Method: Compare Password ───────────────────── */
UserSchema.methods.comparePassword = async function (enteredPassword) {
  return bcrypt.compare(enteredPassword, this.password);
};

/* ── Instance Method: Generate JWT ──────────────────────── */
UserSchema.methods.generateJWT = function () {
  return jwt.sign(
    { id: this._id, email: this.email, plan: this.plan },
    process.env.JWT_SECRET || 'nexora_fallback_secret',
    { expiresIn: process.env.JWT_EXPIRE || '30d' }
  );
};

/* ── Instance Method: Get Public Profile ─────────────────── */
UserSchema.methods.getPublicProfile = function () {
  return {
    id:       this._id,
    name:     this.name,
    email:    this.email,
    plan:     this.plan,
    preferences: this.preferences,
    favoriteCities: this.favoriteCities,
    createdAt: this.createdAt,
  };
};

/* ── Virtual: First Name ─────────────────────────────────── */
UserSchema.virtual('firstName').get(function () {
  return this.name.split(' ')[0];
});

module.exports = mongoose.model('User', UserSchema);