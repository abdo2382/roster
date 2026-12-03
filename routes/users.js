// routes/users.js - the admin manages accounts (Topic 8: Authorization)
//
//   GET    /api/v1/users             -> list all users
//   POST   /api/v1/users             -> add an instructor or a doctor with the subjects they teach
//   PUT    /api/v1/users/:id         -> change the subjects of a doctor / instructor
//   PUT    /api/v1/users/:id/approve -> approve a student account (adds them to the students list)
//   DELETE /api/v1/users/:id         -> reject / remove an account

const express = require('express');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const Course = require('../models/Course');
const Student = require('../models/Student');
const DEPARTMENTS = require('../config/departments');
const { requireLogin, requireAdmin } = require('../middleware/auth');

const router = express.Router();
const FACULTY = DEPARTMENTS[0]; // Computer Science

// Every route here needs a signed-in ADMIN
router.use(requireLogin, requireAdmin);

// LIST - never send the password hash to the browser
router.get('/', async (req, res) => {
  const users = await User.find().select('-password').sort({ name: 1 });
  res.json(users);
});

// Checks the subjects given to a doctor / instructor.
// Returns { problem } if something is wrong, or { courses } with the subject ids if it is fine.
async function checkSubjects(courseIds) {
  if (!Array.isArray(courseIds)) courseIds = [];
  courseIds = [...new Set(courseIds.map(String))]; // remove repeated ids

  const courses = await Course.find({ _id: { $in: courseIds } });
  if (courses.length !== courseIds.length) return { problem: 'One of the subjects was not found' };
  return { courses: courses.map((course) => course._id) };
}

// ADD STAFF - the admin creates an instructor or a doctor (approved at once)
router.post('/', async (req, res) => {
  const { name, email, password, role, courses } = req.body || {};

  if (role !== 'instructor' && role !== 'doctor') {
    return res.status(400).json({ message: 'Role must be instructor or doctor' });
  }
  if (typeof password !== 'string' || password.length < 6) {
    return res.status(400).json({ message: 'Password must be at least 6 characters' });
  }
  const subjects = await checkSubjects(courses);
  if (subjects.problem) return res.status(400).json({ message: subjects.problem });

  const hashedPassword = await bcrypt.hash(password, 10);
  const user = await User.create({
    name,
    email,
    password: hashedPassword,
    role,
    approved: true,
    department: FACULTY,
    courses: subjects.courses,
  });
  res.status(201).json({ _id: user._id, name: user.name, email: user.email, role: user.role });
});

// EDIT - change the subjects a doctor / instructor teaches
router.put('/:id', async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) return res.status(404).json({ message: 'User not found' });
  if (user.role !== 'doctor' && user.role !== 'instructor') {
    return res.status(400).json({ message: 'Only doctors and instructors teach subjects' });
  }

  const subjects = await checkSubjects(req.body && req.body.courses);
  if (subjects.problem) return res.status(400).json({ message: subjects.problem });

  user.department = FACULTY;
  user.courses = subjects.courses;
  await user.save();
  res.json({ message: 'Changes saved' });
});

// APPROVE - let a student sign in, and add them to the students list
router.put('/:id/approve', async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) return res.status(404).json({ message: 'User not found' });

  user.approved = true;
  await user.save();
  if (user.role === 'student') await Student.addFromAccount(user);

  res.json({ message: 'User approved and added to the students list' });
});

// DELETE - reject a request or remove an account (an admin cannot be deleted).
// A student's record in the students list is removed too.
router.delete('/:id', async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) return res.status(404).json({ message: 'User not found' });
  if (user.role === 'admin') {
    return res.status(400).json({ message: 'An admin account cannot be deleted' });
  }
  const record = user.role === 'student' && (await Student.findOne({ user: user._id }));
  if (record) await Student.deleteWithRecords(record);
  await user.deleteOne();
  res.json({ message: 'User deleted' });
});

module.exports = router;
