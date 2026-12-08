/**
 * Global error handler returning structured JSON without stack traces.
 * Maps Mongoose ValidationError, CastError, and duplicate key (11000) errors.
 */
function errorHandler(err, req, res, _next) {
  if (err.name === 'ValidationError') {
    const errors = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({
      success: false,
      message: errors.join('; '),
      errors,
    });
  }

  if (err.code === 11000) {
    const duplicateField = err.keyValue
      ? Object.keys(err.keyValue).join(', ')
      : 'field';
    return res.status(409).json({
      success: false,
      message: `Duplicate value for ${duplicateField}. Record already exists.`,
    });
  }

  if (err.name === 'CastError') {
    return res.status(400).json({
      success: false,
      message: `Invalid value for ${err.path || 'identifier'}.`,
    });
  }

  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({
      success: false,
      message: 'Malformed JSON in request body.',
    });
  }

  const statusCode = err.statusCode || 500;
  return res.status(statusCode).json({
    success: false,
    message: statusCode === 500 ? 'Internal server error' : err.message,
  });
}

module.exports = errorHandler;
