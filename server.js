// server.js - the starting point of the back-end (Topic 6: Node.js + Express)
// Run it with:  npm start   then open  http://localhost:3000

require('dotenv').config({ quiet: true }); // reads the .env file into process.env

const express = require('express');
const path = require('path');
const crypto = require('crypto');
const mongoose = require('mongoose');

const connectDB = require('./config/db');
const seedIfEmpty = require('./seed');
const errorHandler = require('./middleware/errorHandler');
const { securityHeaders, corsPolicy, apiLimiter, loginLimiter } = require('./middleware/security');

// The secret key used to sign login tokens. It should come from .env.
// If it is missing we create a random one, so a secret is never written in the code.
process.env.JWT_SECRET ||= crypto.randomBytes(32).toString('hex');

const app = express();
const PORT = process.env.PORT || 3000;

// On Render the requests pass through one proxy. This line lets Express see the user's
// real IP address (needed by the rate limiter), not the proxy's address.
app.set('trust proxy', 1);

// ---------- Middleware (runs on every request, in this order) ----------

// 1. Security headers (helmet) - see middleware/security.js
app.use(securityHeaders);

// 2. Read JSON sent by the browser and put it in req.body (at most 1 MB)
app.use(express.json({ limit: '1mb' }));

// 3. Serve the front-end files (HTML, CSS, JS) from the "public" folder
app.use(express.static(path.join(__dirname, 'public')));

// 4. Our own small middleware: print every API request in the terminal
app.use((req, res, next) => {
  console.log(req.method, req.url);
  next(); // pass the request to the next step
});

// ---------- Health check ----------
// Render (and the CI pipeline) call this address to know the app is alive.
// 200 = everything works, 503 = the server runs but the database is not connected.
app.get('/api/health', (req, res) => {
  const databaseConnected = mongoose.connection.readyState === 1;
  res.status(databaseConnected ? 200 : 503).json({
    status: databaseConnected ? 'ok' : 'error',
    database: databaseConnected ? 'connected' : 'disconnected',
    uptimeSeconds: Math.round(process.uptime()),
    time: new Date().toISOString(),
  });
});

// ---------- Routes: version 1 of the API, all under /api/v1 ----------
// If we change the API one day, we add /api/v2 and old apps keep working on /api/v1.
const v1 = express.Router();

v1.use('/auth/login', loginLimiter);                   // stop password guessing
v1.use('/auth', require('./routes/auth'));             // register + login
v1.use('/users', require('./routes/users'));           // admin: approve students, add staff
v1.use('/students', require('./routes/students'));     // CRUD for students
// These three files hold full paths like /courses/:courseId/assignments, so they are mounted on /api/v1
v1.use(require('./routes/assignments'));               // assignments + students' submissions
v1.use(require('./routes/attendance'));                // attendance of lectures and sections
v1.use(require('./routes/grades'));                    // grade sheet, publishing, transcript
v1.use('/courses', require('./routes/courses'));       // subjects + their lectures and announcements
v1.use('/lectures', require('./routes/lectures'));     // download / delete one lecture
v1.use('/announcements', require('./routes/announcements')); // delete one announcement

app.use('/api/v1', corsPolicy, apiLimiter, v1);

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
