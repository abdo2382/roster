// models/Student.js - the shape of one student in the database (Topic 7: Mongoose)
// A schema says which fields a student has and which values are allowed.

const mongoose = require('mongoose');

const DEPARTMENTS = require('../config/departments');

const studentSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      minlength: [3, 'Name must be at least 3 letters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true, // two students cannot share one email
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Enter a valid email address'],
    },
    department: {
      type: String,
      default: DEPARTMENTS[0], // Computer Science
      enum: { values: DEPARTMENTS, message: 'Choose a department from the list' },
    },
    level: {
      type: Number,
      required: [true, 'Year is required'],
      min: [1, 'Year must be between 1 and 4'],
      max: [4, 'Year must be between 1 and 4'],
    },
    // Optional: a new student who signed up has no GPA yet
    gpa: {
      type: Number,
      default: null,
      min: [0, 'GPA must be between 0 and 4'],
      max: [4, 'GPA must be between 0 and 4'],
    },

    // The sign-in account of this student (set when the admin approves the account)
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },

    // The subjects this student is taking now. The admin, a doctor or an instructor
    // chooses them, so a student in Year 3 can also take a Year 2 subject they failed.
    courses: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Course' }],
  },
  { timestamps: true } // adds createdAt and updatedAt automatically
);

// Make sure an approved student account has a record in the students list.
// If a record with the same email already exists, we link it instead of making a second one.
//   await Student.addFromAccount(user)
studentSchema.statics.addFromAccount = async function (user) {
  let student = await this.findOne({ $or: [{ user: user._id }, { email: user.email }] });
  if (!student) {
    student = await this.create({ name: user.name, email: user.email, level: user.level || 1, user: user._id });
  } else if (!student.user) {
    student.user = user._id;
    await student.save();
  }
  return student;
};

// Deletes a student record together with their grades, handed-in work (and files)
// and their place in attendance lists.
//   await Student.deleteWithRecords(student)
studentSchema.statics.deleteWithRecords = async function (student) {
  const { deleteFile } = require('../config/files');
  const Submission = mongoose.model('Submission');

  for (const submission of await Submission.find({ student: student._id })) await deleteFile(submission.fileId);
  await Submission.deleteMany({ student: student._id });
  await mongoose.model('Grade').deleteMany({ student: student._id });
  await mongoose.model('Attendance').updateMany({}, { $pull: { present: student._id } });
  await student.deleteOne();
};

// A model gives us the database commands: Student.find(), Student.create(), ...
// Indexes make the most common searches fast (like the index at the back of a book)
studentSchema.index({ user: 1 });    // find the record of a signed-in student
studentSchema.index({ courses: 1 }); // the students of one subject
studentSchema.index({ name: 1 });    // the list is sorted by name

module.exports = mongoose.model('Student', studentSchema);
