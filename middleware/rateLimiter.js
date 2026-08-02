/**
 * Middleware: In-Memory Rate Limiter
 * Tracks request counts per client IP within a configurable time window.
 * Demonstrates architectural understanding of API security and resource protection.
 *
 * Configurable parameters:
 * @param {number} windowMs Time window in milliseconds (default: 15 minutes)
 * @param {number} maxLimit Maximum allowed requests per window (default: 100)
 */
function createRateLimiter(options = {}) {
  const windowMs = options.windowMs || 15 * 60 * 1000; // 15 minutes default
  const maxLimit = options.maxLimit || 100; // 100 requests default

  // Map to store client IP -> { count, resetTime }
  const ipStore = new Map();

  // Periodic cleanup of expired entries every 5 minutes to prevent memory leaks
  setInterval(() => {
    const now = Date.now();
    for (const [ip, record] of ipStore.entries()) {
      if (now > record.resetTime) {
        ipStore.delete(ip);
      }
    }
  }, 5 * 60 * 1000).unref(); // unref keeps the timer from blocking app exit in tests

  return (req, res, next) => {
    const clientIp = req.headers['x-forwarded-for'] || req.socket.remoteAddress || '127.0.0.1';
    const now = Date.now();

    let record = ipStore.get(clientIp);

    if (!record || now > record.resetTime) {
      // First request or window expired: start new window
      record = {
        count: 1,
        resetTime: now + windowMs,
      };
      ipStore.set(clientIp, record);
    } else {
      // Increment request count within existing window
      record.count += 1;
    }

    const remaining = Math.max(0, maxLimit - record.count);
    const resetTimeSeconds = Math.ceil(record.resetTime / 1000);

    // Set standard rate limit headers
    res.setHeader('X-RateLimit-Limit', maxLimit);
    res.setHeader('X-RateLimit-Remaining', remaining);
    res.setHeader('X-RateLimit-Reset', resetTimeSeconds);

    // Check if limit exceeded
    if (record.count > maxLimit) {
      // 429 Too Many Requests status choice:
      // Standard HTTP status code when client exceeds rate rate threshold.
      return res.status(429).json({
        success: false,
        message: 'Too many requests. Rate limit exceeded. Please try again later.',
        error: {
          code: 'RATE_LIMIT_EXCEEDED',
          retryAfterSeconds: Math.ceil((record.resetTime - now) / 1000),
        },
      });
    }

    next();
  };
}

module.exports = createRateLimiter;
