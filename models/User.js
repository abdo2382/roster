// models/User.js - a person who can sign in to the system (Topic 8: Authentication)

const mongoose = require('mongoose');
const DEPARTMENTS = require('../config/departments');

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

  // The faculty this person belongs to. Students choose it when they register;
  // the admin sets it for doctors and instructors. The admin has no faculty.
  department: {
    type: String,
    enum: { values: DEPARTMENTS, message: 'Choose a faculty from the list' },
  },

  // Students only: the year they are in (1 to 4). They see the subjects of this year.
  level: { type: Number, min: 1, max: 4 },

  // Doctors and instructors only: the subjects the admin gave them.
  // They can upload lectures and post announcements only in these subjects.
  courses: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Course' }],
});

// Indexes make the most common searches fast
userSchema.index({ courses: 1 });           // the staff of one subject
userSchema.index({ role: 1, approved: 1 }); // accounts waiting for approval, staff lists

module.exports = mongoose.model('User', userSchema);
