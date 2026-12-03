# Roster - University System (Faculty of Computer Science)

A full-stack university system for the Faculty of Computer Science, built like the
systems universities use around the world (Canvas, Moodle, Blackboard for teaching, and a
student-records system for grades). Four roles work together:

- **Admin** (student affairs): subjects and credit hours, accounts, choosing each student's subjects.
- **Doctor**: lectures, announcements, assignments, attendance, exam marks, publishing grades.
- **Instructor** (teaching assistant): section material, assignments, attendance, coursework marks.
- **Student**: downloads lectures, hands in assignments, sees attendance, grades, transcript and GPA.

## Live demo

**<https://roster-4-l8ur.onrender.com>** (free Render plan: the first visit after a quiet
period can take about 30 seconds while the server wakes up).

| Role | Email | Password |
| ---- | ----- | -------- |
| Admin | `admin@roster.edu` | `admin123` |
| Doctor | `sara.ahmed@roster.edu` | `demo1234` |
| Instructor (TA) | `omar.nabil@roster.edu` | `demo1234` |
| Student | `mona.hany@roster.edu` | `demo1234` |

Health check: <https://roster-4-l8ur.onrender.com/api/health>

## Architecture

```mermaid
flowchart LR
  B["Browser<br/>HTML, CSS, JavaScript"] -- "HTTPS + JSON<br/>Bearer token" --> R
  subgraph Render["Render (Node.js web service)"]
    R["Express server<br/>helmet, CORS, rate limit"] --> A["/api/v1 routes<br/>auth, users, students, courses,<br/>assignments, attendance, grades"]
    A --> M["Middleware<br/>requireLogin, roles, loadCourse"]
    R --> H["/api/health"]
  end
  A -- Mongoose --> D[("MongoDB Atlas<br/>9 collections + GridFS files")]
  G["GitHub push to main"] --> C["GitHub Actions<br/>53 tests"] -- "tests pass" --> Render
```

**Front-end:** HTML, CSS, JavaScript (no framework)
**Back-end:** Node.js + Express
**Database:** MongoDB + Mongoose

---

## How to run

You need [Node.js](https://nodejs.org) installed.

```bash
npm install
```

```bash
npm start
```

Then open <http://localhost:3000> and sign in with the demo admin account:

| Email              | Password   |
| ------------------ | ---------- |
| `admin@roster.edu` | `admin123` |

**About the database.** If there is no `MONGO_URI` in the `.env` file, the app starts
a small demo MongoDB by itself and saves the data in the `demo-data` folder.
The first start downloads MongoDB once (about 290 MB), so it can take a few minutes.
To use a real database (for example MongoDB Atlas), copy `.env.example` to `.env`
and put your connection string in `MONGO_URI`.

### Demo data and tests

On an **empty** database (never the real one), with the server running:

```bash
npm run demo-data   # doctors, instructors, students, lectures, assignments, attendance, grades
npm test            # 53 end-to-end tests: every role, allowed and refused actions, security
```

Demo accounts use the password `demo1234`, for example `sara.ahmed@roster.edu` (doctor),
`omar.nabil@roster.edu` (instructor) and `mona.hany@roster.edu` (student).
Set `ROSTER_URL` if the server is not on `http://localhost:3000`.

---

## Project files

```
wep/
│
├── public/                 FRONT-END (runs in the browser)
│   ├── index.html          sign in / create account
│   ├── courses.html        Subjects (admin: all 48 + add/edit/delete; doctor: their subjects)
│   ├── course.html         one subject: Lectures, Announcements, Assignments, Attendance, Grades tabs
│   ├── student.html        a student's home: only their subject cards
│   ├── transcript.html     a student's grades by term + GPA
│   ├── dashboard.html      Students: add/edit students and choose their subjects
│   ├── users.html          admin: approve sign-ups, create doctor / instructor accounts
│   ├── css/style.css       all the styling
│   └── js/
│       ├── api.js          talking to the server (fetch, upload, download) + small helpers
│       ├── subjects.js     drawing subjects: cards and check boxes (used by 5 pages)
│       ├── login.js        sign-in page
│       ├── courses.js      Subjects page
│       ├── course.js       one subject page (tabs, lectures, announcements)
│       ├── assignments.js  the Assignments tab (give, hand in, mark)
│       ├── attendance.js   the Attendance tab (roll call, rates)
│       ├── grades.js       the Grades tab (grade sheet, publish, my grade)
│       ├── transcript.js   the My grades page
│       ├── voice.js        speech to text (Web Speech API)
│       ├── student.js      student home
│       ├── dashboard.js    Students page
│       └── users.js        Users page
│
├── server.js               BACK-END starting point (Express)
├── routes/
│   ├── auth.js             register, login, "who am I"
│   ├── courses.js          subjects + their lectures and announcements
│   ├── lectures.js         download / delete one lecture
│   ├── announcements.js    delete one announcement
│   ├── students.js         students (CRUD) + choosing their subjects + transcript
│   ├── assignments.js      assignments, handed-in work, marks
│   ├── attendance.js       attendance sessions
│   ├── grades.js           grade sheet, publishing, my transcript
│   └── users.js            admin: approve, create staff, set their subjects
├── middleware/
│   ├── auth.js             checks the login token and the role
│   ├── courseAccess.js     who may see / change a subject
│   ├── errorHandler.js     turns errors into JSON answers
│   └── security.js         security headers, CORS, rate limits
├── models/
│   ├── User.js             an account (admin, doctor, instructor, student)
│   ├── Student.js          a student record (year, GPA, the subjects they take)
│   ├── Course.js           a subject (code, name, year, term)
│   ├── Lecture.js          lecture content (file in GridFS and/or a link)
│   ├── Announcement.js     a message to a subject's students
│   ├── Assignment.js       work given to a subject (deadline, full mark, sheet)
│   ├── Submission.js       a student's handed-in file + mark + feedback
│   ├── Attendance.js       one lecture / section and who came
│   └── Grade.js            one student's marks in one subject + transcript + GPA
├── config/
│   ├── db.js               connects to MongoDB
│   ├── departments.js      the faculty (Computer Science)
│   ├── curriculum.js       the 48 subjects (4 years x 2 terms x 6)
│   ├── grading.js          marks out of 100, grade letters, pass mark
│   └── files.js            file uploads (multer) saved in MongoDB (GridFS)
├── tests/
│   ├── api-tests.js        53 end-to-end tests
│   └── demo-data.js        fills an empty database with demo data
├── .github/workflows/ci.yml  CI/CD: test on every push, deploy main to Render
├── seed.js                 first-run data + one-time database update
└── .env.example            example settings
```

---

## Team split (5 members)

Each member owns one part of the system: the code, its testing and its explanation.
Every member has a detailed Arabic guide to their tasks and code (member files).

### Part 1 - Abdelrahman Alaa (team leader): accounts, permissions and voice typing

Files: `server.js`, `routes/auth.js`, `routes/users.js`, `middleware/auth.js`,
`middleware/courseAccess.js`, `models/User.js`, `public/js/voice.js`

- The server and the order of the middleware.
- Sign up (always an unapproved student), login with bcrypt and a JWT, `/api/v1/auth/me`.
- `requireLogin`, `requireAdmin`, `requireStaff`, and the subject rules
  `canManageCourse` / `canViewCourse` / `loadCourse`.
- The admin: approving students (adds them to the Students list), creating doctors and
  instructors with their subjects.
- Speech to text for announcements with the Web Speech API (English and Arabic).
- Leading the team: splitting the work and joining the parts on GitHub.

### Part 2 - Ahmed Belal: students and subjects API

Files: `routes/students.js`, `routes/courses.js`, `routes/lectures.js`,
`routes/announcements.js`, `routes/assignments.js`, `routes/attendance.js`,
`routes/grades.js`, `middleware/errorHandler.js`, `config/curriculum.js`

- The 48-subject curriculum and the subjects API (list by role, add, edit, delete with clean-up).
- Students CRUD, choosing each student's subjects from any year (carried-over subjects),
  and the transcript route.
- Lectures (file or link) and announcements.
- Assignments (deadline, late flag, no re-hand-in after marking, marks), attendance, and
  grades (instructors: coursework only; doctors publish).
- One error handler that turns every error into a clear JSON answer (400, 404, 409, 500).

### Part 3 - Ahmed Mohamed: front end and design

Files: `public/*.html`, `public/css/style.css`, `public/js/api.js`, `subjects.js`,
`course.js`, `assignments.js`, `attendance.js`, `grades.js`, `dashboard.js`,
`users.js`, `student.js`, `transcript.js`, `login.js`

- Semantic HTML, forms, `<dialog>`, `<details>`, `<template>`, ARIA tabs, accessibility.
- The design system: CSS variables, year colors, the notebook cover in pure CSS,
  Flexbox and Grid, responsive design down to phones, Arabic and English text direction.
- `fetch` with JSON and the token, file upload with `FormData`, protected downloads.
- The subject page and its five tabs, the transcript page, the Students page.

### Part 4 - Eyad Haitham: database

Files: `config/db.js`, `models/*.js`, `config/files.js`, `config/grading.js`, `seed.js`

- MongoDB Atlas (and the local demo database), the nine Mongoose schemas and references.
- Files in GridFS with multer (allowed types, 20 MB limit).
- Grading rules and the GPA weighted by credit hours.
- Sample data and the one-time migration.
- Atlas security: the app's database user and the IP access list.

### Part 5 - Manna allah Elsaied: testing and hosting

Files: `tests/api-tests.js`, `tests/demo-data.js`, `.github/workflows/ci.yml`,
`middleware/security.js`, `package.json` scripts, `.env.example`, `.gitignore`

- 53 automated end-to-end tests for every role, allowed and refused actions, and security.
- The CI/CD pipeline (`.github/workflows/ci.yml`) and the health check (`/api/health`).
- Demo data created through the API.
- Security: rate limiting, CORS and security headers (`middleware/security.js`).
- GitHub, Render (deployed by the pipeline after the tests pass) and the environment variables.

---

## The REST API

| Method | Address              | What it does      | Who can use it |
| ------ | -------------------- | ----------------- | -------------- |
| GET    | `/api/health`                | Is the server and database alive? (no version, no token) | Everyone |
| POST   | `/api/v1/auth/register`      | Create a student account (waits for approval) | Everyone              |
| POST   | `/api/v1/auth/login`         | Sign in (approved accounts only)              | Everyone              |
| GET    | `/api/v1/auth/me`            | My fresh name, role, faculty and year         | Signed in             |
| GET    | `/api/v1/students`           | Read all students                             | Admin, instructor, doctor |
| POST   | `/api/v1/students`           | Create a student                              | Admin, instructor, doctor |
| PUT    | `/api/v1/students/:id`       | Update a student                              | Admin, instructor, doctor |
| PUT    | `/api/v1/students/:id/courses` | Choose the subjects a student takes (any year) | Admin, instructor, doctor |
| DELETE | `/api/v1/students/:id`       | Delete a student                              | Admin only            |
| GET    | `/api/v1/users`              | List all accounts                             | Admin only            |
| POST   | `/api/v1/users`              | Add an instructor or a doctor (faculty + subjects) | Admin only       |
| PUT    | `/api/v1/users/:id`          | Change faculty + subjects (staff) or faculty + year (student) | Admin only |
| PUT    | `/api/v1/users/:id/approve`  | Approve a student account                     | Admin only            |
| DELETE | `/api/v1/users/:id`          | Reject / delete an account                    | Admin only            |
| GET    | `/api/v1/courses`            | My subjects (admin: all)                      | Signed in             |
| POST   | `/api/v1/courses`            | Create a subject                              | Admin only            |
| PUT    | `/api/v1/courses/:id`        | Rename a subject or move it to another year / term | Admin only       |
| DELETE | `/api/v1/courses/:id`        | Delete a subject with its content             | Admin only            |
| GET    | `/api/v1/courses/:id`        | One subject and its staff                     | Its staff and students |
| GET    | `/api/v1/courses/:id/lectures` | Lectures of a subject                       | Its staff and students |
| POST   | `/api/v1/courses/:id/lectures` | Upload a lecture (file and/or link)         | Its staff, admin      |
| GET    | `/api/v1/lectures/:id/file`  | Download a lecture file                       | Its staff and students |
| DELETE | `/api/v1/lectures/:id`       | Delete a lecture                              | Its staff, admin      |
| GET    | `/api/v1/courses/:id/announcements` | Announcements of a subject             | Its staff and students |
| POST   | `/api/v1/courses/:id/announcements` | Post an announcement                   | Its staff, admin      |
| DELETE | `/api/v1/announcements/:id`  | Delete an announcement                        | Its staff, admin      |
| GET    | `/api/v1/courses/:id/assignments` | Assignments (+ my submission / counts)   | Its staff and students |
| POST   | `/api/v1/courses/:id/assignments` | Give an assignment (optional sheet)      | Its staff, admin      |
| DELETE | `/api/v1/assignments/:id`    | Delete an assignment and its handed-in work   | Its staff, admin      |
| POST   | `/api/v1/assignments/:id/submit` | Hand in a file (late if after the deadline) | Its students        |
| GET    | `/api/v1/assignments/:id/submissions` | Who handed in, with their files      | Its staff, admin      |
| PUT    | `/api/v1/submissions/:id`    | Give a mark and feedback                      | Its staff, admin      |
| GET    | `/api/v1/courses/:id/attendance` | Sessions + totals (student: my own)       | Its staff and students |
| POST   | `/api/v1/courses/:id/attendance` | Record who came to a lecture / section    | Its staff, admin      |
| DELETE | `/api/v1/attendance/:id`     | Delete a session                              | Its staff, admin      |
| GET    | `/api/v1/courses/:id/grades` | Grade sheet (student: my grade if published)  | Its staff and students |
| PUT    | `/api/v1/courses/:id/grades/:studentId` | Save marks (instructor: coursework only) | Its staff, admin |
| PUT    | `/api/v1/courses/:id/publish` | Show / hide grades to students               | Its doctor, admin     |
| GET    | `/api/v1/grades/me`          | My transcript and GPA                         | Student               |
| GET    | `/api/v1/students/:id/transcript` | A student's transcript and GPA           | Admin, instructor, doctor |

## Who does what

| | Admin | Doctor | Instructor (TA) | Student |
|---|:---:|:---:|:---:|:---:|
| Add / edit subjects and credit hours | yes | | | |
| Create doctor and instructor accounts, give them subjects | yes | | | |
| Approve new student accounts | yes | | | |
| Choose the subjects each student takes | yes | yes | yes | |
| Upload lectures (instructor uploads show as **Section**) | yes | own subjects | own subjects | |
| Post announcements (with voice typing) | yes | own subjects | own subjects | |
| Give assignments and mark handed-in work | yes | own subjects | own subjects | |
| Take attendance | yes | own subjects | own subjects | |
| Enter coursework marks | yes | own subjects | own subjects | |
| Enter midterm and final marks, publish grades | yes | own subjects | | |
| Download lectures, read announcements | | | | own subjects |
| Hand in assignments, see marks and feedback | | | | own subjects |
| See own attendance, grades, transcript and GPA | | | | yes |

**Grades** (in `config/grading.js`): coursework 20 + midterm 20 + final 60 = 100.
A 93+, A- 90, B+ 87, B 83, B- 80, C+ 77, C 73, C- 70, D+ 67, D 60, F below 60.
Students see a grade only after the doctor publishes it. The GPA is worked out by itself:
(grade points x credit hours) of every published subject / all those credit hours.
A failed subject shows on the Students page, so it can be given to the student again.

## Accounts and subjects

- The system is for **one faculty: Computer Science**. It has **4 years**, every year has
  **2 terms**, and every term has **6 subjects** (48 subjects, listed in `config/curriculum.js`).
  The admin can add, rename, move or delete subjects on the **Subjects** page.
- **Create account** always makes a **student** account with a year. It cannot sign in until
  the admin approves it. **Approving** adds the student to the **Students** page.
- On the **Students** page the admin, a doctor or an instructor presses **Subjects** to choose
  exactly which subjects a student takes, from **any year**. So a Year 3 student who failed a
  Year 2 subject can take it again, and a subject can be taken away. Subjects from an earlier
  year are shown as **carried over**.
- The **admin** creates the accounts of **doctors** and **instructors** on the **Users** page and
  chooses the subjects each one teaches. They work only in those subjects.
- A student sees only the subjects chosen for them. Inside each subject there are five tabs:
  Lectures, Announcements, Assignments, Attendance and Grades.
- Only the admin can delete students (their sign-in account is deleted too).

## Voice typing (speech to text)

On a subject page, **Speak** turns the doctor's voice into the announcement text, in
English or Arabic. It uses the free Web Speech API built into the browser (no server, no key).
It works in Chrome, Edge and Safari (not Firefox), on `https://` or `localhost`, after
the user allows the microphone.

## What happens when you click "Add student"

1. `dashboard.js` checks the form, then calls `api('/students', 'POST', student)`.
2. `api.js` sends an HTTP POST request with the student as JSON and the login token.
3. `server.js` receives it. `express.json()` reads the JSON into `req.body`.
4. `middleware/auth.js` checks the token. No token means status 401.
5. `routes/students.js` calls `Student.create(...)`.
6. Mongoose checks the rules in `models/Student.js` and saves to MongoDB.
7. The server answers with status 201 and the new student as JSON.
8. `dashboard.js` loads the list again and shows the "Student added" message.

---

## What happens when a doctor uploads a lecture

1. The doctor opens a subject, clicks **Upload a lecture**, chooses a PDF and clicks the button.
2. `course.js` checks the form, puts the title and the file in a `FormData`, and calls
   `apiUpload('/courses/<id>/lectures', formData)`.
3. `middleware/auth.js` checks the token. `loadCourse('manage')` checks that this subject is
   one of the doctor's subjects (if not: 403).
4. `multer` (`config/files.js`) reads the file. A wrong type or more than 20 MB gives 400.
5. `routes/courses.js` checks the title with the `Lecture` schema, saves the file in GridFS,
   then saves the lecture. The answer is 201.
6. `course.js` closes the box and loads the list again. A student of this subject now sees it
   in the **Lectures** tab and can download it.

---

## Security

| Risk                          | What the project does                                                        |
| ----------------------------- | ---------------------------------------------------------------------------- |
| Stolen passwords              | Passwords are hashed with bcrypt, never saved as plain text                  |
| Using the API without login   | Every `/api/v1/students` route needs a valid token (`requireLogin`)             |
| A normal user deleting data   | The server checks the role (`requireAdmin`), not only the hidden button      |
| A user making themselves admin | Register always creates an unapproved `student`; role and approval are never read from the request |
| XSS (scripts inside a name)   | The page writes data with `textContent`, so HTML is shown as plain text      |
| NoSQL injection               | Login converts the input to text; Mongoose schemas check every field's type  |
| Bad data                      | Checked twice: in the browser and again by the Mongoose schema               |
| Secrets on GitHub             | `.env` is in `.gitignore`; the token secret is not written in the code       |
| Password guessing             | At most 10 wrong sign-in tries every 15 minutes per IP address (429 after)   |
| Too many requests (abuse)     | At most 1000 API requests every 15 minutes per IP address                    |
| Other websites calling our API | Strict CORS: only the sites in `CORS_ORIGINS` get permission                 |
| Injected scripts, clickjacking | helmet security headers: Content Security Policy, X-Frame-Options, nosniff, ... |
| Very large requests           | JSON bodies are limited to 1 MB, files to 20 MB                             |

Before putting the project online: set your own `JWT_SECRET`, `ADMIN_EMAIL` and
`ADMIN_PASSWORD`, and remove the demo account note from `public/index.html`.

---

## Git, GitHub and deployment

1. **Git and GitHub** - create an empty repository on GitHub, then in this folder
   run `git init`, `git add .`, `git commit -m "Student Management System"`,
   `git remote add origin <your repository address>` and `git push -u origin main`.
2. **Database** - create a free cluster on [MongoDB Atlas](https://www.mongodb.com/atlas)
   and copy its connection string.
3. **Hosting** - on [Render](https://render.com) create a new *Web Service* from the
   GitHub repository with build command `npm install` and start command `npm start`.
4. **Settings** - in Render add the environment variables `MONGO_URI`, `JWT_SECRET`,
   `ADMIN_EMAIL` and `ADMIN_PASSWORD`.
5. In Render set **Health Check Path** to `/api/health` and **Auto-Deploy** to *Off*.
6. In Render copy the **Deploy Hook** address. On GitHub add it as the secret
   `RENDER_DEPLOY_HOOK` (Settings -> Secrets and variables -> Actions).
7. Now every push to `main` runs the pipeline in `.github/workflows/ci.yml`: it starts the app
   with a test MongoDB, adds the demo data, runs the 53 tests, and only if they all pass it
   tells Render to deploy. Pull requests run the tests too.
8. Open the address Render gives you. The app is online.
