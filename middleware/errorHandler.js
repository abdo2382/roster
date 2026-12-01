// middleware/errorHandler.js - one place that turns errors into clear JSON answers
// Express knows this is an error handler because it has 4 parameters.

function errorHandler(err, req, res, next) {
  // Mongoose validation failed (for example: GPA is 7) -> 400 Bad Request
  if (err.name === 'ValidationError') {
    const firstProblem = Object.values(err.errors)[0];
    return res.status(400).json({ message: firstProblem.message });
  }

  // MongoDB "duplicate key" -> the email is already in the database -> 409 Conflict
  // (or a subject code that another subject already has)
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue || {})[0];
    const message = field === 'code' ? 'This subject code is already used' : 'This email is already used';
    return res.status(409).json({ message });
  }

  // A value has the wrong type, or the JSON could not be read -> 400 Bad Request
  if (err.name === 'CastError' || err.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'The data sent is not valid' });
  }

  // A problem with an uploaded file (too big, wrong type, too many files) -> 400
  if (err.name === 'MulterError') {
    const message =
      err.code === 'LIMIT_FILE_SIZE' ? 'The file is too big (20 MB at most)' : 'The file could not be uploaded';
    return res.status(400).json({ message });
  }

  // Our own errors that already say which status to use (for example a wrong file type)
  if (err.status >= 400 && err.status < 500) {
    return res.status(err.status).json({ message: err.message });
  }

  // Anything else is our mistake -> 500 Internal Server Error
  console.error(err);
  res.status(500).json({ message: 'Something went wrong on the server' });
}

module.exports = errorHandler;
