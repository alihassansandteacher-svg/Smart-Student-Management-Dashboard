/* ==========================================================================
   Timetable & Calendar Module
   Weekly Class Timetable Grid + Institute Events & Deadlines CRUD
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
  getEmployeeName,
  getSectionName,
  getSubjectName,
  logActivity,
  state,
  updateRecord,
} from '../state.js';
import { applyFormErrors, esc, formatDate, getFormValues, isEmpty, todayISO } from '../validation.js';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const SLOTS = ['08:30 - 09:30', '09:40 - 10:40', '11:00 - 12:00', '12:10 - 01:10', '01:30 - 02:30'];

export function renderTimetable(container, ctx) {
  const tv = state.viewState.timetable;
  const canManage = can('timetable', 'manage');
  const teachers = state.db.employees.filter((e) => e.type === 'Teacher' && e.status !== 'Inactive');
  const sections = state.db.sections.filter((s) => !tv.classId || s.classId === tv.classId);

  const openSlotModal = (existing = null) => {
    const isEdit = Boolean(existing);
    openModal({
      title: isEdit ? 'Edit Timetable Slot' : 'Add Timetable Entry',
      bodyHtml: `
        <form id="tt-form" novalidate>
          <div class="form-grid">
            ${fieldHtml({ label: 'Day', name: 'day', required: true, inputHtml: `<select id="fld-day" name="day" class="form-select">${selectOptions(DAYS, existing?.day || 'Monday', null)}</select>` })}
            ${fieldHtml({ label: 'Time Slot', name: 'timeSlot', required: true, inputHtml: `<select id="fld-timeSlot" name="timeSlot" class="form-select">${selectOptions(SLOTS, existing?.timeSlot || SLOTS[0], null)}</select>` })}
            ${fieldHtml({ label: 'Class', name: 'classId', required: true, inputHtml: `<select id="fld-classId" name="classId" class="form-select">${selectOptions(state.db.classes, existing?.classId || tv.classId || '', 'Select class')}</select>` })}
            ${fieldHtml({ label: 'Section', name: 'sectionId', required: true, inputHtml: `<select id="fld-sectionId" name="sectionId" class="form-select">${selectOptions(state.db.sections, existing?.sectionId || '', 'Select section')}</select>` })}
            ${fieldHtml({ label: 'Subject', name: 'subjectId', required: true, inputHtml: `<select id="fld-subjectId" name="subjectId" class="form-select">${selectOptions(state.db.subjects, existing?.subjectId || '', 'Select subject')}</select>` })}
            ${fieldHtml({ label: 'Teacher', name: 'teacherId', required: true, inputHtml: `<select id="fld-teacherId" name="teacherId" class="form-select">${selectOptions(teachers, existing?.teacherId || '', 'Select teacher', 'fullName', 'id')}</select>` })}
            ${fieldHtml({ label: 'Room / Lab', name: 'room', required: true, full: true, inputHtml: `<input id="fld-room" name="room" class="form-input" placeholder="Room 201" value="${esc(existing?.room || '')}" />` })}
          </div>
        </form>
      `,
      footerHtml: `
        ${isEdit && canManage ? `<button type="button" class="btn btn--danger-soft" id="btn-tt-del">Delete</button><div style="flex:1;"></div>` : ''}
        <button type="button" class="btn btn--outline" data-modal-close>Cancel</button>
        ${canManage ? `<button type="submit" form="tt-form" class="btn btn--primary">${isEdit ? 'Save Changes' : 'Add Slot'}</button>` : ''}
      `,
      onMount(dialog) {
        dialog.querySelector('#btn-tt-del')?.addEventListener('click', async () => {
          const ok = await confirmDialog({ title: 'Delete schedule slot?', message: 'Remove this class from the weekly timetable?', confirmText: 'Delete' });
          if (ok) {
            deleteRecord('timetable', existing.id);
            closeModal();
            showToast('Slot removed', '', 'warning');
            renderTimetable(container, ctx);
          }
        });
        dialog.querySelector('#tt-form').addEventListener('submit', (e) => {
          e.preventDefault();
          const v = getFormValues(e.target);
          const errors = {};
          ['classId', 'sectionId', 'subjectId', 'teacherId', 'room'].forEach((k) => {
            if (isEmpty(v[k])) errors[k] = 'Required.';
          });
          if (!applyFormErrors(e.target, errors)) return;
          if (isEdit) updateRecord('timetable', existing.id, v);
          else addRecord('timetable', v);
          showToast(isEdit ? 'Timetable updated' : 'Slot added', `${v.day} ${v.timeSlot}`, 'success');
          closeModal();
          emit('data');
          renderTimetable(container, ctx);
        });
      },
    });
  };

  const openEventModal = (existing = null) => {
    const isEdit = Boolean(existing);
    openModal({
      title: isEdit ? 'Edit Event' : 'Add Calendar Event',
      bodyHtml: `
        <form id="evt-form" novalidate>
          <div class="form-grid">
            ${fieldHtml({ label: 'Event Title', name: 'title', required: true, full: true, inputHtml: `<input id="fld-title" name="title" class="form-input" placeholder="e.g. Faculty Review Meeting" value="${esc(existing?.title || '')}" />` })}
            ${fieldHtml({ label: 'Date', name: 'date', required: true, inputHtml: `<input id="fld-date" name="date" type="date" class="form-input" value="${esc(existing?.date || todayISO())}" />` })}
            ${fieldHtml({ label: 'Time', name: 'time', inputHtml: `<input id="fld-time" name="time" type="time" class="form-input" value="${esc(existing?.time || '10:00')}" />` })}
            ${fieldHtml({ label: 'Category', name: 'category', inputHtml: `<select id="fld-category" name="category" class="form-select">${selectOptions(['Event', 'Meeting', 'Exam', 'Deadline', 'Holiday'], existing?.category || 'Event', null)}</select>` })}
            ${fieldHtml({ label: 'Location', name: 'location', inputHtml: `<input id="fld-location" name="location" class="form-input" placeholder="Main Auditorium" value="${esc(existing?.location || '')}" />` })}
            ${fieldHtml({ label: 'Description', name: 'description', full: true, inputHtml: `<textarea id="fld-description" name="description" class="form-textarea">${esc(existing?.description || '')}</textarea>` })}
          </div>
        </form>
      `,
      footerHtml: `
        <button type="button" class="btn btn--outline" data-modal-close>Cancel</button>
        <button type="submit" form="evt-form" class="btn btn--primary">${isEdit ? 'Save Changes' : 'Add Event'}</button>
      `,
      onMount(dialog) {
        dialog.querySelector('#evt-form').addEventListener('submit', (e) => {
          e.preventDefault();
          const v = getFormValues(e.target);
          const errors = {};
          if (isEmpty(v.title)) errors.title = 'Title is required.';
          if (isEmpty(v.date)) errors.date = 'Date is required.';
          if (!applyFormErrors(e.target, errors)) return;
          if (isEdit) updateRecord('events', existing.id, v);
          else {
            addRecord('events', v);
            logActivity('Event', `Scheduled: ${v.title}`, formatDate(v.date), 'timetable');
          }
          showToast(isEdit ? 'Event updated' : 'Event added', v.title, 'success');
          closeModal();
          emit('data');
          renderTimetable(container, ctx);
        });
      },
    });
  };

  let bodyHtml = '';
  if (tv.tab === 'weekly') {
    const entries = state.db.timetable.filter(
      (t) => (!tv.classId || t.classId === tv.classId) && (!tv.sectionId || t.sectionId === tv.sectionId)
    );
    bodyHtml = `
      <div class="card card--flush">
        <div class="toolbar">
          <div class="toolbar-filters">
            <select id="tt-class" class="form-select">${selectOptions(state.db.classes, tv.classId, 'All Classes')}</select>
            <select id="tt-section" class="form-select">${selectOptions(sections, tv.sectionId, 'All Sections')}</select>
          </div>
          <span style="margin-left:auto;font-size:12.5px;color:var(--color-text-muted);">${canManage ? 'Click any slot to edit or delete.' : 'View-only schedule.'}</span>
        </div>
        <div class="table-responsive">
          <div class="timetable-grid">
            <div class="tt-head">Time</div>
            ${DAYS.map((d) => `<div class="tt-head">${d}</div>`).join('')}
            ${SLOTS.map(
              (slot) => `
                <div class="tt-time">${slot}</div>
                ${DAYS.map((day) => {
                  const matches = entries.filter((e) => e.day === day && e.timeSlot === slot);
                  return `<div class="tt-cell">
                    ${matches
                      .map(
                        (m) => `
                      <button type="button" class="tt-slot" data-tt-edit="${esc(m.id)}">
                        <div class="tt-slot-title">${esc(getSubjectName(m.subjectId))}</div>
                        <div class="tt-slot-meta">${esc(getEmployeeName(m.teacherId).split(' ').slice(0, 2).join(' '))} &middot; ${esc(m.room)}</div>
                        ${!tv.classId ? `<div class="tt-slot-meta">${esc(getClassName(m.classId))} (${esc(getSectionName(m.sectionId))})</div>` : ''}
                      </button>`
                      )
                      .join('')}
                  </div>`;
                }).join('')}
              `
            ).join('')}
          </div>
        </div>
      </div>
    `;
  } else {
    const events = [...state.db.events]
      .filter((ev) => !tv.eventCategory || ev.category === tv.eventCategory)
      .sort((a, b) => a.date.localeCompare(b.date));
    bodyHtml = `
      <div class="card card--flush">
        <div class="toolbar">
          <div class="toolbar-filters">
            <select id="evt-cat" class="form-select">${selectOptions(['Event', 'Meeting', 'Exam', 'Deadline', 'Holiday'], tv.eventCategory, 'All Categories')}</select>
          </div>
        </div>
        ${
          events.length === 0
            ? emptyState({ iconName: 'timetable', title: 'No calendar events', message: 'Add meetings, exams, deadlines, or holidays.' })
            : `<div class="table-responsive">
                <table class="data-table">
                  <thead><tr><th>Date</th><th>Event</th><th>Category</th><th>Location</th><th class="col-right">Actions</th></tr></thead>
                  <tbody>
                    ${events
                      .map(
                        (ev) => `
                      <tr>
                        <td class="num"><strong>${esc(formatDate(ev.date))}</strong><div class="person-cell-sub">${esc(ev.time || 'All day')}</div></td>
                        <td><strong>${esc(ev.title)}</strong><div class="person-cell-sub">${esc(ev.description || '')}</div></td>
                        <td>${statusBadge(ev.category === 'Exam' ? 'Scheduled' : ev.category === 'Deadline' ? 'Important' : 'Normal').replace(/>.*?</, `>${esc(ev.category)}<`)}</td>
                        <td>${esc(ev.location || '—')}</td>
                        <td class="col-right">
                          ${
                            canManage
                              ? `<div class="row-actions">
                                  <button type="button" class="icon-btn icon-btn--ghost" data-evt-edit="${esc(ev.id)}" aria-label="Edit">${icon('edit', 16)}</button>
                                  <button type="button" class="icon-btn icon-btn--ghost icon-btn--danger" data-evt-del="${esc(ev.id)}" aria-label="Delete">${icon('trash', 16)}</button>
                                </div>`
                              : '—'
                          }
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
  }

  container.innerHTML = `
    <div class="page-header">
      <div class="page-header-text">
        <h1 class="page-heading">Timetable &amp; Calendar</h1>
        <p class="page-subtitle">Coordinate weekly class schedules, institute events, meetings, and deadlines.</p>
      </div>
      <div class="page-actions">
        <button type="button" class="btn btn--secondary" data-tt-add-event ${canManage ? '' : 'disabled'}>${icon('plus', 16)} Add Event</button>
        <button type="button" class="btn btn--primary" data-tt-add-slot ${canManage ? '' : 'disabled'}>${icon('plus', 16)} Add Schedule Slot</button>
      </div>
    </div>

    ${canManage ? '' : readOnlyBanner('Timetable & Calendar')}

    <div class="tabs-bar">
      <button type="button" class="tab-btn${tv.tab === 'weekly' ? ' is-active' : ''}" data-tt-tab="weekly">Weekly Timetable</button>
      <button type="button" class="tab-btn${tv.tab === 'events' ? ' is-active' : ''}" data-tt-tab="events">Institute Calendar &amp; Events</button>
    </div>

    ${bodyHtml}
  `;

  container.querySelector('#tt-class')?.addEventListener('change', (e) => { tv.classId = e.target.value; tv.sectionId = ''; renderTimetable(container, ctx); });
  container.querySelector('#tt-section')?.addEventListener('change', (e) => { tv.sectionId = e.target.value; renderTimetable(container, ctx); });
  container.querySelector('#evt-cat')?.addEventListener('change', (e) => { tv.eventCategory = e.target.value; renderTimetable(container, ctx); });

  container.onclick = async (e) => {
    const tab = e.target.closest('[data-tt-tab]')?.dataset.ttTab;
    if (tab) { tv.tab = tab; renderTimetable(container, ctx); return; }
    if (e.target.closest('[data-tt-add-slot]')) return openSlotModal(null);
    if (e.target.closest('[data-tt-add-event]')) return openEventModal(null);
    const sid = e.target.closest('[data-tt-edit]')?.dataset.ttEdit;
    if (sid) return openSlotModal(state.db.timetable.find((x) => x.id === sid));
    const eid = e.target.closest('[data-evt-edit]')?.dataset.evtEdit;
    if (eid) return openEventModal(state.db.events.find((x) => x.id === eid));
    const did = e.target.closest('[data-evt-del]')?.dataset.evtDel;
    if (did) {
      const ev = state.db.events.find((x) => x.id === did);
      const ok = await confirmDialog({ title: `Delete "${ev.title}"?`, message: 'Remove this event from the calendar and dashboard?', confirmText: 'Delete' });
      if (ok) {
        deleteRecord('events', did);
        showToast('Event deleted', ev.title, 'warning');
        emit('data');
        renderTimetable(container, ctx);
      }
    }
  };
}
