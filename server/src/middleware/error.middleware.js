import ApiError from '../utils/ApiError.js';
import env from '../config/env.js';

export function notFoundHandler(req, _res, next) {
  next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`));
}

export function errorHandler(err, _req, res, _next) {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal Server Error';
  let errors = err.errors || [];

  // Mongoose invalid ObjectId
  if (err.name === 'CastError') {
    statusCode = 400;
    message = `Invalid ${err.path}: ${err.value}`;
  }

  // Mongoose duplicate key error
  if (err.code === 11000) {
    statusCode = 409;
    const fields = Object.keys(err.keyPattern || {});
    if (fields.includes('email')) {
      message = 'An account with this email already exists.';
    } else if (fields.includes('appointmentDate') || fields.includes('timeSlot')) {
      message = 'This service time slot is already booked.';
    } else {
      message = `Duplicate value for ${fields.join(', ') || 'field'}.`;
    }
  }

  // Mongoose validation error
  if (err.name === 'ValidationError') {
    statusCode = 400;
    message = 'Validation failed';
    errors = Object.values(err.errors).map((e) => ({
      field: e.path,
      message: e.message,
    }));
  }

  // JWT errors
  if (err.name === 'JsonWebTokenError') {
    statusCode = 401;
    message = 'Invalid authentication token.';
  }
  if (err.name === 'TokenExpiredError') {
    statusCode = 401;
    message = 'Authentication token has expired.';
  }

  const payload = {
    success: false,
    statusCode,
    message,
    ...(errors.length > 0 && { errors }),
    ...(env.nodeEnv === 'development' && statusCode === 500 && { stack: err.stack }),
  };

  if (statusCode === 500 && env.nodeEnv !== 'test') {
    console.error('Unhandled error:', err);
  }

  res.status(statusCode).json(payload);
}
