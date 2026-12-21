/* ==========================================================================
   MetaStudio Visual & Raw JSON Metadata Editor
   Edit Entity, API endpoints, Fields (widgets, visibility, validation,
   masking, field rules), Business Rules, Conditional Views, and raw JSON.
   Changes apply immediately to the live generic CRUD renderer.
   ========================================================================== */

(function (root) {
  'use strict';

  var activeTab = 'fields'; // 'entity' | 'fields' | 'rules' | 'views' | 'json'
  var selectedFieldIdx = 0;
  var draftSchema = null;
  var draftTableKey = null;
  var jsonDraft = '';
  var jsonErrors = [];

  function ensureDraft() {
    var client = root.MetaApiClient;
    var active = client.getActiveSchema();
    if (!draftSchema || draftTableKey !== active.table) {
      draftSchema = root.MetaSchemas.clone(active);
      draftTableKey = active.table;
      selectedFieldIdx = 0;
      jsonDraft = JSON.stringify(draftSchema, null, 2);
      jsonErrors = [];
    }
    return draftSchema;
  }

  function syncJsonFromDraft() {
    jsonDraft = JSON.stringify(draftSchema, null, 2);
  }

  function toggleInArray(arr, val, on) {
    var list = Array.isArray(arr) ? arr.slice() : [];
    var idx = list.indexOf(val);
    if (on && idx === -1) list.push(val);
    if (!on && idx !== -1) list.splice(idx, 1);
    return list;
  }

  function downloadJsonFile(filename, dataObj) {
    var blob = new Blob([JSON.stringify(dataObj, null, 2)], { type: 'application/json' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  function renderEntityTab(s, w) {
    var g = s.grid || (s.grid = { pageSize: 10, defaultView: 'table', defaultSort: { field: s.primaryKey, direction: 'asc' } });
    var ds = g.defaultSort || (g.defaultSort = { field: s.primaryKey, direction: 'asc' });
    var fieldOpts = (s.fields || []).map(function (f) {
      return '<option value="' + w.esc(f.name) + '"' + (ds.field === f.name ? ' selected' : '') + '>' + w.esc(f.name) + '</option>';
    }).join('');

    return (
      '<div class="ms-surface">' +
        '<div class="ms-surface-head"><h2 class="ms-surface-title">Entity &amp; Grid Configuration</h2></div>' +
        '<div class="ms-surface-body ms-form-grid">' +
          '<div class="ms-field"><label class="ms-label">Entity Name</label><input class="ms-input" data-ent="entity" value="' + w.esc(s.entity) + '" /></div>' +
          '<div class="ms-field"><label class="ms-label">Display Title</label><input class="ms-input" data-ent="title" value="' + w.esc(s.title) + '" /></div>' +
          '<div class="ms-field"><label class="ms-label">Database Table</label><input class="ms-input mono" data-ent="table" value="' + w.esc(s.table) + '" /></div>' +
          '<div class="ms-field"><label class="ms-label">Primary Key</label><input class="ms-input mono" data-ent="primaryKey" value="' + w.esc(s.primaryKey) + '" /></div>' +
          '<div class="ms-field"><label class="ms-label">Default Page Size</label><input type="number" min="1" max="100" class="ms-input mono" data-grid="pageSize" value="' + w.esc(g.pageSize || 10) + '" /></div>' +
          '<div class="ms-field"><label class="ms-label">Default Layout</label><select class="ms-select" data-grid="defaultView">' +
            '<option value="table"' + ((g.defaultView || 'table') === 'table' ? ' selected' : '') + '>Table</option>' +
            '<option value="cards"' + (g.defaultView === 'cards' ? ' selected' : '') + '>Cards</option>' +
          '</select></div>' +
          '<div class="ms-field"><label class="ms-label">Default Sort Field</label><select class="ms-select mono" data-sort="field">' + fieldOpts + '</select></div>' +
          '<div class="ms-field"><label class="ms-label">Default Sort Direction</label><select class="ms-select" data-sort="direction">' +
            '<option value="asc"' + (ds.direction === 'asc' ? ' selected' : '') + '>Ascending</option>' +
            '<option value="desc"' + (ds.direction === 'desc' ? ' selected' : '') + '>Descending</option>' +
          '</select></div>' +
          '<div class="ms-field full"><label class="ms-label">Description</label><textarea class="ms-textarea" data-ent="description">' + w.esc(s.description || '') + '</textarea></div>' +
        '</div>' +
      '</div>' +

      '<div class="ms-surface" style="margin-top:16px;">' +
        '<div class="ms-surface-head"><h2 class="ms-surface-title">API Endpoints (metadata.api)</h2></div>' +
        '<div class="ms-table-wrap"><table class="ms-table"><thead><tr><th>Operation</th><th>Method</th><th>Path</th><th>Permission</th><th>Enabled</th></tr></thead><tbody>' +
          (s.api || []).map(function (a, i) {
            return '<tr>' +
              '<td class="mono text-xs ms-cell-primary">' + w.esc(a.operation) + '</td>' +
              '<td><select class="ms-select mono" style="min-height:30px;width:96px;" data-api-idx="' + i + '" data-api-key="method">' +
                ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'].map(function (m) {
                  return '<option value="' + m + '"' + (a.method === m ? ' selected' : '') + '>' + m + '</option>';
                }).join('') +
              '</select></td>' +
              '<td><input class="ms-input mono" style="min-height:30px;" data-api-idx="' + i + '" data-api-key="path" value="' + w.esc(a.path) + '" /></td>' +
              '<td><input class="ms-input mono text-xs" style="min-height:30px;" data-api-idx="' + i + '" data-api-key="permission" value="' + w.esc(a.permission || '') + '" /></td>' +
              '<td><input type="checkbox" class="ms-switch" data-api-idx="' + i + '" data-api-key="enabled"' + (a.enabled !== false ? ' checked' : '') + ' /></td>' +
            '</tr>';
          }).join('') +
        '</tbody></table></div>' +
      '</div>'
    );
  }

  function renderFieldsTab(s, w) {
    var fields = s.fields || [];
    if (selectedFieldIdx >= fields.length) selectedFieldIdx = Math.max(0, fields.length - 1);
    var f = fields[selectedFieldIdx];
    var vis = f ? (f.visibility || (f.visibility = { show: [], required: [], readOnly: [] })) : null;
    var ui = f ? (f.ui || (f.ui = {})) : null;
    var mask = f ? ((f.security && f.security.masking) || { enabled: false, strategy: 'none' }) : null;
    var secOpts = (s.sections || [{ id: 'basic', title: 'Basic' }]).map(function (sec) {
      return '<option value="' + w.esc(sec.id) + '"' + (f && f.section === sec.id ? ' selected' : '') + '>' + w.esc(sec.title) + '</option>';
    }).join('');
    var inQuick = f && s.search && Array.isArray(s.search.quickSearch) && s.search.quickSearch.indexOf(f.name) !== -1;

    return (
      '<div class="ms-editor-split">' +
        '<section class="ms-surface">' +
          '<div class="ms-surface-head">' +
            '<h2 class="ms-surface-title">Fields (' + fields.length + ')</h2>' +
            '<button type="button" class="ms-btn ms-btn-sm" id="ms-add-field">+ Add</button>' +
          '</div>' +
          '<div class="ms-field-list">' +
            fields.map(function (fld, idx) {
              return '<button type="button" class="ms-field-btn' + (idx === selectedFieldIdx ? ' is-active' : '') + '" data-sel-fld="' + idx + '">' +
                '<span class="ms-field-btn-name">' + w.esc((fld.ui && fld.ui.label) || fld.label || fld.name) + '</span>' +
                '<span class="ms-field-btn-meta">' + w.esc(fld.name) + ' · ' + w.esc(fld.widget) + '</span>' +
              '</button>';
            }).join('') +
          '</div>' +
        '</section>' +

        '<section class="ms-surface">' +
          (!f ? '<div class="ms-empty">Select a field to customize.</div>' :
            '<div class="ms-surface-head">' +
              '<h2 class="ms-surface-title mono">' + w.esc(f.name) + '</h2>' +
              '<button type="button" class="ms-btn ms-btn-sm ms-btn-danger" id="ms-del-field">Remove Field</button>' +
            '</div>' +
            '<div class="ms-surface-body" style="display:flex;flex-direction:column;gap:16px;">' +
              '<div class="ms-form-grid">' +
                '<div class="ms-field"><label class="ms-label">Label</label><input class="ms-input" data-f-prop="label" value="' + w.esc(ui.label || f.label || f.name) + '" /></div>' +
                '<div class="ms-field"><label class="ms-label">Section</label><select class="ms-select" data-f-prop="section">' + secOpts + '</select></div>' +
                '<div class="ms-field"><label class="ms-label">Data Type</label><select class="ms-select mono" data-f-prop="type">' +
                  ['string', 'integer', 'number', 'boolean', 'uuid', 'datetime'].map(function (t) {
                    return '<option value="' + t + '"' + (f.type === t ? ' selected' : '') + '>' + t + '</option>';
                  }).join('') +
                '</select></div>' +
                '<div class="ms-field"><label class="ms-label">Widget</label><select class="ms-select mono" data-f-prop="widget">' +
                  ['text', 'textarea', 'number', 'switch', 'select', 'reference', 'datetime'].map(function (wd) {
                    return '<option value="' + wd + '"' + (f.widget === wd ? ' selected' : '') + '>' + wd + '</option>';
                  }).join('') +
                '</select></div>' +
                '<div class="ms-field"><label class="ms-label">Placeholder</label><input class="ms-input" data-f-ui="placeholder" value="' + w.esc(ui.placeholder || '') + '" /></div>' +
                '<div class="ms-field"><label class="ms-label">Masking Strategy</label><select class="ms-select mono" data-f-mask="strategy">' +
                  ['none', 'last4', 'partial', 'full'].map(function (ms) {
                    return '<option value="' + ms + '"' + (mask.strategy === ms ? ' selected' : '') + '>' + ms + '</option>';
                  }).join('') +
                '</select></div>' +
                '<div class="ms-field full"><label class="ms-label">Helper Text</label><input class="ms-input" data-f-ui="helperText" value="' + w.esc(ui.helperText || '') + '" /></div>' +
              '</div>' +

              '<div style="border-top:1px solid var(--border);padding-top:12px;">' +
                '<div class="ms-label" style="margin-bottom:8px;">Visibility Matrix</div>' +
                '<div style="display:flex;flex-wrap:wrap;gap:14px;">' +
                  ['table', 'detail', 'create', 'edit'].map(function (m) {
                    return '<label class="ms-check-inline"><input type="checkbox" data-vis="show:' + m + '"' + ((vis.show || []).indexOf(m) !== -1 ? ' checked' : '') + ' />Show in ' + m + '</label>';
                  }).join('') +
                  '<label class="ms-check-inline"><input type="checkbox" data-vis="required:create"' + ((vis.required || []).indexOf('create') !== -1 ? ' checked' : '') + ' />Required (create)</label>' +
                  '<label class="ms-check-inline"><input type="checkbox" data-vis="required:edit"' + ((vis.required || []).indexOf('edit') !== -1 ? ' checked' : '') + ' />Required (edit)</label>' +
                  '<label class="ms-check-inline"><input type="checkbox" data-vis="readOnly:edit"' + ((vis.readOnly || []).indexOf('edit') !== -1 ? ' checked' : '') + ' />Read-only (edit)</label>' +
                  '<label class="ms-check-inline"><input type="checkbox" id="ms-fld-quicksearch"' + (inQuick ? ' checked' : '') + ' />Quick searchable</label>' +
                '</div>' +
              '</div>' +

              '<div style="border-top:1px solid var(--border);padding-top:12px;">' +
                '<div class="ms-surface-head" style="padding:0 0 8px;border:0;">' +
                  '<span class="ms-label">Validation Rules (' + (f.validationRules || []).length + ')</span>' +
                  '<button type="button" class="ms-btn ms-btn-sm" id="ms-add-vrule">+ Add Validation</button>' +
                '</div>' +
                (!(f.validationRules || []).length ? '<div class="text-xs muted">No extra validation rules configured.</div>' :
                  '<div style="display:flex;flex-direction:column;gap:6px;">' +
                    (f.validationRules || []).map(function (vr, ri) {
                      return '<div style="display:grid;grid-template-columns:130px 1fr 1.4fr auto;gap:8px;align-items:center;">' +
                        '<select class="ms-select mono text-xs" style="min-height:30px;" data-vr-idx="' + ri + '" data-vr-key="type">' +
                          ['required', 'minLength', 'maxLength', 'min', 'max', 'pattern', 'format', 'unique'].map(function (vt) {
                            return '<option value="' + vt + '"' + (vr.type === vt ? ' selected' : '') + '>' + vt + '</option>';
                          }).join('') +
                        '</select>' +
                        '<input class="ms-input mono text-xs" style="min-height:30px;" data-vr-idx="' + ri + '" data-vr-key="value" placeholder="value" value="' + w.esc(vr.value == null ? '' : vr.value) + '" />' +
                        '<input class="ms-input text-xs" style="min-height:30px;" data-vr-idx="' + ri + '" data-vr-key="message" placeholder="custom error message" value="' + w.esc(vr.message || '') + '" />' +
                        '<button type="button" class="ms-btn ms-btn-sm ms-btn-danger" data-vr-del="' + ri + '">×</button>' +
                      '</div>';
                    }).join('') +
                  '</div>') +
              '</div>' +
            '</div>') +
        '</section>' +
      '</div>'
    );
  }

  function renderBusinessRulesTab(s, w) {
    var rules = s.businessRules || (s.businessRules = []);
    return (
      '<section class="ms-surface">' +
        '<div class="ms-surface-head">' +
          '<h2 class="ms-surface-title">Business Rules (' + rules.length + ')</h2>' +
          '<button type="button" class="ms-btn ms-btn-primary ms-btn-sm" id="ms-add-br">+ Add Rule</button>' +
        '</div>' +
        (!rules.length ? '<div class="ms-empty">No business rules defined yet.</div>' :
          '<div class="ms-table-wrap"><table class="ms-table"><thead><tr><th>Enabled</th><th>Name</th><th>Trigger</th><th>Severity / Type</th><th>Message</th><th></th></tr></thead><tbody>' +
            rules.map(function (r, idx) {
              return '<tr>' +
                '<td><input type="checkbox" class="ms-switch" data-br-idx="' + idx + '" data-br-key="enabled"' + (r.enabled !== false ? ' checked' : '') + ' /></td>' +
                '<td><input class="ms-input" style="min-height:30px;min-width:150px;" data-br-idx="' + idx + '" data-br-key="name" value="' + w.esc(r.name || '') + '" /></td>' +
                '<td><select class="ms-select mono text-xs" style="min-height:30px;width:125px;" data-br-idx="' + idx + '" data-br-key="trigger">' +
                  ['beforeSave', 'beforeDelete', 'change', 'onLoad'].map(function (t) {
                    return '<option value="' + t + '"' + (r.trigger === t ? ' selected' : '') + '>' + t + '</option>';
                  }).join('') +
                '</select></td>' +
                '<td><select class="ms-select mono text-xs" style="min-height:30px;width:110px;" data-br-idx="' + idx + '" data-br-key="severity">' +
                  ['error', 'warning', 'info'].map(function (sv) {
                    return '<option value="' + sv + '"' + ((r.severity || 'error') === sv ? ' selected' : '') + '>' + sv + '</option>';
                  }).join('') +
                '</select></td>' +
                '<td><input class="ms-input text-xs" style="min-height:30px;min-width:210px;" data-br-idx="' + idx + '" data-br-key="message" value="' + w.esc(r.message || '') + '" /></td>' +
                '<td><button type="button" class="ms-btn ms-btn-sm ms-btn-danger" data-br-del="' + idx + '">Remove</button></td>' +
              '</tr>';
            }).join('') +
          '</tbody></table></div>') +
        '<div class="ms-surface-body text-xs muted">Tip: Switch to the Raw JSON tab to author complex compound <code>when.all</code> / <code>when.any</code> conditions and field transforms.</div>' +
      '</section>'
    );
  }

  function renderConditionalViewsTab(s, w) {
    var views = s.conditionalViews || (s.conditionalViews = []);
    var fieldOpts = function (cur) {
      return (s.fields || []).map(function (f) {
        return '<option value="' + w.esc(f.name) + '"' + (f.name === cur ? ' selected' : '') + '>' + w.esc(f.name) + '</option>';
      }).join('');
    };

    return (
      '<section class="ms-surface">' +
        '<div class="ms-surface-head">' +
          '<h2 class="ms-surface-title">Conditional Table &amp; Card Views (' + views.length + ')</h2>' +
          '<button type="button" class="ms-btn ms-btn-primary ms-btn-sm" id="ms-add-cv">+ Add Condition</button>' +
        '</div>' +
        (!views.length ? '<div class="ms-empty">No conditional view rules configured.</div>' :
          '<div class="ms-table-wrap"><table class="ms-table"><thead><tr><th>On</th><th>Target</th><th>Field / Cond</th><th>Op &amp; Value</th><th>Tone</th><th>Label</th><th></th></tr></thead><tbody>' +
            views.map(function (cv, idx) {
              var when = cv.when || { field: (s.fields[0] && s.fields[0].name) || '', op: 'eq', value: '' };
              return '<tr>' +
                '<td><input type="checkbox" class="ms-switch" data-cv-idx="' + idx + '" data-cv-key="enabled"' + (cv.enabled !== false ? ' checked' : '') + ' /></td>' +
                '<td><select class="ms-select mono text-xs" style="min-height:30px;width:88px;" data-cv-idx="' + idx + '" data-cv-key="target">' +
                  ['row', 'cell', 'card'].map(function (t) { return '<option value="' + t + '"' + (cv.target === t ? ' selected' : '') + '>' + t + '</option>'; }).join('') +
                '</select></td>' +
                '<td><select class="ms-select mono text-xs" style="min-height:30px;width:130px;" data-cv-idx="' + idx + '" data-cv-when="field">' + fieldOpts(when.field) + '</select></td>' +
                '<td><div style="display:flex;gap:4px;">' +
                  '<select class="ms-select mono text-xs" style="min-height:30px;width:96px;" data-cv-idx="' + idx + '" data-cv-when="op">' +
                    root.MetaEngine.CONDITION_OPS.map(function (op) { return '<option value="' + op + '"' + (when.op === op ? ' selected' : '') + '>' + op + '</option>'; }).join('') +
                  '</select>' +
                  '<input class="ms-input mono text-xs" style="min-height:30px;width:96px;" data-cv-idx="' + idx + '" data-cv-when="value" value="' + w.esc(when.value == null ? '' : when.value) + '" placeholder="val" />' +
                '</div></td>' +
                '<td><select class="ms-select mono text-xs" style="min-height:30px;width:92px;" data-cv-idx="' + idx + '" data-cv-key="style">' +
                  ['accent', 'ok', 'warn', 'danger', 'info', 'muted'].map(function (st) { return '<option value="' + st + '"' + (cv.style === st ? ' selected' : '') + '>' + st + '</option>'; }).join('') +
                '</select></td>' +
                '<td><input class="ms-input text-xs" style="min-height:30px;width:100px;" data-cv-idx="' + idx + '" data-cv-key="label" value="' + w.esc(cv.label || '') + '" placeholder="Badge" /></td>' +
                '<td><button type="button" class="ms-btn ms-btn-sm ms-btn-danger" data-cv-del="' + idx + '">×</button></td>' +
              '</tr>';
            }).join('') +
          '</tbody></table></div>') +
      '</section>'
    );
  }

  function renderJsonTab(w) {
    return (
      '<section class="ms-surface">' +
        '<div class="ms-surface-head">' +
          '<h2 class="ms-surface-title">Raw Metadata JSON Schema</h2>' +
          '<div class="ms-row-actions">' +
            '<button type="button" class="ms-btn ms-btn-sm" id="ms-json-load-orig">Load Uploaded Original</button>' +
            '<button type="button" class="ms-btn ms-btn-sm" id="ms-json-load-enh">Load Enhanced v2</button>' +
            '<button type="button" class="ms-btn ms-btn-sm" id="ms-json-format">Format</button>' +
            '<button type="button" class="ms-btn ms-btn-sm" id="ms-json-validate">Validate</button>' +
          '</div>' +
        '</div>' +
        '<div class="ms-surface-body" style="display:flex;flex-direction:column;gap:12px;">' +
          (jsonErrors.length ? '<div class="ms-alert ms-alert-danger"><strong>Schema Validation Errors</strong>' + jsonErrors.map(function (e) { return '<span>' + w.esc(e) + '</span>'; }).join('') + '</div>' : '') +
          '<textarea id="ms-json-textarea" class="ms-json-editor" spellcheck="false">' + w.esc(jsonDraft) + '</textarea>' +
        '</div>' +
      '</section>'
    );
  }

  function renderEditor(container, rerender) {
    var w = root.MetaWidgets;
    var client = root.MetaApiClient;
    var engine = root.MetaEngine;
    var s = ensureDraft();

    var tabHtml = '';
    if (activeTab === 'entity') tabHtml = renderEntityTab(s, w);
    else if (activeTab === 'fields') tabHtml = renderFieldsTab(s, w);
    else if (activeTab === 'rules') tabHtml = renderBusinessRulesTab(s, w);
    else if (activeTab === 'views') tabHtml = renderConditionalViewsTab(s, w);
    else tabHtml = renderJsonTab(w);

    container.innerHTML =
      '<div class="ms-page-head">' +
        '<div>' +
          '<h1 class="ms-page-title">Metadata Editor · ' + w.esc(s.title) + '</h1>' +
          '<p class="ms-page-sub">Modify fields, widgets, validation, field rules, business rules, and conditional data views. Apply changes to hot-reload the generic CRUD UI.</p>' +
        '</div>' +
        '<div class="ms-page-actions">' +
          '<button type="button" class="ms-btn" id="ms-ed-export">' + w.icon('download') + 'Export JSON</button>' +
          '<button type="button" class="ms-btn" id="ms-ed-discard">Reset Draft</button>' +
          '<button type="button" class="ms-btn ms-btn-primary" id="ms-ed-apply">Apply Schema</button>' +
        '</div>' +
      '</div>' +

      '<div class="ms-surface" style="overflow:hidden;">' +
        '<div class="ms-tabs" role="tablist">' +
          [
            { id: 'fields', label: 'Fields & Validation' },
            { id: 'entity', label: 'Entity & API' },
            { id: 'rules', label: 'Business Rules' },
            { id: 'views', label: 'Conditional Views' },
            { id: 'json', label: 'Raw JSON' },
          ].map(function (t) {
            return '<button type="button" class="ms-tab-btn' + (activeTab === t.id ? ' is-active' : '') + '" data-ed-tab="' + t.id + '">' + t.label + '</button>';
          }).join('') +
        '</div>' +
      '</div>' +

      '<div>' + tabHtml + '</div>';

    container.querySelectorAll('[data-ed-tab]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (activeTab === 'json') {
          var ta = container.querySelector('#ms-json-textarea');
          if (ta) {
            jsonDraft = ta.value;
            try { draftSchema = JSON.parse(jsonDraft); jsonErrors = []; } catch { /* keep raw */ }
          }
        } else {
          syncJsonFromDraft();
        }
        activeTab = btn.getAttribute('data-ed-tab');
        rerender();
      });
    });

    container.querySelector('#ms-ed-export').addEventListener('click', function () {
      downloadJsonFile(draftSchema.table + '_meta.json', draftSchema);
      w.toast('Exported ' + draftSchema.table + '_meta.json');
    });

    container.querySelector('#ms-ed-discard').addEventListener('click', function () {
      draftSchema = root.MetaSchemas.clone(client.getActiveSchema());
      syncJsonFromDraft();
      jsonErrors = [];
      w.toast('Draft reset to active schema.');
      rerender();
    });

    container.querySelector('#ms-ed-apply').addEventListener('click', function () {
      var candidate = draftSchema;
      if (activeTab === 'json') {
        var ta = container.querySelector('#ms-json-textarea');
        jsonDraft = ta ? ta.value : jsonDraft;
        try {
          candidate = JSON.parse(jsonDraft);
        } catch (err) {
          jsonErrors = ['Invalid JSON syntax: ' + err.message];
          w.toast('Fix JSON syntax error before applying.', true);
          rerender();
          return;
        }
      }
      var res = client.saveSchema(candidate);
      if (!res.ok) {
        jsonErrors = res.errors;
        w.toast(res.errors[0] || 'Schema validation failed.', true);
        if (activeTab === 'json') rerender();
        return;
      }
      draftSchema = root.MetaSchemas.clone(candidate);
      draftTableKey = candidate.table;
      syncJsonFromDraft();
      jsonErrors = [];
      w.toast('Schema applied to live ' + candidate.title + ' module.');
      rerender();
    });

    // Entity bindings
    container.querySelectorAll('[data-ent]').forEach(function (el) {
      el.addEventListener('change', function () { draftSchema[el.getAttribute('data-ent')] = el.value; syncJsonFromDraft(); });
    });
    container.querySelectorAll('[data-grid]').forEach(function (el) {
      el.addEventListener('change', function () {
        var k = el.getAttribute('data-grid');
        draftSchema.grid[k] = k === 'pageSize' ? Number(el.value) : el.value;
        syncJsonFromDraft();
      });
    });
    container.querySelectorAll('[data-sort]').forEach(function (el) {
      el.addEventListener('change', function () {
        draftSchema.grid.defaultSort[el.getAttribute('data-sort')] = el.value;
        syncJsonFromDraft();
      });
    });
    container.querySelectorAll('[data-api-idx]').forEach(function (el) {
      el.addEventListener('change', function () {
        var idx = Number(el.getAttribute('data-api-idx'));
        var key = el.getAttribute('data-api-key');
        draftSchema.api[idx][key] = el.type === 'checkbox' ? el.checked : el.value;
        syncJsonFromDraft();
      });
    });

    // Fields bindings
    container.querySelectorAll('[data-sel-fld]').forEach(function (btn) {
      btn.addEventListener('click', function () { selectedFieldIdx = Number(btn.getAttribute('data-sel-fld')); rerender(); });
    });

    var addFieldBtn = container.querySelector('#ms-add-field');
    if (addFieldBtn) {
      addFieldBtn.addEventListener('click', function () {
        var n = 'custom_field_' + (draftSchema.fields.length + 1);
        draftSchema.fields.push({
          name: n,
          label: 'Custom Field ' + (draftSchema.fields.length + 1),
          section: (draftSchema.sections && draftSchema.sections[0] && draftSchema.sections[0].id) || 'basic',
          type: 'string',
          format: 'string',
          widget: 'text',
          security: { permissions: { read: 'module.read', create: 'module.create', update: 'module.update' }, masking: { enabled: false, strategy: 'none' } },
          ui: { label: 'Custom Field ' + (draftSchema.fields.length + 1), placeholder: 'Enter value', helperText: '' },
          visibility: { show: ['create', 'edit', 'table', 'detail'], required: [], readOnly: [] },
          validationRules: [],
          rules: [],
        });
        selectedFieldIdx = draftSchema.fields.length - 1;
        syncJsonFromDraft();
        rerender();
      });
    }

    var delFieldBtn = container.querySelector('#ms-del-field');
    if (delFieldBtn) {
      delFieldBtn.addEventListener('click', function () {
        if (draftSchema.fields.length <= 1) { w.toast('At least one field is required.', true); return; }
        draftSchema.fields.splice(selectedFieldIdx, 1);
        selectedFieldIdx = Math.max(0, selectedFieldIdx - 1);
        syncJsonFromDraft();
        rerender();
      });
    }

    var activeField = draftSchema.fields[selectedFieldIdx];
    if (activeField) {
      container.querySelectorAll('[data-f-prop]').forEach(function (el) {
        el.addEventListener('change', function () {
          var k = el.getAttribute('data-f-prop');
          activeField[k] = el.value;
          if (k === 'label') { activeField.ui = activeField.ui || {}; activeField.ui.label = el.value; }
          syncJsonFromDraft();
          rerender();
        });
      });
      container.querySelectorAll('[data-f-ui]').forEach(function (el) {
        el.addEventListener('change', function () {
          activeField.ui = activeField.ui || {};
          activeField.ui[el.getAttribute('data-f-ui')] = el.value;
          syncJsonFromDraft();
        });
      });
      container.querySelectorAll('[data-f-mask]').forEach(function (el) {
        el.addEventListener('change', function () {
          activeField.security = activeField.security || {};
          activeField.security.masking = { enabled: el.value !== 'none', strategy: el.value };
          syncJsonFromDraft();
        });
      });
      container.querySelectorAll('[data-vis]').forEach(function (chk) {
        chk.addEventListener('change', function () {
          var parts = chk.getAttribute('data-vis').split(':');
          activeField.visibility = activeField.visibility || { show: [], required: [], readOnly: [] };
          activeField.visibility[parts[0]] = toggleInArray(activeField.visibility[parts[0]], parts[1], chk.checked);
          syncJsonFromDraft();
        });
      });
      var qsChk = container.querySelector('#ms-fld-quicksearch');
      if (qsChk) {
        qsChk.addEventListener('change', function () {
          draftSchema.search = draftSchema.search || { quickSearch: [], filters: [] };
          draftSchema.search.quickSearch = toggleInArray(draftSchema.search.quickSearch, activeField.name, qsChk.checked);
          syncJsonFromDraft();
        });
      }
      var addVr = container.querySelector('#ms-add-vrule');
      if (addVr) {
        addVr.addEventListener('click', function () {
          activeField.validationRules = activeField.validationRules || [];
          activeField.validationRules.push({ type: 'minLength', value: 3, message: '' });
          syncJsonFromDraft();
          rerender();
        });
      }
      container.querySelectorAll('[data-vr-idx]').forEach(function (el) {
        el.addEventListener('change', function () {
          var idx = Number(el.getAttribute('data-vr-idx'));
          var key = el.getAttribute('data-vr-key');
          activeField.validationRules[idx][key] = key === 'value' && !isNaN(Number(el.value)) && el.value.trim() !== '' ? Number(el.value) : el.value;
          syncJsonFromDraft();
        });
      });
      container.querySelectorAll('[data-vr-del]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          activeField.validationRules.splice(Number(btn.getAttribute('data-vr-del')), 1);
          syncJsonFromDraft();
          rerender();
        });
      });
    }

    // Business rules bindings
    var addBr = container.querySelector('#ms-add-br');
    if (addBr) {
      addBr.addEventListener('click', function () {
        draftSchema.businessRules.push({
          id: 'br_' + Date.now(),
          name: 'New Business Rule',
          trigger: 'beforeSave',
          severity: 'warning',
          when: { field: (draftSchema.fields[0] && draftSchema.fields[0].name) || 'name', op: 'isEmpty' },
          message: 'Describe business rule warning or error here.',
          enabled: true,
        });
        syncJsonFromDraft();
        rerender();
      });
    }
    container.querySelectorAll('[data-br-idx]').forEach(function (el) {
      el.addEventListener('change', function () {
        var idx = Number(el.getAttribute('data-br-idx'));
        var key = el.getAttribute('data-br-key');
        draftSchema.businessRules[idx][key] = el.type === 'checkbox' ? el.checked : el.value;
        syncJsonFromDraft();
      });
    });
    container.querySelectorAll('[data-br-del]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        draftSchema.businessRules.splice(Number(btn.getAttribute('data-br-del')), 1);
        syncJsonFromDraft();
        rerender();
      });
    });

    // Conditional views bindings
    var addCv = container.querySelector('#ms-add-cv');
    if (addCv) {
      addCv.addEventListener('click', function () {
        draftSchema.conditionalViews.push({
          id: 'cv_' + Date.now(),
          name: 'New Condition',
          target: 'row',
          when: { field: 'category', op: 'eq', value: 'Core' },
          style: 'accent',
          label: 'Highlighted',
          enabled: true,
        });
        syncJsonFromDraft();
        rerender();
      });
    }
    container.querySelectorAll('[data-cv-idx]').forEach(function (el) {
      el.addEventListener('change', function () {
        var idx = Number(el.getAttribute('data-cv-idx'));
        var cv = draftSchema.conditionalViews[idx];
        var key = el.getAttribute('data-cv-key');
        var wk = el.getAttribute('data-cv-when');
        if (key) cv[key] = el.type === 'checkbox' ? el.checked : el.value;
        if (wk) {
          cv.when = cv.when || {};
          if (wk === 'value' && (el.value === 'true' || el.value === 'false')) cv.when[wk] = el.value === 'true';
          else if (wk === 'value' && el.value !== '' && !isNaN(Number(el.value))) cv.when[wk] = Number(el.value);
          else cv.when[wk] = el.value;
        }
        syncJsonFromDraft();
      });
    });
    container.querySelectorAll('[data-cv-del]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        draftSchema.conditionalViews.splice(Number(btn.getAttribute('data-cv-del')), 1);
        syncJsonFromDraft();
        rerender();
      });
    });

    // JSON Tab bindings
    var fmtBtn = container.querySelector('#ms-json-format');
    if (fmtBtn) {
      fmtBtn.addEventListener('click', function () {
        var ta = container.querySelector('#ms-json-textarea');
        try {
          draftSchema = JSON.parse(ta.value);
          jsonDraft = JSON.stringify(draftSchema, null, 2);
          jsonErrors = [];
          rerender();
        } catch (err) {
          jsonErrors = ['Invalid JSON: ' + err.message];
          rerender();
        }
      });
    }
    var valBtn = container.querySelector('#ms-json-validate');
    if (valBtn) {
      valBtn.addEventListener('click', function () {
        var ta = container.querySelector('#ms-json-textarea');
        try {
          var parsed = JSON.parse(ta.value);
          var check = engine.validateSchema(parsed);
          jsonDraft = ta.value;
          jsonErrors = check.errors;
          if (check.ok) w.toast('Schema JSON is valid.');
          else w.toast(check.errors.length + ' validation error(s) found.', true);
          rerender();
        } catch (err) {
          jsonDraft = ta.value;
          jsonErrors = ['Invalid JSON: ' + err.message];
          rerender();
        }
      });
    }
    var loadOrig = container.querySelector('#ms-json-load-orig');
    if (loadOrig) {
      loadOrig.addEventListener('click', async function () {
        try {
          var r = await fetch('./assets/aistudio/module_meta_9a92ca88.json');
          var raw = await r.json();
          draftSchema = raw;
          jsonDraft = JSON.stringify(raw, null, 2);
          jsonErrors = [];
          w.toast('Loaded original uploaded module_meta_9a92ca88.json');
          rerender();
        } catch {
          w.toast('Could not load original schema file.', true);
        }
      });
    }
    var loadEnh = container.querySelector('#ms-json-load-enh');
    if (loadEnh) {
      loadEnh.addEventListener('click', function () {
        draftSchema = root.MetaSchemas.clone(root.MetaSchemas.ENHANCED_MODULE_SCHEMA);
        jsonDraft = JSON.stringify(draftSchema, null, 2);
        jsonErrors = [];
        w.toast('Loaded enhanced Module v2.0 schema.');
        rerender();
      });
    }
  }

  root.MetaEditorView = { renderEditor: renderEditor };
})(typeof window !== 'undefined' ? window : globalThis);
