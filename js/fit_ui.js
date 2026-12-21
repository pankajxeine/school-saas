/* Auric Athletics — Shared safe UI primitives, SVG icons, progress rings, modal, toast. */
(function (root) {
  'use strict';

  var viewModes = {};

  function esc(v) {
    return String(v == null ? '' : v)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function icon(name) {
    var paths = {
      brand: '<path d="M12 2L4 7v10l8 5 8-5V7l-8-5z" fill="currentColor" opacity="0.2"/><path d="M12 4l6 3.75v8.5L12 20l-6-3.75v-8.5L12 4zm0 4.2L8.8 14h6.4L12 8.2z" fill="currentColor"/>',
      home: '<path d="M3 10.5L12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1v-9.5z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>',
      trainer: '<circle cx="12" cy="7" r="3.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M5 20a7 7 0 0 1 14 0" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
      trainees: '<circle cx="9" cy="8" r="3" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M3 19a6 6 0 0 1 12 0M16 11a2.5 2.5 0 1 0 0-5M21 19a4.5 4.5 0 0 0-4-4.4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
      dumbbell: '<path d="M6 8v8M18 8v8M3 10v4M21 10v4M6 12h12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
      calendar: '<rect x="3" y="5" width="18" height="16" rx="2" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M8 3v4M16 3v4M3 10h18M9 15l2 2 4-4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',
      target: '<circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="12" cy="12" r="4.5" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/>',
      flame: '<path d="M12 22c4 0 7-2.8 7-6.8 0-3.8-3-6.6-4.5-9.2-.4 2.1-1.6 3.5-3.2 4.3.6-2.4.1-5.1-1.9-7.3-.1 3.4-2.1 5.4-3.4 7.7A6.9 6.9 0 0 0 5 15.2C5 19.2 8 22 12 22z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>',
      heart: '<path d="M12 20.5S4 15.5 4 9.2A4.6 4.6 0 0 1 12 6.1a4.6 4.6 0 0 1 8 3.1c0 6.3-8 11.3-8 11.3z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>',
      phone: '<rect x="6" y="2.5" width="12" height="19" rx="2.2" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M10.5 18h3" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
      menu: '<path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
      close: '<path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
      plus: '<path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
    };
    return '<svg viewBox="0 0 24 24" aria-hidden="true">' + (paths[name] || paths.dumbbell) + '</svg>';
  }

  function statusText(tone, label) {
    var cls = 'aa-status-muted';
    if (tone === 'ok' || tone === 'done' || tone === 'completed' || tone === 'High') cls = 'aa-status-ok';
    else if (tone === 'gold' || tone === 'active') cls = 'aa-status-gold';
    else if (tone === 'warn' || tone === 'Moderate') cls = 'aa-status-warn';
    else if (tone === 'danger') cls = 'aa-status-danger';
    else if (tone === 'info' || tone === 'Good') cls = 'aa-status-info';
    return '<span class="aa-status ' + cls + '">' + esc(label || tone) + '</span>';
  }

  function avatarMarkup(name, imgUrl, subtitle) {
    var init = root.FitRules.initials(name);
    var fallback = '<div class="aa-avatar-fallback" aria-hidden="true">' + esc(init) + (subtitle ? '<span>' + esc(subtitle) + '</span>' : '') + '</div>';
    if (!imgUrl) return fallback;
    return '<img src="' + esc(imgUrl) + '" alt="' + esc(name) + '" referrerpolicy="no-referrer" loading="lazy" onerror="this.style.display=\'none\';this.nextElementSibling.style.display=\'flex\';" />' +
      '<div class="aa-avatar-fallback" style="display:none;" aria-hidden="true">' + esc(init) + '</div>';
  }

  function progressRing(label, valueText, pct, sub) {
    var size = 78;
    var stroke = 6;
    var r = (size - stroke) / 2;
    var circ = 2 * Math.PI * r;
    var clamped = Math.max(0, Math.min(100, Number(pct) || 0));
    var offset = circ - (clamped / 100) * circ;
    var color = clamped >= 100 ? 'var(--ok)' : 'var(--gold)';
    return (
      '<div class="aa-ring-item">' +
        '<div class="aa-ring-wrap">' +
          '<svg width="' + size + '" height="' + size + '" viewBox="0 0 ' + size + ' ' + size + '" aria-hidden="true">' +
            '<circle cx="' + (size / 2) + '" cy="' + (size / 2) + '" r="' + r + '" fill="none" stroke="var(--bg-surface-alt)" stroke-width="' + stroke + '"/>' +
            '<circle cx="' + (size / 2) + '" cy="' + (size / 2) + '" r="' + r + '" fill="none" stroke="' + color + '" stroke-width="' + stroke + '" stroke-linecap="round" stroke-dasharray="' + circ.toFixed(1) + '" stroke-dashoffset="' + offset.toFixed(1) + '"/>' +
          '</svg>' +
          '<span class="aa-ring-center">' + clamped + '%</span>' +
        '</div>' +
        '<div class="aa-cell-primary text-sm">' + esc(label) + '</div>' +
        '<div class="mono text-xs muted">' + esc(valueText) + (sub ? ' / ' + esc(sub) : '') + '</div>' +
      '</div>'
    );
  }

  function coachName(state, id) {
    var c = (state.trainers || []).find(function (t) { return t.id === id; });
    return c ? c.name : 'Unassigned';
  }

  function defaultMode() {
    return (typeof window !== 'undefined' && window.innerWidth <= 820) ? 'cards' : 'table';
  }

  function getViewMode(key) {
    return viewModes[key] || defaultMode();
  }

  function setViewMode(key, mode) {
    viewModes[key] = mode === 'cards' ? 'cards' : 'table';
  }

  function viewToolbar(key, summaryText, extraHtml) {
    var mode = getViewMode(key);
    return (
      '<div class="aa-toolbar">' +
        '<span class="aa-meta-line num">' + esc(summaryText) + '</span>' +
        '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">' +
          (extraHtml || '') +
          '<div class="aa-seg" role="group" aria-label="Layout view">' +
            '<button type="button" class="aa-seg-btn' + (mode === 'table' ? ' is-active' : '') + '" data-view-key="' + esc(key) + '" data-view-mode="table">Table</button>' +
            '<button type="button" class="aa-seg-btn' + (mode === 'cards' ? ' is-active' : '') + '" data-view-key="' + esc(key) + '" data-view-mode="cards">Cards</button>' +
          '</div>' +
        '</div>' +
      '</div>'
    );
  }

  function renderCollection(key, headers, rows, renderRow, renderCard, emptyMsg) {
    if (!rows.length) return '<div class="aa-empty">' + esc(emptyMsg || 'No records yet.') + '</div>';
    if (getViewMode(key) === 'cards') {
      return '<div class="aa-cards-grid">' + rows.map(renderCard).join('') + '</div>';
    }
    return (
      '<div class="aa-table-wrap">' +
        '<table class="aa-table">' +
          '<thead><tr>' + headers.map(function (h) {
            return '<th' + (h.num ? ' class="num-col"' : '') + '>' + esc(h.label) + '</th>';
          }).join('') + '</tr></thead>' +
          '<tbody>' + rows.map(renderRow).join('') + '</tbody>' +
        '</table>' +
      '</div>'
    );
  }

  function toast(msg, isErr) {
    var host = document.getElementById('aa-toast-host');
    if (!host) return;
    var el = document.createElement('div');
    el.className = 'aa-toast' + (isErr ? ' aa-toast-err' : '');
    el.textContent = msg;
    host.appendChild(el);
    setTimeout(function () {
      if (el.parentNode) el.parentNode.removeChild(el);
    }, 3200);
  }

  function openModal(opts) {
    var rootEl = document.getElementById('aa-modal-root');
    if (!rootEl) return;
    rootEl.setAttribute('aria-hidden', 'false');
    rootEl.innerHTML =
      '<div class="aa-modal-backdrop" data-modal-backdrop="1">' +
        '<div class="aa-modal" role="dialog" aria-modal="true" aria-label="' + esc(opts.title) + '">' +
          '<div class="aa-modal-head">' +
            '<h3 style="font-size:22px;font-weight:700;">' + esc(opts.title) + '</h3>' +
            '<button type="button" class="aa-icon-btn" data-modal-close="1" aria-label="Close modal">' + icon('close') + '</button>' +
          '</div>' +
          '<div class="aa-modal-body">' + (opts.body || '') + '</div>' +
          (opts.footer ? '<div class="aa-modal-foot">' + opts.footer + '</div>' : '') +
        '</div>' +
      '</div>';

    rootEl.querySelectorAll('[data-modal-close]').forEach(function (btn) {
      btn.addEventListener('click', closeModal);
    });
    var bd = rootEl.querySelector('[data-modal-backdrop]');
    if (bd) {
      bd.addEventListener('click', function (e) {
        if (e.target === bd) closeModal();
      });
    }
    if (typeof opts.onOpen === 'function') opts.onOpen(rootEl);
  }

  function closeModal() {
    var rootEl = document.getElementById('aa-modal-root');
    if (!rootEl) return;
    rootEl.setAttribute('aria-hidden', 'true');
    rootEl.innerHTML = '';
  }

  root.FitUI = {
    esc: esc,
    icon: icon,
    statusText: statusText,
    avatarMarkup: avatarMarkup,
    progressRing: progressRing,
    coachName: coachName,
    getViewMode: getViewMode,
    setViewMode: setViewMode,
    viewToolbar: viewToolbar,
    renderCollection: renderCollection,
    toast: toast,
    openModal: openModal,
    closeModal: closeModal,
  };
})(typeof window !== 'undefined' ? window : globalThis);
