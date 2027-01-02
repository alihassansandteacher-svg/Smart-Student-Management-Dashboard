/* ==========================================================================
   System Settings Module
   Institute Info, Preferences & Grading Scale, Backup/Import/Reset, About
   ========================================================================== */

import { confirmDialog, fieldHtml, readOnlyBanner, selectOptions } from '../components.js';
import { brandLogoSvg, icon } from '../icons.js';
import { showToast } from '../notifications.js';
import {
  applyDocumentPreferences,
  can,
  emit,
  logActivity,
  persistDb,
  replaceDatabase,
  restoreSampleDatabase,
  state,
} from '../state.js';
import { getStorageSizeKB, validateBackupPayload } from '../storage.js';
import { applyFormErrors, downloadFile, esc, getFormValues, isEmpty, isValidEmail, todayISO } from '../validation.js';

export function renderSettings(container, ctx) {
  const sv = state.viewState.settings;
  const s = state.db.settings;
  const canManage = can('settings', 'manage');

  let bodyHtml = '';
  if (sv.tab === 'institute') {
    bodyHtml = `
      <div class="card">
        <h2 class="card-title mb-16">Institute Information</h2>
        <p class="card-subtitle mb-20">Displayed in the sidebar branding, printable fee receipts, and academic report cards.</p>
        <form id="set-inst-form" novalidate>
          <div class="form-grid">
            ${fieldHtml({ label: 'Institution Name', name: 'instituteName', required: true, inputHtml: `<input id="fld-instituteName" name="instituteName" class="form-input" value="${esc(s.instituteName)}" ${canManage ? '' : 'disabled'} />` })}
            ${fieldHtml({ label: 'System Subtitle', name: 'instituteSubtitle', required: true, inputHtml: `<input id="fld-instituteSubtitle" name="instituteSubtitle" class="form-input" value="${esc(s.instituteSubtitle)}" ${canManage ? '' : 'disabled'} />` })}
            ${fieldHtml({ label: 'Tagline', name: 'tagline', full: true, inputHtml: `<input id="fld-tagline" name="tagline" class="form-input" value="${esc(s.tagline)}" ${canManage ? '' : 'disabled'} />` })}
            ${fieldHtml({ label: 'Academic Year', name: 'academicYear', required: true, inputHtml: `<input id="fld-academicYear" name="academicYear" class="form-input" placeholder="2026-2027" value="${esc(s.academicYear)}" ${canManage ? '' : 'disabled'} />` })}
            ${fieldHtml({ label: 'Contact Phone', name: 'phone', inputHtml: `<input id="fld-phone" name="phone" class="form-input" value="${esc(s.phone)}" ${canManage ? '' : 'disabled'} />` })}
            ${fieldHtml({ label: 'Official Email', name: 'email', inputHtml: `<input id="fld-email" name="email" type="email" class="form-input" value="${esc(s.email)}" ${canManage ? '' : 'disabled'} />` })}
            ${fieldHtml({ label: 'Website', name: 'website', inputHtml: `<input id="fld-website" name="website" class="form-input" value="${esc(s.website)}" ${canManage ? '' : 'disabled'} />` })}
            ${fieldHtml({ label: 'Campus Address', name: 'address', full: true, inputHtml: `<input id="fld-address" name="address" class="form-input" value="${esc(s.address)}" ${canManage ? '' : 'disabled'} />` })}
          </div>
          <div class="form-actions">
            <button type="submit" class="btn btn--primary" ${canManage ? '' : 'disabled'}>${icon('check', 16)} Save Institute Info</button>
          </div>
        </form>
      </div>
    `;
  } else if (sv.tab === 'preferences') {
    bodyHtml = `
      <div class="stack-20">
        <div class="card">
          <h2 class="card-title mb-16">Currency &amp; Interface Preferences</h2>
          <form id="set-pref-form" novalidate>
            <div class="form-grid">
              ${fieldHtml({ label: 'Currency Label', name: 'currency', required: true, hint: 'Default is PKR. Enter any 3-letter currency code or symbol.', inputHtml: `<select id="fld-currency" name="currency" class="form-select" ${canManage ? '' : 'disabled'}>${selectOptions(['PKR', 'USD', 'GBP', 'EUR', 'AED', 'SAR', 'INR', 'CAD', 'AUD'], s.currency, null)}</select>` })}
              ${fieldHtml({ label: 'Currency Position', name: 'currencyPosition', inputHtml: `<select id="fld-currencyPosition" name="currencyPosition" class="form-select" ${canManage ? '' : 'disabled'}>${selectOptions([{ id: 'prefix', name: 'Before amount (PKR 12,000)' }, { id: 'suffix', name: 'After amount (12,000 PKR)' }], s.currencyPosition, null)}</select>` })}
              ${fieldHtml({ label: 'Default Table Rows Per Page', name: 'defaultPageSize', inputHtml: `<select id="fld-defaultPageSize" name="defaultPageSize" class="form-select" ${canManage ? '' : 'disabled'}>${selectOptions(['8', '15', '25'], String(s.defaultPageSize || 8), null)}</select>` })}
              ${fieldHtml({ label: 'Default New Student Status', name: 'defaultStudentStatus', inputHtml: `<select id="fld-defaultStudentStatus" name="defaultStudentStatus" class="form-select" ${canManage ? '' : 'disabled'}>${selectOptions(['Active', 'Pending'], s.defaultStudentStatus || 'Active', null)}</select>` })}
              <div class="form-field form-field--full" style="gap:10px;padding-top:6px;">
                <label class="checkbox-label"><input type="checkbox" name="compactDensity" ${s.compactDensity ? 'checked' : ''} ${canManage ? '' : 'disabled'} /> Use compact table &amp; card density</label>
                <label class="checkbox-label"><input type="checkbox" name="reducedMotion" ${s.reducedMotion ? 'checked' : ''} ${canManage ? '' : 'disabled'} /> Reduce interface animations and transitions</label>
              </div>
            </div>
            <div class="form-actions">
              <button type="submit" class="btn btn--primary" ${canManage ? '' : 'disabled'}>${icon('check', 16)} Save Preferences</button>
            </div>
          </form>
        </div>

        <div class="card">
          <h2 class="card-title mb-16">Configurable Grading Scale (Demonstration)</h2>
          <p class="card-subtitle mb-16">Used across Marks Entry, Results, and Report Cards. Adjust minimum percentage thresholds below.</p>
          <form id="set-grade-form">
            <div class="table-responsive">
              <table class="data-table">
                <thead><tr><th>Grade</th><th>Minimum Percentage (%)</th><th>Remark</th></tr></thead>
                <tbody>
                  ${s.gradingScale
                    .map(
                      (g, idx) => `
                    <tr>
                      <td><strong>${esc(g.grade)}</strong></td>
                      <td style="max-width:160px;"><input type="number" min="0" max="100" class="form-input form-input--sm num" data-grade-min="${idx}" value="${g.min}" ${canManage ? '' : 'disabled'} /></td>
                      <td><input type="text" class="form-input form-input--sm" data-grade-rem="${idx}" value="${esc(g.remark)}" ${canManage ? '' : 'disabled'} /></td>
                    </tr>`
                    )
                    .join('')}
                </tbody>
              </table>
            </div>
            <div class="form-actions">
              <button type="submit" class="btn btn--primary" ${canManage ? '' : 'disabled'}>${icon('check', 16)} Save Grading Scale</button>
            </div>
          </form>
        </div>
      </div>
    `;
  } else if (sv.tab === 'data') {
    const counts = [
      ['Students', state.db.students.length],
      ['Admissions', state.db.admissions.length],
      ['Inquiries', state.db.inquiries.length],
      ['Classes / Courses', `${state.db.classes.length} / ${state.db.courses.length}`],
      ['Attendance Logs', state.db.studentAttendance.length + state.db.staffAttendance.length],
      ['Fee Payments', state.db.payments.length],
      ['Exams / Results', `${state.db.examinations.length} / ${state.db.results.length}`],
      ['Employees', state.db.employees.length],
      ['Library Books', state.db.books.length],
      ['LocalStorage Size', `${getStorageSizeKB()} KB`],
    ];
    bodyHtml = `
      <div class="stack-20">
        <div class="card">
          <h2 class="card-title mb-16">Browser Storage Overview</h2>
          <p class="card-subtitle mb-20">All data is stored locally in this browser&rsquo;s LocalStorage under a versioned schema (v1). Clearing browser site data removes local edits unless exported.</p>
          <dl class="detail-grid" style="grid-template-columns:repeat(auto-fit,minmax(160px,1fr));">
            ${counts.map(([k, v]) => `<div class="detail-item"><dt>${esc(k)}</dt><dd class="num"><strong>${esc(v)}</strong></dd></div>`).join('')}
          </dl>
        </div>

        <div class="grid grid-2">
          <div class="card">
            <h2 class="card-title mb-16">Export JSON Backup</h2>
            <p class="card-subtitle mb-20">Download a complete snapshot of students, admissions, attendance, fees, exams, employees, and settings.</p>
            <button type="button" class="btn btn--primary" id="btn-export-json">${icon('download', 16)} Export JSON Backup</button>
          </div>

          <div class="card">
            <h2 class="card-title mb-16">Import JSON Backup</h2>
            <p class="card-subtitle mb-16">Restore a previously exported Vision Institute backup file. The file structure is validated before replacing data.</p>
            <input type="file" id="input-import-json" accept="application/json,.json" class="sr-only" />
            <button type="button" class="btn btn--outline" id="btn-import-json" ${canManage ? '' : 'disabled'}>${icon('upload', 16)} Choose Backup File</button>
          </div>
        </div>

        <div class="card">
          <h2 class="card-title mb-16">Reset Demonstration Data</h2>
          <p class="card-subtitle mb-16">Restore the built-in sample records and default settings. This replaces your current browser-saved changes.</p>
          <button type="button" class="btn btn--danger-soft" id="btn-reset-demo" ${canManage ? '' : 'disabled'}>${icon('refresh', 16)} Reset to Sample Data</button>
        </div>
      </div>
    `;
  } else {
    bodyHtml = `
      <div class="stack-20">
        <div class="credit-banner">
          <div style="display:flex;align-items:center;gap:16px;">
            <div class="login-brand-mark">${brandLogoSvg(28)}</div>
            <div>
              <h3>${esc(s.instituteName)} &mdash; ${esc(s.instituteSubtitle)}</h3>
              <p>${esc(s.tagline)}</p>
            </div>
          </div>
          <div style="text-align:right;">
            <div style="font-size:12px;color:rgba(238,233,246,0.72);">Developer Credit</div>
            <div style="font-family:var(--font-heading);font-size:16px;font-weight:700;color:#FFFFFF;">Designed &amp; Developed by Ali Hassan</div>
          </div>
        </div>

        <div class="grid grid-2">
          <div class="card">
            <h2 class="card-title mb-16">Architecture &amp; Standards</h2>
            <p style="font-size:14px;color:var(--color-text-secondary);line-height:1.65;margin-bottom:14px;">
              Built exclusively with native <strong>HTML5</strong>, <strong>CSS3</strong> (Grid, Flexbox, Custom Properties), and <strong>Vanilla JavaScript (ES6+ Modules)</strong>. All icons are inline SVG and all analytics charts are rendered natively with SVG &mdash; zero frontend frameworks, zero CSS libraries, and zero charting libraries.
            </p>
            <dl class="detail-grid detail-grid--2">
              <div class="detail-item"><dt>Storage Engine</dt><dd>Browser LocalStorage (v1)</dd></div>
              <div class="detail-item"><dt>Printing</dt><dd>Native CSS @media print</dd></div>
              <div class="detail-item"><dt>Typography</dt><dd>Manrope &amp; Inter</dd></div>
              <div class="detail-item"><dt>Author</dt><dd><strong>Designed &amp; Developed by Ali Hassan</strong></dd></div>
            </dl>
          </div>

          <div class="card">
            <h2 class="card-title mb-16">Frontend Scope &amp; Future Integration</h2>
            <p style="font-size:14px;color:var(--color-text-secondary);line-height:1.65;margin-bottom:12px;">
              This version is a complete, interactive frontend demonstration. The following capabilities are intentionally simulated locally and would require a future backend or external service for live production deployment:
            </p>
            <ul style="display:grid;gap:8px;font-size:13.5px;color:var(--color-text-secondary);padding-left:18px;list-style:disc;">
              <li>Centralized multi-user online database &amp; cross-device sync</li>
              <li>Server-side authentication &amp; cryptographically verified sessions</li>
              <li>Server-enforced role-based access control (RBAC)</li>
              <li>Real email, SMS, or push notification delivery</li>
              <li>Live online payment gateway &amp; audited accounting ledgers</li>
            </ul>
          </div>
        </div>
      </div>
    `;
  }

  const tabs = [
    { id: 'institute', label: 'Institute Info' },
    { id: 'preferences', label: 'Preferences & Grading' },
    { id: 'data', label: 'Backup & Data' },
    { id: 'about', label: 'About & Credits' },
  ];

  container.innerHTML = `
    <div class="page-header">
      <div class="page-header-text">
        <h1 class="page-heading">System Settings</h1>
        <p class="page-subtitle">Configure institution details, currency, grading rules, and browser-local backups.</p>
      </div>
    </div>

    ${canManage || sv.tab === 'about' ? '' : readOnlyBanner('System Settings')}

    <div class="tabs-bar">
      ${tabs.map((t) => `<button type="button" class="tab-btn${sv.tab === t.id ? ' is-active' : ''}" data-set-tab="${t.id}">${esc(t.label)}</button>`).join('')}
    </div>

    ${bodyHtml}
  `;

  container.querySelector('#set-inst-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!canManage) return;
    const v = getFormValues(e.target);
    const errors = {};
    if (isEmpty(v.instituteName)) errors.instituteName = 'Institution name is required.';
    if (isEmpty(v.instituteSubtitle)) errors.instituteSubtitle = 'Subtitle is required.';
    if (isEmpty(v.academicYear)) errors.academicYear = 'Academic year is required.';
    if (!isEmpty(v.email) && !isValidEmail(v.email)) errors.email = 'Enter a valid email.';
    if (!applyFormErrors(e.target, errors)) return;
    Object.assign(state.db.settings, v);
    persistDb();
    logActivity('Settings', 'Updated institute profile', v.instituteName, 'settings');
    showToast('Settings saved', 'Institute branding updated across the dashboard.', 'success');
    emit('auth');
  });

  container.querySelector('#set-pref-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!canManage) return;
    const v = getFormValues(e.target);
    state.db.settings.currency = v.currency || 'PKR';
    state.db.settings.currencyPosition = v.currencyPosition || 'prefix';
    state.db.settings.defaultPageSize = Number(v.defaultPageSize) || 8;
    state.db.settings.defaultStudentStatus = v.defaultStudentStatus || 'Active';
    state.db.settings.compactDensity = Boolean(e.target.querySelector('[name="compactDensity"]').checked);
    state.db.settings.reducedMotion = Boolean(e.target.querySelector('[name="reducedMotion"]').checked);
    state.viewState.students.pageSize = state.db.settings.defaultPageSize;
    persistDb();
    applyDocumentPreferences();
    showToast('Preferences saved', `Currency set to ${state.db.settings.currency}.`, 'success');
    emit('data');
  });

  container.querySelector('#set-grade-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!canManage) return;
    const nextScale = state.db.settings.gradingScale.map((g, idx) => {
      const min = Math.max(0, Math.min(100, Number(container.querySelector(`[data-grade-min="${idx}"]`).value) || 0));
      const remark = container.querySelector(`[data-grade-rem="${idx}"]`).value.trim() || g.remark;
      return { grade: g.grade, min, remark };
    });
    state.db.settings.gradingScale = nextScale;
    persistDb();
    showToast('Grading scale updated', 'Results and report cards now reflect the updated thresholds.', 'success');
    emit('data');
  });

  const fileInput = container.querySelector('#input-import-json');
  fileInput?.addEventListener('change', async () => {
    const file = fileInput.files?.[0];
    fileInput.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const check = validateBackupPayload(parsed);
      if (!check.valid) {
        showToast('Invalid backup file', check.error, 'error', 5000);
        return;
      }
      const ok = await confirmDialog({
        title: 'Restore JSON backup?',
        message: `This will replace all current browser data with "${file.name}" (${parsed.students.length} students, ${parsed.classes.length} classes, ${(parsed.payments || []).length} payments).`,
        confirmText: 'Replace & Restore',
        danger: true,
      });
      if (ok) {
        replaceDatabase(parsed);
        showToast('Backup restored', `Loaded ${parsed.students.length} student records.`, 'success');
        renderSettings(container, ctx);
      }
    } catch {
      showToast('Import failed', 'Could not parse JSON. Ensure the file is a valid Vision Institute backup.', 'error', 5000);
    }
  });

  container.onclick = async (e) => {
    const tab = e.target.closest('[data-set-tab]')?.dataset.setTab;
    if (tab) { sv.tab = tab; renderSettings(container, ctx); return; }
    if (e.target.closest('#btn-export-json')) {
      const payload = JSON.stringify({ ...state.db, exportedAt: new Date().toISOString() }, null, 2);
      downloadFile(`vision-institute-backup-${todayISO()}.json`, payload, 'application/json;charset=utf-8');
      showToast('Backup exported', 'Saved JSON snapshot to your downloads folder.', 'success');
      return;
    }
    if (e.target.closest('#btn-import-json')) {
      fileInput?.click();
      return;
    }
    if (e.target.closest('#btn-reset-demo')) {
      const ok = await confirmDialog({
        title: 'Reset all demonstration data?',
        message: 'All custom students, payments, attendance entries, and settings in this browser will be replaced with the original sample dataset.',
        confirmText: 'Reset Sample Data',
        danger: true,
      });
      if (ok) {
        restoreSampleDatabase();
        showToast('Sample data restored', 'Dashboard reset to the original demonstration dataset.', 'info');
        renderSettings(container, ctx);
      }
    }
  };
}
