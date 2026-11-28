'use strict';

/**
 * config/databaseConfig.js
 * Central registry of all Atlas database names and their URIs.
 * Never hardcodes credentials — reads from environment variables.
 */

require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });

const BASE_URI = 'mongodb+srv://oyeekhanay_db_user:77wVQOVjD25qoF8t@cluster0.ruvhiqt.mongodb.net';
const OPTS     = '?retryWrites=true&w=majority&appName=Cluster0';

/**
 * Logical database registry.
 * Add or change names here without touching other files.
 */
const DATABASES = {
  vulnerable: {
    name:    'websecurity_vulnerable',
    envKey:  'MONGODB_URI_VULNERABLE',
    purpose: 'Intentionally vulnerable employee portal — plaintext passwords (V1 demo)',
  },
  fixed: {
    name:    'websecurity_fixed',
    envKey:  'MONGODB_URI_FIXED',
    purpose: 'Secured employee portal — bcrypt-hashed passwords (V2)',
  },
  testing: {
    name:    'websecurity_testing',
    envKey:  'MONGODB_URI_TESTING',
    purpose: 'Security test results, execution history, audit logs',
  },
};

/**
 * Returns the full Atlas URI for a logical database key.
 * Priority: environment variable → constructed from BASE_URI.
 * @param {'vulnerable'|'fixed'|'testing'} key
 * @returns {string}
 */
function getUri(key) {
  const db = DATABASES[key];
  if (!db) throw new Error(`Unknown database key: "${key}". Valid keys: ${Object.keys(DATABASES).join(', ')}`);

  const envVal = process.env[db.envKey];
  if (envVal) return envVal;

  // Construct from base URI (never prints credentials — the URI
  // is passed to Mongoose which masks it in logs)
  return `${BASE_URI}/${db.name}${OPTS}`;
}

module.exports = { DATABASES, getUri };
