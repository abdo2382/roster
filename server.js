// server.js - the starting point of the back-end (Topic 6: Node.js + Express)
// Run it with:  npm start   then open  http://localhost:3000

require('dotenv').config({ quiet: true }); // reads the .env file into process.env

const express = require('express');
const path = require('path');
const crypto = require('crypto');

const connectDB = require('./config/db');
const seedIfEmpty = require('./seed');
const errorHandler = require('./middleware/errorHandler');

// The secret key used to sign login tokens. It should come from .env.
// If it is missing we create a random one, so a secret is never written in the code.
process.env.JWT_SECRET ||= crypto.randomBytes(32).toString('hex');

const app = express();
const PORT = process.env.PORT || 3000;

// ---------- Middleware (runs on every request, in this order) ----------

// 1. Read JSON sent by the browser and put it in req.body
app.use(express.json());

// 2. Serve the front-end files (HTML, CSS, JS) from the "public" folder
app.use(express.static(path.join(__dirname, 'public')));

// 3. Our own small middleware: print every API request in the terminal
app.use((req, res, next) => {
  console.log(req.method, req.url);
  next(); // pass the request to the next step
});

// ---------- Routes ----------
app.use('/api/auth', require('./routes/auth'));         // register + login
app.use('/api/users', require('./routes/users'));       // admin: approve students, add staff
app.use('/api/students', require('./routes/students')); // CRUD for students
// These three files hold full paths like /courses/:courseId/assignments, so they are mounted on /api
app.use('/api', require('./routes/assignments'));       // assignments + students' submissions
app.use('/api', require('./routes/attendance'));        // attendance of lectures and sections
app.use('/api', require('./routes/grades'));            // grade sheet, publishing, transcript
app.use('/api/courses', require('./routes/courses'));   // subjects + their lectures and announcements
app.use('/api/lectures', require('./routes/lectures')); // download / delete one lecture
app.use('/api/announcements', require('./routes/announcements')); // delete one announcement

// Any other /api address does not exist -> 404
app.use('/api', (req, res) => {
  res.status(404).json({ message: 'This API route does not exist' });
});

// Errors from any route end up here
app.use(errorHandler);

// ---------- Start ----------
async function start() {
  await connectDB();   // 1. connect to MongoDB
  await seedIfEmpty(); // 2. add sample data the first time
  app.listen(PORT, () => {
    console.log(`Server is running: http://localhost:${PORT}`);
  });
}

start();
