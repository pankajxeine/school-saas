/* Keyline Auth — Shared UI primitives (escaping, icons, status labels, modals, toasts, responsive data view). */
(function (root) {
  'use strict';

  var viewModes = {};

  function esc(val) {
    return String(val == null ? '' : val)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  var ICONS = {
    shield: '<path d="M12 3l7 3v5c0 5-3.5 9-7 10-3.5-1-7-5-7-10V6l7-3z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>',
    home: '<path d="M3 10.5L12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1v-9.5z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>',
    layers: '<path d="M12 3l9 5-9 5-9-5 9-5zM3 13l9 5 9-5M3 17.5l9 5 9-5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>',
    building: '<path d="M4 21V5a1 1 0 0 1 1-1h8v17M13 9h6a1 1 0 0 1 1 1v11M2 21h20M7 8h2M7 12h2M7 16h2" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>',
    key: '<circle cx="8" cy="14" r="4" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M11 11l9-7M17 6l2 2M14.5 8.5l2 2" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>',
    server: '<rect x="3" y="4" width="18" height="6" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.7"/><rect x="3" y="14" width="18" height="6" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.7"/>',
    users: '<circle cx="9" cy="8" r="3" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M3 19c0-3 2.7-5 6-5s6 2 6 5M16 11a2.5 2.5 0 1 0 0-5M17 14.5c2.2.4 4 2 4 4.5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>',
    lock: '<rect x="5" y="11" width="14" height="9" rx="2" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M8 11V8a4 4 0 0 1 8 0v3" fill="none" stroke="currentColor" stroke-width="1.7"/>',
    log: '<path d="M5 4h14v16H5zM8 8h8M8 12h8M8 16h5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>',
    db: '<ellipse cx="12" cy="6" rx="8" ry="3" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M4 6v12c0 1.7 3.6 3 8 3s8-1.3 8-3V6M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3" fill="none" stroke="currentColor" stroke-width="1.7"/>',
    code: '<path d="M8 7l-5 5 5 5M16 7l5 5-5 5M14 4l-4 16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>',
    search: '<circle cx="11" cy="11" r="6" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M20 20l-4.2-4.2" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
    close: '<path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
    sun: '<circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>',
    moon: '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>',
    bell: '<path d="M18 16v-5a6 6 0 0 0-12 0v5l-2 2h16l-2-2zM10 20a2 2 0 0 0 4 0" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>',
    app: '<rect x="4" y="4" width="7" height="7" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.7"/><rect x="13" y="4" width="7" height="7" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.7"/><rect x="4" y="13" width="7" height="7" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.7"/><rect x="13" y="13" width="7" height="7" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.7"/>',
    crown: '<path d="M3 18l2-10 4 4 3-6 3 6 4-4 2 10H3z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>',
    phone: '<rect x="7" y="3" width="10" height="18" rx="2" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M11 18h2" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>',
  };

  function icon(name) {
    return '<svg viewBox="0 0 24 24" aria-hidden="true">' + (ICONS[name] || ICONS.shield) + '</svg>';
  }

  function statusTone(status) {
    var s = String(status || '').toLowerCase();
    if (['active', 'verified', 'allowed', 'succeeded', 'published', 'ok', 'true'].indexOf(s) !== -1) return 'ok';
    if (['suspended', 'revoked', 'locked', 'deleted', 'failed', 'blocked', 'denied', 'bad_password', 'no_membership', 'tenant_suspended', 'no_platform_role', 'tenant_mismatch'].indexOf(s) !== -1) return 'danger';
    if (['pending', 'invited', 'retiring', 'decrypt_only', 'unverified', 'next'].indexOf(s) !== -1) return 'warn';
    if (['archived', 'retired', 'inactive'].indexOf(s) !== -1) return 'muted';
    return 'info';
  }

  function statusText(status, label) {
    var text = label || String(status || '').replace(/_/g, ' ');
    var tone = statusTone(status);
    return '<span class="ka-status ka-status-' + tone + '">' + esc(text) + '</span>';
  }

  function shortDate(iso) {
    if (!iso) return '—';
    return String(iso).slice(0, 10);
  }

  function shortDateTime(iso) {
    if (!iso) return '—';
    return String(iso).replace('T', ' ').slice(0, 16);
  }

  function isMobileViewport() {
    return typeof window !== 'undefined' && window.innerWidth <= 820;
  }

  function getViewMode(key) {
    if (viewModes[key]) return viewModes[key];
    return isMobileViewport() ? 'cards' : 'table';
  }

  function setViewMode(key, mode) {
    viewModes[key] = mode;
  }

  function dataViewToolbar(key, countLabel, extraHtml) {
    var mode = getViewMode(key);
    return (
      '<div class="ka-toolbar">' +
        '<div class="muted text-sm">' + esc(countLabel) + '</div>' +
        '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">' +
          (extraHtml || '') +
          '<div class="ka-seg" role="group" aria-label="Layout view">' +
            '<button type="button" class="ka-seg-btn' + (mode === 'table' ? ' is-active' : '') + '" data-view-key="' + esc(key) + '" data-view-mode="table">Table</button>' +
            '<button type="button" class="ka-seg-btn' + (mode === 'cards' ? ' is-active' : '') + '" data-view-key="' + esc(key) + '" data-view-mode="cards">Cards</button>' +
          '</div>' +
        '</div>' +
      '</div>'
    );
  }

  function renderDataCollection(key, headers, items, rowHtml, cardHtml, emptyText) {
    if (!items || items.length === 0) {
      return '<div class="ka-empty">' + esc(emptyText || 'No records match the active filter.') + '</div>';
    }
    var mode = getViewMode(key);
    if (mode === 'cards') {
      return '<div class="ka-cards-grid">' + items.map(cardHtml).join('') + '</div>';
    }
    return (
      '<div class="ka-table-wrap">' +
        '<table class="ka-table">' +
          '<thead><tr>' + headers.map(function (h) {
            return '<th' + (h.num ? ' class="num-col"' : '') + '>' + esc(h.label) + '</th>';
          }).join('') + '</tr></thead>' +
          '<tbody>' + items.map(rowHtml).join('') + '</tbody>' +
        '</table>' +
      '</div>'
    );
  }

  function toast(message, isError) {
    var host = document.getElementById('ka-toast-host');
    if (!host) return;
    var el = document.createElement('div');
    el.className = 'ka-toast' + (isError ? ' ka-toast-err' : '');
    el.textContent = message;
    host.appendChild(el);
    setTimeout(function () {
      if (el.parentNode) el.parentNode.removeChild(el);
    }, 3400);
  }

  function openModal(opts) {
    var rootEl = document.getElementById('ka-modal-root');
    if (!rootEl) return;
    rootEl.setAttribute('aria-hidden', 'false');
    rootEl.innerHTML =
      '<div class="ka-modal-backdrop" data-modal-close="1">' +
        '<div class="ka-modal" role="dialog" aria-modal="true" aria-label="' + esc(opts.title) + '">' +
          '<div class="ka-modal-head">' +
            '<h3 style="font-size:16px;font-weight:700;">' + esc(opts.title) + '</h3>' +
            '<button type="button" class="ka-icon-btn" aria-label="Close modal" data-modal-close="1">' + icon('close') + '</button>' +
          '</div>' +
          '<div class="ka-modal-body">' + opts.body + '</div>' +
          '<div class="ka-modal-foot">' + (opts.footer || '<button type="button" class="ka-btn" data-modal-close="1">Close</button>') + '</div>' +
        '</div>' +
      '</div>';

    rootEl.addEventListener('click', function onBg(ev) {
      if (ev.target && ev.target.getAttribute && ev.target.getAttribute('data-modal-close') === '1') {
        closeModal();
        rootEl.removeEventListener('click', onBg);
      }
    });
    if (opts.onOpen) opts.onOpen(rootEl);
  }

  function closeModal() {
    var rootEl = document.getElementById('ka-modal-root');
    if (!rootEl) return;
    rootEl.setAttribute('aria-hidden', 'true');
    rootEl.innerHTML = '';
  }

  function appName(state, appId) {
    var a = state.applications.find(function (x) { return x.application_id === appId; });
    return a ? a.application_name : '—';
  }

  function tenantName(state, tenantId) {
    if (!tenantId) return 'Shared / Platform';
    var t = state.tenants.find(function (x) { return x.tenant_id === tenantId; });
    return t ? t.tenant_name : tenantId;
  }

  function userLabel(state, userId) {
    if (!userId) return 'system';
    var u = state.users.find(function (x) { return x.user_id === userId; });
    return u ? u.display_name : userId;
  }

  var api = {
    esc: esc,
    icon: icon,
    statusTone: statusTone,
    statusText: statusText,
    shortDate: shortDate,
    shortDateTime: shortDateTime,
    getViewMode: getViewMode,
    setViewMode: setViewMode,
    dataViewToolbar: dataViewToolbar,
    renderDataCollection: renderDataCollection,
    toast: toast,
    openModal: openModal,
    closeModal: closeModal,
    appName: appName,
    tenantName: tenantName,
    userLabel: userLabel,
  };

  if (root) root.AuthUI = api;
})(typeof window !== 'undefined' ? window : globalThis);
