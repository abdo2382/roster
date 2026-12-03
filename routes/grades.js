// routes/grades.js - the grade sheet of a subject, publishing it, and the student's transcript
//
//   GET /api/v1/courses/:courseId/grades              -> staff: the whole sheet / student: my grade (if published)
//   PUT /api/v1/courses/:courseId/grades/:studentId   -> save one student's marks     (its staff)
//   PUT /api/v1/courses/:courseId/publish             -> show / hide grades to students (doctor, admin)
//   GET /api/v1/grades/me                             -> my transcript and GPA        (student)
//
// Who may enter what (like most universities):
//   instructor (teaching assistant) -> coursework only
//   doctor and admin                -> coursework, midterm and final, and publishing

const express = require('express');
const Student = require('../models/Student');
const Grade = require('../models/Grade');
const { PARTS, SCALE, summarize } = require('../config/grading');
const { requireLogin } = require('../middleware/auth');
const { loadCourse } = require('../middleware/courseAccess');

const router = express.Router();

// Only the doctor of the subject (or the admin) enters exam marks and publishes
function canEnterExams(user) {
  return user.role === 'doctor' || user.role === 'admin';
}

router.get('/courses/:courseId/grades', requireLogin, loadCourse('view'), async (req, res) => {
  const course = req.course;

  // A student sees their own grade, and only after the doctor publishes the grades
  if (req.user.role === 'student') {
    if (!course.gradesPublished) return res.json({ published: false, parts: PARTS });
    const grade = await Grade.findOne({ course: course._id, student: req.user.studentId });
    const mine = grade ? { coursework: grade.coursework, midterm: grade.midterm, final: grade.final, ...summarize(grade) } : null;
    return res.json({ published: true, parts: PARTS, grade: mine });
  }

  // The staff see one row for every student of the subject
  const students = await Student.find({ courses: course._id }).sort({ name: 1 });
  const grades = await Grade.find({ course: course._id });
  const rows = students.map((student) => {
    const grade = grades.find((g) => g.student.equals(student._id)) || {};
    const marks = { coursework: grade.coursework ?? null, midterm: grade.midterm ?? null, final: grade.final ?? null };
    return { student: { _id: student._id, name: student.name, email: student.email }, ...marks, ...summarize(marks) };
  });

  res.json({
    published: course.gradesPublished,
    parts: PARTS,
    scale: SCALE,
    canEnterExams: canEnterExams(req.user),
    rows,
  });
});

router.put('/courses/:courseId/grades/:studentId', requireLogin, loadCourse('manage'), async (req, res) => {
  const course = req.course;
  const student = await Student.findOne({ _id: req.params.studentId, courses: course._id });
  if (!student) return res.status(404).json({ message: 'This student does not take this subject' });

  // An empty box means "no mark yet"
  const toMark = (value) => (value === '' || value === null || value === undefined ? null : Number(value));

  const grade = (await Grade.findOne({ course: course._id, student: student._id })) ||
    new Grade({ course: course._id, student: student._id });

  grade.coursework = toMark(req.body.coursework);
  if (canEnterExams(req.user)) {
    grade.midterm = toMark(req.body.midterm);
    grade.final = toMark(req.body.final);
  }
  await grade.save(); // the schema checks every mark is between 0 and its maximum

  if (course.gradesPublished) await Grade.updateStudentGpa(student._id);
  res.json({ ...grade.toObject(), ...summarize(grade) });
});

router.put('/courses/:courseId/publish', requireLogin, loadCourse('manage'), async (req, res) => {
  if (!canEnterExams(req.user)) {
    return res.status(403).json({ message: 'Only the doctor of the subject can publish grades' });
  }
  req.course.gradesPublished = Boolean(req.body.published);
  await req.course.save();

  // Every student of this subject gets their GPA worked out again
  const grades = await Grade.find({ course: req.course._id });
  for (const grade of grades) await Grade.updateStudentGpa(grade.student);

  res.json({ message: req.course.gradesPublished ? 'Grades published' : 'Grades hidden from students' });
});

router.get('/grades/me', requireLogin, async (req, res) => {
  if (!req.user.studentId) return res.status(403).json({ message: 'Only students have a transcript' });
  res.json(await Grade.transcript(req.user.studentId));
});

module.exports = router;
