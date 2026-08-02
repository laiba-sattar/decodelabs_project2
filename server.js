const app = require('./app');

const DEFAULT_PORT = process.env.PORT || 3000;

function startServer(port) {
  const server = app.listen(port);

  server.on('listening', () => {
    console.log(`====================================================`);
    console.log(` Library Management System API is running!`);
    console.log(` Server Address: http://localhost:${port}`);
    console.log(` Environment:    ${process.env.NODE_ENV || 'development'}`);
    console.log(` Base Endpoint:  http://localhost:${port}/books`);
    console.log(`====================================================`);
  });

  server.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
      console.warn(`[Port Notice] Port ${port} is currently in use. Trying port ${port + 1}...`);
      startServer(Number(port) + 1);
    } else {
      console.error('[Server Start Error]', err);
      process.exit(1);
    }
  });

  // Handle graceful shutdown signals
  process.on('SIGINT', () => {
    console.log('\nReceived SIGINT. Gracefully shutting down server...');
    server.close(() => {
      console.log('HTTP Server closed. Exiting process.');
      process.exit(0);
    });
  });

  process.on('SIGTERM', () => {
    console.log('\nReceived SIGTERM. Gracefully shutting down server...');
    server.close(() => {
      console.log('HTTP Server closed. Exiting process.');
      process.exit(0);
    });
  });
}

startServer(DEFAULT_PORT);
