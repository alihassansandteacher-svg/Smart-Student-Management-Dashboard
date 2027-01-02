/* ==========================================================================
   Student Management — Core Module
   All Students (search, filters, sort, pagination, CRUD), Student Profiles
   (5 live tabs + printable sheet), and Student Categories CRUD
   ========================================================================== */

import {
  avatarHtml,
  closeModal,
  confirmDialog,
  emptyState,
  fieldHtml,
  openModal,
  openReceiptModal,
  paginationHtml,
  printDocument,
  readOnlyBanner,
  selectOptions,
  statusBadge,
} from '../components.js';
import { brandLogoSvg, icon } from '../icons.js';
import { showToast } from '../notifications.js';
import {
  addRecord,
  can,
  deleteRecord,
  deleteStudentWithCleanup,
  emit,
  getCategoryName,
  getClassName,
  getCourseName,
  getFeeStructureById,
  getSectionName,
  getStudentById,
  getStudentPaymentSummary,
  getSubjectName,
  logActivity,
  pushNotification,
  state,
  updateRecord,
} from '../state.js';
import {
  applyFormErrors,
  clearFormErrors,
  computeGrade,
  downloadFile,
  esc,
  formatCurrency,
  formatDate,
  getFormValues,
  isEmpty,
  isPositiveNumber,
  isValidEmail,
  isValidPhone,
  nextCode,
  toCsv,
  todayISO,
} from '../validation.js';

export function openStudentFormModal(existing = null, { onSaved } = {}) {
  const isEdit = Boolean(existing);
  const year = new Date().getFullYear();
  const defaultId = isEdit ? existing.studentId : nextCode(state.db.students, 'studentId', `VIS-${year}-`, 3);
  const s = existing || {
    studentId: defaultId,
    fullName: '',
    dob: '',
    gender: 'Male',
    email: '',
    contact: '',
    address: '',
    guardianName: '',
    guardianContact: '',
    relationship: 'Father',
    classId: state.db.classes[0]?.id || '',
    courseId: state.db.courses[0]?.id || '',
    sectionId: '',
    categoryId: state.db.studentCategories[0]?.id || '',
    admissionDate: todayISO(),
    status: state.db.settings.defaultStudentStatus || 'Active',
    feeStructureId: state.db.feeStructures[0]?.id || '',
    monthlyFee: state.db.feeStructures[0]?.monthlyFee || 0,
    feeStatus: 'Pending',
  };

  const sectionsForClass = state.db.sections.filter((sec) => !s.classId || sec.classId === s.classId);

  const bodyHtml = `
    <form id="student-form" novalidate>
      <div class="form-section">
        <h3 class="form-section-title">Personal Information</h3>
        <div class="form-grid">
          ${fieldHtml({
            label: 'Student Full Name',
            name: 'fullName',
            required: true,
            inputHtml: `<input id="fld-fullName" name="fullName" class="form-input" placeholder="e.g. Hamza Tariq" value="${esc(s.fullName)}" required />`,
          })}
          ${fieldHtml({
            label: 'Student ID',
            name: 'studentId',
            required: true,
            hint: 'Must be unique across all student records.',
            inputHtml: `<input id="fld-studentId" name="studentId" class="form-input mono-id" placeholder="VIS-${year}-001" value="${esc(s.studentId)}" required />`,
          })}
          ${fieldHtml({
            label: 'Date of Birth',
            name: 'dob',
            required: true,
            inputHtml: `<input id="fld-dob" name="dob" type="date" class="form-input" value="${esc(s.dob)}" required />`,
          })}
          ${fieldHtml({
            label: 'Gender',
            name: 'gender',
            required: true,
            inputHtml: `<select id="fld-gender" name="gender" class="form-select">${selectOptions(['Male', 'Female', 'Other'], s.gender, null)}</select>`,
          })}
          ${fieldHtml({
            label: 'Email Address',
            name: 'email',
            required: true,
            inputHtml: `<input id="fld-email" name="email" type="email" class="form-input" placeholder="student@example.edu" value="${esc(s.email)}" required />`,
          })}
          ${fieldHtml({
            label: 'Contact Number',
            name: 'contact',
            required: true,
            inputHtml: `<input id="fld-contact" name="contact" type="tel" class="form-input" placeholder="+92 300 0000000" value="${esc(s.contact)}" required />`,
          })}
          ${fieldHtml({
            label: 'Student Category',
            name: 'categoryId',
            inputHtml: `<select id="fld-categoryId" name="categoryId" class="form-select">${selectOptions(state.db.studentCategories, s.categoryId, 'Select category')}</select>`,
          })}
          ${fieldHtml({
            label: 'Residential Address',
            name: 'address',
            inputHtml: `<input id="fld-address" name="address" class="form-input" placeholder="Street, Block, City" value="${esc(s.address || '')}" />`,
          })}
        </div>
      </div>

      <div class="form-section">
        <h3 class="form-section-title">Guardian Information</h3>
        <div class="form-grid form-grid--3">
          ${fieldHtml({
            label: 'Guardian Name',
            name: 'guardianName',
            required: true,
            inputHtml: `<input id="fld-guardianName" name="guardianName" class="form-input" placeholder="Full name" value="${esc(s.guardianName)}" required />`,
          })}
          ${fieldHtml({
            label: 'Guardian Contact',
            name: 'guardianContact',
            required: true,
            inputHtml: `<input id="fld-guardianContact" name="guardianContact" type="tel" class="form-input" placeholder="+92 300 0000000" value="${esc(s.guardianContact)}" required />`,
          })}
          ${fieldHtml({
            label: 'Relationship',
            name: 'relationship',
            required: true,
            inputHtml: `<select id="fld-relationship" name="relationship" class="form-select">${selectOptions(['Father', 'Mother', 'Brother', 'Sister', 'Uncle', 'Guardian'], s.relationship, null)}</select>`,
          })}
        </div>
      </div>

      <div class="form-section">
        <h3 class="form-section-title">Academic Information</h3>
        <div class="form-grid form-grid--3">
          ${fieldHtml({
            label: 'Class',
            name: 'classId',
            required: true,
            inputHtml: `<select id="fld-classId" name="classId" class="form-select">${selectOptions(state.db.classes, s.classId, 'Select class')}</select>`,
          })}
          ${fieldHtml({
            label: 'Course / Program',
            name: 'courseId',
            required: true,
            inputHtml: `<select id="fld-courseId" name="courseId" class="form-select">${selectOptions(state.db.courses, s.courseId, 'Select course')}</select>`,
          })}
          ${fieldHtml({
            label: 'Section',
            name: 'sectionId',
            required: true,
            inputHtml: `<select id="fld-sectionId" name="sectionId" class="form-select">${selectOptions(sectionsForClass, s.sectionId || sectionsForClass[0]?.id || '', 'Select section')}</select>`,
          })}
          ${fieldHtml({
            label: 'Admission Date',
            name: 'admissionDate',
            required: true,
            inputHtml: `<input id="fld-admissionDate" name="admissionDate" type="date" class="form-input" value="${esc(s.admissionDate)}" required />`,
          })}
          ${fieldHtml({
            label: 'Student Status',
            name: 'status',
            required: true,
            inputHtml: `<select id="fld-status" name="status" class="form-select">${selectOptions(['Active', 'Pending', 'Inactive', 'Graduated', 'Archived'], s.status, null)}</select>`,
          })}
        </div>
      </div>

      <div class="form-section">
        <h3 class="form-section-title">Fee Information</h3>
        <div class="form-grid form-grid--3">
          ${fieldHtml({
            label: 'Fee Structure',
            name: 'feeStructureId',
            inputHtml: `<select id="fld-feeStructureId" name="feeStructureId" class="form-select">${selectOptions(state.db.feeStructures, s.feeStructureId, 'Custom / None')}</select>`,
          })}
          ${fieldHtml({
            label: `Monthly Fee (${esc(state.db.settings.currency)})`,
            name: 'monthlyFee',
            required: true,
            inputHtml: `<input id="fld-monthlyFee" name="monthlyFee" type="number" min="0" step="100" class="form-input num" value="${esc(s.monthlyFee)}" required />`,
          })}
          ${fieldHtml({
            label: 'Initial Fee Status',
            name: 'feeStatus',
            required: true,
            inputHtml: `<select id="fld-feeStatus" name="feeStatus" class="form-select">${selectOptions(['Paid', 'Pending', 'Overdue'], s.feeStatus, null)}</select>`,
          })}
        </div>
      </div>
    </form>
  `;

  openModal({
    title: isEdit ? `Edit Student — ${existing.fullName}` : 'Add New Student',
    subtitle: isEdit ? 'Update student record details stored in this browser.' : 'Enroll a new confirmed student record into Vision Institute.',
    size: 'lg',
    bodyHtml,
    footerHtml: `
      <button type="button" class="btn btn--ghost" id="btn-reset-student-form">Reset Form</button>
      <div style="flex:1;"></div>
      <button type="button" class="btn btn--outline" data-modal-close>Cancel</button>
      <button type="submit" form="student-form" class="btn btn--primary">${icon('check', 16)} ${isEdit ? 'Save Changes' : 'Save Student'}</button>
    `,
    onMount(dialog) {
      const form = dialog.querySelector('#student-form');
      const classSel = form.querySelector('#fld-classId');
      const secSel = form.querySelector('#fld-sectionId');
      const feeSel = form.querySelector('#fld-feeStructureId');
      const feeInput = form.querySelector('#fld-monthlyFee');

      classSel.addEventListener('change', () => {
        const list = state.db.sections.filter((sec) => !classSel.value || sec.classId === classSel.value);
        secSel.innerHTML = selectOptions(list, list[0]?.id || '', 'Select section');
      });

      feeSel.addEventListener('change', () => {
        const plan = getFeeStructureById(feeSel.value);
        if (plan) feeInput.value = plan.monthlyFee;
      });

      dialog.querySelector('#btn-reset-student-form').addEventListener('click', () => {
        form.reset();
        clearFormErrors(form);
        if (!isEdit) {
          form.querySelector('#fld-studentId').value = nextCode(state.db.students, 'studentId', `VIS-${year}-`, 3);
        }
      });

      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const v = getFormValues(form);
        const errors = {};

        if (isEmpty(v.fullName)) errors.fullName = 'Student full name is required.';
        if (isEmpty(v.studentId)) {
          errors.studentId = 'Student ID is required.';
        } else {
          const dup = state.db.students.find(
            (st) => st.studentId.toLowerCase() === v.studentId.toLowerCase() && (!isEdit || st.id !== existing.id)
          );
          if (dup) errors.studentId = 'This Student ID already exists.';
        }
        if (isEmpty(v.dob)) errors.dob = 'Date of birth is required.';
        if (!isValidEmail(v.email)) errors.email = 'Enter a valid email address.';
        if (!isValidPhone(v.contact)) errors.contact = 'Enter a valid contact number (7–15 digits).';
        if (isEmpty(v.guardianName)) errors.guardianName = 'Guardian name is required.';
        if (!isValidPhone(v.guardianContact)) errors.guardianContact = 'Enter a valid guardian contact number.';
        if (isEmpty(v.classId)) errors.classId = 'Please select a class.';
        if (isEmpty(v.courseId)) errors.courseId = 'Please select a course.';
        if (isEmpty(v.sectionId)) errors.sectionId = 'Please select a section.';
        if (isEmpty(v.admissionDate)) errors.admissionDate = 'Admission date is required.';
        if (!isPositiveNumber(v.monthlyFee)) errors.monthlyFee = 'Enter a valid non-negative fee amount.';

        if (!applyFormErrors(form, errors)) return;

        const payload = {
          ...v,
          monthlyFee: Number(v.monthlyFee),
        };

        let saved;
        if (isEdit) {
          saved = updateRecord('students', existing.id, payload);
          logActivity('Student', `Updated student: ${saved.fullName}`, saved.studentId, 'students/profiles');
          showToast('Student updated', `${saved.fullName} (${saved.studentId}) has been saved.`, 'success');
        } else {
          saved = addRecord('students', payload);
          logActivity('Student', `Enrolled new student: ${saved.fullName}`, `${saved.studentId} · ${getClassName(saved.classId)}`, 'students/profiles');
          pushNotification('New student enrolled', `${saved.fullName} (${saved.studentId}) joined ${getClassName(saved.classId)}.`, 'students/profiles');
          showToast('Student enrolled', `${saved.fullName} (${saved.studentId}) added successfully.`, 'success');
        }

        closeModal();
        emit('data');
        if (typeof onSaved === 'function') onSaved(saved);
      });
    },
  });
}

function getFilteredStudents() {
  const f = state.viewState.students;
  const q = f.search.trim().toLowerCase();

  const list = state.db.students.filter((st) => {
    if (!f.status && st.status === 'Archived') return false;
    if (f.status && st.status !== f.status) return false;
    if (f.classId && st.classId !== f.classId) return false;
    if (f.courseId && st.courseId !== f.courseId) return false;
    if (f.sectionId && st.sectionId !== f.sectionId) return false;
    if (f.feeStatus && st.feeStatus !== f.feeStatus) return false;
    if (f.categoryId && st.categoryId !== f.categoryId) return false;
    if (q) {
      const hay = `${st.studentId} ${st.fullName} ${st.email} ${st.contact} ${st.guardianName} ${getClassName(st.classId)} ${getCourseName(st.courseId)}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const dir = f.sortDir === 'desc' ? -1 : 1;
  list.sort((a, b) => {
    let av = a[f.sortBy] || '';
    let bv = b[f.sortBy] || '';
    if (f.sortBy === 'classId') {
      av = getClassName(a.classId);
      bv = getClassName(b.classId);
    }
    return String(av).localeCompare(String(bv), undefined, { numeric: true, sensitivity: 'base' }) * dir;
  });

  return list;
}

function renderAllStudents(container, ctx) {
  const f = state.viewState.students;
  const filtered = getFilteredStudents();
  const totalNonArchived = state.db.students.filter((s) => s.status !== 'Archived').length;
  const totalPages = Math.max(1, Math.ceil(filtered.length / f.pageSize));
  if (f.page > totalPages) f.page = totalPages;
  const pageItems = filtered.slice((f.page - 1) * f.pageSize, f.page * f.pageSize);
  const canManage = can('students', 'manage');

  const sectionOptions = state.db.sections.filter((sec) => !f.classId || sec.classId === f.classId);
  const hasFilters = Boolean(f.search || f.classId || f.courseId || f.sectionId || f.status || f.feeStatus || f.categoryId);

  const sortIcon = (col) =>
    f.sortBy === col
      ? `<span aria-hidden="true">${f.sortDir === 'asc' ? '&uarr;' : '&darr;'}</span>`
      : icon('sort', 13);

  container.innerHTML = `
    <div class="page-header">
      <div class="page-header-text">
        <h1 class="page-heading">
          All Students
          <span class="page-heading-count num">${totalNonArchived} total enrolled</span>
        </h1>
        <p class="page-subtitle">Search, filter, enroll, and manage complete student records for Vision Institute.</p>
      </div>
      <div class="page-actions">
        <button type="button" class="btn btn--outline" data-stu-action="export-csv">
          ${icon('download', 16)} Export CSV
        </button>
        <button type="button" class="btn btn--primary" data-stu-action="add" ${canManage ? '' : 'disabled'}>
          ${icon('plus', 16)} Add New Student
        </button>
      </div>
    </div>

    ${canManage ? '' : readOnlyBanner('Student Management')}

    <div class="card card--flush">
      <div class="toolbar">
        <div class="toolbar-search">
          <span class="toolbar-search-icon">${icon('search', 16)}</span>
          <label class="sr-only" for="stu-search">Search students</label>
          <input id="stu-search" class="form-input" style="height:40px;" placeholder="Search by name, ID, email, phone, or guardian..." value="${esc(f.search)}" />
        </div>
        <div class="toolbar-filters">
          <select class="form-select" data-stu-filter="classId" aria-label="Filter by class">${selectOptions(state.db.classes, f.classId, 'All Classes')}</select>
          <select class="form-select" data-stu-filter="courseId" aria-label="Filter by course">${selectOptions(state.db.courses, f.courseId, 'All Courses')}</select>
          <select class="form-select" data-stu-filter="sectionId" aria-label="Filter by section">${selectOptions(sectionOptions, f.sectionId, 'All Sections')}</select>
          <select class="form-select" data-stu-filter="status" aria-label="Filter by student status">${selectOptions(['Active', 'Pending', 'Inactive', 'Graduated', 'Archived'], f.status, 'Active & All')}</select>
          <select class="form-select" data-stu-filter="feeStatus" aria-label="Filter by fee status">${selectOptions(['Paid', 'Pending', 'Overdue'], f.feeStatus, 'All Fee Status')}</select>
          ${hasFilters ? `<button type="button" class="btn btn--ghost btn--sm" data-stu-action="reset-filters">${icon('rotateCcw', 14)} Clear</button>` : ''}
        </div>
      </div>

      ${
        filtered.length === 0
          ? emptyState({
              iconName: 'students',
              title: hasFilters ? 'No matching students' : 'No students enrolled yet',
              message: hasFilters
                ? 'Try adjusting your search keywords or clearing one of the active filters.'
                : 'Add your first student record to populate the Vision Institute directory.',
              actionHtml: hasFilters
                ? `<button type="button" class="btn btn--outline" data-stu-action="reset-filters">Reset Filters</button>`
                : canManage
                  ? `<button type="button" class="btn btn--primary" data-stu-action="add">${icon('plus', 16)} Add New Student</button>`
                  : '',
            })
          : `
            <div class="table-responsive">
              <table class="data-table">
                <thead>
                  <tr>
                    <th><button type="button" class="sort-btn${f.sortBy === 'studentId' ? ' is-sorted' : ''}" data-sort="studentId">Student ID ${sortIcon('studentId')}</button></th>
                    <th><button type="button" class="sort-btn${f.sortBy === 'fullName' ? ' is-sorted' : ''}" data-sort="fullName">Student Name ${sortIcon('fullName')}</button></th>
                    <th><button type="button" class="sort-btn${f.sortBy === 'classId' ? ' is-sorted' : ''}" data-sort="classId">Class / Course ${sortIcon('classId')}</button></th>
                    <th>Contact Number</th>
                    <th><button type="button" class="sort-btn${f.sortBy === 'admissionDate' ? ' is-sorted' : ''}" data-sort="admissionDate">Admission Date ${sortIcon('admissionDate')}</button></th>
                    <th><button type="button" class="sort-btn${f.sortBy === 'feeStatus' ? ' is-sorted' : ''}" data-sort="feeStatus">Fee Status ${sortIcon('feeStatus')}</button></th>
                    <th><button type="button" class="sort-btn${f.sortBy === 'status' ? ' is-sorted' : ''}" data-sort="status">Status ${sortIcon('status')}</button></th>
                    <th class="col-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  ${pageItems
                    .map(
                      (st) => `
                    <tr>
                      <td class="mono-id">${esc(st.studentId)}</td>
                      <td>
                        <div class="person-cell">
                          ${avatarHtml(st.fullName, 'sm')}
                          <div class="person-cell-info">
                            <button type="button" class="person-cell-link" data-stu-view="${esc(st.id)}">${esc(st.fullName)}</button>
                            <span class="person-cell-sub">${esc(st.email)}</span>
                          </div>
                        </div>
                      </td>
                      <td>
                        <div class="person-cell-info">
                          <span style="font-weight:500;">${esc(getClassName(st.classId))} &middot; ${esc(getSectionName(st.sectionId))}</span>
                          <span class="person-cell-sub">${esc(getCourseName(st.courseId))}</span>
                        </div>
                      </td>
                      <td class="num">${esc(st.contact)}</td>
                      <td class="num">${esc(formatDate(st.admissionDate))}</td>
                      <td>${statusBadge(st.feeStatus)}</td>
                      <td>${statusBadge(st.status)}</td>
                      <td class="col-right">
                        <div class="row-actions">
                          <button type="button" class="icon-btn icon-btn--ghost" data-stu-view="${esc(st.id)}" aria-label="View profile of ${esc(st.fullName)}" title="View Profile">${icon('eye', 16)}</button>
                          ${
                            canManage
                              ? `
                            <button type="button" class="icon-btn icon-btn--ghost" data-stu-edit="${esc(st.id)}" aria-label="Edit ${esc(st.fullName)}" title="Edit">${icon('edit', 16)}</button>
                            <button type="button" class="icon-btn icon-btn--ghost" data-stu-archive="${esc(st.id)}" aria-label="${st.status === 'Archived' ? 'Restore' : 'Archive'} ${esc(st.fullName)}" title="${st.status === 'Archived' ? 'Restore' : 'Archive'}">${icon(st.status === 'Archived' ? 'rotateCcw' : 'archive', 16)}</button>
                            <button type="button" class="icon-btn icon-btn--ghost icon-btn--danger" data-stu-delete="${esc(st.id)}" aria-label="Delete ${esc(st.fullName)}" title="Delete">${icon('trash', 16)}</button>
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
            </div>
            ${paginationHtml({ page: f.page, pageSize: f.pageSize, total: filtered.length })}
          `
      }
    </div>
  `;

  const searchInput = container.querySelector('#stu-search');
  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      f.search = e.target.value;
      f.page = 1;
      const pos = e.target.selectionStart;
      renderAllStudents(container, ctx);
      const nextInput = container.querySelector('#stu-search');
      if (nextInput) {
        nextInput.focus();
        nextInput.setSelectionRange(pos, pos);
      }
    });
  }

  container.querySelectorAll('[data-stu-filter]').forEach((sel) => {
    sel.addEventListener('change', (e) => {
      const key = sel.dataset.stuFilter;
      f[key] = e.target.value;
      if (key === 'classId') f.sectionId = '';
      f.page = 1;
      renderAllStudents(container, ctx);
    });
  });

  const ps = container.querySelector('[data-action="change-page-size"]');
  if (ps) {
    ps.addEventListener('change', (e) => {
      f.pageSize = Number(e.target.value) || 8;
      f.page = 1;
      renderAllStudents(container, ctx);
    });
  }

  container.onclick = async (e) => {
    const act = e.target.closest('[data-stu-action]')?.dataset.stuAction;
    if (act === 'add') {
      openStudentFormModal(null, {
        onSaved: (saved) => {
          state.viewState.studentProfile.studentId = saved.id;
          renderAllStudents(container, ctx);
        },
      });
      return;
    }
    if (act === 'reset-filters') {
      Object.assign(f, { search: '', classId: '', courseId: '', sectionId: '', status: '', feeStatus: '', categoryId: '', page: 1 });
      renderAllStudents(container, ctx);
      return;
    }
    if (act === 'export-csv') {
      const rows = filtered.map((st) => [
        st.studentId,
        st.fullName,
        st.gender,
        st.email,
        st.contact,
        getClassName(st.classId),
        getCourseName(st.courseId),
        getSectionName(st.sectionId),
        st.guardianName,
        st.guardianContact,
        st.admissionDate,
        st.monthlyFee,
        st.feeStatus,
        st.status,
      ]);
      const csv = toCsv(
        ['Student ID', 'Full Name', 'Gender', 'Email', 'Contact', 'Class', 'Course', 'Section', 'Guardian', 'Guardian Contact', 'Admission Date', 'Monthly Fee', 'Fee Status', 'Status'],
        rows
      );
      downloadFile(`vision-students-${todayISO()}.csv`, csv, 'text/csv;charset=utf-8');
      showToast('CSV exported', `Exported ${filtered.length} student records.`, 'success');
      return;
    }

    const sortBtn = e.target.closest('[data-sort]');
    if (sortBtn) {
      const col = sortBtn.dataset.sort;
      if (f.sortBy === col) f.sortDir = f.sortDir === 'asc' ? 'desc' : 'asc';
      else {
        f.sortBy = col;
        f.sortDir = 'asc';
      }
      renderAllStudents(container, ctx);
      return;
    }

    const pageBtn = e.target.closest('[data-page]');
    if (pageBtn && !pageBtn.disabled) {
      f.page = Number(pageBtn.dataset.page) || 1;
      renderAllStudents(container, ctx);
      return;
    }

    const viewId = e.target.closest('[data-stu-view]')?.dataset.stuView;
    if (viewId) {
      state.viewState.studentProfile.studentId = viewId;
      state.viewState.studentProfile.tab = 'overview';
      ctx.navigate('students/profiles');
      return;
    }

    const editId = e.target.closest('[data-stu-edit]')?.dataset.stuEdit;
    if (editId) {
      const stu = getStudentById(editId);
      if (stu) openStudentFormModal(stu, { onSaved: () => renderAllStudents(container, ctx) });
      return;
    }

    const archId = e.target.closest('[data-stu-archive]')?.dataset.stuArchive;
    if (archId) {
      const stu = getStudentById(archId);
      if (!stu) return;
      const restoring = stu.status === 'Archived';
      const ok = await confirmDialog({
        title: restoring ? 'Restore student record?' : 'Archive student record?',
        message: restoring
          ? `${stu.fullName} (${stu.studentId}) will return to Active status.`
          : `${stu.fullName} (${stu.studentId}) will be hidden from the active directory but kept in storage.`,
        confirmText: restoring ? 'Restore' : 'Archive',
        danger: !restoring,
      });
      if (ok) {
        updateRecord('students', stu.id, { status: restoring ? 'Active' : 'Archived' });
        logActivity('Student', `${restoring ? 'Restored' : 'Archived'} student: ${stu.fullName}`, stu.studentId, 'students/all');
        showToast(restoring ? 'Student restored' : 'Student archived', stu.fullName, 'info');
        emit('data');
        renderAllStudents(container, ctx);
      }
      return;
    }

    const delId = e.target.closest('[data-stu-delete]')?.dataset.stuDelete;
    if (delId) {
      const stu = getStudentById(delId);
      if (!stu) return;
      const ok = await confirmDialog({
        title: 'Delete student permanently?',
        message: `This removes ${stu.fullName} (${stu.studentId}) along with their attendance and exam result rows. Payment receipts are preserved for history.`,
        confirmText: 'Delete Student',
        danger: true,
      });
      if (ok) {
        deleteStudentWithCleanup(stu.id);
        showToast('Student deleted', `${stu.fullName} has been removed.`, 'warning');
        emit('data');
        renderAllStudents(container, ctx);
      }
    }
  };
}

function buildPrintableProfile(stu) {
  const s = state.db.settings;
  return `
    <div class="print-doc">
      <div class="print-doc-head">
        <div class="print-doc-brand">
          <div class="print-doc-logo">${brandLogoSvg(26)}</div>
          <div>
            <div class="print-doc-title">${esc(s.instituteName)}</div>
            <div class="print-doc-meta">Student Profile Record &middot; Academic Year ${esc(s.academicYear)}</div>
          </div>
        </div>
        <div class="mono-id">${esc(stu.studentId)}</div>
      </div>
      <h2 style="font-size:22px;margin-bottom:16px;">${esc(stu.fullName)}</h2>
      <dl class="detail-grid" style="margin-bottom:24px;">
        <div class="detail-item"><dt>Class</dt><dd>${esc(getClassName(stu.classId))}</dd></div>
        <div class="detail-item"><dt>Course</dt><dd>${esc(getCourseName(stu.courseId))}</dd></div>
        <div class="detail-item"><dt>Section</dt><dd>${esc(getSectionName(stu.sectionId))}</dd></div>
        <div class="detail-item"><dt>Date of Birth</dt><dd>${esc(formatDate(stu.dob))}</dd></div>
        <div class="detail-item"><dt>Gender</dt><dd>${esc(stu.gender)}</dd></div>
        <div class="detail-item"><dt>Admission Date</dt><dd>${esc(formatDate(stu.admissionDate))}</dd></div>
        <div class="detail-item"><dt>Email</dt><dd>${esc(stu.email)}</dd></div>
        <div class="detail-item"><dt>Contact</dt><dd>${esc(stu.contact)}</dd></div>
        <div class="detail-item"><dt>Status / Fee</dt><dd>${esc(stu.status)} / ${esc(stu.feeStatus)}</dd></div>
        <div class="detail-item"><dt>Guardian</dt><dd>${esc(stu.guardianName)} (${esc(stu.relationship)})</dd></div>
        <div class="detail-item"><dt>Guardian Contact</dt><dd>${esc(stu.guardianContact)}</dd></div>
        <div class="detail-item"><dt>Address</dt><dd>${esc(stu.address || '—')}</dd></div>
      </dl>
      <p style="font-size:11.5px;color:#777487;text-align:center;">Sample demonstration record &mdash; Designed &amp; Developed by Ali Hassan</p>
    </div>
  `;
}

function renderStudentProfile(container, ctx) {
  const pv = state.viewState.studentProfile;
  if (!pv.studentId && state.db.students.length > 0) pv.studentId = state.db.students[0].id;
  const stu = getStudentById(pv.studentId);
  const canManage = can('students', 'manage');
  const s = state.db.settings;

  const picker = `
    <div style="min-width:250px;">
      <label class="sr-only" for="profile-student-select">Select student</label>
      <select id="profile-student-select" class="form-select" style="height:40px;">
        ${state.db.students
          .map(
            (st) =>
              `<option value="${esc(st.id)}"${st.id === pv.studentId ? ' selected' : ''}>${esc(st.studentId)} — ${esc(st.fullName)}</option>`
          )
          .join('')}
      </select>
    </div>
  `;

  if (!stu) {
    container.innerHTML = `
      <div class="page-header">
        <div class="page-header-text">
          <h1 class="page-heading">Student Profiles</h1>
          <p class="page-subtitle">Inspect academic records, attendance, fees, and results.</p>
        </div>
      </div>
      <div class="card">
        ${emptyState({
          iconName: 'students',
          title: 'No student selected',
          message: 'Add a student first to view their complete profile.',
          actionHtml: `<button type="button" class="btn btn--primary" data-nav="students/all">Go to All Students</button>`,
        })}
      </div>
    `;
    return;
  }

  const attRows = state.db.studentAttendance
    .filter((a) => a.studentId === stu.id)
    .sort((a, b) => b.date.localeCompare(a.date));
  const attPresent = attRows.filter((a) => a.status === 'Present').length;
  const attLate = attRows.filter((a) => a.status === 'Late').length;
  const attAbsent = attRows.filter((a) => a.status === 'Absent').length;
  const attLeave = attRows.filter((a) => a.status === 'Leave').length;
  const attPct = attRows.length ? Math.round(((attPresent + attLate) / attRows.length) * 100) : 0;

  const paySummary = getStudentPaymentSummary(stu.id);
  const feePlan = getFeeStructureById(stu.feeStructureId);

  const examRows = state.db.results
    .filter((r) => r.studentId === stu.id)
    .map((r) => {
      const ex = state.db.examinations.find((e) => e.id === r.examId);
      const pct = ex && ex.maxMarks ? Math.round((Number(r.obtainedMarks) / Number(ex.maxMarks)) * 1000) / 10 : 0;
      const grade = computeGrade(pct, s.gradingScale);
      const pass = ex ? Number(r.obtainedMarks) >= Number(ex.passingMarks) : true;
      return { ...r, exam: ex, pct, grade, pass };
    })
    .filter((r) => r.exam);

  const avgPct = examRows.length
    ? Math.round((examRows.reduce((sum, r) => sum + r.pct, 0) / examRows.length) * 10) / 10
    : null;

  const subjects = state.db.subjects.filter((sub) => sub.classId === stu.classId || sub.courseId === stu.courseId);

  let tabContent = '';
  if (pv.tab === 'overview') {
    tabContent = `
      <div class="stack-24">
        <div class="summary-strip" style="margin-bottom:0;">
          <div class="summary-tile">
            <span class="summary-tile-label">Attendance Rate</span>
            <span class="summary-tile-value">${attRows.length ? `${attPct}%` : '&mdash;'}</span>
            <span class="summary-tile-sub">${attRows.length} recorded days</span>
          </div>
          <div class="summary-tile">
            <span class="summary-tile-label">Monthly Fee</span>
            <span class="summary-tile-value">${esc(formatCurrency(stu.monthlyFee, s))}</span>
            <span class="summary-tile-sub">Status: ${esc(stu.feeStatus)}</span>
          </div>
          <div class="summary-tile">
            <span class="summary-tile-label">Total Paid (Sample)</span>
            <span class="summary-tile-value">${esc(formatCurrency(paySummary.totalPaid, s))}</span>
            <span class="summary-tile-sub">${paySummary.payments.length} receipts</span>
          </div>
          <div class="summary-tile">
            <span class="summary-tile-label">Exam Average</span>
            <span class="summary-tile-value">${avgPct !== null ? `${avgPct}%` : '&mdash;'}</span>
            <span class="summary-tile-sub">${examRows.length} graded exams</span>
          </div>
        </div>

        <div>
          <h3 class="card-title mb-16">Personal &amp; Contact Details</h3>
          <dl class="detail-grid">
            <div class="detail-item"><dt>Full Name</dt><dd>${esc(stu.fullName)}</dd></div>
            <div class="detail-item"><dt>Student ID</dt><dd class="mono-id">${esc(stu.studentId)}</dd></div>
            <div class="detail-item"><dt>Date of Birth</dt><dd class="num">${esc(formatDate(stu.dob))}</dd></div>
            <div class="detail-item"><dt>Gender</dt><dd>${esc(stu.gender)}</dd></div>
            <div class="detail-item"><dt>Email Address</dt><dd>${esc(stu.email)}</dd></div>
            <div class="detail-item"><dt>Contact Number</dt><dd class="num">${esc(stu.contact)}</dd></div>
            <div class="detail-item"><dt>Category</dt><dd>${esc(getCategoryName(stu.categoryId))}</dd></div>
            <div class="detail-item"><dt>Admission Date</dt><dd class="num">${esc(formatDate(stu.admissionDate))}</dd></div>
            <div class="detail-item"><dt>Residential Address</dt><dd>${esc(stu.address || '—')}</dd></div>
          </dl>
        </div>

        <div class="section-divider" style="margin:0;"></div>

        <div>
          <h3 class="card-title mb-16">Guardian Information</h3>
          <dl class="detail-grid">
            <div class="detail-item"><dt>Guardian Name</dt><dd>${esc(stu.guardianName)}</dd></div>
            <div class="detail-item"><dt>Relationship</dt><dd>${esc(stu.relationship)}</dd></div>
            <div class="detail-item"><dt>Guardian Contact</dt><dd class="num">${esc(stu.guardianContact)}</dd></div>
          </dl>
        </div>
      </div>
    `;
  } else if (pv.tab === 'academic') {
    const sec = state.db.sections.find((x) => x.id === stu.sectionId);
    tabContent = `
      <dl class="detail-grid mb-20">
        <div class="detail-item"><dt>Class</dt><dd>${esc(getClassName(stu.classId))}</dd></div>
        <div class="detail-item"><dt>Course / Program</dt><dd>${esc(getCourseName(stu.courseId))}</dd></div>
        <div class="detail-item"><dt>Section &amp; Room</dt><dd>${esc(getSectionName(stu.sectionId))}${sec?.room ? ` &middot; ${esc(sec.room)}` : ''}</dd></div>
        <div class="detail-item"><dt>Admission Date</dt><dd class="num">${esc(formatDate(stu.admissionDate))}</dd></div>
        <div class="detail-item"><dt>Student Category</dt><dd>${esc(getCategoryName(stu.categoryId))}</dd></div>
        <div class="detail-item"><dt>Academic Status</dt><dd>${statusBadge(stu.status)}</dd></div>
      </dl>
      <div class="section-divider"></div>
      <h3 class="card-title mb-16">Mapped Subjects</h3>
      ${
        subjects.length === 0
          ? `<p class="card-subtitle">No subjects linked to this class or course yet.</p>`
          : `<div class="table-responsive">
              <table class="data-table">
                <thead><tr><th>Code</th><th>Subject Name</th><th class="col-right">Max Marks</th></tr></thead>
                <tbody>
                  ${subjects.map((sub) => `<tr><td class="mono-id">${esc(sub.code)}</td><td>${esc(sub.name)}</td><td class="col-right num">${sub.maxMarks}</td></tr>`).join('')}
                </tbody>
              </table>
            </div>`
      }
    `;
  } else if (pv.tab === 'attendance') {
    tabContent = `
      <div class="summary-strip">
        <div class="summary-tile"><span class="summary-tile-label">Attendance Rate</span><span class="summary-tile-value">${attPct}%</span></div>
        <div class="summary-tile"><span class="summary-tile-label">Present</span><span class="summary-tile-value">${attPresent}</span></div>
        <div class="summary-tile"><span class="summary-tile-label">Late</span><span class="summary-tile-value">${attLate}</span></div>
        <div class="summary-tile"><span class="summary-tile-label">Absent / Leave</span><span class="summary-tile-value">${attAbsent} / ${attLeave}</span></div>
      </div>
      ${
        attRows.length === 0
          ? emptyState({ iconName: 'attendance', title: 'No attendance entries', message: 'Mark attendance in the Student Attendance module.' })
          : `<div class="table-responsive">
              <table class="data-table">
                <thead><tr><th>Date</th><th>Status</th><th>Remark</th></tr></thead>
                <tbody>
                  ${attRows.map((r) => `<tr><td class="num">${esc(formatDate(r.date))}</td><td>${statusBadge(r.status)}</td><td>${esc(r.remark || '—')}</td></tr>`).join('')}
                </tbody>
              </table>
            </div>`
      }
    `;
  } else if (pv.tab === 'fees') {
    const payments = [...paySummary.payments].sort((a, b) => b.date.localeCompare(a.date));
    tabContent = `
      <div class="summary-strip">
        <div class="summary-tile"><span class="summary-tile-label">Fee Plan</span><span class="summary-tile-value" style="font-size:17px;">${esc(feePlan?.name || 'Custom')}</span></div>
        <div class="summary-tile"><span class="summary-tile-label">Monthly Fee</span><span class="summary-tile-value">${esc(formatCurrency(stu.monthlyFee, s))}</span></div>
        <div class="summary-tile"><span class="summary-tile-label">Total Recorded Paid</span><span class="summary-tile-value">${esc(formatCurrency(paySummary.totalPaid, s))}</span></div>
        <div class="summary-tile"><span class="summary-tile-label">Est. Current Due</span><span class="summary-tile-value">${esc(formatCurrency(paySummary.dueThisMonth, s))}</span></div>
      </div>
      ${
        payments.length === 0
          ? emptyState({ iconName: 'finance', title: 'No fee payments yet', message: 'Record a sample fee payment to generate a receipt and ledger row.' })
          : `<div class="table-responsive">
              <table class="data-table">
                <thead><tr><th>Receipt No</th><th>Date</th><th>Period</th><th>Method</th><th class="col-right">Amount</th><th class="col-right">Receipt</th></tr></thead>
                <tbody>
                  ${payments
                    .map(
                      (p) => `
                    <tr>
                      <td class="mono-id">${esc(p.receiptNo)}</td>
                      <td class="num">${esc(formatDate(p.date))}</td>
                      <td>${esc(p.period || '—')}</td>
                      <td>${esc(p.method)}</td>
                      <td class="col-right num"><strong>${esc(formatCurrency(p.amount, s))}</strong></td>
                      <td class="col-right"><button type="button" class="btn btn--outline btn--sm" data-open-receipt="${esc(p.id)}">${icon('printer', 14)} View</button></td>
                    </tr>`
                    )
                    .join('')}
                </tbody>
              </table>
            </div>`
      }
    `;
  } else if (pv.tab === 'exams') {
    tabContent = `
      <div class="card-header" style="margin-bottom:14px;">
        <div>
          <h3 class="card-title">Examination Results</h3>
          <p class="card-subtitle">${avgPct !== null ? `Overall average: ${avgPct}% (${computeGrade(avgPct, s.gradingScale).grade})` : 'No marks recorded yet.'}</p>
        </div>
        <button type="button" class="btn btn--secondary btn--sm" data-prof-action="report-card">${icon('award', 15)} Open Report Card</button>
      </div>
      ${
        examRows.length === 0
          ? emptyState({ iconName: 'exams', title: 'No examination results', message: 'Enter student marks in the Exams & Results module.' })
          : `<div class="table-responsive">
              <table class="data-table">
                <thead><tr><th>Examination</th><th>Subject</th><th>Date</th><th class="col-right">Marks</th><th class="col-right">%</th><th>Grade</th><th>Result</th></tr></thead>
                <tbody>
                  ${examRows
                    .map(
                      (r) => `
                    <tr>
                      <td><strong>${esc(r.exam.title)}</strong></td>
                      <td>${esc(getSubjectName(r.exam.subjectId))}</td>
                      <td class="num">${esc(formatDate(r.exam.date))}</td>
                      <td class="col-right num">${r.obtainedMarks} / ${r.exam.maxMarks}</td>
                      <td class="col-right num">${r.pct}%</td>
                      <td><strong>${esc(r.grade.grade)}</strong></td>
                      <td>${statusBadge(r.pass ? 'Pass' : 'Fail')}</td>
                    </tr>`
                    )
                    .join('')}
                </tbody>
              </table>
            </div>`
      }
    `;
  }

  const tabs = [
    { id: 'overview', label: 'Overview' },
    { id: 'academic', label: 'Academic Information' },
    { id: 'attendance', label: 'Attendance' },
    { id: 'fees', label: 'Fee History' },
    { id: 'exams', label: 'Examination Results' },
  ];

  container.innerHTML = `
    <div class="page-header">
      <div class="page-header-text">
        <h1 class="page-heading">Student Profile</h1>
        <p class="page-subtitle">Detailed academic, attendance, financial, and examination overview.</p>
      </div>
      <div class="page-actions">
        ${picker}
        <button type="button" class="btn btn--ghost" data-nav="students/all">${icon('chevronLeft', 16)} Back to Directory</button>
      </div>
    </div>

    <div class="card">
      <div class="profile-banner">
        <div class="profile-identity">
          ${avatarHtml(stu.fullName, 'solid avatar--lg')}
          <div>
            <h2>${esc(stu.fullName)}</h2>
            <div class="profile-subline">
              <span class="mono-id">${esc(stu.studentId)}</span>
              <span aria-hidden="true">&middot;</span>
              <span>${esc(getClassName(stu.classId))} / ${esc(getSectionName(stu.sectionId))}</span>
              <span aria-hidden="true">&middot;</span>
              <span>${esc(getCourseName(stu.courseId))}</span>
              ${statusBadge(stu.status)}
              ${statusBadge(stu.feeStatus)}
            </div>
          </div>
        </div>
        <div class="page-actions">
          <button type="button" class="btn btn--outline btn--sm" data-prof-action="print">${icon('printer', 15)} Print</button>
          <button type="button" class="btn btn--secondary btn--sm" data-prof-action="collect-fee" ${can('finance', 'manage') ? '' : 'disabled'}>${icon('finance', 15)} Collect Fee</button>
          <button type="button" class="btn btn--primary btn--sm" data-prof-action="edit" ${canManage ? '' : 'disabled'}>${icon('edit', 15)} Edit Profile</button>
        </div>
      </div>

      <div class="tabs-bar" role="tablist">
        ${tabs
          .map(
            (t) => `<button type="button" role="tab" aria-selected="${pv.tab === t.id}" class="tab-btn${pv.tab === t.id ? ' is-active' : ''}" data-prof-tab="${t.id}">${esc(t.label)}</button>`
          )
          .join('')}
      </div>

      <div>${tabContent}</div>
    </div>
  `;

  container.querySelector('#profile-student-select').addEventListener('change', (e) => {
    pv.studentId = e.target.value;
    renderStudentProfile(container, ctx);
  });

  container.onclick = (e) => {
    const tabBtn = e.target.closest('[data-prof-tab]');
    if (tabBtn) {
      pv.tab = tabBtn.dataset.profTab;
      renderStudentProfile(container, ctx);
      return;
    }
    const receiptId = e.target.closest('[data-open-receipt]')?.dataset.openReceipt;
    if (receiptId) {
      const pay = state.db.payments.find((p) => p.id === receiptId);
      if (pay) openReceiptModal(pay, stu);
      return;
    }
    const act = e.target.closest('[data-prof-action]')?.dataset.profAction;
    if (act === 'edit') {
      openStudentFormModal(stu, { onSaved: () => renderStudentProfile(container, ctx) });
    } else if (act === 'print') {
      printDocument(buildPrintableProfile(stu));
    } else if (act === 'collect-fee') {
      state.viewState.finance.selectedStudentId = stu.id;
      ctx.navigate('finance/collection');
    } else if (act === 'report-card') {
      state.viewState.exams.reportStudentId = stu.id;
      ctx.navigate('exams/report-cards');
    }
  };
}

function renderStudentCategories(container, ctx) {
  const canManage = can('students', 'manage');
  const cats = state.db.studentCategories;

  const openCatModal = (existing = null) => {
    const isEdit = Boolean(existing);
    openModal({
      title: isEdit ? 'Edit Category' : 'Add Student Category',
      size: 'sm',
      bodyHtml: `
        <form id="cat-form" novalidate>
          ${fieldHtml({
            label: 'Category Name',
            name: 'name',
            required: true,
            inputHtml: `<input id="fld-name" name="name" class="form-input" placeholder="e.g. Merit Scholarship" value="${esc(existing?.name || '')}" />`,
          })}
          ${fieldHtml({
            label: 'Reference Discount (%)',
            name: 'discount',
            inputHtml: `<input id="fld-discount" name="discount" type="number" min="0" max="100" class="form-input num" value="${esc(existing?.discount ?? 0)}" />`,
          })}
          ${fieldHtml({
            label: 'Description',
            name: 'description',
            inputHtml: `<textarea id="fld-description" name="description" class="form-textarea" placeholder="Brief purpose of this category">${esc(existing?.description || '')}</textarea>`,
          })}
        </form>
      `,
      footerHtml: `
        <button type="button" class="btn btn--outline" data-modal-close>Cancel</button>
        <button type="submit" form="cat-form" class="btn btn--primary">${isEdit ? 'Save Changes' : 'Create Category'}</button>
      `,
      onMount(dialog) {
        dialog.querySelector('#cat-form').addEventListener('submit', (e) => {
          e.preventDefault();
          const v = getFormValues(e.target);
          const errors = {};
          if (isEmpty(v.name)) errors.name = 'Category name is required.';
          if (!isPositiveNumber(v.discount) || Number(v.discount) > 100) errors.discount = 'Enter 0–100%.';
          if (!applyFormErrors(e.target, errors)) return;
          const payload = { name: v.name, discount: Number(v.discount), description: v.description };
          if (isEdit) {
            updateRecord('studentCategories', existing.id, payload);
            showToast('Category updated', v.name, 'success');
          } else {
            addRecord('studentCategories', payload);
            showToast('Category created', v.name, 'success');
          }
          closeModal();
          emit('data');
          renderStudentCategories(container, ctx);
        });
      },
    });
  };

  container.innerHTML = `
    <div class="page-header">
      <div class="page-header-text">
        <h1 class="page-heading">Student Categories</h1>
        <p class="page-subtitle">Organize students into scholarship, concession, and enrollment cohorts.</p>
      </div>
      <div class="page-actions">
        <button type="button" class="btn btn--primary" data-cat-add ${canManage ? '' : 'disabled'}>${icon('plus', 16)} Add Category</button>
      </div>
    </div>

    ${canManage ? '' : readOnlyBanner('Student Categories')}

    <div class="card card--flush">
      <div class="table-responsive">
        <table class="data-table">
          <thead>
            <tr>
              <th>Category Name</th>
              <th>Description</th>
              <th class="col-right">Ref. Discount</th>
              <th class="col-right">Students</th>
              <th class="col-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            ${cats
              .map((c) => {
                const count = state.db.students.filter((st) => st.categoryId === c.id && st.status !== 'Archived').length;
                return `
                  <tr>
                    <td><strong>${esc(c.name)}</strong></td>
                    <td style="color:var(--color-text-secondary);">${esc(c.description || '—')}</td>
                    <td class="col-right num">${c.discount}%</td>
                    <td class="col-right"><button type="button" class="btn-link num" data-cat-filter="${esc(c.id)}">${count} students</button></td>
                    <td class="col-right">
                      <div class="row-actions">
                        ${
                          canManage
                            ? `
                          <button type="button" class="icon-btn icon-btn--ghost" data-cat-edit="${esc(c.id)}" aria-label="Edit ${esc(c.name)}">${icon('edit', 16)}</button>
                          <button type="button" class="icon-btn icon-btn--ghost icon-btn--danger" data-cat-del="${esc(c.id)}" aria-label="Delete ${esc(c.name)}">${icon('trash', 16)}</button>
                        `
                            : '<span style="color:var(--color-text-muted);font-size:12px;">View only</span>'
                        }
                      </div>
                    </td>
                  </tr>
                `;
              })
              .join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;

  container.onclick = async (e) => {
    if (e.target.closest('[data-cat-add]')) return openCatModal(null);
    const editId = e.target.closest('[data-cat-edit]')?.dataset.catEdit;
    if (editId) return openCatModal(cats.find((c) => c.id === editId));
    const filterId = e.target.closest('[data-cat-filter]')?.dataset.catFilter;
    if (filterId) {
      state.viewState.students.categoryId = filterId;
      state.viewState.students.page = 1;
      return ctx.navigate('students/all');
    }
    const delId = e.target.closest('[data-cat-del]')?.dataset.catDel;
    if (delId) {
      const cat = cats.find((c) => c.id === delId);
      const ok = await confirmDialog({
        title: `Delete "${cat.name}"?`,
        message: 'Assigned students will remain in the directory and show the default Regular label.',
        confirmText: 'Delete',
      });
      if (ok) {
        deleteRecord('studentCategories', delId);
        showToast('Category deleted', cat.name, 'warning');
        emit('data');
        renderStudentCategories(container, ctx);
      }
    }
  };
}

export function renderStudents(container, subRoute, ctx) {
  if (subRoute === 'profiles') return renderStudentProfile(container, ctx);
  if (subRoute === 'categories') return renderStudentCategories(container, ctx);
  return renderAllStudents(container, ctx);
}
