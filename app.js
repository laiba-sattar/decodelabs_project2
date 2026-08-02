const express = require('express');
const path = require('path');
const requestLogger = require('./middleware/requestLogger');
const createRateLimiter = require('./middleware/rateLimiter');
const notFoundHandler = require('./middleware/notFoundHandler');
const errorHandler = require('./middleware/errorHandler');
const bookRoutes = require('./routes/bookRoutes');

const app = express();

// 1. Parse incoming JSON payloads
app.use(express.json());

// 2. HTTP Request Logger Middleware
app.use(requestLogger);

// 3. In-memory Rate Limiter Middleware (e.g., max 100 requests per 15 minutes)
const rateLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  maxLimit: 100,
});
app.use(rateLimiter);

// 4. Serve Static Visual Frontend Dashboard
app.use(express.static(path.join(__dirname, 'public')));

// 5. API Metadata & Health Check Info Route
app.get('/api-info', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Welcome to the Library Management System API',
    version: '1.0.0',
    endpoints: {
      listBooks: 'GET /books',
      getBookById: 'GET /books/:id',
      createBook: 'POST /books',
      updateBook: 'PUT /books/:id',
      deleteBook: 'DELETE /books/:id',
      checkAvailability: 'GET /books/:id/availability',
    },
  });
});

// 6. Mount /books Domain Router
app.use('/books', bookRoutes);

// 7. Catch-all Handler for Invalid / 404 Routes
app.use(notFoundHandler);

// 8. Centralized Error Handling Middleware
app.use(errorHandler);

module.exports = app;
