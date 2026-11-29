// models/User.js - a person who can sign in to the system (Topic 8: Authentication)

const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Name is required'],
    trim: true,
    minlength: [3, 'Name must be at least 3 letters'],
  },
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    lowercase: true,
    trim: true,
    match: [/^\S+@\S+\.\S+$/, 'Enter a valid email address'],
  },
  // We never save the real password, only its hash (see routes/auth.js)
  password: { type: String, required: true },

  // student    = created by "Create account" (cannot sign in until approved)
  // instructor = added by the admin
  // doctor     = added by the admin
  // admin      = can do everything
  role: {
    type: String,
    enum: ['admin', 'student', 'instructor', 'doctor'],
    default: 'student',
  },

  // false = waiting for the admin. Only an approved account can sign in.
  approved: { type: Boolean, default: false },
});

module.exports = mongoose.model('User', userSchema);
