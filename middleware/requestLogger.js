/**
 * Middleware: Request Logger
 * Logs details about every incoming HTTP request (Timestamp, Method, Path, Status, Processing time).
 * Uses high-resolution timer (process.hrtime or Date.now) to measure duration.
 */
function requestLogger(req, res, next) {
  const start = Date.now();
  const timestamp = new Date().toISOString();
  const clientIp = req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'unknown';

  // Hook into response finish event to capture final status code & duration
  res.on('finish', () => {
    const duration = Date.now() - start;
    const statusCode = res.statusCode;
    console.log(
      `[${timestamp}] ${req.method} ${req.originalUrl} | Status: ${statusCode} | ${duration}ms | IP: ${clientIp}`
    );
  });

  next();
}

module.exports = requestLogger;
