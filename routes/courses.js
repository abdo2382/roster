// routes/courses.js - subjects, their lectures and their announcements
//
//   GET    /api/v1/courses                          -> the subjects I can see
//   POST   /api/v1/courses                          -> create a subject            (admin)
//   PUT    /api/v1/courses/:courseId                -> change a subject            (admin)
//   DELETE /api/v1/courses/:courseId                -> delete a subject and all its content (admin)
//   GET    /api/v1/courses/:courseId                -> one subject + its staff
//   GET    /api/v1/courses/:courseId/lectures       -> lectures of a subject
//   POST   /api/v1/courses/:courseId/lectures       -> upload a lecture            (its staff, admin)
//   GET    /api/v1/courses/:courseId/announcements  -> announcements of a subject
//   POST   /api/v1/courses/:courseId/announcements  -> post an announcement        (its staff, admin)

const express = require('express');
const Course = require('../models/Course');
const Lecture = require('../models/Lecture');
const Announcement = require('../models/Announcement');
const User = require('../models/User');
const Student = require('../models/Student');
const Assignment = require('../models/Assignment');
const Submission = require('../models/Submission');
const Attendance = require('../models/Attendance');
const Grade = require('../models/Grade');
const { requireLogin, requireAdmin } = require('../middleware/auth');
const { loadCourse, visibleCoursesFilter, canManageCourse } = require('../middleware/courseAccess');
const { upload, saveFile, deleteFile } = require('../config/files');

const router = express.Router();
router.use(requireLogin);

// Adds to every subject: its staff (doctors and instructors), how many lectures, announcements
// and assignments it has, and how many handed-in files still need a mark.
// A few queries for the whole list, then we count in JavaScript.
async function withDetails(courses) {
  const ids = courses.map((course) => course._id);
  const staff = await User.find({ courses: { $in: ids }, role: { $in: ['doctor', 'instructor'] } })
    .select('name role courses')
    .sort({ role: 1, name: 1 });
  const lectures = await Lecture.find({ course: { $in: ids } }).select('course');
  const announcements = await Announcement.find({ course: { $in: ids } }).select('course');
  const assignments = await Assignment.find({ course: { $in: ids } }).select('course');
  const toMark = await Submission.find({ course: { $in: ids }, mark: null }).select('course');
  const count = (list, course) => list.filter((item) => item.course.equals(course._id)).length;

  return courses.map((course) => ({
    ...course.toObject(),
    staff: staff
      .filter((person) => person.courses.some((id) => id.equals(course._id)))
      .map((person) => ({ _id: person._id, name: person.name, role: person.role })),
    lectureCount: count(lectures, course),
    announcementCount: count(announcements, course),
    assignmentCount: count(assignments, course),
    toMarkCount: count(toMark, course),
  }));
}

// LIST - the subjects this user can see (admin: all, staff: theirs, student: the ones they take).
// ?all=1 lets the admin, a doctor or an instructor get EVERY subject, to choose a student's subjects.
router.get('/', async (req, res) => {
  const wantsAll = req.query.all === '1' && req.user.role !== 'student';
  const filter = wantsAll ? {} : visibleCoursesFilter(req.user);
  const courses = await Course.find(filter).sort({ level: 1, term: 1, code: 1 });
  res.json(await withDetails(courses));
});

// CREATE - only the admin adds subjects
router.post('/', requireAdmin, async (req, res) => {
  const { code, name, level, term, credits } = req.body || {};
  const course = await Course.create({ code, name, level, term, credits });
  res.status(201).json(course);
});

// EDIT - rename a subject or move it to another year / term
router.put('/:courseId', requireAdmin, async (req, res) => {
  const course = await Course.findById(req.params.courseId);
  if (!course) return res.status(404).json({ message: 'Subject not found' });
  const { code, name, level, term, credits } = req.body || {};
  Object.assign(course, { code, name, level, term, credits });
  await course.save(); // runs the schema rules again
  res.json(course);
});

// DELETE - removes the subject with all its lectures (and files) and announcements
router.delete('/:courseId', requireAdmin, async (req, res) => {
  const course = await Course.findById(req.params.courseId);
  if (!course) return res.status(404).json({ message: 'Subject not found' });

  // Delete every file of the subject (lectures, assignment sheets, handed-in work)
  for (const Model of [Lecture, Assignment, Submission]) {
    for (const item of await Model.find({ course: course._id })) await deleteFile(item.fileId);
    await Model.deleteMany({ course: course._id });
  }
  await Announcement.deleteMany({ course: course._id });
  await Attendance.deleteMany({ course: course._id });
  await Grade.deleteMany({ course: course._id });
  await User.updateMany({ courses: course._id }, { $pull: { courses: course._id } });
  await Student.updateMany({ courses: course._id }, { $pull: { courses: course._id } });
  await course.deleteOne();

  res.json({ message: 'Subject deleted' });
});

// ONE SUBJECT - with its staff and whether I can add content to it
router.get('/:courseId', loadCourse('view'), async (req, res) => {
  const [course] = await withDetails([req.course]);
  res.json({ ...course, canManage: canManageCourse(req.user, req.course) });
});

// ---------- Lectures ----------

router.get('/:courseId/lectures', loadCourse('view'), async (req, res) => {
  const lectures = await Lecture.find({ course: req.course._id })
    .populate('uploadedBy', 'name role')
    .sort({ createdAt: 1 }); // oldest first: Lecture 1, Lecture 2, ...
  res.json(lectures);
});

// upload.single('file') reads one file from the form field called "file"
router.post('/:courseId/lectures', loadCourse('manage'), upload.single('file'), async (req, res) => {
  const { title, description, link } = req.body || {};

  if (!req.file && !link) {
    return res.status(400).json({ message: 'Choose a file or add a link' });
  }

  // Check the text fields first, so we do not save a file for a lecture that is not valid
  const lecture = new Lecture({
    course: req.course._id,
    title,
    description,
    link: link || undefined,
    uploadedBy: req.user.id,
  });
  await lecture.validate();

  if (req.file) {
    lecture.fileId = await saveFile(req.file);
    lecture.fileName = req.file.originalname;
    lecture.fileType = req.file.mimetype;
    lecture.fileSize = req.file.size;
  }

  await lecture.save();
  res.status(201).json(lecture);
});

// ---------- Announcements ----------

router.get('/:courseId/announcements', loadCourse('view'), async (req, res) => {
  const announcements = await Announcement.find({ course: req.course._id })
    .populate('author', 'name role')
    .sort({ createdAt: -1 }); // newest first
  res.json(announcements);
});

router.post('/:courseId/announcements', loadCourse('manage'), async (req, res) => {
  const { title, body } = req.body || {};
  const announcement = await Announcement.create({
    course: req.course._id,
    title,
    body,
    author: req.user.id,
  });
  res.status(201).json(announcement);
});

module.exports = router;
