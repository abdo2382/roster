// models/Assignment.js - work the doctor / instructor gives to the students of a subject

const mongoose = require('mongoose');

const assignmentSchema = new mongoose.Schema(
  {
    course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true },
    title: {
      type: String,
      required: [true, 'Assignment title is required'],
      trim: true,
      minlength: [3, 'Assignment title must be at least 3 letters'],
      maxlength: [150, 'Assignment title is too long'],
    },
    instructions: { type: String, trim: true, maxlength: [3000, 'The instructions are too long'] },
    dueDate: { type: Date, required: [true, 'Choose the deadline'] },
    maxMark: {
      type: Number,
      default: 10,
      min: [1, 'The full mark must be at least 1'],
      max: [100, 'The full mark can be 100 at most'],
    },

    // An optional assignment sheet (saved in GridFS, like lecture files)
    fileId: { type: mongoose.Schema.Types.ObjectId },
    fileName: String,
    fileType: String,
    fileSize: Number,

    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);

// Index: the assignments of one subject, nearest deadline first
assignmentSchema.index({ course: 1, dueDate: 1 });

module.exports = mongoose.model('Assignment', assignmentSchema);
