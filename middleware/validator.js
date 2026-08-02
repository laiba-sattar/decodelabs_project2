/**
 * Middleware: Input Validator
 * Follows "Never trust the client" principle.
 * Validates request payload types, required fields, and values before passing to controller logic.
 *
 * Status Code Choice:
 * - 400 Bad Request: Returned when client sends invalid JSON payload, missing required fields,
 *   or invalid data types.
 */

const currentYear = new Date().getFullYear();

/**
 * Validate POST request body for creating a new book.
 * Required fields: title (string), author (string), year (number), available (boolean)
 * Optional fields: genre (string)
 */
function validateBookCreation(req, res, next) {
  const { title, author, year, available, genre } = req.body || {};
  const errors = [];

  // 1. Validate 'title'
  if (title === undefined || title === null) {
    errors.push({ field: 'title', message: 'Field "title" is required.' });
  } else if (typeof title !== 'string' || title.trim() === '') {
    errors.push({ field: 'title', message: 'Field "title" must be a non-empty string.' });
  }

  // 2. Validate 'author'
  if (author === undefined || author === null) {
    errors.push({ field: 'author', message: 'Field "author" is required.' });
  } else if (typeof author !== 'string' || author.trim() === '') {
    errors.push({ field: 'author', message: 'Field "author" must be a non-empty string.' });
  }

  // 3. Validate 'year'
  if (year === undefined || year === null) {
    errors.push({ field: 'year', message: 'Field "year" is required.' });
  } else {
    const parsedYear = Number(year);
    if (!Number.isInteger(parsedYear) || parsedYear < 0 || parsedYear > currentYear + 1) {
      errors.push({
        field: 'year',
        message: `Field "year" must be a valid integer between 0 and ${currentYear + 1}.`,
      });
    }
  }

  // 4. Validate 'available'
  if (available === undefined || available === null) {
    errors.push({ field: 'available', message: 'Field "available" is required.' });
  } else if (typeof available !== 'boolean') {
    errors.push({ field: 'available', message: 'Field "available" must be a boolean (true or false).' });
  }

  // 5. Validate optional 'genre'
  if (genre !== undefined && genre !== null && (typeof genre !== 'string' || genre.trim() === '')) {
    errors.push({ field: 'genre', message: 'Field "genre" must be a non-empty string if provided.' });
  }

  if (errors.length > 0) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed. Please correct the errors and try again.',
      errors,
    });
  }

  next();
}

/**
 * Validate PUT request body for updating an existing book.
 * All fields are optional, but any provided field must pass type and value checks.
 * At least one field must be provided for an update.
 */
function validateBookUpdate(req, res, next) {
  const { title, author, year, available, genre } = req.body || {};
  const errors = [];

  // Check if request body contains at least one field to update
  if (!req.body || Object.keys(req.body).length === 0) {
    return res.status(400).json({
      success: false,
      message: 'Request body cannot be empty. Provide at least one field to update.',
    });
  }

  if (title !== undefined) {
    if (typeof title !== 'string' || title.trim() === '') {
      errors.push({ field: 'title', message: 'Field "title" must be a non-empty string.' });
    }
  }

  if (author !== undefined) {
    if (typeof author !== 'string' || author.trim() === '') {
      errors.push({ field: 'author', message: 'Field "author" must be a non-empty string.' });
    }
  }

  if (year !== undefined) {
    const parsedYear = Number(year);
    if (!Number.isInteger(parsedYear) || parsedYear < 0 || parsedYear > currentYear + 1) {
      errors.push({
        field: 'year',
        message: `Field "year" must be a valid integer between 0 and ${currentYear + 1}.`,
      });
    }
  }

  if (available !== undefined) {
    if (typeof available !== 'boolean') {
      errors.push({ field: 'available', message: 'Field "available" must be a boolean (true or false).' });
    }
  }

  if (genre !== undefined) {
    if (typeof genre !== 'string' || genre.trim() === '') {
      errors.push({ field: 'genre', message: 'Field "genre" must be a non-empty string if provided.' });
    }
  }

  if (errors.length > 0) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed for book update.',
      errors,
    });
  }

  next();
}

module.exports = {
  validateBookCreation,
  validateBookUpdate,
};
