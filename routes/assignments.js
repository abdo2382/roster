// routes/assignments.js - assignments and the files students hand in
//
//   GET    /api/v1/courses/:courseId/assignments  -> the assignments of a subject (+ my submission)
//   POST   /api/v1/courses/:courseId/assignments  -> give a new assignment          (its staff)
//   GET    /api/v1/assignments/:id/file           -> download the assignment sheet
//   DELETE /api/v1/assignments/:id                -> delete an assignment           (its staff)
//   POST   /api/v1/assignments/:id/submit         -> hand in a file                 (a student of the subject)
//   GET    /api/v1/assignments/:id/submissions    -> everything handed in           (its staff)
//   GET    /api/v1/submissions/:id/file           -> download a handed-in file      (its staff, or the student)
//   PUT    /api/v1/submissions/:id                -> give a mark and feedback       (its staff)
//
// Every route lists its own middleware: requireLogin first, then who may use it.

const express = require('express');
const Course = require('../models/Course');
const Student = require('../models/Student');
const Assignment = require('../models/Assignment');
const Submission = require('../models/Submission');
const { requireLogin } = require('../middleware/auth');
const { loadCourse, canManageCourse, canViewCourse } = require('../middleware/courseAccess');
const { upload, saveFile, sendFile, deleteFile } = require('../config/files');

const router = express.Router();

// Copies the uploaded file's details onto a lecture / assignment / submission
async function attachFile(item, file) {
  item.fileId = await saveFile(file);
  item.fileName = file.originalname;
  item.fileType = file.mimetype;
  item.fileSize = file.size;
}

// Finds an assignment and its subject, and checks the user may use it ('view' or 'manage').
// Answers 404 / 403 itself and returns {} when the user may not continue.
async function findAssignment(req, res, access) {
  const assignment = await Assignment.findById(req.params.id);
  const course = assignment && (await Course.findById(assignment.course));
  if (!assignment || !course) {
    res.status(404).json({ message: 'Assignment not found' });
    return {};
  }
  const allowed = access === 'manage' ? canManageCourse(req.user, course) : canViewCourse(req.user, course);
  if (!allowed) {
    res.status(403).json({ message: 'This subject is not one of your subjects' });
    return {};
  }
  return { assignment, course };
}

// ---------- LIST: staff see counts, a student sees their own submission ----------
router.get('/courses/:courseId/assignments', requireLogin, loadCourse('view'), async (req, res) => {
  const assignments = await Assignment.find({ course: req.course._id }).sort({ dueDate: 1 });
  const submissions = await Submission.find({ course: req.course._id }).select('-fileId');
  const studentCount = await Student.countDocuments({ courses: req.course._id });

  const list = assignments.map((assignment) => {
    const handedIn = submissions.filter((s) => s.assignment.equals(assignment._id));
    const item = { ...assignment.toObject(), studentCount };

    if (req.user.role === 'student') {
      item.mySubmission = handedIn.find((s) => s.student.equals(req.user.studentId)) || null;
    } else {
      item.submissionCount = handedIn.length;
      item.ungradedCount = handedIn.filter((s) => s.mark === null).length;
    }
    return item;
  });
  res.json(list);
});

// ---------- CREATE: the doctor / instructor gives an assignment (optional sheet) ----------
router.post(
  '/courses/:courseId/assignments',
  requireLogin,
  loadCourse('manage'),
  upload.single('file'),
  async (req, res) => {
    const { title, instructions, dueDate, maxMark } = req.body || {};
    const assignment = new Assignment({
      course: req.course._id,
      title,
      instructions,
      dueDate: dueDate || undefined,
      maxMark,
      createdBy: req.user.id,
    });
    await assignment.validate(); // check the fields before saving any file
    if (req.file) await attachFile(assignment, req.file);
    await assignment.save();
    res.status(201).json(assignment);
  }
);

// ---------- The assignment sheet ----------
router.get('/assignments/:id/file', requireLogin, async (req, res) => {
  const { assignment } = await findAssignment(req, res, 'view');
  if (!assignment) return;
  if (!assignment.fileId) return res.status(404).json({ message: 'This assignment has no file' });
  sendFile(res, assignment);
});

// ---------- DELETE: removes the assignment, every submission and their files ----------
router.delete('/assignments/:id', requireLogin, async (req, res) => {
  const { assignment } = await findAssignment(req, res, 'manage');
  if (!assignment) return;

  const submissions = await Submission.find({ assignment: assignment._id });
  for (const submission of submissions) await deleteFile(submission.fileId);
  await Submission.deleteMany({ assignment: assignment._id });
  await deleteFile(assignment.fileId);
  await assignment.deleteOne();
  res.json({ message: 'Assignment deleted' });
});

// ---------- SUBMIT: a student hands in a file (again = replace, until it is marked) ----------
router.post('/assignments/:id/submit', requireLogin, upload.single('file'), async (req, res) => {
  if (req.user.role !== 'student') return res.status(403).json({ message: 'Only students hand in assignments' });
  const { assignment } = await findAssignment(req, res, 'view');
  if (!assignment) return;
  if (!req.file) return res.status(400).json({ message: 'Choose the file to hand in' });

  let submission = await Submission.findOne({ assignment: assignment._id, student: req.user.studentId });
  if (submission && submission.mark !== null) {
    return res.status(400).json({ message: 'This assignment is already marked, you cannot hand it in again' });
  }
  if (submission) {
    await deleteFile(submission.fileId); // the new file replaces the old one
  } else {
    submission = new Submission({ assignment: assignment._id, course: assignment.course, student: req.user.studentId });
  }

  await attachFile(submission, req.file);
  submission.submittedAt = new Date();
  submission.late = submission.submittedAt > assignment.dueDate; // after the deadline = late
  await submission.save();
  res.status(201).json({ message: submission.late ? 'Handed in late' : 'Handed in' });
});

// ---------- SUBMISSIONS: the staff see who handed in (and who did not) ----------
router.get('/assignments/:id/submissions', requireLogin, async (req, res) => {
  const { assignment } = await findAssignment(req, res, 'manage');
  if (!assignment) return;

  const students = await Student.find({ courses: assignment.course }).sort({ name: 1 });
  const submissions = await Submission.find({ assignment: assignment._id });

  // One row for every student of the subject, with their submission or null
  res.json(
    students.map((student) => ({
      student: { _id: student._id, name: student.name, email: student.email },
      submission: submissions.find((s) => s.student.equals(student._id)) || null,
    }))
  );
});

// Finds a submission, and checks the user is its subject's staff (or, for 'owner', the student)
async function findSubmission(req, res, allowOwner) {
  const submission = await Submission.findById(req.params.id);
  const course = submission && (await Course.findById(submission.course));
  if (!submission || !course) {
    res.status(404).json({ message: 'Submission not found' });
    return {};
  }
  const isOwner = allowOwner && req.user.studentId && submission.student.equals(req.user.studentId);
  if (!isOwner && !canManageCourse(req.user, course)) {
    res.status(403).json({ message: 'This subject is not one of your subjects' });
    return {};
  }
  return { submission };
}

router.get('/submissions/:id/file', requireLogin, async (req, res) => {
  const { submission } = await findSubmission(req, res, true);
  if (submission) sendFile(res, submission);
});

// ---------- MARK: the doctor / instructor gives a mark and feedback ----------
router.put('/submissions/:id', requireLogin, async (req, res) => {
  const { submission } = await findSubmission(req, res, false);
  if (!submission) return;

  const assignment = await Assignment.findById(submission.assignment);
  const mark = Number(req.body.mark);
  if (req.body.mark === '' || Number.isNaN(mark) || mark < 0 || mark > assignment.maxMark) {
    return res.status(400).json({ message: 'The mark must be between 0 and ' + assignment.maxMark });
  }

  submission.mark = mark;
  submission.feedback = req.body.feedback || '';
  submission.gradedBy = req.user.id;
  await submission.save();
  res.json({ message: 'Mark saved' });
});

module.exports = router;
