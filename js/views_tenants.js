/* ==========================================================================
   Loam — View 2: Organizations / Tenants
   Filterable & sortable tenant directory with plan tier, MRR, active users,
   status, bulk action bar, provision modal, and Tenant Impersonation Drawer.
   ========================================================================== */

(function (global) {
  'use strict';

  global.LOAM_VIEWS = global.LOAM_VIEWS || {};

  var viewState = {
    search: '',
    plan: 'all',
    status: 'all',
    sortKey: 'mrr',
    sortDir: 'desc',
    selectedIds: [],
    page: 1,
    pageSize: 5,
    compact: false,
    viewMode: 'auto', /* 'auto' | 'table' | 'cards' */
    columns: { plan: true, mrr: true, users: true, api: true, status: true }
  };

  function getEffectiveMode() {
    if (viewState.viewMode === 'table' || viewState.viewMode === 'cards') return viewState.viewMode;
    return (global.innerWidth && global.innerWidth < 768) ? 'cards' : 'table';
  }

  function openSaveTenantViewModal(container) {
    var UI = global.LoamUI;
    var Store = global.LoamStore;
    var html =
      '<form id="loam-save-tv-form" class="stack-md">' +
        '<div class="field-group">' +
          '<label for="tv-name" class="caps-label">Saved View Name</label>' +
          '<input id="tv-name" class="pill-input" type="text" required placeholder="e.g. Scale US-East Orgs" />' +
        '</div>' +
        '<div class="body-sm mono">Filters: plan=' + UI.esc(viewState.plan) + ' · status=' + UI.esc(viewState.status) + (viewState.search ? ' · q="' + UI.esc(viewState.search) + '"' : '') + '</div>' +
        '<div class="row-between" style="align-items:center;">' +
          '<button type="button" class="pill-btn" data-close-modal>Cancel</button>' +
          UI.splitCta({ label: 'Save View', variant: 'chartreuse', iconName: 'bookmark', type: 'submit' }) +
        '</div>' +
      '</form>';
    var panel = UI.openModal(html, { title: 'Save Filter View' });
    if (!panel) return;
    var form = panel.querySelector('#loam-save-tv-form');
    if (form) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var name = form.querySelector('#tv-name').value.trim();
        if (!name) return;
        Store.saveFilterView('tenants', name, { plan: viewState.plan, status: viewState.status, search: viewState.search });
        UI.closeModal();
        renderTenants(container);
        UI.toast('Saved filter view "' + name + '"', 'chartreuse');
      });
    }
  }

  function openProvisionModal() {
    var UI = global.LoamUI;
    var Store = global.LoamStore;

    var html =
      '<form id="loam-provision-form" class="stack-md">' +
        '<div class="grid-2">' +
          '<div class="field-group">' +
            '<label for="org-name" class="caps-label">Organization Name</label>' +
            '<input id="org-name" class="pill-input" type="text" required placeholder="e.g. Workspace Epsilon" />' +
          '</div>' +
          '<div class="field-group">' +
            '<label for="org-plan" class="caps-label">Plan Tier</label>' +
            '<select id="org-plan" class="select-input">' +
              '<option value="Enterprise">Enterprise ($18,000/mo)</option>' +
              '<option value="Scale" selected>Scale ($6,500/mo)</option>' +
              '<option value="Growth">Growth ($2,400/mo)</option>' +
            '</select>' +
          '</div>' +
        '</div>' +
        '<div class="grid-2">' +
          '<div class="field-group">' +
            '<label for="org-region" class="caps-label">Data Residency Region</label>' +
            '<select id="org-region" class="select-input">' +
              '<option value="us-east-1">us-east-1 (Virginia)</option>' +
              '<option value="us-west-2">us-west-2 (Oregon)</option>' +
              '<option value="eu-central-1">eu-central-1 (Frankfurt)</option>' +
            '</select>' +
          '</div>' +
          '<div class="field-group">' +
            '<label for="org-domain" class="caps-label">Primary Domain</label>' +
            '<input id="org-domain" class="pill-input" type="text" placeholder="console.workspace-epsilon.example" />' +
          '</div>' +
        '</div>' +
        '<div class="row-between" style="align-items:center;padding-top:6px;">' +
          '<button type="button" class="pill-btn" data-close-modal>Cancel</button>' +
          UI.splitCta({ label: 'Provision Tenant', variant: 'chartreuse', type: 'submit' }) +
        '</div>' +
      '</form>';

    var panel = UI.openModal(html, {
      title: 'Provision New Organization',
      meta: 'Multi-Tenant Isolation · Audit Logged'
    });
    if (!panel) return;

    var form = panel.querySelector('#loam-provision-form');
    if (form) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var name = form.querySelector('#org-name').value.trim();
        if (!name) return;
        var created = Store.addTenant({
          name: name,
          plan: form.querySelector('#org-plan').value,
          region: form.querySelector('#org-region').value,
          domain: form.querySelector('#org-domain').value.trim()
        });
        UI.closeModal();
        global.LoamApp.rerender();
        UI.toast('Provisioned organization "' + created.name + '"', 'chartreuse');
      });
    }
  }

  function openTenantDrawer(tenantId) {
    var Store = global.LoamStore;
    var UI = global.LoamUI;
    var st = Store.getState();
    var tenant = Store.getTenant(tenantId);
    if (!tenant) return;

    var members = Store.getTenantMembers(tenant.id);
    var logs = Store.getTenantAuditLogs(tenant.id).slice(0, 4);
    var isImp = st.impersonatingTenantId === tenant.id;
    var isActive = Store.getActiveTenant().id === tenant.id;
    var apiPct = Math.min(100, Math.round((tenant.quotas.api.used / tenant.quotas.api.limit) * 100));
    var storagePct = Math.min(100, Math.round((tenant.quotas.storage.used / tenant.quotas.storage.limit) * 100));

    var overrideFlags = st.featureFlags.filter(function (f) {
      return f.overrides && f.overrides[tenant.id];
    });

    var html =
      '<div class="row-center">' +
        '<span class="chip ' + (tenant.status === 'Active' ? 'chip--chartreuse' : (tenant.status === 'Suspended' ? 'chip--terracotta' : 'chip--lilac')) + '">' + UI.esc(tenant.status) + '</span>' +
        '<span class="chip">' + UI.esc(tenant.plan) + '</span>' +
        '<span class="chip">' + UI.esc(tenant.region) + '</span>' +
      '</div>' +

      '<div class="card-soil grid-2" style="gap:16px;">' +
        '<div class="stack-xs"><span class="caps-label">Monthly Recurring</span><span class="title-md tabular">' + UI.formatMoney(tenant.mrr) + '</span></div>' +
        '<div class="stack-xs"><span class="caps-label">Active Seats</span><span class="title-md tabular">' + members.length + ' / ' + tenant.seatLimit + '</span></div>' +
        '<div class="stack-xs"><span class="caps-label">Domain</span><span class="mono" style="font-size:13px;">' + UI.esc(tenant.domain) + '</span></div>' +
        '<div class="stack-xs"><span class="caps-label">SSO / 2FA</span><span class="body-sm">' + (tenant.security.ssoEnforced ? UI.esc(tenant.security.ssoProvider) : 'Password/OIDC') + ' · MFA ' + (tenant.security.mfaRequired ? 'ON' : 'OFF') + '</span></div>' +
      '</div>' +

      '<div class="stack-sm">' +
        '<span class="caps-label">Quota Health</span>' +
        '<div class="stack-xs">' +
          '<div class="row-between"><span class="body-sm">API Requests</span><span class="mono body-sm">' + apiPct + '% (' + UI.formatCompact(tenant.quotas.api.used) + ')</span></div>' +
          '<div class="progress-track"><div class="progress-track__fill' + (apiPct >= 85 ? ' progress-track__fill--warn' : '') + '" style="width:' + apiPct + '%"></div></div>' +
        '</div>' +
        '<div class="stack-xs">' +
          '<div class="row-between"><span class="body-sm">Storage</span><span class="mono body-sm">' + storagePct + '% (' + tenant.quotas.storage.used + ' GB)</span></div>' +
          '<div class="progress-track"><div class="progress-track__fill' + (storagePct >= 85 ? ' progress-track__fill--warn' : '') + '" style="width:' + storagePct + '%"></div></div>' +
        '</div>' +
      '</div>' +

      '<div class="stack-sm">' +
        '<span class="caps-label">Feature Flag Overrides (' + overrideFlags.length + ')</span>' +
        (overrideFlags.length
          ? '<div class="stack-xs">' + overrideFlags.map(function (f) {
              var rule = f.overrides[tenant.id];
              return (
                '<div class="row-between" style="padding:8px 12px;border-radius:12px;background:var(--m3-surface-container);">' +
                  '<span class="mono" style="font-size:12px;">' + UI.esc(f.key) + '</span>' +
                  '<span class="chip ' + (rule === 'force_on' ? 'chip--chartreuse' : 'chip--terracotta') + '">' + UI.esc(rule) + '</span>' +
                '</div>'
              );
            }).join('') + '</div>'
          : '<div class="body-sm">Inheriting global environment rollout rules.</div>') +
      '</div>' +

      '<div class="stack-sm">' +
        '<span class="caps-label">Recent Scoped Events</span>' +
        (logs.length
          ? '<div class="stack-xs">' + logs.map(function (l) {
              return (
                '<div style="padding:10px 0;border-bottom:1px solid var(--m3-outline-variant);">' +
                  '<div class="body-sm" style="color:var(--m3-on-surface);font-weight:500;">' + UI.esc(l.summary) + '</div>' +
                  '<div class="body-sm mono" style="font-size:11px;">' + UI.esc(l.actor) + ' · ' + UI.esc(UI.formatTimestamp(l.timestamp)) + '</div>' +
                '</div>'
              );
            }).join('') + '</div>'
          : '<div class="body-sm">No events logged yet.</div>') +
      '</div>' +

      '<div class="surface-terracotta stack-sm" style="padding:20px;">' +
        '<div class="subhead-bold" style="font-size:15px;">Scoped Tenant Impersonation</div>' +
        '<p class="body-sm" style="color:inherit;opacity:0.88;">Enter a time-boxed support view as <strong>' + UI.esc(tenant.name) + '</strong>. All Overview metrics, RBAC rosters, and Settings update immediately, and every action is recorded under your operator ID.</p>' +
        '<div class="row-center">' +
          (isImp
            ? '<button type="button" class="pill-btn" data-drawer-stop-imp>Exit Impersonation</button>'
            : UI.splitCta({ label: 'Impersonate Tenant', variant: 'soil', size: 'sm', attrs: 'data-drawer-start-imp' })) +
          (!isActive
            ? '<button type="button" class="pill-btn" data-drawer-switch>Switch Active Workspace</button>'
            : '') +
        '</div>' +
      '</div>';

    var drawer = UI.openDrawer(html, {
      title: tenant.name,
      meta: 'Tenant Inspector · ' + tenant.slug
    });
    if (!drawer) return;

    var startBtn = drawer.querySelector('[data-drawer-start-imp]');
    if (startBtn) {
      startBtn.addEventListener('click', function () {
        Store.startImpersonation(tenant.id);
        UI.closeModal();
        global.LoamApp.navigate('overview');
        UI.toast('Impersonating ' + tenant.name + ' (audit event recorded)', 'terracotta');
      });
    }

    var stopBtn = drawer.querySelector('[data-drawer-stop-imp]');
    if (stopBtn) {
      stopBtn.addEventListener('click', function () {
        Store.stopImpersonation();
        UI.closeModal();
        global.LoamApp.rerender();
        UI.toast('Exited tenant impersonation session', 'chartreuse');
      });
    }

    var switchBtn = drawer.querySelector('[data-drawer-switch]');
    if (switchBtn) {
      switchBtn.addEventListener('click', function () {
        Store.switchTenant(tenant.id);
        UI.closeModal();
        global.LoamApp.rerender();
        UI.toast('Switched active workspace to ' + tenant.name, 'chartreuse');
      });
    }
  }

  function renderTenants(container) {
    var Store = global.LoamStore;
    var UI = global.LoamUI;
    var st = Store.getState();
    var activeTenant = Store.getActiveTenant();

    /* Portfolio stats */
    var totalMrr = st.tenants.reduce(function (acc, t) { return acc + Number(t.mrr || 0); }, 0);
    var totalUsers = st.members.length;
    var activeCount = st.tenants.filter(function (t) { return t.status === 'Active'; }).length;

    /* Filter */
    var filtered = st.tenants.filter(function (t) {
      if (viewState.plan !== 'all' && t.plan !== viewState.plan) return false;
      if (viewState.status !== 'all' && t.status !== viewState.status) return false;
      if (viewState.search.trim()) {
        var q = viewState.search.trim().toLowerCase();
        var hay = (t.name + ' ' + t.slug + ' ' + t.domain + ' ' + t.region + ' ' + t.plan).toLowerCase();
        if (hay.indexOf(q) === -1) return false;
      }
      return true;
    });

    /* Sort */
    filtered.sort(function (a, b) {
      var dir = viewState.sortDir === 'asc' ? 1 : -1;
      var k = viewState.sortKey;
      if (k === 'mrr') return (a.mrr - b.mrr) * dir;
      if (k === 'users') return (Store.getTenantMembers(a.id).length - Store.getTenantMembers(b.id).length) * dir;
      if (k === 'api') return ((a.quotas.api.used / a.quotas.api.limit) - (b.quotas.api.used / b.quotas.api.limit)) * dir;
      return String(a[k] || '').localeCompare(String(b[k] || '')) * dir;
    });

    /* Prune stale selections */
    viewState.selectedIds = viewState.selectedIds.filter(function (id) {
      return st.tenants.some(function (t) { return t.id === id; });
    });

    var allVisibleSelected = filtered.length > 0 && filtered.every(function (t) {
      return viewState.selectedIds.indexOf(t.id) !== -1;
    });

    var bulkBarHtml = viewState.selectedIds.length
      ? '<div class="bulk-bar" role="region" aria-label="Bulk tenant actions">' +
          '<span style="font-weight:700;font-size:13px;">' + viewState.selectedIds.length + ' organization' + (viewState.selectedIds.length === 1 ? '' : 's') + ' selected</span>' +
          '<div class="row-center" style="gap:8px;">' +
            '<button type="button" class="pill-btn" data-bulk-status="Active">Mark Active</button>' +
            '<button type="button" class="pill-btn" data-bulk-status="Suspended">Suspend</button>' +
            '<button type="button" class="pill-btn" data-bulk-export>' + UI.icon('download', 13) + '<span>Export CSV</span></button>' +
            '<button type="button" class="pill-btn" data-bulk-clear>Clear</button>' +
          '</div>' +
        '</div>'
      : '';

    function sortHeader(key, label, right) {
      var isSorted = viewState.sortKey === key;
      var arrow = isSorted ? (viewState.sortDir === 'asc' ? ' ↑' : ' ↓') : '';
      return (
        '<th class="' + (right ? 'is-right' : '') + '">' +
          '<button type="button" class="sort-btn' + (isSorted ? ' is-sorted' : '') + '" data-sort-key="' + key + '">' +
            UI.esc(label + arrow) +
          '</button>' +
        '</th>'
      );
    }

    var totalPages = Math.max(1, Math.ceil(filtered.length / viewState.pageSize));
    if (viewState.page > totalPages) viewState.page = totalPages;
    var paged = filtered.slice((viewState.page - 1) * viewState.pageSize, viewState.page * viewState.pageSize);
    var cols = viewState.columns;

    var rowsHtml = paged.length
      ? paged.map(function (t) {
          var checked = viewState.selectedIds.indexOf(t.id) !== -1;
          var membersCount = Store.getTenantMembers(t.id).length;
          var apiPct = Math.min(100, Math.round((t.quotas.api.used / t.quotas.api.limit) * 100));
          var isCur = activeTenant.id === t.id;
          var statusChip = t.status === 'Active'
            ? '<span class="chip chip--chartreuse">Active</span>'
            : (t.status === 'Suspended' ? '<span class="chip chip--terracotta">Suspended</span>' : '<span class="chip chip--lilac">' + UI.esc(t.status) + '</span>');

          return (
            '<tr class="is-clickable' + (checked ? ' is-selected' : '') + '" data-open-tenant="' + UI.esc(t.id) + '">' +
              '<td style="width:42px;">' +
                '<button type="button" class="o03-check' + (checked ? ' is-checked' : '') + '" role="checkbox" aria-checked="' + (checked ? 'true' : 'false') + '" aria-label="Select ' + UI.esc(t.name) + '" data-select-tenant="' + UI.esc(t.id) + '">' +
                  UI.icon('check', 13) +
                '</button>' +
              '</td>' +
              '<td>' +
                '<div class="stack-xs" style="gap:2px;min-width:0;">' +
                  '<div style="font-weight:700;font-size:15px;">' + UI.esc(t.name) + (isCur ? ' <span class="body-sm" style="color:var(--oxblood);font-weight:600;">· Active Scope</span>' : '') + '</div>' +
                  '<div class="body-sm mono">' + UI.esc(t.domain) + ' · ' + UI.esc(t.region) + '</div>' +
                '</div>' +
              '</td>' +
              (cols.plan ? '<td><span style="font-weight:600;">' + UI.esc(t.plan) + '</span></td>' : '') +
              (cols.mrr ? '<td class="is-right tabular" style="font-weight:600;">' + UI.formatMoney(t.mrr) + '</td>' : '') +
              (cols.users ? '<td class="is-right tabular">' + membersCount + ' / ' + t.seatLimit + '</td>' : '') +
              (cols.api ? '<td style="min-width:130px;">' +
                '<div class="stack-xs" style="gap:4px;">' +
                  '<div class="row-between"><span class="mono body-sm">' + apiPct + '%</span><span class="body-sm">' + UI.formatCompact(t.quotas.api.used) + '</span></div>' +
                  '<div class="progress-track"><div class="progress-track__fill' + (apiPct >= 85 ? ' progress-track__fill--warn' : '') + '" style="width:' + apiPct + '%"></div></div>' +
                '</div>' +
              '</td>' : '') +
              (cols.status ? '<td>' + statusChip + '</td>' : '') +
              '<td class="is-right">' +
                '<div class="row-center" style="justify-content:flex-end;gap:8px;flex-wrap:nowrap;">' +
                  '<button type="button" class="pill-btn pill-btn--sm" data-switch-row="' + UI.esc(t.id) + '">' + (isCur ? 'Current' : 'Switch') + '</button>' +
                  '<button type="button" class="pill-btn pill-btn--sm" data-impersonate-row="' + UI.esc(t.id) + '">' + UI.icon('eye', 13) + '<span>Inspect</span></button>' +
                '</div>' +
              '</td>' +
            '</tr>'
          );
        }).join('')
      : '';

    var effectiveMode = getEffectiveMode();
    var cardsHtml = paged.length
      ? '<div class="resp-card-grid">' +
          paged.map(function (t) {
            var membersCount = Store.getTenantMembers(t.id).length;
            var apiPct = Math.min(100, Math.round((t.quotas.api.used / t.quotas.api.limit) * 100));
            var isCur = activeTenant.id === t.id;
            var statusChip = t.status === 'Active'
              ? '<span class="chip chip--chartreuse">Active</span>'
              : (t.status === 'Suspended' ? '<span class="chip chip--terracotta">Suspended</span>' : '<span class="chip chip--lilac">' + UI.esc(t.status) + '</span>');
            return (
              '<article class="resp-card" data-open-tenant="' + UI.esc(t.id) + '" style="cursor:pointer;">' +
                '<div class="row-between" style="align-items:flex-start;gap:10px;">' +
                  '<div class="stack-xs" style="min-width:0;">' +
                    '<div class="resp-card__title">' + UI.esc(t.name) + (isCur ? ' <span class="body-sm" style="color:var(--oxblood);font-weight:600;">· Active</span>' : '') + '</div>' +
                    '<div class="mono body-sm" style="font-size:11px;">' + UI.esc(t.domain) + '</div>' +
                  '</div>' +
                  statusChip +
                '</div>' +
                '<div class="resp-card__meta">' +
                  '<div><span>Plan</span><strong>' + UI.esc(t.plan) + '</strong></div>' +
                  '<div><span>MRR</span><strong class="tabular">' + UI.formatMoney(t.mrr) + '</strong></div>' +
                  '<div><span>Seats</span><strong class="tabular">' + membersCount + ' / ' + t.seatLimit + '</strong></div>' +
                  '<div><span>API Quota</span><strong class="mono tabular">' + apiPct + '%</strong></div>' +
                '</div>' +
                '<div class="row-between" style="align-items:center;padding-top:10px;border-top:1px solid var(--m3-outline-variant);">' +
                  '<span class="mono body-sm">' + UI.esc(t.region) + '</span>' +
                  '<div class="row-center" style="gap:6px;">' +
                    '<button type="button" class="pill-btn pill-btn--sm" data-switch-row="' + UI.esc(t.id) + '">' + (isCur ? 'Current' : 'Switch') + '</button>' +
                    '<button type="button" class="pill-btn pill-btn--sm" data-impersonate-row="' + UI.esc(t.id) + '">Inspect</button>' +
                  '</div>' +
                '</div>' +
              '</article>'
            );
          }).join('') +
        '</div>'
      : '';

    container.innerHTML =
      '<div class="view-stack">' +
        '<section class="surface surface-moss">' +
          '<div class="row-between" style="align-items:flex-end;">' +
            '<div class="stack-sm">' +
              '<h1 class="display-h1">Organizations &amp; Tenants</h1>' +
              '<p class="body-muted measure">Inspect isolated tenant workspaces, plan tiers, monthly recurring revenue, quota utilization, and audited support impersonation sessions.</p>' +
            '</div>' +
            '<div class="row-center">' +
              UI.splitCta({ label: 'Provision Tenant', variant: 'chartreuse', iconName: 'plus', attrs: 'data-open-provision' }) +
            '</div>' +
          '</div>' +
        '</section>' +

        '<section class="grid-3">' +
          '<div class="metric-tile">' +
            '<span class="caps-label">Total Portfolio MRR</span>' +
            '<span class="metric-value">' + UI.formatMoney(totalMrr) + '</span>' +
            '<span class="body-sm">' + activeCount + ' of ' + st.tenants.length + ' organizations active</span>' +
          '</div>' +
          '<div class="metric-tile">' +
            '<span class="caps-label">Total Provisioned Seats</span>' +
            '<span class="metric-value">' + totalUsers + '</span>' +
            '<span class="body-sm">Across ' + st.tenants.length + ' isolated workspaces</span>' +
          '</div>' +
          '<div class="metric-tile">' +
            '<span class="caps-label">Active Workspace Scope</span>' +
            '<span class="title-lg" style="margin-top:4px;">' + UI.esc(activeTenant.name) + '</span>' +
            '<span class="body-sm">' + (st.impersonatingTenantId ? 'Impersonation session active' : 'Direct workspace context') + '</span>' +
          '</div>' +
        '</section>' +

        '<section class="surface surface-paper stack-md">' +
          /* Saved Filter Views Bar */
          '<div class="saved-views-bar">' +
            '<span class="caps-label" style="margin-right:4px;">Saved Views</span>' +
            ((st.savedViews && st.savedViews.tenants) || []).map(function (sv) {
              return (
                '<span class="saved-view-chip">' +
                  '<button type="button" class="saved-view-chip__apply" data-apply-tview="' + UI.esc(sv.id) + '">' + UI.icon('bookmark', 11) + '<span>' + UI.esc(sv.name) + '</span></button>' +
                  '<button type="button" class="saved-view-chip__del" data-del-tview="' + UI.esc(sv.id) + '" aria-label="Delete saved view ' + UI.esc(sv.name) + '">&times;</button>' +
                '</span>'
              );
            }).join('') +
            '<button type="button" class="pill-btn pill-btn--sm" data-save-tview>' + UI.icon('plus', 11) + '<span>Save Current</span></button>' +
          '</div>' +

          '<div class="toolbar-row">' +
            '<div class="toolbar-filters">' +
              '<div class="search-box">' +
                '<span class="search-box__icon">' + UI.icon('search', 15) + '</span>' +
                '<input id="tenant-search" class="pill-input" type="search" placeholder="Search tenants, domains, regions..." value="' + UI.esc(viewState.search) + '" />' +
              '</div>' +
              '<select id="tenant-plan-filter" class="select-input" style="width:auto;min-width:155px;">' +
                '<option value="all"' + (viewState.plan === 'all' ? ' selected' : '') + '>All Plans</option>' +
                '<option value="Enterprise"' + (viewState.plan === 'Enterprise' ? ' selected' : '') + '>Enterprise</option>' +
                '<option value="Scale"' + (viewState.plan === 'Scale' ? ' selected' : '') + '>Scale</option>' +
                '<option value="Growth"' + (viewState.plan === 'Growth' ? ' selected' : '') + '>Growth</option>' +
              '</select>' +
              '<select id="tenant-status-filter" class="select-input" style="width:auto;min-width:155px;">' +
                '<option value="all"' + (viewState.status === 'all' ? ' selected' : '') + '>All Statuses</option>' +
                '<option value="Active"' + (viewState.status === 'Active' ? ' selected' : '') + '>Active</option>' +
                '<option value="Trial"' + (viewState.status === 'Trial' ? ' selected' : '') + '>Trial</option>' +
                '<option value="Suspended"' + (viewState.status === 'Suspended' ? ' selected' : '') + '>Suspended</option>' +
              '</select>' +
            '</div>' +
            '<div class="row-center" style="gap:8px;flex-wrap:wrap;">' +
              '<div class="segmented" role="group" aria-label="Display layout">' +
                '<button type="button" class="segmented__tab' + (effectiveMode === 'table' ? ' is-active' : '') + '" data-tenants-mode="table">' + UI.icon('table', 13) + '<span>Table</span></button>' +
                '<button type="button" class="segmented__tab' + (effectiveMode === 'cards' ? ' is-active' : '') + '" data-tenants-mode="cards">' + UI.icon('grid', 13) + '<span>Cards</span></button>' +
              '</div>' +
              (effectiveMode === 'table'
                ? '<button type="button" class="pill-btn pill-btn--sm' + (viewState.compact ? ' is-active' : '') + '" data-toggle-tdensity>' + (viewState.compact ? 'Compact' : 'Comfortable') + '</button>' +
                  '<div class="popover-anchor">' +
                    '<button type="button" class="pill-btn pill-btn--sm" data-tcol-trigger>' + UI.icon('columns', 13) + '<span>Columns</span></button>' +
                    '<div class="popover-panel" data-tcol-panel>' +
                      '<div class="stack-xs">' +
                        '<span class="caps-label" style="margin-bottom:4px;">Visible Columns</span>' +
                        [
                          { k: 'plan', label: 'Plan Tier' },
                          { k: 'mrr', label: 'MRR' },
                          { k: 'users', label: 'Active Users' },
                          { k: 'api', label: 'API Quota' },
                          { k: 'status', label: 'Status' }
                        ].map(function (c) {
                          var on = !!cols[c.k];
                          return (
                            '<button type="button" class="row-between" style="align-items:center;padding:6px 4px;color:var(--bone);" data-toggle-tcol="' + c.k + '">' +
                              '<span style="font-size:13px;">' + c.label + '</span>' +
                              '<span class="o03-check' + (on ? ' is-checked' : '') + '">' + UI.icon('check', 12) + '</span>' +
                            '</button>'
                          );
                        }).join('') +
                      '</div>' +
                    '</div>' +
                  '</div>'
                : '') +
            '</div>' +
          '</div>' +

          bulkBarHtml +

          (paged.length
            ? (effectiveMode === 'table'
                ? '<div class="table-wrap">' +
                    '<table class="data-table' + (viewState.compact ? ' is-compact' : '') + '">' +
                      '<thead>' +
                        '<tr>' +
                          '<th style="width:42px;">' +
                            '<button type="button" class="o03-check' + (allVisibleSelected ? ' is-checked' : '') + '" role="checkbox" aria-checked="' + (allVisibleSelected ? 'true' : 'false') + '" aria-label="Select all tenants" data-select-all-tenants>' +
                              UI.icon('check', 13) +
                            '</button>' +
                          '</th>' +
                          sortHeader('name', 'Organization', false) +
                          (cols.plan ? sortHeader('plan', 'Plan Tier', false) : '') +
                          (cols.mrr ? sortHeader('mrr', 'MRR', true) : '') +
                          (cols.users ? sortHeader('users', 'Active Users', true) : '') +
                          (cols.api ? sortHeader('api', 'API Quota', false) : '') +
                          (cols.status ? sortHeader('status', 'Status', false) : '') +
                          '<th class="is-right">Actions</th>' +
                        '</tr>' +
                      '</thead>' +
                      '<tbody>' + rowsHtml + '</tbody>' +
                    '</table>' +
                  '</div>'
                : cardsHtml) +
              UI.renderPagination(filtered.length, viewState.page, viewState.pageSize)
            : '<div class="empty-state">' +
                '<div class="title-md">No organizations match your filters</div>' +
                '<p class="body-muted">Try clearing your search query or switching the plan and status selectors.</p>' +
                '<button type="button" class="pill-btn" data-clear-tenant-filters>Reset Filters</button>' +
              '</div>') +
        '</section>' +
      '</div>';

    /* Bindings */
    var provBtn = container.querySelector('[data-open-provision]');
    if (provBtn) provBtn.addEventListener('click', function () { UI.openOnboardingWizard(); });

    var searchEl = container.querySelector('#tenant-search');
    if (searchEl) {
      searchEl.addEventListener('input', function () {
        viewState.search = searchEl.value;
        renderTenants(container);
        var nextInput = container.querySelector('#tenant-search');
        if (nextInput) {
          nextInput.focus();
          nextInput.setSelectionRange(nextInput.value.length, nextInput.value.length);
        }
      });
    }

    var planEl = container.querySelector('#tenant-plan-filter');
    if (planEl) {
      planEl.addEventListener('change', function () {
        viewState.plan = planEl.value;
        renderTenants(container);
      });
    }

    var statusEl = container.querySelector('#tenant-status-filter');
    if (statusEl) {
      statusEl.addEventListener('change', function () {
        viewState.status = statusEl.value;
        renderTenants(container);
      });
    }

    var clearBtn = container.querySelector('[data-clear-tenant-filters]');
    if (clearBtn) {
      clearBtn.addEventListener('click', function () {
        viewState.search = '';
        viewState.plan = 'all';
        viewState.status = 'all';
        renderTenants(container);
      });
    }

    container.querySelectorAll('[data-sort-key]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var key = btn.getAttribute('data-sort-key');
        if (viewState.sortKey === key) {
          viewState.sortDir = viewState.sortDir === 'asc' ? 'desc' : 'asc';
        } else {
          viewState.sortKey = key;
          viewState.sortDir = key === 'mrr' || key === 'users' || key === 'api' ? 'desc' : 'asc';
        }
        renderTenants(container);
      });
    });

    var selectAllBtn = container.querySelector('[data-select-all-tenants]');
    if (selectAllBtn) {
      selectAllBtn.addEventListener('click', function () {
        if (allVisibleSelected) {
          viewState.selectedIds = [];
        } else {
          viewState.selectedIds = filtered.map(function (t) { return t.id; });
        }
        renderTenants(container);
      });
    }

    container.querySelectorAll('[data-select-tenant]').forEach(function (btn) {
      btn.addEventListener('click', function (e) {
        e.stopPropagation();
        var id = btn.getAttribute('data-select-tenant');
        var idx = viewState.selectedIds.indexOf(id);
        if (idx === -1) viewState.selectedIds.push(id);
        else viewState.selectedIds.splice(idx, 1);
        renderTenants(container);
      });
    });

    container.querySelectorAll('[data-bulk-status]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var nextStatus = btn.getAttribute('data-bulk-status');
        var count = Store.bulkUpdateTenantsStatus(viewState.selectedIds.slice(), nextStatus);
        viewState.selectedIds = [];
        global.LoamApp.rerender();
        UI.toast('Updated ' + count + ' organization(s) to ' + nextStatus, 'chartreuse');
      });
    });

    var bulkExportBtn = container.querySelector('[data-bulk-export]');
    if (bulkExportBtn) {
      bulkExportBtn.addEventListener('click', function () {
        var rows = st.tenants.filter(function (t) {
          return viewState.selectedIds.indexOf(t.id) !== -1;
        }).map(function (t) {
          return [t.id, t.name, t.slug, t.plan, t.mrr, Store.getTenantMembers(t.id).length, t.seatLimit, t.region, t.status];
        });
        UI.exportCsv('organizations.csv', ['id', 'name', 'slug', 'plan', 'mrr', 'active_users', 'seat_limit', 'region', 'status'], rows);
      });
    }

    var bulkClearBtn = container.querySelector('[data-bulk-clear]');
    if (bulkClearBtn) {
      bulkClearBtn.addEventListener('click', function () {
        viewState.selectedIds = [];
        renderTenants(container);
      });
    }

    container.querySelectorAll('[data-switch-row]').forEach(function (btn) {
      btn.addEventListener('click', function (e) {
        e.stopPropagation();
        var id = btn.getAttribute('data-switch-row');
        var t = Store.switchTenant(id);
        global.LoamApp.rerender();
        if (t) UI.toast('Switched active workspace to ' + t.name, 'chartreuse');
      });
    });

    container.querySelectorAll('[data-impersonate-row]').forEach(function (btn) {
      btn.addEventListener('click', function (e) {
        e.stopPropagation();
        openTenantDrawer(btn.getAttribute('data-impersonate-row'));
      });
    });

    container.querySelectorAll('[data-open-tenant]').forEach(function (row) {
      row.addEventListener('click', function () {
        openTenantDrawer(row.getAttribute('data-open-tenant'));
      });
    });

    /* Saved views, density, column visibility & pagination bindings */
    var saveTvBtn = container.querySelector('[data-save-tview]');
    if (saveTvBtn) saveTvBtn.addEventListener('click', function () { openSaveTenantViewModal(container); });

    container.querySelectorAll('[data-apply-tview]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var sv = (st.savedViews.tenants || []).find(function (v) { return v.id === btn.getAttribute('data-apply-tview'); });
        if (!sv) return;
        viewState.plan = sv.filters.plan || 'all';
        viewState.status = sv.filters.status || 'all';
        viewState.search = sv.filters.search || '';
        viewState.page = 1;
        renderTenants(container);
        UI.toast('Applied view "' + sv.name + '"', 'paper');
      });
    });

    container.querySelectorAll('[data-del-tview]').forEach(function (btn) {
      btn.addEventListener('click', function (e) {
        e.stopPropagation();
        Store.deleteFilterView('tenants', btn.getAttribute('data-del-tview'));
        renderTenants(container);
      });
    });

    container.querySelectorAll('[data-tenants-mode]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        viewState.viewMode = btn.getAttribute('data-tenants-mode');
        renderTenants(container);
      });
    });

    var densBtn = container.querySelector('[data-toggle-tdensity]');
    if (densBtn) {
      densBtn.addEventListener('click', function () {
        viewState.compact = !viewState.compact;
        renderTenants(container);
      });
    }

    var colTrig = container.querySelector('[data-tcol-trigger]');
    var colPanel = container.querySelector('[data-tcol-panel]');
    if (colTrig && colPanel) {
      colTrig.addEventListener('click', function (e) {
        e.stopPropagation();
        colPanel.classList.toggle('is-open');
      });
    }

    container.querySelectorAll('[data-toggle-tcol]').forEach(function (btn) {
      btn.addEventListener('click', function (e) {
        e.stopPropagation();
        var k = btn.getAttribute('data-toggle-tcol');
        viewState.columns[k] = !viewState.columns[k];
        renderTenants(container);
      });
    });

    container.querySelectorAll('[data-page-nav]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        viewState.page = Math.max(1, Number(btn.getAttribute('data-page-nav')) || 1);
        renderTenants(container);
      });
    });

    var pageSizeSel = container.querySelector('[data-page-size]');
    if (pageSizeSel) {
      pageSizeSel.addEventListener('change', function () {
        viewState.pageSize = Number(pageSizeSel.value) || 5;
        viewState.page = 1;
        renderTenants(container);
      });
    }
  }

  global.LOAM_VIEWS.tenants = renderTenants;
})(window);
