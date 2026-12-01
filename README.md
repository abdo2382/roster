# Roster - Student Management System

A full-stack university web app. The admin creates the subjects of each faculty and the
accounts of doctors and instructors. Each doctor / instructor works in ONE faculty and
only in the subjects the admin gives them: they upload lecture content (files or links)
and post announcements, and can **speak** an announcement instead of typing it
(speech to text). Students choose their faculty and year when they sign up and see the
lectures and announcements of their subjects.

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
│   ├── index.html          sign in / create account page
│   ├── courses.html        subjects (admin: all + add/delete; staff: their subjects)
│   ├── course.html         one subject: lectures + announcements (+ voice typing)
│   ├── dashboard.html      students page (admin: all, staff: their faculty)
│   ├── users.html          admin page: approve students, add staff with faculty + subjects
│   ├── student.html        a student's subjects and latest announcements
│   ├── css/style.css       all the styling
│   └── js/
│       ├── api.js          fetch / upload / download helpers + login storage
│       ├── login.js        sign-in page logic
│       ├── courses.js      subjects page logic
│       ├── course.js       one subject page logic
│       ├── voice.js        speech to text (Web Speech API)
│       ├── users.js        admin users page logic
│       ├── student.js      student page logic
│       └── dashboard.js    students page logic
│
├── server.js               BACK-END starting point (Express)
├── routes/
│   ├── students.js         REST API for students (CRUD)
│   ├── courses.js          subjects + their lectures and announcements
│   ├── lectures.js         download / delete one lecture
│   ├── announcements.js    newest announcements, delete one
│   ├── users.js            admin API: approve, add staff, set faculty + subjects
│   └── auth.js             register + login + me
├── middleware/
│   ├── auth.js             checks the login token and the role
│   ├── courseAccess.js     who may see / change a subject
│   └── errorHandler.js     turns errors into JSON answers
├── models/
│   ├── Student.js          Mongoose schema for a student
│   ├── User.js             a user (role, faculty, year, subjects)
│   ├── Course.js           a subject (code, name, faculty, year)
│   ├── Lecture.js          lecture content (file in GridFS and/or a link)
│   └── Announcement.js     a message to a subject's students
├── config/
│   ├── db.js               connects to MongoDB
│   ├── departments.js      the list of faculties
│   └── files.js            file uploads (multer) saved in MongoDB (GridFS)
├── seed.js                 adds the admin and sample students the first time
└── .env.example            example settings
```

---

## Team split (5 members)

Each member owns some files and explains the course topics inside them.

### Member 1 - HTML and how the web works (Topics 1, 2)

Files: `public/index.html`, `public/dashboard.html`

What to explain:

- The browser (client) asks the server for a page with HTTP, and the server answers.
- Semantic tags: `<header>`, `<main>`, `<section>`, `<article>`, `<table>`, `<dialog>`.
- Forms: `<form>`, `<label for>`, `<input type="email">`, `<select>`.
- The table: `<thead>`, `<tbody>`, `<th scope="col">`.
- `<template>`: HTML that is not shown until JavaScript copies it.
- Accessibility: every input has a label, `aria-label`, `role="alert"`,
  `aria-hidden` on decoration, `lang="en"`.

### Member 2 - CSS and design (Topic 3)

File: `public/css/style.css`

What to explain:

- CSS variables in `:root` (colors and fonts in one place).
- The box model and `box-sizing: border-box`.
- Selectors: class, element, attribute (`[data-view='table']`), `:hover`, `::before`.
- **Flexbox**: top bar, toolbar, buttons, the student name + avatar.
- **CSS Grid**: the two columns of the sign-in page, the summary panel,
  the cards (`repeat(auto-fill, minmax(250px, 1fr))`).
- **Responsive design**: media queries at 900px and 720px. On a phone the table
  becomes cards.
- Small details: the swinging staff card (`@keyframes`), the barcode made with a
  gradient, `prefers-reduced-motion`.

### Member 3 - JavaScript in the browser (Topics 4, 5)

Files: `public/js/api.js`, `public/js/login.js`, `public/js/dashboard.js`

What to explain:

- Variables, arrays, objects, functions, `if`, `for ... of`, `filter`, `map`.
- DOM: `getElementById`, `textContent`, `classList`, cloning a `<template>`.
- Events: `click`, `input`, `submit`, and `event.preventDefault()`.
- Form validation: `checkForm()` and `checkStudent()`.
- AJAX: the `api()` function uses `fetch`, sends and reads **JSON**, and checks
  the HTTP status code.
- `localStorage` keeps the login token in the browser.

### Member 4 - Back-end with Node.js and Express (Topic 6)

Files: `server.js`, `routes/students.js`, `middleware/errorHandler.js`

What to explain:

- What Node.js and Express are, and `require` / `module.exports`.
- Middleware and why the order matters: `express.json()`, `express.static()`,
  the request logger, the error handler.
- Routing and the REST API (table below).
- HTTP status codes used: 200, 201, 400, 401, 403, 404, 409, 500.

### Member 5 - Database, security and deployment (Topics 7, 8, 9)

Files: `config/db.js`, `models/Student.js`, `models/User.js`, `routes/auth.js`,
`middleware/auth.js`, `seed.js`, `.env.example`, `.gitignore`

What to explain:

- MongoDB stores documents (like JSON). Mongoose adds a **schema** with rules.
- CRUD with Mongoose: `find`, `create`, `findByIdAndUpdate`, `findByIdAndDelete`.
- **Authentication**: passwords are hashed with bcrypt; after login the server
  gives a signed token (JWT) that the browser sends with every request.
- **Authorization**: `requireLogin` and `requireAdmin`. Only the admin can delete students and manage users.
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
| GET    | `/api/announcements`      | Newest announcements of all my subjects       | Signed in             |
| DELETE | `/api/announcements/:id`  | Delete an announcement                        | Its staff, admin      |

## Accounts and roles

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
  chooses the subjects each one teaches. They upload lectures (PDF, PowerPoint, Word, ZIP, MP4...
  up to 20 MB, or a link) and post announcements only in those subjects.
- A student sees only the subjects chosen for them: lectures to download and announcements.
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
