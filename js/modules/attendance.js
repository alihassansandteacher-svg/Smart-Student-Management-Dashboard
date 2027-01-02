/* ==========================================================================
   Attendance Management Module
   Student Attendance, Staff Attendance, and Attendance Reports (with CSV/Print)
   Prevents duplicate (date, personId) entries by upserting cleanly.
   ========================================================================== */

import {
  emptyState,
  printDocument,
  readOnlyBanner,
  selectOptions,
  statusBadge,
} from '../components.js';
import { icon } from '../icons.js';
import { showToast } from '../notifications.js';
import {
  can,
  emit,
  getClassName,
  getSectionName,
  logActivity,
  persistDb,
  state,
} from '../state.js';
import { downloadFile, esc, formatDate, offsetDateISO, toCsv, todayISO } from '../validation.js';

const STATUSES = ['Present', 'Absent', 'Late', 'Leave'];

function renderStudentAttendance(container, ctx) {
  const av = state.viewState.attendance;
  const canManage = can('attendance', 'manage');
  const sections = state.db.sections.filter((s) => !av.classId || s.classId === av.classId);

  const roster = state.db.students
    .filter((s) => s.status === 'Active' && (!av.classId || s.classId === av.classId) && (!av.sectionId || s.sectionId === av.sectionId))
    .sort((a, b) => a.studentId.localeCompare(b.studentId));

  const existingMap = new Map();
  state.db.studentAttendance
    .filter((a) => a.date === av.date)
    .forEach((a) => existingMap.set(a.studentId, a));

  const savedForRoster = roster.filter((s) => existingMap.has(s.id)).length;
  const getEntry = (studentId) => {
    const key = `${av.date}|${studentId}`;
    if (av.draft[key]) return av.draft[key];
    const ex = existingMap.get(studentId);
    return { status: ex ? ex.status : 'Present', remark: ex ? ex.remark || '' : '' };
  };

  const counts = { Present: 0, Absent: 0, Late: 0, Leave: 0 };
  roster.forEach((s) => {
    const st = getEntry(s.id).status;
    if (counts[st] !== undefined) counts[st]++;
  });

  container.innerHTML = `
    <div class="page-header">
      <div class="page-header-text">
        <h1 class="page-heading">Student Attendance</h1>
        <p class="page-subtitle">Mark daily attendance by date, class, and section. Saving updates existing entries to prevent duplicates.</p>
      </div>
      <div class="page-actions">
        <button type="button" class="btn btn--outline" data-nav="attendance/reports">View Reports</button>
        <button type="button" class="btn btn--secondary" id="btn-mark-all-present" ${canManage && roster.length ? '' : 'disabled'}>Mark All Present</button>
        <button type="button" class="btn btn--primary" id="btn-save-att" ${canManage && roster.length ? '' : 'disabled'}>${icon('check', 16)} Save Attendance</button>
      </div>
    </div>

    ${canManage ? '' : readOnlyBanner('Student Attendance')}

    <div class="card mb-20">
      <div class="form-grid form-grid--3">
        <div class="form-field">
          <label class="form-label" for="att-date">Attendance Date</label>
          <input id="att-date" type="date" class="form-input" value="${esc(av.date)}" max="${todayISO()}" />
        </div>
        <div class="form-field">
          <label class="form-label" for="att-class">Class</label>
          <select id="att-class" class="form-select">${selectOptions(state.db.classes, av.classId, 'All Active Classes')}</select>
        </div>
        <div class="form-field">
          <label class="form-label" for="att-section">Section</label>
          <select id="att-section" class="form-select">${selectOptions(sections, av.sectionId, 'All Sections')}</select>
        </div>
      </div>
    </div>

    <div class="summary-strip">
      <div class="summary-tile"><span class="summary-tile-label">Roster Loaded</span><span class="summary-tile-value">${roster.length}</span><span class="summary-tile-sub">${savedForRoster ? `${savedForRoster} already saved` : 'Not saved yet'}</span></div>
      <div class="summary-tile"><span class="summary-tile-label">Present</span><span class="summary-tile-value" style="color:var(--color-success-text);">${counts.Present}</span></div>
      <div class="summary-tile"><span class="summary-tile-label">Late</span><span class="summary-tile-value" style="color:var(--color-warning-text);">${counts.Late}</span></div>
      <div class="summary-tile"><span class="summary-tile-label">Absent / Leave</span><span class="summary-tile-value" style="color:var(--color-danger-text);">${counts.Absent} / ${counts.Leave}</span></div>
    </div>

    <div class="card card--flush">
      ${
        roster.length === 0
          ? emptyState({ iconName: 'attendance', title: 'No active students in selection', message: 'Choose a different class or section to load students.' })
          : `<div class="table-responsive">
              <table class="data-table">
                <thead><tr><th>Student ID</th><th>Student Name</th><th>Class / Section</th><th>Attendance Status</th><th>Remark</th></tr></thead>
                <tbody>
                  ${roster
                    .map((s) => {
                      const entry = getEntry(s.id);
                      return `
                        <tr>
                          <td class="mono-id">${esc(s.studentId)}</td>
                          <td><strong>${esc(s.fullName)}</strong></td>
                          <td>${esc(getClassName(s.classId))} &middot; ${esc(getSectionName(s.sectionId))}</td>
                          <td>
                            <div class="att-toggle-group" role="group" aria-label="Status for ${esc(s.fullName)}">
                              ${STATUSES.map(
                                (st) => `<button type="button" class="att-btn${entry.status === st ? ' is-selected' : ''}" data-att-stu="${esc(s.id)}" data-status="${st}" ${canManage ? '' : 'disabled'}>${st}</button>`
                              ).join('')}
                            </div>
                          </td>
                          <td>
                            <input type="text" class="form-input form-input--sm" placeholder="Optional note..." value="${esc(entry.remark)}" data-att-remark="${esc(s.id)}" ${canManage ? '' : 'disabled'} />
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

  container.querySelector('#att-date').addEventListener('change', (e) => {
    av.date = e.target.value || todayISO();
    renderStudentAttendance(container, ctx);
  });
  container.querySelector('#att-class').addEventListener('change', (e) => {
    av.classId = e.target.value;
    av.sectionId = '';
    renderStudentAttendance(container, ctx);
  });
  container.querySelector('#att-section').addEventListener('change', (e) => {
    av.sectionId = e.target.value;
    renderStudentAttendance(container, ctx);
  });

  container.querySelectorAll('[data-att-remark]').forEach((inp) => {
    inp.addEventListener('input', () => {
      const sid = inp.dataset.attRemark;
      const cur = getEntry(sid);
      av.draft[`${av.date}|${sid}`] = { ...cur, remark: inp.value };
    });
  });

  container.onclick = (e) => {
    const btn = e.target.closest('[data-att-stu]');
    if (btn && !btn.disabled) {
      const sid = btn.dataset.attStu;
      const st = btn.dataset.status;
      const cur = getEntry(sid);
      av.draft[`${av.date}|${sid}`] = { ...cur, status: st };
      renderStudentAttendance(container, ctx);
      return;
    }
    if (e.target.closest('#btn-mark-all-present')) {
      roster.forEach((s) => {
        const cur = getEntry(s.id);
        av.draft[`${av.date}|${s.id}`] = { ...cur, status: 'Present' };
      });
      renderStudentAttendance(container, ctx);
      return;
    }
    if (e.target.closest('#btn-save-att')) {
      roster.forEach((s) => {
        const entry = getEntry(s.id);
        const idx = state.db.studentAttendance.findIndex((a) => a.date === av.date && a.studentId === s.id);
        const record = {
          id: `att_${av.date}_${s.id}`,
          date: av.date,
          studentId: s.id,
          classId: s.classId,
          sectionId: s.sectionId,
          status: entry.status,
          remark: entry.remark.trim(),
        };
        if (idx !== -1) state.db.studentAttendance[idx] = record;
        else state.db.studentAttendance.push(record);
        delete av.draft[`${av.date}|${s.id}`];
      });
      persistDb();
      const scope = av.classId ? getClassName(av.classId) : 'All Classes';
      logActivity('Attendance', `Saved student attendance (${scope})`, `${formatDate(av.date)} · ${roster.length} students`, 'attendance/students');
      showToast('Attendance saved', `Recorded ${roster.length} student entries for ${formatDate(av.date)}.`, 'success');
      emit('data');
      renderStudentAttendance(container, ctx);
    }
  };
}

function renderStaffAttendance(container, ctx) {
  const av = state.viewState.attendance;
  const canManage = can('attendance', 'manage');
  const depts = [...new Set(state.db.employees.map((e) => e.department).filter(Boolean))].sort();
  const roster = state.db.employees.filter((e) => e.status !== 'Inactive' && (!av.staffDept || e.department === av.staffDept));

  const existingMap = new Map();
  state.db.staffAttendance
    .filter((a) => a.date === av.staffDate)
    .forEach((a) => existingMap.set(a.employeeId, a));

  const getEntry = (empId) => {
    const key = `${av.staffDate}|${empId}`;
    if (av.staffDraft[key]) return av.staffDraft[key];
    const ex = existingMap.get(empId);
    return { status: ex ? ex.status : 'Present', remark: ex ? ex.remark || '' : '' };
  };

  container.innerHTML = `
    <div class="page-header">
      <div class="page-header-text">
        <h1 class="page-heading">Staff Attendance</h1>
        <p class="page-subtitle">Record daily attendance for teachers and administrative staff.</p>
      </div>
      <div class="page-actions">
        <button type="button" class="btn btn--secondary" id="btn-staff-all-present" ${canManage && roster.length ? '' : 'disabled'}>Mark All Present</button>
        <button type="button" class="btn btn--primary" id="btn-save-staff-att" ${canManage && roster.length ? '' : 'disabled'}>${icon('check', 16)} Save Attendance</button>
      </div>
    </div>

    ${canManage ? '' : readOnlyBanner('Staff Attendance')}

    <div class="card mb-20">
      <div class="form-grid">
        <div class="form-field">
          <label class="form-label" for="satt-date">Date</label>
          <input id="satt-date" type="date" class="form-input" value="${esc(av.staffDate)}" max="${todayISO()}" />
        </div>
        <div class="form-field">
          <label class="form-label" for="satt-dept">Department</label>
          <select id="satt-dept" class="form-select">${selectOptions(depts, av.staffDept, 'All Departments')}</select>
        </div>
      </div>
    </div>

    <div class="card card--flush">
      <div class="table-responsive">
        <table class="data-table">
          <thead><tr><th>Employee ID</th><th>Name</th><th>Department</th><th>Status</th><th>Remark</th></tr></thead>
          <tbody>
            ${roster
              .map((emp) => {
                const entry = getEntry(emp.id);
                return `
                  <tr>
                    <td class="mono-id">${esc(emp.employeeId)}</td>
                    <td><strong>${esc(emp.fullName)}</strong><div class="person-cell-sub">${esc(emp.designation)}</div></td>
                    <td>${esc(emp.department)}</td>
                    <td>
                      <div class="att-toggle-group">
                        ${STATUSES.map(
                          (st) => `<button type="button" class="att-btn${entry.status === st ? ' is-selected' : ''}" data-satt-emp="${esc(emp.id)}" data-status="${st}" ${canManage ? '' : 'disabled'}>${st}</button>`
                        ).join('')}
                      </div>
                    </td>
                    <td><input type="text" class="form-input form-input--sm" value="${esc(entry.remark)}" data-satt-remark="${esc(emp.id)}" placeholder="Optional note..." ${canManage ? '' : 'disabled'} /></td>
                  </tr>`;
              })
              .join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;

  container.querySelector('#satt-date').addEventListener('change', (e) => {
    av.staffDate = e.target.value || todayISO();
    renderStaffAttendance(container, ctx);
  });
  container.querySelector('#satt-dept').addEventListener('change', (e) => {
    av.staffDept = e.target.value;
    renderStaffAttendance(container, ctx);
  });
  container.querySelectorAll('[data-satt-remark]').forEach((inp) => {
    inp.addEventListener('input', () => {
      const id = inp.dataset.sattRemark;
      av.staffDraft[`${av.staffDate}|${id}`] = { ...getEntry(id), remark: inp.value };
    });
  });

  container.onclick = (e) => {
    const btn = e.target.closest('[data-satt-emp]');
    if (btn && !btn.disabled) {
      const id = btn.dataset.sattEmp;
      av.staffDraft[`${av.staffDate}|${id}`] = { ...getEntry(id), status: btn.dataset.status };
      renderStaffAttendance(container, ctx);
      return;
    }
    if (e.target.closest('#btn-staff-all-present')) {
      roster.forEach((emp) => {
        av.staffDraft[`${av.staffDate}|${emp.id}`] = { ...getEntry(emp.id), status: 'Present' };
      });
      renderStaffAttendance(container, ctx);
      return;
    }
    if (e.target.closest('#btn-save-staff-att')) {
      roster.forEach((emp) => {
        const entry = getEntry(emp.id);
        const idx = state.db.staffAttendance.findIndex((a) => a.date === av.staffDate && a.employeeId === emp.id);
        const rec = { id: `satt_${av.staffDate}_${emp.id}`, date: av.staffDate, employeeId: emp.id, status: entry.status, remark: entry.remark.trim() };
        if (idx !== -1) state.db.staffAttendance[idx] = rec;
        else state.db.staffAttendance.push(rec);
        delete av.staffDraft[`${av.staffDate}|${emp.id}`];
      });
      persistDb();
      logActivity('Attendance', 'Saved staff attendance', `${formatDate(av.staffDate)} · ${roster.length} staff`, 'attendance/staff');
      showToast('Staff attendance saved', `${roster.length} entries saved for ${formatDate(av.staffDate)}.`, 'success');
      emit('data');
      renderStaffAttendance(container, ctx);
    }
  };
}

function renderAttendanceReports(container, ctx) {
  const av = state.viewState.attendance;
  if (!av.reportFrom) av.reportFrom = offsetDateISO(-14);
  if (!av.reportTo) av.reportTo = todayISO();

  const sections = state.db.sections.filter((s) => !av.reportClassId || s.classId === av.reportClassId);
  const rows = state.db.studentAttendance.filter((a) => {
    if (av.reportFrom && a.date < av.reportFrom) return false;
    if (av.reportTo && a.date > av.reportTo) return false;
    if (av.reportStudentId && a.studentId !== av.reportStudentId) return false;
    if (av.reportClassId && a.classId !== av.reportClassId) return false;
    if (av.reportSectionId && a.sectionId !== av.reportSectionId) return false;
    if (av.reportStatus && a.status !== av.reportStatus) return false;
    return true;
  });

  const present = rows.filter((r) => r.status === 'Present').length;
  const late = rows.filter((r) => r.status === 'Late').length;
  const absent = rows.filter((r) => r.status === 'Absent').length;
  const leave = rows.filter((r) => r.status === 'Leave').length;
  const rate = rows.length ? Math.round(((present + late) / rows.length) * 100) : 0;

  // Group by student
  const byStudent = new Map();
  rows.forEach((r) => {
    if (!byStudent.has(r.studentId)) byStudent.set(r.studentId, { Present: 0, Late: 0, Absent: 0, Leave: 0, total: 0 });
    const g = byStudent.get(r.studentId);
    g[r.status] = (g[r.status] || 0) + 1;
    g.total++;
  });

  const summaryRows = [...byStudent.entries()]
    .map(([studentId, counts]) => {
      const stu = state.db.students.find((s) => s.id === studentId);
      const pct = counts.total ? Math.round(((counts.Present + counts.Late) / counts.total) * 100) : 0;
      return { stu, studentId, counts, pct };
    })
    .filter((x) => x.stu)
    .sort((a, b) => a.stu.studentId.localeCompare(b.stu.studentId));

  const tableMarkup =
    av.reportMode === 'summary'
      ? `<table class="data-table">
          <thead><tr><th>Student ID</th><th>Student Name</th><th>Class</th><th class="col-right">Present</th><th class="col-right">Late</th><th class="col-right">Absent</th><th class="col-right">Leave</th><th class="col-right">Rate</th></tr></thead>
          <tbody>
            ${summaryRows
              .map(
                (r) => `
              <tr>
                <td class="mono-id">${esc(r.stu.studentId)}</td>
                <td><strong>${esc(r.stu.fullName)}</strong></td>
                <td>${esc(getClassName(r.stu.classId))}</td>
                <td class="col-right num">${r.counts.Present}</td>
                <td class="col-right num">${r.counts.Late}</td>
                <td class="col-right num">${r.counts.Absent}</td>
                <td class="col-right num">${r.counts.Leave}</td>
                <td class="col-right">${statusBadge(r.pct >= 80 ? 'Present' : r.pct >= 65 ? 'Late' : 'Absent').replace(/>.*?</, `>${r.pct}%<`)}</td>
              </tr>`
              )
              .join('')}
          </tbody>
        </table>`
      : `<table class="data-table">
          <thead><tr><th>Date</th><th>Student</th><th>Class</th><th>Status</th><th>Remark</th></tr></thead>
          <tbody>
            ${[...rows]
              .sort((a, b) => b.date.localeCompare(a.date))
              .slice(0, 100)
              .map((r) => {
                const stu = state.db.students.find((s) => s.id === r.studentId);
                return `<tr><td class="num">${esc(formatDate(r.date))}</td><td>${esc(stu?.fullName || 'Removed')}</td><td>${esc(getClassName(r.classId))}</td><td>${statusBadge(r.status)}</td><td>${esc(r.remark || '—')}</td></tr>`;
              })
              .join('')}
          </tbody>
        </table>`;

  container.innerHTML = `
    <div class="page-header">
      <div class="page-header-text">
        <h1 class="page-heading">Attendance Reports</h1>
        <p class="page-subtitle">Filter attendance by date range, class, section, student, or status.</p>
      </div>
      <div class="page-actions">
        <button type="button" class="btn btn--outline" id="btn-att-export">${icon('download', 16)} Export CSV</button>
        <button type="button" class="btn btn--primary" id="btn-att-print">${icon('printer', 16)} Print Report</button>
      </div>
    </div>

    <div class="card mb-20">
      <div class="form-grid form-grid--3">
        <div class="form-field"><label class="form-label" for="ar-from">From Date</label><input id="ar-from" type="date" class="form-input" value="${esc(av.reportFrom)}" /></div>
        <div class="form-field"><label class="form-label" for="ar-to">To Date</label><input id="ar-to" type="date" class="form-input" value="${esc(av.reportTo)}" /></div>
        <div class="form-field"><label class="form-label" for="ar-stu">Student</label><select id="ar-stu" class="form-select">${selectOptions(state.db.students, av.reportStudentId, 'All Students', 'fullName', 'id')}</select></div>
        <div class="form-field"><label class="form-label" for="ar-cls">Class</label><select id="ar-cls" class="form-select">${selectOptions(state.db.classes, av.reportClassId, 'All Classes')}</select></div>
        <div class="form-field"><label class="form-label" for="ar-sec">Section</label><select id="ar-sec" class="form-select">${selectOptions(sections, av.reportSectionId, 'All Sections')}</select></div>
        <div class="form-field"><label class="form-label" for="ar-status">Status</label><select id="ar-status" class="form-select">${selectOptions(STATUSES, av.reportStatus, 'All Statuses')}</select></div>
      </div>
    </div>

    <div class="summary-strip">
      <div class="summary-tile"><span class="summary-tile-label">Overall Rate</span><span class="summary-tile-value">${rate}%</span><span class="summary-tile-sub">${rows.length} total records</span></div>
      <div class="summary-tile"><span class="summary-tile-label">Present</span><span class="summary-tile-value">${present}</span></div>
      <div class="summary-tile"><span class="summary-tile-label">Late</span><span class="summary-tile-value">${late}</span></div>
      <div class="summary-tile"><span class="summary-tile-label">Absent / Leave</span><span class="summary-tile-value">${absent} / ${leave}</span></div>
    </div>

    <div class="card card--flush">
      <div class="card-header card-header--bordered">
        <h2 class="card-title">${av.reportMode === 'summary' ? 'Student Percentage Summary' : 'Daily Attendance Log'}</h2>
        <div class="segmented">
          <button type="button" class="segmented-btn${av.reportMode === 'summary' ? ' is-active' : ''}" data-ar-mode="summary">Summary</button>
          <button type="button" class="segmented-btn${av.reportMode === 'log' ? ' is-active' : ''}" data-ar-mode="log">Raw Log</button>
        </div>
      </div>
      ${rows.length === 0 ? emptyState({ iconName: 'attendance', title: 'No attendance records match', message: 'Expand the date range or clear one of the filters.' }) : `<div class="table-responsive">${tableMarkup}</div>`}
    </div>
  `;

  const bind = (id, key, clearSec = false) => {
    container.querySelector(`#${id}`).addEventListener('change', (e) => {
      av[key] = e.target.value;
      if (clearSec) av.reportSectionId = '';
      renderAttendanceReports(container, ctx);
    });
  };
  bind('ar-from', 'reportFrom');
  bind('ar-to', 'reportTo');
  bind('ar-stu', 'reportStudentId');
  bind('ar-cls', 'reportClassId', true);
  bind('ar-sec', 'reportSectionId');
  bind('ar-status', 'reportStatus');

  container.onclick = (e) => {
    const mode = e.target.closest('[data-ar-mode]')?.dataset.arMode;
    if (mode) {
      av.reportMode = mode;
      renderAttendanceReports(container, ctx);
      return;
    }
    if (e.target.closest('#btn-att-export')) {
      const csv = toCsv(
        ['Student ID', 'Student Name', 'Class', 'Present', 'Late', 'Absent', 'Leave', 'Total', 'Rate (%)'],
        summaryRows.map((r) => [r.stu.studentId, r.stu.fullName, getClassName(r.stu.classId), r.counts.Present, r.counts.Late, r.counts.Absent, r.counts.Leave, r.counts.total, r.pct])
      );
      downloadFile(`vision-attendance-${todayISO()}.csv`, csv, 'text/csv;charset=utf-8');
      showToast('CSV exported', `${summaryRows.length} student attendance summaries exported.`, 'success');
      return;
    }
    if (e.target.closest('#btn-att-print')) {
      printDocument(`
        <div class="print-doc">
          <h2 style="margin-bottom:4px;">${esc(state.db.settings.instituteName)} — Attendance Report</h2>
          <p class="print-doc-meta" style="margin-bottom:16px;">${esc(formatDate(av.reportFrom))} to ${esc(formatDate(av.reportTo))} &middot; Overall Rate: ${rate}%</p>
          ${tableMarkup}
          <p class="print-doc-meta" style="text-align:center;margin-top:20px;">Designed &amp; Developed by Ali Hassan</p>
        </div>
      `);
    }
  };
}

export function renderAttendance(container, subRoute, ctx) {
  if (subRoute === 'staff') return renderStaffAttendance(container, ctx);
  if (subRoute === 'reports') return renderAttendanceReports(container, ctx);
  return renderStudentAttendance(container, ctx);
}
