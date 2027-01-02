/* ==========================================================================
   Reception & Admissions Module
   New Admission, Admission Applications (with Convert to Student), Inquiries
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
  getClassName,
  getCourseName,
  getSectionName,
  logActivity,
  pushNotification,
  state,
  updateRecord,
} from '../state.js';
import {
  applyFormErrors,
  clearFormErrors,
  esc,
  formatDate,
  getFormValues,
  isEmpty,
  isValidEmail,
  isValidPhone,
  nextCode,
  offsetDateISO,
  todayISO,
} from '../validation.js';

function admissionFormFields(a) {
  const sections = state.db.sections.filter((sec) => !a.classId || sec.classId === a.classId);
  return `
    <div class="form-section">
      <h3 class="form-section-title">Applicant Information</h3>
      <div class="form-grid">
        ${fieldHtml({ label: 'Applicant Full Name', name: 'fullName', required: true, inputHtml: `<input id="fld-fullName" name="fullName" class="form-input" placeholder="e.g. Rayyan Kashif" value="${esc(a.fullName || '')}" />` })}
        ${fieldHtml({ label: 'Date of Birth', name: 'dob', required: true, inputHtml: `<input id="fld-dob" name="dob" type="date" class="form-input" value="${esc(a.dob || '')}" />` })}
        ${fieldHtml({ label: 'Gender', name: 'gender', required: true, inputHtml: `<select id="fld-gender" name="gender" class="form-select">${selectOptions(['Male', 'Female', 'Other'], a.gender || 'Male', null)}</select>` })}
        ${fieldHtml({ label: 'Email Address', name: 'email', required: true, inputHtml: `<input id="fld-email" name="email" type="email" class="form-input" placeholder="applicant@example.edu" value="${esc(a.email || '')}" />` })}
        ${fieldHtml({ label: 'Contact Number', name: 'contact', required: true, inputHtml: `<input id="fld-contact" name="contact" type="tel" class="form-input" placeholder="+92 300 0000000" value="${esc(a.contact || '')}" />` })}
        ${fieldHtml({ label: 'Previous School / College', name: 'previousSchool', inputHtml: `<input id="fld-previousSchool" name="previousSchool" class="form-input" placeholder="Institution name" value="${esc(a.previousSchool || '')}" />` })}
      </div>
    </div>

    <div class="form-section">
      <h3 class="form-section-title">Guardian Details</h3>
      <div class="form-grid form-grid--3">
        ${fieldHtml({ label: 'Guardian Name', name: 'guardianName', required: true, inputHtml: `<input id="fld-guardianName" name="guardianName" class="form-input" value="${esc(a.guardianName || '')}" />` })}
        ${fieldHtml({ label: 'Guardian Contact', name: 'guardianContact', required: true, inputHtml: `<input id="fld-guardianContact" name="guardianContact" type="tel" class="form-input" value="${esc(a.guardianContact || '')}" />` })}
        ${fieldHtml({ label: 'Relationship', name: 'relationship', inputHtml: `<select id="fld-relationship" name="relationship" class="form-select">${selectOptions(['Father', 'Mother', 'Brother', 'Sister', 'Uncle', 'Guardian'], a.relationship || 'Father', null)}</select>` })}
      </div>
    </div>

    <div class="form-section">
      <h3 class="form-section-title">Desired Program</h3>
      <div class="form-grid form-grid--3">
        ${fieldHtml({ label: 'Class', name: 'classId', required: true, inputHtml: `<select id="fld-classId" name="classId" class="form-select">${selectOptions(state.db.classes, a.classId || '', 'Select class')}</select>` })}
        ${fieldHtml({ label: 'Course', name: 'courseId', required: true, inputHtml: `<select id="fld-courseId" name="courseId" class="form-select">${selectOptions(state.db.courses, a.courseId || '', 'Select course')}</select>` })}
        ${fieldHtml({ label: 'Preferred Section', name: 'sectionId', required: true, inputHtml: `<select id="fld-sectionId" name="sectionId" class="form-select">${selectOptions(sections, a.sectionId || '', 'Select section')}</select>` })}
        ${fieldHtml({ label: 'Application Notes', name: 'notes', full: true, inputHtml: `<textarea id="fld-notes" name="notes" class="form-textarea" placeholder="Transcript remarks, scholarship request, or interview notes...">${esc(a.notes || '')}</textarea>` })}
      </div>
    </div>
  `;
}

function validateAdmission(v) {
  const errors = {};
  if (isEmpty(v.fullName)) errors.fullName = 'Applicant name is required.';
  if (isEmpty(v.dob)) errors.dob = 'Date of birth is required.';
  if (!isValidEmail(v.email)) errors.email = 'Enter a valid email address.';
  if (!isValidPhone(v.contact)) errors.contact = 'Enter a valid contact number.';
  if (isEmpty(v.guardianName)) errors.guardianName = 'Guardian name is required.';
  if (!isValidPhone(v.guardianContact)) errors.guardianContact = 'Enter a valid guardian contact.';
  if (isEmpty(v.classId)) errors.classId = 'Select a class.';
  if (isEmpty(v.courseId)) errors.courseId = 'Select a course.';
  if (isEmpty(v.sectionId)) errors.sectionId = 'Select a section.';
  return errors;
}

function renderNewAdmission(container, ctx) {
  const canManage = can('admissions', 'manage');
  const prefill = ctx.routeParams?.prefill || {
    classId: state.db.classes[0]?.id || '',
    courseId: state.db.courses[0]?.id || '',
  };

  container.innerHTML = `
    <div class="page-header">
      <div class="page-header-text">
        <h1 class="page-heading">New Admission Application</h1>
        <p class="page-subtitle">Applications stay separate from confirmed student records until reviewed and approved.</p>
      </div>
      <div class="page-actions">
        <button type="button" class="btn btn--outline" data-nav="admissions/applications">View Applications</button>
      </div>
    </div>

    ${canManage ? '' : readOnlyBanner('Admissions')}

    <div class="card">
      <form id="new-admission-form" novalidate>
        ${admissionFormFields(prefill)}
        <div class="form-actions">
          <button type="button" class="btn btn--ghost" id="btn-adm-reset">Reset Form</button>
          <button type="submit" class="btn btn--primary" ${canManage ? '' : 'disabled'}>${icon('check', 16)} Submit Application</button>
        </div>
      </form>
    </div>
  `;

  const form = container.querySelector('#new-admission-form');
  const classSel = form.querySelector('#fld-classId');
  const secSel = form.querySelector('#fld-sectionId');
  classSel.addEventListener('change', () => {
    const list = state.db.sections.filter((s) => !classSel.value || s.classId === classSel.value);
    secSel.innerHTML = selectOptions(list, list[0]?.id || '', 'Select section');
  });

  container.querySelector('#btn-adm-reset').addEventListener('click', () => {
    form.reset();
    clearFormErrors(form);
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!canManage) return;
    const v = getFormValues(form);
    if (!applyFormErrors(form, validateAdmission(v))) return;

    const year = new Date().getFullYear();
    const appNo = nextCode(state.db.admissions, 'applicationNo', `APP-${year}-`, 3);
    const created = addRecord('admissions', {
      ...v,
      applicationNo: appNo,
      appliedDate: todayISO(),
      status: 'New',
      convertedStudentId: null,
    });
    logActivity('Admission', `New application submitted: ${created.fullName}`, `${appNo} · ${getClassName(created.classId)}`, 'admissions/applications');
    pushNotification('New admission application', `${created.fullName} applied for ${getCourseName(created.courseId)}.`, 'admissions/applications');
    showToast('Application submitted', `${appNo} for ${created.fullName} is queued for review.`, 'success');
    ctx.navigate('admissions/applications');
  });
}

function renderApplications(container, ctx) {
  const canManage = can('admissions', 'manage');
  const f = state.viewState.admissions;
  const q = f.search.trim().toLowerCase();

  const apps = state.db.admissions.filter((a) => {
    if (f.status && a.status !== f.status) return false;
    if (f.classId && a.classId !== f.classId) return false;
    if (q) {
      const hay = `${a.applicationNo} ${a.fullName} ${a.email} ${a.contact} ${getCourseName(a.courseId)}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const countBy = (st) => state.db.admissions.filter((a) => a.status === st).length;

  const convertToStudent = async (app) => {
    if (app.convertedStudentId) {
      showToast('Already converted', 'This application is already linked to a student record.', 'info');
      return;
    }
    const ok = await confirmDialog({
      title: `Convert ${app.fullName} to Student?`,
      message: `A new confirmed student record will be created for ${getClassName(app.classId)} (${getCourseName(app.courseId)}) with an automatically assigned Student ID.`,
      confirmText: 'Convert & Enroll',
      danger: false,
    });
    if (!ok) return;

    const year = new Date().getFullYear();
    const studentId = nextCode(state.db.students, 'studentId', `VIS-${year}-`, 3);
    const matchedFee = state.db.feeStructures.find((fs) => fs.courseId === app.courseId) || state.db.feeStructures[0];

    const stu = addRecord('students', {
      studentId,
      fullName: app.fullName,
      dob: app.dob,
      gender: app.gender,
      email: app.email,
      contact: app.contact,
      address: '',
      guardianName: app.guardianName,
      guardianContact: app.guardianContact,
      relationship: app.relationship || 'Father',
      classId: app.classId,
      courseId: app.courseId,
      sectionId: app.sectionId,
      categoryId: state.db.studentCategories[0]?.id || '',
      admissionDate: todayISO(),
      status: 'Active',
      feeStructureId: matchedFee?.id || '',
      monthlyFee: matchedFee?.monthlyFee || 10000,
      feeStatus: 'Pending',
    });

    updateRecord('admissions', app.id, { convertedStudentId: stu.id, status: 'Approved' });
    logActivity('Admission', `Converted application to student: ${stu.fullName}`, `${app.applicationNo} -> ${stu.studentId}`, 'students/profiles');
    showToast('Converted to student', `${stu.fullName} is now enrolled as ${stu.studentId}.`, 'success');
    emit('data');
    renderApplications(container, ctx);
  };

  container.innerHTML = `
    <div class="page-header">
      <div class="page-header-text">
        <h1 class="page-heading">Admission Applications</h1>
        <p class="page-subtitle">Review incoming applications, update statuses, and convert approved candidates into students.</p>
      </div>
      <div class="page-actions">
        <button type="button" class="btn btn--primary" data-nav="admissions/new" ${canManage ? '' : 'disabled'}>${icon('plus', 16)} New Application</button>
      </div>
    </div>

    ${canManage ? '' : readOnlyBanner('Admission Applications')}

    <div class="summary-strip">
      <div class="summary-tile"><span class="summary-tile-label">Total Applications</span><span class="summary-tile-value">${state.db.admissions.length}</span></div>
      <div class="summary-tile"><span class="summary-tile-label">New</span><span class="summary-tile-value">${countBy('New')}</span></div>
      <div class="summary-tile"><span class="summary-tile-label">Under Review</span><span class="summary-tile-value">${countBy('Under Review')}</span></div>
      <div class="summary-tile"><span class="summary-tile-label">Approved</span><span class="summary-tile-value">${countBy('Approved')}</span></div>
    </div>

    <div class="card card--flush">
      <div class="toolbar">
        <div class="toolbar-search">
          <span class="toolbar-search-icon">${icon('search', 16)}</span>
          <input id="adm-search" class="form-input" style="height:40px;" placeholder="Search applicant name, number, or email..." value="${esc(f.search)}" />
        </div>
        <div class="toolbar-filters">
          <select class="form-select" data-adm-filter="status">${selectOptions(['New', 'Under Review', 'Approved', 'Rejected'], f.status, 'All Statuses')}</select>
          <select class="form-select" data-adm-filter="classId">${selectOptions(state.db.classes, f.classId, 'All Classes')}</select>
        </div>
      </div>
      ${
        apps.length === 0
          ? emptyState({ iconName: 'admissions', title: 'No applications found', message: 'Create a new admission application or adjust your filters.' })
          : `<div class="table-responsive">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>Application No</th>
                    <th>Applicant</th>
                    <th>Class / Course</th>
                    <th>Applied</th>
                    <th>Status</th>
                    <th class="col-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  ${apps
                    .map(
                      (a) => `
                    <tr>
                      <td class="mono-id">${esc(a.applicationNo)}</td>
                      <td>
                        <div class="person-cell-info">
                          <span class="person-cell-name">${esc(a.fullName)}</span>
                          <span class="person-cell-sub">${esc(a.contact)} &middot; ${esc(a.email)}</span>
                        </div>
                      </td>
                      <td>
                        <div class="person-cell-info">
                          <span>${esc(getClassName(a.classId))}</span>
                          <span class="person-cell-sub">${esc(getCourseName(a.courseId))}</span>
                        </div>
                      </td>
                      <td class="num">${esc(formatDate(a.appliedDate))}</td>
                      <td>
                        ${a.convertedStudentId ? statusBadge('Converted') : statusBadge(a.status)}
                      </td>
                      <td class="col-right">
                        <div class="row-actions">
                          <button type="button" class="icon-btn icon-btn--ghost" data-adm-view="${esc(a.id)}" title="View Details" aria-label="View ${esc(a.fullName)}">${icon('eye', 16)}</button>
                          ${
                            canManage
                              ? `
                            ${!a.convertedStudentId && a.status === 'Approved' ? `<button type="button" class="btn btn--success-soft btn--sm" data-adm-convert="${esc(a.id)}">Convert</button>` : ''}
                            <button type="button" class="icon-btn icon-btn--ghost" data-adm-edit="${esc(a.id)}" title="Edit" aria-label="Edit ${esc(a.fullName)}">${icon('edit', 16)}</button>
                            <button type="button" class="icon-btn icon-btn--ghost icon-btn--danger" data-adm-del="${esc(a.id)}" title="Delete" aria-label="Delete ${esc(a.fullName)}">${icon('trash', 16)}</button>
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

  container.querySelector('#adm-search').addEventListener('input', (e) => {
    f.search = e.target.value;
    const pos = e.target.selectionStart;
    renderApplications(container, ctx);
    const ni = container.querySelector('#adm-search');
    if (ni) { ni.focus(); ni.setSelectionRange(pos, pos); }
  });

  container.querySelectorAll('[data-adm-filter]').forEach((sel) => {
    sel.addEventListener('change', (e) => {
      f[sel.dataset.admFilter] = e.target.value;
      renderApplications(container, ctx);
    });
  });

  container.onclick = async (e) => {
    const viewId = e.target.closest('[data-adm-view]')?.dataset.admView;
    if (viewId) {
      const a = state.db.admissions.find((x) => x.id === viewId);
      if (!a) return;
      openModal({
        title: `${a.fullName} — ${a.applicationNo}`,
        subtitle: `Applied on ${formatDate(a.appliedDate)}`,
        bodyHtml: `
          <dl class="detail-grid detail-grid--2 mb-20">
            <div class="detail-item"><dt>Status</dt><dd>${a.convertedStudentId ? statusBadge('Converted') : statusBadge(a.status)}</dd></div>
            <div class="detail-item"><dt>Class / Section</dt><dd>${esc(getClassName(a.classId))} / ${esc(getSectionName(a.sectionId))}</dd></div>
            <div class="detail-item"><dt>Course</dt><dd>${esc(getCourseName(a.courseId))}</dd></div>
            <div class="detail-item"><dt>Previous School</dt><dd>${esc(a.previousSchool || '—')}</dd></div>
            <div class="detail-item"><dt>Email</dt><dd>${esc(a.email)}</dd></div>
            <div class="detail-item"><dt>Contact</dt><dd>${esc(a.contact)}</dd></div>
            <div class="detail-item"><dt>Guardian</dt><dd>${esc(a.guardianName)} (${esc(a.relationship || 'Guardian')})</dd></div>
            <div class="detail-item"><dt>Guardian Contact</dt><dd>${esc(a.guardianContact)}</dd></div>
          </dl>
          <div class="detail-item mb-20"><dt>Notes</dt><dd style="color:var(--color-text-secondary);">${esc(a.notes || 'No notes recorded.')}</dd></div>
          ${
            canManage && !a.convertedStudentId
              ? `<div class="form-field">
                  <label class="form-label" for="adm-status-change">Update Application Status</label>
                  <select id="adm-status-change" class="form-select">${selectOptions(['New', 'Under Review', 'Approved', 'Rejected'], a.status, null)}</select>
                </div>`
              : ''
          }
        `,
        footerHtml: `
          <button type="button" class="btn btn--outline" data-modal-close>Close</button>
          ${canManage && !a.convertedStudentId ? `<button type="button" class="btn btn--primary" id="btn-save-adm-status">Save Status</button>` : ''}
        `,
        onMount(dialog) {
          const btn = dialog.querySelector('#btn-save-adm-status');
          if (btn) {
            btn.addEventListener('click', () => {
              const nextStatus = dialog.querySelector('#adm-status-change').value;
              updateRecord('admissions', a.id, { status: nextStatus });
              logActivity('Admission', `Application ${nextStatus.toLowerCase()}: ${a.fullName}`, a.applicationNo, 'admissions/applications');
              showToast('Status updated', `${a.applicationNo} is now ${nextStatus}.`, 'success');
              closeModal();
              emit('data');
              renderApplications(container, ctx);
            });
          }
        },
      });
      return;
    }

    const editId = e.target.closest('[data-adm-edit]')?.dataset.admEdit;
    if (editId) {
      const a = state.db.admissions.find((x) => x.id === editId);
      if (!a) return;
      openModal({
        title: `Edit Application — ${a.applicationNo}`,
        size: 'lg',
        bodyHtml: `<form id="edit-adm-form" novalidate>${admissionFormFields(a)}</form>`,
        footerHtml: `
          <button type="button" class="btn btn--outline" data-modal-close>Cancel</button>
          <button type="submit" form="edit-adm-form" class="btn btn--primary">Save Changes</button>
        `,
        onMount(dialog) {
          const form = dialog.querySelector('#edit-adm-form');
          const classSel = form.querySelector('#fld-classId');
          const secSel = form.querySelector('#fld-sectionId');
          classSel.addEventListener('change', () => {
            const list = state.db.sections.filter((s) => !classSel.value || s.classId === classSel.value);
            secSel.innerHTML = selectOptions(list, list[0]?.id || '', 'Select section');
          });
          form.addEventListener('submit', (ev) => {
            ev.preventDefault();
            const v = getFormValues(form);
            if (!applyFormErrors(form, validateAdmission(v))) return;
            updateRecord('admissions', a.id, v);
            showToast('Application updated', a.applicationNo, 'success');
            closeModal();
            emit('data');
            renderApplications(container, ctx);
          });
        },
      });
      return;
    }

    const convId = e.target.closest('[data-adm-convert]')?.dataset.admConvert;
    if (convId) {
      const a = state.db.admissions.find((x) => x.id === convId);
      if (a) await convertToStudent(a);
      return;
    }

    const delId = e.target.closest('[data-adm-del]')?.dataset.admDel;
    if (delId) {
      const a = state.db.admissions.find((x) => x.id === delId);
      const ok = await confirmDialog({
        title: `Delete ${a.applicationNo}?`,
        message: `Remove admission application for ${a.fullName}?`,
        confirmText: 'Delete',
      });
      if (ok) {
        deleteRecord('admissions', delId);
        showToast('Application deleted', a.applicationNo, 'warning');
        emit('data');
        renderApplications(container, ctx);
      }
    }
  };
}

function renderInquiries(container, ctx) {
  const canManage = can('admissions', 'manage');
  const f = state.viewState.inquiries;
  const q = f.search.trim().toLowerCase();
  const list = state.db.inquiries.filter((inq) => {
    if (f.status && inq.status !== f.status) return false;
    if (q && !`${inq.name} ${inq.contact} ${inq.email} ${inq.notes}`.toLowerCase().includes(q)) return false;
    return true;
  });

  const openInqModal = (existing = null) => {
    const isEdit = Boolean(existing);
    openModal({
      title: isEdit ? 'Edit Inquiry' : 'Record New Inquiry',
      bodyHtml: `
        <form id="inq-form" novalidate>
          <div class="form-grid">
            ${fieldHtml({ label: 'Name', name: 'name', required: true, inputHtml: `<input id="fld-name" name="name" class="form-input" value="${esc(existing?.name || '')}" />` })}
            ${fieldHtml({ label: 'Contact Number', name: 'contact', required: true, inputHtml: `<input id="fld-contact" name="contact" class="form-input" value="${esc(existing?.contact || '')}" />` })}
            ${fieldHtml({ label: 'Email', name: 'email', inputHtml: `<input id="fld-email" name="email" type="email" class="form-input" value="${esc(existing?.email || '')}" />` })}
            ${fieldHtml({ label: 'Interested Course', name: 'courseId', inputHtml: `<select id="fld-courseId" name="courseId" class="form-select">${selectOptions(state.db.courses, existing?.courseId || '', 'General Inquiry')}</select>` })}
            ${fieldHtml({ label: 'Source', name: 'source', inputHtml: `<select id="fld-source" name="source" class="form-select">${selectOptions(['Walk-in', 'Phone Call', 'Website Form', 'Referral', 'Social Media'], existing?.source || 'Walk-in', null)}</select>` })}
            ${fieldHtml({ label: 'Follow-Up Date', name: 'followUpDate', inputHtml: `<input id="fld-followUpDate" name="followUpDate" type="date" class="form-input" value="${esc(existing?.followUpDate || offsetDateISO(2))}" />` })}
            ${fieldHtml({ label: 'Status', name: 'status', inputHtml: `<select id="fld-status" name="status" class="form-select">${selectOptions(['New', 'Contacted', 'Follow-up', 'Converted', 'Closed'], existing?.status || 'New', null)}</select>` })}
            ${fieldHtml({ label: 'Notes', name: 'notes', full: true, inputHtml: `<textarea id="fld-notes" name="notes" class="form-textarea">${esc(existing?.notes || '')}</textarea>` })}
          </div>
        </form>
      `,
      footerHtml: `
        <button type="button" class="btn btn--outline" data-modal-close>Cancel</button>
        <button type="submit" form="inq-form" class="btn btn--primary">${isEdit ? 'Save Changes' : 'Save Inquiry'}</button>
      `,
      onMount(dialog) {
        dialog.querySelector('#inq-form').addEventListener('submit', (e) => {
          e.preventDefault();
          const v = getFormValues(e.target);
          const errors = {};
          if (isEmpty(v.name)) errors.name = 'Name is required.';
          if (!isValidPhone(v.contact)) errors.contact = 'Enter a valid contact number.';
          if (!isEmpty(v.email) && !isValidEmail(v.email)) errors.email = 'Enter a valid email.';
          if (!applyFormErrors(e.target, errors)) return;
          if (isEdit) {
            updateRecord('inquiries', existing.id, v);
            showToast('Inquiry updated', v.name, 'success');
          } else {
            addRecord('inquiries', { ...v, date: todayISO() });
            logActivity('Admission', `Logged inquiry from ${v.name}`, v.source, 'admissions/inquiries');
            showToast('Inquiry recorded', v.name, 'success');
          }
          closeModal();
          emit('data');
          renderInquiries(container, ctx);
        });
      },
    });
  };

  container.innerHTML = `
    <div class="page-header">
      <div class="page-header-text">
        <h1 class="page-heading">Inquiry Management</h1>
        <p class="page-subtitle">Track walk-in, phone, and prospective student inquiries before application.</p>
      </div>
      <div class="page-actions">
        <button type="button" class="btn btn--primary" data-inq-add ${canManage ? '' : 'disabled'}>${icon('plus', 16)} Log Inquiry</button>
      </div>
    </div>

    ${canManage ? '' : readOnlyBanner('Inquiry Management')}

    <div class="card card--flush">
      <div class="toolbar">
        <div class="toolbar-search">
          <span class="toolbar-search-icon">${icon('search', 16)}</span>
          <input id="inq-search" class="form-input" style="height:40px;" placeholder="Search inquiries..." value="${esc(f.search)}" />
        </div>
        <div class="toolbar-filters">
          <select class="form-select" id="inq-status-filter">${selectOptions(['New', 'Contacted', 'Follow-up', 'Converted', 'Closed'], f.status, 'All Statuses')}</select>
        </div>
      </div>
      ${
        list.length === 0
          ? emptyState({ iconName: 'inbox', title: 'No inquiries found', message: 'Record a prospective student inquiry to track follow-ups.' })
          : `<div class="table-responsive">
              <table class="data-table">
                <thead><tr><th>Name</th><th>Course Interest</th><th>Source</th><th>Follow-Up</th><th>Status</th><th class="col-right">Actions</th></tr></thead>
                <tbody>
                  ${list
                    .map(
                      (inq) => `
                    <tr>
                      <td>
                        <div class="person-cell-info">
                          <span class="person-cell-name">${esc(inq.name)}</span>
                          <span class="person-cell-sub">${esc(inq.contact)}${inq.email ? ` &middot; ${esc(inq.email)}` : ''}</span>
                        </div>
                      </td>
                      <td>${esc(getCourseName(inq.courseId))}</td>
                      <td>${esc(inq.source)}</td>
                      <td class="num">${esc(formatDate(inq.followUpDate))}</td>
                      <td>${statusBadge(inq.status)}</td>
                      <td class="col-right">
                        <div class="row-actions">
                          ${
                            canManage
                              ? `
                            <button type="button" class="btn btn--secondary btn--sm" data-inq-apply="${esc(inq.id)}">To Application</button>
                            <button type="button" class="icon-btn icon-btn--ghost" data-inq-edit="${esc(inq.id)}" aria-label="Edit">${icon('edit', 16)}</button>
                            <button type="button" class="icon-btn icon-btn--ghost icon-btn--danger" data-inq-del="${esc(inq.id)}" aria-label="Delete">${icon('trash', 16)}</button>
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

  container.querySelector('#inq-search').addEventListener('input', (e) => {
    f.search = e.target.value;
    const pos = e.target.selectionStart;
    renderInquiries(container, ctx);
    const ni = container.querySelector('#inq-search');
    if (ni) { ni.focus(); ni.setSelectionRange(pos, pos); }
  });

  container.querySelector('#inq-status-filter').addEventListener('change', (e) => {
    f.status = e.target.value;
    renderInquiries(container, ctx);
  });

  container.onclick = async (e) => {
    if (e.target.closest('[data-inq-add]')) return openInqModal(null);
    const editId = e.target.closest('[data-inq-edit]')?.dataset.inqEdit;
    if (editId) return openInqModal(state.db.inquiries.find((x) => x.id === editId));
    const applyId = e.target.closest('[data-inq-apply]')?.dataset.inqApply;
    if (applyId) {
      const inq = state.db.inquiries.find((x) => x.id === applyId);
      if (inq) {
        updateRecord('inquiries', inq.id, { status: 'Converted' });
        ctx.navigate('admissions/new', {
          prefill: { fullName: inq.name, contact: inq.contact, email: inq.email, courseId: inq.courseId, notes: inq.notes },
        });
      }
      return;
    }
    const delId = e.target.closest('[data-inq-del]')?.dataset.inqDel;
    if (delId) {
      const inq = state.db.inquiries.find((x) => x.id === delId);
      const ok = await confirmDialog({ title: 'Delete inquiry?', message: `Remove inquiry from ${inq.name}?`, confirmText: 'Delete' });
      if (ok) {
        deleteRecord('inquiries', delId);
        showToast('Inquiry deleted', inq.name, 'warning');
        renderInquiries(container, ctx);
      }
    }
  };
}

export function renderAdmissions(container, subRoute, ctx) {
  if (subRoute === 'new') return renderNewAdmission(container, ctx);
  if (subRoute === 'inquiries') return renderInquiries(container, ctx);
  return renderApplications(container, ctx);
}
