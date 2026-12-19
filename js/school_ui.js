/* Shared UI primitives for CampusGrid School SaaS */
(function (root) {
  'use strict';

  var viewModes = {}; // per-table manual toggle override ('table' | 'cards')

  function esc(val) {
    return String(val === null || val === undefined ? '' : val)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function fmtMoney(num) {
    var n = Number(num || 0);
    return '$' + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function fmtMoneyShort(num) {
    var n = Number(num || 0);
    return '$' + Math.round(n).toLocaleString('en-US');
  }

  function fmtPct(num) {
    if (num === null || num === undefined || Number.isNaN(Number(num))) return '—';
    return Number(num).toFixed(1) + '%';
  }

  function initials(name) {
    return String(name || 'U')
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map(function (p) { return p[0].toUpperCase(); })
      .join('');
  }

  function statusTone(status) {
    var s = String(status || '').toLowerCase();
    if (['active', 'paid', 'approved', 'issued', 'published', 'graded', 'completed', 'clear', 'healthy', 'available', 'accepted', 'enrolled', 'pass', 'ready', 'served', 'returned'].indexOf(s) !== -1) return 'ok';
    if (['overdue', 'rejected', 'blocked', 'anaphylaxis', 'danger', 'deny_entry', 'low_stock', 'fail', 'withdrawn', 'cancelled'].indexOf(s) !== -1) return 'danger';
    if (['pending', 'partially_paid', 'late', 'submitted', 'requested', 'under_review', 'marks_entry', 'in_progress', 'assessment_scheduled', 'checked_out', 'notify_security', 'severe', 'moderate', 'open'].indexOf(s) !== -1) return 'warn';
    if (['offered', 'scheduled', 'booked', 'pre_order', 'mild', 'escort_required'].indexOf(s) !== -1) return 'info';
    return 'muted';
  }

  function statusLabel(status) {
    return String(status || 'unknown').replace(/_/g, ' ');
  }

  /* Unboxed inline status text with optional static dot — zero pill chrome */
  function statusText(status, customLabel) {
    var tone = statusTone(status);
    var label = customLabel || statusLabel(status);
    return '<span class="status-inline tone-' + tone + '"><span class="status-dot" aria-hidden="true"></span>' + esc(label) + '</span>';
  }

  var ICONS = {
    grid: '<path d="M3 3h7v7H3zM14 3h7v7h-7zM14 14h7v7h-7zM3 14h7v7H3z"/>',
    users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    userPlus: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M19 8v6M22 11h-6"/>',
    book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>',
    calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
    checkSquare: '<polyline points="9 11 12 14 22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>',
    award: '<circle cx="12" cy="8" r="6"/><path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11"/>',
    layers: '<polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/>',
    wallet: '<path d="M21 12V7H5a2 2 0 0 1 0-4h14v4"/><path d="M3 5v14a2 2 0 0 0 2 2h16v-5"/><path d="M18 12a2 2 0 0 0 0 4h4v-4Z"/>',
    utensils: '<path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"/><path d="M7 2v20"/><path d="M21 15V2v0a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"/>',
    bus: '<path d="M8 6v6M15 6v6M2 12h19.6M18 18h3s.5-1.7.8-2.8c.1-.4.2-.8.2-1.2 0-.4-.1-.8-.2-1.2l-1.4-5C20.1 6.8 19.1 6 18 6H4a2 2 0 0 0-2 2v10h3"/><circle cx="7" cy="18" r="2"/><circle cx="16" cy="18" r="2"/>',
    home: '<path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/>',
    box: '<path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5M12 22V12"/>',
    heart: '<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
    bell: '<path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/>',
    mail: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>',
    briefcase: '<rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>',
    database: '<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/>',
    search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
    menu: '<path d="M3 12h18M3 6h18M3 18h18"/>',
    x: '<path d="M18 6 6 18M6 6l12 12"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/>',
    moon: '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>',
    clock: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
    school: '<path d="m4 6 8-4 8 4"/><path d="m18 10 4 2v8a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-8l4-2"/><path d="M14 22v-4a2 2 0 0 0-2-2v0a2 2 0 0 0-2 2v4"/><path d="M18 5v17M6 5v17"/>',
  };

  function icon(name, cls) {
    var body = ICONS[name] || ICONS.grid;
    return '<svg class="' + (cls || 'cg-nav-icon') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + body + '</svg>';
  }

  function pageHeader(opts) {
    var actions = opts.actions || '';
    var eyebrow = opts.eyebrow ? '<div class="page-eyebrow">' + opts.eyebrow + '</div>' : '';
    var sub = opts.sub ? '<p class="page-sub">' + esc(opts.sub) + '</p>' : '';
    return (
      '<header class="page-head">' +
        '<div>' + eyebrow + '<h1 class="page-title">' + esc(opts.title) + '</h1>' + sub + '</div>' +
        (actions ? '<div class="page-actions">' + actions + '</div>' : '') +
      '</header>'
    );
  }

  function kpiStrip(items) {
    return '<section class="kpi-strip" aria-label="Key metrics">' + items.map(function (it) {
      var toneClass = it.tone ? ' tone-' + it.tone : '';
      return (
        '<div class="kpi-cell">' +
          '<div class="kpi-label">' + esc(it.label) + '</div>' +
          '<div class="kpi-value">' + esc(it.value) + '</div>' +
          (it.delta ? '<div class="kpi-delta' + toneClass + '">' + esc(it.delta) + '</div>' : '') +
        '</div>'
      );
    }).join('') + '</section>';
  }

  function getViewMode(key) {
    if (viewModes[key]) return viewModes[key];
    return (typeof window !== 'undefined' && window.innerWidth < 768) ? 'cards' : 'table';
  }

  function setViewMode(key, mode) {
    viewModes[key] = mode;
  }

  /**
   * Renders responsive Table (desktop default) or Cards (mobile default) with manual toggle.
   * columns: [{ label, align, render(row) }]
   */
  function dataView(opts) {
    var key = opts.key || 'default';
    var mode = getViewMode(key);
    var rows = opts.rows || [];
    var cols = opts.columns || [];

    var toggle = (
      '<div class="seg-toggle" role="group" aria-label="Layout view">' +
        '<button type="button" class="seg-btn' + (mode === 'table' ? ' is-active' : '') + '" data-view-toggle="' + esc(key) + '" data-mode="table">Table</button>' +
        '<button type="button" class="seg-btn' + (mode === 'cards' ? ' is-active' : '') + '" data-view-toggle="' + esc(key) + '" data-mode="cards">Cards</button>' +
      '</div>'
    );

    var toolbar = (
      '<div class="toolbar">' +
        '<div class="toolbar-left">' + (opts.toolbarLeft || '') + '</div>' +
        toggle +
      '</div>'
    );

    if (rows.length === 0) {
      return toolbar + '<div class="cg-card"><p class="muted">' + esc(opts.emptyText || 'No matching records for this campus.') + '</p></div>';
    }

    if (mode === 'cards') {
      var cardsHtml = '<div class="cards-grid">' + rows.map(function (r) {
        if (opts.renderCard) return opts.renderCard(r);
        var title = opts.cardTitle ? opts.cardTitle(r) : (r.name || r.title || r.number || r.id);
        var meta = opts.cardStatus ? opts.cardStatus(r) : '';
        var fields = cols.slice(1, 5).map(function (c) {
          return '<div><span class="data-card-label">' + esc(c.label) + '</span><span>' + c.render(r) + '</span></div>';
        }).join('');
        var lastCol = cols[cols.length - 1];
        var actionHtml = opts.cardActions ? '<div class="data-card-actions">' + opts.cardActions(r) + '</div>' : (lastCol && lastCol.isAction ? '<div class="data-card-actions">' + lastCol.render(r) + '</div>' : '');
        return (
          '<article class="data-card">' +
            '<div class="data-card-head"><div class="data-card-title">' + esc(title) + '</div>' + meta + '</div>' +
            '<div class="data-card-rows">' + fields + '</div>' +
            actionHtml +
          '</article>'
        );
      }).join('') + '</div>';
      return toolbar + cardsHtml;
    }

    var thead = '<thead><tr>' + cols.map(function (c) {
      return '<th class="' + (c.align === 'right' ? 'is-right' : '') + '">' + esc(c.label) + '</th>';
    }).join('') + '</tr></thead>';
    var tbody = '<tbody>' + rows.map(function (r) {
      return '<tr>' + cols.map(function (c) {
        return '<td class="' + (c.align === 'right' ? 'is-right' : '') + '">' + c.render(r) + '</td>';
      }).join('') + '</tr>';
    }).join('') + '</tbody>';

    return toolbar + '<div class="table-wrap"><table class="cg-table">' + thead + tbody + '</table></div>';
  }

  /* Compact SVG Bar Chart */
  function barChart(items, maxVal) {
    var top = maxVal || Math.max.apply(null, items.map(function (i) { return i.value; }).concat([1]));
    var w = 440, h = 156, padB = 26, padT = 16;
    var barGap = 14;
    var barW = Math.max(18, Math.floor((w - barGap * (items.length + 1)) / Math.max(items.length, 1)));
    var bars = items.map(function (it, idx) {
      var x = barGap + idx * (barW + barGap);
      var bh = Math.max(4, Math.round((it.value / top) * (h - padB - padT)));
      var y = h - padB - bh;
      var fill = it.color || 'var(--accent)';
      return (
        '<g>' +
          '<rect x="' + x + '" y="' + y + '" width="' + barW + '" height="' + bh + '" rx="3" fill="' + fill + '"/>' +
          '<text x="' + (x + barW / 2) + '" y="' + (y - 4) + '" text-anchor="middle" font-size="10.5" fill="var(--ink-secondary)" font-family="var(--font-mono)">' + esc(it.display || it.value) + '</text>' +
          '<text x="' + (x + barW / 2) + '" y="' + (h - 8) + '" text-anchor="middle" font-size="10.5" fill="var(--ink-muted)">' + esc(it.label) + '</text>' +
        '</g>'
      );
    }).join('');
    return '<div class="chart-box"><svg viewBox="0 0 ' + w + ' ' + h + '" width="100%" style="max-height:170px;display:block">' + bars + '</svg></div>';
  }

  /* Compact SVG Donut Chart */
  function donutChart(segments, centerLabel, centerValue) {
    var total = segments.reduce(function (s, x) { return s + Math.max(0, x.value); }, 0) || 1;
    var r = 46, cx = 60, cy = 60, circ = 2 * Math.PI * r;
    var offset = 0;
    var arcs = segments.map(function (seg) {
      var frac = Math.max(0, seg.value) / total;
      var len = frac * circ;
      var el = '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="none" stroke="' + seg.color + '" stroke-width="14" stroke-dasharray="' + len.toFixed(2) + ' ' + (circ - len).toFixed(2) + '" stroke-dashoffset="' + (-offset).toFixed(2) + '" transform="rotate(-90 ' + cx + ' ' + cy + ')"/>';
      offset += len;
      return el;
    }).join('');
    var legend = segments.map(function (seg) {
      return (
        '<div class="legend-row">' +
          '<span style="display:flex;align-items:center"><span class="legend-swatch" style="background:' + seg.color + '"></span>' + esc(seg.label) + '</span>' +
          '<span class="mono" style="font-weight:600">' + esc(seg.display || seg.value) + '</span>' +
        '</div>'
      );
    }).join('');
    return (
      '<div class="donut-wrap">' +
        '<svg viewBox="0 0 120 120" width="120" height="120" style="flex:0 0 120px">' +
          '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="none" stroke="var(--bg-surface-alt)" stroke-width="14"/>' +
          arcs +
          '<text x="' + cx + '" y="' + (cy - 2) + '" text-anchor="middle" font-size="14" font-weight="700" fill="var(--ink)" font-family="var(--font-display)">' + esc(centerValue) + '</text>' +
          '<text x="' + cx + '" y="' + (cy + 13) + '" text-anchor="middle" font-size="9.5" fill="var(--ink-muted)">' + esc(centerLabel) + '</text>' +
        '</svg>' +
        '<div class="donut-legend">' + legend + '</div>' +
      '</div>'
    );
  }

  function toast(msg, tone) {
    var host = document.getElementById('cg-toast-host');
    if (!host) return;
    var el = document.createElement('div');
    el.className = 'cg-toast' + (tone === 'danger' ? ' is-danger' : '');
    el.textContent = msg;
    host.appendChild(el);
    setTimeout(function () {
      if (el.parentNode) el.parentNode.removeChild(el);
    }, 3600);
  }

  function openModal(title, bodyHtml, onBind) {
    var modalRoot = document.getElementById('cg-modal-root');
    if (!modalRoot) return;
    modalRoot.innerHTML = (
      '<div class="cg-modal-backdrop" data-modal-close="1">' +
        '<div class="cg-modal" role="dialog" aria-modal="true" aria-label="' + esc(title) + '">' +
          '<div class="cg-modal-head">' +
            '<h2 style="font-size:16px;font-weight:700">' + esc(title) + '</h2>' +
            '<button type="button" class="cg-icon-btn" data-modal-close="1" aria-label="Close">' + icon('x') + '</button>' +
          '</div>' +
          bodyHtml +
        '</div>' +
      '</div>'
    );
    modalRoot.setAttribute('aria-hidden', 'false');
    modalRoot.querySelectorAll('[data-modal-close]').forEach(function (el) {
      el.addEventListener('click', function (ev) {
        if (ev.target === el || el.tagName === 'BUTTON' || el.closest('button')) closeModal();
      });
    });
    if (typeof onBind === 'function') onBind(modalRoot);
  }

  function closeModal() {
    var modalRoot = document.getElementById('cg-modal-root');
    if (!modalRoot) return;
    modalRoot.innerHTML = '';
    modalRoot.setAttribute('aria-hidden', 'true');
  }

  root.SchoolUI = {
    esc: esc,
    fmtMoney: fmtMoney,
    fmtMoneyShort: fmtMoneyShort,
    fmtPct: fmtPct,
    initials: initials,
    statusTone: statusTone,
    statusLabel: statusLabel,
    statusText: statusText,
    icon: icon,
    pageHeader: pageHeader,
    kpiStrip: kpiStrip,
    dataView: dataView,
    getViewMode: getViewMode,
    setViewMode: setViewMode,
    barChart: barChart,
    donutChart: donutChart,
    toast: toast,
    openModal: openModal,
    closeModal: closeModal,
  };
})(window);
