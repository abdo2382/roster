// middleware/courseAccess.js - who may see or change a subject (Topic 8: Authorization)
//
//   admin               -> every subject
//   doctor / instructor -> only the subjects the admin gave them
//   student             -> read only: the subjects on their student record (they can be from
//                          an earlier year, for example a Year 2 subject they failed)

const Course = require('../models/Course');

// Can this user upload lectures and post announcements in this subject?
function canManageCourse(user, course) {
  if (user.role === 'admin') return true;
  if (user.role !== 'doctor' && user.role !== 'instructor') return false;
  return user.courses.includes(String(course._id));
}

// Can this user see the lectures and announcements of this subject?
function canViewCourse(user, course) {
  if (canManageCourse(user, course)) return true;
  return user.role === 'student' && user.enrolled.includes(String(course._id));
}

// The MongoDB filter for "the subjects this user can see"
function visibleCoursesFilter(user) {
  if (user.role === 'admin') return {};
  if (user.role === 'student') return { _id: { $in: user.enrolled } };
  return { _id: { $in: user.courses } };
}

// Route middleware: load the subject from :courseId and check the user may use it.
//   loadCourse('view')   -> students of the subject, its staff, the admin
//   loadCourse('manage') -> its staff and the admin
function loadCourse(access) {
  return async (req, res, next) => {
    const course = await Course.findById(req.params.courseId);
    if (!course) return res.status(404).json({ message: 'Subject not found' });

    const allowed = access === 'manage' ? canManageCourse(req.user, course) : canViewCourse(req.user, course);
    if (!allowed) {
      return res.status(403).json({ message: 'This subject is not one of your subjects' });
    }

    req.course = course;
    next();
  };
}

module.exports = { canManageCourse, canViewCourse, visibleCoursesFilter, loadCourse };
