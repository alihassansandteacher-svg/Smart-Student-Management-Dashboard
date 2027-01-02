/* ==========================================================================
   Academic Management Module
   Classes, Courses, Subjects, and Sections with full CRUD & relationships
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
  getEmployeeName,
  logActivity,
  state,
  updateRecord,
} from '../state.js';
import { applyFormErrors, esc, getFormValues, isEmpty, isPositiveNumber } from '../validation.js';

let searchTerm = '';

export function renderAcademics(container, subRoute, ctx) {
  const view = subRoute || 'classes';
  const canManage = can('academics', 'manage');
  const q = searchTerm.trim().toLowerCase();
  const teachers = state.db.employees.filter((e) => e.type === 'Teacher' && e.status !== 'Inactive');

  const meta = {
    classes: { title: 'Classes', sub: 'Manage grade levels, cohorts, and seat capacities.', btn: 'Add Class' },
    courses: { title: 'Courses & Programs', sub: 'Define academic programs available during admission.', btn: 'Add Course' },
    subjects: { title: 'Subjects', sub: 'Map subjects to classes, courses, and assigned instructors.', btn: 'Add Subject' },
    sections: { title: 'Sections', sub: 'Organize classes into sections, rooms, and class teachers.', btn: 'Add Section' },
  }[view] || { title: 'Classes', sub: '', btn: 'Add' };

  const openEntityModal = (existing = null) => {
    const isEdit = Boolean(existing);
    let bodyHtml = '';
    if (view === 'classes') {
      bodyHtml = `
        <form id="acad-form" novalidate>
          <div class="form-grid">
            ${fieldHtml({ label: 'Class Name', name: 'name', required: true, inputHtml: `<input id="fld-name" name="name" class="form-input" placeholder="e.g. Grade 10" value="${esc(existing?.name || '')}" />` })}
            ${fieldHtml({ label: 'Class Code', name: 'code', required: true, inputHtml: `<input id="fld-code" name="code" class="form-input mono-id" placeholder="CLS-10" value="${esc(existing?.code || '')}" />` })}
            ${fieldHtml({ label: 'Level', name: 'level', inputHtml: `<select id="fld-level" name="level" class="form-select">${selectOptions(['Primary', 'Middle', 'Secondary', 'Intermediate', 'Undergraduate', 'Professional'], existing?.level || 'Secondary', null)}</select>` })}
            ${fieldHtml({ label: 'Capacity', name: 'capacity', required: true, inputHtml: `<input id="fld-capacity" name="capacity" type="number" min="1" class="form-input num" value="${esc(existing?.capacity ?? 60)}" />` })}
            ${fieldHtml({ label: 'Description', name: 'description', full: true, inputHtml: `<textarea id="fld-description" name="description" class="form-textarea">${esc(existing?.description || '')}</textarea>` })}
          </div>
        </form>
      `;
    } else if (view === 'courses') {
      bodyHtml = `
        <form id="acad-form" novalidate>
          <div class="form-grid">
            ${fieldHtml({ label: 'Course Name', name: 'name', required: true, inputHtml: `<input id="fld-name" name="name" class="form-input" placeholder="e.g. Computer Science (ICS)" value="${esc(existing?.name || '')}" />` })}
            ${fieldHtml({ label: 'Course Code', name: 'code', required: true, inputHtml: `<input id="fld-code" name="code" class="form-input mono-id" placeholder="CS-101" value="${esc(existing?.code || '')}" />` })}
            ${fieldHtml({ label: 'Primary Class', name: 'classId', inputHtml: `<select id="fld-classId" name="classId" class="form-select">${selectOptions(state.db.classes, existing?.classId || '', 'Any / Multiple')}</select>` })}
            ${fieldHtml({ label: 'Duration', name: 'duration', required: true, inputHtml: `<input id="fld-duration" name="duration" class="form-input" placeholder="e.g. 2 Years" value="${esc(existing?.duration || '2 Years')}" />` })}
            ${fieldHtml({ label: 'Status', name: 'status', inputHtml: `<select id="fld-status" name="status" class="form-select">${selectOptions(['Active', 'Inactive'], existing?.status || 'Active', null)}</select>` })}
            ${fieldHtml({ label: 'Description', name: 'description', full: true, inputHtml: `<textarea id="fld-description" name="description" class="form-textarea">${esc(existing?.description || '')}</textarea>` })}
          </div>
        </form>
      `;
    } else if (view === 'subjects') {
      bodyHtml = `
        <form id="acad-form" novalidate>
          <div class="form-grid">
            ${fieldHtml({ label: 'Subject Name', name: 'name', required: true, inputHtml: `<input id="fld-name" name="name" class="form-input" placeholder="e.g. Mathematics" value="${esc(existing?.name || '')}" />` })}
            ${fieldHtml({ label: 'Subject Code', name: 'code', required: true, inputHtml: `<input id="fld-code" name="code" class="form-input mono-id" placeholder="MTH-11" value="${esc(existing?.code || '')}" />` })}
            ${fieldHtml({ label: 'Class', name: 'classId', required: true, inputHtml: `<select id="fld-classId" name="classId" class="form-select">${selectOptions(state.db.classes, existing?.classId || '', 'Select class')}</select>` })}
            ${fieldHtml({ label: 'Course', name: 'courseId', inputHtml: `<select id="fld-courseId" name="courseId" class="form-select">${selectOptions(state.db.courses, existing?.courseId || '', 'All / General')}</select>` })}
            ${fieldHtml({ label: 'Assigned Teacher', name: 'teacherId', inputHtml: `<select id="fld-teacherId" name="teacherId" class="form-select">${selectOptions(teachers, existing?.teacherId || '', 'Unassigned', 'fullName', 'id')}</select>` })}
            ${fieldHtml({ label: 'Max Marks', name: 'maxMarks', required: true, inputHtml: `<input id="fld-maxMarks" name="maxMarks" type="number" min="1" class="form-input num" value="${esc(existing?.maxMarks ?? 100)}" />` })}
          </div>
        </form>
      `;
    } else {
      bodyHtml = `
        <form id="acad-form" novalidate>
          <div class="form-grid">
            ${fieldHtml({ label: 'Section Name', name: 'name', required: true, inputHtml: `<input id="fld-name" name="name" class="form-input" placeholder="e.g. Section A" value="${esc(existing?.name || '')}" />` })}
            ${fieldHtml({ label: 'Class', name: 'classId', required: true, inputHtml: `<select id="fld-classId" name="classId" class="form-select">${selectOptions(state.db.classes, existing?.classId || '', 'Select class')}</select>` })}
            ${fieldHtml({ label: 'Room / Lab', name: 'room', required: true, inputHtml: `<input id="fld-room" name="room" class="form-input" placeholder="e.g. Room 201" value="${esc(existing?.room || '')}" />` })}
            ${fieldHtml({ label: 'Class Teacher', name: 'teacherId', inputHtml: `<select id="fld-teacherId" name="teacherId" class="form-select">${selectOptions(teachers, existing?.teacherId || '', 'Unassigned', 'fullName', 'id')}</select>` })}
            ${fieldHtml({ label: 'Capacity', name: 'capacity', required: true, inputHtml: `<input id="fld-capacity" name="capacity" type="number" min="1" class="form-input num" value="${esc(existing?.capacity ?? 30)}" />` })}
          </div>
        </form>
      `;
    }

    openModal({
      title: isEdit ? `Edit ${meta.title.replace(/s$/, '')}` : meta.btn,
      bodyHtml,
      footerHtml: `
        <button type="button" class="btn btn--outline" data-modal-close>Cancel</button>
        <button type="submit" form="acad-form" class="btn btn--primary">${isEdit ? 'Save Changes' : 'Save'}</button>
      `,
      onMount(dialog) {
        dialog.querySelector('#acad-form').addEventListener('submit', (e) => {
          e.preventDefault();
          const v = getFormValues(e.target);
          const errors = {};
          if (isEmpty(v.name)) errors.name = 'Name is required.';
          if ((view === 'classes' || view === 'courses' || view === 'subjects') && isEmpty(v.code)) errors.code = 'Code is required.';
          if ((view === 'classes' || view === 'sections') && (!isPositiveNumber(v.capacity) || Number(v.capacity) < 1)) errors.capacity = 'Enter capacity >= 1.';
          if (view === 'courses' && isEmpty(v.duration)) errors.duration = 'Duration is required.';
          if ((view === 'subjects' || view === 'sections') && isEmpty(v.classId)) errors.classId = 'Select a class.';
          if (view === 'subjects' && (!isPositiveNumber(v.maxMarks) || Number(v.maxMarks) < 1)) errors.maxMarks = 'Enter valid max marks.';
          if (view === 'sections' && isEmpty(v.room)) errors.room = 'Room is required.';
          if (!applyFormErrors(e.target, errors)) return;

          if (v.capacity !== undefined) v.capacity = Number(v.capacity);
          if (v.maxMarks !== undefined) v.maxMarks = Number(v.maxMarks);

          if (isEdit) {
            updateRecord(view, existing.id, v);
            showToast('Record updated', v.name, 'success');
          } else {
            addRecord(view, v);
            logActivity('Academic', `Added ${view.slice(0, -1)}: ${v.name}`, v.code || '', `academics/${view}`);
            showToast('Record created', v.name, 'success');
          }
          closeModal();
          emit('data');
          renderAcademics(container, view, ctx);
        });
      },
    });
  };

  let tableHtml = '';
  const items = state.db[view].filter((it) => !q || JSON.stringify(it).toLowerCase().includes(q));

  if (items.length === 0) {
    tableHtml = emptyState({ iconName: 'academics', title: `No ${view} found`, message: `Add a new entry or adjust your search query.` });
  } else if (view === 'classes') {
    tableHtml = `
      <table class="data-table">
        <thead><tr><th>Code</th><th>Class Name</th><th>Level</th><th class="col-right">Sections</th><th style="width:200px;">Enrollment</th><th class="col-right">Actions</th></tr></thead>
        <tbody>
          ${items
            .map((c) => {
              const enrolled = state.db.students.filter((s) => s.classId === c.id && s.status !== 'Archived').length;
              const secCount = state.db.sections.filter((s) => s.classId === c.id).length;
              const pct = Math.min(100, Math.round((enrolled / Math.max(1, c.capacity)) * 100));
              return `
                <tr>
                  <td class="mono-id">${esc(c.code)}</td>
                  <td><strong>${esc(c.name)}</strong><div class="person-cell-sub">${esc(c.description || '')}</div></td>
                  <td>${esc(c.level)}</td>
                  <td class="col-right num">${secCount}</td>
                  <td>
                    <div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:4px;" class="num">
                      <span>${enrolled} / ${c.capacity}</span><span>${pct}%</span>
                    </div>
                    <div class="progress-track"><div class="progress-fill" style="width:${pct}%;"></div></div>
                  </td>
                  <td class="col-right">${rowActionBtns(c.id, canManage)}</td>
                </tr>`;
            })
            .join('')}
        </tbody>
      </table>`;
  } else if (view === 'courses') {
    tableHtml = `
      <table class="data-table">
        <thead><tr><th>Code</th><th>Course Name</th><th>Duration</th><th class="col-right">Students</th><th>Status</th><th class="col-right">Actions</th></tr></thead>
        <tbody>
          ${items
            .map((c) => {
              const enrolled = state.db.students.filter((s) => s.courseId === c.id && s.status !== 'Archived').length;
              return `
                <tr>
                  <td class="mono-id">${esc(c.code)}</td>
                  <td><strong>${esc(c.name)}</strong><div class="person-cell-sub">${esc(c.description || '')}</div></td>
                  <td>${esc(c.duration)}</td>
                  <td class="col-right num">${enrolled}</td>
                  <td>${statusBadge(c.status)}</td>
                  <td class="col-right">${rowActionBtns(c.id, canManage)}</td>
                </tr>`;
            })
            .join('')}
        </tbody>
      </table>`;
  } else if (view === 'subjects') {
    tableHtml = `
      <table class="data-table">
        <thead><tr><th>Code</th><th>Subject Name</th><th>Class / Course</th><th>Teacher</th><th class="col-right">Max Marks</th><th class="col-right">Actions</th></tr></thead>
        <tbody>
          ${items
            .map(
              (sub) => `
            <tr>
              <td class="mono-id">${esc(sub.code)}</td>
              <td><strong>${esc(sub.name)}</strong></td>
              <td>${esc(getClassName(sub.classId))}<div class="person-cell-sub">${esc(getCourseName(sub.courseId))}</div></td>
              <td>${esc(getEmployeeName(sub.teacherId))}</td>
              <td class="col-right num">${sub.maxMarks}</td>
              <td class="col-right">${rowActionBtns(sub.id, canManage)}</td>
            </tr>`
            )
            .join('')}
        </tbody>
      </table>`;
  } else {
    tableHtml = `
      <table class="data-table">
        <thead><tr><th>Section</th><th>Class</th><th>Room</th><th>Class Teacher</th><th class="col-right">Enrolled / Cap</th><th class="col-right">Actions</th></tr></thead>
        <tbody>
          ${items
            .map((sec) => {
              const enrolled = state.db.students.filter((s) => s.sectionId === sec.id && s.status !== 'Archived').length;
              return `
                <tr>
                  <td><strong>${esc(sec.name)}</strong></td>
                  <td>${esc(getClassName(sec.classId))}</td>
                  <td>${esc(sec.room)}</td>
                  <td>${esc(getEmployeeName(sec.teacherId))}</td>
                  <td class="col-right num">${enrolled} / ${sec.capacity}</td>
                  <td class="col-right">${rowActionBtns(sec.id, canManage)}</td>
                </tr>`;
            })
            .join('')}
        </tbody>
      </table>`;
  }

  container.innerHTML = `
    <div class="page-header">
      <div class="page-header-text">
        <h1 class="page-heading">${esc(meta.title)}</h1>
        <p class="page-subtitle">${esc(meta.sub)}</p>
      </div>
      <div class="page-actions">
        <button type="button" class="btn btn--primary" data-acad-add ${canManage ? '' : 'disabled'}>${icon('plus', 16)} ${esc(meta.btn)}</button>
      </div>
    </div>

    ${canManage ? '' : readOnlyBanner('Academic Management')}

    <div class="card card--flush">
      <div class="toolbar">
        <div class="toolbar-search">
          <span class="toolbar-search-icon">${icon('search', 16)}</span>
          <input id="acad-search" class="form-input" style="height:40px;" placeholder="Search ${esc(view)}..." value="${esc(searchTerm)}" />
        </div>
        <div class="segmented">
          ${['classes', 'courses', 'subjects', 'sections']
            .map((t) => `<button type="button" class="segmented-btn${view === t ? ' is-active' : ''}" data-nav="academics/${t}">${t.charAt(0).toUpperCase() + t.slice(1)}</button>`)
            .join('')}
        </div>
      </div>
      <div class="table-responsive">${tableHtml}</div>
    </div>
  `;

  container.querySelector('#acad-search').addEventListener('input', (e) => {
    searchTerm = e.target.value;
    const pos = e.target.selectionStart;
    renderAcademics(container, view, ctx);
    const ni = container.querySelector('#acad-search');
    if (ni) { ni.focus(); ni.setSelectionRange(pos, pos); }
  });

  container.onclick = async (e) => {
    if (e.target.closest('[data-acad-add]')) return openEntityModal(null);
    const editId = e.target.closest('[data-acad-edit]')?.dataset.acadEdit;
    if (editId) return openEntityModal(state.db[view].find((x) => x.id === editId));
    const delId = e.target.closest('[data-acad-del]')?.dataset.acadDel;
    if (delId) {
      const item = state.db[view].find((x) => x.id === delId);
      const ok = await confirmDialog({
        title: `Delete "${item.name}"?`,
        message: 'Linked students or exams will remain intact but may show a blank label until reassigned.',
        confirmText: 'Delete',
      });
      if (ok) {
        deleteRecord(view, delId);
        showToast('Deleted', item.name, 'warning');
        emit('data');
        renderAcademics(container, view, ctx);
      }
    }
  };
}

function rowActionBtns(id, canManage) {
  if (!canManage) return '<span style="font-size:12px;color:var(--color-text-muted);">View only</span>';
  return `
    <div class="row-actions">
      <button type="button" class="icon-btn icon-btn--ghost" data-acad-edit="${esc(id)}" aria-label="Edit">${icon('edit', 16)}</button>
      <button type="button" class="icon-btn icon-btn--ghost icon-btn--danger" data-acad-del="${esc(id)}" aria-label="Delete">${icon('trash', 16)}</button>
    </div>
  `;
}
