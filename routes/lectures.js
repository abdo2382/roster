// routes/lectures.js - one lecture
//
//   GET    /api/v1/lectures/:id/file  -> download the lecture file   (anyone who can see the subject)
//   DELETE /api/v1/lectures/:id       -> delete the lecture          (the subject's staff, admin)

const express = require('express');
const Lecture = require('../models/Lecture');
const Course = require('../models/Course');
const { requireLogin } = require('../middleware/auth');
const { canViewCourse, canManageCourse } = require('../middleware/courseAccess');
const { sendFile, deleteFile } = require('../config/files');

const router = express.Router();
router.use(requireLogin);

// Finds the lecture and its subject, or answers 404
async function findLecture(req, res) {
  const lecture = await Lecture.findById(req.params.id);
  const course = lecture && (await Course.findById(lecture.course));
  if (!lecture || !course) {
    res.status(404).json({ message: 'Lecture not found' });
    return {};
  }
  return { lecture, course };
}

router.get('/:id/file', async (req, res) => {
  const { lecture, course } = await findLecture(req, res);
  if (!lecture) return;
  if (!canViewCourse(req.user, course)) {
    return res.status(403).json({ message: 'This subject is not one of your subjects' });
  }
  if (!lecture.fileId) return res.status(404).json({ message: 'This lecture has no file' });
  sendFile(res, lecture);
});

router.delete('/:id', async (req, res) => {
  const { lecture, course } = await findLecture(req, res);
  if (!lecture) return;
  if (!canManageCourse(req.user, course)) {
    return res.status(403).json({ message: 'This subject is not one of your subjects' });
  }
  await deleteFile(lecture.fileId);
  await lecture.deleteOne();
  res.json({ message: 'Lecture deleted' });
});

module.exports = router;
