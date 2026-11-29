// middleware/errorHandler.js - one place that turns errors into clear JSON answers
// Express knows this is an error handler because it has 4 parameters.

function errorHandler(err, req, res, next) {
  // Mongoose validation failed (for example: GPA is 7) -> 400 Bad Request
  if (err.name === 'ValidationError') {
    const firstProblem = Object.values(err.errors)[0];
    return res.status(400).json({ message: firstProblem.message });
  }

  // MongoDB "duplicate key" -> the email is already in the database -> 409 Conflict
  if (err.code === 11000) {
    return res.status(409).json({ message: 'This email is already used' });
  }

  // A value has the wrong type, or the JSON could not be read -> 400 Bad Request
  if (err.name === 'CastError' || err.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'The data sent is not valid' });
  }

  // Anything else is our mistake -> 500 Internal Server Error
  console.error(err);
  res.status(500).json({ message: 'Something went wrong on the server' });
}

module.exports = errorHandler;
