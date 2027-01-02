/* ==========================================================================
   Form Validation, Escaping & Formatting Helpers
   ========================================================================== */

export function esc(value) {
  if (value === null || value === undefined) return '';
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function isEmpty(value) {
  return value === null || value === undefined || String(value).trim() === '';
}

export function isValidEmail(email) {
  if (isEmpty(email)) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(email).trim());
}

export function isValidPhone(phone) {
  if (isEmpty(phone)) return false;
  const digits = String(phone).replace(/[^0-9]/g, '');
  return digits.length >= 7 && digits.length <= 15 && /^[+\d\s\-()]+$/.test(String(phone).trim());
}

export function isPositiveNumber(val) {
  const num = Number(val);
  return Number.isFinite(num) && num >= 0;
}

export function clearFormErrors(form) {
  if (!form) return;
  form.querySelectorAll('.form-field.has-error').forEach((el) => el.classList.remove('has-error'));
  form.querySelectorAll('.form-error').forEach((el) => {
    el.textContent = '';
  });
}

export function applyFormErrors(form, errors) {
  clearFormErrors(form);
  let firstInput = null;
  Object.entries(errors).forEach(([fieldName, message]) => {
    const input = form.querySelector(`[name="${CSS.escape(fieldName)}"]`);
    if (!input) return;
    if (!firstInput) firstInput = input;
    const wrapper = input.closest('.form-field');
    if (wrapper) {
      wrapper.classList.add('has-error');
      const errEl = wrapper.querySelector('.form-error');
      if (errEl) errEl.textContent = message;
    }
  });
  if (firstInput) firstInput.focus();
  return Object.keys(errors).length === 0;
}

export function getFormValues(form) {
  const data = new FormData(form);
  const out = {};
  for (const [k, v] of data.entries()) {
    out[k] = typeof v === 'string' ? v.trim() : v;
  }
  return out;
}

export function getInitials(name) {
  const parts = String(name || 'VI').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'VI';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function todayISO() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function offsetDateISO(daysOffset) {
  const d = new Date();
  d.setDate(d.getDate() + daysOffset);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function formatDate(iso, style = 'medium') {
  if (!iso) return '—';
  const clean = String(iso).slice(0, 10);
  const [y, m, d] = clean.split('-').map(Number);
  if (!y || !m || !d) return esc(iso);
  const dt = new Date(y, m - 1, d);
  if (Number.isNaN(dt.getTime())) return esc(iso);
  if (style === 'long') {
    return dt.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
  }
  if (style === 'short') {
    return dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  }
  return dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function formatRelativeTime(isoTimestamp) {
  if (!isoTimestamp) return '';
  const diffMs = Date.now() - new Date(isoTimestamp).getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return formatDate(isoTimestamp, 'medium');
}

export function formatCurrency(amount, settings) {
  const num = Number(amount) || 0;
  const currency = (settings && settings.currency) || 'PKR';
  const position = (settings && settings.currencyPosition) || 'prefix';
  const formatted = num.toLocaleString('en-US', { maximumFractionDigits: 0 });
  return position === 'suffix' ? `${formatted} ${currency}` : `${currency} ${formatted}`;
}

export function generateUid(prefix = 'id') {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function nextCode(items, field, prefix, pad = 3) {
  let max = 0;
  const escaped = prefix.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = new RegExp(`^${escaped}(\\d+)$`, 'i');
  (items || []).forEach((item) => {
    const val = String(item[field] || '');
    const m = val.match(re);
    if (m) {
      const n = parseInt(m[1], 10);
      if (n > max) max = n;
    }
  });
  return `${prefix}${String(max + 1).padStart(pad, '0')}`;
}

export function computeGrade(percentage, gradingScale) {
  const scale = Array.isArray(gradingScale) && gradingScale.length
    ? gradingScale
    : [
        { grade: 'A+', min: 90, remark: 'Distinction' },
        { grade: 'A', min: 80, remark: 'Excellent' },
        { grade: 'B', min: 70, remark: 'Very Good' },
        { grade: 'C', min: 60, remark: 'Good' },
        { grade: 'D', min: 50, remark: 'Satisfactory' },
        { grade: 'F', min: 0, remark: 'Needs Improvement' },
      ];
  const sorted = [...scale].sort((a, b) => Number(b.min) - Number(a.min));
  const pct = Number(percentage) || 0;
  for (const band of sorted) {
    if (pct >= Number(band.min)) return band;
  }
  return sorted[sorted.length - 1];
}

export function downloadFile(filename, content, mimeType = 'text/plain;charset=utf-8') {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function toCsv(headers, rows) {
  const cell = (v) => `"${String(v === null || v === undefined ? '' : v).replace(/"/g, '""')}"`;
  return [headers.map(cell).join(','), ...rows.map((r) => r.map(cell).join(','))].join('\n');
}

export function debounce(fn, wait = 180) {
  let timer = null;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), wait);
  };
}
