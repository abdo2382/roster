# Roster - University System (Faculty of Computer Science)

A full-stack university system for the Faculty of Computer Science, built like the
systems universities use around the world (Canvas, Moodle, Blackboard for teaching, and a
student-records system for grades). Four roles work together:

- **Admin** (student affairs): subjects and credit hours, accounts, choosing each student's subjects.
- **Doctor**: lectures, announcements, assignments, attendance, exam marks, publishing grades.
- **Instructor** (teaching assistant): section material, assignments, attendance, coursework marks.
- **Student**: downloads lectures, hands in assignments, sees attendance, grades, transcript and GPA.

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
│   └── errorHandler.js     turns errors into JSON answers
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
├── seed.js                 first-run data + one-time database update
└── .env.example            example settings
```

---

## Team split (5 members)

Each member owns some files and explains the course topics inside them.

### Member 1 - HTML and how the web works (Topics 1, 2)

Files: `public/index.html`, `public/course.html`, `public/dashboard.html`, `public/transcript.html`

What to explain:

- The browser (client) asks the server for a page with HTTP, and the server answers.
- Semantic tags: `<header>`, `<nav>`, `<main>`, `<section>`, `<article>`, `<table>`, `<dialog>`.
- Forms: `<form>`, `<label for>`, `<input type="email">`, `<input type="file">`, `<select>`, `<textarea>`.
- `<details>` and `<summary>`: the "Upload a lecture" box opens and closes with no JavaScript.
- Tabs with ARIA: `role="tablist"`, `role="tab"`, `aria-selected`, `role="tabpanel"`.
- `<template>`: HTML that is not shown until JavaScript copies it (students table).
- Accessibility: every input has a label, `aria-label`, `role="alert"`, `dir="auto"` for Arabic.

### Member 2 - CSS and design (Topic 3)

File: `public/css/style.css`

What to explain:

- CSS variables in `:root`, and one variable per year: `.year-1 { --year: #3d5bd9; }`.
  The cards and the subject cover read `var(--year)`, so the color shows the year.
- The notebook cover: `repeating-linear-gradient` draws the lines,
  `box-shadow: inset` draws the spine. No images.
- **Flexbox**: top bar, tabs, buttons, announcement header.
- **CSS Grid**: subject cards (`repeat(auto-fill, minmax(250px, 1fr))`), the lecture row
  (file type, text, delete), the sign-in page.
- **Responsive design**: media queries at 900px and 720px.
- `unicode-bidi: plaintext`: each line of an announcement gets its own direction
  (Arabic right-to-left, English left-to-right).

### Member 3 - JavaScript in the browser (Topics 4, 5)

Files: `public/js/api.js`, `public/js/subjects.js`, `public/js/course.js`, `public/js/voice.js`,
`public/js/assignments.js`, `public/js/attendance.js`, `public/js/grades.js`

What to explain:

- DOM: `make()` creates elements, `textContent` (safe against HTML), `classList`, `hidden`.
- Reusing code: `drawSubjectGroups()` draws the cards on 3 pages, `drawSubjectChecklist()`
  draws the check boxes on 2 pages.
- Events: `click`, `submit`, `event.preventDefault()`. Tabs: `showTab()` hides one panel.
- AJAX: `api()` sends and reads **JSON** with `fetch`. `apiUpload()` sends a file with
  `FormData`. `downloadFile()` downloads a protected file with the token.
- Speech to text: `voice.js` uses the browser's `SpeechRecognition`.
- One file per tab: each tab file has a `load...()` function, and `course.js` calls them all.
- `localStorage` keeps the login token in the browser.

### Member 4 - Back-end with Node.js and Express (Topic 6)

Files: `server.js`, `routes/courses.js`, `routes/assignments.js`, `routes/attendance.js`,
`routes/students.js`, `config/files.js`, `middleware/errorHandler.js`

What to explain:

- What Node.js and Express are, and `require` / `module.exports`.
- Middleware and why the order matters: `express.json()`, `express.static()`,
  the request logger, `loadCourse()`, the error handler.
- Routing and the REST API (table below), route parameters like `/:courseId`.
- File upload: `multer` reads the form, GridFS saves the file inside MongoDB.
- HTTP status codes used: 200, 201, 400, 401, 403, 404, 409, 500.

### Member 5 - Database, security and deployment (Topics 7, 8, 9)

Files: `config/db.js`, `models/*.js`, `routes/auth.js`, `routes/users.js`,
`middleware/auth.js`, `middleware/courseAccess.js`, `seed.js`, `.env.example`, `.gitignore`

What to explain:

- MongoDB stores documents (like JSON). Mongoose adds a **schema** with rules.
- `routes/grades.js` + `models/Grade.js` + `config/grading.js`: marks become a letter,
  and the GPA is (points x credit hours) / credit hours, only from **published** grades.
- Relations with `ObjectId` + `ref`: a lecture belongs to a subject, a student record
  has a list of subjects, a student record points to its account.
- **Authentication**: passwords are hashed with bcrypt; after login the server
  gives a signed token (JWT) that the browser sends with every request.
- **Authorization**: `requireLogin`, `requireAdmin`, `requireStaff`, and
  `canManageCourse()` / `canViewCourse()`: a doctor manages only their subjects,
  a student sees only the subjects chosen for them.
- Security risks and how the project handles them (section below).
- Git, GitHub and deployment (section below).

---

## The REST API

| Method | Address              | What it does      | Who can use it |
| ------ | -------------------- | ----------------- | -------------- |
| POST   | `/api/auth/register`      | Create a student account (waits for approval) | Everyone              |
| POST   | `/api/auth/login`         | Sign in (approved accounts only)              | Everyone              |
| GET    | `/api/auth/me`            | My fresh name, role, faculty and year         | Signed in             |
| GET    | `/api/students`           | Read all students                             | Admin, instructor, doctor |
| POST   | `/api/students`           | Create a student                              | Admin, instructor, doctor |
| PUT    | `/api/students/:id`       | Update a student                              | Admin, instructor, doctor |
| PUT    | `/api/students/:id/courses` | Choose the subjects a student takes (any year) | Admin, instructor, doctor |
| DELETE | `/api/students/:id`       | Delete a student                              | Admin only            |
| GET    | `/api/users`              | List all accounts                             | Admin only            |
| POST   | `/api/users`              | Add an instructor or a doctor (faculty + subjects) | Admin only       |
| PUT    | `/api/users/:id`          | Change faculty + subjects (staff) or faculty + year (student) | Admin only |
| PUT    | `/api/users/:id/approve`  | Approve a student account                     | Admin only            |
| DELETE | `/api/users/:id`          | Reject / delete an account                    | Admin only            |
| GET    | `/api/courses`            | My subjects (admin: all)                      | Signed in             |
| POST   | `/api/courses`            | Create a subject                              | Admin only            |
| PUT    | `/api/courses/:id`        | Rename a subject or move it to another year / term | Admin only       |
| DELETE | `/api/courses/:id`        | Delete a subject with its content             | Admin only            |
| GET    | `/api/courses/:id`        | One subject and its staff                     | Its staff and students |
| GET    | `/api/courses/:id/lectures` | Lectures of a subject                       | Its staff and students |
| POST   | `/api/courses/:id/lectures` | Upload a lecture (file and/or link)         | Its staff, admin      |
| GET    | `/api/lectures/:id/file`  | Download a lecture file                       | Its staff and students |
| DELETE | `/api/lectures/:id`       | Delete a lecture                              | Its staff, admin      |
| GET    | `/api/courses/:id/announcements` | Announcements of a subject             | Its staff and students |
| POST   | `/api/courses/:id/announcements` | Post an announcement                   | Its staff, admin      |
| DELETE | `/api/announcements/:id`  | Delete an announcement                        | Its staff, admin      |
| GET    | `/api/courses/:id/assignments` | Assignments (+ my submission / counts)   | Its staff and students |
| POST   | `/api/courses/:id/assignments` | Give an assignment (optional sheet)      | Its staff, admin      |
| DELETE | `/api/assignments/:id`    | Delete an assignment and its handed-in work   | Its staff, admin      |
| POST   | `/api/assignments/:id/submit` | Hand in a file (late if after the deadline) | Its students        |
| GET    | `/api/assignments/:id/submissions` | Who handed in, with their files      | Its staff, admin      |
| PUT    | `/api/submissions/:id`    | Give a mark and feedback                      | Its staff, admin      |
| GET    | `/api/courses/:id/attendance` | Sessions + totals (student: my own)       | Its staff and students |
| POST   | `/api/courses/:id/attendance` | Record who came to a lecture / section    | Its staff, admin      |
| DELETE | `/api/attendance/:id`     | Delete a session                              | Its staff, admin      |
| GET    | `/api/courses/:id/grades` | Grade sheet (student: my grade if published)  | Its staff and students |
| PUT    | `/api/courses/:id/grades/:studentId` | Save marks (instructor: coursework only) | Its staff, admin |
| PUT    | `/api/courses/:id/publish` | Show / hide grades to students               | Its doctor, admin     |
| GET    | `/api/grades/me`          | My transcript and GPA                         | Student               |
| GET    | `/api/students/:id/transcript` | A student's transcript and GPA           | Admin, instructor, doctor |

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
| Using the API without login   | Every `/api/students` route needs a valid token (`requireLogin`)             |
| A normal user deleting data   | The server checks the role (`requireAdmin`), not only the hidden button      |
| A user making themselves admin | Register always creates an unapproved `student`; role and approval are never read from the request |
| XSS (scripts inside a name)   | The page writes data with `textContent`, so HTML is shown as plain text      |
| NoSQL injection               | Login converts the input to text; Mongoose schemas check every field's type  |
| Bad data                      | Checked twice: in the browser and again by the Mongoose schema               |
| Secrets on GitHub             | `.env` is in `.gitignore`; the token secret is not written in the code       |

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
5. Open the address Render gives you. The app is online.
