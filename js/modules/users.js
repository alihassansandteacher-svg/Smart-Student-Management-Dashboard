/* ==========================================================================
   User & Role Management Module
   Interface-level demonstration accounts and interactive RBAC matrix
   ========================================================================== */

import {
  avatarHtml,
  closeModal,
  confirmDialog,
  fieldHtml,
  openModal,
  readOnlyBanner,
  selectOptions,
  statusBadge,
} from '../components.js';
import { icon } from '../icons.js';
import { showToast } from '../notifications.js';
import { MODULE_KEYS, ROLES } from '../seed-data.js';
import {
  addRecord,
  can,
  deleteRecord,
  emit,
  loginUser,
  persistDb,
  state,
  updateRecord,
} from '../state.js';
import {
  applyFormErrors,
  esc,
  formatRelativeTime,
  getFormValues,
  isEmpty,
  isValidEmail,
} from '../validation.js';

const MODULE_LABELS = {
  dashboard: 'Dashboard',
  admissions: 'Reception & Admissions',
  students: 'Student Management',
  academics: 'Academic Management',
  attendance: 'Attendance Management',
  finance: 'Finance & Fee Management',
  exams: 'Exams & Results',
  employees: 'Employee Management',
  timetable: 'Timetable & Calendar',
  library: 'Library Management',
  communication: 'Communication',
  reports: 'Reports & Analytics',
  users: 'User & Role Management',
  settings: 'System Settings',
};

export function renderUsers(container, ctx) {
  const uv = state.viewState.users;
  const canManage = can('users', 'manage');

  const openUserModal = (existing = null) => {
    const isEdit = Boolean(existing);
    openModal({
      title: isEdit ? `Edit Demo User — ${existing.name}` : 'Add Demo User Account',
      subtitle: 'Accounts are local demonstration entries stored in LocalStorage.',
      size: 'sm',
      bodyHtml: `
        <form id="usr-form" novalidate>
          ${fieldHtml({ label: 'Full Name', name: 'name', required: true, inputHtml: `<input id="fld-name" name="name" class="form-input" value="${esc(existing?.name || '')}" />` })}
          ${fieldHtml({ label: 'Username', name: 'username', required: true, inputHtml: `<input id="fld-username" name="username" class="form-input" value="${esc(existing?.username || '')}" />` })}
          ${fieldHtml({ label: 'Email', name: 'email', required: true, inputHtml: `<input id="fld-email" name="email" type="email" class="form-input" value="${esc(existing?.email || '')}" />` })}
          ${fieldHtml({ label: 'Role', name: 'role', required: true, inputHtml: `<select id="fld-role" name="role" class="form-select">${selectOptions(ROLES, existing?.role || 'Teacher', null)}</select>` })}
          ${fieldHtml({ label: 'Status', name: 'status', inputHtml: `<select id="fld-status" name="status" class="form-select">${selectOptions(['Active', 'Inactive'], existing?.status || 'Active', null)}</select>` })}
        </form>
      `,
      footerHtml: `
        <button type="button" class="btn btn--outline" data-modal-close>Cancel</button>
        <button type="submit" form="usr-form" class="btn btn--primary">${isEdit ? 'Save Changes' : 'Create User'}</button>
      `,
      onMount(dialog) {
        dialog.querySelector('#usr-form').addEventListener('submit', (e) => {
          e.preventDefault();
          const v = getFormValues(e.target);
          const errors = {};
          if (isEmpty(v.name)) errors.name = 'Name is required.';
          if (isEmpty(v.username)) errors.username = 'Username is required.';
          if (!isValidEmail(v.email)) errors.email = 'Valid email required.';
          if (!applyFormErrors(e.target, errors)) return;
          if (isEdit) {
            updateRecord('users', existing.id, v);
            if (state.currentUser?.id === existing.id) state.currentUser = { ...state.currentUser, ...v };
          } else {
            addRecord('users', { ...v, demoPasswordHint: 'demo1234', lastLogin: null });
          }
          showToast(isEdit ? 'User updated' : 'Demo user added', v.name, 'success');
          closeModal();
          emit('auth');
          renderUsers(container, ctx);
        });
      },
    });
  };

  let bodyHtml = '';
  if (uv.tab === 'accounts') {
    bodyHtml = `
      <div class="card card--flush">
        <div class="table-responsive">
          <table class="data-table">
            <thead><tr><th>User</th><th>Username</th><th>Role</th><th>Status</th><th>Last Active</th><th class="col-right">Actions</th></tr></thead>
            <tbody>
              ${state.db.users
                .map((u) => {
                  const isSelf = state.currentUser?.id === u.id;
                  return `
                    <tr>
                      <td>
                        <div class="person-cell">
                          ${avatarHtml(u.name, 'sm')}
                          <div class="person-cell-info">
                            <span class="person-cell-name">${esc(u.name)}${isSelf ? ' <span style="color:var(--color-primary);font-size:11.5px;">(You)</span>' : ''}</span>
                            <span class="person-cell-sub">${esc(u.email)}</span>
                          </div>
                        </div>
                      </td>
                      <td class="mono-id">${esc(u.username)}</td>
                      <td>${statusBadge('Converted').replace('Converted', esc(u.role))}</td>
                      <td>${statusBadge(u.status)}</td>
                      <td class="num">${u.lastLogin ? esc(formatRelativeTime(u.lastLogin)) : 'Never'}</td>
                      <td class="col-right">
                        <div class="row-actions">
                          ${!isSelf && u.status === 'Active' ? `<button type="button" class="btn btn--secondary btn--sm" data-usr-switch="${esc(u.id)}">Switch Role</button>` : ''}
                          ${
                            canManage
                              ? `
                            <button type="button" class="icon-btn icon-btn--ghost" data-usr-edit="${esc(u.id)}" aria-label="Edit">${icon('edit', 16)}</button>
                            ${!isSelf ? `<button type="button" class="icon-btn icon-btn--ghost icon-btn--danger" data-usr-del="${esc(u.id)}" aria-label="Delete">${icon('trash', 16)}</button>` : ''}
                          `
                              : ''
                          }
                        </div>
                      </td>
                    </tr>`;
                })
                .join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  } else {
    bodyHtml = `
      <div class="card card--flush">
        <div class="card-header card-header--bordered">
          <div>
            <h2 class="card-title">Frontend Role Permissions Matrix</h2>
            <p class="card-subtitle">Checkboxes control View (V) and Manage (M) access in the browser UI. Super Administrator always retains full access.</p>
          </div>
        </div>
        <div class="table-responsive">
          <table class="data-table">
            <thead>
              <tr>
                <th>Module</th>
                ${ROLES.map((r) => `<th class="col-center">${esc(r.replace('Administrator', 'Admin'))}</th>`).join('')}
              </tr>
            </thead>
            <tbody>
              ${MODULE_KEYS.map(
                (mod) => `
                <tr>
                  <td><strong>${esc(MODULE_LABELS[mod] || mod)}</strong></td>
                  ${ROLES.map((role) => {
                    const isSuper = role === 'Super Administrator';
                    const p = state.db.permissions?.[role]?.[mod] || { view: false, manage: false };
                    return `
                      <td class="col-center">
                        <div style="display:inline-flex;gap:10px;font-size:12px;">
                          <label class="checkbox-label" title="View ${esc(MODULE_LABELS[mod])}">
                            <input type="checkbox" data-perm-role="${esc(role)}" data-perm-mod="${mod}" data-perm-act="view" ${isSuper || p.view ? 'checked' : ''} ${isSuper || !canManage ? 'disabled' : ''} />V
                          </label>
                          <label class="checkbox-label" title="Manage ${esc(MODULE_LABELS[mod])}">
                            <input type="checkbox" data-perm-role="${esc(role)}" data-perm-mod="${mod}" data-perm-act="manage" ${isSuper || p.manage ? 'checked' : ''} ${isSuper || !canManage ? 'disabled' : ''} />M
                          </label>
                        </div>
                      </td>`;
                  }).join('')}
                </tr>`
              ).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  container.innerHTML = `
    <div class="page-header">
      <div class="page-header-text">
        <h1 class="page-heading">User &amp; Role Management</h1>
        <p class="page-subtitle">Manage demonstration user accounts and preview interface-level role permissions.</p>
      </div>
      <div class="page-actions">
        <button type="button" class="btn btn--primary" data-usr-add ${canManage ? '' : 'disabled'}>${icon('plus', 16)} Add Demo User</button>
      </div>
    </div>

    <div class="form-alert form-alert--warning mb-20">
      <strong>Frontend Demonstration Only:</strong> Permissions here are simulated in the browser interface and do not provide secure server-enforced authentication or authorization.
    </div>

    ${canManage ? '' : readOnlyBanner('User & Role Management')}

    <div class="tabs-bar">
      <button type="button" class="tab-btn${uv.tab === 'accounts' ? ' is-active' : ''}" data-usr-tab="accounts">Demo Accounts (${state.db.users.length})</button>
      <button type="button" class="tab-btn${uv.tab === 'matrix' ? ' is-active' : ''}" data-usr-tab="matrix">Role Permissions Matrix</button>
    </div>

    ${bodyHtml}
  `;

  container.querySelectorAll('[data-perm-role]').forEach((cb) => {
    cb.addEventListener('change', () => {
      const { permRole, permMod, permAct } = cb.dataset;
      if (!state.db.permissions[permRole]) state.db.permissions[permRole] = {};
      if (!state.db.permissions[permRole][permMod]) state.db.permissions[permRole][permMod] = { view: false, manage: false };
      state.db.permissions[permRole][permMod][permAct] = cb.checked;
      if (permAct === 'manage' && cb.checked) state.db.permissions[permRole][permMod].view = true;
      if (permAct === 'view' && !cb.checked) state.db.permissions[permRole][permMod].manage = false;
      persistDb();
      emit('auth');
      renderUsers(container, ctx);
    });
  });

  container.onclick = async (e) => {
    const tab = e.target.closest('[data-usr-tab]')?.dataset.usrTab;
    if (tab) { uv.tab = tab; renderUsers(container, ctx); return; }
    if (e.target.closest('[data-usr-add]')) return openUserModal(null);
    const swId = e.target.closest('[data-usr-switch]')?.dataset.usrSwitch;
    if (swId) {
      const u = state.db.users.find((x) => x.id === swId);
      if (u) {
        loginUser(u, false);
        showToast('Switched demo user', `Now viewing as ${u.name} (${u.role}).`, 'info');
        ctx.navigate('dashboard');
      }
      return;
    }
    const eid = e.target.closest('[data-usr-edit]')?.dataset.usrEdit;
    if (eid) return openUserModal(state.db.users.find((x) => x.id === eid));
    const did = e.target.closest('[data-usr-del]')?.dataset.usrDel;
    if (did) {
      const u = state.db.users.find((x) => x.id === did);
      const ok = await confirmDialog({ title: `Delete "${u.name}"?`, message: 'Remove this local demo account?', confirmText: 'Delete' });
      if (ok) {
        deleteRecord('users', did);
        showToast('User removed', u.name, 'warning');
        renderUsers(container, ctx);
      }
    }
  };
}
