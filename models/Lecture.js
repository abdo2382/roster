// models/Lecture.js - lecture content a doctor or instructor uploads to a subject.
// A lecture has a file (saved in MongoDB with GridFS), a link (YouTube, Drive...), or both.

const mongoose = require('mongoose');

const lectureSchema = new mongoose.Schema(
  {
    course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true },
    title: {
      type: String,
      required: [true, 'Lecture title is required'],
      trim: true,
      minlength: [3, 'Lecture title must be at least 3 letters'],
      maxlength: [150, 'Lecture title is too long'],
    },
    description: { type: String, trim: true, maxlength: [2000, 'Description is too long'] },
    link: {
      type: String,
      trim: true,
      match: [/^https?:\/\/\S+$/, 'The link must start with http:// or https://'],
    },

    // The uploaded file (optional). The bytes live in the "lectureFiles" GridFS bucket.
    fileId: { type: mongoose.Schema.Types.ObjectId },
    fileName: String,
    fileType: String,
    fileSize: Number,

    uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);

// Index: the lectures of one subject, oldest first
lectureSchema.index({ course: 1, createdAt: 1 });

module.exports = mongoose.model('Lecture', lectureSchema);
