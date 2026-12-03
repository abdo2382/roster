// routes/announcements.js - one announcement
//
//   DELETE /api/v1/announcements/:id  -> delete an announcement   (the subject's staff, admin)
//
// Reading and posting announcements happens inside a subject (routes/courses.js),
// because students see announcements only on the page of each subject.

const express = require('express');
const Announcement = require('../models/Announcement');
const Course = require('../models/Course');
const { requireLogin } = require('../middleware/auth');
const { canManageCourse } = require('../middleware/courseAccess');

const router = express.Router();
router.use(requireLogin);

router.delete('/:id', async (req, res) => {
  const announcement = await Announcement.findById(req.params.id);
  const course = announcement && (await Course.findById(announcement.course));
  if (!announcement || !course) return res.status(404).json({ message: 'Announcement not found' });

  if (!canManageCourse(req.user, course)) {
    return res.status(403).json({ message: 'This subject is not one of your subjects' });
  }
  await announcement.deleteOne();
  res.json({ message: 'Announcement deleted' });
});

module.exports = router;
