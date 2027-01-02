/* ==========================================================================
   Reusable UI Components: Modals, Confirm Dialogs, Badges, Pagination, Print
   ========================================================================== */

import { brandLogoSvg, icon } from './icons.js';
import { state } from './state.js';
import { esc, formatCurrency, formatDate, getInitials } from './validation.js';

let activeModalEsc = null;
let activeConfirmEsc = null;
let lastFocusedBeforeModal = null;

export function statusBadge(status) {
  const val = String(status || '—');
  const map = {
    Active: 'success',
    Paid: 'success',
    Present: 'success',
    Approved: 'success',
    Completed: 'success',
    Returned: 'success',
    Available: 'success',
    Pass: 'success',
    Converted: 'purple',
    Graduated: 'purple',
    'Under Review': 'info',
    New: 'info',
    Leave: 'info',
    Scheduled: 'info',
    Contacted: 'info',
    Borrowed: 'info',
    Pending: 'warning',
    Late: 'warning',
    'On Leave': 'warning',
    'Follow-up': 'warning',
    Important: 'warning',
    Overdue: 'danger',
    Absent: 'danger',
    Rejected: 'danger',
    Urgent: 'danger',
    Fail: 'danger',
    'Out of Stock': 'danger',
    Inactive: 'neutral',
    Archived: 'neutral',
    Closed: 'neutral',
    Normal: 'neutral',
  };
  const tone = map[val] || 'neutral';
  return `<span class="badge badge--${tone}">${esc(val)}</span>`;
}

export function avatarHtml(name, variant = '') {
  const cls = variant ? `avatar avatar--${variant}` : 'avatar';
  return `<span class="${cls}" aria-hidden="true">${esc(getInitials(name))}</span>`;
}

export function emptyState({ iconName = 'inbox', title, message, actionHtml = '' }) {
  return `
    <div class="empty-state">
      <div class="empty-state-icon">${icon(iconName, 24)}</div>
      <h3>${esc(title)}</h3>
      <p>${esc(message)}</p>
      ${actionHtml ? `<div class="mt-16">${actionHtml}</div>` : ''}
    </div>
  `;
}

export function fieldHtml({ label, name, required = false, inputHtml, hint = '', full = false }) {
  return `
    <div class="form-field${full ? ' form-field--full' : ''}">
      <label class="form-label" for="fld-${esc(name)}">
        ${esc(label)}${required ? '<span class="form-req" aria-hidden="true">*</span>' : ''}
      </label>
      ${inputHtml}
      ${hint ? `<span class="form-hint">${esc(hint)}</span>` : ''}
      <span class="form-error" role="alert"></span>
    </div>
  `;
}

export function selectOptions(items, selectedValue = '', placeholder = '', labelKey = 'name', valueKey = 'id') {
  const opts = [];
  if (placeholder !== null) {
    opts.push(`<option value="">${esc(placeholder)}</option>`);
  }
  (items || []).forEach((item) => {
    const val = typeof item === 'string' ? item : item[valueKey];
    const lbl = typeof item === 'string' ? item : item[labelKey];
    const sel = String(val) === String(selectedValue) ? ' selected' : '';
    opts.push(`<option value="${esc(val)}"${sel}>${esc(lbl)}</option>`);
  });
  return opts.join('');
}

export function paginationHtml({ page, pageSize, total, pageSizes = [8, 15, 25] }) {
  if (total === 0) return '';
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const start = (safePage - 1) * pageSize + 1;
  const end = Math.min(total, safePage * pageSize);

  const pages = [];
  for (let p = 1; p <= totalPages; p++) {
    if (totalPages <= 7 || p === 1 || p === totalPages || Math.abs(p - safePage) <= 1) {
      pages.push(
        `<button type="button" class="page-btn${p === safePage ? ' is-active' : ''}" data-page="${p}" aria-label="Page ${p}" ${p === safePage ? 'aria-current="page"' : ''}>${p}</button>`
      );
    } else if (pages[pages.length - 1] !== '<span class="page-ellipsis" aria-hidden="true">&hellip;</span>') {
      pages.push('<span class="page-ellipsis" aria-hidden="true">&hellip;</span>');
    }
  }

  return `
    <div class="pagination-bar">
      <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
        <span class="num">Showing <strong>${start}&ndash;${end}</strong> of <strong>${total}</strong></span>
        <label class="sr-only" for="page-size-select">Rows per page</label>
        <select id="page-size-select" class="form-select form-select--sm" style="width:auto;" data-action="change-page-size">
          ${pageSizes.map((s) => `<option value="${s}"${s === pageSize ? ' selected' : ''}>${s} / page</option>`).join('')}
        </select>
      </div>
      <div class="pagination-controls">
        <button type="button" class="page-btn" data-page="${safePage - 1}" ${safePage <= 1 ? 'disabled' : ''} aria-label="Previous page">
          ${icon('chevronLeft', 16)}
        </button>
        ${pages.join('')}
        <button type="button" class="page-btn" data-page="${safePage + 1}" ${safePage >= totalPages ? 'disabled' : ''} aria-label="Next page">
          ${icon('chevronRight', 16)}
        </button>
      </div>
    </div>
  `;
}

/* Modal */
export function openModal({ title, subtitle = '', bodyHtml, footerHtml = '', size = '', onMount = null }) {
  const root = document.getElementById('modal-root');
  if (!root) return;

  lastFocusedBeforeModal = document.activeElement;
  const sizeClass = size ? ` modal-dialog--${size}` : '';

  root.innerHTML = `
    <div class="modal-dialog${sizeClass}" role="document">
      <div class="modal-header">
        <div>
          <h2 class="modal-title" id="modal-heading">${esc(title)}</h2>
          ${subtitle ? `<p class="modal-subtitle">${esc(subtitle)}</p>` : ''}
        </div>
        <button type="button" class="icon-btn icon-btn--ghost" data-modal-close aria-label="Close dialog">
          ${icon('close', 18)}
        </button>
      </div>
      <div class="modal-body">${bodyHtml}</div>
      ${footerHtml ? `<div class="modal-footer">${footerHtml}</div>` : ''}
    </div>
  `;

  root.setAttribute('aria-labelledby', 'modal-heading');
  root.setAttribute('aria-hidden', 'false');
  root.hidden = false;
  document.body.style.overflow = 'hidden';

  const onBackdrop = (e) => {
    if (e.target === root || e.target.closest('[data-modal-close]')) {
      closeModal();
    }
  };
  root.onclick = onBackdrop;

  if (activeModalEsc) document.removeEventListener('keydown', activeModalEsc);
  activeModalEsc = (e) => {
    if (e.key === 'Escape' && document.getElementById('confirm-root')?.hidden !== false) {
      closeModal();
    }
  };
  document.addEventListener('keydown', activeModalEsc);

  if (typeof onMount === 'function') {
    onMount(root.querySelector('.modal-dialog'));
  }

  const focusTarget = root.querySelector('input, select, textarea, button[type="submit"], [data-modal-close]');
  if (focusTarget) setTimeout(() => focusTarget.focus(), 30);
}

export function closeModal() {
  const root = document.getElementById('modal-root');
  if (!root) return;
  root.hidden = true;
  root.setAttribute('aria-hidden', 'true');
  root.innerHTML = '';
  root.onclick = null;
  document.body.style.overflow = '';
  if (activeModalEsc) {
    document.removeEventListener('keydown', activeModalEsc);
    activeModalEsc = null;
  }
  if (lastFocusedBeforeModal && typeof lastFocusedBeforeModal.focus === 'function') {
    lastFocusedBeforeModal.focus();
  }
}

/* Confirmation Dialog (No window.confirm) */
export function confirmDialog({
  title = 'Confirm action',
  message = 'Are you sure you want to proceed?',
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  danger = true,
}) {
  return new Promise((resolve) => {
    const root = document.getElementById('confirm-root');
    if (!root) {
      resolve(false);
      return;
    }

    root.innerHTML = `
      <div class="modal-dialog modal-dialog--sm" role="document">
        <div class="modal-header">
          <h2 class="modal-title" id="confirm-heading">${esc(title)}</h2>
          <button type="button" class="icon-btn icon-btn--ghost" data-confirm-no aria-label="Close">
            ${icon('close', 18)}
          </button>
        </div>
        <div class="modal-body">
          <p style="font-size:14px;color:var(--color-text-secondary);line-height:1.6;">${esc(message)}</p>
        </div>
        <div class="modal-footer">
          <button type="button" class="btn btn--outline" data-confirm-no>${esc(cancelText)}</button>
          <button type="button" class="btn ${danger ? 'btn--danger' : 'btn--primary'}" data-confirm-yes>${esc(confirmText)}</button>
        </div>
      </div>
    `;

    root.setAttribute('aria-labelledby', 'confirm-heading');
    root.setAttribute('aria-hidden', 'false');
    root.hidden = false;

    const cleanup = (result) => {
      root.hidden = true;
      root.setAttribute('aria-hidden', 'true');
      root.innerHTML = '';
      root.onclick = null;
      if (activeConfirmEsc) {
        document.removeEventListener('keydown', activeConfirmEsc);
        activeConfirmEsc = null;
      }
      resolve(result);
    };

    root.onclick = (e) => {
      if (e.target === root || e.target.closest('[data-confirm-no]')) cleanup(false);
      else if (e.target.closest('[data-confirm-yes]')) cleanup(true);
    };

    activeConfirmEsc = (e) => {
      if (e.key === 'Escape') cleanup(false);
    };
    document.addEventListener('keydown', activeConfirmEsc);

    const yesBtn = root.querySelector('[data-confirm-yes]');
    if (yesBtn) setTimeout(() => yesBtn.focus(), 20);
  });
}

/* Native browser print helper (isolated in #print-root) */
export function printDocument(html) {
  const root = document.getElementById('print-root');
  if (!root) return;
  root.innerHTML = html;
  root.setAttribute('aria-hidden', 'false');
  setTimeout(() => {
    window.print();
    setTimeout(() => {
      root.innerHTML = '';
      root.setAttribute('aria-hidden', 'true');
    }, 300);
  }, 60);
}

/* Shared Printable Fee Receipt Builder */
export function buildReceiptHtml(payment, student) {
  const s = state.db.settings;
  const cls = state.db.classes.find((c) => c.id === student?.classId)?.name || '—';
  const crs = state.db.courses.find((c) => c.id === student?.courseId)?.name || '—';

  return `
    <div class="print-doc">
      <div class="print-doc-head">
        <div class="print-doc-brand">
          <div class="print-doc-logo">${brandLogoSvg(26)}</div>
          <div>
            <div class="print-doc-title">${esc(s.instituteName)}</div>
            <div class="print-doc-meta">${esc(s.address)}</div>
            <div class="print-doc-meta">${esc(s.phone)} &middot; ${esc(s.email)}</div>
          </div>
        </div>
        <div style="text-align:right;">
          <div style="font-family:var(--font-heading);font-size:17px;font-weight:800;color:var(--color-primary);">FEE RECEIPT</div>
          <div class="print-doc-meta num">Receipt No: <strong>${esc(payment.receiptNo)}</strong></div>
          <div class="print-doc-meta num">Date: ${esc(formatDate(payment.date))}</div>
          <div class="print-doc-meta">Academic Year: ${esc(s.academicYear)}</div>
        </div>
      </div>

      <dl class="detail-grid" style="margin-bottom:22px;">
        <div class="detail-item"><dt>Student Name</dt><dd>${esc(student?.fullName || 'Removed Student')}</dd></div>
        <div class="detail-item"><dt>Student ID</dt><dd class="mono-id">${esc(student?.studentId || '—')}</dd></div>
        <div class="detail-item"><dt>Class / Course</dt><dd>${esc(cls)} &middot; ${esc(crs)}</dd></div>
        <div class="detail-item"><dt>Payment Method</dt><dd>${esc(payment.method)}</dd></div>
        <div class="detail-item"><dt>Billing Period</dt><dd>${esc(payment.period || '—')}</dd></div>
        <div class="detail-item"><dt>Reference</dt><dd class="num">${esc(payment.reference || '—')}</dd></div>
      </dl>

      <table class="data-table" style="border:1px solid var(--color-border);margin-bottom:18px;">
        <thead>
          <tr>
            <th>Description</th>
            <th class="col-right">Amount</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>Tuition &amp; Institutional Fee (${esc(payment.period || 'Current Session')})${payment.note ? ` — ${esc(payment.note)}` : ''}</td>
            <td class="col-right num"><strong>${esc(formatCurrency(payment.amount, s))}</strong></td>
          </tr>
          <tr style="background:var(--color-secondary);">
            <td><strong>Total Received</strong></td>
            <td class="col-right num" style="font-size:16px;color:var(--color-primary-dark);"><strong>${esc(formatCurrency(payment.amount, s))}</strong></td>
          </tr>
        </tbody>
      </table>

      <p style="font-size:12px;color:var(--color-text-muted);margin-bottom:8px;">
        Demonstration receipt generated locally in browser storage. Not an official audited financial voucher.
      </p>

      <div class="print-signatures">
        <div class="print-sig-line">Received By (Accounts)</div>
        <div class="print-sig-line">Student / Guardian</div>
        <div class="print-sig-line">Authorized Stamp</div>
      </div>

      <p style="font-size:11.5px;color:var(--color-text-muted);text-align:center;margin-top:26px;">
        ${esc(s.instituteName)} &mdash; Designed &amp; Developed by Ali Hassan
      </p>
    </div>
  `;
}

export function openReceiptModal(payment, student) {
  const html = buildReceiptHtml(payment, student);
  openModal({
    title: `Fee Receipt — ${payment.receiptNo}`,
    subtitle: 'Sample payment receipt ready for browser printing.',
    size: 'lg',
    bodyHtml: html,
    footerHtml: `
      <button type="button" class="btn btn--outline" data-modal-close>Close</button>
      <button type="button" class="btn btn--primary" id="btn-print-receipt">${icon('printer', 16)} Print Receipt</button>
    `,
    onMount(dialog) {
      dialog.querySelector('#btn-print-receipt').addEventListener('click', () => printDocument(html));
    },
  });
}

export function readOnlyBanner(moduleLabel) {
  return `
    <div class="form-alert form-alert--info mb-20">
      Your current demo role (<strong>${esc(state.currentUser?.role || '')}</strong>) has view-only access to ${esc(moduleLabel)}. Switch demo roles in User &amp; Role Management to test editing.
    </div>
  `;
}
