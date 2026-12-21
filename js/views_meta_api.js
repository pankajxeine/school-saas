/* ==========================================================================
   MetaStudio API Inspector & RBAC / Connection View
   Switch between Local REST Adapter and real External HTTP Base URL,
   simulate field/operation permissions, and inspect live API request logs.
   ========================================================================== */

(function (root) {
  'use strict';

  function renderApiView(container, rerender) {
    var w = root.MetaWidgets;
    var client = root.MetaApiClient;
    var state = client.getState();
    var schema = client.getActiveSchema();

    var allPerms = [];
    var seen = {};
    (schema.api || []).forEach(function (a) { if (a.permission && !seen[a.permission]) { seen[a.permission] = true; allPerms.push(a.permission); } });
    (schema.fields || []).forEach(function (f) {
      var p = (f.security && f.security.permissions) || {};
      ['read', 'create', 'update'].forEach(function (k) {
        if (p[k] && !seen[p[k]]) { seen[p[k]] = true; allPerms.push(p[k]); }
      });
    });

    container.innerHTML =
      '<div class="ms-page-head">' +
        '<div>' +
          '<h1 class="ms-page-title">API &amp; Permissions</h1>' +
          '<p class="ms-page-sub">Configure a live backend URL or use the built-in REST adapter, test RBAC permissions, and inspect every metadata-driven request.</p>' +
        '</div>' +
        '<div class="ms-page-actions">' +
          '<button type="button" class="ms-btn" id="ms-api-clear-log">Clear Log</button>' +
        '</div>' +
      '</div>' +

      '<div class="ms-grid-2">' +
        '<section class="ms-surface">' +
          '<div class="ms-surface-head"><h2 class="ms-surface-title">API Connection Mode</h2></div>' +
          '<div class="ms-surface-body" style="display:flex;flex-direction:column;gap:12px;">' +
            '<div class="ms-seg">' +
              '<button type="button" class="ms-seg-btn' + (state.apiMode === 'local' ? ' is-active' : '') + '" data-api-mode="local">Local REST Adapter</button>' +
              '<button type="button" class="ms-seg-btn' + (state.apiMode === 'remote' ? ' is-active' : '') + '" data-api-mode="remote">External HTTP API</button>' +
            '</div>' +
            '<div class="ms-field">' +
              '<label class="ms-label" for="ms-remote-url">Base URL (used in External HTTP mode)</label>' +
              '<input id="ms-remote-url" type="url" class="ms-input mono" value="' + w.esc(state.remoteBaseUrl) + '" placeholder="https://api.example.com/v1" />' +
            '</div>' +
            '<div class="ms-field">' +
              '<label class="ms-label" for="ms-bearer">Bearer Token (optional)</label>' +
              '<input id="ms-bearer" type="password" class="ms-input mono" value="' + w.esc(state.bearerToken) + '" placeholder="eyJhbGciOi..." />' +
            '</div>' +
            '<div><button type="button" class="ms-btn ms-btn-primary ms-btn-sm" id="ms-save-conn">Save Connection</button></div>' +
          '</div>' +
        '</section>' +

        '<section class="ms-surface">' +
          '<div class="ms-surface-head"><h2 class="ms-surface-title">Active RBAC Permissions (' + w.esc(schema.entity) + ')</h2></div>' +
          '<div class="ms-surface-body" style="display:flex;flex-direction:column;gap:8px;">' +
            allPerms.map(function (perm) {
              var on = state.permissions.indexOf(perm) !== -1;
              return '<label class="ms-switch-row" style="cursor:pointer;">' +
                '<span class="mono text-xs">' + w.esc(perm) + '</span>' +
                '<input type="checkbox" class="ms-switch" data-perm="' + w.esc(perm) + '"' + (on ? ' checked' : '') + ' />' +
              '</label>';
            }).join('') +
          '</div>' +
        '</section>' +
      '</div>' +

      '<section class="ms-surface">' +
        '<div class="ms-surface-head">' +
          '<h2 class="ms-surface-title">Recent API Requests (' + state.logs.length + ')</h2>' +
          '<span class="text-xs muted">Dispatched automatically by metadata.api and reference lookups</span>' +
        '</div>' +
        (state.logs.length === 0
          ? '<div class="ms-empty">No API requests logged yet. Open a module view or perform a CRUD action to see traffic here.</div>'
          : '<div class="ms-table-wrap"><table class="ms-table"><thead><tr><th>Method</th><th>Path</th><th>Operation</th><th>Status</th><th class="num-col">Time</th><th>Detail</th></tr></thead><tbody>' +
            state.logs.map(function (l) {
              var stTone = l.status >= 200 && l.status < 300 ? 'ok' : (l.status >= 400 || l.status === 0 ? 'danger' : 'warn');
              return '<tr>' +
                '<td class="mono ms-cell-primary">' + w.esc(l.method) + '</td>' +
                '<td class="mono text-xs">' + w.esc(l.path) + '</td>' +
                '<td class="text-xs secondary">' + w.esc(l.operation) + '</td>' +
                '<td><span class="ms-status ms-tone-' + stTone + '"><span class="ms-dot"></span>' + w.esc(l.status) + '</span></td>' +
                '<td class="num-col mono text-xs muted">' + w.esc(l.durationMs) + ' ms</td>' +
                '<td class="text-xs ' + (l.error ? 'text-danger' : 'muted') + '">' + w.esc(l.error || l.mode) + '</td>' +
              '</tr>';
            }).join('') +
          '</tbody></table></div>') +
      '</section>';

    container.querySelectorAll('[data-api-mode]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        client.setConnection({ apiMode: btn.getAttribute('data-api-mode') });
        w.toast('API mode switched to ' + btn.getAttribute('data-api-mode') + '.');
        rerender();
      });
    });

    container.querySelector('#ms-save-conn').addEventListener('click', function () {
      client.setConnection({
        remoteBaseUrl: container.querySelector('#ms-remote-url').value,
        bearerToken: container.querySelector('#ms-bearer').value,
      });
      w.toast('API connection settings saved.');
      rerender();
    });

    container.querySelectorAll('[data-perm]').forEach(function (chk) {
      chk.addEventListener('change', function () {
        client.togglePermission(chk.getAttribute('data-perm'), chk.checked);
        w.toast('Permission "' + chk.getAttribute('data-perm') + '" ' + (chk.checked ? 'granted' : 'revoked') + '.');
      });
    });

    container.querySelector('#ms-api-clear-log').addEventListener('click', function () {
      client.clearLogs();
      rerender();
    });
  }

  root.MetaApiView = { renderApiView: renderApiView };
})(typeof window !== 'undefined' ? window : globalThis);
