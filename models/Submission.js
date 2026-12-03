// models/Submission.js - the file a student hands in for an assignment, and its mark

const mongoose = require('mongoose');

const submissionSchema = new mongoose.Schema(
  {
    assignment: { type: mongoose.Schema.Types.ObjectId, ref: 'Assignment', required: true },
    course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true },
    student: { type: mongoose.Schema.Types.ObjectId, ref: 'Student', required: true },

    // The handed-in file (saved in GridFS)
    fileId: { type: mongoose.Schema.Types.ObjectId, required: true },
    fileName: String,
    fileType: String,
    fileSize: Number,

    submittedAt: { type: Date, default: Date.now },
    late: { type: Boolean, default: false }, // handed in after the deadline

    // Filled in by the doctor / instructor
    mark: { type: Number, default: null, min: [0, 'The mark cannot be below 0'] },
    feedback: { type: String, trim: true, maxlength: [2000, 'The feedback is too long'] },
    gradedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

// A student hands in one file per assignment (handing in again replaces it)
submissionSchema.index({ assignment: 1, student: 1 }, { unique: true });

// More indexes: work to mark in a subject, and everything one student handed in
submissionSchema.index({ course: 1, mark: 1 });
submissionSchema.index({ student: 1 });

module.exports = mongoose.model('Submission', submissionSchema);
