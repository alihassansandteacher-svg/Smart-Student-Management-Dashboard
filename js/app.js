/* ==========================================================================
   Vision Institute — Smart Student Management Dashboard
   Main Application Entrypoint, Login View, Shell, Global Search & Router
   Designed & Developed by Ali Hassan
   ========================================================================== */

import { avatarHtml, closeModal, emptyState, openModal, statusBadge } from './components.js';
import { brandLogoSvg, icon } from './icons.js';
import { renderAcademics } from './modules/academics.js';
import { renderAdmissions } from './modules/admissions.js';
import { renderAttendance } from './modules/attendance.js';
import { renderCommunication } from './modules/communication.js';
import { renderDashboard } from './modules/dashboard.js';
import { renderEmployees } from './modules/employees.js';
import { renderExaminations } from './modules/examinations.js';
import { renderFinance } from './modules/finance.js';
import { renderLibrary } from './modules/library.js';
import { renderReports } from './modules/reports.js';
import { renderSettings } from './modules/settings.js';
import { openStudentFormModal, renderStudents } from './modules/students.js';
import { renderTimetable } from './modules/timetable.js';
import { renderUsers } from './modules/users.js';
import { getRouteMeta, isValidRoute, NAV_ITEMS } from './navigation.js';
import { showToast } from './notifications.js';
import {
  can,
  emit,
  loginUser,
  logoutUser,
  persistDb,
  persistUiPrefs,
  state,
  subscribe,
  updateRecord,
} from './state.js';
import {
  debounce,
  esc,
  formatCurrency,
  formatDate,
  formatRelativeTime,
  isEmpty,
  todayISO,
} from './validation.js';

const loginEl = document.getElementById('login-view');
const shellEl = document.getElementById('app-shell');
const sidebarBrandEl = document.getElementById('sidebar-brand');
const sidebarNavEl = document.getElementById('sidebar-nav');
const sidebarFooterEl = document.getElementById('sidebar-footer');
const sidebarBackdropEl = document.getElementById('sidebar-backdrop');
const topbarEl = document.getElementById('topbar');
const pageContainerEl = document.getElementById('page-container');
const footerEl = document.getElementById('app-footer');

let activeDropdown = null; // 'notif' | 'profile' | null

function closeDropdowns() {
  activeDropdown = null;
  document.getElementById('notif-dropdown')?.setAttribute('hidden', '');
  document.getElementById('profile-dropdown')?.setAttribute('hidden', '');
  document.getElementById('global-search-results')?.setAttribute('hidden', '');
  document.getElementById('btn-notif-toggle')?.setAttribute('aria-expanded', 'false');
  document.getElementById('btn-profile-toggle')?.setAttribute('aria-expanded', 'false');
}

function parseHashRoute() {
  const raw = window.location.hash.replace(/^#\/?/, '').trim();
  return isValidRoute(raw) ? raw : 'dashboard';
}

export function navigate(route, params = {}) {
  const target = isValidRoute(route) ? route : 'dashboard';
  const meta = getRouteMeta(target);

  if (state.currentUser && !can(meta.module, 'view')) {
    showToast('Access restricted', `Your demo role (${state.currentUser.role}) cannot view ${meta.title}.`, 'warning');
    return;
  }

  state.route = target;
  state.routeParams = params || {};
  if (meta.groupId && meta.groupId !== 'dashboard') {
    state.openGroups.add(meta.groupId);
    persistUiPrefs();
  }
  state.mobileNavOpen = false;
  closeDropdowns();

  if (window.location.hash !== `#/${target}`) {
    window.history.replaceState(null, '', `#/${target}`);
  }

  renderShellChrome();
  renderCurrentPage();
  const main = document.getElementById('main-content');
  if (main) window.scrollTo({ top: 0, behavior: 'auto' });
}

/* ==========================================================================
   Login View (Demo-Only Local Entry)
   ========================================================================== */
function renderLogin() {
  const s = state.db.settings;
  const quickRoles = state.db.users.filter((u) => u.status === 'Active');

  loginEl.innerHTML = `
    <div class="login-shell">
      <section class="login-showcase" aria-label="Vision Institute introduction">
        <div class="login-brand-lockup">
          <div class="login-brand-mark">${brandLogoSvg(28)}</div>
          <div>
            <div class="login-brand-title">${esc(s.instituteName)}</div>
            <div class="login-brand-sub">${esc(s.instituteSubtitle)}</div>
          </div>
        </div>

        <div class="login-copy">
          <h1>${esc(s.tagline)}</h1>
          <p>Centralize student records, admissions, attendance, fee receipts, examinations, and campus operations inside one clear, responsive workspace.</p>
        </div>

        <div class="login-highlights">
          <div class="login-highlight-item"><span>Sample enrolled students</span><strong class="num">${state.db.students.length}</strong></div>
          <div class="login-highlight-item"><span>Integrated management modules</span><strong class="num">14</strong></div>
          <div class="login-highlight-item"><span>Storage &amp; privacy</span><strong>Browser LocalStorage</strong></div>
        </div>
      </section>

      <section class="login-panel" aria-label="Demo sign in">
        <div class="login-panel-header">
          <h2>Sign in to Dashboard</h2>
          <p>Enter a demo username/email below or launch directly as an administrator.</p>
        </div>

        <div class="login-notice">
          <strong>Demo-only authentication:</strong> This is a frontend-only demonstration using LocalStorage and does not provide production-grade security. Demo password for any account is <strong>demo1234</strong>.
        </div>

        <div id="login-error" class="form-alert form-alert--error" hidden role="alert"></div>

        <form id="login-form" novalidate>
          <div class="form-field">
            <label class="form-label" for="login-identity">Email or Username</label>
            <input id="login-identity" name="identity" type="text" class="form-input" placeholder="admin@vision.edu or admin" value="admin@vision.edu" autocomplete="username" />
          </div>

          <div class="form-field">
            <label class="form-label" for="login-password">Password</label>
            <div class="input-with-action">
              <input id="login-password" name="password" type="password" class="form-input" placeholder="Enter demo password" value="demo1234" autocomplete="current-password" />
              <button type="button" class="input-action-btn" id="btn-toggle-pw" aria-label="Show password">${icon('eye', 18)}</button>
            </div>
          </div>

          <div class="login-row-meta">
            <label class="checkbox-label"><input type="checkbox" id="login-remember" checked /> Remember me</label>
            <button type="button" class="btn-link" id="btn-forgot-pw">Forgot password?</button>
          </div>

          <button type="submit" class="btn btn--primary btn--lg btn--block">Login to Vision Institute</button>
        </form>

        <div class="login-divider">or enter immediately as a demo role</div>

        <button type="button" class="btn btn--secondary btn--block" id="btn-demo-admin">
          Enter as Administrator (Demo)
        </button>

        <div class="demo-roles-grid" aria-label="Quick demo role entry">
          ${quickRoles
            .map(
              (u) => `<button type="button" class="demo-role-btn" data-quick-user="${esc(u.id)}" title="${esc(u.role)}">${esc(u.role.replace('Administrator', 'Admin'))}</button>`
            )
            .join('')}
        </div>
      </section>
    </div>

    <footer class="login-footer">
      ${esc(s.instituteName)} &middot; <strong>Designed &amp; Developed by Ali Hassan</strong>
    </footer>
  `;

  const form = loginEl.querySelector('#login-form');
  const errBox = loginEl.querySelector('#login-error');
  const pwInput = loginEl.querySelector('#login-password');
  const toggleBtn = loginEl.querySelector('#btn-toggle-pw');
  const rememberCb = loginEl.querySelector('#login-remember');

  toggleBtn.addEventListener('click', () => {
    const showing = pwInput.type === 'text';
    pwInput.type = showing ? 'password' : 'text';
    toggleBtn.innerHTML = icon(showing ? 'eye' : 'eyeOff', 18);
    toggleBtn.setAttribute('aria-label', showing ? 'Show password' : 'Hide password');
  });

  loginEl.querySelector('#btn-forgot-pw').addEventListener('click', () => {
    openModal({
      title: 'Password Recovery (Demo)',
      size: 'sm',
      bodyHtml: `
        <p style="font-size:14px;color:var(--color-text-secondary);line-height:1.6;">
          Because this frontend demonstration has no backend email server, password reset emails are not sent.
        </p>
        <p style="font-size:14px;color:var(--color-text-primary);margin-top:12px;">
          Use <strong>admin@vision.edu</strong> (or any username from User &amp; Role Management) with demo password <strong>demo1234</strong>, or click any quick demo role button.
        </p>
      `,
      footerHtml: `<button type="button" class="btn btn--primary" data-modal-close>Got it</button>`,
    });
  });

  const enterAs = (user) => {
    if (!user) return;
    const requested = parseHashRoute();
    const meta = getRouteMeta(requested);
    state.route = requested;
    if (meta.groupId && meta.groupId !== 'dashboard') state.openGroups.add(meta.groupId);
    loginUser(user, rememberCb.checked);
    if (!can(getRouteMeta(state.route).module, 'view')) {
      navigate('dashboard');
    } else if (window.location.hash !== `#/${state.route}`) {
      window.history.replaceState(null, '', `#/${state.route}`);
    }
    showToast(`Welcome, ${user.name}`, `Signed in to the local demo as ${user.role}.`, 'success');
  };

  loginEl.querySelector('#btn-demo-admin').addEventListener('click', () => {
    const admin = state.db.users.find((u) => u.role === 'Administrator' && u.status === 'Active') || quickRoles[0];
    enterAs(admin);
  });

  loginEl.querySelectorAll('[data-quick-user]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const u = state.db.users.find((x) => x.id === btn.dataset.quickUser);
      enterAs(u);
    });
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    errBox.hidden = true;
    const identity = loginEl.querySelector('#login-identity').value.trim().toLowerCase();
    const pw = pwInput.value;

    if (isEmpty(identity) || isEmpty(pw)) {
      errBox.textContent = 'Please enter both your demo email/username and password.';
      errBox.hidden = false;
      return;
    }

    const user = state.db.users.find(
      (u) => u.email.toLowerCase() === identity || u.username.toLowerCase() === identity
    );
    if (!user) {
      errBox.textContent = 'No demo account matched that email or username. Try admin@vision.edu or use a quick demo button below.';
      errBox.hidden = false;
      return;
    }
    if (user.status !== 'Active') {
      errBox.textContent = 'This demo account is currently marked Inactive.';
      errBox.hidden = false;
      return;
    }
    const expected = user.demoPasswordHint || 'demo1234';
    if (pw !== expected) {
      errBox.textContent = `Incorrect demo password. Use "${expected}" for this demo account.`;
      errBox.hidden = false;
      return;
    }
    enterAs(user);
  });
}

/* ==========================================================================
   Sidebar, Topbar & Footer
   ========================================================================== */
function renderSidebar() {
  const s = state.db.settings;
  const user = state.currentUser;

  sidebarBrandEl.innerHTML = `
    <a href="#/dashboard" class="brand-link" data-nav="dashboard" title="${esc(s.instituteName)}">
      <span class="brand-mark">${brandLogoSvg(24)}</span>
      <span class="brand-text">
        <span class="brand-name">${esc(s.instituteName)}</span>
        <span class="brand-subtitle">${esc(s.instituteSubtitle)}</span>
      </span>
    </a>
    <button type="button" class="sidebar-close-mobile" id="btn-close-mobile-nav" aria-label="Close navigation menu">
      ${icon('close', 18)}
    </button>
  `;

  const visibleItems = NAV_ITEMS.filter((item) => can(item.module, 'view'));
  let lastSection = '';
  const navHtml = visibleItems
    .map((item) => {
      let sectionHeading = '';
      if (item.section && item.section !== lastSection) {
        lastSection = item.section;
        sectionHeading = `<div class="nav-section-label">${esc(item.section)}</div>`;
      }

      if (!item.children) {
        const active = state.route === item.route;
        return `
          ${sectionHeading}
          <div class="nav-item">
            <button type="button" class="nav-btn${active ? ' is-active' : ''}" data-nav="${esc(item.route)}" data-tooltip="${esc(item.label)}" aria-current="${active ? 'page' : 'false'}">
              <span class="nav-icon">${icon(item.icon, 18)}</span>
              <span class="nav-label">${esc(item.label)}</span>
            </button>
          </div>
        `;
      }

      const hasActiveChild = item.children.some((c) => c.route === state.route);
      const isOpen = state.openGroups.has(item.id);
      return `
        ${sectionHeading}
        <div class="nav-item${isOpen ? ' is-open' : ''}">
          <button type="button" class="nav-btn${hasActiveChild ? ' has-active-child' : ''}" data-toggle-group="${esc(item.id)}" data-first-route="${esc(item.children[0].route)}" data-tooltip="${esc(item.label)}" aria-expanded="${isOpen}">
            <span class="nav-icon">${icon(item.icon, 18)}</span>
            <span class="nav-label">${esc(item.label)}</span>
            <span class="nav-chevron">${icon('chevronRight', 14)}</span>
          </button>
          <div class="nav-submenu">
            ${item.children
              .map((c) => {
                const active = state.route === c.route;
                return `<button type="button" class="nav-subbtn${active ? ' is-active' : ''}" data-nav="${esc(c.route)}" aria-current="${active ? 'page' : 'false'}">${esc(c.label)}</button>`;
              })
              .join('')}
          </div>
        </div>
      `;
    })
    .join('');

  sidebarNavEl.innerHTML = navHtml;

  sidebarFooterEl.innerHTML = `
    <button type="button" class="sidebar-user-btn" id="btn-sidebar-profile" title="${esc(user.name)} — ${esc(user.role)}">
      ${avatarHtml(user.name, 'sm')}
      <span class="sidebar-user-meta">
        <span class="sidebar-user-name">${esc(user.name)}</span>
        <span class="sidebar-user-role">${esc(user.role)}</span>
      </span>
    </button>
    <button type="button" class="sidebar-logout-btn" id="btn-sidebar-logout" aria-label="Logout" title="Logout">
      ${icon('logout', 18)}
    </button>
  `;
}

function renderTopbar() {
  const meta = getRouteMeta(state.route);
  const user = state.currentUser;
  const unread = state.db.notifications.filter((n) => !n.read).length;
  const recentNotifs = state.db.notifications.slice(0, 6);

  topbarEl.innerHTML = `
    <div class="topbar-left">
      <button type="button" class="topbar-toggle" id="btn-sidebar-toggle" aria-label="Toggle navigation sidebar">
        ${icon('menu', 19)}
      </button>
      <div class="topbar-heading">
        <nav class="breadcrumb" aria-label="Breadcrumb">
          ${meta.breadcrumbs
            .map((crumb, idx) => {
              const isLast = idx === meta.breadcrumbs.length - 1;
              if (idx === 0) return `<button type="button" class="breadcrumb-link" data-nav="dashboard">${esc(crumb)}</button>`;
              return `<span class="breadcrumb-sep" aria-hidden="true">/</span><span${isLast ? ' aria-current="page" style="color:var(--color-text-secondary);font-weight:500;"' : ''}>${esc(crumb)}</span>`;
            })
            .join('')}
        </nav>
        <div class="topbar-title">${esc(meta.title)}</div>
      </div>
    </div>

    <div class="topbar-right">
      <div class="global-search">
        <span class="global-search-icon">${icon('search', 16)}</span>
        <label class="sr-only" for="global-search-input">Global search</label>
        <input id="global-search-input" type="search" class="global-search-input" placeholder="Search students, staff, courses..." autocomplete="off" />
        <span class="global-search-kbd" aria-hidden="true">/</span>
        <div id="global-search-results" class="search-results-panel" hidden></div>
      </div>

      <span class="topbar-date">${esc(formatDate(todayISO(), 'medium'))}</span>
      <span class="topbar-divider" aria-hidden="true"></span>

      <div class="dropdown-wrap">
        <button type="button" class="icon-btn" id="btn-notif-toggle" aria-label="Notifications${unread ? ` (${unread} unread)` : ''}" aria-expanded="false">
          ${icon('bell', 18)}
          ${unread > 0 ? `<span class="notif-count">${unread > 9 ? '9+' : unread}</span>` : ''}
        </button>
        <div id="notif-dropdown" class="dropdown-menu dropdown-menu--wide" hidden>
          <div class="dropdown-header">
            <span class="dropdown-header-title">Notifications</span>
            ${unread > 0 ? `<button type="button" class="btn-link" id="btn-top-read-all">Mark all read</button>` : ''}
          </div>
          <div class="notif-list">
            ${
              recentNotifs.length === 0
                ? `<div class="search-empty">No notifications right now.</div>`
                : recentNotifs
                    .map(
                      (n) => `
                    <button type="button" class="notif-row${n.read ? '' : ' is-unread'}" data-top-notif="${esc(n.id)}">
                      <span class="notif-row-title">${esc(n.title)}</span>
                      <span class="notif-row-msg">${esc(n.message)}</span>
                      <span class="notif-row-time">${esc(formatRelativeTime(n.time))}</span>
                    </button>`
                    )
                    .join('')
            }
          </div>
          <div class="dropdown-footer">
            <button type="button" class="btn-link" data-nav="communication/notifications">View all notifications</button>
          </div>
        </div>
      </div>

      <div class="dropdown-wrap">
        <button type="button" class="profile-trigger" id="btn-profile-toggle" aria-expanded="false" aria-label="Account menu">
          ${avatarHtml(user.name, 'solid')}
          <span class="profile-meta">
            <span class="profile-name">${esc(user.name)}</span>
            <span class="profile-role">${esc(user.role)}</span>
          </span>
          <span class="profile-caret" style="color:var(--color-text-muted);display:inline-flex;">${icon('chevronDown', 15)}</span>
        </button>
        <div id="profile-dropdown" class="dropdown-menu" hidden>
          <div style="padding:8px 12px 10px;border-bottom:1px solid var(--color-border);margin-bottom:6px;">
            <div style="font-size:13.5px;font-weight:700;">${esc(user.name)}</div>
            <div style="font-size:12px;color:var(--color-text-muted);">${esc(user.email)}</div>
          </div>
          <button type="button" class="dropdown-item" id="btn-menu-profile">${icon('user', 16)} View Profile</button>
          <button type="button" class="dropdown-item" id="btn-menu-settings">${icon('settings', 16)} Account Settings</button>
          <div class="dropdown-sep"></div>
          <button type="button" class="dropdown-item dropdown-item--danger" id="btn-menu-logout">${icon('logout', 16)} Logout</button>
        </div>
      </div>
    </div>
  `;

  bindGlobalSearch();
}

function renderFooter() {
  const s = state.db.settings;
  footerEl.innerHTML = `
    <span>&copy; ${new Date().getFullYear()} ${esc(s.instituteName === 'VISION INSTITUTE' ? 'Vision Institute' : s.instituteName)} &middot; Sample demonstration data stored locally in your browser.</span>
    <span class="footer-credit">
      <span>Designed &amp; Developed by <strong>Ali Hassan</strong></span>
      <span aria-hidden="true">&middot;</span>
      <button type="button" class="btn-link" style="font-size:12.5px;padding:2px 4px;" id="btn-footer-about">About &amp; Credits</button>
    </span>
  `;
}

function renderShellChrome() {
  shellEl.classList.toggle('sidebar-collapsed', state.sidebarCollapsed);
  shellEl.classList.toggle('mobile-nav-open', state.mobileNavOpen);
  renderSidebar();
  renderTopbar();
  renderFooter();
}

function openAccountProfileModal() {
  const u = state.currentUser;
  if (!u) return;
  closeDropdowns();
  openModal({
    title: 'Account Profile',
    subtitle: 'Local demonstration session details.',
    size: 'sm',
    bodyHtml: `
      <div style="display:flex;align-items:center;gap:16px;margin-bottom:20px;">
        ${avatarHtml(u.name, 'solid avatar--lg')}
        <div>
          <h3 style="font-size:18px;">${esc(u.name)}</h3>
          <p class="card-subtitle">${esc(u.email)}</p>
          <div style="margin-top:6px;">${statusBadge('Converted').replace('Converted', esc(u.role))}</div>
        </div>
      </div>
      <dl class="detail-grid detail-grid--2">
        <div class="detail-item"><dt>Username</dt><dd class="mono-id">${esc(u.username)}</dd></div>
        <div class="detail-item"><dt>Status</dt><dd>${statusBadge(u.status)}</dd></div>
        <div class="detail-item"><dt>Session Type</dt><dd>Browser Demo</dd></div>
        <div class="detail-item"><dt>Last Active</dt><dd>${esc(formatRelativeTime(u.lastLogin) || 'Just now')}</dd></div>
      </dl>
    `,
    footerHtml: `
      <button type="button" class="btn btn--outline" data-modal-close>Close</button>
      ${can('users', 'view') ? `<button type="button" class="btn btn--secondary" id="btn-open-roles">Switch Role</button>` : ''}
    `,
    onMount(dialog) {
      dialog.querySelector('#btn-open-roles')?.addEventListener('click', () => {
        closeModal();
        navigate('users');
      });
    },
  });
}

/* ==========================================================================
   Global Search across Students, Employees, Classes, Courses, Admissions, Payments
   ========================================================================== */
function runGlobalSearch(rawQuery) {
  const q = rawQuery.trim().toLowerCase();
  const panel = document.getElementById('global-search-results');
  if (!panel) return;
  if (!q) {
    panel.hidden = true;
    panel.innerHTML = '';
    return;
  }

  const groups = [];
  const students = state.db.students
    .filter((s) => `${s.studentId} ${s.fullName} ${s.email} ${s.contact}`.toLowerCase().includes(q))
    .slice(0, 4);
  if (students.length) {
    groups.push({
      label: 'Students',
      items: students.map((s) => ({ title: s.fullName, sub: `${s.studentId} · ${s.email}`, action: () => { state.viewState.studentProfile.studentId = s.id; navigate('students/profiles'); } })),
    });
  }

  const employees = state.db.employees
    .filter((e) => `${e.employeeId} ${e.fullName} ${e.department} ${e.designation}`.toLowerCase().includes(q))
    .slice(0, 3);
  if (employees.length) {
    groups.push({
      label: 'Employees',
      items: employees.map((e) => ({ title: e.fullName, sub: `${e.employeeId} · ${e.designation}`, action: () => { state.viewState.employees.search = e.fullName; navigate('employees/records'); } })),
    });
  }

  const courses = state.db.courses.filter((c) => `${c.code} ${c.name}`.toLowerCase().includes(q)).slice(0, 3);
  const classes = state.db.classes.filter((c) => `${c.code} ${c.name}`.toLowerCase().includes(q)).slice(0, 3);
  if (classes.length || courses.length) {
    groups.push({
      label: 'Classes & Courses',
      items: [
        ...classes.map((c) => ({ title: c.name, sub: `Class · ${c.code}`, action: () => navigate('academics/classes') })),
        ...courses.map((c) => ({ title: c.name, sub: `Course · ${c.code}`, action: () => navigate('academics/courses') })),
      ],
    });
  }

  const admissions = state.db.admissions.filter((a) => `${a.applicationNo} ${a.fullName}`.toLowerCase().includes(q)).slice(0, 3);
  if (admissions.length) {
    groups.push({
      label: 'Admissions',
      items: admissions.map((a) => ({ title: a.fullName, sub: `${a.applicationNo} · ${a.status}`, action: () => { state.viewState.admissions.search = a.applicationNo; navigate('admissions/applications'); } })),
    });
  }

  const payments = state.db.payments.filter((p) => `${p.receiptNo} ${p.reference}`.toLowerCase().includes(q)).slice(0, 3);
  if (payments.length) {
    groups.push({
      label: 'Payments',
      items: payments.map((p) => ({ title: p.receiptNo, sub: `${formatCurrency(p.amount, state.db.settings)} · ${p.method}`, action: () => { state.viewState.finance.historySearch = p.receiptNo; navigate('finance/history'); } })),
    });
  }

  if (groups.length === 0) {
    panel.innerHTML = `<div class="search-empty">No records matched &ldquo;${esc(rawQuery)}&rdquo;.</div>`;
    panel.hidden = false;
    return;
  }

  const flatActions = [];
  panel.innerHTML = groups
    .map((g) => {
      const itemsHtml = g.items
        .map((it) => {
          const idx = flatActions.push(it.action) - 1;
          return `
            <button type="button" class="search-result-item" data-sr-idx="${idx}">
              <span class="search-result-main">
                <span class="search-result-title">${esc(it.title)}</span>
                <span class="search-result-sub">${esc(it.sub)}</span>
              </span>
              <span style="color:var(--color-text-faint);">${icon('chevronRight', 14)}</span>
            </button>`;
        })
        .join('');
      return `<div class="search-group-title">${esc(g.label)}</div>${itemsHtml}`;
    })
    .join('');

  panel.hidden = false;
  panel.onclick = (e) => {
    const btn = e.target.closest('[data-sr-idx]');
    if (!btn) return;
    const fn = flatActions[Number(btn.dataset.srIdx)];
    const input = document.getElementById('global-search-input');
    if (input) input.value = '';
    panel.hidden = true;
    if (fn) fn();
  };
}

function bindGlobalSearch() {
  const input = document.getElementById('global-search-input');
  if (!input) return;
  const debounced = debounce((val) => runGlobalSearch(val), 140);
  input.addEventListener('input', (e) => debounced(e.target.value));
  input.addEventListener('focus', () => {
    if (input.value.trim()) runGlobalSearch(input.value);
  });
}

/* ==========================================================================
   Page Router
   ========================================================================== */
function renderCurrentPage() {
  if (!state.currentUser) return;
  pageContainerEl.onclick = null;
  pageContainerEl.innerHTML = '';

  const [section, subRoute] = state.route.split('/');
  const ctx = {
    navigate,
    routeParams: state.routeParams,
    openAddStudent: () =>
      openStudentFormModal(null, {
        onSaved: (saved) => {
          state.viewState.studentProfile.studentId = saved.id;
          renderCurrentPage();
        },
      }),
  };

  if (!can(section, 'view')) {
    pageContainerEl.innerHTML = `<div class="card">${emptyState({
      iconName: 'users',
      title: 'Access restricted for current demo role',
      message: `The ${state.currentUser.role} role does not have permission to view this section.`,
      actionHtml: `<button type="button" class="btn btn--primary" data-nav="dashboard">Return to Dashboard</button>`,
    })}</div>`;
    return;
  }

  switch (section) {
    case 'dashboard': renderDashboard(pageContainerEl, ctx); break;
    case 'admissions': renderAdmissions(pageContainerEl, subRoute, ctx); break;
    case 'students': renderStudents(pageContainerEl, subRoute, ctx); break;
    case 'academics': renderAcademics(pageContainerEl, subRoute, ctx); break;
    case 'attendance': renderAttendance(pageContainerEl, subRoute, ctx); break;
    case 'finance': renderFinance(pageContainerEl, subRoute, ctx); break;
    case 'exams': renderExaminations(pageContainerEl, subRoute, ctx); break;
    case 'employees': renderEmployees(pageContainerEl, subRoute, ctx); break;
    case 'timetable': renderTimetable(pageContainerEl, ctx); break;
    case 'library': renderLibrary(pageContainerEl, ctx); break;
    case 'communication': renderCommunication(pageContainerEl, subRoute, ctx); break;
    case 'reports': renderReports(pageContainerEl, ctx); break;
    case 'users': renderUsers(pageContainerEl, ctx); break;
    case 'settings': renderSettings(pageContainerEl, ctx); break;
    default: renderDashboard(pageContainerEl, ctx); break;
  }
}

/* ==========================================================================
   Global Event Delegation
   ========================================================================== */
document.addEventListener('click', (e) => {
  const navBtn = e.target.closest('[data-nav]');
  if (navBtn && !navBtn.disabled && state.currentUser) {
    e.preventDefault();
    navigate(navBtn.dataset.nav);
    return;
  }

  const groupBtn = e.target.closest('[data-toggle-group]');
  if (groupBtn) {
    const id = groupBtn.dataset.toggleGroup;
    if (state.sidebarCollapsed && window.innerWidth > 1024) {
      state.sidebarCollapsed = false;
      state.openGroups.add(id);
      persistUiPrefs();
      renderShellChrome();
      if (groupBtn.dataset.firstRoute) navigate(groupBtn.dataset.firstRoute);
      return;
    }
    if (state.openGroups.has(id)) state.openGroups.delete(id);
    else state.openGroups.add(id);
    persistUiPrefs();
    renderSidebar();
    return;
  }

  if (e.target.closest('#btn-sidebar-toggle')) {
    if (window.innerWidth <= 1024) {
      state.mobileNavOpen = !state.mobileNavOpen;
      shellEl.classList.toggle('mobile-nav-open', state.mobileNavOpen);
    } else {
      state.sidebarCollapsed = !state.sidebarCollapsed;
      persistUiPrefs();
      shellEl.classList.toggle('sidebar-collapsed', state.sidebarCollapsed);
    }
    return;
  }

  if (e.target.closest('#btn-close-mobile-nav') || e.target === sidebarBackdropEl) {
    state.mobileNavOpen = false;
    shellEl.classList.remove('mobile-nav-open');
    return;
  }

  if (e.target.closest('#btn-notif-toggle')) {
    const next = activeDropdown === 'notif' ? null : 'notif';
    closeDropdowns();
    if (next) {
      activeDropdown = 'notif';
      document.getElementById('notif-dropdown')?.removeAttribute('hidden');
      document.getElementById('btn-notif-toggle')?.setAttribute('aria-expanded', 'true');
    }
    return;
  }

  if (e.target.closest('#btn-profile-toggle')) {
    const next = activeDropdown === 'profile' ? null : 'profile';
    closeDropdowns();
    if (next) {
      activeDropdown = 'profile';
      document.getElementById('profile-dropdown')?.removeAttribute('hidden');
      document.getElementById('btn-profile-toggle')?.setAttribute('aria-expanded', 'true');
    }
    return;
  }

  if (e.target.closest('#btn-top-read-all')) {
    state.db.notifications.forEach((n) => { n.read = true; });
    persistDb();
    emit('data');
    closeDropdowns();
    return;
  }

  const topNotif = e.target.closest('[data-top-notif]');
  if (topNotif) {
    const n = state.db.notifications.find((x) => x.id === topNotif.dataset.topNotif);
    if (n) {
      updateRecord('notifications', n.id, { read: true });
      emit('data');
      closeDropdowns();
      navigate(n.route || 'dashboard');
    }
    return;
  }

  if (e.target.closest('#btn-menu-profile') || e.target.closest('#btn-sidebar-profile')) {
    openAccountProfileModal();
    return;
  }

  if (e.target.closest('#btn-menu-settings')) {
    closeDropdowns();
    if (can('settings', 'view')) {
      state.viewState.settings.tab = 'preferences';
      navigate('settings');
    } else {
      openAccountProfileModal();
    }
    return;
  }

  if (e.target.closest('#btn-footer-about')) {
    state.viewState.settings.tab = 'about';
    if (can('settings', 'view')) navigate('settings');
    else {
      openModal({
        title: 'About Vision Institute',
        size: 'sm',
        bodyHtml: `<p style="font-size:14px;color:var(--color-text-secondary);line-height:1.6;">Smart Student Management Dashboard &mdash; ${esc(state.db.settings.tagline)}<br/><br/><strong>Designed &amp; Developed by Ali Hassan</strong></p>`,
        footerHtml: `<button type="button" class="btn btn--primary" data-modal-close>Close</button>`,
      });
    }
    return;
  }

  if (e.target.closest('#btn-menu-logout') || e.target.closest('#btn-sidebar-logout')) {
    closeDropdowns();
    logoutUser();
    showToast('Signed out', 'You have exited the demo session.', 'info');
    return;
  }

  if (!e.target.closest('.dropdown-wrap') && !e.target.closest('.global-search')) {
    closeDropdowns();
  }
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    closeDropdowns();
    if (state.mobileNavOpen) {
      state.mobileNavOpen = false;
      shellEl.classList.remove('mobile-nav-open');
    }
  }
  if ((e.key === '/' || ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k')) && state.currentUser) {
    const tag = document.activeElement?.tagName;
    if (e.key === '/' && (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT')) return;
    const input = document.getElementById('global-search-input');
    if (input && window.getComputedStyle(input.parentElement).display !== 'none') {
      e.preventDefault();
      input.focus();
      input.select();
    }
  }
});

window.addEventListener('hashchange', () => {
  if (state.currentUser) {
    const r = parseHashRoute();
    if (r !== state.route) navigate(r);
  }
});

function syncRootView(reason) {
  if (!state.currentUser) {
    shellEl.hidden = true;
    loginEl.hidden = false;
    renderLogin();
    return;
  }
  loginEl.hidden = true;
  shellEl.hidden = false;
  if (reason === 'data') {
    renderTopbar();
    return;
  }
  renderShellChrome();
  renderCurrentPage();
}

// Collapsed sidebar floating tooltip
const navTooltipEl = document.getElementById('chart-tooltip');
sidebarNavEl.addEventListener('pointerover', (e) => {
  if (!state.sidebarCollapsed || window.innerWidth <= 1024 || !navTooltipEl) return;
  const btn = e.target.closest('.nav-btn[data-tooltip]');
  if (!btn) return;
  const rect = btn.getBoundingClientRect();
  navTooltipEl.textContent = btn.getAttribute('data-tooltip') || '';
  navTooltipEl.style.left = `${rect.right + 12}px`;
  navTooltipEl.style.top = `${rect.top + rect.height / 2 - 16}px`;
  navTooltipEl.hidden = false;
});
sidebarNavEl.addEventListener('pointerout', (e) => {
  if (!navTooltipEl) return;
  if (e.target.closest('.nav-btn[data-tooltip]')) navTooltipEl.hidden = true;
});

subscribe(syncRootView);

// Initial boot
state.route = parseHashRoute();
if (state.currentUser) {
  const meta = getRouteMeta(state.route);
  if (meta.groupId) state.openGroups.add(meta.groupId);
}
syncRootView('boot');

if (state.recoveredFromCorruption) {
  showToast('Storage recovered', 'Previous local data was invalid, so sample records were restored.', 'warning', 5000);
}
