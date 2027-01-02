/* ==========================================================================
   Native SVG Charts with Interactive Hover Tooltips (Zero Chart Libraries)
   ========================================================================== */

import { esc } from './validation.js';

export function bindChartTooltips(container) {
  const tooltip = document.getElementById('chart-tooltip');
  if (!tooltip || !container) return;

  const hide = () => {
    tooltip.hidden = true;
  };

  container.querySelectorAll('[data-tip-title]').forEach((el) => {
    el.addEventListener('mouseenter', () => {
      const title = el.getAttribute('data-tip-title') || '';
      const body = el.getAttribute('data-tip-body') || '';
      tooltip.innerHTML = `<strong>${esc(title)}</strong>${esc(body)}`;
      tooltip.hidden = false;
    });

    el.addEventListener('mousemove', (e) => {
      const pad = 14;
      const rect = tooltip.getBoundingClientRect();
      let x = e.clientX + pad;
      let y = e.clientY - rect.height - 10;
      if (x + rect.width > window.innerWidth - 12) x = e.clientX - rect.width - pad;
      if (y < 12) y = e.clientY + pad;
      tooltip.style.left = `${x}px`;
      tooltip.style.top = `${y}px`;
    });

    el.addEventListener('mouseleave', hide);
    el.addEventListener('blur', hide);
  });
}

export function barChartSvg(items, { height = 220, color = '#512B91', valueSuffix = '', formatValue = null } = {}) {
  const safe = Array.isArray(items) ? items : [];
  if (safe.length === 0) return '<p class="card-subtitle">No chart data available.</p>';

  const width = 560;
  const padTop = 20;
  const padBottom = 34;
  const padLeft = 38;
  const padRight = 16;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const rawMax = Math.max(...safe.map((d) => Number(d.value) || 0), 1);
  const step = rawMax <= 5 ? 1 : rawMax <= 20 ? 5 : Math.ceil(rawMax / 4 / 5) * 5;
  const maxVal = Math.max(step * 4, rawMax);

  const gridLines = [];
  for (let i = 0; i <= 4; i++) {
    const val = Math.round((maxVal / 4) * i);
    const y = padTop + plotH - (val / maxVal) * plotH;
    gridLines.push(`
      <line x1="${padLeft}" y1="${y}" x2="${width - padRight}" y2="${y}" stroke="#E9E5EF" stroke-width="1" />
      <text x="${padLeft - 8}" y="${y + 4}" text-anchor="end" font-size="11" fill="#777487">${formatValue ? esc(formatValue(val)) : val}</text>
    `);
  }

  const slotW = plotW / safe.length;
  const barW = Math.min(44, Math.max(16, slotW * 0.56));

  const bars = safe.map((d, idx) => {
    const val = Number(d.value) || 0;
    const bh = Math.max(val > 0 ? 4 : 0, (val / maxVal) * plotH);
    const x = padLeft + idx * slotW + (slotW - barW) / 2;
    const y = padTop + plotH - bh;
    const fill = d.color || (idx === safe.length - 1 ? '#512B91' : color);
    const displayVal = formatValue ? formatValue(val) : `${val}${valueSuffix}`;
    const tipBody = d.tip || displayVal;
    return `
      <g class="chart-bar-interactive" tabindex="0" data-tip-title="${esc(d.fullLabel || d.label)}" data-tip-body="${esc(tipBody)}">
        <rect x="${x}" y="${padTop}" width="${barW}" height="${plotH}" rx="6" fill="transparent" />
        <rect x="${x}" y="${y}" width="${barW}" height="${bh}" rx="6" fill="${fill}" />
        <text x="${x + barW / 2}" y="${height - 10}" text-anchor="middle" font-size="11" fill="#5E5A6E">${esc(d.label)}</text>
      </g>
    `;
  });

  return `
    <svg class="chart-svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="Bar chart">
      ${gridLines.join('')}
      ${bars.join('')}
    </svg>
  `;
}

export function stackedBarChartSvg(days, { height = 220 } = {}) {
  const safe = Array.isArray(days) ? days : [];
  if (safe.length === 0) return '<p class="card-subtitle">No attendance data recorded.</p>';

  const width = 560;
  const padTop = 18;
  const padBottom = 34;
  const padLeft = 36;
  const padRight = 14;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const maxVal = Math.max(...safe.map((d) => d.present + d.late + d.leave + d.absent), 1);

  const gridLines = [];
  for (let i = 0; i <= 4; i++) {
    const val = Math.round((maxVal / 4) * i);
    const y = padTop + plotH - (val / maxVal) * plotH;
    gridLines.push(`
      <line x1="${padLeft}" y1="${y}" x2="${width - padRight}" y2="${y}" stroke="#E9E5EF" stroke-width="1" />
      <text x="${padLeft - 8}" y="${y + 4}" text-anchor="end" font-size="11" fill="#777487">${val}</text>
    `);
  }

  const slotW = plotW / safe.length;
  const barW = Math.min(38, Math.max(18, slotW * 0.54));

  const series = [
    { key: 'present', color: '#512B91', label: 'Present' },
    { key: 'late', color: '#E9A23B', label: 'Late' },
    { key: 'leave', color: '#8B6BC4', label: 'Leave' },
    { key: 'absent', color: '#DC4C64', label: 'Absent' },
  ];

  const cols = safe.map((d, idx) => {
    const x = padLeft + idx * slotW + (slotW - barW) / 2;
    let cursorY = padTop + plotH;
    const total = d.present + d.late + d.leave + d.absent;
    const rate = total ? Math.round(((d.present + d.late) / total) * 100) : 0;
    const rects = series.map((s) => {
      const v = d[s.key] || 0;
      if (v <= 0) return '';
      const h = (v / maxVal) * plotH;
      cursorY -= h;
      return `<rect x="${x}" y="${cursorY}" width="${barW}" height="${h}" rx="2" fill="${s.color}" />`;
    });

    const tip = `${rate}% attendance · ${d.present} Present, ${d.late} Late, ${d.leave} Leave, ${d.absent} Absent`;
    return `
      <g class="chart-bar-interactive" tabindex="0" data-tip-title="${esc(d.fullLabel)}" data-tip-body="${esc(tip)}">
        <rect x="${x}" y="${padTop}" width="${barW}" height="${plotH}" fill="transparent" />
        ${rects.join('')}
        <text x="${x + barW / 2}" y="${height - 10}" text-anchor="middle" font-size="11" fill="#5E5A6E">${esc(d.label)}</text>
      </g>
    `;
  });

  return `
    <svg class="chart-svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="Attendance stacked bar chart">
      ${gridLines.join('')}
      ${cols.join('')}
    </svg>
  `;
}

export function donutChartSvg(segments, { centerValue = '', centerLabel = '', size = 186 } = {}) {
  const safe = (segments || []).filter((s) => Number(s.value) > 0);
  const total = safe.reduce((sum, s) => sum + Number(s.value), 0);
  const cx = size / 2;
  const cy = size / 2;
  const r = size * 0.37;
  const strokeW = size * 0.14;
  const circ = 2 * Math.PI * r;

  let offset = 0;
  const arcs = total === 0
    ? `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#EEE9F6" stroke-width="${strokeW}" />`
    : safe.map((seg) => {
        const frac = Number(seg.value) / total;
        const dash = Math.max(0, frac * circ - 2);
        const gap = circ - dash;
        const pct = Math.round(frac * 100);
        const arc = `
          <circle
            class="chart-slice-interactive"
            cx="${cx}" cy="${cy}" r="${r}"
            fill="none"
            stroke="${seg.color}"
            stroke-width="${strokeW}"
            stroke-dasharray="${dash} ${gap}"
            stroke-dashoffset="${-offset}"
            transform="rotate(-90 ${cx} ${cy})"
            data-tip-title="${esc(seg.label)}"
            data-tip-body="${esc(seg.tip || `${seg.value} (${pct}%)`)}"
          />
        `;
        offset += frac * circ;
        return arc;
      }).join('');

  return `
    <svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" role="img" aria-label="Donut chart">
      <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#F2EFF8" stroke-width="${strokeW}" />
      ${arcs}
      <text x="${cx}" y="${cy - 2}" text-anchor="middle" font-family="Manrope, sans-serif" font-size="22" font-weight="800" fill="#202033">${esc(centerValue)}</text>
      <text x="${cx}" y="${cy + 16}" text-anchor="middle" font-size="11.5" fill="#777487">${esc(centerLabel)}</text>
    </svg>
  `;
}
