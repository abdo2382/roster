// models/Announcement.js - a message a doctor or instructor posts to the students of a subject

const mongoose = require('mongoose');

const announcementSchema = new mongoose.Schema(
  {
    course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true },
    title: {
      type: String,
      required: [true, 'Announcement title is required'],
      trim: true,
      minlength: [3, 'Announcement title must be at least 3 letters'],
      maxlength: [150, 'Announcement title is too long'],
    },
    body: {
      type: String,
      required: [true, 'Write the announcement message'],
      trim: true,
      maxlength: [5000, 'The message is too long'],
    },
    author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);

// Index: the announcements of one subject, newest first
announcementSchema.index({ course: 1, createdAt: -1 });

module.exports = mongoose.model('Announcement', announcementSchema);
