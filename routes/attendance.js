// routes/attendance.js - who came to each lecture and section
//
//   GET    /api/v1/courses/:courseId/attendance  -> staff: every session + each student's total
//                                                student: my own attendance
//   POST   /api/v1/courses/:courseId/attendance  -> record a session              (its staff)
//   DELETE /api/v1/attendance/:id                -> delete a session              (its staff)

const express = require('express');
const Course = require('../models/Course');
const Student = require('../models/Student');
const Attendance = require('../models/Attendance');
const { requireLogin } = require('../middleware/auth');
const { loadCourse, canManageCourse } = require('../middleware/courseAccess');

const router = express.Router();

router.get('/courses/:courseId/attendance', requireLogin, loadCourse('view'), async (req, res) => {
  const sessions = await Attendance.find({ course: req.course._id }).sort({ date: 1 });

  // A student sees only their own attendance
  if (req.user.role === 'student') {
    const mine = sessions.map((session) => ({
      _id: session._id,
      title: session.title,
      date: session.date,
      present: session.present.some((id) => id.equals(req.user.studentId)),
    }));
    return res.json({ sessions: mine, attended: mine.filter((s) => s.present).length, total: mine.length });
  }

  // The staff see every session and how many sessions each student came to
  const students = await Student.find({ courses: req.course._id }).sort({ name: 1 });
  res.json({
    sessions: sessions.map((session) => ({
      _id: session._id,
      title: session.title,
      date: session.date,
      presentCount: session.present.length,
    })),
    students: students.map((student) => ({
      _id: student._id,
      name: student.name,
      attended: sessions.filter((session) => session.present.some((id) => id.equals(student._id))).length,
    })),
    total: sessions.length,
  });
});

router.post('/courses/:courseId/attendance', requireLogin, loadCourse('manage'), async (req, res) => {
  const { title, date, present } = req.body || {};
  if (!Array.isArray(present)) return res.status(400).json({ message: 'Send the list of students who came' });

  // Only students of this subject can be marked present
  const students = await Student.find({ _id: { $in: present }, courses: req.course._id });
  const session = await Attendance.create({
    course: req.course._id,
    title,
    date: date || undefined,
    present: students.map((student) => student._id),
    takenBy: req.user.id,
  });
  res.status(201).json(session);
});

router.delete('/attendance/:id', requireLogin, async (req, res) => {
  const session = await Attendance.findById(req.params.id);
  const course = session && (await Course.findById(session.course));
  if (!session || !course) return res.status(404).json({ message: 'Session not found' });
  if (!canManageCourse(req.user, course)) {
    return res.status(403).json({ message: 'This subject is not one of your subjects' });
  }
  await session.deleteOne();
  res.json({ message: 'Session deleted' });
});

module.exports = router;
