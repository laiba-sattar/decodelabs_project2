const fs = require('fs').promises;
const path = require('path');

const DATA_FILE = path.join(__dirname, '../data/books.json');

/**
 * Helper to read books array from JSON file.
 * Handles missing file gracefully by returning empty array.
 */
async function readBooksFromFile() {
  try {
    const data = await fs.readFile(DATA_FILE, 'utf-8');
    return JSON.parse(data);
  } catch (error) {
    if (error.code === 'ENOENT') {
      return [];
    }
    throw error;
  }
}

/**
 * Helper to write books array back to JSON file atomically.
 * Ensures the data directory exists before writing.
 */
async function writeBooksToFile(books) {
  const dir = path.dirname(DATA_FILE);
  await fs.mkdir(dir, { recursive: true });
  await fs.writeFile(DATA_FILE, JSON.stringify(books, null, 2), 'utf-8');
}

/**
 * Generate a unique ID for new book entries.
 * Format: "b" followed by timestamp and random suffix to guarantee uniqueness.
 */
function generateId() {
  const timestamp = Date.now().toString(36);
  const randomStr = Math.random().toString(36).substring(2, 6);
  return `b_${timestamp}${randomStr}`;
}

const bookModel = {
  /**
   * Retrieve all books with optional filtering.
   * Filters supported: author, genre, available, title/search keyword.
   * @param {Object} filters Query parameters object
   * @returns {Promise<Array>} List of matching book objects
   */
  async findAll(filters = {}) {
    let books = await readBooksFromFile();

    if (filters.author) {
      const authorQuery = filters.author.trim().toLowerCase();
      books = books.filter((b) => b.author.toLowerCase().includes(authorQuery));
    }

    if (filters.genre) {
      const genreQuery = filters.genre.trim().toLowerCase();
      books = books.filter((b) => b.genre.toLowerCase().includes(genreQuery));
    }

    if (filters.available !== undefined) {
      const isAvailable = filters.available.toString().toLowerCase() === 'true';
      books = books.filter((b) => b.available === isAvailable);
    }

    if (filters.search) {
      const searchQuery = filters.search.trim().toLowerCase();
      books = books.filter(
        (b) =>
          b.title.toLowerCase().includes(searchQuery) ||
          b.author.toLowerCase().includes(searchQuery)
      );
    }

    return books;
  },

  /**
   * Find a single book by its ID.
   * @param {string} id Book ID
   * @returns {Promise<Object|null>} Book object or null if not found
   */
  async findById(id) {
    const books = await readBooksFromFile();
    const book = books.find((b) => b.id === id);
    return book || null;
  },

  /**
   * Add a new book to the data store.
   * @param {Object} bookData Validated book properties
   * @returns {Promise<Object>} Created book record
   */
  async create(bookData) {
    const books = await readBooksFromFile();
    const now = new Date().toISOString();

    const newBook = {
      id: generateId(),
      title: bookData.title.trim(),
      author: bookData.author.trim(),
      year: Number(bookData.year),
      genre: bookData.genre ? bookData.genre.trim() : 'General',
      available: Boolean(bookData.available),
      createdAt: now,
      updatedAt: now,
    };

    books.push(newBook);
    await writeBooksToFile(books);
    return newBook;
  },

  /**
   * Update an existing book by ID.
   * Only updates explicitly provided fields.
   * @param {string} id Book ID
   * @param {Object} updateData Fields to update
   * @returns {Promise<Object|null>} Updated book or null if not found
   */
  async update(id, updateData) {
    const books = await readBooksFromFile();
    const index = books.findIndex((b) => b.id === id);

    if (index === -1) {
      return null;
    }

    const currentBook = books[index];
    const updatedBook = {
      ...currentBook,
      title: updateData.title !== undefined ? updateData.title.trim() : currentBook.title,
      author: updateData.author !== undefined ? updateData.author.trim() : currentBook.author,
      year: updateData.year !== undefined ? Number(updateData.year) : currentBook.year,
      genre: updateData.genre !== undefined ? updateData.genre.trim() : currentBook.genre,
      available: updateData.available !== undefined ? Boolean(updateData.available) : currentBook.available,
      updatedAt: new Date().toISOString(),
    };

    books[index] = updatedBook;
    await writeBooksToFile(books);
    return updatedBook;
  },

  /**
   * Delete a book by ID.
   * @param {string} id Book ID
   * @returns {Promise<boolean>} True if deleted, false if not found
   */
  async remove(id) {
    const books = await readBooksFromFile();
    const initialLength = books.length;
    const filteredBooks = books.filter((b) => b.id !== id);

    if (filteredBooks.length === initialLength) {
      return false; // Book not found
    }

    await writeBooksToFile(filteredBooks);
    return true;
  },
};

module.exports = bookModel;
