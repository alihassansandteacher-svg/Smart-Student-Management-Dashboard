/* ==========================================================================
   Main Dashboard Module
   Live KPI statistics, native SVG analytics charts, activities & events
   ========================================================================== */

import { barChartSvg, bindChartTooltips, donutChartSvg, stackedBarChartSvg } from '../charts.js';
import { emptyState, statusBadge } from '../components.js';
import { icon } from '../icons.js';
import { can, getDashboardMetrics, state } from '../state.js';
import { esc, formatCurrency, formatDate, formatRelativeTime, offsetDateISO, todayISO } from '../validation.js';

function getEnrollmentByMonth() {
  const buckets = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date();
    d.setDate(1);
    d.setMonth(d.getMonth() - i);
    const ym = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const label = d.toLocaleDateString('en-US', { month: 'short' });
    const fullLabel = d.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
    const count = state.db.students.filter(
      (s) => s.status !== 'Archived' && String(s.admissionDate || '').startsWith(ym)
    ).length;
    buckets.push({
      label,
      fullLabel,
      value: count,
      tip: `${count} new enrollment${count === 1 ? '' : 's'}`,
      color: i === 0 ? '#512B91' : '#8B6BC4',
    });
  }
  return buckets;
}

function getEnrollmentByClass() {
  const palette = ['#512B91', '#6842A8', '#7652B5', '#8B6BC4', '#A68CD4'];
  return state.db.classes.map((cls, i) => {
    const count = state.db.students.filter((s) => s.status !== 'Archived' && s.classId === cls.id).length;
    return {
      label: cls.name.replace('First Year (XI)', 'Year XI').replace('Second Year (XII)', 'Year XII').replace('Diploma Batch', 'Diploma'),
      fullLabel: `${cls.name} (${cls.code})`,
      value: count,
      tip: `${count} enrolled / ${cls.capacity} capacity`,
      color: palette[i % palette.length],
    };
  });
}

function getSevenDayAttendance() {
  const days = [];
  for (let i = 6; i >= 0; i--) {
    const iso = offsetDateISO(-i);
    const [y, m, d] = iso.split('-').map(Number);
    const dt = new Date(y, m - 1, d);
    const label = dt.toLocaleDateString('en-US', { weekday: 'short' });
    const fullLabel = dt.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
    const rows = state.db.studentAttendance.filter((a) => a.date === iso);
    days.push({
      iso,
      label,
      fullLabel,
      present: rows.filter((r) => r.status === 'Present').length,
      late: rows.filter((r) => r.status === 'Late').length,
      leave: rows.filter((r) => r.status === 'Leave').length,
      absent: rows.filter((r) => r.status === 'Absent').length,
    });
  }
  return days;
}

export function renderDashboard(container, { navigate, openAddStudent }) {
  const m = getDashboardMetrics();
  const s = state.db.settings;
  const userName = state.currentUser?.name || 'Administrator';
  const enrollmentMode = state.viewState.dashboard.enrollmentMode || 'month';

  const feeDelta = m.prevCollected > 0
    ? Math.round(((m.monthlyCollected - m.prevCollected) / m.prevCollected) * 100)
    : null;

  const enrollmentSeries = enrollmentMode === 'class' ? getEnrollmentByClass() : getEnrollmentByMonth();
  const attDays = getSevenDayAttendance();

  const totalPendingAmt = state.db.students
    .filter((st) => st.status !== 'Archived' && (st.feeStatus === 'Pending' || st.feeStatus === 'Overdue'))
    .reduce((sum, st) => sum + (Number(st.monthlyFee) || 0), 0);

  const feeSegments = [
    { label: 'Paid', value: m.paidCount, color: '#512B91', tip: `${m.paidCount} students marked Paid` },
    { label: 'Pending', value: Math.max(0, m.pendingCount - m.overdueCount), color: '#E9A23B', tip: `${Math.max(0, m.pendingCount - m.overdueCount)} students Pending` },
    { label: 'Overdue', value: m.overdueCount, color: '#DC4C64', tip: `${m.overdueCount} students Overdue` },
  ];
  const paidPct = m.totalStudents ? Math.round((m.paidCount / m.totalStudents) * 100) : 0;

  // Upcoming events merged with scheduled exams
  const today = todayISO();
  const combinedEvents = [
    ...state.db.events.map((e) => ({
      title: e.title,
      date: e.date,
      time: e.time,
      category: e.category,
      location: e.location,
      route: 'timetable',
    })),
    ...state.db.examinations
      .filter((ex) => ex.status === 'Scheduled')
      .map((ex) => ({
        title: ex.title,
        date: ex.date,
        time: ex.time,
        category: 'Exam',
        location: ex.room || 'Exam Hall',
        route: 'exams/management',
      })),
  ]
    .filter((e) => e.date >= today)
    .sort((a, b) => a.date.localeCompare(b.date));

  // Deduplicate by title+date
  const seenEvents = new Set();
  const upcoming = combinedEvents.filter((e) => {
    const key = `${e.date}|${e.title}`;
    if (seenEvents.has(key)) return false;
    seenEvents.add(key);
    return true;
  }).slice(0, 5);

  const activities = state.db.activityLogs.slice(0, 6);
  const canAddStu = can('students', 'manage');
  const canPay = can('finance', 'manage');
  const canAtt = can('attendance', 'manage');

  container.innerHTML = `
    <section class="welcome-bar" aria-label="Welcome summary">
      <div>
        <div class="welcome-date">${esc(formatDate(today, 'long'))} &middot; Academic Year ${esc(s.academicYear)}</div>
        <h1>Welcome Back, ${esc(userName)}!</h1>
        <p>Here&rsquo;s what&rsquo;s happening at ${esc(s.instituteName === 'VISION INSTITUTE' ? 'Vision Institute' : s.instituteName)} today.</p>
      </div>
      <div class="welcome-actions">
        <button type="button" class="btn btn--primary" data-dash-action="add-student" ${canAddStu ? '' : 'disabled title="Requires Student Management edit permission"'}>
          ${icon('plus', 16)} Add Student
        </button>
        <button type="button" class="btn btn--secondary" data-dash-action="record-payment" ${canPay ? '' : 'disabled title="Requires Finance edit permission"'}>
          ${icon('finance', 16)} Record Payment
        </button>
        <button type="button" class="btn btn--outline" data-dash-action="take-attendance" ${canAtt ? '' : 'disabled title="Requires Attendance edit permission"'}>
          ${icon('attendance', 16)} Take Attendance
        </button>
      </div>
    </section>

    <section class="stats-grid" aria-label="Key institute metrics">
      <article class="stat-card">
        <div class="stat-card-top">
          <span class="stat-label">Total Students</span>
          <span class="stat-icon">${icon('students', 20)}</span>
        </div>
        <div class="stat-value">${m.totalStudents}</div>
        <div class="stat-meta">
          <span class="num">${m.activeStudents} active enrolled</span>
          <span class="stat-trend stat-trend--up">+${m.newThisMonth} this month</span>
        </div>
      </article>

      <article class="stat-card">
        <div class="stat-card-top">
          <span class="stat-label">Faculty &amp; Staff</span>
          <span class="stat-icon">${icon('employees', 20)}</span>
        </div>
        <div class="stat-value">${m.totalEmployees}</div>
        <div class="stat-meta">
          <span class="num">${m.teachersCount} teachers &middot; ${m.staffCount} staff</span>
          <span class="stat-trend stat-trend--neutral">${m.activeEmployees} active</span>
        </div>
      </article>

      <article class="stat-card">
        <div class="stat-card-top">
          <span class="stat-label">Today&rsquo;s Attendance</span>
          <span class="stat-icon">${icon('attendance', 20)}</span>
        </div>
        <div class="stat-value">${m.attendanceTotal ? `${m.attendanceRate}%` : '&mdash;'}</div>
        <div class="stat-meta">
          <span class="num">${m.presentToday} of ${m.attendanceTotal} present</span>
          <span class="stat-trend ${m.attendanceRate >= 85 ? 'stat-trend--up' : m.attendanceRate >= 70 ? 'stat-trend--warn' : 'stat-trend--down'}">
            ${esc(m.attDateLabel === 'Today' ? 'Marked today' : formatDate(m.attDateLabel, 'short'))}
          </span>
        </div>
      </article>

      <article class="stat-card">
        <div class="stat-card-top">
          <span class="stat-label">Monthly Fee Collection</span>
          <span class="stat-icon">${icon('finance', 20)}</span>
        </div>
        <div class="stat-value">${esc(formatCurrency(m.monthlyCollected, s))}</div>
        <div class="stat-meta">
          <span class="num">${m.monthPaymentsCount} sample receipts</span>
          <span class="stat-trend ${feeDelta !== null && feeDelta < 0 ? 'stat-trend--warn' : 'stat-trend--up'}">
            ${feeDelta !== null ? `${feeDelta >= 0 ? '+' : ''}${feeDelta}% vs last mo` : `${m.pendingCount} pending`}
          </span>
        </div>
      </article>
    </section>

    <section class="grid grid-12 mb-20" aria-label="Analytics overview">
      <div class="card span-6">
        <div class="card-header">
          <div>
            <h2 class="card-title">Student Enrollment Overview</h2>
            <p class="card-subtitle">${enrollmentMode === 'month' ? 'New admissions over the past 6 months' : 'Current enrollment distribution by class'}</p>
          </div>
          <div class="segmented" role="tablist" aria-label="Enrollment chart view">
            <button type="button" class="segmented-btn${enrollmentMode === 'month' ? ' is-active' : ''}" data-enroll-mode="month">By Month</button>
            <button type="button" class="segmented-btn${enrollmentMode === 'class' ? ' is-active' : ''}" data-enroll-mode="class">By Class</button>
          </div>
        </div>
        <div class="chart-wrap">
          ${barChartSvg(enrollmentSeries, { height: 225 })}
        </div>
      </div>

      <div class="card span-6">
        <div class="card-header">
          <div>
            <h2 class="card-title">Attendance Overview</h2>
            <p class="card-subtitle">Daily student attendance breakdown (last 7 days)</p>
          </div>
          <button type="button" class="btn-link" data-nav="attendance/reports">View Report ${icon('arrowRight', 14)}</button>
        </div>
        <div class="chart-wrap">
          ${stackedBarChartSvg(attDays, { height: 205 })}
        </div>
        <div class="chart-legend">
          <span class="chart-legend-item"><span class="chart-swatch" style="background:#512B91;"></span>Present</span>
          <span class="chart-legend-item"><span class="chart-swatch" style="background:#E9A23B;"></span>Late</span>
          <span class="chart-legend-item"><span class="chart-swatch" style="background:#8B6BC4;"></span>Leave</span>
          <span class="chart-legend-item"><span class="chart-swatch" style="background:#DC4C64;"></span>Absent</span>
        </div>
      </div>
    </section>

    <section class="grid grid-12" aria-label="Fees, activities, and schedule">
      <div class="card span-4">
        <div class="card-header">
          <div>
            <h2 class="card-title">Fee Collection Summary</h2>
            <p class="card-subtitle">Student payment status (sample data)</p>
          </div>
          <button type="button" class="btn-link" data-nav="finance/pending">Pending</button>
        </div>
        <div class="donut-layout" style="grid-template-columns:1fr;justify-items:center;">
          ${donutChartSvg(feeSegments, { centerValue: `${paidPct}%`, centerLabel: 'Cleared', size: 176 })}
          <div class="donut-breakdown" style="width:100%;">
            <div class="donut-row">
              <span class="donut-row-label"><span class="chart-swatch" style="background:#512B91;"></span>Paid Students</span>
              <span class="donut-row-val"><strong>${m.paidCount}</strong><span>${esc(formatCurrency(m.monthlyCollected, s))} this mo</span></span>
            </div>
            <div class="donut-row">
              <span class="donut-row-label"><span class="chart-swatch" style="background:#E9A23B;"></span>Pending</span>
              <span class="donut-row-val"><strong>${Math.max(0, m.pendingCount - m.overdueCount)}</strong><span>Awaiting payment</span></span>
            </div>
            <div class="donut-row">
              <span class="donut-row-label"><span class="chart-swatch" style="background:#DC4C64;"></span>Overdue</span>
              <span class="donut-row-val"><strong>${m.overdueCount}</strong><span>Est. ${esc(formatCurrency(totalPendingAmt, s))} due</span></span>
            </div>
          </div>
        </div>
      </div>

      <div class="card span-4">
        <div class="card-header">
          <div>
            <h2 class="card-title">Recent Activities</h2>
            <p class="card-subtitle">Latest recorded actions across modules</p>
          </div>
        </div>
        ${
          activities.length === 0
            ? emptyState({ iconName: 'inbox', title: 'No recent activity', message: 'Actions you perform in the dashboard will appear here.' })
            : `<ul class="feed-list">
                ${activities
                  .map(
                    (a) => `
                  <li class="feed-item">
                    <div class="feed-body">
                      <button type="button" class="person-cell-link feed-title" data-nav="${esc(a.route || 'dashboard')}">${esc(a.title)}</button>
                      <div class="feed-meta">${esc(a.detail)}${a.actor ? ` &middot; ${esc(a.actor)}` : ''}</div>
                    </div>
                    <span class="feed-time">${esc(formatRelativeTime(a.timestamp))}</span>
                  </li>`
                  )
                  .join('')}
              </ul>`
        }
      </div>

      <div class="card span-4">
        <div class="card-header">
          <div>
            <h2 class="card-title">Upcoming Events</h2>
            <p class="card-subtitle">Examinations, meetings, and deadlines</p>
          </div>
          <button type="button" class="btn-link" data-nav="timetable">Calendar</button>
        </div>
        ${
          upcoming.length === 0
            ? emptyState({ iconName: 'timetable', title: 'No upcoming events', message: 'Schedule classes, exams, or meetings in the calendar.' })
            : `<div>
                ${upcoming
                  .map((ev) => {
                    const [y, mo, da] = ev.date.split('-').map(Number);
                    const dt = new Date(y, mo - 1, da);
                    const mon = dt.toLocaleDateString('en-US', { month: 'short' }).toUpperCase();
                    return `
                      <div class="event-row">
                        <div class="event-date-box">
                          <span class="event-date-month">${esc(mon)}</span>
                          <span class="event-date-day">${da}</span>
                        </div>
                        <div class="event-info">
                          <div class="event-title">${esc(ev.title)}</div>
                          <div class="event-sub">${esc(ev.category)} &middot; ${esc(ev.time || 'All day')}${ev.location ? ` &middot; ${esc(ev.location)}` : ''}</div>
                        </div>
                        ${statusBadge(ev.category === 'Exam' ? 'Scheduled' : ev.category === 'Deadline' ? 'Important' : 'Normal')}
                      </div>
                    `;
                  })
                  .join('')}
              </div>`
        }
      </div>
    </section>
  `;

  bindChartTooltips(container);

  container.onclick = (e) => {
    const modeBtn = e.target.closest('[data-enroll-mode]');
    if (modeBtn) {
      state.viewState.dashboard.enrollmentMode = modeBtn.dataset.enrollMode;
      renderDashboard(container, { navigate, openAddStudent });
      return;
    }
    const dashBtn = e.target.closest('[data-dash-action]');
    if (dashBtn) {
      const act = dashBtn.dataset.dashAction;
      if (act === 'add-student') openAddStudent();
      else if (act === 'record-payment') navigate('finance/collection');
      else if (act === 'take-attendance') navigate('attendance/students');
    }
  };
}
