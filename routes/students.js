// routes/students.js - the RESTful API for students (Topic 6 + Topic 7: CRUD)
//
//   GET    /api/v1/students              -> Read all students
//   POST   /api/v1/students              -> Create a student
//   PUT    /api/v1/students/:id          -> Update a student
//   PUT    /api/v1/students/:id/courses  -> Choose the subjects a student takes
//   GET    /api/v1/students/:id/transcript -> The student's published grades and GPA
//   DELETE /api/v1/students/:id          -> Delete a student and their account (admin only)
//
// The admin, doctors and instructors can use all of these, except DELETE (admin only).

const express = require('express');
const Student = require('../models/Student');
const Course = require('../models/Course');
const User = require('../models/User');
const Grade = require('../models/Grade');
const { requireLogin, requireAdmin, requireStaff } = require('../middleware/auth');

const router = express.Router();

// Every route in this file needs a signed-in admin, instructor or doctor
router.use(requireLogin, requireStaff);

// Take only the fields we expect from the request body (ignore anything extra).
// The GPA is not here: it is worked out from the published grades (models/Grade.js).
function studentFields(body = {}) {
  const { name, email, level } = body;
  return { name, email, level };
}

// READ - list the students, sorted by name
router.get('/', async (req, res) => {
  const students = await Student.find().sort({ name: 1 });
  res.json(students);
});

// CREATE - add a new student
router.post('/', async (req, res) => {
  const student = await Student.create(studentFields(req.body));
  res.status(201).json(student); // 201 = Created
});

// UPDATE - change an existing student
router.put('/:id', async (req, res) => {
  const student = await Student.findById(req.params.id);
  if (!student) return res.status(404).json({ message: 'Student not found' });

  Object.assign(student, studentFields(req.body));
  await student.validate(); // check the rules before changing anything

  // Keep the sign-in account in step: same name, same email
  if (student.user) {
    await User.updateOne({ _id: student.user }, { name: student.name, email: student.email, level: student.level });
  }
  await student.save();
  res.json(student);
});

// SUBJECTS - choose exactly which subjects this student takes.
// Any subject of any year can be chosen, so a failed subject can be taken again later.
router.put('/:id/courses', async (req, res) => {
  const student = await Student.findById(req.params.id);
  if (!student) return res.status(404).json({ message: 'Student not found' });

  let ids = req.body && req.body.courses;
  if (!Array.isArray(ids)) return res.status(400).json({ message: 'Send the list of subjects' });
  ids = [...new Set(ids.map(String))]; // remove repeated ids

  const courses = await Course.find({ _id: { $in: ids } });
  if (courses.length !== ids.length) return res.status(400).json({ message: 'One of the subjects was not found' });

  student.courses = courses.map((course) => course._id);
  await student.save();
  res.json(student);
});

// TRANSCRIPT - published grades and GPA (to see failed subjects before choosing new ones)
router.get('/:id/transcript', async (req, res) => {
  res.json(await Grade.transcript(req.params.id));
});

// DELETE - remove a student, their grades and work, and their sign-in account (requireAdmin runs first)
router.delete('/:id', requireAdmin, async (req, res) => {
  const student = await Student.findById(req.params.id);
  if (!student) return res.status(404).json({ message: 'Student not found' });
  await Student.deleteWithRecords(student);
  if (student.user) await User.deleteOne({ _id: student.user, role: 'student' });
  res.json({ message: 'Student deleted' });
});

module.exports = router;
