// routes/users.js - the admin manages accounts (Topic 8: Authorization)
//
//   GET    /api/users             -> list all users
//   POST   /api/users             -> add an instructor or a doctor (with faculty + subjects)
//   PUT    /api/users/:id         -> change the faculty and subjects of a doctor / instructor,
//                                    or the faculty and year of a student
//   PUT    /api/users/:id/approve -> approve a student account
//   DELETE /api/users/:id         -> reject / remove an account

const express = require('express');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const Course = require('../models/Course');
const DEPARTMENTS = require('../config/departments');
const { requireLogin, requireAdmin } = require('../middleware/auth');

const router = express.Router();

// Every route here needs a signed-in ADMIN
router.use(requireLogin, requireAdmin);

// LIST - never send the password hash to the browser
router.get('/', async (req, res) => {
  const users = await User.find().select('-password').sort({ name: 1 });
  res.json(users);
});

// A doctor / instructor works in ONE faculty and teaches only subjects of that faculty.
// Returns a message if something is wrong, or the list of subject ids if it is fine.
async function checkAssignment(department, courseIds) {
  if (!DEPARTMENTS.includes(department)) return { problem: 'Choose a faculty from the list' };
  if (!Array.isArray(courseIds)) courseIds = [];
  courseIds = [...new Set(courseIds.map(String))]; // remove repeated ids

  const courses = await Course.find({ _id: { $in: courseIds } });
  if (courses.length !== courseIds.length) return { problem: 'One of the subjects was not found' };
  if (courses.some((course) => course.department !== department)) {
    return { problem: 'Every subject must belong to the chosen faculty' };
  }
  return { courses: courses.map((course) => course._id) };
}

// ADD STAFF - the admin creates an instructor or a doctor (approved at once)
router.post('/', async (req, res) => {
  const { name, email, password, role, department, courses } = req.body || {};

  if (role !== 'instructor' && role !== 'doctor') {
    return res.status(400).json({ message: 'Role must be instructor or doctor' });
  }
  if (typeof password !== 'string' || password.length < 6) {
    return res.status(400).json({ message: 'Password must be at least 6 characters' });
  }
  const assignment = await checkAssignment(department, courses);
  if (assignment.problem) return res.status(400).json({ message: assignment.problem });

  const hashedPassword = await bcrypt.hash(password, 10);
  const user = await User.create({
    name,
    email,
    password: hashedPassword,
    role,
    approved: true,
    department,
    courses: assignment.courses,
  });
  res.status(201).json({ _id: user._id, name: user.name, email: user.email, role: user.role });
});

// EDIT - change where a person belongs
router.put('/:id', async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) return res.status(404).json({ message: 'User not found' });
  const { department, courses, level } = req.body || {};

  if (user.role === 'doctor' || user.role === 'instructor') {
    const assignment = await checkAssignment(department, courses);
    if (assignment.problem) return res.status(400).json({ message: assignment.problem });
    user.department = department;
    user.courses = assignment.courses;
  } else if (user.role === 'student') {
    if (!DEPARTMENTS.includes(department)) return res.status(400).json({ message: 'Choose a faculty from the list' });
    if (![1, 2, 3, 4].includes(Number(level))) return res.status(400).json({ message: 'Year must be between 1 and 4' });
    user.department = department;
    user.level = Number(level);
  } else {
    return res.status(400).json({ message: 'The admin account has no faculty' });
  }

  await user.save(); // runs the schema rules (for example: year between 1 and 4)
  res.json({ message: 'Changes saved' });
});

// APPROVE - let a student sign in
router.put('/:id/approve', async (req, res) => {
  const user = await User.findByIdAndUpdate(req.params.id, { approved: true }, { new: true });
  if (!user) return res.status(404).json({ message: 'User not found' });
  res.json({ message: 'User approved' });
});

// DELETE - reject a request or remove an account (an admin cannot be deleted)
router.delete('/:id', async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) return res.status(404).json({ message: 'User not found' });
  if (user.role === 'admin') {
    return res.status(400).json({ message: 'An admin account cannot be deleted' });
  }
  await user.deleteOne();
  res.json({ message: 'User deleted' });
});

module.exports = router;
