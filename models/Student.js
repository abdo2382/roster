// models/Student.js - the shape of one student in the database (Topic 7: Mongoose)
// A schema says which fields a student has and which values are allowed.

const mongoose = require('mongoose');

const DEPARTMENTS = [
  'Computer Science',
  'Information Systems',
  'Software Engineering',
  'Artificial Intelligence',
  'Cybersecurity',
];

const studentSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      minlength: [3, 'Name must be at least 3 letters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true, // two students cannot share one email
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Enter a valid email address'],
    },
    department: {
      type: String,
      required: [true, 'Department is required'],
      enum: { values: DEPARTMENTS, message: 'Choose a department from the list' },
    },
    level: {
      type: Number,
      required: [true, 'Year is required'],
      min: [1, 'Year must be between 1 and 4'],
      max: [4, 'Year must be between 1 and 4'],
    },
    gpa: {
      type: Number,
      required: [true, 'GPA is required'],
      min: [0, 'GPA must be between 0 and 4'],
      max: [4, 'GPA must be between 0 and 4'],
    },
  },
  { timestamps: true } // adds createdAt and updatedAt automatically
);

// A model gives us the database commands: Student.find(), Student.create(), ...
module.exports = mongoose.model('Student', studentSchema);
