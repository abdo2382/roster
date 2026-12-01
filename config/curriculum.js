// config/curriculum.js - the subjects of the Computer Science faculty.
// 4 years, 2 terms in every year, 6 subjects in every term = 48 subjects.
// seed.js adds them to the database once. After that the admin can add, rename or delete
// subjects on the Subjects page.

const CURRICULUM = [
  // ----- Year 1 -----
  { code: 'CS101', name: 'Introduction to Computer Science', level: 1, term: 1 },
  { code: 'CS102', name: 'Programming 1', level: 1, term: 1 },
  { code: 'MA101', name: 'Calculus 1', level: 1, term: 1 },
  { code: 'MA102', name: 'Discrete Mathematics', level: 1, term: 1 },
  { code: 'PH101', name: 'Physics', level: 1, term: 1 },
  { code: 'HU101', name: 'English Language', level: 1, term: 1 },

  { code: 'CS111', name: 'Programming 2', level: 1, term: 2 },
  { code: 'CS112', name: 'Logic Design', level: 1, term: 2 },
  { code: 'MA111', name: 'Calculus 2', level: 1, term: 2 },
  { code: 'MA112', name: 'Linear Algebra', level: 1, term: 2 },
  { code: 'ST111', name: 'Probability and Statistics 1', level: 1, term: 2 },
  { code: 'HU111', name: 'Technical Writing', level: 1, term: 2 },

  // ----- Year 2 -----
  { code: 'CS201', name: 'Data Structures', level: 2, term: 1 },
  { code: 'CS202', name: 'Object-Oriented Programming', level: 2, term: 1 },
  { code: 'CS203', name: 'Computer Organization', level: 2, term: 1 },
  { code: 'CS204', name: 'Database Systems 1', level: 2, term: 1 },
  { code: 'MA201', name: 'Numerical Analysis', level: 2, term: 1 },
  { code: 'HU201', name: 'Communication Skills', level: 2, term: 1 },

  { code: 'CS211', name: 'Algorithms Analysis and Design', level: 2, term: 2 },
  { code: 'CS212', name: 'Operating Systems 1', level: 2, term: 2 },
  { code: 'CS213', name: 'Web Programming', level: 2, term: 2 },
  { code: 'CS214', name: 'Database Systems 2', level: 2, term: 2 },
  { code: 'CS215', name: 'Systems Analysis and Design', level: 2, term: 2 },
  { code: 'ST211', name: 'Probability and Statistics 2', level: 2, term: 2 },

  // ----- Year 3 -----
  { code: 'CS301', name: 'Computer Networks', level: 3, term: 1 },
  { code: 'CS302', name: 'Software Engineering 1', level: 3, term: 1 },
  { code: 'CS303', name: 'Theory of Computation', level: 3, term: 1 },
  { code: 'CS304', name: 'Artificial Intelligence', level: 3, term: 1 },
  { code: 'CS305', name: 'Computer Graphics', level: 3, term: 1 },
  { code: 'CS306', name: 'Operating Systems 2', level: 3, term: 1 },

  { code: 'CS311', name: 'Compilers', level: 3, term: 2 },
  { code: 'CS312', name: 'Software Engineering 2', level: 3, term: 2 },
  { code: 'CS313', name: 'Machine Learning', level: 3, term: 2 },
  { code: 'CS314', name: 'Information Security', level: 3, term: 2 },
  { code: 'CS315', name: 'Mobile Application Development', level: 3, term: 2 },
  { code: 'CS316', name: 'Human-Computer Interaction', level: 3, term: 2 },

  // ----- Year 4 -----
  { code: 'CS401', name: 'Distributed Systems', level: 4, term: 1 },
  { code: 'CS402', name: 'Cloud Computing', level: 4, term: 1 },
  { code: 'CS403', name: 'Deep Learning', level: 4, term: 1 },
  { code: 'CS404', name: 'Image Processing', level: 4, term: 1 },
  { code: 'CS405', name: 'Network Security', level: 4, term: 1 },
  { code: 'CS406', name: 'Graduation Project 1', level: 4, term: 1 },

  { code: 'CS411', name: 'Data Mining', level: 4, term: 2 },
  { code: 'CS412', name: 'Natural Language Processing', level: 4, term: 2 },
  { code: 'CS413', name: 'Parallel Computing', level: 4, term: 2 },
  { code: 'CS414', name: 'Software Project Management', level: 4, term: 2 },
  { code: 'CS415', name: 'Selected Topics in Computer Science', level: 4, term: 2 },
  { code: 'CS416', name: 'Graduation Project 2', level: 4, term: 2 },
];

module.exports = CURRICULUM;
