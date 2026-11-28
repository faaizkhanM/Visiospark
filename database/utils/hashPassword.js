'use strict';

/**
 * utils/hashPassword.js
 * Bcrypt helpers – used by the fixed (V2) seed and by authentication middleware.
 */

const bcrypt = require('bcrypt');

const DEFAULT_SALT_ROUNDS = parseInt(process.env.BCRYPT_SALT_ROUNDS, 10) || 12;

/**
 * Hash a plain-text password.
 * @param {string} plainText
 * @param {number} [saltRounds]
 * @returns {Promise<string>}
 */
async function hashPassword(plainText, saltRounds = DEFAULT_SALT_ROUNDS) {
  if (!plainText || typeof plainText !== 'string') {
    throw new TypeError('hashPassword: plainText must be a non-empty string');
  }
  return bcrypt.hash(plainText, saltRounds);
}

/**
 * Verify a plain-text password against a bcrypt hash.
 * @param {string} plainText
 * @param {string} hash
 * @returns {Promise<boolean>}
 */
async function verifyPassword(plainText, hash) {
  if (!plainText || !hash) return false;
  return bcrypt.compare(plainText, hash);
}

/**
 * Quick sync cost check – returns salt rounds used in an existing hash.
 * @param {string} hash
 * @returns {number}
 */
function getSaltRounds(hash) {
  return bcrypt.getRounds(hash);
}

module.exports = { hashPassword, verifyPassword, getSaltRounds };
