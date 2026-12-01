// seed.js - fills an empty database with an admin account, sample students and the
// Computer Science subjects, so the project has something to show the first time it runs.
// It also updates a database made by an older version of the project (once).

const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const User = require('./models/User');
const Student = require('./models/Student');
const Course = require('./models/Course');
const Lecture = require('./models/Lecture');
const Announcement = require('./models/Announcement');
const CURRICULUM = require('./config/curriculum');
const DEPARTMENTS = require('./config/departments');

const FACULTY = DEPARTMENTS[0]; // Computer Science

const sampleStudents = [
  { name: 'Mariam Hassan', email: 'mariam.hassan@student.edu', level: 3, gpa: 3.82 },
  { name: 'Omar Khaled', email: 'omar.khaled@student.edu', level: 2, gpa: 3.1 },
  { name: 'Salma Ibrahim', email: 'salma.ibrahim@student.edu', level: 4, gpa: 3.95 },
  { name: 'Youssef Adel', email: 'youssef.adel@student.edu', level: 1, gpa: 2.74 },
  { name: 'Habiba Tarek', email: 'habiba.tarek@student.edu', level: 2, gpa: 3.4 },
  { name: 'Karim Samir', email: 'karim.samir@student.edu', level: 4, gpa: 2.25 },
  { name: 'Farida Mahmoud', email: 'farida.mahmoud@student.edu', level: 3, gpa: 3.67 },
  { name: 'Ziad Ashraf', email: 'ziad.ashraf@student.edu', level: 1, gpa: 1.9 },
  { name: 'Malak Sherif', email: 'malak.sherif@student.edu', level: 2, gpa: 3.55 },
  { name: 'Mostafa Gamal', email: 'mostafa.gamal@student.edu', level: 3, gpa: 2.98 },
  { name: 'Hana Walid', email: 'hana.walid@student.edu', level: 4, gpa: 3.21 },
  { name: 'Nour Mostafa', email: 'nour.mostafa@student.edu', level: 1, gpa: 3.73 },
];

// ---------- One-time update: one faculty (Computer Science) with 48 subjects ----------
// A small "migrations" collection remembers that this ran, so it never runs twice
// (and never brings back a subject the admin deleted on purpose).
async function moveToComputerScienceOnly() {
  const migrations = mongoose.connection.db.collection('migrations');
  if (await migrations.findOne({ _id: 'computer-science-only' })) return;

  // 1. Everyone belongs to Computer Science now (the admin has no faculty)
  await Student.updateMany({}, { department: FACULTY });
  await User.updateMany({ role: { $ne: 'admin' } }, { department: FACULTY });

  // 2. Subjects of other faculties: delete the empty ones, keep (and move) any that have content
  const otherSubjects = await Course.find({ department: { $ne: FACULTY } });
  for (const course of otherSubjects) {
    const hasContent =
      (await Lecture.exists({ course: course._id })) || (await Announcement.exists({ course: course._id }));
    if (hasContent) {
      course.department = FACULTY;
      await course.save({ validateBeforeSave: false });
    } else {
      await User.updateMany({ courses: course._id }, { $pull: { courses: course._id } });
      await course.deleteOne();
    }
  }

  // 3. Add the 48 Computer Science subjects (a subject with the same code is updated)
  for (const subject of CURRICULUM) {
    await Course.updateOne({ code: subject.code }, { $set: { ...subject, department: FACULTY } }, { upsert: true });
  }
  await Course.updateMany({ term: { $exists: false } }, { term: 1 });

  // 4. Every approved student account gets a record in the students list
  const studentAccounts = await User.find({ role: 'student', approved: true });
  for (const user of studentAccounts) await Student.addFromAccount(user);

  await migrations.insertOne({ _id: 'computer-science-only', ranAt: new Date() });
  console.log('Database updated: Computer Science only,', CURRICULUM.length, 'subjects');
}

async function seedIfEmpty() {
  // Accounts made by the old version of the project: keep them working
  await User.updateMany({ approved: { $exists: false } }, { approved: true });
  await User.updateMany({ role: 'staff' }, { role: 'instructor' });

  // Create the admin account if there are no users yet
  if ((await User.countDocuments()) === 0) {
    const email = process.env.ADMIN_EMAIL || 'admin@roster.edu';
    const password = process.env.ADMIN_PASSWORD || 'admin123';

    await User.create({
      name: 'Roster Admin',
      email,
      password: await bcrypt.hash(password, 10),
      role: 'admin',
      approved: true,
    });
    console.log('Admin account created:', email);
  }

  const noStudentsYet = (await Student.countDocuments()) === 0;
  if (noStudentsYet) {
    await Student.insertMany(sampleStudents);
    console.log('Sample students added:', sampleStudents.length);
  }

  await moveToComputerScienceOnly();

  // New sample students take the first-term subjects of their year
  if (noStudentsYet) {
    for (const student of await Student.find()) {
      const subjects = await Course.find({ level: student.level, term: 1 }).select('_id');
      student.courses = subjects.map((subject) => subject._id);
      await student.save();
    }
  }
}

module.exports = seedIfEmpty;
