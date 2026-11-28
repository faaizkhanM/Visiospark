'use strict';

/**
 * models/User.js  (v2 — full competition schema)
 *
 * Supports both portal databases:
 *   websecurity_vulnerable  → password field stores plaintext  (V1 demo)
 *   websecurity_fixed       → password field stores bcrypt hash (V2)
 *
 * Key design decisions
 * ─────────────────────
 * • employeeId (Number, unique) for competition's /profile/:id URLs
 * • role enum uses 'employee' | 'admin' to match the competition brief
 * • displayName for the portal UI
 * • password field name kept as `password` so the partner's auth code
 *   does not need to change.  The seed decides whether to store
 *   plaintext (V1) or a $2b$… hash (V2).
 * • toSafeObject() strips the password before JSON serialisation
 */

const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    // ── Core identity ────────────────────────────────────────────────
    employeeId: {
      type: Number,
      required: [true, 'Employee ID is required'],
      min: [1, 'Employee ID must be a positive integer'],
    },

    username: {
      type: String,
      required: [true, 'Username is required'],
      trim: true,
      lowercase: true,
      minlength: [3, 'Username must be at least 3 characters'],
      maxlength: [30, 'Username cannot exceed 30 characters'],
    },

    email: {
      type: String,
      required: [true, 'Email is required'],
      trim: true,
      lowercase: true,
      match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email address'],
      maxlength: [100, 'Email cannot exceed 100 characters'],
    },

    // ── Credentials ──────────────────────────────────────────────────
    password: {
      type: String,
      required: [true, 'Password is required'],
      // V1 (vulnerable): stored as plaintext — educational demo ONLY
      // V2 (fixed):      stored as $2b$12$… bcrypt hash
    },

    // ── Profile ──────────────────────────────────────────────────────
    displayName: {
      type: String,
      required: [true, 'Display name is required'],
      trim: true,
      minlength: [2, 'Display name must be at least 2 characters'],
      maxlength: [80, 'Display name cannot exceed 80 characters'],
    },

    // ── Authorization ────────────────────────────────────────────────
    role: {
      type: String,
      required: [true, 'Role is required'],
      enum: {
        values: ['employee', 'admin'],
        message: 'Role must be either "employee" or "admin"',
      },
    },

    // ── Account status ───────────────────────────────────────────────
    isActive: {
      type: Boolean,
      default: true,
    },

    // ── Security metadata ────────────────────────────────────────────
    lastLogin: {
      type: Date,
      default: null,
    },

    loginAttempts: {
      type: Number,
      default: 0,
      min: 0,
    },

    lockedUntil: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,          // adds createdAt / updatedAt
    collection: 'users',
  }
);

// ── Indexes ──────────────────────────────────────────────────────────────────
userSchema.index({ employeeId: 1 }, { unique: true });
userSchema.index({ username:   1 }, { unique: true });
userSchema.index({ email:      1 }, { unique: true });
userSchema.index({ role:       1 });                   // filter by role

// ── Virtuals ─────────────────────────────────────────────────────────────────
userSchema.virtual('isLocked').get(function () {
  return !!(this.lockedUntil && this.lockedUntil > Date.now());
});

// ── Instance methods ─────────────────────────────────────────────────────────
/** Returns a plain object with the password field removed. */
userSchema.methods.toSafeObject = function () {
  const obj = this.toObject({ virtuals: true });
  delete obj.password;
  return obj;
};

module.exports = mongoose.model('User', userSchema);
