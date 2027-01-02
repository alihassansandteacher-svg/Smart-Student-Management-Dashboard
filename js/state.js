/* ==========================================================================
   Central Application Store, CRUD Operations & Derived Analytics
   ========================================================================== */

import {
  clearSession,
  loadDatabase,
  loadSession,
  loadUiPrefs,
  normalizeData,
  resetDatabase,
  saveDatabase,
  saveSession,
  saveUiPrefs,
} from './storage.js';
import { generateUid, todayISO } from './validation.js';

const listeners = new Set();

const boot = loadDatabase();
const uiPrefs = loadUiPrefs();

export const state = {
  db: boot.data,
  recoveredFromCorruption: boot.recovered,
  currentUser: null,
  route: 'dashboard',
  routeParams: {},
  sidebarCollapsed: Boolean(uiPrefs.sidebarCollapsed),
  mobileNavOpen: false,
  openGroups: new Set(Array.isArray(uiPrefs.openGroups) ? uiPrefs.openGroups : ['students']),
  viewState: {
    students: { search: '', classId: '', courseId: '', sectionId: '', status: '', feeStatus: '', categoryId: '', sortBy: 'studentId', sortDir: 'asc', page: 1, pageSize: boot.data.settings.defaultPageSize || 8 },
    studentProfile: { studentId: boot.data.students[0]?.id || '', tab: 'overview' },
    admissions: { search: '', status: '', classId: '' },
    inquiries: { search: '', status: '' },
    attendance: { date: todayISO(), classId: 'cls_3', sectionId: '', draft: {}, staffDate: todayISO(), staffDept: '', staffDraft: {}, reportFrom: '', reportTo: '', reportStudentId: '', reportClassId: '', reportSectionId: '', reportStatus: '', reportMode: 'summary' },
    finance: { selectedStudentId: '', pendingClassId: '', pendingStatus: '', historySearch: '', historyMethod: '' },
    exams: { marksExamId: boot.data.examinations[0]?.id || '', resultExamId: '', resultClassId: '', resultStudentId: '', reportStudentId: boot.data.students[0]?.id || '', reportTerm: '' },
    employees: { search: '', department: '', status: '', type: '' },
    timetable: { tab: 'weekly', classId: 'cls_3', sectionId: '', eventCategory: '' },
    library: { tab: 'books', search: '', category: '', availability: '' },
    communication: { selectedMessageId: boot.data.messages[0]?.id || '', notifFilter: 'all' },
    reports: { tab: 'enrollment', classId: '' },
    users: { tab: 'accounts' },
    settings: { tab: 'institute' },
    dashboard: { enrollmentMode: 'month' },
  },
};

// Hydrate session if present
const existingSession = loadSession();
if (existingSession) {
  const found = state.db.users.find((u) => u.id === existingSession.userId && u.status === 'Active');
  if (found) state.currentUser = found;
}

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function emit(reason = 'update') {
  listeners.forEach((fn) => fn(reason));
}

export function persistDb() {
  saveDatabase(state.db);
}

export function persistUiPrefs() {
  saveUiPrefs({
    sidebarCollapsed: state.sidebarCollapsed,
    openGroups: Array.from(state.openGroups),
  });
}

export function loginUser(user, remember = false) {
  state.currentUser = user;
  const idx = state.db.users.findIndex((u) => u.id === user.id);
  if (idx !== -1) {
    state.db.users[idx] = { ...state.db.users[idx], lastLogin: new Date().toISOString() };
    state.currentUser = state.db.users[idx];
    persistDb();
  }
  saveSession(state.currentUser, remember);
  applyDocumentPreferences();
  emit('auth');
}

export function logoutUser() {
  state.currentUser = null;
  state.mobileNavOpen = false;
  clearSession();
  emit('auth');
}

export function applyDocumentPreferences() {
  const s = state.db.settings || {};
  document.body.classList.toggle('density-compact', Boolean(s.compactDensity));
  document.body.classList.toggle('reduced-motion', Boolean(s.reducedMotion));
}

export function can(moduleKey, action = 'view') {
  if (!state.currentUser) return false;
  if (state.currentUser.role === 'Super Administrator') return true;
  const perms = state.db.permissions && state.db.permissions[state.currentUser.role];
  if (!perms || !perms[moduleKey]) return moduleKey === 'dashboard' && action === 'view';
  return Boolean(perms[moduleKey][action]);
}

/* Generic CRUD Helpers */
export function addRecord(collection, record) {
  const item = { id: generateUid(collection.slice(0, 3)), ...record };
  state.db[collection].unshift(item);
  persistDb();
  return item;
}

export function updateRecord(collection, id, patch) {
  const list = state.db[collection];
  const idx = list.findIndex((item) => item.id === id);
  if (idx === -1) return null;
  list[idx] = { ...list[idx], ...patch };
  persistDb();
  return list[idx];
}

export function deleteRecord(collection, id) {
  const before = state.db[collection].length;
  state.db[collection] = state.db[collection].filter((item) => item.id !== id);
  if (state.db[collection].length !== before) {
    persistDb();
    return true;
  }
  return false;
}

export function logActivity(category, title, detail = '', route = 'dashboard') {
  const actor = state.currentUser ? state.currentUser.name : 'System';
  state.db.activityLogs.unshift({
    id: generateUid('act'),
    category,
    title,
    detail,
    actor,
    route,
    timestamp: new Date().toISOString(),
  });
  if (state.db.activityLogs.length > 60) {
    state.db.activityLogs = state.db.activityLogs.slice(0, 60);
  }
  persistDb();
}

export function pushNotification(title, message, route = 'dashboard') {
  state.db.notifications.unshift({
    id: generateUid('ntf'),
    title,
    message,
    route,
    time: new Date().toISOString(),
    read: false,
  });
  if (state.db.notifications.length > 40) {
    state.db.notifications = state.db.notifications.slice(0, 40);
  }
  persistDb();
}

export function replaceDatabase(payload) {
  state.db = normalizeData(payload);
  persistDb();
  if (state.currentUser) {
    const stillExists = state.db.users.find((u) => u.id === state.currentUser.id && u.status === 'Active');
    state.currentUser = stillExists || state.db.users[0] || null;
    if (state.currentUser) saveSession(state.currentUser, false);
  }
  state.viewState.students.page = 1;
  state.viewState.studentProfile.studentId = state.db.students[0]?.id || '';
  applyDocumentPreferences();
  emit('data');
}

export function restoreSampleDatabase() {
  state.db = resetDatabase();
  state.currentUser = state.db.users.find((u) => u.role === 'Administrator') || state.db.users[0];
  if (state.currentUser) saveSession(state.currentUser, false);
  state.viewState.students.page = 1;
  state.viewState.studentProfile.studentId = state.db.students[0]?.id || '';
  applyDocumentPreferences();
  emit('data');
}

/* Lookup Helpers */
export function getClassName(id) {
  return state.db.classes.find((c) => c.id === id)?.name || '—';
}

export function getCourseName(id) {
  return state.db.courses.find((c) => c.id === id)?.name || '—';
}

export function getSectionName(id) {
  return state.db.sections.find((s) => s.id === id)?.name || '—';
}

export function getSubjectName(id) {
  return state.db.subjects.find((s) => s.id === id)?.name || '—';
}

export function getCategoryName(id) {
  return state.db.studentCategories.find((c) => c.id === id)?.name || 'Regular';
}

export function getEmployeeName(id) {
  return state.db.employees.find((e) => e.id === id)?.fullName || '—';
}

export function getStudentById(id) {
  return state.db.students.find((s) => s.id === id) || null;
}

export function getFeeStructureById(id) {
  return state.db.feeStructures.find((f) => f.id === id) || null;
}

export function getStudentPaymentSummary(studentId) {
  const student = getStudentById(studentId);
  if (!student) return { totalPaid: 0, paidThisMonth: 0, monthlyFee: 0, dueThisMonth: 0 };
  const payments = state.db.payments.filter((p) => p.studentId === studentId);
  const totalPaid = payments.reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
  const ym = todayISO().slice(0, 7);
  const paidThisMonth = payments
    .filter((p) => String(p.date || '').startsWith(ym))
    .reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
  const monthlyFee = Number(student.monthlyFee) || 0;
  const dueThisMonth = student.feeStatus === 'Paid' ? 0 : Math.max(0, monthlyFee - paidThisMonth);
  return { totalPaid, paidThisMonth, monthlyFee, dueThisMonth, payments };
}

export function getDashboardMetrics() {
  const { students, employees, studentAttendance, payments } = state.db;
  const nonArchived = students.filter((s) => s.status !== 'Archived');
  const activeStudents = nonArchived.filter((s) => s.status === 'Active');
  const ym = todayISO().slice(0, 7);
  const newThisMonth = nonArchived.filter((s) => String(s.admissionDate || '').startsWith(ym)).length;

  const activeEmployees = employees.filter((e) => e.status === 'Active');
  const teachersCount = employees.filter((e) => e.type === 'Teacher').length;
  const staffCount = employees.filter((e) => e.type === 'Staff').length;

  const today = todayISO();
  let todayAtt = studentAttendance.filter((a) => a.date === today);
  let attDateLabel = 'Today';
  if (todayAtt.length === 0 && studentAttendance.length > 0) {
    const latest = [...studentAttendance].sort((a, b) => b.date.localeCompare(a.date))[0].date;
    todayAtt = studentAttendance.filter((a) => a.date === latest);
    attDateLabel = latest;
  }
  const presentToday = todayAtt.filter((a) => a.status === 'Present' || a.status === 'Late').length;
  const attendanceRate = todayAtt.length ? Math.round((presentToday / todayAtt.length) * 100) : 0;

  const monthPayments = payments.filter((p) => String(p.date || '').startsWith(ym));
  const monthlyCollected = monthPayments.reduce((sum, p) => sum + (Number(p.amount) || 0), 0);

  const prev = new Date();
  prev.setDate(1);
  prev.setMonth(prev.getMonth() - 1);
  const prevYm = `${prev.getFullYear()}-${String(prev.getMonth() + 1).padStart(2, '0')}`;
  const prevCollected = payments
    .filter((p) => String(p.date || '').startsWith(prevYm))
    .reduce((sum, p) => sum + (Number(p.amount) || 0), 0);

  const pendingCount = nonArchived.filter((s) => s.feeStatus === 'Pending' || s.feeStatus === 'Overdue').length;
  const paidCount = nonArchived.filter((s) => s.feeStatus === 'Paid').length;
  const overdueCount = nonArchived.filter((s) => s.feeStatus === 'Overdue').length;

  return {
    totalStudents: nonArchived.length,
    activeStudents: activeStudents.length,
    newThisMonth,
    totalEmployees: employees.length,
    activeEmployees: activeEmployees.length,
    teachersCount,
    staffCount,
    attendanceRate,
    presentToday,
    attendanceTotal: todayAtt.length,
    attDateLabel,
    monthlyCollected,
    monthPaymentsCount: monthPayments.length,
    prevCollected,
    pendingCount,
    paidCount,
    overdueCount,
  };
}

export function deleteStudentWithCleanup(studentId) {
  const stu = getStudentById(studentId);
  if (!stu) return false;
  deleteRecord('students', studentId);
  state.db.studentAttendance = state.db.studentAttendance.filter((a) => a.studentId !== studentId);
  state.db.results = state.db.results.filter((r) => r.studentId !== studentId);
  state.db.admissions.forEach((a) => {
    if (a.convertedStudentId === studentId) a.convertedStudentId = null;
  });
  persistDb();
  if (state.viewState.studentProfile.studentId === studentId) {
    state.viewState.studentProfile.studentId = state.db.students[0]?.id || '';
  }
  logActivity('Student', `Removed student record: ${stu.fullName}`, stu.studentId, 'students/all');
  return true;
}

applyDocumentPreferences();
