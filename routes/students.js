// routes/students.js - the RESTful API for students (Topic 6 + Topic 7: CRUD)
//
//   GET    /api/students       -> Read all students
//   POST   /api/students       -> Create a student
//   PUT    /api/students/:id   -> Update a student
//   DELETE /api/students/:id   -> Delete a student (admin only)

const express = require('express');
const Student = require('../models/Student');
const { requireLogin, requireAdmin, requireStaff } = require('../middleware/auth');

const router = express.Router();

// Every route in this file needs a signed-in admin, instructor or doctor
router.use(requireLogin, requireStaff);

// The admin sees every faculty. A doctor or instructor sees only the students of THEIR faculty.
function myStudents(user) {
  if (user.role === 'admin') return {};
  return { department: user.department || null }; // no faculty yet -> no students
}

// Take only the fields we expect from the request body (ignore anything extra).
// A doctor or instructor can only add students to their own faculty.
function studentFields(body = {}, user) {
  const { name, email, level, gpa } = body;
  const department = user.role === 'admin' ? body.department : user.department;
  return { name, email, department, level, gpa };
}

// READ - list the students, sorted by name
router.get('/', async (req, res) => {
  const students = await Student.find(myStudents(req.user)).sort({ name: 1 });
  res.json(students);
});

// CREATE - add a new student
router.post('/', async (req, res) => {
  const student = await Student.create(studentFields(req.body, req.user));
  res.status(201).json(student); // 201 = Created
});

// UPDATE - change an existing student (staff: only students of their faculty)
router.put('/:id', async (req, res) => {
  const student = await Student.findOneAndUpdate(
    { _id: req.params.id, ...myStudents(req.user) },
    studentFields(req.body, req.user),
    { new: true, runValidators: true } // return the new version + check the rules again
  );
  if (!student) return res.status(404).json({ message: 'Student not found' });
  res.json(student);
});

// DELETE - remove a student (requireAdmin runs first)
router.delete('/:id', requireAdmin, async (req, res) => {
  const student = await Student.findByIdAndDelete(req.params.id);
  if (!student) return res.status(404).json({ message: 'Student not found' });
  res.json({ message: 'Student deleted' });
});

module.exports = router;
