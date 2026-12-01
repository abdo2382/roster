// seed.js - fills an empty database with an admin account and sample students,
// so the project has something to show the first time it runs.

const bcrypt = require('bcryptjs');
const User = require('./models/User');
const Student = require('./models/Student');
const Course = require('./models/Course');

const sampleStudents = [
  { name: 'Mariam Hassan', email: 'mariam.hassan@student.edu', department: 'Computer Science', level: 3, gpa: 3.82 },
  { name: 'Omar Khaled', email: 'omar.khaled@student.edu', department: 'Software Engineering', level: 2, gpa: 3.1 },
  { name: 'Salma Ibrahim', email: 'salma.ibrahim@student.edu', department: 'Artificial Intelligence', level: 4, gpa: 3.95 },
  { name: 'Youssef Adel', email: 'youssef.adel@student.edu', department: 'Cybersecurity', level: 1, gpa: 2.74 },
  { name: 'Habiba Tarek', email: 'habiba.tarek@student.edu', department: 'Information Systems', level: 2, gpa: 3.4 },
  { name: 'Karim Samir', email: 'karim.samir@student.edu', department: 'Computer Science', level: 4, gpa: 2.25 },
  { name: 'Farida Mahmoud', email: 'farida.mahmoud@student.edu', department: 'Software Engineering', level: 3, gpa: 3.67 },
  { name: 'Ziad Ashraf', email: 'ziad.ashraf@student.edu', department: 'Artificial Intelligence', level: 1, gpa: 1.9 },
  { name: 'Malak Sherif', email: 'malak.sherif@student.edu', department: 'Computer Science', level: 2, gpa: 3.55 },
  { name: 'Mostafa Gamal', email: 'mostafa.gamal@student.edu', department: 'Cybersecurity', level: 3, gpa: 2.98 },
  { name: 'Hana Walid', email: 'hana.walid@student.edu', department: 'Information Systems', level: 4, gpa: 3.21 },
  { name: 'Nour Mostafa', email: 'nour.mostafa@student.edu', department: 'Computer Science', level: 1, gpa: 3.73 },
];

const sampleCourses = [
  { code: 'CS101', name: 'Introduction to Programming', department: 'Computer Science', level: 1 },
  { code: 'CS201', name: 'Data Structures', department: 'Computer Science', level: 2 },
  { code: 'CS301', name: 'Algorithms', department: 'Computer Science', level: 3 },
  { code: 'CS401', name: 'Compilers', department: 'Computer Science', level: 4 },
  { code: 'IS101', name: 'Information Systems Fundamentals', department: 'Information Systems', level: 1 },
  { code: 'IS202', name: 'Database Systems', department: 'Information Systems', level: 2 },
  { code: 'SE201', name: 'Software Requirements', department: 'Software Engineering', level: 2 },
  { code: 'SE301', name: 'Software Testing', department: 'Software Engineering', level: 3 },
  { code: 'AI201', name: 'Introduction to Artificial Intelligence', department: 'Artificial Intelligence', level: 2 },
  { code: 'AI302', name: 'Machine Learning', department: 'Artificial Intelligence', level: 3 },
  { code: 'CY101', name: 'Introduction to Cybersecurity', department: 'Cybersecurity', level: 1 },
  { code: 'CY301', name: 'Network Security', department: 'Cybersecurity', level: 3 },
];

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

  // Add the sample students if there are no students yet
  if ((await Student.countDocuments()) === 0) {
    await Student.insertMany(sampleStudents);
    console.log('Sample students added:', sampleStudents.length);
  }

  // Add the sample subjects if there are no subjects yet
  if ((await Course.countDocuments()) === 0) {
    await Course.insertMany(sampleCourses);
    console.log('Sample subjects added:', sampleCourses.length);
  }
}

module.exports = seedIfEmpty;
