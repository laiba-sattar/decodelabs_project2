const express = require('express');
const bookController = require('../controllers/bookController');
const { validateBookCreation, validateBookUpdate } = require('../middleware/validator');

const router = express.Router();

/**
 * RESTful Endpoint Routes for /books
 *
 * Route Table:
 * GET    /books                  -> List all books (Supports ?author=, ?genre=, ?available=, ?search=)
 * POST   /books                  -> Create a new book entry (Validated)
 * GET    /books/:id              -> Get single book details
 * PUT    /books/:id              -> Update book details (Validated)
 * DELETE /books/:id              -> Remove book from catalogue (Returns 204)
 * GET    /books/:id/availability -> Check nested availability resource status
 */

router.get('/', bookController.getAllBooks);
router.post('/', validateBookCreation, bookController.createBook);
router.get('/:id', bookController.getBookById);
router.put('/:id', validateBookUpdate, bookController.updateBook);
router.delete('/:id', bookController.deleteBook);
router.get('/:id/availability', bookController.getBookAvailability);

module.exports = router;
