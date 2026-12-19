/* Keyline Auth — Users & Memberships, Sign-In Gate / Sessions, and Platform Operators views. */
(function (root) {
  'use strict';

  var lastGateResult = null;
  var simSelection = {
    user_id: 'usr-priya',
    application_id: 'app-crm',
    tenant_id: '',
    client_id: 'platform-crm-console',
    method: 'password',
    pwOk: true,
  };

  function renderUsers(state, searchQuery) {
    var ui = root.AuthUI;
    var rules = root.AuthRules;
    var q = String(searchQuery || '').toLowerCase().trim();
    var rows = state.users.filter(function (u) {
      if (!q) return true;
      return ((u.display_name || '') + ' ' + (u.email_normalized || '') + ' ' + (u.username || '')).toLowerCase().indexOf(q) !== -1;
    });

    var headers = [
      { label: 'User' },
      { label: 'MFA / Passkeys' },
      { label: 'Memberships' },
      { label: 'Effective Policy' },
      { label: 'Lockout' },
      { label: 'Status' },
      { label: 'Actions' },
    ];

    var body = ui.renderDataCollection(
      'users',
      headers,
      rows,
      function (u) {
        var mems = state.tenant_memberships.filter(function (m) { return m.auth_user_id === u.user_id && m.status !== 'revoked'; });
        var eff = rules.computeEffectivePolicy(state, u.user_id);
        var hasMfa = rules.userHasMfa(state, u.user_id);
        var lockUntil = rules.isLocked(state, u.user_id);
        var ss = state.user_signin_states.find(function (x) { return x.user_id === u.user_id; });
        return '<tr>' +
          '<td><div class="ka-cell-primary">' + ui.esc(u.display_name) + '</div><div class="ka-cell-sub mono">' + ui.esc(u.email_normalized || 'erased') + ' · v' + u.version + '</div></td>' +
          '<td>' + (hasMfa ? ui.statusText('ok', 'Enrolled') : ui.statusText('muted', 'None')) + '</td>' +
          '<td class="mono text-sm">' + (mems.length ? mems.map(function (m) { return ui.tenantName(state, m.tenant_id); }).join(', ') : (rules.hasPlatformRole(state, u.user_id) ? 'Platform Operator' : '—')) + '</td>' +
          '<td class="mono text-sm">min ' + eff.password_min_length + ' · lock ' + eff.lockout_threshold + (eff.mfa_required ? ' · MFA' : '') + '</td>' +
          '<td class="mono text-sm">' + (lockUntil ? ui.statusText('locked', 'Locked') : (ss && ss.failed_count ? ss.failed_count + ' fails' : 'Clear')) + '</td>' +
          '<td>' + ui.statusText(u.status) + '</td>' +
          '<td><div class="ka-row-actions">' +
            (lockUntil ? '<button type="button" class="ka-btn ka-btn-sm" data-usr-unlock="' + ui.esc(u.user_id) + '">Unlock</button>' : '') +
            (u.status === 'active' ? '<button type="button" class="ka-btn ka-btn-sm" data-usr-status="' + ui.esc(u.user_id) + ':suspended">Suspend</button>' : '') +
            (u.status === 'suspended' ? '<button type="button" class="ka-btn ka-btn-sm" data-usr-status="' + ui.esc(u.user_id) + ':active">Reactivate</button>' : '') +
            (u.status !== 'deleted' ? '<button type="button" class="ka-btn ka-btn-sm ka-btn-danger" data-usr-erase="' + ui.esc(u.user_id) + '">Erase PII</button>' : '') +
          '</div></td>' +
        '</tr>';
      },
      function (u) {
        var eff = rules.computeEffectivePolicy(state, u.user_id);
        var hasMfa = rules.userHasMfa(state, u.user_id);
        var lockUntil = rules.isLocked(state, u.user_id);
        return '<div class="ka-item-card">' +
          '<div class="ka-item-card-head"><div><div class="ka-cell-primary">' + ui.esc(u.display_name) + '</div><div class="ka-meta-line mono">' + ui.esc(u.email_normalized || 'erased') + '</div></div>' + ui.statusText(u.status) + '</div>' +
          '<div class="ka-meta-line">' + (hasMfa ? 'MFA enrolled' : 'No MFA') + ' · min pw ' + eff.password_min_length + (eff.mfa_required ? ' · MFA required' : '') + (lockUntil ? ' · Locked' : '') + '</div>' +
          '<div class="ka-row-actions">' +
            (lockUntil ? '<button type="button" class="ka-btn ka-btn-sm" data-usr-unlock="' + ui.esc(u.user_id) + '">Unlock</button>' : '') +
            (u.status === 'active' ? '<button type="button" class="ka-btn ka-btn-sm" data-usr-status="' + ui.esc(u.user_id) + ':suspended">Suspend</button>' : '') +
            (u.status === 'suspended' ? '<button type="button" class="ka-btn ka-btn-sm" data-usr-status="' + ui.esc(u.user_id) + ':active">Reactivate</button>' : '') +
            (u.status !== 'deleted' ? '<button type="button" class="ka-btn ka-btn-sm ka-btn-danger" data-usr-erase="' + ui.esc(u.user_id) + '">Erase</button>' : '') +
          '</div>' +
        '</div>';
      },
      'No users match.'
    );

    return (
      '<div class="ka-page-head">' +
        '<div>' +
          '<h1 class="ka-page-title">Users & Tenant Memberships</h1>' +
          '<p class="ka-page-sub">Global identities (one per email) with strictest effective policy computed across all active memberships and platform roles.</p>' +
        '</div>' +
        '<div class="ka-page-actions">' +
          '<button type="button" class="ka-btn ka-btn-primary" data-open-modal="new-user">New User</button>' +
        '</div>' +
      '</div>' +
      '<section class="ka-surface">' +
        '<div class="ka-surface-head" style="display:block;">' + ui.dataViewToolbar('users', rows.length + ' global identities') + '</div>' +
        body +
      '</section>' +
      '<section class="ka-surface">' +
        '<div class="ka-surface-head"><h2 class="ka-surface-title">Tenant Memberships (Sign-In Gate Only — No RBAC Roles)</h2></div>' +
        '<div class="ka-table-wrap"><table class="ka-table"><thead><tr><th>User</th><th>Application</th><th>Tenant</th><th>Source</th><th>Status</th><th>Action</th></tr></thead><tbody>' +
        state.tenant_memberships.map(function (m) {
          return '<tr>' +
            '<td class="ka-cell-primary">' + ui.esc(ui.userLabel(state, m.auth_user_id)) + '</td>' +
            '<td>' + ui.esc(ui.appName(state, m.application_id)) + '</td>' +
            '<td>' + ui.esc(ui.tenantName(state, m.tenant_id)) + (m.is_default ? ' · default' : '') + '</td>' +
            '<td class="mono muted">' + ui.esc(m.source) + '</td>' +
            '<td>' + ui.statusText(m.status) + '</td>' +
            '<td><div class="ka-row-actions">' +
              (m.status === 'active' ? '<button type="button" class="ka-btn ka-btn-sm ka-btn-danger" data-mem-status="' + ui.esc(m.membership_id) + ':suspended">Suspend</button>' : '') +
              (m.status === 'suspended' ? '<button type="button" class="ka-btn ka-btn-sm" data-mem-status="' + ui.esc(m.membership_id) + ':active">Activate</button>' : '') +
            '</div></td>' +
          '</tr>';
        }).join('') +
        '</tbody></table></div>' +
      '</section>'
    );
  }

  function renderSignIn(state) {
    var ui = root.AuthUI;
    var userOpts = state.users.filter(function (u) { return u.status !== 'deleted'; }).map(function (u) {
      return '<option value="' + ui.esc(u.user_id) + '"' + (simSelection.user_id === u.user_id ? ' selected' : '') + '>' + ui.esc(u.display_name) + ' (' + ui.esc(u.email_normalized) + ')</option>';
    }).join('');
    var appOpts = state.applications.map(function (a) {
      return '<option value="' + ui.esc(a.application_id) + '"' + (simSelection.application_id === a.application_id ? ' selected' : '') + '>' + ui.esc(a.application_name) + ' [' + a.application_kind + ']</option>';
    }).join('');
    var tenOpts = '<option value=""' + (!simSelection.tenant_id ? ' selected' : '') + '>NULL (required for platform apps)</option>' + state.tenants.map(function (t) {
      return '<option value="' + ui.esc(t.tenant_id) + '"' + (simSelection.tenant_id === t.tenant_id ? ' selected' : '') + '>' + ui.esc(t.tenant_name) + ' [' + t.status + ']</option>';
    }).join('');
    var cliOpts = state.oauth_clients.map(function (c) {
      return '<option value="' + ui.esc(c.client_id) + '"' + (simSelection.client_id === c.client_id ? ' selected' : '') + '>' + ui.esc(c.client_id) + ' (' + c.client_profile + ')</option>';
    }).join('');

    var resBanner = '';
    if (lastGateResult) {
      resBanner = lastGateResult.succeeded
        ? '<div class="ka-alert ka-alert-ok"><strong>ALLOWED</strong> — Created <span class="mono">auth_sessions</span> + linked <span class="mono">oidc_artifacts</span> Session row. MFA required: ' + lastGateResult.gate.mfa_required + ', enrolled: ' + lastGateResult.gate.mfa_enrolled + '.</div>'
        : '<div class="ka-alert ka-alert-danger"><strong>DENIED (' + ui.esc(lastGateResult.failure_reason) + ')</strong> — Logged to <span class="mono">login_attempts</span>. MFA required: ' + lastGateResult.gate.mfa_required + ', enrolled: ' + lastGateResult.gate.mfa_enrolled + '.</div>';
    }

    var activeSessions = state.auth_sessions.filter(function (s) { return !s.revoked_at; });
    return (
      '<div class="ka-page-head">' +
        '<div>' +
          '<h1 class="ka-page-title">Sign-In Gate & Active Sessions</h1>' +
          '<p class="ka-page-sub">Test <span class="mono">fn_user_access</span>, trigger automatic lockout via <span class="mono">login_attempts</span>, and revoke linked OIDC sessions.</p>' +
        '</div>' +
      '</div>' +
      '<section class="ka-surface">' +
        '<div class="ka-surface-head"><h2 class="ka-surface-title">End-to-End Sign-In Gate Simulator</h2></div>' +
        '<div class="ka-surface-body" style="display:flex;flex-direction:column;gap:14px;">' +
          resBanner +
          '<div class="ka-form-grid">' +
            '<label class="ka-field"><span class="ka-label">User</span><select class="ka-select" id="sim-user" style="max-width:none;">' + userOpts + '</select></label>' +
            '<label class="ka-field"><span class="ka-label">Application</span><select class="ka-select" id="sim-app" style="max-width:none;">' + appOpts + '</select></label>' +
            '<label class="ka-field"><span class="ka-label">Tenant (NULL for platform)</span><select class="ka-select" id="sim-ten" style="max-width:none;">' + tenOpts + '</select></label>' +
            '<label class="ka-field"><span class="ka-label">OAuth Client</span><select class="ka-select" id="sim-cli" style="max-width:none;">' + cliOpts + '</select></label>' +
            '<label class="ka-field"><span class="ka-label">Method</span><select class="ka-select" id="sim-method" style="max-width:none;"><option value="password"' + (simSelection.method === 'password' ? ' selected' : '') + '>password</option><option value="passkey"' + (simSelection.method === 'passkey' ? ' selected' : '') + '>passkey</option><option value="sso"' + (simSelection.method === 'sso' ? ' selected' : '') + '>sso</option><option value="email_otp"' + (simSelection.method === 'email_otp' ? ' selected' : '') + '>email_otp</option></select></label>' +
            '<label class="ka-field" style="justify-content:end;"><label class="ka-check"><input type="checkbox" id="sim-pwok"' + (simSelection.pwOk ? ' checked' : '') + ' /> Valid Password / Factor</label></label>' +
          '</div>' +
          '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
            '<button type="button" class="ka-btn ka-btn-primary" id="sim-run">Attempt Sign-In</button>' +
            '<button type="button" class="ka-btn" id="sim-bad-pw">Simulate Wrong Password</button>' +
          '</div>' +
        '</div>' +
      '</section>' +
      '<section class="ka-surface">' +
        '<div class="ka-surface-head"><h2 class="ka-surface-title">Active Sessions (' + activeSessions.length + ') & Linked OIDC Artifacts (' + state.oidc_artifacts.length + ')</h2></div>' +
        '<div class="ka-table-wrap"><table class="ka-table"><thead><tr><th>User / Device</th><th>Context</th><th>Client / OIDC UID</th><th>AMR</th><th>Action</th></tr></thead><tbody>' +
        (activeSessions.length
          ? activeSessions.map(function (s) {
              return '<tr>' +
                '<td><div class="ka-cell-primary">' + ui.esc(ui.userLabel(state, s.user_id)) + '</div><div class="ka-cell-sub">' + ui.esc(s.device_name) + ' · ' + ui.esc(s.ip_address) + '</div></td>' +
                '<td><div>' + ui.esc(ui.appName(state, s.application_id)) + '</div><div class="ka-cell-sub">' + ui.esc(ui.tenantName(state, s.tenant_id)) + '</div></td>' +
                '<td class="mono text-sm"><div>' + ui.esc(s.client_id) + '</div><div class="ka-cell-sub">' + ui.esc(s.oidc_session_uid || '—') + '</div></td>' +
                '<td class="mono text-sm">' + ui.esc((s.amr || []).join(', ')) + '</td>' +
                '<td><button type="button" class="ka-btn ka-btn-sm ka-btn-danger" data-ses-revoke="' + ui.esc(s.session_id) + '">Revoke</button></td>' +
              '</tr>';
            }).join('')
          : '<tr><td colspan="5" class="ka-empty">No active sessions.</td></tr>') +
        '</tbody></table></div>' +
      '</section>'
    );
  }

  function renderOperators(state) {
    var ui = root.AuthUI;
    var psp = state.platform_security_policy;
    return (
      '<div class="ka-page-head">' +
        '<div>' +
          '<h1 class="ka-page-title">Platform Operators & Policy</h1>' +
          '<p class="ka-page-sub">Controls access to platform-kind applications. The last active <span class="mono">platform_super_admin</span> cannot be removed.</p>' +
        '</div>' +
        '<div class="ka-page-actions">' +
          '<button type="button" class="ka-btn ka-btn-primary" data-open-modal="grant-op">Grant Operator Role</button>' +
        '</div>' +
      '</div>' +
      '<div class="ka-grid-2">' +
        '<section class="ka-surface">' +
          '<div class="ka-surface-head"><h2 class="ka-surface-title">Active Role Assignments</h2></div>' +
          '<div class="ka-table-wrap"><table class="ka-table"><thead><tr><th>Operator</th><th>Role</th><th>Expires</th><th>Action</th></tr></thead><tbody>' +
          state.platform_user_roles.map(function (pur) {
            var r = state.platform_roles.find(function (x) { return x.platform_role_id === pur.platform_role_id; });
            return '<tr>' +
              '<td><div class="ka-cell-primary">' + ui.esc(ui.userLabel(state, pur.user_id)) + '</div><div class="ka-cell-sub">' + ui.esc(pur.reason || '—') + '</div></td>' +
              '<td class="mono text-sm">' + ui.esc(r ? r.role_code : pur.platform_role_id) + '</td>' +
              '<td class="mono text-sm">' + ui.esc(pur.expires_at ? ui.shortDate(pur.expires_at) : 'Standing') + '</td>' +
              '<td><button type="button" class="ka-btn ka-btn-sm ka-btn-danger" data-op-revoke="' + ui.esc(pur.user_id) + ':' + ui.esc(pur.platform_role_id) + '">Revoke</button></td>' +
            '</tr>';
          }).join('') +
          '</tbody></table></div>' +
        '</section>' +
        '<section class="ka-surface">' +
          '<div class="ka-surface-head"><h2 class="ka-surface-title">Platform Security Policy (Singleton)</h2></div>' +
          '<div class="ka-surface-body">' +
            '<div class="ka-kv-list">' +
              '<div class="ka-kv-row"><span class="muted">MFA Required</span>' + ui.statusText(psp.mfa_required ? 'ok' : 'warn', psp.mfa_required ? 'Required' : 'Optional') + '</div>' +
              '<div class="ka-kv-row"><span class="muted">Allowed Methods</span><span class="mono">' + ui.esc(psp.allowed_login_methods.join(', ')) + '</span></div>' +
              '<div class="ka-kv-row"><span class="muted">Password Min / History</span><span class="mono">' + psp.password_min_length + ' chars / ' + psp.password_history_count + ' kept</span></div>' +
              '<div class="ka-kv-row"><span class="muted">Lockout</span><span class="mono">' + psp.lockout_threshold + ' attempts / ' + psp.lockout_minutes + ' min</span></div>' +
              '<div class="ka-kv-row"><span class="muted">Session Idle / Max</span><span class="mono">' + psp.session_idle_minutes + 'm / ' + psp.session_max_hours + 'h</span></div>' +
            '</div>' +
          '</div>' +
        '</section>' +
      '</div>' +
      '<section class="ka-surface">' +
        '<div class="ka-surface-head"><h2 class="ka-surface-title">Platform Permission Matrix (11 codes)</h2></div>' +
        '<div class="ka-table-wrap"><table class="ka-table"><thead><tr><th>Permission Code</th><th>Description</th><th>Super Admin</th><th>Tenant Operator</th></tr></thead><tbody>' +
        state.platform_permissions.map(function (p) {
          return '<tr>' +
            '<td class="mono ka-cell-primary">' + ui.esc(p.code) + '</td>' +
            '<td>' + ui.esc(p.desc) + '</td>' +
            '<td>' + (p.super ? ui.statusText('ok', 'Granted') : '—') + '</td>' +
            '<td>' + (p.ops ? ui.statusText('ok', 'Granted') : '—') + '</td>' +
          '</tr>';
        }).join('') +
        '</tbody></table></div>' +
      '</section>'
    );
  }

  function bindIdentityEvents(container, rerender) {
    var ui = root.AuthUI;
    var store = root.AuthStore;
    var state = store.getState();

    container.querySelectorAll('[data-usr-unlock]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        store.unlockUser(btn.getAttribute('data-usr-unlock'));
        ui.toast('User unlocked (failed_count reset).');
      });
    });

    container.querySelectorAll('[data-usr-status]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var parts = btn.getAttribute('data-usr-status').split(':');
        store.setUserStatus(parts[0], parts[1]);
        ui.toast('User status set to ' + parts[1]);
      });
    });

    container.querySelectorAll('[data-usr-erase]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        store.deleteUserErasure(btn.getAttribute('data-usr-erase'));
        ui.toast('User anonymized via fn_delete_user; sessions & memberships revoked.');
      });
    });

    container.querySelectorAll('[data-mem-status]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var parts = btn.getAttribute('data-mem-status').split(':');
        store.setMembershipStatus(parts[0], parts[1]);
        ui.toast('Membership updated to ' + parts[1] + (parts[1] === 'suspended' ? ' (tenant sessions revoked).' : '.'));
      });
    });

    var runBtn = container.querySelector('#sim-run');
    if (runBtn) {
      function syncSim() {
        simSelection.user_id = container.querySelector('#sim-user').value;
        simSelection.application_id = container.querySelector('#sim-app').value;
        simSelection.tenant_id = container.querySelector('#sim-ten').value;
        simSelection.client_id = container.querySelector('#sim-cli').value;
        simSelection.method = container.querySelector('#sim-method').value;
        simSelection.pwOk = container.querySelector('#sim-pwok').checked;
      }
      runBtn.addEventListener('click', function () {
        syncSim();
        lastGateResult = store.recordLoginAttempt(simSelection.user_id, simSelection.application_id, simSelection.tenant_id || null, simSelection.client_id, simSelection.method, simSelection.pwOk);
        rerender();
      });
      container.querySelector('#sim-bad-pw').addEventListener('click', function () {
        syncSim();
        lastGateResult = store.recordLoginAttempt(simSelection.user_id, simSelection.application_id, simSelection.tenant_id || null, simSelection.client_id, 'password', false);
        rerender();
      });
    }

    container.querySelectorAll('[data-ses-revoke]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var res = store.revokeSession(btn.getAttribute('data-ses-revoke'));
        if (res.ok) ui.toast('Revoked auth_session and ' + res.oidc_removed + ' linked oidc_artifacts row(s).');
      });
    });

    container.querySelectorAll('[data-op-revoke]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var parts = btn.getAttribute('data-op-revoke').split(':');
        var res = store.revokePlatformRole(parts[0], parts[1]);
        if (!res.ok) ui.toast(res.error, true);
        else ui.toast('Platform role revoked.');
      });
    });

    container.querySelectorAll('[data-open-modal="new-user"]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var tOpts = '<option value="">None (create global identity only)</option>' + state.tenants.map(function (t) {
          return '<option value="' + ui.esc(t.application_id) + ':' + ui.esc(t.tenant_id) + '">' + ui.esc(t.tenant_name) + ' (' + ui.esc(ui.appName(state, t.application_id)) + ')</option>';
        }).join('');
        ui.openModal({
          title: 'Create Global Identity',
          body:
            '<div id="nu-err"></div>' +
            '<div class="ka-form-grid">' +
              '<label class="ka-field full"><span class="ka-label">Display Name</span><input class="ka-input" id="nu-name" placeholder="Elena Morales" /></label>' +
              '<label class="ka-field full"><span class="ka-label">Normalized Email</span><input class="ka-input mono" id="nu-email" placeholder="elena.morales@example.org" /></label>' +
              '<label class="ka-field"><span class="ka-label">Username (optional)</span><input class="ka-input mono" id="nu-user" placeholder="elena.m" /></label>' +
              '<label class="ka-field"><span class="ka-label">Initial Tenant Membership</span><select class="ka-select" id="nu-ten" style="max-width:none;">' + tOpts + '</select></label>' +
              '<label class="ka-field full ka-check"><input type="checkbox" id="nu-ver" checked /> Mark email verified & activate immediately</label>' +
            '</div>',
          footer:
            '<button type="button" class="ka-btn" data-modal-close="1">Cancel</button>' +
            '<button type="button" class="ka-btn ka-btn-primary" id="nu-save">Create User</button>',
          onOpen: function (m) {
            m.querySelector('#nu-save').addEventListener('click', function () {
              var memVal = m.querySelector('#nu-ten').value;
              var parts = memVal ? memVal.split(':') : [null, null];
              var res = store.createUser({
                display_name: m.querySelector('#nu-name').value,
                email: m.querySelector('#nu-email').value,
                username: m.querySelector('#nu-user').value,
                application_id: parts[0],
                tenant_id: parts[1],
                verified: m.querySelector('#nu-ver').checked,
              });
              if (!res.ok) m.querySelector('#nu-err').innerHTML = '<div class="ka-alert ka-alert-danger">' + ui.esc(res.error) + '</div>';
              else { ui.closeModal(); ui.toast('Created user ' + res.user.email_normalized); }
            });
          },
        });
      });
    });

    container.querySelectorAll('[data-open-modal="grant-op"]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var uOpts = state.users.filter(function (u) { return u.status === 'active'; }).map(function (u) {
          return '<option value="' + ui.esc(u.user_id) + '">' + ui.esc(u.display_name) + '</option>';
        }).join('');
        var rOpts = state.platform_roles.map(function (r) {
          return '<option value="' + ui.esc(r.platform_role_id) + '">' + ui.esc(r.role_code) + '</option>';
        }).join('');
        ui.openModal({
          title: 'Grant Platform Operator Role',
          body:
            '<div id="go-err"></div>' +
            '<div class="ka-form-grid">' +
              '<label class="ka-field full"><span class="ka-label">User</span><select class="ka-select" id="go-usr" style="max-width:none;">' + uOpts + '</select></label>' +
              '<label class="ka-field"><span class="ka-label">Role</span><select class="ka-select" id="go-role" style="max-width:none;">' + rOpts + '</select></label>' +
              '<label class="ka-field"><span class="ka-label">JIT Expiry (days, optional)</span><input class="ka-input mono" id="go-days" type="number" min="1" max="365" placeholder="90" /></label>' +
              '<label class="ka-field full"><span class="ka-label">Reason</span><input class="ka-input" id="go-reason" placeholder="On-call incident support" /></label>' +
            '</div>',
          footer:
            '<button type="button" class="ka-btn" data-modal-close="1">Cancel</button>' +
            '<button type="button" class="ka-btn ka-btn-primary" id="go-save">Grant Role</button>',
          onOpen: function (m) {
            m.querySelector('#go-save').addEventListener('click', function () {
              var res = store.grantPlatformRole(
                m.querySelector('#go-usr').value,
                m.querySelector('#go-role').value,
                m.querySelector('#go-reason').value,
                m.querySelector('#go-days').value || null
              );
              if (!res.ok) m.querySelector('#go-err').innerHTML = '<div class="ka-alert ka-alert-danger">' + ui.esc(res.error) + '</div>';
              else { ui.closeModal(); ui.toast('Operator role granted.'); }
            });
          },
        });
      });
    });
  }

  root.AuthViewsIdentity = {
    renderUsers: renderUsers,
    renderSignIn: renderSignIn,
    renderOperators: renderOperators,
    bind: bindIdentityEvents,
  };
})(typeof window !== 'undefined' ? window : globalThis);
