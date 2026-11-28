'use strict';

/**
 * models/SecurityTestResult.js  (v2 — competition test IDs)
 *
 * Records one execution of a security test against either portal version.
 * Supported test IDs:
 *   V1 – SQL Injection
 *   V2 – Authentication Bypass
 *   V3 – Privilege Escalation
 *   V4 – IDOR / Broken Object Level Authorization
 *   V5 – Reflected XSS
 */

const mongoose = require('mongoose');

const securityTestResultSchema = new mongoose.Schema(
  {
    // ── Run metadata ─────────────────────────────────────────────────
    runId: {
      type: String,
      required: [true, 'runId is required'],
      trim: true,
      index: true,
    },

    // ── Test identity ────────────────────────────────────────────────
    testId: {
      type: String,
      required: [true, 'testId is required'],
      enum: {
        values: ['V1', 'V2', 'V3', 'V4', 'V5'],
        message: 'testId must be V1–V5',
      },
      index: true,
    },

    vulnerability: {
      type: String,
      required: true,
      enum: [
        'SQL Injection',
        'Authentication Bypass',
        'Privilege Escalation',
        'IDOR / Broken Access Control',
        'Reflected XSS',
      ],
    },

    // ── Target ───────────────────────────────────────────────────────
    targetVersion: {
      type: String,
      required: true,
      enum: ['vulnerable', 'fixed'],
      index: true,
    },

    targetRoute: {
      type: String,
      trim: true,
    },

    httpMethod: {
      type: String,
      uppercase: true,
      enum: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS', 'HEAD'],
    },

    // ── Test result ──────────────────────────────────────────────────
    expectedBehavior: {
      type: String,
      trim: true,
    },

    observedBehavior: {
      type: String,
      trim: true,
    },

    status: {
      type: String,
      required: true,
      enum: ['VULNERABLE', 'NOT_VULNERABLE', 'INCONCLUSIVE', 'ERROR'],
      index: true,
    },

    // ── Evidence ─────────────────────────────────────────────────────
    evidence: {
      type: String,
      trim: true,
      // Sanitized — NEVER store passwords, tokens or cookies here
    },

    // ── Timing ───────────────────────────────────────────────────────
    testedAt: {
      type: Date,
      default: Date.now,
      index: true,
    },

    durationMs: {
      type: Number,
      default: 0,
      min: 0,
    },

    // ── Tester ───────────────────────────────────────────────────────
    testedBy: {
      type: String,
      default: 'automated',
      trim: true,
    },
  },
  {
    timestamps: true,
    collection: 'security_test_results',
  }
);

// Compound indexes for the most common filter combinations
securityTestResultSchema.index({ testId: 1, targetVersion: 1, testedAt: -1 });
securityTestResultSchema.index({ runId: 1, status: 1 });

module.exports = mongoose.model('SecurityTestResult', securityTestResultSchema);
