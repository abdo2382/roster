// middleware/auth.js - protects the routes (Topic 8: Authentication & Authorization)

const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Student = require('../models/Student');

// Authentication: "who are you?"
// The browser sends the token in a header:  Authorization: Bearer <token>
async function requireLogin(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.replace('Bearer ', '');

  try {
    // verify() throws an error if the token is fake or expired
    const payload = jwt.verify(token, process.env.JWT_SECRET); // { id, name, role }

    // Check the database too: if the admin deleted this user, the old token stops working
    const user = await User.findById(payload.id);
    if (!user || !user.approved) throw new Error('not allowed');

    req.user = {
      id: user._id,
      name: user.name,
      role: user.role,
      department: user.department, // the faculty (empty for the admin)
      level: user.level,           // students only
      courses: user.courses.map(String), // ids of the subjects a doctor / instructor teaches
      enrolled: [],                      // ids of the subjects a student is taking
      studentId: null,                   // the student's record in the students list
    };

    // A student sees only the subjects on their student record (chosen by the admin or staff)
    if (user.role === 'student') {
      const record = await Student.findOne({ user: user._id });
      if (record) {
        req.user.studentId = record._id;
        req.user.enrolled = record.courses.map(String);
        req.user.level = record.level;
      }
    }
    next();
  } catch (error) {
    res.status(401).json({ message: 'Please sign in first' });
  }
}

// Authorization: "are you allowed to do this?"
function requireAdmin(req, res, next) {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Only an admin can do this' });
  }
  next();
}

// Admin, instructor and doctor can use the students list. A student cannot.
function requireStaff(req, res, next) {
  if (req.user.role === 'student') {
    return res.status(403).json({ message: 'Students cannot use this page' });
  }
  next();
}

module.exports = { requireLogin, requireAdmin, requireStaff };
