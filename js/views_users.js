/* ==========================================================================
   All Users Global Directory (#/users)
   Shows all members & pending invitations across ALL tenants
   Default view: Table on Desktop (>=768px), Cards on Mobile (<768px)
   ========================================================================== */

(function (global) {
  'use strict';

  var viewState = {
    search: '',
    tenant: 'all',
    status: 'all',
    mfa: 'all',
    mode: 'auto' /* 'auto' | 'table' | 'cards' */
  };

  function getEffectiveMode() {
    if (viewState.mode === 'table' || viewState.mode === 'cards') return viewState.mode;
    return (global.innerWidth && global.innerWidth < 768) ? 'cards' : 'table';
  }

  function statusClass(status) {
    if (status === 'Active') return 'chip--chartreuse';
    if (status === 'Suspended') return 'chip--terracotta';
    return 'chip--lilac';
  }

  function initials(name) {
    var parts = String(name || 'U').trim().split(/\s+/);
    return (parts[0][0] + (parts[1] ? parts[1][0] : '')).toUpperCase();
  }

  function renderUsers(container) {
    var UI = global.LoamUI;
    var Store = global.LoamStore;
    var st = Store.getState();
    var allUsers = Store.getAllUsers();
    var q = viewState.search.trim().toLowerCase();

    var filtered = allUsers.filter(function (u) {
      if (viewState.tenant !== 'all' && u.tenantId !== viewState.tenant) return false;
      if (viewState.status !== 'all' && u.status !== viewState.status) return false;
      if (viewState.mfa === 'on' && !u.mfa) return false;
      if (viewState.mfa === 'off' && u.mfa) return false;
      if (!q) return true;
      return u.name.toLowerCase().indexOf(q) !== -1 ||
             u.email.toLowerCase().indexOf(q) !== -1 ||
             u.tenantName.toLowerCase().indexOf(q) !== -1 ||
             u.roleName.toLowerCase().indexOf(q) !== -1;
    });

    var effective = getEffectiveMode();
    var activeCount = allUsers.filter(function (u) { return u.status === 'Active'; }).length;
    var invitedCount = allUsers.filter(function (u) { return u.status === 'Invited'; }).length;
    var mfaCount = allUsers.filter(function (u) { return u.mfa; }).length;

    var tableHtml =
      '<div class="table-wrap">' +
        '<table class="data-table">' +
          '<thead><tr>' +
            '<th>User</th>' +
            '<th>Workspace</th>' +
            '<th>Role</th>' +
            '<th>MFA</th>' +
            '<th>Status</th>' +
            '<th>Last Active</th>' +
            '<th style="text-align:right;">Action</th>' +
          '</tr></thead>' +
          '<tbody>' +
            filtered.map(function (u) {
              return (
                '<tr>' +
                  '<td>' +
                    '<div class="row-center" style="gap:10px;flex-wrap:nowrap;">' +
                      '<span class="resp-avatar">' + UI.esc(initials(u.name)) + '</span>' +
                      '<div><div style="font-weight:700;">' + UI.esc(u.name) + '</div><div class="body-sm mono" style="font-size:11px;">' + UI.esc(u.email) + '</div></div>' +
                    '</div>' +
                  '</td>' +
                  '<td>' + UI.esc(u.tenantName) + '</td>' +
                  '<td>' + UI.esc(u.roleName) + '</td>' +
                  '<td><span class="chip ' + (u.mfa ? 'chip--chartreuse' : 'chip--terracotta') + '">' + (u.mfa ? 'Verified' : 'Off') + '</span></td>' +
                  '<td><span class="chip ' + statusClass(u.status) + '">' + UI.esc(u.status) + '</span></td>' +
                  '<td class="mono body-sm" style="font-size:12px;">' + UI.esc(u.lastActive) + '</td>' +
                  '<td style="text-align:right;">' +
                    '<button type="button" class="pill-btn pill-btn--sm" data-user-open-tenant="' + UI.esc(u.tenantId) + '">Open Workspace</button>' +
                  '</td>' +
                '</tr>'
              );
            }).join('') +
          '</tbody>' +
        '</table>' +
      '</div>';

    var cardsHtml =
      '<div class="resp-card-grid">' +
        filtered.map(function (u) {
          return (
            '<article class="resp-card">' +
              '<div class="row-between" style="align-items:flex-start;gap:10px;">' +
                '<div class="row-center" style="gap:10px;flex-wrap:nowrap;min-width:0;">' +
                  '<span class="resp-avatar">' + UI.esc(initials(u.name)) + '</span>' +
                  '<div style="min-width:0;">' +
                    '<div class="resp-card__title">' + UI.esc(u.name) + '</div>' +
                    '<div class="body-sm mono" style="font-size:11px;overflow:hidden;text-overflow:ellipsis;">' + UI.esc(u.email) + '</div>' +
                  '</div>' +
                '</div>' +
                '<span class="chip ' + statusClass(u.status) + '">' + UI.esc(u.status) + '</span>' +
              '</div>' +
              '<div class="resp-card__meta">' +
                '<div><span>Workspace</span><strong>' + UI.esc(u.tenantName) + '</strong></div>' +
                '<div><span>Role</span><strong>' + UI.esc(u.roleName) + '</strong></div>' +
                '<div><span>MFA</span><strong style="color:' + (u.mfa ? 'var(--m3-success)' : 'var(--m3-error)') + ';">' + (u.mfa ? 'Verified' : 'Disabled') + '</strong></div>' +
                '<div><span>Activity</span><strong class="mono">' + UI.esc(u.lastActive) + '</strong></div>' +
              '</div>' +
              '<div class="row-between" style="align-items:center;padding-top:10px;border-top:1px solid var(--m3-outline-variant);">' +
                '<span class="body-sm">' + (u.isInvite ? 'Pending invitation' : 'Directory member') + '</span>' +
                '<button type="button" class="pill-btn pill-btn--sm" data-user-open-tenant="' + UI.esc(u.tenantId) + '">Open Workspace</button>' +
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
              '<h1 class="display-h1">All Users</h1>' +
              '<p class="body-muted measure">Global cross-tenant identity directory across every workspace, role assignment, MFA posture, and pending invitation.</p>' +
            '</div>' +
            '<a href="#/rbac" class="pill-btn">' + UI.icon('users', 14) + '<span>Manage RBAC Matrix</span></a>' +
          '</div>' +
        '</section>' +

        '<section class="grid-3">' +
          '<div class="metric-tile"><span class="caps-label">Total Identities</span><span class="metric-value tabular">' + allUsers.length + '</span><span class="body-sm">' + activeCount + ' active across ' + st.tenants.length + ' workspaces</span></div>' +
          '<div class="metric-tile"><span class="caps-label">MFA Verified</span><span class="metric-value tabular">' + mfaCount + ' / ' + allUsers.length + '</span><span class="body-sm">Hardware key &amp; TOTP coverage</span></div>' +
          '<div class="metric-tile"><span class="caps-label">Pending Invites</span><span class="metric-value tabular">' + invitedCount + '</span><span class="body-sm">Awaiting SSO acceptance</span></div>' +
        '</section>' +

        '<section class="surface surface-paper stack-md">' +
          '<div class="toolbar-row">' +
            '<div class="toolbar-filters">' +
              '<div class="search-box">' +
                '<span class="search-box__icon">' + UI.icon('search', 15) + '</span>' +
                '<input id="users-search" class="pill-input" type="search" placeholder="Search users, emails, roles..." value="' + UI.esc(viewState.search) + '" />' +
              '</div>' +
              '<select id="users-tenant-filter" class="select-input select-input--sm" aria-label="Filter by workspace">' +
                '<option value="all"' + (viewState.tenant === 'all' ? ' selected' : '') + '>All Workspaces</option>' +
                st.tenants.map(function (t) {
                  return '<option value="' + UI.esc(t.id) + '"' + (viewState.tenant === t.id ? ' selected' : '') + '>' + UI.esc(t.name) + '</option>';
                }).join('') +
              '</select>' +
              '<select id="users-status-filter" class="select-input select-input--sm" aria-label="Filter by status">' +
                '<option value="all"' + (viewState.status === 'all' ? ' selected' : '') + '>All Statuses</option>' +
                '<option value="Active"' + (viewState.status === 'Active' ? ' selected' : '') + '>Active</option>' +
                '<option value="Invited"' + (viewState.status === 'Invited' ? ' selected' : '') + '>Invited</option>' +
                '<option value="Suspended"' + (viewState.status === 'Suspended' ? ' selected' : '') + '>Suspended</option>' +
              '</select>' +
            '</div>' +
            '<div class="segmented" role="group" aria-label="Display layout">' +
              '<button type="button" class="segmented__tab' + (effective === 'table' ? ' is-active' : '') + '" data-users-mode="table">' + UI.icon('table', 13) + '<span>Table</span></button>' +
              '<button type="button" class="segmented__tab' + (effective === 'cards' ? ' is-active' : '') + '" data-users-mode="cards">' + UI.icon('grid', 13) + '<span>Cards</span></button>' +
            '</div>' +
          '</div>' +
          (filtered.length
            ? (effective === 'table' ? tableHtml : cardsHtml)
            : '<div class="empty-state"><p class="body-muted">No users match your current filters.</p></div>') +
        '</section>' +
      '</div>';

    container.querySelectorAll('[data-users-mode]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        viewState.mode = btn.getAttribute('data-users-mode');
        renderUsers(container);
      });
    });

    container.querySelectorAll('[data-user-open-tenant]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var tid = btn.getAttribute('data-user-open-tenant');
        var sw = Store.switchTenant(tid);
        global.LoamApp.navigate('rbac');
        if (sw) UI.toast('Switched workspace to ' + sw.name, 'chartreuse');
      });
    });

    var search = container.querySelector('#users-search');
    if (search) {
      search.addEventListener('input', function () {
        viewState.search = search.value;
        var pos = search.selectionStart || viewState.search.length;
        renderUsers(container);
        var next = container.querySelector('#users-search');
        if (next) { next.focus(); try { next.setSelectionRange(pos, pos); } catch (e) {} }
      });
    }

    var tenantSel = container.querySelector('#users-tenant-filter');
    if (tenantSel) tenantSel.addEventListener('change', function () { viewState.tenant = tenantSel.value; renderUsers(container); });

    var statusSel = container.querySelector('#users-status-filter');
    if (statusSel) statusSel.addEventListener('change', function () { viewState.status = statusSel.value; renderUsers(container); });
  }

  global.LOAM_VIEWS = global.LOAM_VIEWS || {};
  global.LOAM_VIEWS.users = renderUsers;
})(typeof window !== 'undefined' ? window : globalThis);
