/* Keyline Auth — OAuth Clients (web, native, api) and Resource APIs / Scopes views. */
(function (root) {
  'use strict';

  var profileFilter = 'all';

  function renderClients(state, searchQuery) {
    var ui = root.AuthUI;
    var q = String(searchQuery || '').toLowerCase().trim();
    var filtered = state.oauth_clients.filter(function (c) {
      if (profileFilter !== 'all' && c.client_profile !== profileFilter) return false;
      if (q && (c.client_id + ' ' + c.client_name + ' ' + c.client_profile + ' ' + c.client_kind).toLowerCase().indexOf(q) === -1) return false;
      return true;
    });

    var filterBar =
      '<div class="ka-seg" role="tablist" aria-label="Filter by client profile">' +
        ['all', 'web', 'native', 'api'].map(function (p) {
          var label = p === 'all' ? 'All' : p.toUpperCase();
          return '<button type="button" class="ka-seg-btn' + (profileFilter === p ? ' is-active' : '') + '" data-cli-filter="' + p + '">' + label + '</button>';
        }).join('') +
      '</div>';

    var headers = [
      { label: 'Client' },
      { label: 'Profile / Kind' },
      { label: 'Scope (App / Tenant)' },
      { label: 'Auth Method / PKCE' },
      { label: 'Linked APIs', num: true },
      { label: 'Status' },
      { label: 'Actions' },
    ];

    var body = ui.renderDataCollection(
      'clients',
      headers,
      filtered,
      function (c) {
        var links = state.oauth_client_resources.filter(function (l) { return l.client_id === c.client_id; }).length;
        return '<tr>' +
          '<td><div class="ka-cell-primary">' + ui.esc(c.client_name) + '</div><div class="ka-cell-sub mono">' + ui.esc(c.client_id) + '</div></td>' +
          '<td class="mono nowrap">' + ui.esc(c.client_profile) + ' · ' + ui.esc(c.client_kind) + '</td>' +
          '<td><div>' + ui.esc(ui.appName(state, c.application_id)) + '</div><div class="ka-cell-sub">' + ui.esc(ui.tenantName(state, c.tenant_id)) + '</div></td>' +
          '<td class="mono text-sm nowrap">' + ui.esc(c.token_endpoint_auth_method) + (c.pkce_required ? ' · PKCE' : '') + '</td>' +
          '<td class="num-col">' + links + '</td>' +
          '<td>' + ui.statusText(c.status) + '</td>' +
          '<td><div class="ka-row-actions">' +
            '<button type="button" class="ka-btn ka-btn-sm" data-cli-inspect="' + ui.esc(c.client_id) + '">Inspect</button>' +
            (c.client_kind === 'confidential' && c.token_endpoint_auth_method !== 'private_key_jwt'
              ? '<button type="button" class="ka-btn ka-btn-sm" data-cli-rotate="' + ui.esc(c.client_id) + '">Rotate</button>'
              : '') +
            (c.status === 'active'
              ? '<button type="button" class="ka-btn ka-btn-sm ka-btn-danger" data-cli-status="' + ui.esc(c.client_id) + ':revoked">Revoke</button>'
              : '<button type="button" class="ka-btn ka-btn-sm" data-cli-status="' + ui.esc(c.client_id) + ':active">Restore</button>') +
          '</div></td>' +
        '</tr>';
      },
      function (c) {
        var links = state.oauth_client_resources.filter(function (l) { return l.client_id === c.client_id; }).length;
        return '<div class="ka-item-card">' +
          '<div class="ka-item-card-head"><div><div class="ka-cell-primary">' + ui.esc(c.client_name) + '</div><div class="ka-meta-line mono">' + ui.esc(c.client_id) + '</div></div>' + ui.statusText(c.status) + '</div>' +
          '<div class="ka-meta-line">' + ui.esc(c.client_profile.toUpperCase()) + ' · ' + ui.esc(c.client_kind) + ' · ' + ui.esc(c.token_endpoint_auth_method) + (c.pkce_required ? ' · PKCE' : '') + '</div>' +
          '<div class="ka-meta-line">' + ui.esc(ui.appName(state, c.application_id)) + ' / ' + ui.esc(ui.tenantName(state, c.tenant_id)) + ' · ' + links + ' ' + (links === 1 ? 'API' : 'APIs') + '</div>' +
          '<div class="ka-row-actions">' +
            '<button type="button" class="ka-btn ka-btn-sm" data-cli-inspect="' + ui.esc(c.client_id) + '">Inspect</button>' +
            (c.client_kind === 'confidential' && c.token_endpoint_auth_method !== 'private_key_jwt'
              ? '<button type="button" class="ka-btn ka-btn-sm" data-cli-rotate="' + ui.esc(c.client_id) + '">Rotate</button>'
              : '') +
            (c.status === 'active'
              ? '<button type="button" class="ka-btn ka-btn-sm ka-btn-danger" data-cli-status="' + ui.esc(c.client_id) + ':revoked">Revoke</button>'
              : '<button type="button" class="ka-btn ka-btn-sm" data-cli-status="' + ui.esc(c.client_id) + ':active">Restore</button>') +
          '</div>' +
        '</div>';
      },
      'No OAuth clients match the active filter.'
    );

    return (
      '<div class="ka-page-head">' +
        '<div>' +
          '<h1 class="ka-page-title">OAuth Clients (Web, Native, API)</h1>' +
          '<p class="ka-page-sub">Enforces schema CHECK constraints for exact redirect URIs, PKCE, client_profile rules, API scope binding, and encrypted secret rotation.</p>' +
        '</div>' +
        '<div class="ka-page-actions">' +
          '<button type="button" class="ka-btn ka-btn-primary" data-open-modal="new-client">New OAuth Client</button>' +
        '</div>' +
      '</div>' +
      '<section class="ka-surface">' +
        '<div class="ka-surface-head" style="display:block;">' + ui.dataViewToolbar('clients', filtered.length + ' clients', filterBar) + '</div>' +
        body +
      '</section>'
    );
  }

  function renderApis(state, searchQuery) {
    var ui = root.AuthUI;
    var q = String(searchQuery || '').toLowerCase().trim();
    var rows = state.resource_servers.filter(function (r) {
      if (!q) return true;
      return (r.name + ' ' + r.resource_identifier + ' ' + r.audience).toLowerCase().indexOf(q) !== -1;
    });

    var headers = [
      { label: 'Resource API' },
      { label: 'Application / Scope' },
      { label: 'Audience / Format' },
      { label: 'TTL', num: true },
      { label: 'Scopes' },
      { label: 'Action' },
    ];

    var body = ui.renderDataCollection(
      'apis',
      headers,
      rows,
      function (r) {
        var scopes = state.resource_server_scopes.filter(function (s) { return s.resource_server_id === r.resource_server_id; });
        return '<tr>' +
          '<td><div class="ka-cell-primary">' + ui.esc(r.name) + '</div><div class="ka-cell-sub mono">' + ui.esc(r.resource_identifier) + '</div></td>' +
          '<td><div>' + ui.esc(ui.appName(state, r.application_id)) + '</div><div class="ka-cell-sub">' + ui.esc(r.tenant_id ? 'Private: ' + ui.tenantName(state, r.tenant_id) : 'Shared across tenants') + '</div></td>' +
          '<td class="mono text-sm">' + ui.esc(r.audience) + ' · ' + ui.esc(r.token_format.toUpperCase()) + '</td>' +
          '<td class="num-col mono">' + r.access_token_ttl + 's</td>' +
          '<td class="mono text-sm">' + ui.esc(scopes.map(function (s) { return s.scope_code; }).join(', ') || 'None') + '</td>' +
          '<td><button type="button" class="ka-btn ka-btn-sm" data-rs-addscope="' + ui.esc(r.resource_server_id) + '">Add Scope</button></td>' +
        '</tr>';
      },
      function (r) {
        var scopes = state.resource_server_scopes.filter(function (s) { return s.resource_server_id === r.resource_server_id; });
        return '<div class="ka-item-card">' +
          '<div class="ka-item-card-head"><div><div class="ka-cell-primary">' + ui.esc(r.name) + '</div><div class="ka-meta-line mono">' + ui.esc(r.resource_identifier) + '</div></div><span class="mono text-xs muted">' + r.access_token_ttl + 's</span></div>' +
          '<div class="ka-meta-line">' + ui.esc(ui.appName(state, r.application_id)) + ' · ' + ui.esc(r.token_format.toUpperCase()) + '</div>' +
          '<div class="ka-meta-line mono">' + ui.esc(scopes.map(function (s) { return s.scope_code; }).join(', ') || 'No scopes yet') + '</div>' +
          '<div><button type="button" class="ka-btn ka-btn-sm" data-rs-addscope="' + ui.esc(r.resource_server_id) + '">Add Scope</button></div>' +
        '</div>';
      },
      'No resource APIs registered.'
    );

    return (
      '<div class="ka-page-head">' +
        '<div>' +
          '<h1 class="ka-page-title">Resource APIs & Scopes</h1>' +
          '<p class="ka-page-sub">Protected APIs receiving JWT or opaque tokens. Tenant-private APIs can only be linked to clients of the same tenant.</p>' +
        '</div>' +
        '<div class="ka-page-actions">' +
          '<button type="button" class="ka-btn ka-btn-primary" data-open-modal="new-api">New Resource API</button>' +
        '</div>' +
      '</div>' +
      '<section class="ka-surface">' +
        '<div class="ka-surface-head" style="display:block;">' + ui.dataViewToolbar('apis', rows.length + ' resource servers') + '</div>' +
        body +
      '</section>'
    );
  }

  function bindOAuthEvents(container, rerender) {
    var ui = root.AuthUI;
    var store = root.AuthStore;
    var rules = root.AuthRules;
    var state = store.getState();

    container.querySelectorAll('[data-cli-filter]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        profileFilter = btn.getAttribute('data-cli-filter');
        rerender();
      });
    });

    container.querySelectorAll('[data-cli-rotate]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var res = store.rotateClientSecret(btn.getAttribute('data-cli-rotate'));
        if (!res.ok) ui.toast(res.error, true);
        else ui.openModal({
          title: 'Client Secret Rotated',
          body: '<p class="secondary">Copy this new secret now — only its hash and KMS-encrypted copy are stored in <span class="mono">oauth_clients</span>.</p><pre class="ka-code">' + ui.esc(res.rotated_preview) + '</pre>',
        });
      });
    });

    container.querySelectorAll('[data-cli-status]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var parts = btn.getAttribute('data-cli-status').split(':');
        var res = store.setClientStatus(parts[0], parts[1]);
        if (res.ok) ui.toast('Client ' + parts[1] + (res.revoked ? ' — revoked ' + res.revoked + ' sessions/tokens.' : '.'));
      });
    });

    container.querySelectorAll('[data-cli-inspect]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var cid = btn.getAttribute('data-cli-inspect');
        var c = state.oauth_clients.find(function (x) { return x.client_id === cid; });
        if (!c) return;
        var apiOpts = state.resource_servers.map(function (r) {
          return '<option value="' + ui.esc(r.resource_server_id) + '">' + ui.esc(r.name) + ' (' + ui.esc(ui.appName(state, r.application_id)) + (r.tenant_id ? ' / private' : '') + ')</option>';
        }).join('');
        var linked = state.oauth_client_resources.filter(function (l) { return l.client_id === cid; });
        var linkedHtml = linked.map(function (l) {
          var rs = state.resource_servers.find(function (r) { return r.resource_server_id === l.resource_server_id; });
          if (!rs) return '';
          var eff = rules.clientResourceScopes(state, cid, rs.resource_identifier);
          return '<div class="ka-kv-row"><div><div class="ka-cell-primary mono text-sm">' + ui.esc(rs.resource_identifier) + '</div><div class="ka-cell-sub mono">Effective scopes: ' + ui.esc(eff.join(', ') || 'none') + '</div></div></div>';
        }).join('') || '<div class="muted text-sm">No APIs linked yet.</div>';

        ui.openModal({
          title: c.client_name,
          body:
            '<div id="ci-err"></div>' +
            '<div class="ka-kv-list">' +
              '<div class="ka-kv-row"><span class="muted">client_id</span><span class="mono">' + ui.esc(c.client_id) + '</span></div>' +
              '<div class="ka-kv-row"><span class="muted">profile / kind</span><span class="mono">' + ui.esc(c.client_profile) + ' / ' + ui.esc(c.client_kind) + '</span></div>' +
              '<div class="ka-kv-row"><span class="muted">auth method</span><span class="mono">' + ui.esc(c.token_endpoint_auth_method) + '</span></div>' +
              '<div class="ka-kv-row"><span class="muted">grants</span><span class="mono text-sm">' + ui.esc(c.grant_types.join(', ')) + '</span></div>' +
              '<div class="ka-kv-row"><span class="muted">redirect_uris</span><span class="mono text-sm">' + ui.esc(c.redirect_uris.join(', ') || 'none (API profile)') + '</span></div>' +
              '<div class="ka-kv-row"><span class="muted">encryption_key_id</span><span class="mono">' + ui.esc(c.encryption_key_id || '—') + '</span></div>' +
            '</div>' +
            '<div><div class="ka-label" style="margin-bottom:6px;">Linked Resource APIs (fn_client_resource_scopes)</div>' + linkedHtml + '</div>' +
            '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">' +
              '<select class="ka-select" id="ci-rs" style="flex:1 1 200px;max-width:none;">' + apiOpts + '</select>' +
              '<button type="button" class="ka-btn ka-btn-primary" id="ci-link">Link API</button>' +
            '</div>' +
            '<div class="ka-hint">Cross-application or foreign tenant-private APIs are blocked by trg_oauth_client_resources_scope.</div>',
          onOpen: function (m) {
            m.querySelector('#ci-link').addEventListener('click', function () {
              var res = store.linkClientResource(cid, m.querySelector('#ci-rs').value);
              if (!res.ok) m.querySelector('#ci-err').innerHTML = '<div class="ka-alert ka-alert-danger">' + ui.esc(res.error) + '</div>';
              else { ui.closeModal(); ui.toast('API linked to ' + cid); }
            });
          },
        });
      });
    });

    container.querySelectorAll('[data-open-modal="new-client"]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var appOpts = state.applications.map(function (a) {
          return '<option value="' + ui.esc(a.application_id) + '"' + (a.application_id === state.activeApplicationId ? ' selected' : '') + '>' + ui.esc(a.application_name) + '</option>';
        }).join('');
        var tenOpts = '<option value="">Shared across all tenants</option>' + state.tenants.map(function (t) {
          return '<option value="' + ui.esc(t.tenant_id) + '">' + ui.esc(t.tenant_name) + ' (' + ui.esc(ui.appName(state, t.application_id)) + ')</option>';
        }).join('');

        ui.openModal({
          title: 'Create OAuth Client',
          body:
            '<div id="nc-err"></div>' +
            '<div class="ka-form-grid">' +
              '<label class="ka-field"><span class="ka-label">Client Profile</span><select class="ka-select" id="nc-profile" style="max-width:none;"><option value="native">native (mobile / desktop Flutter)</option><option value="web">web (browser app / BFF)</option><option value="api">api (machine-to-machine)</option></select></label>' +
              '<label class="ka-field"><span class="ka-label">Client Kind</span><select class="ka-select" id="nc-kind" style="max-width:none;"><option value="public">public (no secret)</option><option value="confidential">confidential</option></select></label>' +
              '<label class="ka-field"><span class="ka-label">client_id</span><input class="ka-input mono" id="nc-id" placeholder="acme-flutter-mobile" /></label>' +
              '<label class="ka-field"><span class="ka-label">Client Name</span><input class="ka-input" id="nc-name" placeholder="Acme Mobile App" /></label>' +
              '<label class="ka-field"><span class="ka-label">Application</span><select class="ka-select" id="nc-app" style="max-width:none;">' + appOpts + '</select></label>' +
              '<label class="ka-field"><span class="ka-label">Tenant Scope</span><select class="ka-select" id="nc-ten" style="max-width:none;">' + tenOpts + '</select></label>' +
              '<label class="ka-field"><span class="ka-label">Auth Method</span><select class="ka-select" id="nc-auth" style="max-width:none;"><option value="none">none</option><option value="client_secret_basic">client_secret_basic</option><option value="client_secret_post">client_secret_post</option><option value="private_key_jwt">private_key_jwt</option></select></label>' +
              '<label class="ka-field" style="justify-content:end;"><label class="ka-check"><input type="checkbox" id="nc-pkce" checked /> PKCE Required</label></label>' +
              '<label class="ka-field full"><span class="ka-label">Redirect URIs (comma separated; empty for api)</span><input class="ka-input mono" id="nc-redirects" value="app.keyline.mobile:/oauth2redirect, http://127.0.0.1:43821/cb" /></label>' +
              '<label class="ka-field full"><span class="ka-label">Grant Types (comma separated)</span><input class="ka-input mono" id="nc-grants" value="authorization_code, refresh_token" /></label>' +
              '<label class="ka-field full"><span class="ka-label">JWKS URI (only for private_key_jwt)</span><input class="ka-input mono" id="nc-jwks" placeholder="https://client.example/.well-known/jwks.json" /></label>' +
            '</div>',
          footer:
            '<button type="button" class="ka-btn" data-modal-close="1">Cancel</button>' +
            '<button type="button" class="ka-btn ka-btn-primary" id="nc-save">Validate & Create</button>',
          onOpen: function (m) {
            var pSel = m.querySelector('#nc-profile');
            pSel.addEventListener('change', function () {
              var p = pSel.value;
              if (p === 'native') {
                m.querySelector('#nc-kind').value = 'public';
                m.querySelector('#nc-auth').value = 'none';
                m.querySelector('#nc-pkce').checked = true;
                m.querySelector('#nc-redirects').value = 'app.keyline.mobile:/oauth2redirect, http://127.0.0.1:43821/cb';
                m.querySelector('#nc-grants').value = 'authorization_code, refresh_token';
              } else if (p === 'web') {
                m.querySelector('#nc-kind').value = 'confidential';
                m.querySelector('#nc-auth').value = 'client_secret_basic';
                m.querySelector('#nc-pkce').checked = true;
                m.querySelector('#nc-redirects').value = 'https://app.example.com/oauth/callback';
                m.querySelector('#nc-grants').value = 'authorization_code, refresh_token';
              } else {
                m.querySelector('#nc-kind').value = 'confidential';
                m.querySelector('#nc-auth').value = 'client_secret_post';
                m.querySelector('#nc-pkce').checked = false;
                m.querySelector('#nc-redirects').value = '';
                m.querySelector('#nc-grants').value = 'client_credentials';
              }
            });
            m.querySelector('#nc-save').addEventListener('click', function () {
              var redirects = m.querySelector('#nc-redirects').value.split(',').map(function (s) { return s.trim(); }).filter(Boolean);
              var grants = m.querySelector('#nc-grants').value.split(',').map(function (s) { return s.trim(); }).filter(Boolean);
              var res = store.createOAuthClient({
                client_profile: pSel.value,
                client_kind: m.querySelector('#nc-kind').value,
                client_id: m.querySelector('#nc-id').value,
                client_name: m.querySelector('#nc-name').value,
                application_id: m.querySelector('#nc-app').value,
                tenant_id: m.querySelector('#nc-ten').value || null,
                token_endpoint_auth_method: m.querySelector('#nc-auth').value,
                pkce_required: m.querySelector('#nc-pkce').checked,
                redirect_uris: redirects,
                grant_types: grants,
                jwks_uri: m.querySelector('#nc-jwks').value.trim() || null,
                scopes: pSel.value === 'api' ? ['api:read'] : ['openid', 'profile', 'email'],
              });
              if (!res.ok) {
                m.querySelector('#nc-err').innerHTML = '<div class="ka-alert ka-alert-danger">' + (res.errors || [res.error]).map(ui.esc).join('<br/>') + '</div>';
              } else {
                ui.closeModal();
                ui.toast('Created ' + res.client.client_profile + ' client ' + res.client.client_id);
              }
            });
          },
        });
      });
    });

    container.querySelectorAll('[data-open-modal="new-api"]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var appOpts = state.applications.map(function (a) {
          return '<option value="' + ui.esc(a.application_id) + '">' + ui.esc(a.application_name) + '</option>';
        }).join('');
        var tenOpts = '<option value="">Shared across application tenants</option>' + state.tenants.map(function (t) {
          return '<option value="' + ui.esc(t.tenant_id) + '">' + ui.esc(t.tenant_name) + '</option>';
        }).join('');
        ui.openModal({
          title: 'Register Resource API',
          body:
            '<div id="ra-err"></div>' +
            '<div class="ka-form-grid">' +
              '<label class="ka-field full"><span class="ka-label">API Name</span><input class="ka-input" id="ra-name" placeholder="Reporting API" /></label>' +
              '<label class="ka-field full"><span class="ka-label">Resource Identifier</span><input class="ka-input mono" id="ra-rid" placeholder="https://api.example.com/reports" /></label>' +
              '<label class="ka-field"><span class="ka-label">Audience (aud)</span><input class="ka-input mono" id="ra-aud" placeholder="reports-api" /></label>' +
              '<label class="ka-field"><span class="ka-label">Token Format</span><select class="ka-select" id="ra-fmt" style="max-width:none;"><option value="jwt">jwt</option><option value="opaque">opaque</option></select></label>' +
              '<label class="ka-field"><span class="ka-label">Application</span><select class="ka-select" id="ra-app" style="max-width:none;">' + appOpts + '</select></label>' +
              '<label class="ka-field"><span class="ka-label">Tenant Scope</span><select class="ka-select" id="ra-ten" style="max-width:none;">' + tenOpts + '</select></label>' +
              '<label class="ka-field"><span class="ka-label">Access Token TTL (s)</span><input class="ka-input mono" id="ra-ttl" type="number" min="60" max="86400" value="600" /></label>' +
            '</div>',
          footer:
            '<button type="button" class="ka-btn" data-modal-close="1">Cancel</button>' +
            '<button type="button" class="ka-btn ka-btn-primary" id="ra-save">Create API</button>',
          onOpen: function (m) {
            m.querySelector('#ra-save').addEventListener('click', function () {
              var res = store.createResourceServer({
                name: m.querySelector('#ra-name').value,
                resource_identifier: m.querySelector('#ra-rid').value,
                audience: m.querySelector('#ra-aud').value,
                token_format: m.querySelector('#ra-fmt').value,
                application_id: m.querySelector('#ra-app').value,
                tenant_id: m.querySelector('#ra-ten').value || null,
                access_token_ttl: m.querySelector('#ra-ttl').value,
              });
              if (!res.ok) m.querySelector('#ra-err').innerHTML = '<div class="ka-alert ka-alert-danger">' + ui.esc(res.error) + '</div>';
              else { ui.closeModal(); ui.toast('Created API ' + res.resource_server.audience); }
            });
          },
        });
      });
    });

    container.querySelectorAll('[data-rs-addscope]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var rsId = btn.getAttribute('data-rs-addscope');
        ui.openModal({
          title: 'Add Resource Scope',
          body:
            '<div id="sc-err"></div>' +
            '<div class="ka-form-grid">' +
              '<label class="ka-field full"><span class="ka-label">Scope Code</span><input class="ka-input mono" id="sc-code" placeholder="reports:export" /></label>' +
              '<label class="ka-field full"><span class="ka-label">Description</span><input class="ka-input" id="sc-desc" placeholder="Export summary CSV reports" /></label>' +
            '</div>',
          footer:
            '<button type="button" class="ka-btn" data-modal-close="1">Cancel</button>' +
            '<button type="button" class="ka-btn ka-btn-primary" id="sc-save">Add Scope</button>',
          onOpen: function (m) {
            m.querySelector('#sc-save').addEventListener('click', function () {
              var res = store.addResourceScope(rsId, m.querySelector('#sc-code').value, m.querySelector('#sc-desc').value);
              if (!res.ok) m.querySelector('#sc-err').innerHTML = '<div class="ka-alert ka-alert-danger">' + ui.esc(res.error) + '</div>';
              else { ui.closeModal(); ui.toast('Scope added.'); }
            });
          },
        });
      });
    });
  }

  root.AuthViewsOAuth = {
    renderClients: renderClients,
    renderApis: renderApis,
    bind: bindOAuthEvents,
  };
})(typeof window !== 'undefined' ? window : globalThis);
