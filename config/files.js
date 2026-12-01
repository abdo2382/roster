// config/files.js - saving files (lectures, assignment sheets, student submissions) inside MongoDB with GridFS.
// GridFS cuts a big file into small pieces (chunks) and stores them as documents,
// so the files stay safe when the server restarts (Render deletes local files on every deploy).

const mongoose = require('mongoose');
const multer = require('multer');

const MAX_FILE_MB = 20;

// The file types that can be uploaded
const ALLOWED_TYPES = [
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-powerpoint',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/zip',
  'application/x-zip-compressed',
  'text/plain',
  'image/png',
  'image/jpeg',
  'video/mp4',
  'audio/mpeg',
];

// multer reads "multipart/form-data" (a form with a file) and keeps the file in memory
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_FILE_MB * 1024 * 1024, files: 1 },
  defParamCharset: 'utf8', // keep Arabic file names readable
  fileFilter(req, file, callback) {
    if (ALLOWED_TYPES.includes(file.mimetype)) return callback(null, true);
    const error = new Error('This file type is not allowed. Use PDF, Word, PowerPoint, Excel, ZIP, image, MP4 or MP3.');
    error.status = 400;
    callback(error);
  },
});

function bucket() {
  return new mongoose.mongo.GridFSBucket(mongoose.connection.db, { bucketName: 'lectureFiles' });
}

// Save a file from multer into GridFS and return its id
function saveFile(file) {
  return new Promise((resolve, reject) => {
    const stream = bucket().openUploadStream(file.originalname, {
      metadata: { contentType: file.mimetype },
    });
    stream.on('error', reject);
    stream.on('finish', () => resolve(stream.id));
    stream.end(file.buffer);
  });
}

// Send a saved file to the browser as a download.
// "item" is a lecture, an assignment or a submission: they all have fileId, fileName, fileType, fileSize.
function sendFile(res, item) {
  res.setHeader('Content-Type', item.fileType || 'application/octet-stream');
  res.setHeader('Content-Length', item.fileSize);
  // filename* lets the browser show non-English (for example Arabic) names correctly
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="download"; filename*=UTF-8''${encodeURIComponent(item.fileName)}`
  );

  const stream = bucket().openDownloadStream(item.fileId);
  stream.on('error', () => {
    if (!res.headersSent) {
      res.removeHeader('Content-Disposition');
      res.removeHeader('Content-Length');
      res.status(404).json({ message: 'The file was not found' });
    }
    else res.end();
  });
  stream.pipe(res);
}

async function deleteFile(fileId) {
  if (!fileId) return;
  try {
    await bucket().delete(fileId);
  } catch (error) {
    // The file is already gone: nothing to do
  }
}

module.exports = { upload, saveFile, sendFile, deleteFile, MAX_FILE_MB };
