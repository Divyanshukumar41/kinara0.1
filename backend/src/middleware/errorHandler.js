const multer = require('multer');
const AppError = require('../utils/AppError');

function notFound(req, _res, next) {
  next(new AppError(`Route not found: ${req.method} ${req.path}`, 404, 'ROUTE_NOT_FOUND'));
}
function errorHandler(err, req, res, _next) {
  let error = err;
  if (error instanceof multer.MulterError) error = new AppError(error.code === 'LIMIT_FILE_SIZE' ? 'File is too large.' : 'File upload failed.', 400, 'UPLOAD_ERROR');
  if (error.name === 'ValidationError') error = new AppError('The submitted data is invalid.', 400, 'MODEL_VALIDATION_ERROR');
  if (error.name === 'CastError') error = new AppError('The requested resource was not found.', 404, 'NOT_FOUND');
  if (error.code === 11000) error = new AppError('An account with this information already exists.', 409, 'DUPLICATE_VALUE');
  if (error.message === 'Origin is not allowed by CORS.') error = new AppError('This origin is not allowed.', 403, 'CORS_ORIGIN_DENIED');
  const status = error.statusCode || 500;
  if (status >= 500) console.error({ message: error.message, method: req.method, path: req.path, requestId: req.id });
  const body = { success: false, message: status >= 500 && process.env.NODE_ENV === 'production' ? 'Something went wrong. Please try again.' : error.message, code: error.code || 'SERVER_ERROR' };
  if (error.details) body.details = error.details;
  if (process.env.NODE_ENV !== 'production' && status >= 500) body.stack = error.stack;
  res.status(status).json(body);
}
module.exports = { notFound, errorHandler };
