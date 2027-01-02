/* ==========================================================================
   Communication Module
   Announcements, Internal Demo Messages, and Notification Center
   Note: All notices and messages stay locally in browser LocalStorage.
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
  logActivity,
  persistDb,
  pushNotification,
  state,
  updateRecord,
} from '../state.js';
import {
  applyFormErrors,
  esc,
  formatDate,
  formatRelativeTime,
  getFormValues,
  isEmpty,
  todayISO,
} from '../validation.js';

function renderAnnouncements(container, ctx) {
  const canManage = can('communication', 'manage');
  const list = [...state.db.announcements].sort((a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)) || b.date.localeCompare(a.date));

  const openAnnModal = (existing = null) => {
    const isEdit = Boolean(existing);
    openModal({
      title: isEdit ? 'Edit Announcement' : 'Publish Announcement',
      subtitle: 'Announcements are stored locally in this demo; no external email or SMS is dispatched.',
      bodyHtml: `
        <form id="ann-form" novalidate>
          <div class="form-grid">
            ${fieldHtml({ label: 'Title', name: 'title', required: true, full: true, inputHtml: `<input id="fld-title" name="title" class="form-input" value="${esc(existing?.title || '')}" />` })}
            ${fieldHtml({ label: 'Audience', name: 'audience', inputHtml: `<select id="fld-audience" name="audience" class="form-select">${selectOptions(['All', 'Students', 'Teachers', 'Staff', 'Parents'], existing?.audience || 'All', null)}</select>` })}
            ${fieldHtml({ label: 'Priority', name: 'priority', inputHtml: `<select id="fld-priority" name="priority" class="form-select">${selectOptions(['Normal', 'Important', 'Urgent'], existing?.priority || 'Normal', null)}</select>` })}
            ${fieldHtml({ label: 'Publish Date', name: 'date', required: true, inputHtml: `<input id="fld-date" name="date" type="date" class="form-input" value="${esc(existing?.date || todayISO())}" />` })}
            <div class="form-field" style="justify-content:flex-end;padding-bottom:10px;">
              <label class="checkbox-label"><input type="checkbox" name="pinned" value="1" ${existing?.pinned ? 'checked' : ''} /> Pin to top</label>
            </div>
            ${fieldHtml({ label: 'Message', name: 'body', required: true, full: true, inputHtml: `<textarea id="fld-body" name="body" class="form-textarea" style="min-height:120px;">${esc(existing?.body || '')}</textarea>` })}
          </div>
        </form>
      `,
      footerHtml: `
        <button type="button" class="btn btn--outline" data-modal-close>Cancel</button>
        <button type="submit" form="ann-form" class="btn btn--primary">${isEdit ? 'Save Changes' : 'Publish'}</button>
      `,
      onMount(dialog) {
        dialog.querySelector('#ann-form').addEventListener('submit', (e) => {
          e.preventDefault();
          const v = getFormValues(e.target);
          const errors = {};
          if (isEmpty(v.title)) errors.title = 'Title is required.';
          if (isEmpty(v.body)) errors.body = 'Message is required.';
          if (!applyFormErrors(e.target, errors)) return;
          const payload = {
            title: v.title,
            audience: v.audience,
            priority: v.priority,
            date: v.date || todayISO(),
            pinned: Boolean(e.target.querySelector('[name="pinned"]').checked),
            body: v.body,
            author: state.currentUser?.name || 'Administrator',
          };
          if (isEdit) updateRecord('announcements', existing.id, payload);
          else {
            addRecord('announcements', payload);
            pushNotification(`Announcement: ${v.title}`, v.body.slice(0, 110), 'communication/announcements');
            logActivity('Announcement', `Published: ${v.title}`, `Audience: ${v.audience}`, 'communication/announcements');
          }
          showToast(isEdit ? 'Announcement updated' : 'Announcement published', v.title, 'success');
          closeModal();
          emit('data');
          renderAnnouncements(container, ctx);
        });
      },
    });
  };

  container.innerHTML = `
    <div class="page-header">
      <div class="page-header-text">
        <h1 class="page-heading">Announcements</h1>
        <p class="page-subtitle">Publish campus-wide notices stored locally in this demonstration dashboard.</p>
      </div>
      <div class="page-actions">
        <button type="button" class="btn btn--primary" data-ann-add ${canManage ? '' : 'disabled'}>${icon('plus', 16)} New Announcement</button>
      </div>
    </div>

    ${canManage ? '' : readOnlyBanner('Announcements')}

    <div class="card">
      ${
        list.length === 0
          ? emptyState({ iconName: 'megaphone', title: 'No announcements', message: 'Create an announcement to notify dashboard users.' })
          : list
              .map(
                (a) => `
              <article class="announcement-item">
                <div class="announcement-top">
                  <div>
                    <h2 class="card-title">${esc(a.title)}</h2>
                    <div class="card-subtitle" style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-top:4px;">
                      <span>Audience: ${esc(a.audience)}</span>
                      <span aria-hidden="true">&middot;</span>
                      <span>${esc(formatDate(a.date))}</span>
                      <span aria-hidden="true">&middot;</span>
                      <span>By ${esc(a.author)}</span>
                      ${a.pinned ? statusBadge('Converted').replace('Converted', 'Pinned') : ''}
                      ${a.priority !== 'Normal' ? statusBadge(a.priority) : ''}
                    </div>
                  </div>
                  ${
                    canManage
                      ? `<div class="row-actions">
                          <button type="button" class="icon-btn icon-btn--ghost" data-ann-edit="${esc(a.id)}" aria-label="Edit">${icon('edit', 16)}</button>
                          <button type="button" class="icon-btn icon-btn--ghost icon-btn--danger" data-ann-del="${esc(a.id)}" aria-label="Delete">${icon('trash', 16)}</button>
                        </div>`
                      : ''
                  }
                </div>
                <p class="announcement-body">${esc(a.body)}</p>
              </article>`
              )
              .join('')
      }
    </div>
  `;

  container.onclick = async (e) => {
    if (e.target.closest('[data-ann-add]')) return openAnnModal(null);
    const eid = e.target.closest('[data-ann-edit]')?.dataset.annEdit;
    if (eid) return openAnnModal(state.db.announcements.find((x) => x.id === eid));
    const did = e.target.closest('[data-ann-del]')?.dataset.annDel;
    if (did) {
      const a = state.db.announcements.find((x) => x.id === did);
      const ok = await confirmDialog({ title: 'Delete announcement?', message: `Remove "${a.title}"?`, confirmText: 'Delete' });
      if (ok) {
        deleteRecord('announcements', did);
        showToast('Announcement deleted', a.title, 'warning');
        renderAnnouncements(container, ctx);
      }
    }
  };
}

function renderMessages(container, ctx) {
  const cv = state.viewState.communication;
  const msgs = [...state.db.messages].sort((a, b) => b.date.localeCompare(a.date));
  const selected = msgs.find((m) => m.id === cv.selectedMessageId) || msgs[0] || null;
  if (selected && !selected.read) {
    updateRecord('messages', selected.id, { read: true });
    selected.read = true;
  }

  const openComposeModal = (replyTo = null) => {
    const recipients = [
      ...state.db.employees.map((e) => `${e.fullName} (${e.designation})`),
      ...state.db.students.slice(0, 15).map((s) => `${s.fullName} (${s.studentId})`),
    ];
    openModal({
      title: replyTo ? `Reply: ${replyTo.subject}` : 'Compose Internal Message',
      subtitle: 'Local demonstration inbox only — does not send real email or SMS.',
      bodyHtml: `
        <form id="msg-form" novalidate>
          ${fieldHtml({
            label: 'Recipient',
            name: 'recipientName',
            required: true,
            inputHtml: `<input id="fld-recipientName" name="recipientName" list="recipient-list" class="form-input" value="${esc(replyTo ? replyTo.senderName : '')}" placeholder="Select or type recipient..." />
              <datalist id="recipient-list">${recipients.map((r) => `<option value="${esc(r)}"></option>`).join('')}</datalist>`,
          })}
          ${fieldHtml({ label: 'Subject', name: 'subject', required: true, inputHtml: `<input id="fld-subject" name="subject" class="form-input" value="${esc(replyTo ? `Re: ${replyTo.subject.replace(/^Re:\s*/i, '')}` : '')}" />` })}
          ${fieldHtml({ label: 'Message', name: 'body', required: true, inputHtml: `<textarea id="fld-body" name="body" class="form-textarea" style="min-height:120px;"></textarea>` })}
        </form>
      `,
      footerHtml: `
        <button type="button" class="btn btn--outline" data-modal-close>Cancel</button>
        <button type="submit" form="msg-form" class="btn btn--primary">${icon('send', 15)} Save &amp; Send (Demo)</button>
      `,
      onMount(dialog) {
        dialog.querySelector('#msg-form').addEventListener('submit', (e) => {
          e.preventDefault();
          const v = getFormValues(e.target);
          const errors = {};
          if (isEmpty(v.recipientName)) errors.recipientName = 'Recipient is required.';
          if (isEmpty(v.subject)) errors.subject = 'Subject is required.';
          if (isEmpty(v.body)) errors.body = 'Message body is required.';
          if (!applyFormErrors(e.target, errors)) return;
          const created = addRecord('messages', {
            senderName: state.currentUser?.name || 'Administrator',
            senderRole: state.currentUser?.role || 'Administrator',
            recipientName: v.recipientName,
            recipientRole: 'Recipient',
            subject: v.subject,
            body: v.body,
            date: new Date().toISOString(),
            read: true,
          });
          cv.selectedMessageId = created.id;
          showToast('Message saved (demo)', `Logged message to ${v.recipientName}.`, 'success');
          closeModal();
          renderMessages(container, ctx);
        });
      },
    });
  };

  container.innerHTML = `
    <div class="page-header">
      <div class="page-header-text">
        <h1 class="page-heading">Messages</h1>
        <p class="page-subtitle">Internal demonstration messaging stored in your browser (external email/SMS requires a backend).</p>
      </div>
      <div class="page-actions">
        <button type="button" class="btn btn--primary" id="btn-compose-msg">${icon('send', 15)} Compose</button>
      </div>
    </div>

    <div class="card card--flush">
      ${
        msgs.length === 0
          ? emptyState({ iconName: 'inbox', title: 'No messages yet', message: 'Compose a demonstration message to test the inbox.' })
          : `<div class="messages-layout">
              <div class="messages-list">
                ${msgs
                  .map(
                    (m) => `
                  <button type="button" class="message-item${selected?.id === m.id ? ' is-active' : ''}${!m.read ? ' is-unread' : ''}" data-msg-id="${esc(m.id)}">
                    <div class="message-item-top">
                      <span>${esc(m.senderName)}</span>
                      <span>${esc(formatRelativeTime(m.date))}</span>
                    </div>
                    <div class="message-item-subject">${esc(m.subject)}</div>
                    <div class="message-item-preview">${esc(m.body)}</div>
                  </button>`
                  )
                  .join('')}
              </div>
              <div class="message-detail">
                ${
                  selected
                    ? `
                      <div class="card-header" style="margin-bottom:0;padding-bottom:14px;border-bottom:1px solid var(--color-border);">
                        <div>
                          <h2 class="card-title" style="font-size:18px;">${esc(selected.subject)}</h2>
                          <p class="card-subtitle">From <strong>${esc(selected.senderName)}</strong> to <strong>${esc(selected.recipientName)}</strong> &middot; ${esc(formatRelativeTime(selected.date))}</p>
                        </div>
                        <div class="row-actions">
                          <button type="button" class="btn btn--secondary btn--sm" id="btn-reply-msg">Reply</button>
                          <button type="button" class="icon-btn icon-btn--ghost icon-btn--danger" data-msg-del="${esc(selected.id)}" aria-label="Delete message">${icon('trash', 16)}</button>
                        </div>
                      </div>
                      <p style="font-size:14.5px;line-height:1.7;color:var(--color-text-primary);white-space:pre-line;max-width:72ch;">${esc(selected.body)}</p>
                    `
                    : ''
                }
              </div>
            </div>`
      }
    </div>
  `;

  container.onclick = async (e) => {
    if (e.target.closest('#btn-compose-msg')) return openComposeModal(null);
    if (e.target.closest('#btn-reply-msg') && selected) return openComposeModal(selected);
    const mid = e.target.closest('[data-msg-id]')?.dataset.msgId;
    if (mid) {
      cv.selectedMessageId = mid;
      renderMessages(container, ctx);
      return;
    }
    const did = e.target.closest('[data-msg-del]')?.dataset.msgDel;
    if (did) {
      const ok = await confirmDialog({ title: 'Delete message?', message: 'Remove this message from the local inbox?', confirmText: 'Delete' });
      if (ok) {
        deleteRecord('messages', did);
        cv.selectedMessageId = state.db.messages[0]?.id || '';
        showToast('Message deleted', '', 'warning');
        renderMessages(container, ctx);
      }
    }
  };
}

function renderNotificationsPage(container, ctx) {
  const cv = state.viewState.communication;
  const list = state.db.notifications.filter((n) => (cv.notifFilter === 'unread' ? !n.read : true));

  container.innerHTML = `
    <div class="page-header">
      <div class="page-header-text">
        <h1 class="page-heading">Notifications</h1>
        <p class="page-subtitle">Stay informed on admissions, payments, attendance, and announcements.</p>
      </div>
      <div class="page-actions">
        <button type="button" class="btn btn--outline" id="btn-ntf-read-all">Mark All Read</button>
        <button type="button" class="btn btn--ghost" id="btn-ntf-clear-read">Clear Read</button>
      </div>
    </div>

    <div class="card card--flush">
      <div class="toolbar">
        <div class="segmented">
          <button type="button" class="segmented-btn${cv.notifFilter === 'all' ? ' is-active' : ''}" data-nf="all">All (${state.db.notifications.length})</button>
          <button type="button" class="segmented-btn${cv.notifFilter === 'unread' ? ' is-active' : ''}" data-nf="unread">Unread (${state.db.notifications.filter((n) => !n.read).length})</button>
        </div>
      </div>
      ${
        list.length === 0
          ? emptyState({ iconName: 'bell', title: 'All caught up', message: 'There are no notifications in this view.' })
          : `<div>
              ${list
                .map(
                  (n) => `
                <div class="notif-row${n.read ? '' : ' is-unread'}" style="display:flex;flex-direction:row;align-items:center;justify-content:space-between;gap:16px;">
                  <div style="flex:1;min-width:0;">
                    <div class="notif-row-title" style="justify-content:flex-start;">
                      <button type="button" class="person-cell-link" data-ntf-open="${esc(n.id)}">${esc(n.title)}</button>
                      ${!n.read ? statusBadge('New').replace('New', 'Unread') : ''}
                    </div>
                    <div class="notif-row-msg">${esc(n.message)}</div>
                    <div class="notif-row-time">${esc(formatRelativeTime(n.time))}</div>
                  </div>
                  <button type="button" class="icon-btn icon-btn--ghost icon-btn--danger" data-ntf-del="${esc(n.id)}" aria-label="Delete notification">${icon('trash', 15)}</button>
                </div>`
                )
                .join('')}
            </div>`
      }
    </div>
  `;

  container.onclick = (e) => {
    const nf = e.target.closest('[data-nf]')?.dataset.nf;
    if (nf) { cv.notifFilter = nf; renderNotificationsPage(container, ctx); return; }
    if (e.target.closest('#btn-ntf-read-all')) {
      state.db.notifications.forEach((n) => { n.read = true; });
      persistDb();
      emit('data');
      renderNotificationsPage(container, ctx);
      return;
    }
    if (e.target.closest('#btn-ntf-clear-read')) {
      state.db.notifications = state.db.notifications.filter((n) => !n.read);
      persistDb();
      emit('data');
      renderNotificationsPage(container, ctx);
      return;
    }
    const oid = e.target.closest('[data-ntf-open]')?.dataset.ntfOpen;
    if (oid) {
      const n = state.db.notifications.find((x) => x.id === oid);
      if (n) {
        updateRecord('notifications', n.id, { read: true });
        emit('data');
        if (n.route) ctx.navigate(n.route);
      }
      return;
    }
    const did = e.target.closest('[data-ntf-del]')?.dataset.ntfDel;
    if (did) {
      deleteRecord('notifications', did);
      emit('data');
      renderNotificationsPage(container, ctx);
    }
  };
}

export function renderCommunication(container, subRoute, ctx) {
  if (subRoute === 'messages') return renderMessages(container, ctx);
  if (subRoute === 'notifications') return renderNotificationsPage(container, ctx);
  return renderAnnouncements(container, ctx);
}
