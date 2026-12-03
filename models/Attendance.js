// models/Attendance.js - one lecture or section, and which students came to it

const mongoose = require('mongoose');

const attendanceSchema = new mongoose.Schema(
  {
    course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true },
    title: {
      type: String,
      required: [true, 'Name the session, for example "Lecture 4" or "Section 2"'],
      trim: true,
      maxlength: [100, 'The session name is too long'],
    },
    date: { type: Date, required: [true, 'Choose the date'] },
    present: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Student' }], // the students who came
    takenBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);

// Index: the sessions of one subject, by date
attendanceSchema.index({ course: 1, date: 1 });

module.exports = mongoose.model('Attendance', attendanceSchema);
