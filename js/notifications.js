/* ==========================================================================
   Toast Notification Service (No window.alert)
   ========================================================================== */

import { icon } from './icons.js';
import { esc } from './validation.js';

export function showToast(title, message = '', type = 'info', duration = 3800) {
  const root = document.getElementById('toast-root');
  if (!root) return;

  const toast = document.createElement('div');
  toast.className = `toast toast--${type}`;
  toast.setAttribute('role', 'status');
  toast.innerHTML = `
    <div class="toast-body">
      <div class="toast-title">${esc(title)}</div>
      ${message ? `<div class="toast-msg">${esc(message)}</div>` : ''}
    </div>
    <button type="button" class="icon-btn icon-btn--ghost" aria-label="Dismiss notification">
      ${icon('close', 16)}
    </button>
  `;

  const dismiss = () => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateX(14px)';
    toast.style.transition = 'opacity 160ms ease, transform 160ms ease';
    setTimeout(() => toast.remove(), 170);
  };

  toast.querySelector('button').addEventListener('click', dismiss);
  root.appendChild(toast);

  if (duration > 0) {
    setTimeout(dismiss, duration);
  }
}
