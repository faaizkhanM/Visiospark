const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    id: { type: Number },
    employeeId: { type: Number },
    username: { type: String, required: true, unique: true },
    password: { type: String },
    passwordHash: { type: String },
    role: { type: String, required: true, default: 'user' },
    display_name: { type: String },
    displayName: { type: String },
    email: { type: String, required: true }
  },
  { strict: 'throw' }
);

module.exports = mongoose.model('User', userSchema);
