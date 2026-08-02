/**
 * Middleware: 404 Not Found Handler
 * Captures requests to non-existent endpoints or invalid HTTP methods.
 *
 * Status Code Choice:
 * - 404 Not Found: Standard HTTP status code for resources or routes that do not exist.
 */
function notFoundHandler(req, res, next) {
  res.status(404).json({
    success: false,
    message: `Cannot ${req.method} ${req.originalUrl}. Route not found.`,
    error: {
      code: 'ROUTE_NOT_FOUND',
      path: req.originalUrl,
      method: req.method,
    },
  });
}

module.exports = notFoundHandler;
