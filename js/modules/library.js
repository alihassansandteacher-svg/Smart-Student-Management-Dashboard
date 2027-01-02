/* ==========================================================================
   Library Management Module
   Book Catalog CRUD, Availability Tracking, Issue & Return Records
   ========================================================================== */

import {
  closeModal,
  confirmDialog,
  emptyState,
  fieldHtml,
  openModal,
  readOnlyBanner,
  selectOptions,
  statusBadge,
} from '../components.js';
import { icon } from '../icons.js';
import { showToast } from '../notifications.js';
import {
  addRecord,
  can,
  deleteRecord,
  emit,
  getEmployeeName,
  getStudentById,
  logActivity,
  state,
  updateRecord,
} from '../state.js';
import {
  applyFormErrors,
  esc,
  formatDate,
  getFormValues,
  isEmpty,
  isPositiveNumber,
  offsetDateISO,
  todayISO,
} from '../validation.js';

export function renderLibrary(container, ctx) {
  const lv = state.viewState.library;
  const canManage = can('library', 'manage');
  const q = lv.search.trim().toLowerCase();
  const categories = [...new Set(state.db.books.map((b) => b.category).filter(Boolean))].sort();

  const openBookModal = (existing = null) => {
    const isEdit = Boolean(existing);
    openModal({
      title: isEdit ? 'Edit Book' : 'Add Book to Catalog',
      bodyHtml: `
        <form id="book-form" novalidate>
          <div class="form-grid">
            ${fieldHtml({ label: 'Book Title', name: 'title', required: true, full: true, inputHtml: `<input id="fld-title" name="title" class="form-input" value="${esc(existing?.title || '')}" />` })}
            ${fieldHtml({ label: 'Author', name: 'author', required: true, inputHtml: `<input id="fld-author" name="author" class="form-input" value="${esc(existing?.author || '')}" />` })}
            ${fieldHtml({ label: 'ISBN', name: 'isbn', required: true, inputHtml: `<input id="fld-isbn" name="isbn" class="form-input mono-id" value="${esc(existing?.isbn || '')}" />` })}
            ${fieldHtml({ label: 'Category', name: 'category', required: true, inputHtml: `<input id="fld-category" name="category" class="form-input" placeholder="Computer Science" value="${esc(existing?.category || '')}" />` })}
            ${fieldHtml({ label: 'Shelf Code', name: 'shelf', inputHtml: `<input id="fld-shelf" name="shelf" class="form-input" placeholder="CS-A1" value="${esc(existing?.shelf || '')}" />` })}
            ${fieldHtml({ label: 'Total Copies', name: 'totalCopies', required: true, inputHtml: `<input id="fld-totalCopies" name="totalCopies" type="number" min="1" class="form-input num" value="${esc(existing?.totalCopies ?? 5)}" />` })}
            ${fieldHtml({ label: 'Available Copies', name: 'availableCopies', required: true, inputHtml: `<input id="fld-availableCopies" name="availableCopies" type="number" min="0" class="form-input num" value="${esc(existing?.availableCopies ?? 5)}" />` })}
          </div>
        </form>
      `,
      footerHtml: `
        <button type="button" class="btn btn--outline" data-modal-close>Cancel</button>
        <button type="submit" form="book-form" class="btn btn--primary">${isEdit ? 'Save Changes' : 'Add Book'}</button>
      `,
      onMount(dialog) {
        dialog.querySelector('#book-form').addEventListener('submit', (e) => {
          e.preventDefault();
          const v = getFormValues(e.target);
          const errors = {};
          if (isEmpty(v.title)) errors.title = 'Title is required.';
          if (isEmpty(v.author)) errors.author = 'Author is required.';
          if (isEmpty(v.isbn)) errors.isbn = 'ISBN is required.';
          if (isEmpty(v.category)) errors.category = 'Category is required.';
          if (!isPositiveNumber(v.totalCopies) || Number(v.totalCopies) < 1) errors.totalCopies = 'At least 1 copy.';
          if (!isPositiveNumber(v.availableCopies) || Number(v.availableCopies) > Number(v.totalCopies)) errors.availableCopies = 'Cannot exceed total copies.';
          if (!applyFormErrors(e.target, errors)) return;
          const payload = { ...v, totalCopies: Number(v.totalCopies), availableCopies: Number(v.availableCopies) };
          if (isEdit) updateRecord('books', existing.id, payload);
          else addRecord('books', payload);
          showToast(isEdit ? 'Book updated' : 'Book added', v.title, 'success');
          closeModal();
          emit('data');
          renderLibrary(container, ctx);
        });
      },
    });
  };

  const openIssueModal = (preBookId = '') => {
    const availBooks = state.db.books.filter((b) => b.availableCopies > 0);
    if (availBooks.length === 0) {
      showToast('No copies available', 'All catalog books are currently checked out.', 'warning');
      return;
    }
    const borrowers = [
      ...state.db.students.filter((s) => s.status === 'Active').map((s) => ({ id: `Student:${s.id}`, name: `${s.fullName} (${s.studentId})` })),
      ...state.db.employees.filter((e) => e.status === 'Active').map((e) => ({ id: `Employee:${e.id}`, name: `${e.fullName} (${e.employeeId})` })),
    ];
    openModal({
      title: 'Issue Book',
      size: 'sm',
      bodyHtml: `
        <form id="issue-form" novalidate>
          ${fieldHtml({ label: 'Book', name: 'bookId', required: true, inputHtml: `<select id="fld-bookId" name="bookId" class="form-select">${selectOptions(availBooks.map((b) => ({ id: b.id, name: `${b.title} (${b.availableCopies} avail)` })), preBookId || availBooks[0].id, null)}</select>` })}
          ${fieldHtml({ label: 'Borrower (Student / Staff)', name: 'borrower', required: true, inputHtml: `<select id="fld-borrower" name="borrower" class="form-select">${selectOptions(borrowers, borrowers[0]?.id || '', 'Select borrower')}</select>` })}
          ${fieldHtml({ label: 'Due Date', name: 'dueDate', required: true, inputHtml: `<input id="fld-dueDate" name="dueDate" type="date" class="form-input" value="${offsetDateISO(14)}" min="${todayISO()}" />` })}
        </form>
      `,
      footerHtml: `
        <button type="button" class="btn btn--outline" data-modal-close>Cancel</button>
        <button type="submit" form="issue-form" class="btn btn--primary">Issue Book</button>
      `,
      onMount(dialog) {
        dialog.querySelector('#issue-form').addEventListener('submit', (e) => {
          e.preventDefault();
          const v = getFormValues(e.target);
          const errors = {};
          if (isEmpty(v.bookId)) errors.bookId = 'Select a book.';
          if (isEmpty(v.borrower)) errors.borrower = 'Select a borrower.';
          if (isEmpty(v.dueDate)) errors.dueDate = 'Due date is required.';
          if (!applyFormErrors(e.target, errors)) return;
          const [borrowerType, borrowerId] = v.borrower.split(':');
          const book = state.db.books.find((b) => b.id === v.bookId);
          if (!book || book.availableCopies < 1) return;
          addRecord('borrowings', { bookId: book.id, borrowerType, borrowerId, issueDate: todayISO(), dueDate: v.dueDate, returnDate: null, status: 'Borrowed' });
          updateRecord('books', book.id, { availableCopies: book.availableCopies - 1 });
          logActivity('Library', `Issued "${book.title}"`, `Due ${formatDate(v.dueDate)}`, 'library');
          showToast('Book issued', book.title, 'success');
          closeModal();
          emit('data');
          renderLibrary(container, ctx);
        });
      },
    });
  };

  const totalBooks = state.db.books.reduce((s, b) => s + Number(b.totalCopies), 0);
  const availTotal = state.db.books.reduce((s, b) => s + Number(b.availableCopies), 0);
  const activeLoans = state.db.borrowings.filter((b) => b.status !== 'Returned').length;
  const overdueLoans = state.db.borrowings.filter((b) => b.status === 'Overdue' || (b.status === 'Borrowed' && b.dueDate < todayISO())).length;

  let bodyHtml = '';
  if (lv.tab === 'books') {
    const books = state.db.books.filter((b) => {
      if (lv.category && b.category !== lv.category) return false;
      if (lv.availability === 'available' && b.availableCopies <= 0) return false;
      if (lv.availability === 'out' && b.availableCopies > 0) return false;
      if (q && !`${b.title} ${b.author} ${b.isbn} ${b.category}`.toLowerCase().includes(q)) return false;
      return true;
    });
    bodyHtml = `
      <div class="card card--flush">
        <div class="toolbar">
          <div class="toolbar-search">
            <span class="toolbar-search-icon">${icon('search', 16)}</span>
            <input id="lib-search" class="form-input" style="height:40px;" placeholder="Search title, author, or ISBN..." value="${esc(lv.search)}" />
          </div>
          <div class="toolbar-filters">
            <select id="lib-cat" class="form-select">${selectOptions(categories, lv.category, 'All Categories')}</select>
            <select id="lib-avail" class="form-select">${selectOptions([{ id: 'available', name: 'Available' }, { id: 'out', name: 'Out of Stock' }], lv.availability, 'All Status')}</select>
          </div>
        </div>
        ${
          books.length === 0
            ? emptyState({ iconName: 'library', title: 'No books match', message: 'Add a book or clear search filters.' })
            : `<div class="table-responsive">
                <table class="data-table">
                  <thead><tr><th>Title &amp; Author</th><th>ISBN</th><th>Category</th><th>Shelf</th><th class="col-right">Copies</th><th>Status</th><th class="col-right">Actions</th></tr></thead>
                  <tbody>
                    ${books
                      .map(
                        (b) => `
                      <tr>
                        <td><strong>${esc(b.title)}</strong><div class="person-cell-sub">${esc(b.author)}</div></td>
                        <td class="mono-id">${esc(b.isbn)}</td>
                        <td>${esc(b.category)}</td>
                        <td>${esc(b.shelf || '—')}</td>
                        <td class="col-right num">${b.availableCopies} / ${b.totalCopies}</td>
                        <td>${statusBadge(b.availableCopies > 0 ? 'Available' : 'Out of Stock')}</td>
                        <td class="col-right">
                          <div class="row-actions">
                            ${
                              canManage
                                ? `
                              <button type="button" class="btn btn--secondary btn--sm" data-lib-issue="${esc(b.id)}" ${b.availableCopies > 0 ? '' : 'disabled'}>Issue</button>
                              <button type="button" class="icon-btn icon-btn--ghost" data-lib-edit="${esc(b.id)}" aria-label="Edit">${icon('edit', 16)}</button>
                              <button type="button" class="icon-btn icon-btn--ghost icon-btn--danger" data-lib-del="${esc(b.id)}" aria-label="Delete">${icon('trash', 16)}</button>
                            `
                                : '—'
                            }
                          </div>
                        </td>
                      </tr>`
                      )
                      .join('')}
                  </tbody>
                </table>
              </div>`
        }
      </div>
    `;
  } else {
    const loans = [...state.db.borrowings].sort((a, b) => (a.status === 'Returned' ? 1 : -1) || b.issueDate.localeCompare(a.issueDate));
    bodyHtml = `
      <div class="card card--flush">
        ${
          loans.length === 0
            ? emptyState({ iconName: 'library', title: 'No borrowing records', message: 'Issue a book from the catalog to track returns.' })
            : `<div class="table-responsive">
                <table class="data-table">
                  <thead><tr><th>Book</th><th>Borrower</th><th>Issued</th><th>Due Date</th><th>Returned</th><th>Status</th><th class="col-right">Action</th></tr></thead>
                  <tbody>
                    ${loans
                      .map((l) => {
                        const book = state.db.books.find((b) => b.id === l.bookId);
                        const borrowerName = l.borrowerType === 'Student' ? getStudentById(l.borrowerId)?.fullName : getEmployeeName(l.borrowerId);
                        const effectiveStatus = l.status === 'Borrowed' && l.dueDate < todayISO() ? 'Overdue' : l.status;
                        return `
                          <tr>
                            <td><strong>${esc(book?.title || 'Removed Book')}</strong></td>
                            <td>${esc(borrowerName || 'Unknown')}<div class="person-cell-sub">${esc(l.borrowerType)}</div></td>
                            <td class="num">${esc(formatDate(l.issueDate))}</td>
                            <td class="num">${esc(formatDate(l.dueDate))}</td>
                            <td class="num">${l.returnDate ? esc(formatDate(l.returnDate)) : '—'}</td>
                            <td>${statusBadge(effectiveStatus)}</td>
                            <td class="col-right">
                              ${
                                l.status !== 'Returned' && canManage
                                  ? `<button type="button" class="btn btn--success-soft btn--sm" data-lib-return="${esc(l.id)}">Mark Returned</button>`
                                  : '<span style="font-size:12px;color:var(--color-text-muted);">Closed</span>'
                              }
                            </td>
                          </tr>`;
                      })
                      .join('')}
                  </tbody>
                </table>
              </div>`
        }
      </div>
    `;
  }

  container.innerHTML = `
    <div class="page-header">
      <div class="page-header-text">
        <h1 class="page-heading">Library Management</h1>
        <p class="page-subtitle">Maintain the institute book catalog and track student/staff borrowing records.</p>
      </div>
      <div class="page-actions">
        <button type="button" class="btn btn--secondary" data-lib-issue="" ${canManage ? '' : 'disabled'}>Issue Book</button>
        <button type="button" class="btn btn--primary" data-lib-add ${canManage ? '' : 'disabled'}>${icon('plus', 16)} Add Book</button>
      </div>
    </div>

    ${canManage ? '' : readOnlyBanner('Library Management')}

    <div class="summary-strip">
      <div class="summary-tile"><span class="summary-tile-label">Catalog Titles</span><span class="summary-tile-value">${state.db.books.length}</span></div>
      <div class="summary-tile"><span class="summary-tile-label">Total / Available Copies</span><span class="summary-tile-value">${availTotal} / ${totalBooks}</span></div>
      <div class="summary-tile"><span class="summary-tile-label">Active Borrowings</span><span class="summary-tile-value">${activeLoans}</span></div>
      <div class="summary-tile"><span class="summary-tile-label">Overdue</span><span class="summary-tile-value" style="color:${overdueLoans ? 'var(--color-danger-text)' : 'inherit'};">${overdueLoans}</span></div>
    </div>

    <div class="tabs-bar">
      <button type="button" class="tab-btn${lv.tab === 'books' ? ' is-active' : ''}" data-lib-tab="books">Book Catalog</button>
      <button type="button" class="tab-btn${lv.tab === 'borrowings' ? ' is-active' : ''}" data-lib-tab="borrowings">Borrowing &amp; Returns</button>
    </div>

    ${bodyHtml}
  `;

  container.querySelector('#lib-search')?.addEventListener('input', (e) => {
    lv.search = e.target.value;
    const pos = e.target.selectionStart;
    renderLibrary(container, ctx);
    const ni = container.querySelector('#lib-search');
    if (ni) { ni.focus(); ni.setSelectionRange(pos, pos); }
  });
  container.querySelector('#lib-cat')?.addEventListener('change', (e) => { lv.category = e.target.value; renderLibrary(container, ctx); });
  container.querySelector('#lib-avail')?.addEventListener('change', (e) => { lv.availability = e.target.value; renderLibrary(container, ctx); });

  container.onclick = async (e) => {
    const tab = e.target.closest('[data-lib-tab]')?.dataset.libTab;
    if (tab) { lv.tab = tab; renderLibrary(container, ctx); return; }
    if (e.target.closest('[data-lib-add]')) return openBookModal(null);
    const issueBtn = e.target.closest('[data-lib-issue]');
    if (issueBtn && !issueBtn.disabled) return openIssueModal(issueBtn.dataset.libIssue);
    const eid = e.target.closest('[data-lib-edit]')?.dataset.libEdit;
    if (eid) return openBookModal(state.db.books.find((b) => b.id === eid));
    const retId = e.target.closest('[data-lib-return]')?.dataset.libReturn;
    if (retId) {
      const loan = state.db.borrowings.find((l) => l.id === retId);
      if (!loan) return;
      updateRecord('borrowings', loan.id, { status: 'Returned', returnDate: todayISO() });
      const book = state.db.books.find((b) => b.id === loan.bookId);
      if (book) updateRecord('books', book.id, { availableCopies: Math.min(book.totalCopies, book.availableCopies + 1) });
      logActivity('Library', `Book returned: "${book?.title || 'Book'}"`, '', 'library');
      showToast('Book returned', book?.title || 'Record closed', 'success');
      emit('data');
      renderLibrary(container, ctx);
      return;
    }
    const did = e.target.closest('[data-lib-del]')?.dataset.libDel;
    if (did) {
      const book = state.db.books.find((b) => b.id === did);
      const ok = await confirmDialog({ title: `Delete "${book.title}"?`, message: 'Remove this book from the library catalog?', confirmText: 'Delete' });
      if (ok) {
        deleteRecord('books', did);
        showToast('Book deleted', book.title, 'warning');
        renderLibrary(container, ctx);
      }
    }
  };
}
