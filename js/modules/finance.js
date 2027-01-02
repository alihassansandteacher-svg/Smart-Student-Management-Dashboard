/* ==========================================================================
   Finance & Fee Management Module
   Fee Collection (with printable receipt), Fee Structure, Pending Fees, History
   ========================================================================== */

import {
  closeModal,
  confirmDialog,
  emptyState,
  fieldHtml,
  openModal,
  openReceiptModal,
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
  getFeeStructureById,
  getStudentById,
  getStudentPaymentSummary,
  logActivity,
  pushNotification,
  state,
  updateRecord,
} from '../state.js';
import {
  applyFormErrors,
  esc,
  formatCurrency,
  formatDate,
  getFormValues,
  isEmpty,
  isPositiveNumber,
  nextCode,
  todayISO,
} from '../validation.js';

function currentMonthLabel() {
  return new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
}

function renderFeeCollection(container, ctx) {
  const fv = state.viewState.finance;
  const canManage = can('finance', 'manage');
  const s = state.db.settings;
  const students = state.db.students.filter((st) => st.status !== 'Archived').sort((a, b) => a.studentId.localeCompare(b.studentId));
  const selected = getStudentById(fv.selectedStudentId);
  const summary = selected ? getStudentPaymentSummary(selected.id) : null;
  const plan = selected ? getFeeStructureById(selected.feeStructureId) : null;

  container.innerHTML = `
    <div class="page-header">
      <div class="page-header-text">
        <h1 class="page-heading">Fee Collection</h1>
        <p class="page-subtitle">Record sample tuition payments and print native browser receipts. Currency: <strong>${esc(s.currency)}</strong>.</p>
      </div>
      <div class="page-actions">
        <button type="button" class="btn btn--outline" data-nav="finance/pending">Pending Fees</button>
        <button type="button" class="btn btn--outline" data-nav="finance/history">Payment History</button>
      </div>
    </div>

    ${canManage ? '' : readOnlyBanner('Fee Collection')}

    <div class="form-alert form-alert--info mb-20">
      All financial figures below are illustrative sample records stored locally in your browser. No real payment gateway is connected. You can change the currency label anytime in System Settings.
    </div>

    <div class="grid grid-1-2">
      <div class="card">
        <h2 class="card-title mb-16">1. Select Student</h2>
        <div class="form-field">
          <label class="form-label" for="fc-student">Student</label>
          <select id="fc-student" class="form-select">
            <option value="">Choose a student...</option>
            ${students
              .map(
                (st) =>
                  `<option value="${esc(st.id)}"${st.id === fv.selectedStudentId ? ' selected' : ''}>${esc(st.studentId)} — ${esc(st.fullName)} (${esc(st.feeStatus)})</option>`
              )
              .join('')}
          </select>
        </div>

        ${
          selected
            ? `
              <div class="section-divider"></div>
              <dl class="detail-grid detail-grid--2">
                <div class="detail-item"><dt>Student Name</dt><dd><strong>${esc(selected.fullName)}</strong></dd></div>
                <div class="detail-item"><dt>Current Status</dt><dd>${statusBadge(selected.feeStatus)}</dd></div>
                <div class="detail-item"><dt>Class / Course</dt><dd>${esc(getClassName(selected.classId))}<div class="person-cell-sub">${esc(getCourseName(selected.courseId))}</div></dd></div>
                <div class="detail-item"><dt>Fee Structure</dt><dd>${esc(plan?.name || 'Custom')}</dd></div>
                <div class="detail-item"><dt>Monthly Fee</dt><dd class="num"><strong>${esc(formatCurrency(selected.monthlyFee, s))}</strong></dd></div>
                <div class="detail-item"><dt>Paid This Month</dt><dd class="num">${esc(formatCurrency(summary.paidThisMonth, s))}</dd></div>
                <div class="detail-item"><dt>Est. Current Due</dt><dd class="num" style="color:${summary.dueThisMonth > 0 ? 'var(--color-danger-text)' : 'var(--color-success-text)'};"><strong>${esc(formatCurrency(summary.dueThisMonth, s))}</strong></dd></div>
                <div class="detail-item"><dt>Lifetime Paid</dt><dd class="num">${esc(formatCurrency(summary.totalPaid, s))}</dd></div>
              </dl>
            `
            : `<p class="card-subtitle mt-16">Select a student above to inspect their monthly fee plan, recorded balance, and fee status.</p>`
        }
      </div>

      <div class="card">
        <h2 class="card-title mb-16">2. Record Payment</h2>
        <form id="fee-pay-form" novalidate>
          <div class="form-grid">
            ${fieldHtml({
              label: `Payment Amount (${esc(s.currency)})`,
              name: 'amount',
              required: true,
              inputHtml: `<input id="fld-amount" name="amount" type="number" min="1" step="100" class="form-input num" value="${selected ? (summary.dueThisMonth || selected.monthlyFee) : ''}" placeholder="e.g. 12000" ${selected && canManage ? '' : 'disabled'} />`,
            })}
            ${fieldHtml({
              label: 'Payment Date',
              name: 'date',
              required: true,
              inputHtml: `<input id="fld-date" name="date" type="date" class="form-input" value="${todayISO()}" ${selected && canManage ? '' : 'disabled'} />`,
            })}
            ${fieldHtml({
              label: 'Billing Period / Month',
              name: 'period',
              required: true,
              inputHtml: `<input id="fld-period" name="period" class="form-input" value="${esc(currentMonthLabel())}" ${selected && canManage ? '' : 'disabled'} />`,
            })}
            ${fieldHtml({
              label: 'Payment Method',
              name: 'method',
              required: true,
              inputHtml: `<select id="fld-method" name="method" class="form-select" ${selected && canManage ? '' : 'disabled'}>${selectOptions(['Cash', 'Bank Transfer', 'Online Banking', 'Card', 'Cheque'], 'Cash', null)}</select>`,
            })}
            ${fieldHtml({
              label: 'Reference / Slip No',
              name: 'reference',
              inputHtml: `<input id="fld-reference" name="reference" class="form-input" placeholder="e.g. BT-90412" ${selected && canManage ? '' : 'disabled'} />`,
            })}
            ${fieldHtml({
              label: 'Update Fee Status To',
              name: 'nextStatus',
              inputHtml: `<select id="fld-nextStatus" name="nextStatus" class="form-select" ${selected && canManage ? '' : 'disabled'}>${selectOptions(['Paid', 'Pending', 'Overdue'], 'Paid', null)}</select>`,
            })}
            ${fieldHtml({
              label: 'Note / Remarks',
              name: 'note',
              full: true,
              inputHtml: `<textarea id="fld-note" name="note" class="form-textarea" placeholder="Optional note printed on receipt..." ${selected && canManage ? '' : 'disabled'}></textarea>`,
            })}
          </div>
          <div class="form-actions">
            <button type="submit" class="btn btn--primary btn--lg" ${selected && canManage ? '' : 'disabled'}>
              ${icon('check', 16)} Record Payment &amp; Generate Receipt
            </button>
          </div>
        </form>
      </div>
    </div>
  `;

  container.querySelector('#fc-student').addEventListener('change', (e) => {
    fv.selectedStudentId = e.target.value;
    renderFeeCollection(container, ctx);
  });

  const form = container.querySelector('#fee-pay-form');
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!selected || !canManage) return;
    const v = getFormValues(form);
    const errors = {};
    if (!isPositiveNumber(v.amount) || Number(v.amount) <= 0) errors.amount = 'Enter a payment amount greater than 0.';
    if (isEmpty(v.date)) errors.date = 'Payment date is required.';
    if (isEmpty(v.period)) errors.period = 'Billing period is required.';
    if (!applyFormErrors(form, errors)) return;

    const year = new Date().getFullYear();
    const receiptNo = nextCode(state.db.payments, 'receiptNo', `RCP-${year}-`, 4);
    const payment = addRecord('payments', {
      receiptNo,
      studentId: selected.id,
      amount: Number(v.amount),
      date: v.date,
      period: v.period,
      method: v.method,
      reference: v.reference || receiptNo,
      note: v.note,
    });

    updateRecord('students', selected.id, { feeStatus: v.nextStatus || 'Paid' });
    logActivity('Payment', `Fee payment recorded for ${selected.fullName}`, `${receiptNo} · ${formatCurrency(payment.amount, s)}`, 'finance/history');
    pushNotification('Fee payment recorded', `${selected.fullName} paid ${formatCurrency(payment.amount, s)} (${receiptNo}).`, 'finance/history');
    showToast('Payment recorded', `Receipt ${receiptNo} generated for ${selected.fullName}.`, 'success');
    emit('data');
    renderFeeCollection(container, ctx);
    openReceiptModal(payment, selected);
  });
}

function renderFeeStructure(container, ctx) {
  const canManage = can('finance', 'manage');
  const s = state.db.settings;

  const openModalPlan = (existing = null) => {
    const isEdit = Boolean(existing);
    openModal({
      title: isEdit ? 'Edit Fee Structure' : 'Add Fee Structure',
      bodyHtml: `
        <form id="fs-form" novalidate>
          <div class="form-grid">
            ${fieldHtml({ label: 'Plan Name', name: 'name', required: true, inputHtml: `<input id="fld-name" name="name" class="form-input" placeholder="e.g. ICS Intermediate Plan" value="${esc(existing?.name || '')}" />` })}
            ${fieldHtml({ label: 'Frequency', name: 'frequency', inputHtml: `<select id="fld-frequency" name="frequency" class="form-select">${selectOptions(['Monthly', 'Quarterly', 'Semester', 'Annual'], existing?.frequency || 'Monthly', null)}</select>` })}
            ${fieldHtml({ label: 'Class', name: 'classId', inputHtml: `<select id="fld-classId" name="classId" class="form-select">${selectOptions(state.db.classes, existing?.classId || '', 'Any Class')}</select>` })}
            ${fieldHtml({ label: 'Course', name: 'courseId', inputHtml: `<select id="fld-courseId" name="courseId" class="form-select">${selectOptions(state.db.courses, existing?.courseId || '', 'Any Course')}</select>` })}
            ${fieldHtml({ label: `Tuition Fee (${esc(s.currency)})`, name: 'tuitionFee', required: true, inputHtml: `<input id="fld-tuitionFee" name="tuitionFee" type="number" min="0" class="form-input num" value="${esc(existing?.tuitionFee ?? 8000)}" />` })}
            ${fieldHtml({ label: `Lab / Activity Fee (${esc(s.currency)})`, name: 'labFee', inputHtml: `<input id="fld-labFee" name="labFee" type="number" min="0" class="form-input num" value="${esc(existing?.labFee ?? 1000)}" />` })}
            ${fieldHtml({ label: `One-Time Admission Fee (${esc(s.currency)})`, name: 'admissionFee', inputHtml: `<input id="fld-admissionFee" name="admissionFee" type="number" min="0" class="form-input num" value="${esc(existing?.admissionFee ?? 5000)}" />` })}
            ${fieldHtml({ label: 'Status', name: 'status', inputHtml: `<select id="fld-status" name="status" class="form-select">${selectOptions(['Active', 'Inactive'], existing?.status || 'Active', null)}</select>` })}
          </div>
        </form>
      `,
      footerHtml: `
        <button type="button" class="btn btn--outline" data-modal-close>Cancel</button>
        <button type="submit" form="fs-form" class="btn btn--primary">${isEdit ? 'Save Changes' : 'Create Plan'}</button>
      `,
      onMount(dialog) {
        dialog.querySelector('#fs-form').addEventListener('submit', (e) => {
          e.preventDefault();
          const v = getFormValues(e.target);
          const errors = {};
          if (isEmpty(v.name)) errors.name = 'Plan name is required.';
          if (!isPositiveNumber(v.tuitionFee)) errors.tuitionFee = 'Invalid amount.';
          if (!isPositiveNumber(v.labFee || 0)) errors.labFee = 'Invalid amount.';
          if (!isPositiveNumber(v.admissionFee || 0)) errors.admissionFee = 'Invalid amount.';
          if (!applyFormErrors(e.target, errors)) return;
          const tuitionFee = Number(v.tuitionFee);
          const labFee = Number(v.labFee || 0);
          const admissionFee = Number(v.admissionFee || 0);
          const payload = { ...v, tuitionFee, labFee, admissionFee, monthlyFee: tuitionFee + labFee };
          if (isEdit) updateRecord('feeStructures', existing.id, payload);
          else addRecord('feeStructures', payload);
          showToast(isEdit ? 'Fee plan updated' : 'Fee plan created', v.name, 'success');
          closeModal();
          emit('data');
          renderFeeStructure(container, ctx);
        });
      },
    });
  };

  container.innerHTML = `
    <div class="page-header">
      <div class="page-header-text">
        <h1 class="page-heading">Fee Structure</h1>
        <p class="page-subtitle">Configure sample tuition and lab fee plans linked to student admissions.</p>
      </div>
      <div class="page-actions">
        <button type="button" class="btn btn--primary" data-fs-add ${canManage ? '' : 'disabled'}>${icon('plus', 16)} Add Fee Structure</button>
      </div>
    </div>

    ${canManage ? '' : readOnlyBanner('Fee Structure')}

    <div class="card card--flush">
      <div class="table-responsive">
        <table class="data-table">
          <thead><tr><th>Plan Name</th><th>Class / Course</th><th>Frequency</th><th class="col-right">Tuition</th><th class="col-right">Lab / Misc</th><th class="col-right">Total Recurring</th><th>Status</th><th class="col-right">Actions</th></tr></thead>
          <tbody>
            ${state.db.feeStructures
              .map(
                (f) => `
              <tr>
                <td><strong>${esc(f.name)}</strong><div class="person-cell-sub">Admission: ${esc(formatCurrency(f.admissionFee, s))}</div></td>
                <td>${esc(getClassName(f.classId))}<div class="person-cell-sub">${esc(getCourseName(f.courseId))}</div></td>
                <td>${esc(f.frequency)}</td>
                <td class="col-right num">${esc(formatCurrency(f.tuitionFee, s))}</td>
                <td class="col-right num">${esc(formatCurrency(f.labFee, s))}</td>
                <td class="col-right num"><strong>${esc(formatCurrency(f.monthlyFee, s))}</strong></td>
                <td>${statusBadge(f.status)}</td>
                <td class="col-right">
                  ${
                    canManage
                      ? `<div class="row-actions">
                          <button type="button" class="icon-btn icon-btn--ghost" data-fs-edit="${esc(f.id)}" aria-label="Edit">${icon('edit', 16)}</button>
                          <button type="button" class="icon-btn icon-btn--ghost icon-btn--danger" data-fs-del="${esc(f.id)}" aria-label="Delete">${icon('trash', 16)}</button>
                        </div>`
                      : '—'
                  }
                </td>
              </tr>`
              )
              .join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;

  container.onclick = async (e) => {
    if (e.target.closest('[data-fs-add]')) return openModalPlan(null);
    const editId = e.target.closest('[data-fs-edit]')?.dataset.fsEdit;
    if (editId) return openModalPlan(state.db.feeStructures.find((x) => x.id === editId));
    const delId = e.target.closest('[data-fs-del]')?.dataset.fsDel;
    if (delId) {
      const plan = getFeeStructureById(delId);
      const ok = await confirmDialog({ title: `Delete "${plan.name}"?`, message: 'Existing student fee amounts will remain unchanged.', confirmText: 'Delete' });
      if (ok) {
        deleteRecord('feeStructures', delId);
        showToast('Fee plan deleted', plan.name, 'warning');
        renderFeeStructure(container, ctx);
      }
    }
  };
}

function renderPendingFees(container, ctx) {
  const fv = state.viewState.finance;
  const s = state.db.settings;
  const canManage = can('finance', 'manage');

  const list = state.db.students.filter((st) => {
    if (st.status === 'Archived') return false;
    if (st.feeStatus !== 'Pending' && st.feeStatus !== 'Overdue') return false;
    if (fv.pendingClassId && st.classId !== fv.pendingClassId) return false;
    if (fv.pendingStatus && st.feeStatus !== fv.pendingStatus) return false;
    return true;
  });

  const totalDue = list.reduce((sum, st) => sum + (Number(st.monthlyFee) || 0), 0);
  const overdueTotal = list.filter((st) => st.feeStatus === 'Overdue').reduce((sum, st) => sum + (Number(st.monthlyFee) || 0), 0);

  container.innerHTML = `
    <div class="page-header">
      <div class="page-header-text">
        <h1 class="page-heading">Pending &amp; Overdue Fees</h1>
        <p class="page-subtitle">Students with outstanding sample monthly fee balances.</p>
      </div>
    </div>

    <div class="summary-strip">
      <div class="summary-tile"><span class="summary-tile-label">Students Outstanding</span><span class="summary-tile-value">${list.length}</span></div>
      <div class="summary-tile"><span class="summary-tile-label">Total Est. Pending</span><span class="summary-tile-value">${esc(formatCurrency(totalDue, s))}</span></div>
      <div class="summary-tile"><span class="summary-tile-label">Overdue Portion</span><span class="summary-tile-value" style="color:var(--color-danger-text);">${esc(formatCurrency(overdueTotal, s))}</span></div>
    </div>

    <div class="card card--flush">
      <div class="toolbar">
        <div class="toolbar-filters">
          <select id="pf-class" class="form-select">${selectOptions(state.db.classes, fv.pendingClassId, 'All Classes')}</select>
          <select id="pf-status" class="form-select">${selectOptions(['Pending', 'Overdue'], fv.pendingStatus, 'Pending & Overdue')}</select>
        </div>
      </div>
      ${
        list.length === 0
          ? emptyState({ iconName: 'checkCircle', title: 'All fees cleared', message: 'No students match the pending or overdue filters.' })
          : `<div class="table-responsive">
              <table class="data-table">
                <thead><tr><th>Student ID</th><th>Student Name</th><th>Class</th><th>Guardian Contact</th><th class="col-right">Monthly Fee</th><th>Status</th><th class="col-right">Action</th></tr></thead>
                <tbody>
                  ${list
                    .map(
                      (st) => `
                    <tr>
                      <td class="mono-id">${esc(st.studentId)}</td>
                      <td><strong>${esc(st.fullName)}</strong></td>
                      <td>${esc(getClassName(st.classId))}</td>
                      <td class="num">${esc(st.guardianContact)}</td>
                      <td class="col-right num"><strong>${esc(formatCurrency(st.monthlyFee, s))}</strong></td>
                      <td>${statusBadge(st.feeStatus)}</td>
                      <td class="col-right">
                        <button type="button" class="btn btn--primary btn--sm" data-collect-stu="${esc(st.id)}" ${canManage ? '' : 'disabled'}>Collect Fee</button>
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

  container.querySelector('#pf-class').addEventListener('change', (e) => { fv.pendingClassId = e.target.value; renderPendingFees(container, ctx); });
  container.querySelector('#pf-status').addEventListener('change', (e) => { fv.pendingStatus = e.target.value; renderPendingFees(container, ctx); });
  container.onclick = (e) => {
    const sid = e.target.closest('[data-collect-stu]')?.dataset.collectStu;
    if (sid) {
      fv.selectedStudentId = sid;
      ctx.navigate('finance/collection');
    }
  };
}

function renderPaymentHistory(container, ctx) {
  const fv = state.viewState.finance;
  const s = state.db.settings;
  const canManage = can('finance', 'manage');
  const q = fv.historySearch.trim().toLowerCase();

  const rows = [...state.db.payments]
    .filter((p) => {
      if (fv.historyMethod && p.method !== fv.historyMethod) return false;
      if (q) {
        const stu = getStudentById(p.studentId);
        const hay = `${p.receiptNo} ${p.reference} ${p.period} ${stu?.fullName || ''} ${stu?.studentId || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    })
    .sort((a, b) => b.date.localeCompare(a.date));

  const total = rows.reduce((sum, p) => sum + (Number(p.amount) || 0), 0);

  container.innerHTML = `
    <div class="page-header">
      <div class="page-header-text">
        <h1 class="page-heading">Payment History <span class="page-heading-count num">${rows.length} receipts &middot; ${esc(formatCurrency(total, s))}</span></h1>
        <p class="page-subtitle">Browse recorded sample payments and reprint receipts at any time.</p>
      </div>
      <div class="page-actions">
        <button type="button" class="btn btn--primary" data-nav="finance/collection" ${canManage ? '' : 'disabled'}>${icon('plus', 16)} Record Payment</button>
      </div>
    </div>

    <div class="card card--flush">
      <div class="toolbar">
        <div class="toolbar-search">
          <span class="toolbar-search-icon">${icon('search', 16)}</span>
          <input id="ph-search" class="form-input" style="height:40px;" placeholder="Search receipt, student, or reference..." value="${esc(fv.historySearch)}" />
        </div>
        <div class="toolbar-filters">
          <select id="ph-method" class="form-select">${selectOptions(['Cash', 'Bank Transfer', 'Online Banking', 'Card', 'Cheque'], fv.historyMethod, 'All Methods')}</select>
        </div>
      </div>
      ${
        rows.length === 0
          ? emptyState({ iconName: 'finance', title: 'No payments found', message: 'Record a fee payment or adjust your search.' })
          : `<div class="table-responsive">
              <table class="data-table">
                <thead><tr><th>Receipt No</th><th>Student</th><th>Date</th><th>Period</th><th>Method</th><th class="col-right">Amount</th><th class="col-right">Actions</th></tr></thead>
                <tbody>
                  ${rows
                    .map((p) => {
                      const stu = getStudentById(p.studentId);
                      return `
                        <tr>
                          <td class="mono-id">${esc(p.receiptNo)}</td>
                          <td><strong>${esc(stu?.fullName || 'Removed Student')}</strong><div class="person-cell-sub">${esc(stu?.studentId || '')}</div></td>
                          <td class="num">${esc(formatDate(p.date))}</td>
                          <td>${esc(p.period || '—')}</td>
                          <td>${esc(p.method)}</td>
                          <td class="col-right num"><strong>${esc(formatCurrency(p.amount, s))}</strong></td>
                          <td class="col-right">
                            <div class="row-actions">
                              <button type="button" class="btn btn--outline btn--sm" data-ph-receipt="${esc(p.id)}">${icon('printer', 14)} Receipt</button>
                              ${canManage ? `<button type="button" class="icon-btn icon-btn--ghost icon-btn--danger" data-ph-del="${esc(p.id)}" aria-label="Delete receipt">${icon('trash', 16)}</button>` : ''}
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

  container.querySelector('#ph-search').addEventListener('input', (e) => {
    fv.historySearch = e.target.value;
    const pos = e.target.selectionStart;
    renderPaymentHistory(container, ctx);
    const ni = container.querySelector('#ph-search');
    if (ni) { ni.focus(); ni.setSelectionRange(pos, pos); }
  });
  container.querySelector('#ph-method').addEventListener('change', (e) => { fv.historyMethod = e.target.value; renderPaymentHistory(container, ctx); });

  container.onclick = async (e) => {
    const rid = e.target.closest('[data-ph-receipt]')?.dataset.phReceipt;
    if (rid) {
      const p = state.db.payments.find((x) => x.id === rid);
      if (p) openReceiptModal(p, getStudentById(p.studentId));
      return;
    }
    const did = e.target.closest('[data-ph-del]')?.dataset.phDel;
    if (did) {
      const p = state.db.payments.find((x) => x.id === did);
      const ok = await confirmDialog({ title: `Delete ${p.receiptNo}?`, message: 'Remove this sample payment record from history?', confirmText: 'Delete' });
      if (ok) {
        deleteRecord('payments', did);
        showToast('Receipt deleted', p.receiptNo, 'warning');
        emit('data');
        renderPaymentHistory(container, ctx);
      }
    }
  };
}

export function renderFinance(container, subRoute, ctx) {
  if (subRoute === 'structure') return renderFeeStructure(container, ctx);
  if (subRoute === 'pending') return renderPendingFees(container, ctx);
  if (subRoute === 'history') return renderPaymentHistory(container, ctx);
  return renderFeeCollection(container, ctx);
}
