/* ==========================================================================
   Reports & Analytics Module
   5 filterable, printable, CSV-exportable report views with native SVG charts
   ========================================================================== */

import { barChartSvg, bindChartTooltips } from '../charts.js';
import { printDocument, selectOptions } from '../components.js';
import { icon } from '../icons.js';
import { showToast } from '../notifications.js';
import { getClassName, state } from '../state.js';
import { computeGrade, downloadFile, esc, formatCurrency, toCsv, todayISO } from '../validation.js';

export function renderReports(container, ctx) {
  const rv = state.viewState.reports;
  const s = state.db.settings;
  const activeStudents = state.db.students.filter((st) => st.status !== 'Archived' && (!rv.classId || st.classId === rv.classId));

  let reportTitle = 'Student Enrollment Report';
  let chartHtml = '';
  let tableHtml = '';
  let csvData = { headers: [], rows: [], file: 'report' };

  if (rv.tab === 'enrollment') {
    reportTitle = 'Student Enrollment Report';
    const byClass = state.db.classes.map((cls) => {
      const list = state.db.students.filter((st) => st.classId === cls.id && st.status !== 'Archived');
      return {
        cls,
        total: list.length,
        active: list.filter((x) => x.status === 'Active').length,
        pending: list.filter((x) => x.status === 'Pending').length,
        graduated: list.filter((x) => x.status === 'Graduated').length,
        male: list.filter((x) => x.gender === 'Male').length,
        female: list.filter((x) => x.gender === 'Female').length,
      };
    });
    chartHtml = barChartSvg(
      byClass.map((b) => ({ label: b.cls.code, fullLabel: b.cls.name, value: b.total, tip: `${b.total} enrolled (${b.active} active)` })),
      { height: 220 }
    );
    tableHtml = `
      <table class="data-table">
        <thead><tr><th>Class</th><th class="col-right">Capacity</th><th class="col-right">Total</th><th class="col-right">Active</th><th class="col-right">Pending</th><th class="col-right">Graduated</th><th class="col-right">M / F</th></tr></thead>
        <tbody>
          ${byClass
            .map(
              (b) => `<tr><td><strong>${esc(b.cls.name)}</strong></td><td class="col-right num">${b.cls.capacity}</td><td class="col-right num"><strong>${b.total}</strong></td><td class="col-right num">${b.active}</td><td class="col-right num">${b.pending}</td><td class="col-right num">${b.graduated}</td><td class="col-right num">${b.male} / ${b.female}</td></tr>`
            )
            .join('')}
        </tbody>
      </table>`;
    csvData = {
      headers: ['Class', 'Capacity', 'Total', 'Active', 'Pending', 'Graduated', 'Male', 'Female'],
      rows: byClass.map((b) => [b.cls.name, b.cls.capacity, b.total, b.active, b.pending, b.graduated, b.male, b.female]),
      file: 'enrollment-report',
    };
  } else if (rv.tab === 'attendance') {
    reportTitle = 'Attendance Summary by Class';
    const byClass = state.db.classes.map((cls) => {
      const rows = state.db.studentAttendance.filter((a) => a.classId === cls.id);
      const present = rows.filter((r) => r.status === 'Present').length;
      const late = rows.filter((r) => r.status === 'Late').length;
      const absent = rows.filter((r) => r.status === 'Absent').length;
      const leave = rows.filter((r) => r.status === 'Leave').length;
      const rate = rows.length ? Math.round(((present + late) / rows.length) * 100) : 0;
      return { cls, total: rows.length, present, late, absent, leave, rate };
    });
    chartHtml = barChartSvg(
      byClass.map((b) => ({ label: b.cls.code, fullLabel: b.cls.name, value: b.rate, tip: `${b.rate}% attendance (${b.total} marks)`, color: '#7652B5' })),
      { height: 220, valueSuffix: '%' }
    );
    tableHtml = `
      <table class="data-table">
        <thead><tr><th>Class</th><th class="col-right">Records</th><th class="col-right">Present</th><th class="col-right">Late</th><th class="col-right">Absent</th><th class="col-right">Leave</th><th class="col-right">Rate</th></tr></thead>
        <tbody>
          ${byClass
            .map(
              (b) => `<tr><td><strong>${esc(b.cls.name)}</strong></td><td class="col-right num">${b.total}</td><td class="col-right num">${b.present}</td><td class="col-right num">${b.late}</td><td class="col-right num">${b.absent}</td><td class="col-right num">${b.leave}</td><td class="col-right num"><strong>${b.rate}%</strong></td></tr>`
            )
            .join('')}
        </tbody>
      </table>`;
    csvData = {
      headers: ['Class', 'Total Records', 'Present', 'Late', 'Absent', 'Leave', 'Rate (%)'],
      rows: byClass.map((b) => [b.cls.name, b.total, b.present, b.late, b.absent, b.leave, b.rate]),
      file: 'attendance-report',
    };
  } else if (rv.tab === 'finance') {
    reportTitle = 'Fee Collection Report (Sample Data)';
    const methods = ['Cash', 'Bank Transfer', 'Online Banking', 'Card', 'Cheque'];
    const byMethod = methods.map((m) => {
      const list = state.db.payments.filter((p) => p.method === m);
      const sum = list.reduce((acc, p) => acc + (Number(p.amount) || 0), 0);
      return { method: m, count: list.length, sum };
    });
    chartHtml = barChartSvg(
      byMethod.map((b) => ({
        label: b.method.replace('Bank Transfer', 'Bank').replace('Online Banking', 'Online'),
        fullLabel: b.method,
        value: Math.round(b.sum / 1000),
        tip: `${formatCurrency(b.sum, s)} (${b.count} receipts)`,
      })),
      { height: 220, formatValue: (v) => `${v}k` }
    );
    const totalAll = byMethod.reduce((a, b) => a + b.sum, 0);
    tableHtml = `
      <table class="data-table">
        <thead><tr><th>Payment Method</th><th class="col-right">Receipts</th><th class="col-right">Total Collected</th><th class="col-right">Share</th></tr></thead>
        <tbody>
          ${byMethod
            .map(
              (b) => `<tr><td><strong>${esc(b.method)}</strong></td><td class="col-right num">${b.count}</td><td class="col-right num"><strong>${esc(formatCurrency(b.sum, s))}</strong></td><td class="col-right num">${totalAll ? Math.round((b.sum / totalAll) * 100) : 0}%</td></tr>`
            )
            .join('')}
        </tbody>
      </table>`;
    csvData = {
      headers: ['Payment Method', 'Receipts', `Total (${s.currency})`],
      rows: byMethod.map((b) => [b.method, b.count, b.sum]),
      file: 'fee-collection-report',
    };
  } else if (rv.tab === 'exams') {
    reportTitle = 'Examination Performance Report';
    const byExam = state.db.examinations.map((ex) => {
      const res = state.db.results.filter((r) => r.examId === ex.id);
      const avg = res.length ? Math.round((res.reduce((acc, r) => acc + (r.obtainedMarks / Math.max(1, ex.maxMarks)) * 100, 0) / res.length) * 10) / 10 : 0;
      const passed = res.filter((r) => r.obtainedMarks >= ex.passingMarks).length;
      return { ex, count: res.length, avg, passed, grade: res.length ? computeGrade(avg, s.gradingScale).grade : '—' };
    });
    chartHtml = barChartSvg(
      byExam.filter((b) => b.count > 0).map((b) => ({ label: b.ex.title.slice(0, 10), fullLabel: b.ex.title, value: Math.round(b.avg), tip: `Avg ${b.avg}% (${b.passed}/${b.count} passed)` })),
      { height: 220, valueSuffix: '%' }
    );
    tableHtml = `
      <table class="data-table">
        <thead><tr><th>Examination</th><th>Class</th><th class="col-right">Graded</th><th class="col-right">Passed</th><th class="col-right">Average</th><th>Avg Grade</th></tr></thead>
        <tbody>
          ${byExam
            .map(
              (b) => `<tr><td><strong>${esc(b.ex.title)}</strong></td><td>${esc(getClassName(b.ex.classId))}</td><td class="col-right num">${b.count}</td><td class="col-right num">${b.passed}</td><td class="col-right num">${b.count ? `${b.avg}%` : '—'}</td><td><strong>${esc(b.grade)}</strong></td></tr>`
            )
            .join('')}
        </tbody>
      </table>`;
    csvData = {
      headers: ['Examination', 'Class', 'Graded', 'Passed', 'Average (%)', 'Average Grade'],
      rows: byExam.map((b) => [b.ex.title, getClassName(b.ex.classId), b.count, b.passed, b.avg, b.grade]),
      file: 'exam-performance-report',
    };
  } else {
    reportTitle = 'Employee Records by Department';
    const depts = [...new Set(state.db.employees.map((e) => e.department).filter(Boolean))].sort();
    const byDept = depts.map((d) => {
      const list = state.db.employees.filter((e) => e.department === d);
      const payroll = list.reduce((acc, e) => acc + (Number(e.salary) || 0), 0);
      return { dept: d, count: list.length, active: list.filter((e) => e.status === 'Active').length, teachers: list.filter((e) => e.type === 'Teacher').length, staff: list.filter((e) => e.type === 'Staff').length, payroll };
    });
    chartHtml = barChartSvg(
      byDept.map((b) => ({ label: b.dept.slice(0, 8), fullLabel: b.dept, value: b.count, tip: `${b.count} employees (${b.active} active)` })),
      { height: 220 }
    );
    tableHtml = `
      <table class="data-table">
        <thead><tr><th>Department</th><th class="col-right">Total</th><th class="col-right">Teachers</th><th class="col-right">Staff</th><th class="col-right">Active</th><th class="col-right">Sample Monthly Payroll</th></tr></thead>
        <tbody>
          ${byDept
            .map(
              (b) => `<tr><td><strong>${esc(b.dept)}</strong></td><td class="col-right num">${b.count}</td><td class="col-right num">${b.teachers}</td><td class="col-right num">${b.staff}</td><td class="col-right num">${b.active}</td><td class="col-right num">${esc(formatCurrency(b.payroll, s))}</td></tr>`
            )
            .join('')}
        </tbody>
      </table>`;
    csvData = {
      headers: ['Department', 'Total', 'Teachers', 'Staff', 'Active', `Sample Payroll (${s.currency})`],
      rows: byDept.map((b) => [b.dept, b.count, b.teachers, b.staff, b.active, b.payroll]),
      file: 'employee-report',
    };
  }

  const tabs = [
    { id: 'enrollment', label: 'Student Enrollment' },
    { id: 'attendance', label: 'Attendance' },
    { id: 'finance', label: 'Fee Collection' },
    { id: 'exams', label: 'Exam Performance' },
    { id: 'employees', label: 'Employee Records' },
  ];

  container.innerHTML = `
    <div class="page-header">
      <div class="page-header-text">
        <h1 class="page-heading">Reports &amp; Analytics</h1>
        <p class="page-subtitle">Generate printable summaries and CSV exports from stored demonstration records.</p>
      </div>
      <div class="page-actions">
        <button type="button" class="btn btn--outline" id="btn-rep-csv">${icon('download', 16)} Export CSV</button>
        <button type="button" class="btn btn--primary" id="btn-rep-print">${icon('printer', 16)} Print Report</button>
      </div>
    </div>

    <div class="tabs-bar">
      ${tabs.map((t) => `<button type="button" class="tab-btn${rv.tab === t.id ? ' is-active' : ''}" data-rep-tab="${t.id}">${esc(t.label)}</button>`).join('')}
    </div>

    <div class="stack-20">
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">${esc(reportTitle)}</h2>
            <p class="card-subtitle">Calculated live from ${activeStudents.length} active-directory students &middot; Session ${esc(s.academicYear)}</p>
          </div>
          ${
            rv.tab === 'enrollment'
              ? `<select id="rep-class-filter" class="form-select form-select--sm" style="width:auto;">${selectOptions(state.db.classes, rv.classId, 'All Classes')}</select>`
              : ''
          }
        </div>
        <div class="chart-wrap">${chartHtml}</div>
      </div>

      <div class="card card--flush">
        <div class="table-responsive">${tableHtml}</div>
      </div>
    </div>
  `;

  bindChartTooltips(container);

  container.querySelector('#rep-class-filter')?.addEventListener('change', (e) => { rv.classId = e.target.value; renderReports(container, ctx); });
  container.onclick = (e) => {
    const tab = e.target.closest('[data-rep-tab]')?.dataset.repTab;
    if (tab) { rv.tab = tab; renderReports(container, ctx); return; }
    if (e.target.closest('#btn-rep-csv')) {
      downloadFile(`vision-${csvData.file}-${todayISO()}.csv`, toCsv(csvData.headers, csvData.rows), 'text/csv;charset=utf-8');
      showToast('CSV downloaded', `${reportTitle} exported.`, 'success');
      return;
    }
    if (e.target.closest('#btn-rep-print')) {
      printDocument(`
        <div class="print-doc">
          <h2 style="margin-bottom:4px;">${esc(s.instituteName)} — ${esc(reportTitle)}</h2>
          <p class="print-doc-meta" style="margin-bottom:16px;">Generated ${esc(todayISO())} &middot; Academic Year ${esc(s.academicYear)} &middot; Sample demonstration data</p>
          ${tableHtml}
          <p class="print-doc-meta" style="text-align:center;margin-top:22px;">Designed &amp; Developed by Ali Hassan</p>
        </div>
      `);
    }
  };
}
