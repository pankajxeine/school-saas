/* Keyline Auth — Overview, Applications, and Tenants / Domains / SSO / Policies views. */
(function (root) {
  'use strict';

  var tenantSubTab = 'list';

  function renderOverview(state) {
    var ui = root.AuthUI;
    var rules = root.AuthRules;
    var activeSessions = state.auth_sessions.filter(function (s) { return !s.revoked_at; }).length;
    var backlogRows = rules.computeReencryptionBacklog(state).reduce(function (sum, b) { return sum + b.row_count; }, 0);
    var activeApp = state.applications.find(function (a) { return a.application_id === state.activeApplicationId; }) || state.applications[0];
    var appTenants = state.tenants.filter(function (t) { return t.application_id === activeApp.application_id; });
    var appClients = state.oauth_clients.filter(function (c) { return c.application_id === activeApp.application_id; });
    var unpublished = state.outbox_event.filter(function (e) { return !e.published_at; }).length;

    var failed24 = state.login_attempts.filter(function (l) { return !l.succeeded; }).length;
    var okCount = state.login_attempts.filter(function (l) { return l.succeeded; }).length;

    return (
      '<div class="ka-page-head">' +
        '<div>' +
          '<h1 class="ka-page-title">Identity Server Overview</h1>' +
          '<p class="ka-page-sub">Central OAuth 2.0 / OIDC identity plane across applications, tenants, native/web/API clients, and global user identities.</p>' +
        '</div>' +
        '<div class="ka-page-actions">' +
          '<button type="button" class="ka-btn" data-go="/signin">Test Sign-In Gate</button>' +
          '<button type="button" class="ka-btn ka-btn-primary" data-go="/clients">Manage OAuth Clients</button>' +
        '</div>' +
      '</div>' +

      '<section class="ka-kpi-strip" aria-label="Key metrics">' +
        '<div class="ka-kpi-cell">' +
          '<div class="ka-kpi-label">Applications</div>' +
          '<div class="ka-kpi-value">' + state.applications.length + '</div>' +
          '<div class="ka-kpi-sub">' + state.applications.filter(function (a) { return a.application_kind === 'platform'; }).length + ' platform · ' + state.applications.filter(function (a) { return a.application_kind === 'tenant'; }).length + ' tenant</div>' +
        '</div>' +
        '<div class="ka-kpi-cell">' +
          '<div class="ka-kpi-label">Tenants</div>' +
          '<div class="ka-kpi-value">' + state.tenants.length + '</div>' +
          '<div class="ka-kpi-sub">' + state.tenants.filter(function (t) { return t.status === 'active'; }).length + ' active · ' + state.tenant_domains.filter(function (d) { return d.is_verified; }).length + ' verified domains</div>' +
        '</div>' +
        '<div class="ka-kpi-cell">' +
          '<div class="ka-kpi-label">OAuth Clients</div>' +
          '<div class="ka-kpi-value">' + state.oauth_clients.length + '</div>' +
          '<div class="ka-kpi-sub">' + activeSessions + ' live sessions · ' + state.resource_servers.length + ' APIs</div>' +
        '</div>' +
        '<div class="ka-kpi-cell">' +
          '<div class="ka-kpi-label">Key Rotation Backlog</div>' +
          '<div class="ka-kpi-value">' + backlogRows + '</div>' +
          '<div class="ka-kpi-sub">' + unpublished + ' outbox pending · ' + state.users.filter(function (u) { return u.status !== 'deleted'; }).length + ' users</div>' +
        '</div>' +
      '</section>' +

      '<section class="ka-surface">' +
        '<div class="ka-surface-head">' +
          '<h2 class="ka-surface-title">Active Application Context: ' + ui.esc(activeApp.application_name) + '</h2>' +
          '<div class="ka-meta-line">' + ui.esc(activeApp.application_code) + ' · ' + ui.esc(activeApp.application_kind) + ' · ' + ui.statusText(activeApp.status) + '</div>' +
        '</div>' +
        '<div class="ka-surface-body">' +
          '<div class="ka-topology">' +
            '<div class="ka-topo-node">' +
              '<div class="ka-topo-title">1. Application</div>' +
              '<div class="ka-topo-meta">' + ui.esc(activeApp.application_name) + '</div>' +
            '</div>' +
            '<div class="ka-topo-node">' +
              '<div class="ka-topo-title">' + (activeApp.application_kind === 'platform' ? '2. Platform Policy' : '2. Tenants (' + appTenants.length + ')') + '</div>' +
              '<div class="ka-topo-meta">' + (activeApp.application_kind === 'platform' ? 'No tenants allowed · Operators only' : appTenants.map(function (t) { return t.tenant_name; }).join(', ') || 'None yet') + '</div>' +
            '</div>' +
            '<div class="ka-topo-node">' +
              '<div class="ka-topo-title">3. Clients (' + appClients.length + ')</div>' +
              '<div class="ka-topo-meta">' + (appClients.map(function (c) { return c.client_profile; }).join(' · ') || 'None configured') + '</div>' +
            '</div>' +
            '<div class="ka-topo-node">' +
              '<div class="ka-topo-title">4. Access Gate</div>' +
              '<div class="ka-topo-meta">fn_user_access · Scopes carried in JWT/opaque tokens</div>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</section>' +

      '<div class="ka-grid-overview">' +
        '<section class="ka-surface">' +
          '<div class="ka-surface-head">' +
            '<h2 class="ka-surface-title">Recent Sign-In Attempts</h2>' +
            '<span class="ka-meta-line num">' + okCount + ' succeeded · ' + failed24 + ' blocked</span>' +
          '</div>' +
          '<div class="ka-table-wrap">' +
            '<table class="ka-table ka-table-compact">' +
              '<thead><tr><th>Email</th><th>Method</th><th>Result</th><th>Time</th></tr></thead>' +
              '<tbody>' + state.login_attempts.slice(0, 5).map(function (l) {
                return '<tr>' +
                  '<td><div class="ka-cell-primary">' + ui.esc(l.email_normalized || 'unknown') + '</div><div class="ka-cell-sub mono">' + ui.esc(l.client_id || '—') + '</div></td>' +
                  '<td class="mono nowrap">' + ui.esc(l.method) + '</td>' +
                  '<td class="nowrap">' + (l.succeeded ? ui.statusText('succeeded', 'Allowed') : ui.statusText(l.failure_reason, l.failure_reason)) + '</td>' +
                  '<td class="mono muted nowrap">' + ui.esc(ui.shortDateTime(l.created_at).slice(5)) + '</td>' +
                '</tr>';
              }).join('') + '</tbody>' +
            '</table>' +
          '</div>' +
        '</section>' +

        '<section class="ka-surface">' +
          '<div class="ka-surface-head">' +
            '<h2 class="ka-surface-title">Security Activity Feed</h2>' +
            '<button type="button" class="ka-btn ka-btn-sm" data-go="/events">View All Logs</button>' +
          '</div>' +
          '<div class="ka-surface-body">' +
            '<div class="ka-kv-list">' +
              state.security_event.slice(0, 5).map(function (ev) {
                return '<div class="ka-kv-row">' +
                  '<div><div class="ka-cell-primary mono" style="font-size:12.5px;">' + ui.esc(ev.event_type) + '</div>' +
                  '<div class="ka-cell-sub">' + ui.esc(ui.userLabel(state, ev.user_id)) + ' · ' + ui.esc(ev.details) + '</div></div>' +
                  '<span class="mono muted text-xs nowrap">' + ui.shortDate(ev.occurred_at) + '</span>' +
                '</div>';
              }).join('') +
            '</div>' +
          '</div>' +
        '</section>' +
      '</div>'
    );
  }

  function renderApplications(state, searchQuery) {
    var ui = root.AuthUI;
    var q = String(searchQuery || '').toLowerCase().trim();
    var rows = state.applications.filter(function (a) {
      if (!q) return true;
      return (a.application_name + ' ' + a.application_code + ' ' + a.application_kind).toLowerCase().indexOf(q) !== -1;
    });

    var headers = [
      { label: 'Application' },
      { label: 'Kind' },
      { label: 'Base Domain' },
      { label: 'Tenants', num: true },
      { label: 'Clients', num: true },
      { label: 'Status' },
      { label: 'Actions' },
    ];

    var body = ui.renderDataCollection(
      'applications',
      headers,
      rows,
      function (a) {
        var tCount = state.tenants.filter(function (t) { return t.application_id === a.application_id; }).length;
        var cCount = state.oauth_clients.filter(function (c) { return c.application_id === a.application_id; }).length;
        return '<tr>' +
          '<td><div class="ka-cell-primary">' + ui.esc(a.application_name) + '</div><div class="ka-cell-sub mono">' + ui.esc(a.application_code) + '</div></td>' +
          '<td>' + ui.esc(a.application_kind === 'platform' ? 'Platform (no tenants)' : 'Tenant') + '</td>' +
          '<td class="mono muted">' + ui.esc(a.base_domain || '—') + '</td>' +
          '<td class="num-col">' + (a.application_kind === 'platform' ? '—' : tCount) + '</td>' +
          '<td class="num-col">' + cCount + '</td>' +
          '<td>' + ui.statusText(a.status) + '</td>' +
          '<td><div class="ka-row-actions">' +
            '<button type="button" class="ka-btn ka-btn-sm" data-app-focus="' + ui.esc(a.application_id) + '">Set Context</button>' +
            (a.status === 'active'
              ? '<button type="button" class="ka-btn ka-btn-sm ka-btn-danger" data-app-status="' + ui.esc(a.application_id) + ':suspended">Suspend</button>'
              : '<button type="button" class="ka-btn ka-btn-sm" data-app-status="' + ui.esc(a.application_id) + ':active">Activate</button>') +
          '</div></td>' +
        '</tr>';
      },
      function (a) {
        var tCount = state.tenants.filter(function (t) { return t.application_id === a.application_id; }).length;
        var cCount = state.oauth_clients.filter(function (c) { return c.application_id === a.application_id; }).length;
        return '<div class="ka-item-card">' +
          '<div class="ka-item-card-head"><div><div class="ka-cell-primary">' + ui.esc(a.application_name) + '</div><div class="ka-meta-line mono">' + ui.esc(a.application_code) + '</div></div>' + ui.statusText(a.status) + '</div>' +
          '<div class="ka-meta-line">' + ui.esc(a.application_kind) + ' · ' + (a.application_kind === 'platform' ? 'No tenants' : tCount + ' tenants') + ' · ' + cCount + ' clients</div>' +
          '<div class="ka-meta-line mono">' + ui.esc(a.base_domain || 'No base domain') + '</div>' +
          '<div class="ka-row-actions">' +
            '<button type="button" class="ka-btn ka-btn-sm" data-app-focus="' + ui.esc(a.application_id) + '">Set Context</button>' +
            (a.status === 'active'
              ? '<button type="button" class="ka-btn ka-btn-sm ka-btn-danger" data-app-status="' + ui.esc(a.application_id) + ':suspended">Suspend</button>'
              : '<button type="button" class="ka-btn ka-btn-sm" data-app-status="' + ui.esc(a.application_id) + ':active">Activate</button>') +
          '</div>' +
        '</div>';
      },
      'No applications found.'
    );

    return (
      '<div class="ka-page-head">' +
        '<div>' +
          '<h1 class="ka-page-title">Applications</h1>' +
          '<p class="ka-page-sub">Every tenant belongs to one tenant-kind application. Platform applications have zero tenants and admit only platform operators.</p>' +
        '</div>' +
        '<div class="ka-page-actions">' +
          '<button type="button" class="ka-btn ka-btn-primary" data-open-modal="new-app">New Application</button>' +
        '</div>' +
      '</div>' +
      '<section class="ka-surface">' +
        '<div class="ka-surface-head" style="display:block;">' + ui.dataViewToolbar('applications', rows.length + ' registered applications') + '</div>' +
        body +
      '</section>'
    );
  }

  function renderTenants(state, searchQuery) {
    var ui = root.AuthUI;
    var q = String(searchQuery || '').toLowerCase().trim();
    var appFilter = state.activeApplicationId;
    var activeApp = state.applications.find(function (a) { return a.application_id === appFilter; });
    var isPlatform = activeApp && activeApp.application_kind === 'platform';

    var tenants = state.tenants.filter(function (t) {
      if (activeApp && !isPlatform && t.application_id !== activeApp.application_id) return false;
      if (q && (t.tenant_name + ' ' + t.tenant_code + ' ' + t.tenant_slug).toLowerCase().indexOf(q) === -1) return false;
      return true;
    });

    var tabs =
      '<div class="ka-seg" role="tablist" aria-label="Tenant sections">' +
        '<button type="button" class="ka-seg-btn' + (tenantSubTab === 'list' ? ' is-active' : '') + '" data-ten-tab="list">Workspaces</button>' +
        '<button type="button" class="ka-seg-btn' + (tenantSubTab === 'domains' ? ' is-active' : '') + '" data-ten-tab="domains">Domains</button>' +
        '<button type="button" class="ka-seg-btn' + (tenantSubTab === 'sso' ? ' is-active' : '') + '" data-ten-tab="sso">SSO Connections</button>' +
        '<button type="button" class="ka-seg-btn' + (tenantSubTab === 'policies' ? ' is-active' : '') + '" data-ten-tab="policies">Security Policies</button>' +
      '</div>';

    var notice = isPlatform
      ? '<div class="ka-alert ka-alert-warn">Active application <strong>' + ui.esc(activeApp.application_name) + '</strong> is a <strong>platform</strong> application. Database trigger <span class="mono">tg_tenant_application_kind</span> prohibits attaching tenants. Showing all workspaces across tenant applications below.</div>'
      : '';

    var content = '';
    if (tenantSubTab === 'list') {
      var headers = [
        { label: 'Tenant' },
        { label: 'Application' },
        { label: 'Slug / CRM ID' },
        { label: 'Version', num: true },
        { label: 'Status' },
        { label: 'Actions' },
      ];
      content =
        '<div class="ka-surface-head" style="display:block;">' + ui.dataViewToolbar('tenants', tenants.length + ' customer workspaces') + '</div>' +
        ui.renderDataCollection(
          'tenants',
          headers,
          tenants,
          function (t) {
            return '<tr>' +
              '<td><div class="ka-cell-primary">' + ui.esc(t.tenant_name) + '</div><div class="ka-cell-sub mono">' + ui.esc(t.tenant_code) + '</div></td>' +
              '<td>' + ui.esc(ui.appName(state, t.application_id)) + '</td>' +
              '<td class="mono muted">' + ui.esc(t.tenant_slug) + ' · ' + ui.esc(t.crm_tenant_id || '—') + '</td>' +
              '<td class="num-col mono">v' + t.source_version + '</td>' +
              '<td>' + ui.statusText(t.status) + '</td>' +
              '<td><div class="ka-row-actions">' +
                (t.status === 'active'
                  ? '<button type="button" class="ka-btn ka-btn-sm ka-btn-danger" data-ten-status="' + ui.esc(t.tenant_id) + ':suspended">Suspend</button>'
                  : '<button type="button" class="ka-btn ka-btn-sm" data-ten-status="' + ui.esc(t.tenant_id) + ':active">Reactivate</button>') +
                '<button type="button" class="ka-btn ka-btn-sm" data-ten-policy="' + ui.esc(t.tenant_id) + '">Policy</button>' +
              '</div></td>' +
            '</tr>';
          },
          function (t) {
            return '<div class="ka-item-card">' +
              '<div class="ka-item-card-head"><div><div class="ka-cell-primary">' + ui.esc(t.tenant_name) + '</div><div class="ka-meta-line mono">' + ui.esc(t.tenant_code) + '</div></div>' + ui.statusText(t.status) + '</div>' +
              '<div class="ka-meta-line">' + ui.esc(ui.appName(state, t.application_id)) + ' · v' + t.source_version + '</div>' +
              '<div class="ka-row-actions">' +
                (t.status === 'active'
                  ? '<button type="button" class="ka-btn ka-btn-sm ka-btn-danger" data-ten-status="' + ui.esc(t.tenant_id) + ':suspended">Suspend</button>'
                  : '<button type="button" class="ka-btn ka-btn-sm" data-ten-status="' + ui.esc(t.tenant_id) + ':active">Reactivate</button>') +
                '<button type="button" class="ka-btn ka-btn-sm" data-ten-policy="' + ui.esc(t.tenant_id) + '">Policy</button>' +
              '</div>' +
            '</div>';
          },
          'No tenants under this application.'
        );
    } else if (tenantSubTab === 'domains') {
      var doms = state.tenant_domains.filter(function (d) {
        return isPlatform || !activeApp || d.application_id === activeApp.application_id;
      });
      content =
        '<div class="ka-surface-head"><h2 class="ka-surface-title">Tenant Hostnames & DNS Verification</h2>' +
          '<button type="button" class="ka-btn ka-btn-sm ka-btn-primary" data-open-modal="new-domain">Add Domain</button>' +
        '</div>' +
        '<div class="ka-table-wrap"><table class="ka-table"><thead><tr><th>Hostname</th><th>Tenant</th><th>Type</th><th>Verification</th><th>Primary</th><th>Actions</th></tr></thead><tbody>' +
        doms.map(function (d) {
          return '<tr>' +
            '<td class="mono ka-cell-primary">' + ui.esc(d.hostname) + '</td>' +
            '<td>' + ui.esc(ui.tenantName(state, d.tenant_id)) + '</td>' +
            '<td>' + ui.esc(d.domain_type) + '</td>' +
            '<td>' + (d.is_verified ? ui.statusText('verified', 'Verified') : ui.statusText('unverified', 'Pending DNS TXT')) + '</td>' +
            '<td>' + (d.is_primary ? 'Primary' : '—') + '</td>' +
            '<td><div class="ka-row-actions">' +
              (!d.is_verified ? '<button type="button" class="ka-btn ka-btn-sm" data-dom-verify="' + ui.esc(d.tenant_domain_id) + '">Verify DNS</button>' : '') +
              (!d.is_primary ? '<button type="button" class="ka-btn ka-btn-sm" data-dom-primary="' + ui.esc(d.tenant_domain_id) + '">Set Primary</button>' : '') +
            '</div></td>' +
          '</tr>';
        }).join('') +
        '</tbody></table></div>';
    } else if (tenantSubTab === 'sso') {
      content =
        '<div class="ka-surface-head"><h2 class="ka-surface-title">Upstream SSO Connections & Home-Realm Domains</h2></div>' +
        '<div class="ka-table-wrap"><table class="ka-table"><thead><tr><th>Display Name</th><th>Tenant</th><th>Protocol / Issuer</th><th>Email Domains</th><th>Key ID</th><th>Status</th></tr></thead><tbody>' +
        state.tenant_sso_connections.map(function (s) {
          return '<tr>' +
            '<td><div class="ka-cell-primary">' + ui.esc(s.display_name) + '</div><div class="ka-cell-sub mono">' + ui.esc(s.provider_code) + '</div></td>' +
            '<td>' + ui.esc(ui.tenantName(state, s.tenant_id)) + '</td>' +
            '<td class="mono text-sm">' + ui.esc(s.protocol.toUpperCase()) + ' · ' + ui.esc(s.issuer) + '</td>' +
            '<td class="mono text-sm">' + ui.esc((s.email_domains || []).join(', ')) + '</td>' +
            '<td class="mono">' + ui.esc(s.encryption_key_id || '—') + '</td>' +
            '<td>' + ui.statusText(s.enabled ? 'active' : 'inactive', s.enabled ? 'Enabled' : 'Disabled') + '</td>' +
          '</tr>';
        }).join('') +
        '</tbody></table></div>';
    } else {
      content =
        '<div class="ka-surface-head"><h2 class="ka-surface-title">Per-Tenant Security Policies</h2><span class="ka-meta-line">Effective user credential rules use the strictest policy across active memberships</span></div>' +
        '<div class="ka-table-wrap"><table class="ka-table"><thead><tr><th>Tenant</th><th>MFA</th><th>Methods</th><th class="num-col">Min Pw</th><th class="num-col">History</th><th class="num-col">Lockout</th><th>Session</th><th>Action</th></tr></thead><tbody>' +
        tenants.map(function (t) {
          var p = state.tenant_security_policies.find(function (x) { return x.tenant_id === t.tenant_id; });
          if (!p) return '';
          return '<tr>' +
            '<td class="ka-cell-primary">' + ui.esc(t.tenant_name) + '</td>' +
            '<td>' + (p.mfa_required ? ui.statusText('warn', 'Required') : ui.statusText('muted', 'Optional')) + '</td>' +
            '<td class="mono text-sm">' + ui.esc(p.allowed_login_methods.join(', ')) + '</td>' +
            '<td class="num-col mono">' + p.password_min_length + '</td>' +
            '<td class="num-col mono">' + p.password_history_count + '</td>' +
            '<td class="num-col mono">' + p.lockout_threshold + ' / ' + p.lockout_minutes + 'm</td>' +
            '<td class="mono">' + p.session_idle_minutes + 'm idle / ' + p.session_max_hours + 'h max</td>' +
            '<td><button type="button" class="ka-btn ka-btn-sm" data-ten-policy="' + ui.esc(t.tenant_id) + '">Edit</button></td>' +
          '</tr>';
        }).join('') +
        '</tbody></table></div>';
    }

    return (
      '<div class="ka-page-head">' +
        '<div>' +
          '<h1 class="ka-page-title">Tenants, Domains & Policies</h1>' +
          '<p class="ka-page-sub">Each tenant belongs to one application, receives default security policy rows automatically, and triggers instant session revocation when suspended.</p>' +
        '</div>' +
        '<div class="ka-page-actions">' +
          '<button type="button" class="ka-btn ka-btn-primary" data-open-modal="new-tenant">New Tenant</button>' +
        '</div>' +
      '</div>' +
      notice +
      tabs +
      '<section class="ka-surface">' + content + '</section>'
    );
  }

  function bindOverviewEvents(container, rerender) {
    var ui = root.AuthUI;
    var store = root.AuthStore;
    var state = store.getState();

    container.querySelectorAll('[data-app-focus]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        store.setContext(btn.getAttribute('data-app-focus'));
        ui.toast('Switched active application context.');
      });
    });

    container.querySelectorAll('[data-app-status]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var parts = btn.getAttribute('data-app-status').split(':');
        var res = store.setApplicationStatus(parts[0], parts[1]);
        if (res.ok) ui.toast('Application ' + parts[1] + (res.revoked ? ' — revoked ' + res.revoked + ' sessions/tokens.' : '.'));
      });
    });

    container.querySelectorAll('[data-ten-tab]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        tenantSubTab = btn.getAttribute('data-ten-tab');
        rerender();
      });
    });

    container.querySelectorAll('[data-ten-status]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var parts = btn.getAttribute('data-ten-status').split(':');
        var res = store.setTenantStatus(parts[0], parts[1]);
        if (res.ok) ui.toast('Tenant status updated to ' + parts[1] + (parts[1] !== 'active' ? ' (member sessions revoked).' : '.'));
      });
    });

    container.querySelectorAll('[data-dom-verify]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var res = store.verifyDomain(btn.getAttribute('data-dom-verify'));
        if (res.ok) ui.toast('DNS TXT record verified.');
      });
    });

    container.querySelectorAll('[data-dom-primary]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var res = store.setPrimaryDomain(btn.getAttribute('data-dom-primary'));
        if (!res.ok) ui.toast(res.error, true);
        else ui.toast('Primary hostname updated.');
      });
    });

    container.querySelectorAll('[data-ten-policy]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var tid = btn.getAttribute('data-ten-policy');
        var ten = state.tenants.find(function (t) { return t.tenant_id === tid; });
        var pol = state.tenant_security_policies.find(function (p) { return p.tenant_id === tid; });
        if (!ten || !pol) return;
        ui.openModal({
          title: 'Security Policy · ' + ten.tenant_name,
          body:
            '<div id="pol-err"></div>' +
            '<div class="ka-form-grid">' +
              '<label class="ka-field full ka-check"><input type="checkbox" id="pol-mfa"' + (pol.mfa_required ? ' checked' : '') + ' /> Require MFA (TOTP or passkey) for all tenant sign-ins</label>' +
              '<div class="ka-field full"><span class="ka-label">Allowed Login Methods</span><div class="ka-check-row">' +
                ['password', 'sso', 'email_otp', 'passkey'].map(function (m) {
                  return '<label class="ka-check"><input type="checkbox" name="pol-method" value="' + m + '"' + (pol.allowed_login_methods.indexOf(m) !== -1 ? ' checked' : '') + ' /> ' + m + '</label>';
                }).join('') +
              '</div></div>' +
              '<label class="ka-field"><span class="ka-label">Password Min Length</span><input class="ka-input" id="pol-minlen" type="number" min="8" max="128" value="' + pol.password_min_length + '" /></label>' +
              '<label class="ka-field"><span class="ka-label">Password History Count</span><input class="ka-input" id="pol-hist" type="number" min="0" max="24" value="' + pol.password_history_count + '" /></label>' +
              '<label class="ka-field"><span class="ka-label">Lockout Threshold</span><input class="ka-input" id="pol-lock-n" type="number" min="3" max="20" value="' + pol.lockout_threshold + '" /></label>' +
              '<label class="ka-field"><span class="ka-label">Lockout Minutes</span><input class="ka-input" id="pol-lock-m" type="number" min="1" max="1440" value="' + pol.lockout_minutes + '" /></label>' +
              '<label class="ka-field"><span class="ka-label">Session Idle (min)</span><input class="ka-input" id="pol-idle" type="number" min="5" max="1440" value="' + pol.session_idle_minutes + '" /></label>' +
              '<label class="ka-field"><span class="ka-label">Session Max (hours)</span><input class="ka-input" id="pol-maxh" type="number" min="1" max="720" value="' + pol.session_max_hours + '" /></label>' +
            '</div>',
          footer:
            '<button type="button" class="ka-btn" data-modal-close="1">Cancel</button>' +
            '<button type="button" class="ka-btn ka-btn-primary" id="pol-save">Save Policy</button>',
          onOpen: function (m) {
            m.querySelector('#pol-save').addEventListener('click', function () {
              var methods = Array.from(m.querySelectorAll('input[name="pol-method"]:checked')).map(function (x) { return x.value; });
              var res = store.updateTenantPolicy(tid, {
                mfa_required: m.querySelector('#pol-mfa').checked,
                allowed_login_methods: methods,
                password_min_length: m.querySelector('#pol-minlen').value,
                password_history_count: m.querySelector('#pol-hist').value,
                lockout_threshold: m.querySelector('#pol-lock-n').value,
                lockout_minutes: m.querySelector('#pol-lock-m').value,
                session_idle_minutes: m.querySelector('#pol-idle').value,
                session_max_hours: m.querySelector('#pol-maxh').value,
              });
              if (!res.ok) {
                m.querySelector('#pol-err').innerHTML = '<div class="ka-alert ka-alert-danger">' + ui.esc(res.error) + '</div>';
              } else {
                ui.closeModal();
                ui.toast('Tenant security policy saved.');
              }
            });
          },
        });
      });
    });

    container.querySelectorAll('[data-open-modal="new-app"]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        ui.openModal({
          title: 'Register Application',
          body:
            '<div id="na-err"></div>' +
            '<div class="ka-form-grid">' +
              '<label class="ka-field"><span class="ka-label">Application Code</span><input class="ka-input mono" id="na-code" placeholder="billing_portal" /></label>' +
              '<label class="ka-field"><span class="ka-label">Application Kind</span><select class="ka-select" id="na-kind" style="max-width:none;"><option value="tenant">tenant (customer workspaces)</option><option value="platform">platform (operators only, no tenants)</option></select></label>' +
              '<label class="ka-field full"><span class="ka-label">Display Name</span><input class="ka-input" id="na-name" placeholder="Billing Portal" /></label>' +
              '<label class="ka-field full"><span class="ka-label">Base Domain</span><input class="ka-input mono" id="na-domain" placeholder="billing.example.com" /></label>' +
              '<label class="ka-field full"><span class="ka-label">Description</span><textarea class="ka-textarea" id="na-desc" placeholder="Product purpose..."></textarea></label>' +
            '</div>',
          footer:
            '<button type="button" class="ka-btn" data-modal-close="1">Cancel</button>' +
            '<button type="button" class="ka-btn ka-btn-primary" id="na-save">Create Application</button>',
          onOpen: function (m) {
            m.querySelector('#na-save').addEventListener('click', function () {
              var res = store.createApplication({
                application_code: m.querySelector('#na-code').value,
                application_kind: m.querySelector('#na-kind').value,
                application_name: m.querySelector('#na-name').value,
                base_domain: m.querySelector('#na-domain').value,
                description: m.querySelector('#na-desc').value,
              });
              if (!res.ok) m.querySelector('#na-err').innerHTML = '<div class="ka-alert ka-alert-danger">' + ui.esc(res.error) + '</div>';
              else { ui.closeModal(); ui.toast('Created application ' + res.application.application_code); }
            });
          },
        });
      });
    });

    container.querySelectorAll('[data-open-modal="new-tenant"]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var opts = state.applications.map(function (a) {
          return '<option value="' + ui.esc(a.application_id) + '"' + (a.application_id === state.activeApplicationId ? ' selected' : '') + '>' + ui.esc(a.application_name) + ' (' + a.application_kind + ')</option>';
        }).join('');
        ui.openModal({
          title: 'Create Tenant Workspace',
          body:
            '<div id="nt-err"></div>' +
            '<div class="ka-form-grid">' +
              '<label class="ka-field full"><span class="ka-label">Parent Application</span><select class="ka-select" id="nt-app" style="max-width:none;">' + opts + '</select><span class="ka-hint">Platform apps are rejected by tg_tenant_application_kind.</span></label>' +
              '<label class="ka-field full"><span class="ka-label">Tenant Name</span><input class="ka-input" id="nt-name" placeholder="Westside Prep Academy" /></label>' +
              '<label class="ka-field"><span class="ka-label">Tenant Code</span><input class="ka-input mono" id="nt-code" placeholder="westside_prep" /></label>' +
              '<label class="ka-field"><span class="ka-label">Tenant Slug</span><input class="ka-input mono" id="nt-slug" placeholder="westside-prep" /></label>' +
            '</div>',
          footer:
            '<button type="button" class="ka-btn" data-modal-close="1">Cancel</button>' +
            '<button type="button" class="ka-btn ka-btn-primary" id="nt-save">Create Tenant</button>',
          onOpen: function (m) {
            m.querySelector('#nt-save').addEventListener('click', function () {
              var res = store.createTenant({
                application_id: m.querySelector('#nt-app').value,
                tenant_name: m.querySelector('#nt-name').value,
                tenant_code: m.querySelector('#nt-code').value,
                tenant_slug: m.querySelector('#nt-slug').value,
              });
              if (!res.ok) m.querySelector('#nt-err').innerHTML = '<div class="ka-alert ka-alert-danger">' + ui.esc(res.error) + '</div>';
              else { ui.closeModal(); ui.toast('Created tenant ' + res.tenant.tenant_name + ' with default security policy.'); }
            });
          },
        });
      });
    });

    container.querySelectorAll('[data-open-modal="new-domain"]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var tOpts = state.tenants.map(function (t) {
          return '<option value="' + ui.esc(t.tenant_id) + '">' + ui.esc(t.tenant_name) + ' (' + ui.esc(ui.appName(state, t.application_id)) + ')</option>';
        }).join('');
        ui.openModal({
          title: 'Add Tenant Domain',
          body:
            '<div id="nd-err"></div>' +
            '<div class="ka-form-grid">' +
              '<label class="ka-field full"><span class="ka-label">Tenant</span><select class="ka-select" id="nd-ten" style="max-width:none;">' + tOpts + '</select></label>' +
              '<label class="ka-field"><span class="ka-label">Hostname</span><input class="ka-input mono" id="nd-host" placeholder="sso.academy.edu" /></label>' +
              '<label class="ka-field"><span class="ka-label">Domain Type</span><select class="ka-select" id="nd-type" style="max-width:none;"><option value="custom">custom (requires DNS TXT verify)</option><option value="platform">platform (pre-verified)</option></select></label>' +
            '</div>',
          footer:
            '<button type="button" class="ka-btn" data-modal-close="1">Cancel</button>' +
            '<button type="button" class="ka-btn ka-btn-primary" id="nd-save">Add Domain</button>',
          onOpen: function (m) {
            m.querySelector('#nd-save').addEventListener('click', function () {
              var res = store.addTenantDomain(m.querySelector('#nd-ten').value, m.querySelector('#nd-host').value, m.querySelector('#nd-type').value);
              if (!res.ok) m.querySelector('#nd-err').innerHTML = '<div class="ka-alert ka-alert-danger">' + ui.esc(res.error) + '</div>';
              else { ui.closeModal(); ui.toast('Added domain ' + res.domain.hostname); }
            });
          },
        });
      });
    });
  }

  root.AuthViewsOverview = {
    renderOverview: renderOverview,
    renderApplications: renderApplications,
    renderTenants: renderTenants,
    bind: bindOverviewEvents,
  };
})(typeof window !== 'undefined' ? window : globalThis);
