/**
 * Middleware: Centralized Error Handler
 * Express recognizes error-handling middleware by accepting 4 arguments (err, req, res, next).
 * Prevents application crashes and sensitive stack trace leaks in production.
 *
 * Status Code Choice:
 * - 400 Bad Request: For malformed JSON syntax sent by client.
 * - 500 Internal Server Error: Catch-all for unhandled operational or code exceptions.
 */
function errorHandler(err, req, res, next) {
  // Handle JSON parsing syntax error from body-parser
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({
      success: false,
      message: 'Malformed JSON payload in request body.',
      error: {
        code: 'MALFORMED_JSON',
        details: err.message,
      },
    });
  }

  // Log full stack trace server-side for debugging
  console.error(`[Unhandled Error] ${req.method} ${req.originalUrl}:`, err);

  const statusCode = err.statusCode || err.status || 500;

  res.status(statusCode).json({
    success: false,
    message: err.message || 'An unexpected internal server error occurred.',
    error: {
      code: err.code || 'INTERNAL_SERVER_ERROR',
      ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
    },
  });
}

module.exports = errorHandler;
