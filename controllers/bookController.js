const bookModel = require('../models/bookModel');

/**
 * Controller: BookController
 * Encapsulates endpoint request processing and HTTP response formatting.
 *
 * Status Code Mapping & Design Rationale:
 * - 200 OK: Request succeeded; payload contains requested resource or search results.
 * - 201 Created: New resource successfully created; includes Location header.
 * - 204 No Content: Resource successfully deleted; HTTP spec requires no body payload.
 * - 404 Not Found: Resource requested by ID does not exist in data store.
 * - 500 Internal Server Error: Caught by catch blocks and delegated via next(error).
 */

const bookController = {
  /**
   * GET /books
   * Retrieve all books with optional filtering.
   * Query parameters supported: ?author=, ?genre=, ?available=, ?search=
   */
  async getAllBooks(req, res, next) {
    try {
      const filters = {
        author: req.query.author,
        genre: req.query.genre,
        available: req.query.available,
        search: req.query.search,
      };

      const books = await bookModel.findAll(filters);

      res.status(200).json({
        success: true,
        message: 'Books retrieved successfully.',
        count: books.length,
        data: books,
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * GET /books/:id
   * Retrieve a single book by its ID.
   */
  async getBookById(req, res, next) {
    try {
      const { id } = req.params;
      const book = await bookModel.findById(id);

      if (!book) {
        return res.status(404).json({
          success: false,
          message: `Book with ID "${id}" was not found.`,
          error: { code: 'BOOK_NOT_FOUND' },
        });
      }

      res.status(200).json({
        success: true,
        message: 'Book retrieved successfully.',
        data: book,
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * POST /books
   * Add a new book to the library catalogue.
   */
  async createBook(req, res, next) {
    try {
      const newBook = await bookModel.create(req.body);

      // Set HTTP Location header to point to newly created resource URL
      res.setHeader('Location', `/books/${newBook.id}`);

      // 201 Created is the standard status code when a POST successfully creates a new entity
      res.status(201).json({
        success: true,
        message: 'Book created successfully.',
        data: newBook,
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * PUT /books/:id
   * Update an existing book's details.
   */
  async updateBook(req, res, next) {
    try {
      const { id } = req.params;
      const updatedBook = await bookModel.update(id, req.body);

      if (!updatedBook) {
        return res.status(404).json({
          success: false,
          message: `Cannot update. Book with ID "${id}" was not found.`,
          error: { code: 'BOOK_NOT_FOUND' },
        });
      }

      res.status(200).json({
        success: true,
        message: 'Book updated successfully.',
        data: updatedBook,
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * DELETE /books/:id
   * Remove a book from the catalogue.
   */
  async deleteBook(req, res, next) {
    try {
      const { id } = req.params;
      const deleted = await bookModel.remove(id);

      if (!deleted) {
        return res.status(404).json({
          success: false,
          message: `Cannot delete. Book with ID "${id}" was not found.`,
          error: { code: 'BOOK_NOT_FOUND' },
        });
      }

      // 204 No Content is standard for successful DELETE operations where no payload is returned
      res.status(204).send();
    } catch (error) {
      next(error);
    }
  },

  /**
   * GET /books/:id/availability
   * Nested resource example: check checkout status and availability for a book.
   */
  async getBookAvailability(req, res, next) {
    try {
      const { id } = req.params;
      const book = await bookModel.findById(id);

      if (!book) {
        return res.status(404).json({
          success: false,
          message: `Book with ID "${id}" was not found.`,
          error: { code: 'BOOK_NOT_FOUND' },
        });
      }

      res.status(200).json({
        success: true,
        message: 'Book availability status checked successfully.',
        data: {
          bookId: book.id,
          title: book.title,
          available: book.available,
          status: book.available ? 'AVAILABLE_FOR_CHECKOUT' : 'CURRENTLY_CHECKED_OUT',
          statusText: book.available
            ? 'This book is available on the shelf for checkout.'
            : 'This book is currently borrowed by another patron.',
        },
      });
    } catch (error) {
      next(error);
    }
  },
};

module.exports = bookController;
