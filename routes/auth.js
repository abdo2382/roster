// routes/auth.js - create an account and sign in (Topic 8: Authentication)
//
//   POST /api/v1/auth/register  -> create a new STUDENT account (waits for the admin)
//   POST /api/v1/auth/login     -> sign in (only approved accounts)
//   GET  /api/v1/auth/me        -> who am I? (fresh name, role, faculty and year)

const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const DEPARTMENTS = require("../config/departments");
const { requireLogin } = require("../middleware/auth");

const router = express.Router();

// Build the answer we send after a successful login.
// The token is like a signed ID card: the browser shows it with every request.
function loginResponse(user) {
  const token = jwt.sign(
    { id: user._id, name: user.name, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: "1d" }, // the token stops working after 1 day
  );
  return {
    token,
    user: publicUser(user),
  };
}

// The parts of a user that the browser may see (never the password hash)
function publicUser(user) {
  return {
    name: user.name,
    email: user.email,
    role: user.role,
    department: user.department,
    level: user.level,
  };
}

// REGISTER
router.post("/register", async (req, res) => {
  const { name, email, password, level } = req.body || {};

  if (typeof password !== "string" || password.length < 6) {
    return res
      .status(400)
      .json({ message: "Password must be at least 6 characters" });
  }

  // A student chooses their year. The faculty is always Computer Science.
  if (![1, 2, 3, 4].includes(Number(level))) {
    return res.status(400).json({ message: "Choose your year (1 to 4)" });
  }

  // Hash the password so nobody can read it, even inside the database
  const hashedPassword = await bcrypt.hash(password, 10);

  // role and approved are NOT read from the request, so nobody can choose them.
  // The model gives every new account: role = student, approved = false.
  await User.create({
    name,
    email,
    password: hashedPassword,
    department: DEPARTMENTS[0],
    level: Number(level),
  });

  // No token here: the student must wait until the admin approves the account.
  res.status(201).json({
    message: "Account created. You can sign in after the admin approves it.",
  });
});

// LOGIN
router.post("/login", async (req, res) => {
  const { email, password } = req.body || {};

  // String(...) makes sure we search with plain text only (blocks NoSQL injection)
  const user = await User.findOne({ email: String(email).toLowerCase() });
  const passwordIsCorrect =
    user && (await bcrypt.compare(String(password), user.password));

  // Same message for both cases, so attackers cannot guess which emails exist
  if (!passwordIsCorrect) {
    return res.status(401).json({ message: "Wrong email or password" });
  }

  // Correct password, but the admin has not approved this account yet
  if (!user.approved) {
    return res
      .status(403)
      .json({ message: "Your account is waiting for the admin to approve it" });
  }

  res.json(loginResponse(user));
});

// ME - the browser asks this when a page opens, so changes made by the admin show at once
router.get("/me", requireLogin, async (req, res) => {
  const user = await User.findById(req.user.id);
  // A student's year comes from their record in the students list (staff may change it)
  res.json({ ...publicUser(user), level: req.user.level });
});

module.exports = router;
