// routes/announcements.js - announcements from all my subjects
//
//   GET    /api/announcements      -> the newest announcements of every subject I can see
//   DELETE /api/announcements/:id  -> delete an announcement   (the subject's staff, admin)

const express = require('express');
const Announcement = require('../models/Announcement');
const Course = require('../models/Course');
const { requireLogin } = require('../middleware/auth');
const { visibleCoursesFilter, canManageCourse } = require('../middleware/courseAccess');

const router = express.Router();
router.use(requireLogin);

router.get('/', async (req, res) => {
  const courses = await Course.find(visibleCoursesFilter(req.user)).select('_id');
  const announcements = await Announcement.find({ course: { $in: courses.map((c) => c._id) } })
    .populate('author', 'name role')
    .populate('course', 'code name')
    .sort({ createdAt: -1 })
    .limit(30);
  res.json(announcements);
});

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
