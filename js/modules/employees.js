/* ==========================================================================
   Employee Management Module
   Teachers, Staff Members, and combined Employee Records with full CRUD
   ========================================================================== */

import {
  avatarHtml,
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
  logActivity,
  state,
  updateRecord,
} from '../state.js';
import {
  applyFormErrors,
  esc,
  formatCurrency,
  formatDate,
  getFormValues,
  isEmpty,
  isPositiveNumber,
  isValidEmail,
  isValidPhone,
  nextCode,
  todayISO,
} from '../validation.js';

export function renderEmployees(container, subRoute, ctx) {
  const mode = subRoute || 'records';
  const f = state.viewState.employees;
  const canManage = can('employees', 'manage');
  const s = state.db.settings;
  const fixedType = mode === 'teachers' ? 'Teacher' : mode === 'staff' ? 'Staff' : '';
  const q = f.search.trim().toLowerCase();

  const depts = [...new Set(state.db.employees.map((e) => e.department).filter(Boolean))].sort();

  const list = state.db.employees.filter((emp) => {
    if (fixedType && emp.type !== fixedType) return false;
    if (!fixedType && f.type && emp.type !== f.type) return false;
    if (f.department && emp.department !== f.department) return false;
    if (f.status && emp.status !== f.status) return false;
    if (q) {
      const hay = `${emp.employeeId} ${emp.fullName} ${emp.designation} ${emp.department} ${emp.email} ${emp.contact}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const heading = mode === 'teachers' ? 'Teachers' : mode === 'staff' ? 'Staff Members' : 'Employee Records';
  const subtitle = mode === 'teachers'
    ? 'Manage teaching faculty, departments, and subject assignments.'
    : mode === 'staff'
      ? 'Manage administrative, accounts, library, and support staff.'
      : 'Complete directory of Vision Institute teachers and staff members.';

  const openEmpModal = (existing = null) => {
    const isEdit = Boolean(existing);
    const defaultId = isEdit ? existing.employeeId : nextCode(state.db.employees, 'employeeId', 'EMP-', 3);
    openModal({
      title: isEdit ? `Edit Employee — ${existing.fullName}` : `Add ${fixedType || 'Employee'}`,
      bodyHtml: `
        <form id="emp-form" novalidate>
          <div class="form-grid">
            ${fieldHtml({ label: 'Full Name', name: 'fullName', required: true, inputHtml: `<input id="fld-fullName" name="fullName" class="form-input" value="${esc(existing?.fullName || '')}" />` })}
            ${fieldHtml({ label: 'Employee ID', name: 'employeeId', required: true, inputHtml: `<input id="fld-employeeId" name="employeeId" class="form-input mono-id" value="${esc(defaultId)}" />` })}
            ${fieldHtml({ label: 'Category', name: 'type', required: true, inputHtml: `<select id="fld-type" name="type" class="form-select">${selectOptions(['Teacher', 'Staff'], existing?.type || fixedType || 'Teacher', null)}</select>` })}
            ${fieldHtml({ label: 'Designation', name: 'designation', required: true, inputHtml: `<input id="fld-designation" name="designation" class="form-input" placeholder="e.g. Lecturer" value="${esc(existing?.designation || '')}" />` })}
            ${fieldHtml({ label: 'Department', name: 'department', required: true, inputHtml: `<input id="fld-department" name="department" class="form-input" placeholder="e.g. Computer Science" value="${esc(existing?.department || '')}" />` })}
            ${fieldHtml({ label: 'Qualification', name: 'qualification', inputHtml: `<input id="fld-qualification" name="qualification" class="form-input" placeholder="e.g. M.Phil" value="${esc(existing?.qualification || '')}" />` })}
            ${fieldHtml({ label: 'Email', name: 'email', required: true, inputHtml: `<input id="fld-email" name="email" type="email" class="form-input" value="${esc(existing?.email || '')}" />` })}
            ${fieldHtml({ label: 'Contact Number', name: 'contact', required: true, inputHtml: `<input id="fld-contact" name="contact" class="form-input" value="${esc(existing?.contact || '')}" />` })}
            ${fieldHtml({ label: 'Joining Date', name: 'joiningDate', required: true, inputHtml: `<input id="fld-joiningDate" name="joiningDate" type="date" class="form-input" value="${esc(existing?.joiningDate || todayISO())}" />` })}
            ${fieldHtml({ label: `Monthly Salary (${esc(s.currency)}, sample)`, name: 'salary', inputHtml: `<input id="fld-salary" name="salary" type="number" min="0" class="form-input num" value="${esc(existing?.salary ?? 60000)}" />` })}
            ${fieldHtml({ label: 'Employment Status', name: 'status', inputHtml: `<select id="fld-status" name="status" class="form-select">${selectOptions(['Active', 'On Leave', 'Inactive'], existing?.status || 'Active', null)}</select>` })}
          </div>
        </form>
      `,
      footerHtml: `
        <button type="button" class="btn btn--outline" data-modal-close>Cancel</button>
        <button type="submit" form="emp-form" class="btn btn--primary">${isEdit ? 'Save Changes' : 'Save Employee'}</button>
      `,
      onMount(dialog) {
        dialog.querySelector('#emp-form').addEventListener('submit', (e) => {
          e.preventDefault();
          const v = getFormValues(e.target);
          const errors = {};
          if (isEmpty(v.fullName)) errors.fullName = 'Full name is required.';
          if (isEmpty(v.employeeId)) errors.employeeId = 'Employee ID is required.';
          else {
            const dup = state.db.employees.find((x) => x.employeeId.toLowerCase() === v.employeeId.toLowerCase() && (!isEdit || x.id !== existing.id));
            if (dup) errors.employeeId = 'Employee ID already exists.';
          }
          if (isEmpty(v.designation)) errors.designation = 'Designation is required.';
          if (isEmpty(v.department)) errors.department = 'Department is required.';
          if (!isValidEmail(v.email)) errors.email = 'Enter a valid email.';
          if (!isValidPhone(v.contact)) errors.contact = 'Enter a valid phone number.';
          if (isEmpty(v.joiningDate)) errors.joiningDate = 'Joining date is required.';
          if (!isEmpty(v.salary) && !isPositiveNumber(v.salary)) errors.salary = 'Invalid salary.';
          if (!applyFormErrors(e.target, errors)) return;

          const payload = { ...v, salary: Number(v.salary || 0) };
          if (isEdit) {
            updateRecord('employees', existing.id, payload);
            showToast('Employee updated', v.fullName, 'success');
          } else {
            addRecord('employees', payload);
            logActivity('Employee', `Added ${v.type.toLowerCase()}: ${v.fullName}`, `${v.employeeId} · ${v.department}`, `employees/${mode}`);
            showToast('Employee added', v.fullName, 'success');
          }
          closeModal();
          emit('data');
          renderEmployees(container, mode, ctx);
        });
      },
    });
  };

  const openEmpProfile = (emp) => {
    const subjects = state.db.subjects.filter((sub) => sub.teacherId === emp.id);
    const att = state.db.staffAttendance.filter((a) => a.employeeId === emp.id);
    const present = att.filter((a) => a.status === 'Present' || a.status === 'Late').length;
    openModal({
      title: emp.fullName,
      subtitle: `${emp.employeeId} · ${emp.designation} · ${emp.department}`,
      bodyHtml: `
        <dl class="detail-grid detail-grid--2 mb-20">
          <div class="detail-item"><dt>Category</dt><dd>${esc(emp.type)}</dd></div>
          <div class="detail-item"><dt>Status</dt><dd>${statusBadge(emp.status)}</dd></div>
          <div class="detail-item"><dt>Email</dt><dd>${esc(emp.email)}</dd></div>
          <div class="detail-item"><dt>Contact</dt><dd class="num">${esc(emp.contact)}</dd></div>
          <div class="detail-item"><dt>Joining Date</dt><dd class="num">${esc(formatDate(emp.joiningDate))}</dd></div>
          <div class="detail-item"><dt>Qualification</dt><dd>${esc(emp.qualification || '—')}</dd></div>
          <div class="detail-item"><dt>Sample Salary</dt><dd class="num">${esc(formatCurrency(emp.salary || 0, s))} / mo</dd></div>
          <div class="detail-item"><dt>Attendance Recorded</dt><dd class="num">${present} / ${att.length} days present</dd></div>
        </dl>
        ${
          subjects.length
            ? `<div class="section-divider"></div>
               <h3 class="card-title mb-16">Assigned Subjects</h3>
               <p style="font-size:13.5px;color:var(--color-text-secondary);">${subjects.map((sub) => `${esc(sub.name)} (${esc(sub.code)})`).join(' &middot; ')}</p>`
            : ''
        }
      `,
      footerHtml: `<button type="button" class="btn btn--outline" data-modal-close>Close</button>`,
    });
  };

  container.innerHTML = `
    <div class="page-header">
      <div class="page-header-text">
        <h1 class="page-heading">${esc(heading)} <span class="page-heading-count num">${list.length} records</span></h1>
        <p class="page-subtitle">${esc(subtitle)}</p>
      </div>
      <div class="page-actions">
        <button type="button" class="btn btn--primary" data-emp-add ${canManage ? '' : 'disabled'}>${icon('plus', 16)} Add ${fixedType || 'Employee'}</button>
      </div>
    </div>

    ${canManage ? '' : readOnlyBanner('Employee Management')}

    <div class="card card--flush">
      <div class="toolbar">
        <div class="toolbar-search">
          <span class="toolbar-search-icon">${icon('search', 16)}</span>
          <input id="emp-search" class="form-input" style="height:40px;" placeholder="Search name, ID, designation, or department..." value="${esc(f.search)}" />
        </div>
        <div class="toolbar-filters">
          ${!fixedType ? `<select class="form-select" data-emp-filter="type">${selectOptions(['Teacher', 'Staff'], f.type, 'All Categories')}</select>` : ''}
          <select class="form-select" data-emp-filter="department">${selectOptions(depts, f.department, 'All Departments')}</select>
          <select class="form-select" data-emp-filter="status">${selectOptions(['Active', 'On Leave', 'Inactive'], f.status, 'All Statuses')}</select>
        </div>
      </div>

      ${
        list.length === 0
          ? emptyState({ iconName: 'employees', title: 'No employees match', message: 'Adjust your filters or add a new team member.' })
          : `<div class="table-responsive">
              <table class="data-table">
                <thead><tr><th>Employee ID</th><th>Full Name</th><th>Designation / Dept</th><th>Contact</th><th>Joining Date</th><th>Status</th><th class="col-right">Actions</th></tr></thead>
                <tbody>
                  ${list
                    .map(
                      (emp) => `
                    <tr>
                      <td class="mono-id">${esc(emp.employeeId)}</td>
                      <td>
                        <div class="person-cell">
                          ${avatarHtml(emp.fullName, 'sm')}
                          <div class="person-cell-info">
                            <button type="button" class="person-cell-link" data-emp-view="${esc(emp.id)}">${esc(emp.fullName)}</button>
                            <span class="person-cell-sub">${esc(emp.email)}</span>
                          </div>
                        </div>
                      </td>
                      <td>${esc(emp.designation)}<div class="person-cell-sub">${esc(emp.department)}</div></td>
                      <td class="num">${esc(emp.contact)}</td>
                      <td class="num">${esc(formatDate(emp.joiningDate))}</td>
                      <td>${statusBadge(emp.status)}</td>
                      <td class="col-right">
                        <div class="row-actions">
                          <button type="button" class="icon-btn icon-btn--ghost" data-emp-view="${esc(emp.id)}" aria-label="View">${icon('eye', 16)}</button>
                          ${
                            canManage
                              ? `
                            <button type="button" class="icon-btn icon-btn--ghost" data-emp-edit="${esc(emp.id)}" aria-label="Edit">${icon('edit', 16)}</button>
                            <button type="button" class="icon-btn icon-btn--ghost icon-btn--danger" data-emp-del="${esc(emp.id)}" aria-label="Delete">${icon('trash', 16)}</button>
                          `
                              : ''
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

  container.querySelector('#emp-search').addEventListener('input', (e) => {
    f.search = e.target.value;
    const pos = e.target.selectionStart;
    renderEmployees(container, mode, ctx);
    const ni = container.querySelector('#emp-search');
    if (ni) { ni.focus(); ni.setSelectionRange(pos, pos); }
  });
  container.querySelectorAll('[data-emp-filter]').forEach((sel) => {
    sel.addEventListener('change', (e) => { f[sel.dataset.empFilter] = e.target.value; renderEmployees(container, mode, ctx); });
  });

  container.onclick = async (e) => {
    if (e.target.closest('[data-emp-add]')) return openEmpModal(null);
    const vid = e.target.closest('[data-emp-view]')?.dataset.empView;
    if (vid) return openEmpProfile(state.db.employees.find((x) => x.id === vid));
    const eid = e.target.closest('[data-emp-edit]')?.dataset.empEdit;
    if (eid) return openEmpModal(state.db.employees.find((x) => x.id === eid));
    const did = e.target.closest('[data-emp-del]')?.dataset.empDel;
    if (did) {
      const emp = state.db.employees.find((x) => x.id === did);
      const ok = await confirmDialog({ title: `Delete ${emp.fullName}?`, message: `Remove employee ${emp.employeeId} from records?`, confirmText: 'Delete' });
      if (ok) {
        deleteRecord('employees', did);
        showToast('Employee deleted', emp.fullName, 'warning');
        emit('data');
        renderEmployees(container, mode, ctx);
      }
    }
  };
}
