'use strict';

/**
 * models/SecurityAuditLog.js  (v2)
 * Append-only audit trail for security-relevant authentication events.
 * NEVER stores passwords, session tokens or any sensitive credential.
 */

const mongoose = require('mongoose');

const securityAuditLogSchema = new mongoose.Schema(
  {
    // ── Who ──────────────────────────────────────────────────────────
    employeeId: {
      type: Number,
      index: true,
    },

    username: {
      type: String,
      trim: true,
      lowercase: true,
    },

    // ── What ─────────────────────────────────────────────────────────
    action: {
      type: String,
      required: [true, 'Action is required'],
      enum: [
        'login-success',
        'login-failure',
        'logout',
        'password-change',
        'account-locked',
        'account-unlocked',
        'admin-access-attempt',
        'admin-access-denied',
        'profile-access-denied',
        'privilege-escalation-attempt',
        'suspicious-activity',
        'db-seed-operation',
        'db-reset-operation',
        'db-verify-operation',
      ],
    },

    // ── Outcome ──────────────────────────────────────────────────────
    outcome: {
      type: String,
      enum: ['success', 'failure', 'warning'],
      default: 'success',
    },

    // ── Context ──────────────────────────────────────────────────────
    ipAddress: {
      type: String,
      default: '127.0.0.1',
    },

    userAgent: {
      type: String,
      default: 'node-script',
      trim: true,
    },

    targetRoute: {
      type: String,
      trim: true,
    },

    portalVersion: {
      type: String,
      enum: ['vulnerable', 'fixed', 'testing', 'system'],
      default: 'system',
    },

    // ── Extra context (sanitized) ─────────────────────────────────────
    details: {
      type: mongoose.Schema.Types.Mixed,
      // Any additional context — NEVER include passwords or tokens
    },
  },
  {
    timestamps: true,
    collection: 'security_audit_logs',
    strict: true,
  }
);

// Indexes for filtering the most common audit queries
securityAuditLogSchema.index({ action: 1, createdAt: -1 });
securityAuditLogSchema.index({ employeeId: 1, createdAt: -1 });
securityAuditLogSchema.index({ outcome: 1 });
securityAuditLogSchema.index({ portalVersion: 1, action: 1 });

module.exports = mongoose.model('SecurityAuditLog', securityAuditLogSchema);
