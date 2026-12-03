// models/Grade.js - the marks of one student in one subject (the grade sheet has one row per student)

const mongoose = require('mongoose');
const { PARTS, summarize } = require('../config/grading');

// A mark is empty (null) until the doctor / instructor enters it
function markField(max, name) {
  return {
    type: Number,
    default: null,
    min: [0, name + ' cannot be below 0'],
    max: [max, name + ' is out of ' + max],
  };
}

const gradeSchema = new mongoose.Schema(
  {
    course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true },
    student: { type: mongoose.Schema.Types.ObjectId, ref: 'Student', required: true },
    coursework: markField(PARTS.coursework, 'Coursework'),
    midterm: markField(PARTS.midterm, 'Midterm'),
    final: markField(PARTS.final, 'Final exam'),
  },
  { timestamps: true }
);

// One row per student per subject
gradeSchema.index({ course: 1, student: 1 }, { unique: true });

// The transcript of one student: every PUBLISHED and COMPLETE grade, plus the GPA.
// GPA = sum(points x credit hours) / sum(credit hours)
//   const { rows, gpa, creditsEarned } = await Grade.transcript(studentId)
gradeSchema.statics.transcript = async function (studentId) {
  const grades = await this.find({ student: studentId }).populate('course');

  const rows = [];
  let pointsTimesCredits = 0;
  let credits = 0;
  let creditsEarned = 0;

  for (const grade of grades) {
    const course = grade.course;
    if (!course || !course.gradesPublished) continue; // the doctor has not published yet
    const result = summarize(grade);
    if (!result.complete) continue;

    rows.push({
      course: { _id: course._id, code: course.code, name: course.name, level: course.level, term: course.term, credits: course.credits },
      coursework: grade.coursework,
      midterm: grade.midterm,
      final: grade.final,
      ...result,
    });
    pointsTimesCredits += result.points * course.credits;
    credits += course.credits;
    if (result.passed) creditsEarned += course.credits;
  }

  const gpa = credits > 0 ? Math.round((pointsTimesCredits / credits) * 100) / 100 : null;
  return { rows, gpa, creditsEarned, creditsAttempted: credits };
};

// Saves the new GPA on the student's record (called when grades are published or changed)
gradeSchema.statics.updateStudentGpa = async function (studentId) {
  const { gpa } = await this.transcript(studentId);
  if (gpa !== null) await mongoose.model('Student').updateOne({ _id: studentId }, { gpa });
};

// Index: one student's transcript
gradeSchema.index({ student: 1 });

module.exports = mongoose.model('Grade', gradeSchema);
