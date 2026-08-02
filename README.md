# 📚 Library Management System - RESTful Backend API

A complete, portfolio-ready **RESTful Backend API** for a Library Management System built with **Node.js** and **Express**. Featuring robust server-side input validation, custom middleware (rate limiting & request logging), centralized error handling, JSON file persistence, and structured HTTP status responses.

---

## 📁 Clean & Professional Folder Structure

```
decodelabs_project2/
├── data/
│   └── books.json          # Persistent JSON file data store
├── models/
│   └── bookModel.js        # Asynchronous CRUD data layer & atomic JSON operations
├── controllers/
│   └── bookController.js   # Endpoint logic & standardized HTTP status formatting
├── middleware/
│   ├── requestLogger.js    # HTTP request logger with latency tracking
│   ├── rateLimiter.js      # Sliding-window in-memory rate limiter middleware
│   ├── validator.js        # Server-side request payload & type validation
│   ├── notFoundHandler.js  # Catch-all 404 handler for unrecognized paths
│   └── errorHandler.js     # Centralized 500/custom exception handling middleware
├── routes/
│   └── bookRoutes.js       # Express router mapping /books endpoints
├── app.js                  # Express app setup & middleware pipeline assembly
├── server.js               # Entry point (Server initialization & graceful shutdown)
├── test-api.js             # Automated integration test runner
├── package.json            # Dependencies and npm script definitions
└── README.md               # Detailed API documentation & cURL examples
```

---

## ⚡ Quick Start & Setup Instructions

### Prerequisites
- [Node.js](https://nodejs.org/) (v16.0.0 or higher recommended)
- `npm` (Node Package Manager)

### Installation
1. Clone or download the repository into your project workspace:
   ```bash
   git clone <repository-url>
   cd decodelabs_project2
   ```
2. Install project dependencies:
   ```bash
   npm install
   ```

### Running the API Server
- **Production / Standard Mode:**
  ```bash
  npm start
  ```
- **Development Mode (with auto-reload):**
  ```bash
  npm run dev
  ```
- Server will start at: `http://localhost:3000`

### Running Automated Integration Tests
To execute the comprehensive 23-assertion automated test suite:
```bash
npm test
```

---

## 🛠️ API Endpoint Documentation & Examples

All API responses follow a consistent JSON envelope structure:
```json
{
  "success": true,
  "message": "Human readable response description",
  "data": { ... }
}
```

### Summary of REST Endpoints

| Method | Endpoint | Description | Status Code |
| :--- | :--- | :--- | :--- |
| `GET` | `/` | Root health check & API overview | `200 OK` |
| `GET` | `/books` | List all books (Supports filtering `?author=`, `?genre=`, `?available=`, `?search=`) | `200 OK` |
| `GET` | `/books/:id` | Get details of a single book by ID | `200 OK` / `404 Not Found` |
| `POST` | `/books` | Create a new book entry (Validated payload required) | `201 Created` / `400 Bad Request` |
| `PUT` | `/books/:id` | Update an existing book entry (Validated payload) | `200 OK` / `400 Bad Request` / `404 Not Found` |
| `DELETE` | `/books/:id` | Delete a book entry from the catalogue | `204 No Content` / `404 Not Found` |
| `GET` | `/books/:id/availability` | Check nested availability resource status | `200 OK` / `404 Not Found` |

---

### 1. List All Books (`GET /books`)
Retrieve all books in the catalogue. Supports optional URL query filters.

- **URL Parameters:** None
- **Query Parameters:**
  - `author` *(optional)*: Filter by author name (e.g. `?author=Orwell`)
  - `genre` *(optional)*: Filter by genre (e.g. `?genre=Classic`)
  - `available` *(optional)*: Filter by boolean availability (`?available=true`)
  - `search` *(optional)*: Search keyword in title or author (`?search=clean`)

#### Example cURL Request:
```bash
curl -X GET "http://localhost:3000/books?genre=Classic&available=true"
```

#### Example Response (`200 OK`):
```json
{
  "success": true,
  "message": "Books retrieved successfully.",
  "count": 1,
  "data": [
    {
      "id": "b101",
      "title": "The Great Gatsby",
      "author": "F. Scott Fitzgerald",
      "year": 1925,
      "genre": "Classic",
      "available": true,
      "createdAt": "2026-01-10T08:00:00.000Z",
      "updatedAt": "2026-01-10T08:00:00.000Z"
    }
  ]
}
```

---

### 2. Get Single Book (`GET /books/:id`)
Retrieve full metadata for a single book.

#### Example cURL Request:
```bash
curl -X GET "http://localhost:3000/books/b101"
```

#### Example Response (`200 OK`):
```json
{
  "success": true,
  "message": "Book retrieved successfully.",
  "data": {
    "id": "b101",
    "title": "The Great Gatsby",
    "author": "F. Scott Fitzgerald",
    "year": 1925,
    "genre": "Classic",
    "available": true,
    "createdAt": "2026-01-10T08:00:00.000Z",
    "updatedAt": "2026-01-10T08:00:00.000Z"
  }
}
```

#### Error Response (`404 Not Found`):
```json
{
  "success": false,
  "message": "Book with ID \"b999\" was not found.",
  "error": {
    "code": "BOOK_NOT_FOUND"
  }
}
```

---

### 3. Add New Book (`POST /books`)
Creates a new book entry in the library system. Validates all inputs server-side.

#### Required Request Body JSON:
- `title` *(string, non-empty)*
- `author` *(string, non-empty)*
- `year` *(number, positive integer)*
- `available` *(boolean)*
- `genre` *(string, optional)*

#### Example cURL Request:
```bash
curl -X POST "http://localhost:3000/books" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Design Patterns",
    "author": "Erich Gamma, Richard Helm, Ralph Johnson, John Vlissides",
    "year": 1994,
    "genre": "Technology",
    "available": true
  }'
```

#### Example Response (`201 Created`):
*Response contains `Location: /books/b_msbb2l590lhr` header.*
```json
{
  "success": true,
  "message": "Book created successfully.",
  "data": {
    "id": "b_msbb2l590lhr",
    "title": "Design Patterns",
    "author": "Erich Gamma, Richard Helm, Ralph Johnson, John Vlissides",
    "year": 1994,
    "genre": "Technology",
    "available": true,
    "createdAt": "2026-08-02T04:33:59.945Z",
    "updatedAt": "2026-08-02T04:33:59.945Z"
  }
}
```

#### Validation Error Response (`400 Bad Request`):
```json
{
  "success": false,
  "message": "Validation failed. Please correct the errors and try again.",
  "errors": [
    {
      "field": "author",
      "message": "Field \"author\" is required."
    },
    {
      "field": "available",
      "message": "Field \"available\" must be a boolean (true or false)."
    }
  ]
}
```

---

### 4. Update Book (`PUT /books/:id`)
Update existing fields of a book by ID.

#### Example cURL Request:
```bash
curl -X PUT "http://localhost:3000/books/b101" \
  -H "Content-Type: application/json" \
  -d '{
    "available": false
  }'
```

#### Example Response (`200 OK`):
```json
{
  "success": true,
  "message": "Book updated successfully.",
  "data": {
    "id": "b101",
    "title": "The Great Gatsby",
    "author": "F. Scott Fitzgerald",
    "year": 1925,
    "genre": "Classic",
    "available": false,
    "createdAt": "2026-01-10T08:00:00.000Z",
    "updatedAt": "2026-08-02T04:34:00.000Z"
  }
}
```

---

### 5. Delete Book (`DELETE /books/:id`)
Remove a book entry permanently from the catalogue.

#### Example cURL Request:
```bash
curl -i -X DELETE "http://localhost:3000/books/b101"
```

#### Example Response (`204 No Content`):
```
HTTP/1.1 204 No Content
Date: Sun, 02 Aug 2026 04:34:00 GMT
(No response body returned per HTTP specification)
```

---

### 6. Check Availability (`GET /books/:id/availability`)
Nested resource route demonstrating availability and borrowing status details for library patrons.

#### Example cURL Request:
```bash
curl -X GET "http://localhost:3000/books/b101/availability"
```

#### Example Response (`200 OK`):
```json
{
  "success": true,
  "message": "Book availability status checked successfully.",
  "data": {
    "bookId": "b101",
    "title": "The Great Gatsby",
    "available": true,
    "status": "AVAILABLE_FOR_CHECKOUT",
    "statusText": "This book is available on the shelf for checkout."
  }
}
```

---

## 🔒 Security & Middleware Architecture Highlights

1. **Server-Side Input Validation (`validator.js`)**
   - Implements strict validation before hitting model operations ("Never trust client input").
   - Validates data types, empty strings, integer ranges, and mandatory fields.
   - Returns structured `400 Bad Request` with array of specific field errors.

2. **In-Memory Rate Limiting (`rateLimiter.js`)**
   - Protects API from denial of service and brute force spamming.
   - Includes standard headers: `X-RateLimit-Limit`, `X-RateLimit-Remaining`, `X-RateLimit-Reset`.
   - Returns `429 Too Many Requests` when limits are exceeded.

3. **HTTP Request Logging (`requestLogger.js`)**
   - Measures exact duration in milliseconds for every request.
   - Logs method, URL, status code, IP address, and processing time.

4. **Centralized Error Handling (`errorHandler.js` & `notFoundHandler.js`)**
   - Catches unhandled exceptions and prevents Node process crashes.
   - Formats bad JSON body parsing errors to `400 Bad Request`.
   - Provides clean fallback for unknown paths via `404 Not Found`.

---

## 🚀 3 Stretch Ideas for Future Expansion

To extend this API beyond base CRUD requirements and turn it into a production enterprise application, here are 3 recommended stretch features:

1. **Pagination, Sorting & Advanced Search**
   - Add query parameters (`?page=1&limit=10&sortBy=year&order=desc`) to prevent giant JSON payload transfers and optimize server performance over large datasets.

2. **JWT Authentication & Role-Based Access Control (RBAC)**
   - Introduce User/Librarian authentication (`/auth/register`, `/auth/login`) using JSON Web Tokens (JWT). Restrict `POST`, `PUT`, and `DELETE` actions exclusively to authenticated users with `LIBRARIAN` or `ADMIN` roles.

3. **Borrowing & Reservation System (Patron Management)**
   - Expand the domain to track borrowing history: `POST /books/:id/borrow` and `POST /books/:id/return`. Record due dates, patron IDs, over-due fines, and maintain checkout transaction logs.
