// routes/users.js - the admin manages accounts (Topic 8: Authorization)
//
//   GET    /api/users             -> list all users
//   POST   /api/users             -> add an instructor or a doctor
//   PUT    /api/users/:id/approve -> approve a student account
//   DELETE /api/users/:id         -> reject / remove an account

const express = require('express');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const { requireLogin, requireAdmin } = require('../middleware/auth');

const router = express.Router();

// Every route here needs a signed-in ADMIN
router.use(requireLogin, requireAdmin);

// LIST - never send the password hash to the browser
router.get('/', async (req, res) => {
  const users = await User.find().select('-password').sort({ name: 1 });
  res.json(users);
});

// ADD STAFF - the admin creates an instructor or a doctor (approved at once)
router.post('/', async (req, res) => {
  const { name, email, password, role } = req.body || {};

  if (role !== 'instructor' && role !== 'doctor') {
    return res.status(400).json({ message: 'Role must be instructor or doctor' });
  }
  if (typeof password !== 'string' || password.length < 6) {
    return res.status(400).json({ message: 'Password must be at least 6 characters' });
  }

  const hashedPassword = await bcrypt.hash(password, 10);
  const user = await User.create({ name, email, password: hashedPassword, role, approved: true });
  res.status(201).json({ _id: user._id, name: user.name, email: user.email, role: user.role });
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
