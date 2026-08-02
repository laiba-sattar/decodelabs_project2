/**
 * Library Management System - Frontend Dashboard & API Explorer JavaScript
 */

document.addEventListener('DOMContentLoaded', () => {
  // --- State Management ---
  const state = {
    books: [],
    activeGenre: '',
    activeAvailability: 'all',
    searchQuery: '',
    currentEditBookId: null,
    deleteTargetBook: null,
    apiLogs: [],
  };

  // --- DOM Elements ---
  const booksGrid = document.getElementById('booksGrid');
  const emptyState = document.getElementById('emptyState');
  const searchInput = document.getElementById('searchInput');
  const clearSearchBtn = document.getElementById('clearSearchBtn');
  const genrePillsContainer = document.getElementById('genrePillsContainer');
  const segmentedControl = document.querySelector('.segmented-control');
  const refreshBtn = document.getElementById('refreshBtn');
  const resetFiltersBtn = document.getElementById('resetFiltersBtn');
  const catalogueCountBadge = document.getElementById('catalogueCountBadge');
  
  // KPI Stats
  const statTotalBooks = document.getElementById('statTotalBooks');
  const statAvailableBooks = document.getElementById('statAvailableBooks');
  const statBorrowedBooks = document.getElementById('statBorrowedBooks');
  const statTotalGenres = document.getElementById('statTotalGenres');
  const rateLimitVal = document.getElementById('rateLimitVal');

  // Modals & Form
  const openAddModalBtn = document.getElementById('openAddModalBtn');
  const bookModal = document.getElementById('bookModal');
  const closeBookModalBtn = document.getElementById('closeBookModalBtn');
  const cancelBookBtn = document.getElementById('cancelBookBtn');
  const bookForm = document.getElementById('bookForm');
  const modalTitle = document.getElementById('modalTitle');
  const modalIcon = document.getElementById('modalIcon');
  
  const bookIdInput = document.getElementById('bookIdInput');
  const titleInput = document.getElementById('titleInput');
  const authorInput = document.getElementById('authorInput');
  const yearInput = document.getElementById('yearInput');
  const genreInput = document.getElementById('genreInput');
  const availableInput = document.getElementById('availableInput');
  const availableToggleText = document.getElementById('availableToggleText');

  // Error Spans
  const titleError = document.getElementById('titleError');
  const authorError = document.getElementById('authorError');
  const yearError = document.getElementById('yearError');
  const genreError = document.getElementById('genreError');

  // Availability Inspector Modal
  const availabilityModal = document.getElementById('availabilityModal');
  const closeAvailModalBtn = document.getElementById('closeAvailModalBtn');
  const availModalContent = document.getElementById('availModalContent');

  // Delete Modal
  const deleteModal = document.getElementById('deleteModal');
  const closeDeleteBtn = document.getElementById('cancelDeleteBtn');
  const confirmDeleteBtn = document.getElementById('confirmDeleteBtn');
  const deleteBookTitle = document.getElementById('deleteBookTitle');

  // Console Drawer
  const toggleConsoleBtn = document.getElementById('toggleConsoleBtn');
  const consoleDrawer = document.getElementById('consoleDrawer');
  const closeConsoleBtn = document.getElementById('closeConsoleBtn');
  const clearConsoleBtn = document.getElementById('clearConsoleBtn');
  const consoleLogs = document.getElementById('consoleLogs');
  const toastContainer = document.getElementById('toastContainer');

  // --- API Wrapper & Network Request Interceptor ---
  async function apiCall(method, endpoint, payload = null) {
    const startTime = Date.now();
    const options = {
      method,
      headers: { 'Content-Type': 'application/json' },
    };

    if (payload) {
      options.body = JSON.stringify(payload);
    }

    let response;
    let data = null;

    try {
      response = await fetch(endpoint, options);
      const duration = Date.now() - startTime;

      // Extract Rate Limit Headers
      const limit = response.headers.get('X-RateLimit-Limit');
      const remaining = response.headers.get('X-RateLimit-Remaining');
      if (limit && remaining) {
        rateLimitVal.textContent = `${remaining}/${limit}`;
      }

      // Parse JSON response unless 204 No Content
      if (response.status !== 204) {
        data = await response.json();
      }

      // Log traffic to Live Console Drawer
      logApiTraffic(method, endpoint, response.status, duration, payload, data);

      if (!response.ok && response.status !== 400 && response.status !== 404) {
        throw new Error(data?.message || `HTTP Error ${response.status}`);
      }

      return { status: response.status, data, ok: response.ok };
    } catch (err) {
      const duration = Date.now() - startTime;
      logApiTraffic(method, endpoint, 500, duration, payload, { error: err.message });
      showToast(err.message || 'Network connection failure.', 'error');
      throw err;
    }
  }

  function logApiTraffic(method, endpoint, status, duration, requestPayload, responseData) {
    const timestamp = new Date().toLocaleTimeString();
    const logItem = document.createElement('div');
    const methodLower = method.toLowerCase();
    
    logItem.className = `log-entry ${methodLower} ${status >= 400 ? 'error' : ''}`;
    
    let statusClass = `log-status-${status}`;
    let cURLSnippet = `curl -X ${method} "http://localhost:3001${endpoint}"`;
    if (requestPayload) {
      cURLSnippet += ` -H "Content-Type: application/json" -d '${JSON.stringify(requestPayload)}'`;
    }

    logItem.innerHTML = `
      <div>
        <span class="log-time">[${timestamp}]</span> 
        <strong>${method}</strong> ${endpoint} 
        <span class="${statusClass}">(${status})</span> 
        <span style="color: var(--text-muted); float: right;">${duration}ms</span>
      </div>
      <div style="font-size: 0.72rem; color: var(--text-secondary); margin-top: 4px;">
        <code>${cURLSnippet}</code>
      </div>
    `;

    consoleLogs.prepend(logItem);
  }

  // --- Data Fetching & State Synchronization ---
  async function loadBooks() {
    try {
      const params = new URLSearchParams();
      if (state.searchQuery) params.append('search', state.searchQuery);
      if (state.activeGenre) params.append('genre', state.activeGenre);
      if (state.activeAvailability !== 'all') params.append('available', state.activeAvailability);

      const queryString = params.toString() ? `?${params.toString()}` : '';
      const result = await apiCall('GET', `/books${queryString}`);

      if (result.ok) {
        state.books = result.data.data;
        renderCatalogue();
        updateKPIStats();
      }
    } catch (err) {
      console.error('Failed to load books:', err);
    }
  }

  // --- UI Rendering Functions ---
  function renderCatalogue() {
    booksGrid.innerHTML = '';

    if (state.books.length === 0) {
      emptyState.style.display = 'flex';
      catalogueCountBadge.textContent = '0 items';
      return;
    }

    emptyState.style.display = 'none';
    catalogueCountBadge.textContent = `${state.books.length} item${state.books.length === 1 ? '' : 's'}`;

    state.books.forEach((book) => {
      const card = document.createElement('div');
      card.className = 'book-card glass-panel';

      const isAvail = book.available;
      const statusText = isAvail ? 'Available' : 'Checked Out';
      const statusClass = isAvail ? 'available' : 'borrowed';
      const statusIcon = isAvail ? 'fa-circle-check' : 'fa-clock-rotate-left';

      card.innerHTML = `
        <div>
          <div class="card-top">
            <span class="genre-tag">${escapeHTML(book.genre || 'General')}</span>
            <span class="status-badge ${statusClass}">
              <i class="fa-solid ${statusIcon}"></i>
              ${statusText}
            </span>
          </div>

          <h3 class="book-title">${escapeHTML(book.title)}</h3>
          <p class="book-author">
            <i class="fa-solid fa-feather"></i>
            ${escapeHTML(book.author)}
          </p>
        </div>

        <div>
          <div class="book-meta">
            <span><i class="fa-solid fa-calendar-days"></i> Year: <strong>${book.year}</strong></span>
            <span><i class="fa-solid fa-hashtag"></i> ID: <code>${book.id}</code></span>
          </div>

          <div class="card-actions">
            <button class="btn btn-glass btn-sm check-avail-btn" data-id="${book.id}">
              <i class="fa-solid fa-shield-cat"></i>
              <span>Availability</span>
            </button>
            <div style="display: flex; gap: 6px;">
              <button class="icon-btn edit-book-btn" data-id="${book.id}" title="Edit book details">
                <i class="fa-solid fa-pen-to-square"></i>
              </button>
              <button class="icon-btn danger delete-book-btn" data-id="${book.id}" title="Delete book">
                <i class="fa-solid fa-trash-can"></i>
              </button>
            </div>
          </div>
        </div>
      `;

      booksGrid.appendChild(card);
    });

    // Attach Action Event Listeners
    document.querySelectorAll('.check-avail-btn').forEach((btn) => {
      btn.addEventListener('click', () => handleCheckAvailability(btn.dataset.id));
    });

    document.querySelectorAll('.edit-book-btn').forEach((btn) => {
      btn.addEventListener('click', () => handleOpenEditModal(btn.dataset.id));
    });

    document.querySelectorAll('.delete-book-btn').forEach((btn) => {
      btn.addEventListener('click', () => handleOpenDeleteModal(btn.dataset.id));
    });
  }

  function updateKPIStats() {
    const total = state.books.length;
    const available = state.books.filter((b) => b.available).length;
    const borrowed = total - available;
    
    const uniqueGenres = new Set(state.books.map((b) => b.genre?.trim()).filter(Boolean)).size;

    statTotalBooks.textContent = total;
    statAvailableBooks.textContent = available;
    statBorrowedBooks.textContent = borrowed;
    statTotalGenres.textContent = uniqueGenres;
  }

  // --- Event Handlers & Interactions ---
  // 1. Search Input Debounce
  let searchTimeout;
  searchInput.addEventListener('input', (e) => {
    state.searchQuery = e.target.value.trim();
    clearSearchBtn.style.display = state.searchQuery ? 'block' : 'none';

    clearTimeout(searchTimeout);
    searchTimeout = setTimeout(() => {
      loadBooks();
    }, 250);
  });

  clearSearchBtn.addEventListener('click', () => {
    searchInput.value = '';
    state.searchQuery = '';
    clearSearchBtn.style.display = 'none';
    loadBooks();
  });

  // 2. Genre Pills Filter
  genrePillsContainer.addEventListener('click', (e) => {
    if (e.target.classList.contains('genre-pill')) {
      document.querySelectorAll('.genre-pill').forEach((pill) => pill.classList.remove('active'));
      e.target.classList.add('active');

      state.activeGenre = e.target.dataset.genre;
      loadBooks();
    }
  });

  // 3. Availability Segmented Control
  segmentedControl.addEventListener('click', (e) => {
    if (e.target.classList.contains('segment-btn')) {
      document.querySelectorAll('.segment-btn').forEach((btn) => btn.classList.remove('active'));
      e.target.classList.add('active');

      state.activeAvailability = e.target.dataset.avail;
      loadBooks();
    }
  });

  // 4. Refresh & Reset
  refreshBtn.addEventListener('click', () => {
    const icon = refreshBtn.querySelector('i');
    icon.classList.add('fa-spin');
    loadBooks().finally(() => {
      setTimeout(() => icon.classList.remove('fa-spin'), 500);
    });
  });

  resetFiltersBtn.addEventListener('click', () => {
    searchInput.value = '';
    state.searchQuery = '';
    state.activeGenre = '';
    state.activeAvailability = 'all';

    document.querySelectorAll('.genre-pill').forEach((pill) => {
      pill.classList.toggle('active', pill.dataset.genre === '');
    });

    document.querySelectorAll('.segment-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.avail === 'all');
    });

    clearSearchBtn.style.display = 'none';
    loadBooks();
  });

  // --- Modal 1: Add / Edit Book ---
  availableInput.addEventListener('change', () => {
    if (availableInput.checked) {
      availableToggleText.textContent = 'Available for Checkout';
      availableToggleText.className = 'toggle-text status-available';
    } else {
      availableToggleText.textContent = 'Currently Checked Out';
      availableToggleText.className = 'toggle-text status-borrowed';
    }
  });

  function clearFormErrors() {
    titleError.textContent = '';
    authorError.textContent = '';
    yearError.textContent = '';
    genreError.textContent = '';
  }

  function handleOpenAddModal() {
    state.currentEditBookId = null;
    modalTitle.textContent = 'Add New Book';
    modalIcon.className = 'fa-solid fa-plus';
    bookForm.reset();
    bookIdInput.value = '';
    availableInput.checked = true;
    availableToggleText.textContent = 'Available for Checkout';
    availableToggleText.className = 'toggle-text status-available';
    clearFormErrors();
    bookModal.classList.add('active');
  }

  async function handleOpenEditModal(id) {
    const book = state.books.find((b) => b.id === id);
    if (!book) return;

    state.currentEditBookId = id;
    modalTitle.textContent = 'Edit Book Details';
    modalIcon.className = 'fa-solid fa-pen-to-square';
    
    bookIdInput.value = book.id;
    titleInput.value = book.title;
    authorInput.value = book.author;
    yearInput.value = book.year;
    genreInput.value = book.genre || '';
    availableInput.checked = Boolean(book.available);
    
    if (book.available) {
      availableToggleText.textContent = 'Available for Checkout';
      availableToggleText.className = 'toggle-text status-available';
    } else {
      availableToggleText.textContent = 'Currently Checked Out';
      availableToggleText.className = 'toggle-text status-borrowed';
    }

    clearFormErrors();
    bookModal.classList.add('active');
  }

  function closeBookModal() {
    bookModal.classList.remove('active');
  }

  openAddModalBtn.addEventListener('click', handleOpenAddModal);
  closeBookModalBtn.addEventListener('click', closeBookModal);
  cancelBookBtn.addEventListener('click', closeBookModal);

  // Form Submit Handler
  bookForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearFormErrors();

    const payload = {
      title: titleInput.value.trim(),
      author: authorInput.value.trim(),
      year: Number(yearInput.value),
      genre: genreInput.value.trim() || 'General',
      available: availableInput.checked,
    };

    let isValid = true;
    if (!payload.title) {
      titleError.textContent = 'Title is required.';
      isValid = false;
    }
    if (!payload.author) {
      authorError.textContent = 'Author name is required.';
      isValid = false;
    }
    if (!payload.year || isNaN(payload.year)) {
      yearError.textContent = 'Valid publication year is required.';
      isValid = false;
    }

    if (!isValid) return;

    try {
      let result;
      if (state.currentEditBookId) {
        // PUT update
        result = await apiCall('PUT', `/books/${state.currentEditBookId}`, payload);
      } else {
        // POST create
        result = await apiCall('POST', '/books', payload);
      }

      if (result.ok) {
        showToast(
          state.currentEditBookId ? 'Book details updated successfully.' : 'New book created successfully!',
          'success'
        );
        closeBookModal();
        loadBooks();
      } else if (result.status === 400 && result.data?.errors) {
        // Render server-side validation error messages
        result.data.errors.forEach((err) => {
          if (err.field === 'title') titleError.textContent = err.message;
          if (err.field === 'author') authorError.textContent = err.message;
          if (err.field === 'year') yearError.textContent = err.message;
          if (err.field === 'genre') genreError.textContent = err.message;
        });
      }
    } catch (err) {
      console.error('Submit error:', err);
    }
  });

  // --- Modal 2: Availability Inspector ---
  async function handleCheckAvailability(id) {
    try {
      const result = await apiCall('GET', `/books/${id}/availability`);
      if (result.ok) {
        const avail = result.data.data;
        const isAvail = avail.available;
        const statusColor = isAvail ? 'var(--emerald-accent)' : 'var(--amber-accent)';
        const iconClass = isAvail ? 'fa-circle-check' : 'fa-triangle-exclamation';

        availModalContent.innerHTML = `
          <div style="text-align: center; padding: 12px 0;">
            <i class="fa-solid ${iconClass}" style="font-size: 3rem; color: ${statusColor}; margin-bottom: 12px;"></i>
            <h4 style="font-size: 1.2rem; font-weight: 700; margin-bottom: 6px;">${escapeHTML(avail.title)}</h4>
            <p style="font-size: 0.85rem; color: var(--text-secondary); margin-bottom: 18px;">ID: <code>${avail.bookId}</code></p>
            
            <div style="background: rgba(9, 13, 22, 0.6); padding: 16px; border-radius: var(--radius-md); border: 1px solid var(--glass-border); text-align: left;">
              <div style="font-size: 0.8rem; color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 4px;">Status Code</div>
              <div style="font-weight: 700; color: ${statusColor}; font-size: 1rem; margin-bottom: 10px;">${avail.status}</div>
              <div style="font-size: 0.88rem; color: var(--text-primary);">${escapeHTML(avail.statusText)}</div>
            </div>
          </div>
        `;
        availabilityModal.classList.add('active');
      }
    } catch (err) {
      console.error('Availability check failed:', err);
    }
  }

  closeAvailModalBtn.addEventListener('click', () => {
    availabilityModal.classList.remove('active');
  });

  // --- Modal 3: Confirm Delete ---
  function handleOpenDeleteModal(id) {
    const book = state.books.find((b) => b.id === id);
    if (!book) return;

    state.deleteTargetBook = book;
    deleteBookTitle.textContent = `"${book.title}"`;
    deleteModal.classList.add('active');
  }

  function closeDeleteModal() {
    deleteModal.classList.remove('active');
    state.deleteTargetBook = null;
  }

  closeDeleteBtn.addEventListener('click', closeDeleteModal);

  confirmDeleteBtn.addEventListener('click', async () => {
    if (!state.deleteTargetBook) return;

    try {
      const result = await apiCall('DELETE', `/books/${state.deleteTargetBook.id}`);
      if (result.status === 204 || result.ok) {
        showToast(`"${state.deleteTargetBook.title}" was removed from the catalogue.`, 'info');
        closeDeleteModal();
        loadBooks();
      }
    } catch (err) {
      console.error('Delete error:', err);
    }
  });

  // --- Console Drawer & Toast System ---
  toggleConsoleBtn.addEventListener('click', () => {
    consoleDrawer.classList.toggle('open');
  });

  closeConsoleBtn.addEventListener('click', () => {
    consoleDrawer.classList.remove('open');
  });

  clearConsoleBtn.addEventListener('click', () => {
    consoleLogs.innerHTML = `
      <div class="console-welcome-msg">
        <span class="log-time">[System]</span> Console logs cleared. Perform API operations on the UI to see new traffic.
      </div>
    `;
  });

  function showToast(message, type = 'info') {
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;

    let icon = 'fa-circle-info';
    if (type === 'success') icon = 'fa-circle-check';
    if (type === 'error') icon = 'fa-triangle-exclamation';

    toast.innerHTML = `
      <i class="fa-solid ${icon}"></i>
      <span>${escapeHTML(message)}</span>
    `;

    toastContainer.appendChild(toast);

    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateX(-100%)';
      toast.style.transition = 'all 0.3s ease';
      setTimeout(() => toast.remove(), 300);
    }, 3500);
  }

  function escapeHTML(str) {
    if (!str) return '';
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  // --- Initialize App ---
  loadBooks();
});
