/* Keyline Auth — Keys & Encryption, Events/Audit/Outbox/CRM Sync, and Schema Explorer views. */
(function (root) {
  'use strict';

  var logTab = 'attempts';

  function renderKeys(state) {
    var ui = root.AuthUI;
    var rules = root.AuthRules;
    var backlog = rules.computeReencryptionBacklog(state);

    return (
      '<div class="ka-page-head">' +
        '<div>' +
          '<h1 class="ka-page-title">Encryption & Token Signing Keys</h1>' +
          '<p class="ka-page-sub">AES-256-GCM key registry enforcing <span class="mono">v_reencryption_backlog</span> retirement checks, plus JWT signing key rotation.</p>' +
        '</div>' +
        '<div class="ka-page-actions">' +
          '<button type="button" class="ka-btn ka-btn-primary" data-open-modal="rotate-enc">Rotate Encryption Key</button>' +
        '</div>' +
      '</div>' +
      '<div class="ka-grid-2">' +
        '<section class="ka-surface">' +
          '<div class="ka-surface-head"><h2 class="ka-surface-title">Encryption Key Registry</h2></div>' +
          '<div class="ka-table-wrap"><table class="ka-table"><thead><tr><th>Key ID</th><th>Reference</th><th>Status</th><th>Action</th></tr></thead><tbody>' +
          state.encryption_keys.map(function (k) {
            return '<tr>' +
              '<td class="mono ka-cell-primary">' + ui.esc(k.key_id) + '</td>' +
              '<td class="mono text-sm muted">' + ui.esc(k.key_ref) + '</td>' +
              '<td>' + ui.statusText(k.status) + '</td>' +
              '<td><div class="ka-row-actions">' +
                (k.status === 'decrypt_only'
                  ? '<button type="button" class="ka-btn ka-btn-sm" data-ek-reenc="' + ui.esc(k.key_id) + '">Re-encrypt</button>' +
                    '<button type="button" class="ka-btn ka-btn-sm ka-btn-danger" data-ek-retire="' + ui.esc(k.key_id) + '">Retire</button>'
                  : '—') +
              '</div></td>' +
            '</tr>';
          }).join('') +
          '</tbody></table></div>' +
        '</section>' +
        '<section class="ka-surface">' +
          '<div class="ka-surface-head"><h2 class="ka-surface-title">Re-encryption Backlog (v_reencryption_backlog)</h2></div>' +
          '<div class="ka-table-wrap"><table class="ka-table"><thead><tr><th>Table</th><th>Key ID</th><th>Key Status</th><th class="num-col">Rows</th></tr></thead><tbody>' +
          (backlog.length
            ? backlog.map(function (b) {
                return '<tr>' +
                  '<td class="mono ka-cell-primary">' + ui.esc(b.table_name) + '</td>' +
                  '<td class="mono">' + ui.esc(b.encryption_key_id) + '</td>' +
                  '<td>' + ui.statusText(b.key_status) + '</td>' +
                  '<td class="num-col mono">' + b.row_count + '</td>' +
                '</tr>';
              }).join('')
            : '<tr><td colspan="4" class="ka-empty">Backlog clear — all secret columns use the active key.</td></tr>') +
          '</tbody></table></div>' +
        '</section>' +
      '</div>' +
      '<section class="ka-surface">' +
        '<div class="ka-surface-head"><h2 class="ka-surface-title">JWT Token Signing Keys (JWKS Lifecycle)</h2><span class="ka-meta-line">next -> active -> retiring -> retired</span></div>' +
        '<div class="ka-table-wrap"><table class="ka-table"><thead><tr><th>Key ID</th><th>Alg</th><th>Private Ref</th><th>Status</th><th>Action</th></tr></thead><tbody>' +
        state.signing_keys.map(function (sk) {
          return '<tr>' +
            '<td class="mono ka-cell-primary">' + ui.esc(sk.key_id) + '</td>' +
            '<td class="mono">' + ui.esc(sk.alg) + '</td>' +
            '<td class="mono text-sm muted">' + ui.esc(sk.private_ref) + (sk.encryption_key_id ? ' (' + ui.esc(sk.encryption_key_id) + ')' : '') + '</td>' +
            '<td>' + ui.statusText(sk.status) + '</td>' +
            '<td><div class="ka-row-actions">' +
              (sk.status === 'next' ? '<button type="button" class="ka-btn ka-btn-sm ka-btn-primary" data-sk-activate="' + ui.esc(sk.key_id) + '">Activate</button>' : '') +
              (sk.status === 'retiring' ? '<button type="button" class="ka-btn ka-btn-sm ka-btn-danger" data-sk-retire="' + ui.esc(sk.key_id) + '">Retire</button>' : '') +
            '</div></td>' +
          '</tr>';
        }).join('') +
        '</tbody></table></div>' +
      '</section>'
    );
  }

  function renderEvents(state) {
    var ui = root.AuthUI;
    var tabs =
      '<div class="ka-seg" role="tablist" aria-label="Event log views">' +
        '<button type="button" class="ka-seg-btn' + (logTab === 'attempts' ? ' is-active' : '') + '" data-log-tab="attempts">Login Attempts</button>' +
        '<button type="button" class="ka-seg-btn' + (logTab === 'platform' ? ' is-active' : '') + '" data-log-tab="platform">Platform Audit</button>' +
        '<button type="button" class="ka-seg-btn' + (logTab === 'client' ? ' is-active' : '') + '" data-log-tab="client">Client Audit</button>' +
        '<button type="button" class="ka-seg-btn' + (logTab === 'security' ? ' is-active' : '') + '" data-log-tab="security">Security Events</button>' +
        '<button type="button" class="ka-seg-btn' + (logTab === 'outbox' ? ' is-active' : '') + '" data-log-tab="outbox">Outbox & CRM Sync</button>' +
      '</div>';

    var body = '';
    if (logTab === 'attempts') {
      body = '<div class="ka-table-wrap"><table class="ka-table"><thead><tr><th>Email</th><th>Method</th><th>Client</th><th>Outcome</th><th>Time</th></tr></thead><tbody>' +
        state.login_attempts.map(function (l) {
          return '<tr><td class="ka-cell-primary">' + ui.esc(l.email_normalized || 'unknown') + '</td><td class="mono">' + ui.esc(l.method) + '</td><td class="mono text-sm">' + ui.esc(l.client_id || '—') + '</td><td>' + (l.succeeded ? ui.statusText('succeeded', 'Allowed') : ui.statusText(l.failure_reason, l.failure_reason)) + '</td><td class="mono muted">' + ui.shortDateTime(l.created_at) + '</td></tr>';
        }).join('') + '</tbody></table></div>';
    } else if (logTab === 'platform') {
      body = '<div class="ka-table-wrap"><table class="ka-table"><thead><tr><th>Action</th><th>Actor</th><th>Target</th><th>Details</th><th>Time</th></tr></thead><tbody>' +
        state.platform_audit_log.map(function (a) {
          return '<tr><td class="mono ka-cell-primary">' + ui.esc(a.action) + '</td><td>' + ui.esc(ui.userLabel(state, a.actor_user_id)) + '</td><td class="mono text-sm">' + ui.esc(a.target_type + ':' + a.target_id) + '</td><td class="text-sm muted">' + ui.esc(a.details) + '</td><td class="mono muted">' + ui.shortDateTime(a.created_at) + '</td></tr>';
        }).join('') + '</tbody></table></div>';
    } else if (logTab === 'client') {
      body = '<div class="ka-table-wrap"><table class="ka-table"><thead><tr><th>Client ID</th><th>Action</th><th>Actor</th><th>Details</th><th>Time</th></tr></thead><tbody>' +
        state.oauth_client_audit.map(function (a) {
          return '<tr><td class="mono ka-cell-primary">' + ui.esc(a.client_id) + '</td><td class="mono">' + ui.esc(a.action) + '</td><td>' + ui.esc(ui.userLabel(state, a.actor_user_id)) + '</td><td class="mono text-sm muted">' + ui.esc(a.details) + '</td><td class="mono muted">' + ui.shortDateTime(a.created_at) + '</td></tr>';
        }).join('') + '</tbody></table></div>';
    } else if (logTab === 'security') {
      body = '<div class="ka-table-wrap"><table class="ka-table"><thead><tr><th>Event Type</th><th>User</th><th>Details</th><th>Occurred</th></tr></thead><tbody>' +
        state.security_event.map(function (e) {
          return '<tr><td class="mono ka-cell-primary">' + ui.esc(e.event_type) + '</td><td>' + ui.esc(ui.userLabel(state, e.user_id)) + '</td><td class="mono text-sm muted">' + ui.esc(e.details) + '</td><td class="mono muted">' + ui.shortDateTime(e.occurred_at) + '</td></tr>';
        }).join('') + '</tbody></table></div>';
    } else {
      body =
        '<div class="ka-surface-head"><h2 class="ka-surface-title">Transactional Outbox (user.* / membership.*)</h2>' +
          '<div class="ka-row-actions">' +
            '<button type="button" class="ka-btn ka-btn-sm" data-open-modal="crm-sync">Simulate CRM Sync</button>' +
            '<button type="button" class="ka-btn ka-btn-sm ka-btn-primary" id="ob-publish">Relay Pending Events</button>' +
          '</div>' +
        '</div>' +
        '<div class="ka-table-wrap"><table class="ka-table"><thead><tr><th>Event Type</th><th>Aggregate</th><th>Version</th><th>Payload</th><th>Status</th></tr></thead><tbody>' +
        state.outbox_event.map(function (ev) {
          return '<tr><td class="mono ka-cell-primary">' + ui.esc(ev.event_type) + '</td><td class="mono text-sm">' + ui.esc(ev.aggregate_type) + '</td><td class="mono">v' + ev.aggregate_version + '</td><td class="mono text-xs muted">' + ui.esc(ev.payload) + '</td><td>' + (ev.published_at ? ui.statusText('published', 'Published') : ui.statusText('pending', 'Pending')) + '</td></tr>';
        }).join('') + '</tbody></table></div>' +
        '<div class="ka-surface-head" style="border-top:1px solid var(--border-subtle);"><h2 class="ka-surface-title">Inbox Event Deduplication (crm)</h2></div>' +
        '<div class="ka-table-wrap"><table class="ka-table"><thead><tr><th>Source</th><th>Message ID</th><th>Event Type</th><th>Processed</th></tr></thead><tbody>' +
        state.inbox_event.map(function (i) {
          return '<tr><td class="mono">' + ui.esc(i.source) + '</td><td class="mono ka-cell-primary">' + ui.esc(i.message_id) + '</td><td class="mono">' + ui.esc(i.event_type) + '</td><td class="mono muted">' + ui.shortDateTime(i.processed_at) + '</td></tr>';
        }).join('') + '</tbody></table></div>';
    }

    return (
      '<div class="ka-page-head">' +
        '<div>' +
          '<h1 class="ka-page-title">Events, Audit Logs & CRM Sync</h1>' +
          '<p class="ka-page-sub">Append-only audit tables guarded by <span class="mono">trg_append_only</span>, plus outbox relay and idempotent CRM ingestion.</p>' +
        '</div>' +
      '</div>' +
      tabs +
      '<section class="ka-surface">' + body + '</section>'
    );
  }

  function renderSchema() {
    var ui = root.AuthUI;
    var cat = root.AuthSchemaCatalog;
    return (
      '<div class="ka-page-head">' +
        '<div>' +
          '<h1 class="ka-page-title">auth_schema v4 Explorer</h1>' +
          '<p class="ka-page-sub">Mapped directly from <span class="mono">public/assets/aistudio/auth_34183b70.sql</span> (PostgreSQL 13+).</p>' +
        '</div>' +
      '</div>' +
      '<section class="ka-kpi-strip">' +
        '<div class="ka-kpi-cell"><div class="ka-kpi-label">Tables</div><div class="ka-kpi-value">' + cat.SCHEMA_STATS.tables + '</div><div class="ka-kpi-sub">Single auth_schema namespace</div></div>' +
        '<div class="ka-kpi-cell"><div class="ka-kpi-label">Views</div><div class="ka-kpi-value">' + cat.SCHEMA_STATS.views + '</div><div class="ka-kpi-sub">v_reencryption_backlog</div></div>' +
        '<div class="ka-kpi-cell"><div class="ka-kpi-label">Functions</div><div class="ka-kpi-value">' + cat.SCHEMA_STATS.functions + '</div><div class="ka-kpi-sub">Gates, policies & CRM sync</div></div>' +
        '<div class="ka-kpi-cell"><div class="ka-kpi-label">Trigger Statements</div><div class="ka-kpi-value">' + cat.SCHEMA_STATS.triggers + '</div><div class="ka-kpi-sub">Revocation & append-only guards</div></div>' +
      '</section>' +
      '<div class="ka-grid-2">' +
        cat.DOMAINS.map(function (dom) {
          return '<section class="ka-surface">' +
            '<div class="ka-surface-head"><div><h2 class="ka-surface-title">' + ui.esc(dom.title) + '</h2><div class="ka-cell-sub">' + ui.esc(dom.description) + '</div></div><span class="mono muted text-xs">' + dom.tables.length + '</span></div>' +
            '<div class="ka-surface-body"><div class="ka-kv-list">' +
              dom.tables.map(function (t) {
                return '<div class="ka-kv-row" style="flex-direction:column;gap:2px;">' +
                  '<div style="display:flex;justify-content:space-between;width:100%;gap:8px;"><span class="mono ka-cell-primary">' + ui.esc(t.name) + '</span><span class="mono muted text-xs">' + ui.esc(t.kind) + ' · ' + ui.esc(t.key) + '</span></div>' +
                  '<div class="text-sm muted">' + ui.esc(t.purpose) + '</div>' +
                '</div>';
              }).join('') +
            '</div></div>' +
          '</section>';
        }).join('') +
      '</div>' +
      '<section class="ka-surface">' +
        '<div class="ka-surface-head"><h2 class="ka-surface-title">Database Roles & Least-Privilege Grants</h2></div>' +
        '<div class="ka-table-wrap"><table class="ka-table"><thead><tr><th>Role</th><th>Purpose</th><th>Privilege Summary</th></tr></thead><tbody>' +
        cat.ROLES_AND_GRANTS.map(function (r) {
          return '<tr><td class="mono ka-cell-primary">' + ui.esc(r.role) + '</td><td>' + ui.esc(r.scope) + '</td><td class="text-sm">' + ui.esc(r.access) + '</td></tr>';
        }).join('') +
        '</tbody></table></div>' +
      '</section>'
    );
  }

  function bindOpsEvents(container, rerender) {
    var ui = root.AuthUI;
    var store = root.AuthStore;
    var state = store.getState();

    container.querySelectorAll('[data-log-tab]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        logTab = btn.getAttribute('data-log-tab');
        rerender();
      });
    });

    container.querySelectorAll('[data-ek-reenc]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var res = store.reencryptBacklog(btn.getAttribute('data-ek-reenc'));
        if (!res.ok) ui.toast(res.error, true);
        else ui.toast('Re-encrypted ' + res.moved + ' secret row(s) onto active key.');
      });
    });

    container.querySelectorAll('[data-ek-retire]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var res = store.retireEncryptionKey(btn.getAttribute('data-ek-retire'));
        if (!res.ok) ui.toast(res.error, true);
        else ui.toast('Encryption key retired cleanly.');
      });
    });

    container.querySelectorAll('[data-sk-activate]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var res = store.activateSigningKey(btn.getAttribute('data-sk-activate'));
        if (res.ok) ui.toast('Signing key promoted to active; prior key moved to retiring.');
      });
    });

    container.querySelectorAll('[data-sk-retire]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var res = store.retireSigningKey(btn.getAttribute('data-sk-retire'));
        if (res.ok) ui.toast('Retiring signing key removed from active JWKS.');
      });
    });

    var pubBtn = container.querySelector('#ob-publish');
    if (pubBtn) {
      pubBtn.addEventListener('click', function () {
        var n = store.publishOutboxAll();
        ui.toast(n ? 'Published ' + n + ' outbox event(s).' : 'No unpublished events.');
      });
    }

    container.querySelectorAll('[data-open-modal="rotate-enc"]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        ui.openModal({
          title: 'Rotate Encryption Key (fn_rotate_encryption_key)',
          body:
            '<div id="rk-err"></div>' +
            '<div class="ka-form-grid">' +
              '<label class="ka-field"><span class="ka-label">New key_id</span><input class="ka-input mono" id="rk-id" placeholder="kms-2027-q1" /></label>' +
              '<label class="ka-field full"><span class="ka-label">key_ref (env:/file:/kms:/vault:)</span><input class="ka-input mono" id="rk-ref" placeholder="kms:arn:aws:kms:us-west-2:auth-key-2027q1" /></label>' +
            '</div>',
          footer:
            '<button type="button" class="ka-btn" data-modal-close="1">Cancel</button>' +
            '<button type="button" class="ka-btn ka-btn-primary" id="rk-save">Rotate Key</button>',
          onOpen: function (m) {
            m.querySelector('#rk-save').addEventListener('click', function () {
              var res = store.rotateEncryptionKey(m.querySelector('#rk-id').value, m.querySelector('#rk-ref').value);
              if (!res.ok) m.querySelector('#rk-err').innerHTML = '<div class="ka-alert ka-alert-danger">' + ui.esc(res.error) + '</div>';
              else { ui.closeModal(); ui.toast('Rotated active encryption key. Re-encrypt backlog rows before retiring old key.'); }
            });
          },
        });
      });
    });

    container.querySelectorAll('[data-open-modal="crm-sync"]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var appOpts = state.applications.filter(function (a) { return a.application_kind === 'tenant'; }).map(function (a) {
          return '<option value="' + ui.esc(a.application_code) + '">' + ui.esc(a.application_name) + ' (' + ui.esc(a.application_code) + ')</option>';
        }).join('');
        ui.openModal({
          title: 'Simulate CRM Tenant Event (fn_apply_tenant_event)',
          body:
            '<div id="cs-err"></div>' +
            '<div class="ka-form-grid">' +
              '<label class="ka-field"><span class="ka-label">Message ID</span><input class="ka-input mono" id="cs-msg" value="msg-crm-' + (Math.floor(Math.random() * 900) + 7000) + '" /></label>' +
              '<label class="ka-field"><span class="ka-label">Application Code</span><select class="ka-select" id="cs-app" style="max-width:none;">' + appOpts + '</select></label>' +
              '<label class="ka-field"><span class="ka-label">Tenant Name</span><input class="ka-input" id="cs-name" value="Cascade Academy" /></label>' +
              '<label class="ka-field"><span class="ka-label">Tenant Code</span><input class="ka-input mono" id="cs-code" value="cascade_academy" /></label>' +
              '<label class="ka-field"><span class="ka-label">Tenant Slug</span><input class="ka-input mono" id="cs-slug" value="cascade-academy" /></label>' +
              '<label class="ka-field"><span class="ka-label">Version</span><input class="ka-input mono" id="cs-ver" type="number" value="1" /></label>' +
            '</div>',
          footer:
            '<button type="button" class="ka-btn" data-modal-close="1">Cancel</button>' +
            '<button type="button" class="ka-btn ka-btn-primary" id="cs-save">Apply Event</button>',
          onOpen: function (m) {
            m.querySelector('#cs-save').addEventListener('click', function () {
              var res = store.simulateCrmTenantSync(
                m.querySelector('#cs-msg').value.trim(),
                m.querySelector('#cs-app').value,
                m.querySelector('#cs-code').value.trim(),
                m.querySelector('#cs-name').value.trim(),
                m.querySelector('#cs-slug').value.trim(),
                'active',
                Number(m.querySelector('#cs-ver').value || 1)
              );
              if (!res.ok) m.querySelector('#cs-err').innerHTML = '<div class="ka-alert ka-alert-danger">' + ui.esc(res.error) + '</div>';
              else { ui.closeModal(); ui.toast(res.message); }
            });
          },
        });
      });
    });
  }

  root.AuthViewsOps = {
    renderKeys: renderKeys,
    renderEvents: renderEvents,
    renderSchema: renderSchema,
    bind: bindOpsEvents,
  };
})(typeof window !== 'undefined' ? window : globalThis);
