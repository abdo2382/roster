// config/grading.js - how marks become a letter grade and a GPA.
// Change the numbers here and the whole system follows.

// Every subject is out of 100: coursework (assignments, quizzes, sections) + midterm + final exam
const PARTS = { coursework: 20, midterm: 20, final: 60 };

// The 4.0 grade scale used by most universities. A total of "min" or more gets that letter.
const SCALE = [
  { letter: 'A', min: 93, points: 4.0 },
  { letter: 'A-', min: 90, points: 3.7 },
  { letter: 'B+', min: 87, points: 3.3 },
  { letter: 'B', min: 83, points: 3.0 },
  { letter: 'B-', min: 80, points: 2.7 },
  { letter: 'C+', min: 77, points: 2.3 },
  { letter: 'C', min: 73, points: 2.0 },
  { letter: 'C-', min: 70, points: 1.7 },
  { letter: 'D+', min: 67, points: 1.3 },
  { letter: 'D', min: 60, points: 1.0 },
  { letter: 'F', min: 0, points: 0 },
];

// Works out a student's result in one subject.
//   { coursework: 18, midterm: 15, final: 50 } -> { total: 83, letter: 'B', points: 3, passed: true, complete: true }
// "complete" means all three parts have a mark (only complete grades count in the GPA).
function summarize(grade) {
  const marks = [grade.coursework, grade.midterm, grade.final];
  const total = marks.reduce((sum, mark) => sum + (mark || 0), 0);
  const step = SCALE.find((row) => total >= row.min);
  return {
    total,
    letter: step.letter,
    points: step.points,
    passed: step.letter !== 'F',
    complete: marks.every((mark) => typeof mark === 'number'),
  };
}

module.exports = { PARTS, SCALE, summarize };
