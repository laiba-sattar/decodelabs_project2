const http = require('http');
const app = require('./app');

/**
 * Automated Verification Script for Library Management System API.
 * Spawns an in-memory HTTP server instance, executes test suites against all routes,
 * validates HTTP status codes and response schemas, and prints results.
 */

const TEST_PORT = 3099;
let server;

function makeRequest(method, path, body = null) {
  return new Promise((resolve, reject) => {
    const payload = body ? JSON.stringify(body) : null;
    const req = http.request(
      {
        hostname: 'localhost',
        port: TEST_PORT,
        path: path,
        method: method,
        headers: {
          'Content-Type': 'application/json',
          ...(payload && { 'Content-Length': Buffer.byteLength(payload) }),
        },
      },
      (res) => {
        let data = '';
        res.on('data', (chunk) => (data += chunk));
        res.on('end', () => {
          let parsedData = null;
          if (data) {
            try {
              parsedData = JSON.parse(data);
            } catch (err) {
              parsedData = data;
            }
          }
          resolve({
            statusCode: res.statusCode,
            headers: res.headers,
            body: parsedData,
          });
        });
      }
    );

    req.on('error', reject);
    if (payload) {
      req.write(payload);
    }
    req.end();
  });
}

let passedCount = 0;
let failedCount = 0;

function assert(condition, testName, failureMessage) {
  if (condition) {
    console.log(`  ✓ PASS: ${testName}`);
    passedCount++;
  } else {
    console.error(`  ✕ FAIL: ${testName} - ${failureMessage}`);
    failedCount++;
  }
}

async function runTests() {
  console.log('\n====================================================');
  console.log(' Starting Automated API Integration Tests');
  console.log('====================================================\n');

  server = app.listen(TEST_PORT);

  try {
    // Test 1: GET / (Root Health Check)
    console.log('Test Group 1: Root & Health Check');
    const rootRes = await makeRequest('GET', '/');
    assert(rootRes.statusCode === 200, 'GET / returns 200 OK', `Expected 200, got ${rootRes.statusCode}`);
    assert(rootRes.body.success === true, 'GET / payload success flag is true', 'success !== true');

    // Test 2: GET /books (List All Books)
    console.log('\nTest Group 2: GET /books (List & Query Filtering)');
    const listRes = await makeRequest('GET', '/books');
    assert(listRes.statusCode === 200, 'GET /books returns 200 OK', `Expected 200, got ${listRes.statusCode}`);
    assert(Array.isArray(listRes.body.data), 'GET /books returns array of books', 'data is not array');

    // Test 3: GET /books?genre=Classic (Query Filter)
    const genreRes = await makeRequest('GET', '/books?genre=Classic');
    assert(genreRes.statusCode === 200, 'GET /books?genre=Classic returns 200 OK', `Got ${genreRes.statusCode}`);
    assert(
      genreRes.body.data.every((b) => b.genre.toLowerCase() === 'classic'),
      'Filtered books match genre "Classic"',
      'Returned items with wrong genre'
    );

    // Test 4: GET /books/:id (Single Resource)
    console.log('\nTest Group 3: GET /books/:id (Single Book & Availability)');
    const singleRes = await makeRequest('GET', '/books/b101');
    assert(singleRes.statusCode === 200, 'GET /books/b101 returns 200 OK', `Got ${singleRes.statusCode}`);
    assert(singleRes.body.data.id === 'b101', 'Book ID matches request parameter', `Got ${singleRes.body?.data?.id}`);

    // Test 5: GET /books/:id (Non-existent ID)
    const notFoundBookRes = await makeRequest('GET', '/books/non_existent_999');
    assert(
      notFoundBookRes.statusCode === 404,
      'GET /books/non_existent returns 404 Not Found',
      `Expected 404, got ${notFoundBookRes.statusCode}`
    );
    assert(notFoundBookRes.body.success === false, 'Error response has success: false', 'Expected false');

    // Test 6: GET /books/:id/availability (Nested Resource)
    const availRes = await makeRequest('GET', '/books/b101/availability');
    assert(availRes.statusCode === 200, 'GET /books/b101/availability returns 200 OK', `Got ${availRes.statusCode}`);
    assert(
      availRes.body.data.status === 'AVAILABLE_FOR_CHECKOUT',
      'Nested availability payload contains status field',
      `Got status: ${availRes.body?.data?.status}`
    );

    // Test 7: POST /books (Validation Failure - Missing Required Fields)
    console.log('\nTest Group 4: POST /books (Validation & Creation)');
    const invalidPostRes = await makeRequest('POST', '/books', { title: 'Incomplete Book' });
    assert(
      invalidPostRes.statusCode === 400,
      'POST /books with missing fields returns 400 Bad Request',
      `Expected 400, got ${invalidPostRes.statusCode}`
    );
    assert(
      Array.isArray(invalidPostRes.body.errors) && invalidPostRes.body.errors.length > 0,
      'Validation error returns detailed field error array',
      'Missing field error list'
    );

    // Test 8: POST /books (Valid Creation)
    const validBookData = {
      title: 'Refactoring: Improving the Design of Existing Code',
      author: 'Martin Fowler',
      year: 1999,
      genre: 'Technology',
      available: true,
    };
    const createRes = await makeRequest('POST', '/books', validBookData);
    assert(createRes.statusCode === 201, 'POST /books returns 201 Created', `Expected 201, got ${createRes.statusCode}`);
    assert(createRes.headers.location !== undefined, 'POST response sets Location header', 'Missing Location header');
    const createdBookId = createRes.body.data.id;
    assert(createdBookId !== undefined, 'Created book has assigned unique ID', 'ID is undefined');

    // Test 9: PUT /books/:id (Update Resource)
    console.log('\nTest Group 5: PUT /books/:id (Update & DELETE operations)');
    const updateRes = await makeRequest('PUT', `/books/${createdBookId}`, {
      available: false,
    });
    assert(updateRes.statusCode === 200, 'PUT /books/:id returns 200 OK', `Expected 200, got ${updateRes.statusCode}`);
    assert(
      updateRes.body.data.available === false,
      'Book available flag was updated to false',
      `Got ${updateRes.body?.data?.available}`
    );

    // Test 10: DELETE /books/:id (Delete Resource)
    const deleteRes = await makeRequest('DELETE', `/books/${createdBookId}`);
    assert(deleteRes.statusCode === 204, 'DELETE /books/:id returns 204 No Content', `Expected 204, got ${deleteRes.statusCode}`);

    // Test 11: GET /books/:id after deletion (Verify 404)
    const postDeleteRes = await makeRequest('GET', `/books/${createdBookId}`);
    assert(
      postDeleteRes.statusCode === 404,
      'GET /books/:id after deletion returns 404 Not Found',
      `Expected 404, got ${postDeleteRes.statusCode}`
    );

    // Test 12: Invalid Route (Custom 404 Handler)
    console.log('\nTest Group 6: Error Handling & Rate Limiting Headers');
    const invalidRouteRes = await makeRequest('GET', '/api/non-existent-route');
    assert(
      invalidRouteRes.statusCode === 404,
      'Invalid path returns 404 via custom notFoundHandler',
      `Expected 404, got ${invalidRouteRes.statusCode}`
    );
    assert(
      invalidRouteRes.headers['x-ratelimit-limit'] !== undefined,
      'Rate limit headers (X-RateLimit-Limit) are included in response',
      'Missing rate limit headers'
    );

    console.log('\n====================================================');
    console.log(` Test Execution Summary: ${passedCount} Passed, ${failedCount} Failed`);
    console.log('====================================================\n');

    if (failedCount > 0) {
      process.exitCode = 1;
    }
  } catch (err) {
    console.error('Test execution error:', err);
    process.exitCode = 1;
  } finally {
    server.close();
  }
}

runTests();
