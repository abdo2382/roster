// models/Course.js - one subject taught in a faculty (for example "CS201 Data Structures")
// The admin creates subjects and gives each doctor / instructor the subjects they teach.

const mongoose = require('mongoose');
const DEPARTMENTS = require('../config/departments');

const courseSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      required: [true, 'Subject code is required'],
      unique: true, // two subjects cannot share one code
      uppercase: true,
      trim: true,
      match: [/^[A-Z]{2,5}\s?\d{2,4}$/, 'Code must look like CS101'],
    },
    name: {
      type: String,
      required: [true, 'Subject name is required'],
      trim: true,
      minlength: [3, 'Subject name must be at least 3 letters'],
    },
    department: {
      type: String,
      default: DEPARTMENTS[0],
      enum: { values: DEPARTMENTS, message: 'Choose a faculty from the list' },
    },
    level: {
      type: Number,
      required: [true, 'Year is required'],
      min: [1, 'Year must be between 1 and 4'],
      max: [4, 'Year must be between 1 and 4'],
    },
    // Every year has two terms (semesters)
    term: {
      type: Number,
      default: 1,
      enum: { values: [1, 2], message: 'Term must be 1 or 2' },
    },
    // Credit hours: how much this subject counts in the GPA
    credits: {
      type: Number,
      default: 3,
      min: [1, 'Credit hours must be between 1 and 6'],
      max: [6, 'Credit hours must be between 1 and 6'],
    },
    // Students see their grades only after the doctor publishes them
    gradesPublished: { type: Boolean, default: false },
  },
  { timestamps: true }
);

// Index: the subjects list is sorted by year, then term, then code
courseSchema.index({ level: 1, term: 1, code: 1 });

module.exports = mongoose.model('Course', courseSchema);
