/* ==========================================================================
   Applications Directory (#/applications)
   Default view: Table on Desktop (>=768px), Cards on Mobile (<768px)
   Manual Table / Cards toggle, search, platform/status filters & New App modal
   ========================================================================== */

(function (global) {
  'use strict';

  var viewState = {
    search: '',
    status: 'all',
    platform: 'all',
    tenant: 'all',
    mode: 'auto' /* 'auto' | 'table' | 'cards' */
  };

  function getEffectiveMode() {
    if (viewState.mode === 'table' || viewState.mode === 'cards') return viewState.mode;
    return (global.innerWidth && global.innerWidth < 768) ? 'cards' : 'table';
  }

  function statusClass(status) {
    if (status === 'Active') return 'chip--chartreuse';
    if (status === 'Degraded') return 'chip--terracotta';
    return 'chip--lilac';
  }

  function openNewAppModal(container) {
    var UI = global.LoamUI;
    var Store = global.LoamStore;
    var tenantOpts = Store.getState().tenants.map(function (t) {
      return '<option value="' + UI.esc(t.id) + '">' + UI.esc(t.name) + '</option>';
    }).join('');

    var html =
      '<form id="new-app-form" class="stack-md">' +
        '<div class="field-group">' +
          '<label for="app-name" class="caps-label">Application Name</label>' +
          '<input id="app-name" class="pill-input" type="text" required placeholder="e.g. Customer Billing Portal" />' +
        '</div>' +
        '<div class="grid-2">' +
          '<div class="field-group">' +
            '<label for="app-tenant" class="caps-label">Workspace / Tenant</label>' +
            '<select id="app-tenant" class="select-input">' + tenantOpts + '</select>' +
          '</div>' +
          '<div class="field-group">' +
            '<label for="app-platform" class="caps-label">Target Platform</label>' +
            '<select id="app-platform" class="select-input">' +
              '<option value="Web">Web</option>' +
              '<option value="iOS & Android">iOS &amp; Android</option>' +
              '<option value="Windows">Windows</option>' +
              '<option value="API Service">API Service</option>' +
            '</select>' +
          '</div>' +
        '</div>' +
        '<div class="grid-2">' +
          '<div class="field-group">' +
            '<label for="app-env" class="caps-label">Environment</label>' +
            '<select id="app-env" class="select-input">' +
              '<option value="prod">Production</option>' +
              '<option value="staging">Staging</option>' +
              '<option value="dev">Development</option>' +
            '</select>' +
          '</div>' +
          '<div class="field-group">' +
            '<label for="app-version" class="caps-label">Version Tag</label>' +
            '<input id="app-version" class="pill-input mono" type="text" value="v1.0.0" />' +
          '</div>' +
        '</div>' +
        '<div class="row-between" style="align-items:center;">' +
          '<button type="button" class="pill-btn" data-close-modal>Cancel</button>' +
          UI.splitCta({ label: 'Register Application', variant: 'chartreuse', type: 'submit' }) +
        '</div>' +
      '</form>';

    var panel = UI.openModal(html, { title: 'Register New Application', meta: 'Multi-Tenant App Catalog' });
    if (!panel) return;
    var form = panel.querySelector('#new-app-form');
    if (form) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var created = Store.addApplication({
          name: form.querySelector('#app-name').value.trim(),
          tenantId: form.querySelector('#app-tenant').value,
          platform: form.querySelector('#app-platform').value,
          env: form.querySelector('#app-env').value,
          version: form.querySelector('#app-version').value.trim() || 'v1.0.0'
        });
        UI.closeModal();
        if (created) {
          renderApplications(container);
          UI.toast('Registered "' + created.name + '"', 'chartreuse');
        }
      });
    }
  }

  function openAppDrawer(app) {
    var UI = global.LoamUI;
    var Store = global.LoamStore;
    var t = Store.getTenant(app.tenantId);
    var html =
      '<div class="stack-md">' +
        '<div class="row-between" style="align-items:center;">' +
          '<span class="mono body-sm">' + UI.esc(app.slug) + '</span>' +
          '<span class="chip ' + statusClass(app.status) + '">' + UI.esc(app.status) + '</span>' +
        '</div>' +
        '<div class="grid-2">' +
          '<div class="metric-tile" style="padding:14px;"><span class="caps-label">Platform</span><strong>' + UI.esc(app.platform) + '</strong></div>' +
          '<div class="metric-tile" style="padding:14px;"><span class="caps-label">Version</span><strong class="mono">' + UI.esc(app.version) + '</strong></div>' +
          '<div class="metric-tile" style="padding:14px;"><span class="caps-label">p95 Latency</span><strong class="tabular">' + app.latencyMs + ' ms</strong></div>' +
          '<div class="metric-tile" style="padding:14px;"><span class="caps-label">24h Requests</span><strong class="tabular">' + UI.formatCompact(app.requests24h) + '</strong></div>' +
        '</div>' +
        '<div class="stack-xs">' +
          '<span class="caps-label">Workspace Scope</span>' +
          '<div class="body-sm">' + UI.esc(t ? t.name : app.tenantId) + ' · ' + UI.esc(app.env.toUpperCase()) + ' · Owner: ' + UI.esc(app.owner) + '</div>' +
        '</div>' +
        '<div class="row-between" style="align-items:center;padding-top:12px;border-top:1px solid var(--hairline);">' +
          '<button type="button" class="pill-btn" data-close-modal>Close</button>' +
          '<a href="#/flags" class="pill-btn is-active" data-close-modal>Inspect Flags</a>' +
        '</div>' +
      '</div>';
    UI.openDrawer(html, { title: app.name });
  }

  function renderApplications(container) {
    var UI = global.LoamUI;
    var Store = global.LoamStore;
    var st = Store.getState();
    var allApps = Store.getApplications('all');
    var q = viewState.search.trim().toLowerCase();

    var filtered = allApps.filter(function (a) {
      if (viewState.status !== 'all' && a.status !== viewState.status) return false;
      if (viewState.platform !== 'all' && a.platform !== viewState.platform) return false;
      if (viewState.tenant !== 'all' && a.tenantId !== viewState.tenant) return false;
      if (!q) return true;
      return a.name.toLowerCase().indexOf(q) !== -1 ||
             a.slug.toLowerCase().indexOf(q) !== -1 ||
             a.platform.toLowerCase().indexOf(q) !== -1 ||
             a.owner.toLowerCase().indexOf(q) !== -1;
    });

    var effective = getEffectiveMode();
    var activeCount = allApps.filter(function (a) { return a.status === 'Active'; }).length;
    var degradedCount = allApps.filter(function (a) { return a.status === 'Degraded'; }).length;
    var totalReq = allApps.reduce(function (s, a) { return s + (a.requests24h || 0); }, 0);

    var tableHtml =
      '<div class="table-wrap">' +
        '<table class="data-table">' +
          '<thead><tr>' +
            '<th>Application</th>' +
            '<th>Tenant</th>' +
            '<th>Platform</th>' +
            '<th>Env</th>' +
            '<th>Status</th>' +
            '<th>Version</th>' +
            '<th style="text-align:right;">p95</th>' +
            '<th style="text-align:right;">24h Reqs</th>' +
            '<th style="text-align:right;">Action</th>' +
          '</tr></thead>' +
          '<tbody>' +
            filtered.map(function (a) {
              var t = Store.getTenant(a.tenantId);
              return (
                '<tr>' +
                  '<td><div style="font-weight:700;">' + UI.esc(a.name) + '</div><div class="mono body-sm" style="font-size:11px;">' + UI.esc(a.slug) + '</div></td>' +
                  '<td>' + UI.esc(t ? t.name : a.tenantId) + '</td>' +
                  '<td>' + UI.esc(a.platform) + '</td>' +
                  '<td class="mono" style="font-size:12px;text-transform:uppercase;">' + UI.esc(a.env) + '</td>' +
                  '<td><span class="chip ' + statusClass(a.status) + '">' + UI.esc(a.status) + '</span></td>' +
                  '<td class="mono" style="font-size:12px;">' + UI.esc(a.version) + '</td>' +
                  '<td class="mono tabular" style="text-align:right;">' + a.latencyMs + ' ms</td>' +
                  '<td class="mono tabular" style="text-align:right;">' + UI.formatCompact(a.requests24h) + '</td>' +
                  '<td style="text-align:right;"><button type="button" class="pill-btn pill-btn--sm" data-inspect-app="' + UI.esc(a.id) + '">Inspect</button></td>' +
                '</tr>'
              );
            }).join('') +
          '</tbody>' +
        '</table>' +
      '</div>';

    var cardsHtml =
      '<div class="resp-card-grid">' +
        filtered.map(function (a) {
          var t = Store.getTenant(a.tenantId);
          return (
            '<article class="resp-card">' +
              '<div class="row-between" style="align-items:flex-start;gap:10px;">' +
                '<div class="stack-xs" style="min-width:0;">' +
                  '<div class="resp-card__title">' + UI.esc(a.name) + '</div>' +
                  '<div class="mono body-sm" style="font-size:11px;">' + UI.esc(a.slug) + '</div>' +
                '</div>' +
                '<span class="chip ' + statusClass(a.status) + '">' + UI.esc(a.status) + '</span>' +
              '</div>' +
              '<div class="resp-card__meta">' +
                '<div><span>Tenant</span><strong>' + UI.esc(t ? t.name : a.tenantId) + '</strong></div>' +
                '<div><span>Platform</span><strong>' + UI.esc(a.platform) + '</strong></div>' +
                '<div><span>Version</span><strong class="mono">' + UI.esc(a.version) + '</strong></div>' +
                '<div><span>Latency</span><strong class="mono tabular">' + a.latencyMs + ' ms</strong></div>' +
              '</div>' +
              '<div class="row-between" style="align-items:center;padding-top:10px;border-top:1px solid var(--m3-outline-variant);">' +
                '<span class="body-sm">' + UI.formatCompact(a.requests24h) + ' req/24h · ' + UI.esc(a.env.toUpperCase()) + '</span>' +
                '<button type="button" class="pill-btn pill-btn--sm" data-inspect-app="' + UI.esc(a.id) + '">Inspect</button>' +
              '</div>' +
            '</article>'
          );
        }).join('') +
      '</div>';

    container.innerHTML =
      '<div class="view-stack">' +
        '<section class="surface surface-moss">' +
          '<div class="row-between" style="align-items:flex-end;">' +
            '<div class="stack-sm">' +
              '<h1 class="display-h1">Applications</h1>' +
              '<p class="body-muted measure">Cross-tenant catalog of web apps, iOS &amp; Android builds, Windows desktop clients, and backend API services.</p>' +
            '</div>' +
            UI.splitCta({ label: 'New Application', variant: 'chartreuse', iconName: 'plus', attrs: 'data-new-app' }) +
          '</div>' +
        '</section>' +

        '<section class="grid-3">' +
          '<div class="metric-tile"><span class="caps-label">Total Applications</span><span class="metric-value tabular">' + allApps.length + '</span><span class="body-sm">' + activeCount + ' healthy in active rotation</span></div>' +
          '<div class="metric-tile"><span class="caps-label">24h Request Volume</span><span class="metric-value tabular">' + UI.formatCompact(totalReq) + '</span><span class="body-sm">Across all environments</span></div>' +
          '<div class="metric-tile"><span class="caps-label">Degraded Services</span><span class="metric-value tabular" style="color:' + (degradedCount ? 'var(--m3-error)' : 'var(--m3-success)') + ';">' + degradedCount + '</span><span class="body-sm">' + (degradedCount ? 'Needs latency investigation' : 'All SLOs within budget') + '</span></div>' +
        '</section>' +

        '<section class="surface surface-paper stack-md">' +
          '<div class="toolbar-row">' +
            '<div class="toolbar-filters">' +
              '<div class="search-box">' +
                '<span class="search-box__icon">' + UI.icon('search', 15) + '</span>' +
                '<input id="apps-search" class="pill-input" type="search" placeholder="Search apps, slugs, owners..." value="' + UI.esc(viewState.search) + '" />' +
              '</div>' +
              '<select id="apps-tenant-filter" class="select-input select-input--sm" aria-label="Filter by tenant">' +
                '<option value="all"' + (viewState.tenant === 'all' ? ' selected' : '') + '>All Tenants</option>' +
                st.tenants.map(function (t) {
                  return '<option value="' + UI.esc(t.id) + '"' + (viewState.tenant === t.id ? ' selected' : '') + '>' + UI.esc(t.name) + '</option>';
                }).join('') +
              '</select>' +
              '<select id="apps-status-filter" class="select-input select-input--sm" aria-label="Filter by status">' +
                '<option value="all"' + (viewState.status === 'all' ? ' selected' : '') + '>All Statuses</option>' +
                '<option value="Active"' + (viewState.status === 'Active' ? ' selected' : '') + '>Active</option>' +
                '<option value="Degraded"' + (viewState.status === 'Degraded' ? ' selected' : '') + '>Degraded</option>' +
                '<option value="Maintenance"' + (viewState.status === 'Maintenance' ? ' selected' : '') + '>Maintenance</option>' +
              '</select>' +
            '</div>' +
            '<div class="segmented" role="group" aria-label="Display layout">' +
              '<button type="button" class="segmented__tab' + (effective === 'table' ? ' is-active' : '') + '" data-apps-mode="table">' + UI.icon('table', 13) + '<span>Table</span></button>' +
              '<button type="button" class="segmented__tab' + (effective === 'cards' ? ' is-active' : '') + '" data-apps-mode="cards">' + UI.icon('grid', 13) + '<span>Cards</span></button>' +
            '</div>' +
          '</div>' +
          (filtered.length
            ? (effective === 'table' ? tableHtml : cardsHtml)
            : '<div class="empty-state"><p class="body-muted">No applications match your current filters.</p></div>') +
        '</section>' +
      '</div>';

    var newBtn = container.querySelector('[data-new-app]');
    if (newBtn) newBtn.addEventListener('click', function () { openNewAppModal(container); });

    container.querySelectorAll('[data-apps-mode]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        viewState.mode = btn.getAttribute('data-apps-mode');
        renderApplications(container);
      });
    });

    container.querySelectorAll('[data-inspect-app]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = btn.getAttribute('data-inspect-app');
        var app = allApps.find(function (a) { return a.id === id; });
        if (app) openAppDrawer(app);
      });
    });

    var search = container.querySelector('#apps-search');
    if (search) {
      search.addEventListener('input', function () {
        viewState.search = search.value;
        var pos = search.selectionStart || viewState.search.length;
        renderApplications(container);
        var next = container.querySelector('#apps-search');
        if (next) { next.focus(); try { next.setSelectionRange(pos, pos); } catch (e) {} }
      });
    }

    var tenantSel = container.querySelector('#apps-tenant-filter');
    if (tenantSel) tenantSel.addEventListener('change', function () { viewState.tenant = tenantSel.value; renderApplications(container); });

    var statusSel = container.querySelector('#apps-status-filter');
    if (statusSel) statusSel.addEventListener('change', function () { viewState.status = statusSel.value; renderApplications(container); });
  }

  global.LOAM_VIEWS = global.LOAM_VIEWS || {};
  global.LOAM_VIEWS.applications = renderApplications;
})(typeof window !== 'undefined' ? window : globalThis);
