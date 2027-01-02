/* ==========================================================================
   Exams & Results Module
   Examination Management, Marks Entry (validated), Results & Grading Scale,
   and Printable Report Cards
   ========================================================================== */

import {
  closeModal,
  confirmDialog,
  emptyState,
  fieldHtml,
  openModal,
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
  emit,
  getClassName,
  getCourseName,
  getSectionName,
  getStudentById,
  getSubjectName,
  logActivity,
  persistDb,
  state,
  updateRecord,
} from '../state.js';
import {
  applyFormErrors,
  computeGrade,
  esc,
  formatDate,
  generateUid,
  getFormValues,
  isEmpty,
  isPositiveNumber,
  todayISO,
} from '../validation.js';

function renderExamManagement(container, ctx) {
  const canManage = can('exams', 'manage');

  const openExamModal = (existing = null) => {
    const isEdit = Boolean(existing);
    openModal({
      title: isEdit ? 'Edit Examination' : 'Create Examination',
      bodyHtml: `
        <form id="exam-form" novalidate>
          <div class="form-grid">
            ${fieldHtml({ label: 'Examination Title', name: 'title', required: true, inputHtml: `<input id="fld-title" name="title" class="form-input" placeholder="e.g. Mid-Term Physics" value="${esc(existing?.title || '')}" />` })}
            ${fieldHtml({ label: 'Term', name: 'term', inputHtml: `<select id="fld-term" name="term" class="form-select">${selectOptions(['Monthly Test', 'Mid-Term', 'Final Term', 'Practical'], existing?.term || 'Mid-Term', null)}</select>` })}
            ${fieldHtml({ label: 'Class', name: 'classId', required: true, inputHtml: `<select id="fld-classId" name="classId" class="form-select">${selectOptions(state.db.classes, existing?.classId || '', 'Select class')}</select>` })}
            ${fieldHtml({ label: 'Course', name: 'courseId', inputHtml: `<select id="fld-courseId" name="courseId" class="form-select">${selectOptions(state.db.courses, existing?.courseId || '', 'All Courses')}</select>` })}
            ${fieldHtml({ label: 'Subject', name: 'subjectId', required: true, inputHtml: `<select id="fld-subjectId" name="subjectId" class="form-select">${selectOptions(state.db.subjects, existing?.subjectId || '', 'Select subject')}</select>` })}
            ${fieldHtml({ label: 'Room / Hall', name: 'room', inputHtml: `<input id="fld-room" name="room" class="form-input" placeholder="Hall A" value="${esc(existing?.room || 'Hall A')}" />` })}
            ${fieldHtml({ label: 'Exam Date', name: 'date', required: true, inputHtml: `<input id="fld-date" name="date" type="date" class="form-input" value="${esc(existing?.date || todayISO())}" />` })}
            ${fieldHtml({ label: 'Start Time', name: 'time', inputHtml: `<input id="fld-time" name="time" type="time" class="form-input" value="${esc(existing?.time || '09:00')}" />` })}
            ${fieldHtml({ label: 'Maximum Marks', name: 'maxMarks', required: true, inputHtml: `<input id="fld-maxMarks" name="maxMarks" type="number" min="1" class="form-input num" value="${esc(existing?.maxMarks ?? 100)}" />` })}
            ${fieldHtml({ label: 'Passing Marks', name: 'passingMarks', required: true, inputHtml: `<input id="fld-passingMarks" name="passingMarks" type="number" min="0" class="form-input num" value="${esc(existing?.passingMarks ?? 40)}" />` })}
            ${fieldHtml({ label: 'Status', name: 'status', inputHtml: `<select id="fld-status" name="status" class="form-select">${selectOptions(['Scheduled', 'Completed'], existing?.status || 'Scheduled', null)}</select>` })}
          </div>
        </form>
      `,
      footerHtml: `
        <button type="button" class="btn btn--outline" data-modal-close>Cancel</button>
        <button type="submit" form="exam-form" class="btn btn--primary">${isEdit ? 'Save Changes' : 'Create Exam'}</button>
      `,
      onMount(dialog) {
        dialog.querySelector('#exam-form').addEventListener('submit', (e) => {
          e.preventDefault();
          const v = getFormValues(e.target);
          const errors = {};
          if (isEmpty(v.title)) errors.title = 'Title is required.';
          if (isEmpty(v.classId)) errors.classId = 'Select a class.';
          if (isEmpty(v.subjectId)) errors.subjectId = 'Select a subject.';
          if (isEmpty(v.date)) errors.date = 'Exam date is required.';
          if (!isPositiveNumber(v.maxMarks) || Number(v.maxMarks) < 1) errors.maxMarks = 'Must be at least 1.';
          if (!isPositiveNumber(v.passingMarks) || Number(v.passingMarks) > Number(v.maxMarks)) errors.passingMarks = 'Cannot exceed maximum marks.';
          if (!applyFormErrors(e.target, errors)) return;

          const payload = { ...v, maxMarks: Number(v.maxMarks), passingMarks: Number(v.passingMarks) };
          if (isEdit) updateRecord('examinations', existing.id, payload);
          else {
            addRecord('examinations', payload);
            logActivity('Exam', `Scheduled exam: ${v.title}`, formatDate(v.date), 'exams/management');
          }
          showToast(isEdit ? 'Examination updated' : 'Examination created', v.title, 'success');
          closeModal();
          emit('data');
          renderExamManagement(container, ctx);
        });
      },
    });
  };

  const exams = [...state.db.examinations].sort((a, b) => b.date.localeCompare(a.date));

  container.innerHTML = `
    <div class="page-header">
      <div class="page-header-text">
        <h1 class="page-heading">Examination Management</h1>
        <p class="page-subtitle">Schedule assessments across classes, courses, and subjects.</p>
      </div>
      <div class="page-actions">
        <button type="button" class="btn btn--primary" data-ex-add ${canManage ? '' : 'disabled'}>${icon('plus', 16)} Create Examination</button>
      </div>
    </div>

    ${canManage ? '' : readOnlyBanner('Examination Management')}

    <div class="card card--flush">
      ${
        exams.length === 0
          ? emptyState({ iconName: 'exams', title: 'No examinations yet', message: 'Create an examination to begin scheduling and marks entry.' })
          : `<div class="table-responsive">
              <table class="data-table">
                <thead><tr><th>Examination</th><th>Class / Course</th><th>Subject</th><th>Date</th><th class="col-right">Marks</th><th class="col-right">Graded</th><th>Status</th><th class="col-right">Actions</th></tr></thead>
                <tbody>
                  ${exams
                    .map((ex) => {
                      const graded = state.db.results.filter((r) => r.examId === ex.id).length;
                      return `
                        <tr>
                          <td><strong>${esc(ex.title)}</strong><div class="person-cell-sub">${esc(ex.term)} &middot; ${esc(ex.room || '—')}</div></td>
                          <td>${esc(getClassName(ex.classId))}<div class="person-cell-sub">${esc(getCourseName(ex.courseId))}</div></td>
                          <td>${esc(getSubjectName(ex.subjectId))}</td>
                          <td class="num">${esc(formatDate(ex.date))}</td>
                          <td class="col-right num">${ex.maxMarks} <span style="color:var(--color-text-muted);font-size:12px;">(pass ${ex.passingMarks})</span></td>
                          <td class="col-right num">${graded}</td>
                          <td>${statusBadge(ex.status)}</td>
                          <td class="col-right">
                            <div class="row-actions">
                              <button type="button" class="btn btn--secondary btn--sm" data-ex-marks="${esc(ex.id)}">Marks</button>
                              ${
                                canManage
                                  ? `
                                <button type="button" class="icon-btn icon-btn--ghost" data-ex-edit="${esc(ex.id)}" aria-label="Edit">${icon('edit', 16)}</button>
                                <button type="button" class="icon-btn icon-btn--ghost icon-btn--danger" data-ex-del="${esc(ex.id)}" aria-label="Delete">${icon('trash', 16)}</button>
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
            </div>`
      }
    </div>
  `;

  container.onclick = async (e) => {
    if (e.target.closest('[data-ex-add]')) return openExamModal(null);
    const mid = e.target.closest('[data-ex-marks]')?.dataset.exMarks;
    if (mid) {
      state.viewState.exams.marksExamId = mid;
      return ctx.navigate('exams/marks');
    }
    const eid = e.target.closest('[data-ex-edit]')?.dataset.exEdit;
    if (eid) return openExamModal(state.db.examinations.find((x) => x.id === eid));
    const did = e.target.closest('[data-ex-del]')?.dataset.exDel;
    if (did) {
      const ex = state.db.examinations.find((x) => x.id === did);
      const ok = await confirmDialog({ title: `Delete "${ex.title}"?`, message: 'This also deletes recorded marks for this examination.', confirmText: 'Delete' });
      if (ok) {
        deleteRecord('examinations', did);
        state.db.results = state.db.results.filter((r) => r.examId !== did);
        persistDb();
        showToast('Examination deleted', ex.title, 'warning');
        emit('data');
        renderExamManagement(container, ctx);
      }
    }
  };
}

function renderMarksEntry(container, ctx) {
  const ev = state.viewState.exams;
  const canManage = can('exams', 'manage');
  const exam = state.db.examinations.find((x) => x.id === ev.marksExamId) || state.db.examinations[0];
  if (exam) ev.marksExamId = exam.id;

  const roster = exam
    ? state.db.students
        .filter((s) => s.status !== 'Archived' && s.classId === exam.classId && (!exam.courseId || s.courseId === exam.courseId))
        .sort((a, b) => a.studentId.localeCompare(b.studentId))
    : [];

  container.innerHTML = `
    <div class="page-header">
      <div class="page-header-text">
        <h1 class="page-heading">Marks Entry</h1>
        <p class="page-subtitle">Enter and validate obtained marks against the examination maximum.</p>
      </div>
      <div class="page-actions">
        <button type="button" class="btn btn--outline" data-nav="exams/results">View Results</button>
      </div>
    </div>

    ${canManage ? '' : readOnlyBanner('Marks Entry')}

    <div class="card mb-20">
      <div class="form-grid">
        <div class="form-field">
          <label class="form-label" for="me-exam">Select Examination</label>
          <select id="me-exam" class="form-select">
            ${state.db.examinations
              .map(
                (ex) => `<option value="${esc(ex.id)}"${ex.id === exam?.id ? ' selected' : ''}>${esc(ex.title)} — ${esc(getClassName(ex.classId))} (${esc(formatDate(ex.date))})</option>`
              )
              .join('')}
          </select>
        </div>
        ${
          exam
            ? `<div style="display:flex;align-items:flex-end;gap:18px;padding-bottom:6px;flex-wrap:wrap;font-size:13.5px;color:var(--color-text-secondary);">
                <span>Subject: <strong style="color:var(--color-text-primary);">${esc(getSubjectName(exam.subjectId))}</strong></span>
                <span class="num">Max Marks: <strong style="color:var(--color-text-primary);">${exam.maxMarks}</strong></span>
                <span class="num">Pass: <strong style="color:var(--color-text-primary);">${exam.passingMarks}</strong></span>
                ${statusBadge(exam.status)}
              </div>`
            : ''
        }
      </div>
    </div>

    <div class="card card--flush">
      ${
        !exam || roster.length === 0
          ? emptyState({ iconName: 'exams', title: 'No students matched this examination', message: 'Check the examination class/course assignment or enroll students first.' })
          : `
            <form id="marks-form">
              <div class="table-responsive">
                <table class="data-table">
                  <thead><tr><th>Student ID</th><th>Student Name</th><th style="width:150px;">Obtained (/${exam.maxMarks})</th><th class="col-right">%</th><th>Grade</th><th>Remarks</th></tr></thead>
                  <tbody>
                    ${roster
                      .map((stu) => {
                        const existing = state.db.results.find((r) => r.examId === exam.id && r.studentId === stu.id);
                        const val = existing !== undefined ? existing.obtainedMarks : '';
                        const pct = val !== '' ? Math.round((Number(val) / exam.maxMarks) * 1000) / 10 : null;
                        const grade = pct !== null ? computeGrade(pct, state.db.settings.gradingScale).grade : '—';
                        return `
                          <tr data-mark-row="${esc(stu.id)}">
                            <td class="mono-id">${esc(stu.studentId)}</td>
                            <td><strong>${esc(stu.fullName)}</strong></td>
                            <td>
                              <input type="number" min="0" max="${exam.maxMarks}" step="1" class="form-input form-input--sm num" data-mark-input="${esc(stu.id)}" value="${val === '' ? '' : val}" placeholder="0–${exam.maxMarks}" ${canManage ? '' : 'disabled'} />
                            </td>
                            <td class="col-right num" data-mark-pct="${esc(stu.id)}">${pct !== null ? `${pct}%` : '—'}</td>
                            <td data-mark-grade="${esc(stu.id)}"><strong>${esc(grade)}</strong></td>
                            <td><input type="text" class="form-input form-input--sm" data-mark-remark="${esc(stu.id)}" value="${esc(existing?.remarks || '')}" placeholder="Optional remark" ${canManage ? '' : 'disabled'} /></td>
                          </tr>`;
                      })
                      .join('')}
                  </tbody>
                </table>
              </div>
              <div class="pagination-bar">
                <label class="checkbox-label">
                  <input type="checkbox" id="me-mark-completed" ${exam.status === 'Completed' ? 'checked' : ''} ${canManage ? '' : 'disabled'} />
                  Mark examination as Completed after saving
                </label>
                <button type="submit" class="btn btn--primary" ${canManage ? '' : 'disabled'}>${icon('check', 16)} Save Marks</button>
              </div>
            </form>
          `
      }
    </div>
  `;

  container.querySelector('#me-exam')?.addEventListener('change', (e) => {
    ev.marksExamId = e.target.value;
    renderMarksEntry(container, ctx);
  });

  if (exam) {
    container.querySelectorAll('[data-mark-input]').forEach((inp) => {
      inp.addEventListener('input', () => {
        const sid = inp.dataset.markInput;
        const pctEl = container.querySelector(`[data-mark-pct="${sid}"]`);
        const gradeEl = container.querySelector(`[data-mark-grade="${sid}"]`);
        if (inp.value === '') {
          pctEl.textContent = '—';
          gradeEl.textContent = '—';
          inp.style.borderColor = '';
          return;
        }
        const n = Number(inp.value);
        if (!Number.isFinite(n) || n < 0 || n > exam.maxMarks) {
          inp.style.borderColor = 'var(--color-danger)';
          pctEl.textContent = 'Invalid';
          gradeEl.textContent = '—';
          return;
        }
        inp.style.borderColor = '';
        const pct = Math.round((n / exam.maxMarks) * 1000) / 10;
        pctEl.textContent = `${pct}%`;
        gradeEl.innerHTML = `<strong>${esc(computeGrade(pct, state.db.settings.gradingScale).grade)}</strong>`;
      });
    });

    container.querySelector('#marks-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!canManage) return;
      let savedCount = 0;
      for (const stu of roster) {
        const inp = container.querySelector(`[data-mark-input="${stu.id}"]`);
        const rem = container.querySelector(`[data-mark-remark="${stu.id}"]`);
        if (!inp || inp.value === '') continue;
        const n = Number(inp.value);
        if (!Number.isFinite(n) || n < 0 || n > exam.maxMarks) {
          inp.focus();
          showToast('Invalid marks', `${stu.fullName}'s marks must be between 0 and ${exam.maxMarks}.`, 'error');
          return;
        }
        const idx = state.db.results.findIndex((r) => r.examId === exam.id && r.studentId === stu.id);
        const rec = { id: idx !== -1 ? state.db.results[idx].id : generateUid('res'), examId: exam.id, studentId: stu.id, obtainedMarks: n, remarks: rem?.value.trim() || '' };
        if (idx !== -1) state.db.results[idx] = rec;
        else state.db.results.push(rec);
        savedCount++;
      }
      if (container.querySelector('#me-mark-completed')?.checked) {
        updateRecord('examinations', exam.id, { status: 'Completed' });
      }
      persistDb();
      logActivity('Exam', `Saved marks for ${exam.title}`, `${savedCount} student score${savedCount === 1 ? '' : 's'} updated`, 'exams/results');
      showToast('Marks saved', `Updated ${savedCount} student result${savedCount === 1 ? '' : 's'}.`, 'success');
      emit('data');
      renderMarksEntry(container, ctx);
    });
  }
}

function renderResults(container, ctx) {
  const ev = state.viewState.exams;
  const s = state.db.settings;

  const rows = state.db.results
    .map((r) => {
      const exam = state.db.examinations.find((e) => e.id === r.examId);
      const stu = getStudentById(r.studentId);
      if (!exam || !stu) return null;
      const pct = Math.round((Number(r.obtainedMarks) / Math.max(1, Number(exam.maxMarks))) * 1000) / 10;
      const grade = computeGrade(pct, s.gradingScale);
      const pass = Number(r.obtainedMarks) >= Number(exam.passingMarks);
      return { ...r, exam, stu, pct, grade, pass };
    })
    .filter((r) => {
      if (!r) return false;
      if (ev.resultExamId && r.examId !== ev.resultExamId) return false;
      if (ev.resultClassId && r.stu.classId !== ev.resultClassId) return false;
      if (ev.resultStudentId && r.studentId !== ev.resultStudentId) return false;
      return true;
    });

  const avg = rows.length ? Math.round((rows.reduce((sum, r) => sum + r.pct, 0) / rows.length) * 10) / 10 : 0;
  const passRate = rows.length ? Math.round((rows.filter((r) => r.pass).length / rows.length) * 100) : 0;

  container.innerHTML = `
    <div class="page-header">
      <div class="page-header-text">
        <h1 class="page-heading">Examination Results</h1>
        <p class="page-subtitle">Grades are computed using the configurable demonstration grading scale in System Settings.</p>
      </div>
      <div class="page-actions">
        <button type="button" class="btn btn--outline" data-nav="settings">Grading Scale</button>
        <button type="button" class="btn btn--primary" data-nav="exams/report-cards">${icon('award', 16)} Report Cards</button>
      </div>
    </div>

    <div class="summary-strip">
      <div class="summary-tile"><span class="summary-tile-label">Total Results</span><span class="summary-tile-value">${rows.length}</span></div>
      <div class="summary-tile"><span class="summary-tile-label">Average Score</span><span class="summary-tile-value">${rows.length ? `${avg}%` : '&mdash;'}</span></div>
      <div class="summary-tile"><span class="summary-tile-label">Pass Rate</span><span class="summary-tile-value">${rows.length ? `${passRate}%` : '&mdash;'}</span></div>
    </div>

    <div class="card card--flush">
      <div class="toolbar">
        <div class="toolbar-filters">
          <select id="res-exam" class="form-select">${selectOptions(state.db.examinations, ev.resultExamId, 'All Examinations', 'title', 'id')}</select>
          <select id="res-class" class="form-select">${selectOptions(state.db.classes, ev.resultClassId, 'All Classes')}</select>
          <select id="res-stu" class="form-select">${selectOptions(state.db.students, ev.resultStudentId, 'All Students', 'fullName', 'id')}</select>
        </div>
      </div>
      ${
        rows.length === 0
          ? emptyState({ iconName: 'exams', title: 'No results match', message: 'Enter marks for an examination or clear filters.' })
          : `<div class="table-responsive">
              <table class="data-table">
                <thead><tr><th>Student</th><th>Examination</th><th>Subject</th><th class="col-right">Marks</th><th class="col-right">%</th><th>Grade</th><th>Status</th></tr></thead>
                <tbody>
                  ${rows
                    .map(
                      (r) => `
                    <tr>
                      <td><strong>${esc(r.stu.fullName)}</strong><div class="person-cell-sub mono-id">${esc(r.stu.studentId)}</div></td>
                      <td>${esc(r.exam.title)}</td>
                      <td>${esc(getSubjectName(r.exam.subjectId))}</td>
                      <td class="col-right num">${r.obtainedMarks} / ${r.exam.maxMarks}</td>
                      <td class="col-right num">${r.pct}%</td>
                      <td><strong>${esc(r.grade.grade)}</strong> <span style="font-size:12px;color:var(--color-text-muted);">${esc(r.grade.remark)}</span></td>
                      <td>${statusBadge(r.pass ? 'Pass' : 'Fail')}</td>
                    </tr>`
                    )
                    .join('')}
                </tbody>
              </table>
            </div>`
      }
    </div>
  `;

  container.querySelector('#res-exam').addEventListener('change', (e) => { ev.resultExamId = e.target.value; renderResults(container, ctx); });
  container.querySelector('#res-class').addEventListener('change', (e) => { ev.resultClassId = e.target.value; renderResults(container, ctx); });
  container.querySelector('#res-stu').addEventListener('change', (e) => { ev.resultStudentId = e.target.value; renderResults(container, ctx); });
}

function renderReportCards(container, ctx) {
  const ev = state.viewState.exams;
  const s = state.db.settings;
  if (!ev.reportStudentId && state.db.students.length) ev.reportStudentId = state.db.students[0].id;
  const stu = getStudentById(ev.reportStudentId);

  const terms = [...new Set(state.db.examinations.map((e) => e.term).filter(Boolean))];
  const rows = stu
    ? state.db.results
        .map((r) => {
          const exam = state.db.examinations.find((e) => e.id === r.examId);
          if (!exam || r.studentId !== stu.id) return null;
          if (ev.reportTerm && exam.term !== ev.reportTerm) return null;
          const pct = Math.round((Number(r.obtainedMarks) / Math.max(1, Number(exam.maxMarks))) * 1000) / 10;
          const grade = computeGrade(pct, s.gradingScale);
          const pass = Number(r.obtainedMarks) >= Number(exam.passingMarks);
          return { ...r, exam, pct, grade, pass };
        })
        .filter(Boolean)
    : [];

  const totalMax = rows.reduce((sum, r) => sum + Number(r.exam.maxMarks), 0);
  const totalObt = rows.reduce((sum, r) => sum + Number(r.obtainedMarks), 0);
  const overallPct = totalMax ? Math.round((totalObt / totalMax) * 1000) / 10 : 0;
  const overallGrade = computeGrade(overallPct, s.gradingScale);

  const att = stu ? state.db.studentAttendance.filter((a) => a.studentId === stu.id) : [];
  const attRate = att.length ? Math.round((att.filter((a) => a.status === 'Present' || a.status === 'Late').length / att.length) * 100) : null;

  const docHtml = stu
    ? `
      <div class="print-doc" id="report-card-doc">
        <div class="print-doc-head">
          <div class="print-doc-brand">
            <div class="print-doc-logo">${brandLogoSvg(28)}</div>
            <div>
              <div class="print-doc-title">${esc(s.instituteName)}</div>
              <div class="print-doc-meta">${esc(s.instituteSubtitle)} &middot; ${esc(s.address)}</div>
            </div>
          </div>
          <div style="text-align:right;">
            <div style="font-family:var(--font-heading);font-size:17px;font-weight:800;color:var(--color-primary);">ACADEMIC REPORT CARD</div>
            <div class="print-doc-meta">Session ${esc(s.academicYear)}${ev.reportTerm ? ` &middot; ${esc(ev.reportTerm)}` : ''}</div>
            <div class="print-doc-meta num">Issued: ${esc(formatDate(todayISO()))}</div>
          </div>
        </div>

        <dl class="detail-grid" style="margin-bottom:22px;">
          <div class="detail-item"><dt>Student Name</dt><dd><strong>${esc(stu.fullName)}</strong></dd></div>
          <div class="detail-item"><dt>Student ID</dt><dd class="mono-id">${esc(stu.studentId)}</dd></div>
          <div class="detail-item"><dt>Guardian</dt><dd>${esc(stu.guardianName)}</dd></div>
          <div class="detail-item"><dt>Class / Section</dt><dd>${esc(getClassName(stu.classId))} &middot; ${esc(getSectionName(stu.sectionId))}</dd></div>
          <div class="detail-item"><dt>Course</dt><dd>${esc(getCourseName(stu.courseId))}</dd></div>
          <div class="detail-item"><dt>Attendance</dt><dd class="num">${attRate !== null ? `${attRate}% (${att.length} days)` : '—'}</dd></div>
        </dl>

        ${
          rows.length === 0
            ? `<p style="padding:28px;text-align:center;color:var(--color-text-secondary);border:1px solid var(--color-border);border-radius:10px;">No graded examinations recorded for this student in the selected term.</p>`
            : `
              <table class="data-table" style="border:1px solid var(--color-border);margin-bottom:18px;">
                <thead>
                  <tr><th>Subject</th><th>Examination</th><th class="col-right">Max</th><th class="col-right">Obtained</th><th class="col-right">%</th><th>Grade</th><th>Status</th></tr>
                </thead>
                <tbody>
                  ${rows
                    .map(
                      (r) => `
                    <tr>
                      <td><strong>${esc(getSubjectName(r.exam.subjectId))}</strong></td>
                      <td>${esc(r.exam.title)}</td>
                      <td class="col-right num">${r.exam.maxMarks}</td>
                      <td class="col-right num">${r.obtainedMarks}</td>
                      <td class="col-right num">${r.pct}%</td>
                      <td><strong>${esc(r.grade.grade)}</strong></td>
                      <td>${statusBadge(r.pass ? 'Pass' : 'Fail')}</td>
                    </tr>`
                    )
                    .join('')}
                  <tr style="background:var(--color-secondary);">
                    <td colspan="2"><strong>Overall Total</strong></td>
                    <td class="col-right num"><strong>${totalMax}</strong></td>
                    <td class="col-right num"><strong>${totalObt}</strong></td>
                    <td class="col-right num"><strong>${overallPct}%</strong></td>
                    <td><strong>${esc(overallGrade.grade)}</strong></td>
                    <td><strong>${esc(overallGrade.remark)}</strong></td>
                  </tr>
                </tbody>
              </table>
            `
        }

        <p style="font-size:12px;color:var(--color-text-muted);margin-top:14px;">
          Demo grading scale: ${s.gradingScale.map((g) => `${esc(g.grade)} (&ge;${g.min}%)`).join(' &middot; ')}. Illustrative demonstration transcript only.
        </p>

        <div class="print-signatures">
          <div class="print-sig-line">Class Teacher</div>
          <div class="print-sig-line">Controller of Examinations</div>
          <div class="print-sig-line">Principal / Director</div>
        </div>
        <p style="font-size:11.5px;color:var(--color-text-muted);text-align:center;margin-top:24px;">Designed &amp; Developed by Ali Hassan</p>
      </div>
    `
    : '';

  container.innerHTML = `
    <div class="page-header">
      <div class="page-header-text">
        <h1 class="page-heading">Report Cards</h1>
        <p class="page-subtitle">Generate and print student academic transcripts using your browser&rsquo;s native print dialog.</p>
      </div>
      <div class="page-actions">
        <button type="button" class="btn btn--primary" id="btn-print-rc" ${stu ? '' : 'disabled'}>${icon('printer', 16)} Print Report Card</button>
      </div>
    </div>

    <div class="card mb-20">
      <div class="form-grid">
        <div class="form-field">
          <label class="form-label" for="rc-stu">Student</label>
          <select id="rc-stu" class="form-select">${selectOptions(state.db.students.map((st) => ({ id: st.id, name: `${st.studentId} — ${st.fullName}` })), ev.reportStudentId, null)}</select>
        </div>
        <div class="form-field">
          <label class="form-label" for="rc-term">Term Filter</label>
          <select id="rc-term" class="form-select">${selectOptions(terms, ev.reportTerm, 'All Terms')}</select>
        </div>
      </div>
    </div>

    ${docHtml}
  `;

  container.querySelector('#rc-stu')?.addEventListener('change', (e) => { ev.reportStudentId = e.target.value; renderReportCards(container, ctx); });
  container.querySelector('#rc-term')?.addEventListener('change', (e) => { ev.reportTerm = e.target.value; renderReportCards(container, ctx); });
  container.querySelector('#btn-print-rc')?.addEventListener('click', () => printDocument(docHtml));
}

export function renderExaminations(container, subRoute, ctx) {
  if (subRoute === 'marks') return renderMarksEntry(container, ctx);
  if (subRoute === 'results') return renderResults(container, ctx);
  if (subRoute === 'report-cards') return renderReportCards(container, ctx);
  return renderExamManagement(container, ctx);
}
