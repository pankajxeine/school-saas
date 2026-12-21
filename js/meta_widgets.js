/* ==========================================================================
   MetaStudio Generic Metadata-Driven Widget Engine
   Renders KPI Statistics, Quick Search, Dynamic Filters, Table/Cards Lists,
   Detail View, and Create/Edit Forms purely from Metadata JSON Schema.
   ========================================================================== */

(function (root) {
  'use strict';

  function esc(v) {
    return String(v == null ? '' : v)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function icon(name) {
    var paths = {
      database: '<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v6c0 1.66 3.58 3 8 3s8-1.34 8-3V5"/><path d="M4 11v6c0 1.66 3.58 3 8 3s8-1.34 8-3v-6"/>',
      code: '<polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/>',
      terminal: '<polyline points="4 17 10 11 4 5"/><line x1="12" y1="19" x2="20" y2="19"/>',
      shield: '<path d="M12 3l7 3v5c0 5-3.5 8.5-7 10-3.5-1.5-7-5-7-10V6l7-3z"/>',
      plus: '<line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>',
      menu: '<line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/>',
      x: '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>',
      refresh: '<polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/>',
      download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>',
      layers: '<polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/>',
      apps: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
      search: '<circle cx="11" cy="11" r="7"/><line x1="20" y1="20" x2="16.2" y2="16.2"/>',
      workflow: '<rect x="3" y="4" width="6" height="5" rx="1"/><rect x="15" y="4" width="6" height="5" rx="1"/><rect x="9" y="15" width="6" height="5" rx="1"/><path d="M9 6.5h6M6 9v2.5a2 2 0 0 0 2 2h4v1.5M18 9v2.5a2 2 0 0 1-2 2h-4"/>',
      play: '<polygon points="6 4 20 12 6 20 6 4"/>',
      trash: '<polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>',
      copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
      bolt: '<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>',
      save: '<path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/>',
      check: '<polyline points="20 6 9 17 4 12"/>',
      layout: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/><path d="M10 6.5h4a2 2 0 0 1 2 2V14"/>',
    };
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (paths[name] || paths.database) + '</svg>';
  }

  function toast(message, isError) {
    var host = document.getElementById('ms-toast-host');
    if (!host) return;
    var el = document.createElement('div');
    el.className = 'ms-toast' + (isError ? ' is-error' : '');
    el.textContent = message;
    host.appendChild(el);
    setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 3400);
  }

  function closeModal() {
    var rootEl = document.getElementById('ms-modal-root');
    if (!rootEl) return;
    rootEl.innerHTML = '';
    rootEl.setAttribute('aria-hidden', 'true');
  }

  function openModal(opts) {
    var rootEl = document.getElementById('ms-modal-root');
    if (!rootEl) return null;
    rootEl.setAttribute('aria-hidden', 'false');
    rootEl.innerHTML =
      '<div class="ms-modal-backdrop" id="ms-modal-backdrop">' +
        '<div class="ms-modal" role="dialog" aria-modal="true" aria-labelledby="ms-modal-title">' +
          '<div class="ms-modal-head">' +
            '<h2 class="ms-modal-title" id="ms-modal-title">' + esc(opts.title) + '</h2>' +
            '<button type="button" class="ms-icon-btn" id="ms-modal-x" aria-label="Close modal">' + icon('x') + '</button>' +
          '</div>' +
          '<div class="ms-modal-body" id="ms-modal-body">' + (opts.bodyHtml || '') + '</div>' +
          (opts.footHtml !== undefined ? '<div class="ms-modal-foot" id="ms-modal-foot">' + opts.footHtml + '</div>' : '') +
        '</div>' +
      '</div>';

    rootEl.querySelector('#ms-modal-x').addEventListener('click', closeModal);
    rootEl.querySelector('#ms-modal-backdrop').addEventListener('click', function (e) {
      if (e.target.id === 'ms-modal-backdrop') closeModal();
    });
    return rootEl;
  }

  function formatCellValue(field, rawValue, lookupMaps, condCell) {
    var engine = root.MetaEngine;
    if (condCell && condCell.hidden) return '<span class="muted">—</span>';

    var text = '';
    if (rawValue === null || rawValue === undefined || rawValue === '') {
      return '<span class="muted">—</span>';
    }

    if (field.widget === 'switch' || field.type === 'boolean') {
      var truthy = rawValue === true || rawValue === 'true';
      var tone = field.name === 'is_active' ? (truthy ? 'ok' : 'muted') : (truthy ? 'accent' : 'muted');
      var label = field.name === 'is_active' ? (truthy ? 'Active' : 'Inactive') : (truthy ? 'Yes' : 'No');
      return '<span class="ms-status ms-tone-' + tone + '"><span class="ms-dot"></span>' + label + '</span>';
    }

    if (field.widget === 'reference' && lookupMaps && lookupMaps[field.name]) {
      text = lookupMaps[field.name][String(rawValue)] || engine.applyMasking(rawValue, field.security && field.security.masking);
    } else if (field.type === 'datetime' || field.widget === 'datetime') {
      var d = new Date(rawValue);
      text = isNaN(d.getTime()) ? String(rawValue) : d.toISOString().replace('T', ' ').slice(0, 16);
    } else {
      text = engine.applyMasking(rawValue, field.security && field.security.masking);
    }

    var prefix = (condCell && condCell.prefix) || '';
    var suffix = (condCell && condCell.suffix) || '';
    var cls = '';
    if (condCell && condCell.style) cls += ' ms-tone-' + condCell.style + ' ms-cell-primary';
    if (field.name === 'record_code' || field.name === 'module_code' || field.name === 'app_code' || field.type === 'uuid' || field.type === 'integer') {
      cls += ' mono';
    }

    return '<span class="' + cls.trim() + '">' + esc(prefix + text + suffix) + '</span>';
  }

  function toneToRowClass(tone) {
    if (!tone) return '';
    return 'ms-row-' + tone;
  }

  function statColorClass(color) {
    if (color === 'primary') return 'is-primary';
    if (color === 'ok' || color === 'success') return 'is-ok';
    if (color === 'warn' || color === 'warning') return 'is-warn';
    if (color === 'info') return 'is-info';
    return '';
  }

  // Per-table list view state
  var viewStateByTable = {};

  function getViewState(schema) {
    var key = schema.table;
    if (!viewStateByTable[key]) {
      var defSort = (schema.grid && schema.grid.defaultSort) || {};
      viewStateByTable[key] = {
        viewMode: (schema.grid && schema.grid.defaultView) || (typeof window !== 'undefined' && window.innerWidth <= 820 ? 'cards' : 'table'),
        search: '',
        filters: {},
        sortField: defSort.field || schema.primaryKey,
        sortDir: defSort.direction || 'asc',
        page: 1,
        pageSize: (schema.grid && schema.grid.pageSize) || 8,
      };
    }
    return viewStateByTable[key];
  }

  function renderFormField(field, value, fieldState, errors, lookupOptions) {
    var label = (field.ui && field.ui.label) || field.label || field.name;
    var placeholder = (field.ui && field.ui.placeholder) || '';
    var isInvalid = errors && errors.length > 0;
    var reqMark = fieldState.required ? '<span class="ms-req" aria-hidden="true">*</span>' : '';
    var dis = fieldState.readOnly ? ' disabled' : '';
    var ro = fieldState.readOnly ? ' readonly' : '';
    var invalidCls = isInvalid ? ' is-invalid' : '';
    var inputId = 'ms-fld-' + field.name;
    var control = '';

    if (field.widget === 'switch' || field.type === 'boolean') {
      var checked = value === true || value === 'true';
      control =
        '<label class="ms-switch-row" for="' + inputId + '">' +
          '<span class="text-sm secondary">' + esc(checked ? 'Enabled' : 'Disabled') + '</span>' +
          '<input id="' + inputId + '" type="checkbox" class="ms-switch" data-fld="' + esc(field.name) + '"' + (checked ? ' checked' : '') + dis + ' />' +
        '</label>';
    } else if (field.widget === 'textarea') {
      control = '<textarea id="' + inputId + '" class="ms-textarea' + invalidCls + '" data-fld="' + esc(field.name) + '" placeholder="' + esc(placeholder) + '"' + ro + '>' + esc(value == null ? '' : value) + '</textarea>';
    } else if (field.widget === 'select') {
      var opts = Array.isArray(field.options) ? field.options : [];
      control = '<select id="' + inputId + '" class="ms-select' + invalidCls + '" data-fld="' + esc(field.name) + '"' + dis + '>' +
        '<option value="">' + esc(placeholder || 'Select ' + label) + '</option>' +
        opts.map(function (o) {
          var ov = typeof o === 'string' ? o : o.value;
          var ol = typeof o === 'string' ? o : (o.label || o.value);
          return '<option value="' + esc(ov) + '"' + (String(value) === String(ov) ? ' selected' : '') + '>' + esc(ol) + '</option>';
        }).join('') +
      '</select>';
    } else if (field.widget === 'reference') {
      var rOpts = (lookupOptions && lookupOptions[field.name]) || [];
      var vf = (field.reference && field.reference.lookup && field.reference.lookup.valueField) || 'id';
      var df = (field.reference && field.reference.lookup && field.reference.lookup.displayField) || 'name';
      control = '<select id="' + inputId + '" class="ms-select' + invalidCls + '" data-fld="' + esc(field.name) + '"' + dis + '>' +
        '<option value="">' + esc(placeholder || 'Select ' + label) + '</option>' +
        rOpts.map(function (row) {
          return '<option value="' + esc(row[vf]) + '"' + (String(value) === String(row[vf]) ? ' selected' : '') + '>' + esc(row[df] || row[vf]) + '</option>';
        }).join('') +
      '</select>';
    } else if (field.widget === 'number' || field.type === 'integer' || field.type === 'number') {
      control = '<input id="' + inputId + '" type="number" step="' + (field.type === 'integer' ? '1' : 'any') + '" class="ms-input mono' + invalidCls + '" data-fld="' + esc(field.name) + '" value="' + esc(value == null ? '' : value) + '" placeholder="' + esc(placeholder) + '"' + ro + ' />';
    } else if (field.widget === 'datetime') {
      control = '<input id="' + inputId + '" type="text" class="ms-input mono' + invalidCls + '" data-fld="' + esc(field.name) + '" value="' + esc(value == null ? '' : value) + '" placeholder="YYYY-MM-DDTHH:mm:ssZ"' + ro + ' />';
    } else {
      control = '<input id="' + inputId + '" type="text" class="ms-input' + invalidCls + '" data-fld="' + esc(field.name) + '" value="' + esc(value == null ? '' : value) + '" placeholder="' + esc(placeholder) + '"' + ro + ' />';
    }

    var fullCls = field.widget === 'textarea' ? ' full' : '';
    return (
      '<div class="ms-field' + fullCls + '">' +
        '<label class="ms-label" for="' + inputId + '"><span>' + esc(label) + reqMark + '</span>' +
          (fieldState.readOnly ? '<span class="mono text-xs muted">read-only</span>' : '') +
        '</label>' +
        control +
        (isInvalid
          ? '<span class="ms-error-msg">' + esc(errors[0]) + '</span>'
          : (fieldState.helperText ? '<span class="ms-helper">' + esc(fieldState.helperText) + '</span>' : '')) +
      '</div>'
    );
  }

  async function openRecordForm(schema, mode, existingRecord, onSaved) {
    var engine = root.MetaEngine;
    var client = root.MetaApiClient;
    var state = client.getState();

    // Fetch remote reference lookup options declared in metadata
    var lookupOptions = {};
    for (var i = 0; i < schema.fields.length; i++) {
      var f = schema.fields[i];
      if (f.widget === 'reference' && f.reference && f.reference.lookup) {
        lookupOptions[f.name] = await client.fetchLookup(f.reference.lookup);
      }
    }

    var draft = {};
    if (mode === 'edit' && existingRecord) {
      draft = JSON.parse(JSON.stringify(existingRecord));
    } else {
      schema.fields.forEach(function (f) {
        if (f.default !== undefined) draft[f.name] = f.default;
        else if (f.type === 'boolean') draft[f.name] = false;
        else draft[f.name] = '';
      });
    }

    var lastValidation = null;
    var showErrors = false;

    function buildFormBody() {
      var ev = engine.validateRecord(schema, draft, mode, state.permissions, state.data[schema.table] || []);
      // sync any rule-derived values directly into draft
      schema.fields.forEach(function (f) {
        var st = ev.fieldStates[f.name];
        if (st.derivedValue !== undefined) draft[f.name] = st.derivedValue;
      });
      lastValidation = ev;

      var banners = '';
      if (showErrors && ev.businessErrors.length) {
        banners += '<div class="ms-alert ms-alert-danger"><strong>Business Rule Blocked Save</strong>' +
          ev.businessErrors.map(function (b) { return '<span>' + esc(b.message) + '</span>'; }).join('') +
        '</div>';
      }
      if (ev.businessWarnings.length) {
        banners += '<div class="ms-alert ms-alert-warn"><strong>Rule Warning</strong>' +
          ev.businessWarnings.map(function (w) { return '<span>' + esc(w.message) + '</span>'; }).join('') +
        '</div>';
      }

      var sections = Array.isArray(schema.sections) && schema.sections.length
        ? schema.sections
        : [{ id: 'basic', title: 'Basic', columns: 2 }];

      var sectionHtml = sections.map(function (sec) {
        var secFields = schema.fields.filter(function (f) {
          return (f.section || sections[0].id) === sec.id && ev.fieldStates[f.name] && ev.fieldStates[f.name].visible;
        });
        if (!secFields.length) return '';
        return '<div class="ms-section-block">' +
          '<h3 class="ms-section-title">' + esc(sec.title) + '</h3>' +
          '<div class="ms-form-grid' + (sec.columns === 1 ? ' cols-1' : '') + '">' +
            secFields.map(function (f) {
              return renderFormField(f, draft[f.name], ev.fieldStates[f.name], showErrors ? ev.fieldErrors[f.name] : [], lookupOptions);
            }).join('') +
          '</div>' +
        '</div>';
      }).join('');

      return banners + sectionHtml;
    }

    var pk = schema.primaryKey;
    var opDef = engine.getApiOp(schema, mode === 'create' ? 'create' : 'update');
    var opLabel = opDef ? (opDef.method + ' ' + opDef.path) : '';

    var modal = openModal({
      title: (mode === 'create' ? 'Create ' : 'Edit ') + schema.title + (opLabel ? ' · ' + opLabel : ''),
      bodyHtml: '<div id="ms-dynamic-form">' + buildFormBody() + '</div>',
      footHtml:
        '<button type="button" class="ms-btn" id="ms-form-cancel">Cancel</button>' +
        '<button type="button" class="ms-btn ms-btn-primary" id="ms-form-save">' + (mode === 'create' ? 'Create Record' : 'Save Changes') + '</button>',
    });

    function bindFormInputs() {
      var host = modal.querySelector('#ms-dynamic-form');
      host.querySelectorAll('[data-fld]').forEach(function (el) {
        var fname = el.getAttribute('data-fld');
        var fDef = schema.fields.find(function (f) { return f.name === fname; });
        var evt = (el.type === 'checkbox' || el.tagName === 'SELECT') ? 'change' : 'input';
        el.addEventListener(evt, function () {
          if (el.type === 'checkbox') draft[fname] = el.checked;
          else if (fDef && (fDef.type === 'integer' || fDef.type === 'number')) draft[fname] = el.value === '' ? '' : Number(el.value);
          else draft[fname] = el.value;

          // Re-render form only when checkboxes/selects/numbers change to keep typing focus smooth
          if (evt === 'change' || (fDef && fDef.name === 'sort_order')) {
            host.innerHTML = buildFormBody();
            bindFormInputs();
          } else {
            lastValidation = engine.validateRecord(schema, draft, mode, state.permissions, state.data[schema.table] || []);
          }
        });
      });
    }

    bindFormInputs();
    modal.querySelector('#ms-form-cancel').addEventListener('click', closeModal);
    modal.querySelector('#ms-form-save').addEventListener('click', async function () {
      showErrors = true;
      var host = modal.querySelector('#ms-dynamic-form');
      host.innerHTML = buildFormBody();
      bindFormInputs();

      if (!lastValidation.ok) {
        toast('Fix validation or business rule errors before saving.', true);
        return;
      }

      var saveBtn = modal.querySelector('#ms-form-save');
      saveBtn.disabled = true;
      var res = await client.execute(schema, mode === 'create' ? 'create' : 'update', {
        id: existingRecord ? existingRecord[pk] : undefined,
        body: lastValidation.record,
      });
      saveBtn.disabled = false;

      if (!res.ok) {
        if (res.validation) {
          host.innerHTML = buildFormBody();
          bindFormInputs();
        }
        toast(res.error || 'Save failed.', true);
        return;
      }

      closeModal();
      var wfSum = (res.payload && res.payload.workflowSummary) || null;
      var wfNote = wfSum && wfSum.ran ? (' · ' + wfSum.ran + ' workflow' + (wfSum.ran > 1 ? 's' : '') + ' ran') : '';
      var warnNote = (res.payload && res.payload.warnings && res.payload.warnings.length)
        ? ' (' + res.payload.warnings[0].message + ')'
        : '';
      toast(schema.title + ' ' + (mode === 'create' ? 'created' : 'updated') + '.' + wfNote + warnNote);
      if (onSaved) onSaved(res.payload.data);
    });
  }

  async function openDetailModal(schema, id, onChanged) {
    var engine = root.MetaEngine;
    var client = root.MetaApiClient;
    var state = client.getState();

    var res = await client.execute(schema, 'detail', { id: id });
    if (!res.ok) {
      toast(res.error || 'Unable to load record.', true);
      return;
    }

    var record = res.payload.data;
    var lookupMaps = client.buildLookupMaps(schema);
    var fieldStates = engine.evaluateFieldRules(schema, record, 'detail', state.permissions);
    var cond = engine.evaluateConditionalViews(schema, record);
    var sections = Array.isArray(schema.sections) && schema.sections.length
      ? schema.sections
      : [{ id: 'basic', title: 'Basic', columns: 2 }];

    var rowLabelsHtml = cond.rowLabels.length
      ? '<div class="ms-alert ms-alert-' + (cond.rowTone === 'muted' ? 'info' : (cond.rowTone || 'info')) + '">' +
          'Conditional view states: ' + cond.rowLabels.map(function (l) { return esc(l.label); }).join(' · ') +
        '</div>'
      : '';

    var bodyHtml = rowLabelsHtml + sections.map(function (sec) {
      var fields = schema.fields.filter(function (f) {
        return (f.section || sections[0].id) === sec.id && fieldStates[f.name] && fieldStates[f.name].visible;
      });
      if (!fields.length) return '';
      return '<div class="ms-section-block">' +
        '<h3 class="ms-section-title">' + esc(sec.title) + '</h3>' +
        '<div class="ms-detail-grid">' +
          fields.map(function (f) {
            var label = (f.ui && f.ui.label) || f.label || f.name;
            var valHtml = formatCellValue(f, record[f.name], lookupMaps, cond.cells[f.name]);
            return '<div class="ms-detail-item"><span class="ms-detail-label">' + esc(label) + '</span><div class="ms-detail-val">' + valHtml + '</div></div>';
          }).join('') +
        '</div>' +
      '</div>';
    }).join('');

    var canEdit = !!engine.getApiOp(schema, 'update') && engine.getApiOp(schema, 'update').enabled !== false;
    var canDel = !!engine.getApiOp(schema, 'delete') && engine.getApiOp(schema, 'delete').enabled !== false;

    var modal = openModal({
      title: engine.resolveRecordTitle(schema, record),
      bodyHtml: bodyHtml,
      footHtml:
        (canDel ? '<button type="button" class="ms-btn ms-btn-danger" id="ms-det-del" style="margin-right:auto;">Delete</button>' : '') +
        '<button type="button" class="ms-btn" id="ms-det-close">Close</button>' +
        (canEdit ? '<button type="button" class="ms-btn ms-btn-primary" id="ms-det-edit">Edit Record</button>' : ''),
    });

    modal.querySelector('#ms-det-close').addEventListener('click', closeModal);
    var editBtn = modal.querySelector('#ms-det-edit');
    if (editBtn) {
      editBtn.addEventListener('click', function () {
        closeModal();
        openRecordForm(schema, 'edit', record, onChanged);
      });
    }
    var delBtn = modal.querySelector('#ms-det-del');
    if (delBtn) {
      delBtn.addEventListener('click', async function () {
        var delRes = await client.execute(schema, 'delete', { id: record[schema.primaryKey] });
        if (!delRes.ok) {
          toast(delRes.error || 'Delete blocked by rule.', true);
          return;
        }
        closeModal();
        toast(schema.title + ' deleted.');
        if (onChanged) onChanged();
      });
    }
  }

  async function renderGenericModuleView(container, schema) {
    var engine = root.MetaEngine;
    var client = root.MetaApiClient;
    var state = client.getState();
    var vs = getViewState(schema);

    // Fetch lookups for reference filters
    var lookupOptions = {};
    var lookupMaps = client.buildLookupMaps(schema);
    var filterDefs = (schema.search && Array.isArray(schema.search.filters)) ? schema.search.filters : [];
    for (var i = 0; i < filterDefs.length; i++) {
      var fd = filterDefs[i];
      if (fd.widget === 'reference') {
        var fSchema = schema.fields.find(function (f) { return f.name === fd.field; });
        if (fSchema && fSchema.reference && fSchema.reference.lookup) {
          lookupOptions[fd.field] = await client.fetchLookup(fSchema.reference.lookup);
        }
      }
    }

    var res = await client.execute(schema, 'list', {
      queryState: vs,
      query: {
        page: vs.page,
        pageSize: vs.pageSize,
        sort: vs.sortField + ':' + vs.sortDir,
        q: vs.search || undefined,
      },
    });

    if (!res.ok) {
      container.innerHTML =
        '<div class="ms-page-head"><div><h1 class="ms-page-title">' + esc(schema.title) + '</h1></div></div>' +
        '<div class="ms-alert ms-alert-danger"><strong>API Error (' + res.status + ')</strong><span>' + esc(res.error) + '</span></div>';
      return;
    }

    var rows = res.payload.data || [];
    var allRecords = res.payload.allRecords || rows;
    var pagination = res.payload.pagination || { total: rows.length, page: 1, pageSize: vs.pageSize, totalPages: 1 };
    var stats = engine.computeStatistics(schema, allRecords, res.payload.allMatched || rows, pagination);

    var tableStates = engine.evaluateFieldRules(schema, {}, 'table', state.permissions);
    var cols = schema.fields.filter(function (f) { return tableStates[f.name] && tableStates[f.name].visible; });
    var createOp = engine.getApiOp(schema, 'create');
    var canCreate = createOp && createOp.enabled !== false;
    var rowActions = (schema.grid && Array.isArray(schema.grid.rowActions)) ? schema.grid.rowActions : ['detail', 'edit', 'delete'];

    var statCols = Math.min(4, Math.max(1, stats.length));
    var statsHtml = stats.length
      ? '<section class="ms-kpi-strip cols-' + statCols + '">' +
          stats.map(function (st) {
            return '<div class="ms-kpi-cell">' +
              '<div class="ms-kpi-label">' + esc(st.label) + '</div>' +
              '<div class="ms-kpi-value ' + statColorClass(st.color) + '">' + Number(st.value).toLocaleString() + '</div>' +
              '<div class="ms-kpi-sub mono">' + esc(st.source) + '</div>' +
            '</div>';
          }).join('') +
        '</section>'
      : '';

    var filtersHtml = filterDefs.map(function (fd) {
      var cur = vs.filters[fd.field] || '';
      var optsHtml = '<option value="">All ' + esc(fd.label || fd.field) + '</option>';
      if (fd.widget === 'reference') {
        var fSchema = schema.fields.find(function (f) { return f.name === fd.field; });
        var vf = (fSchema && fSchema.reference && fSchema.reference.lookup.valueField) || 'id';
        var df = (fSchema && fSchema.reference && fSchema.reference.lookup.displayField) || 'name';
        optsHtml += (lookupOptions[fd.field] || []).map(function (row) {
          return '<option value="' + esc(row[vf]) + '"' + (String(cur) === String(row[vf]) ? ' selected' : '') + '>' + esc(row[df] || row[vf]) + '</option>';
        }).join('');
      } else {
        optsHtml += (fd.options || []).map(function (o) {
          var ov = typeof o === 'string' ? o : o.value;
          var ol = typeof o === 'string' ? o : (o.label || o.value);
          return '<option value="' + esc(ov) + '"' + (String(cur) === String(ov) ? ' selected' : '') + '>' + esc(ol) + '</option>';
        }).join('');
      }
      return '<div class="ms-filter-field">' +
        '<label class="ms-filter-label" for="ms-flt-' + esc(fd.field) + '">' + esc(fd.label || fd.field) + '</label>' +
        '<select id="ms-flt-' + esc(fd.field) + '" class="ms-select" data-flt-field="' + esc(fd.field) + '">' + optsHtml + '</select>' +
      '</div>';
    }).join('');

    var hasActiveFilter = !!vs.search || Object.keys(vs.filters).some(function (k) { return vs.filters[k] !== '' && vs.filters[k] != null; });

    var listHtml = '';
    if (!rows.length) {
      listHtml = '<div class="ms-empty">No ' + esc(schema.title.toLowerCase()) + ' records match the active search and filters.</div>';
    } else if (vs.viewMode === 'table') {
      listHtml =
        '<div class="ms-table-wrap"><table class="ms-table">' +
          '<thead><tr>' +
            cols.map(function (f) {
              var isSort = vs.sortField === f.name;
              var arrow = isSort ? (vs.sortDir === 'asc' ? ' ↑' : ' ↓') : '';
              return '<th class="is-sortable' + (f.type === 'integer' || f.type === 'number' ? ' num-col' : '') + '" data-sort-field="' + esc(f.name) + '">' + esc((f.ui && f.ui.label) || f.label || f.name) + arrow + '</th>';
            }).join('') +
            '<th>State</th>' +
            '<th>Actions</th>' +
          '</tr></thead>' +
          '<tbody>' +
            rows.map(function (row) {
              var id = row[schema.primaryKey];
              var cond = engine.evaluateConditionalViews(schema, row);
              var rowCls = toneToRowClass(cond.rowTone);
              var stateText = cond.rowLabels.length
                ? cond.rowLabels.map(function (l) { return '<span class="ms-status ms-tone-' + esc(l.style) + '"><span class="ms-dot"></span>' + esc(l.label) + '</span>'; }).join(' ')
                : '<span class="muted text-xs">—</span>';

              return '<tr class="' + rowCls + '">' +
                cols.map(function (f) {
                  return '<td class="' + (f.type === 'integer' || f.type === 'number' ? 'num-col' : '') + '">' + formatCellValue(f, row[f.name], lookupMaps, cond.cells[f.name]) + '</td>';
                }).join('') +
                '<td>' + stateText + '</td>' +
                '<td><div class="ms-row-actions">' +
                  (rowActions.indexOf('detail') !== -1 ? '<button type="button" class="ms-btn ms-btn-sm ms-btn-link" data-act-detail="' + esc(id) + '">View</button>' : '') +
                  (rowActions.indexOf('edit') !== -1 ? '<button type="button" class="ms-btn ms-btn-sm" data-act-edit="' + esc(id) + '">Edit</button>' : '') +
                  (rowActions.indexOf('delete') !== -1 ? '<button type="button" class="ms-btn ms-btn-sm ms-btn-danger" data-act-del="' + esc(id) + '">Delete</button>' : '') +
                '</div></td>' +
              '</tr>';
            }).join('') +
          '</tbody>' +
        '</table></div>';
    } else {
      var cl = (schema.grid && schema.grid.cardLayout) || {};
      var metaFields = Array.isArray(cl.metaFields) ? cl.metaFields : cols.slice(0, 4).map(function (f) { return f.name; });
      listHtml = '<div class="ms-cards-grid">' +
        rows.map(function (row) {
          var id = row[schema.primaryKey];
          var cond = engine.evaluateConditionalViews(schema, row);
          var titleText = engine.resolveRecordTitle(schema, row);
          var subField = cl.subtitleField || schema.primaryKey;
          var descField = cl.descriptionField || 'description';
          return '<article class="ms-card ' + toneToRowClass(cond.cardTone) + '">' +
            '<div class="ms-card-head">' +
              '<div style="min-width:0;">' +
                '<div class="ms-card-title">' + esc(titleText) + '</div>' +
                '<div class="ms-card-meta mono">' + esc(row[subField] || '') + '</div>' +
              '</div>' +
              (cond.rowLabels.length ? '<span class="ms-status ms-tone-' + esc(cond.rowLabels[0].style) + '"><span class="ms-dot"></span>' + esc(cond.rowLabels[0].label) + '</span>' : '') +
            '</div>' +
            (row[descField] ? '<div class="ms-card-desc">' + esc(row[descField]) + '</div>' : '') +
            '<div class="ms-card-kv">' +
              metaFields.map(function (fn) {
                var fd = schema.fields.find(function (f) { return f.name === fn; });
                if (!fd) return '';
                return '<div><div class="ms-detail-label">' + esc((fd.ui && fd.ui.label) || fd.label || fd.name) + '</div>' +
                  '<div class="text-sm">' + formatCellValue(fd, row[fn], lookupMaps, cond.cells[fn]) + '</div></div>';
              }).join('') +
            '</div>' +
            '<div class="ms-card-foot">' +
              '<div class="ms-row-actions">' +
                '<button type="button" class="ms-btn ms-btn-sm ms-btn-link" data-act-detail="' + esc(id) + '">View</button>' +
                '<button type="button" class="ms-btn ms-btn-sm" data-act-edit="' + esc(id) + '">Edit</button>' +
              '</div>' +
              '<button type="button" class="ms-btn ms-btn-sm ms-btn-danger" data-act-del="' + esc(id) + '">Delete</button>' +
            '</div>' +
          '</article>';
        }).join('') +
      '</div>';
    }

    var searchFieldsLabel = ((schema.search && schema.search.quickSearch) || []).join(', ');
    var listOp = engine.getApiOp(schema, 'list');

    container.innerHTML =
      '<div class="ms-page-head">' +
        '<div>' +
          '<h1 class="ms-page-title">' + esc(schema.title) + '</h1>' +
          '<p class="ms-page-sub">' + esc(schema.description || ('Table: ' + schema.table)) + ' · <span class="mono">' + esc((listOp ? listOp.method + ' ' + listOp.path : '')) + '</span></p>' +
        '</div>' +
        '<div class="ms-page-actions">' +
          '<button type="button" class="ms-btn" id="ms-open-editor">' + icon('code') + 'Customize Schema</button>' +
          (canCreate ? '<button type="button" class="ms-btn ms-btn-primary" id="ms-btn-create">' + icon('plus') + 'New ' + esc(schema.title) + '</button>' : '') +
        '</div>' +
      '</div>' +

      statsHtml +

      '<section class="ms-surface">' +
        '<div class="ms-filter-bar">' +
          '<div class="ms-filter-field ms-filter-search">' +
            '<label class="ms-filter-label" for="ms-quick-search" title="Searches: ' + esc(searchFieldsLabel || 'all fields') + '">Quick Search</label>' +
            '<input id="ms-quick-search" type="search" class="ms-input" value="' + esc(vs.search) + '" placeholder="' + esc((schema.search && schema.search.placeholder) || ('Search ' + schema.title + '...')) + '" />' +
          '</div>' +
          filtersHtml +
          (hasActiveFilter ? '<button type="button" class="ms-btn ms-btn-sm" id="ms-clear-filters" style="min-height:36px;">Clear Filters</button>' : '') +
          '<div class="ms-seg" role="group" aria-label="List layout">' +
            '<button type="button" class="ms-seg-btn' + (vs.viewMode === 'table' ? ' is-active' : '') + '" data-view-mode="table">Table</button>' +
            '<button type="button" class="ms-seg-btn' + (vs.viewMode === 'cards' ? ' is-active' : '') + '" data-view-mode="cards">Cards</button>' +
          '</div>' +
        '</div>' +
        listHtml +
        '<div class="ms-pager">' +
          '<span class="tnum">Showing ' + rows.length + ' of ' + pagination.total + ' · Page ' + pagination.page + ' of ' + pagination.totalPages + '</span>' +
          '<div class="ms-row-actions">' +
            '<button type="button" class="ms-btn ms-btn-sm" id="ms-pg-prev"' + (pagination.page <= 1 ? ' disabled' : '') + '>Previous</button>' +
            '<button type="button" class="ms-btn ms-btn-sm" id="ms-pg-next"' + (pagination.page >= pagination.totalPages ? ' disabled' : '') + '>Next</button>' +
          '</div>' +
        '</div>' +
      '</section>';

    function refresh() { renderGenericModuleView(container, schema); }

    container.querySelector('#ms-open-editor').addEventListener('click', function () {
      window.location.hash = '#/editor';
    });

    var createBtn = container.querySelector('#ms-btn-create');
    if (createBtn) {
      createBtn.addEventListener('click', function () {
        openRecordForm(schema, 'create', null, refresh);
      });
    }

    var searchEl = container.querySelector('#ms-quick-search');
    var searchTimer = null;
    searchEl.addEventListener('input', function () {
      vs.search = searchEl.value;
      vs.page = 1;
      clearTimeout(searchTimer);
      searchTimer = setTimeout(function () {
        refresh();
        // restore focus to search box after re-render
        setTimeout(function () {
          var nextEl = document.getElementById('ms-quick-search');
          if (nextEl) { nextEl.focus(); nextEl.setSelectionRange(nextEl.value.length, nextEl.value.length); }
        }, 40);
      }, 220);
    });

    container.querySelectorAll('[data-flt-field]').forEach(function (sel) {
      sel.addEventListener('change', function () {
        var f = sel.getAttribute('data-flt-field');
        vs.filters[f] = sel.value;
        vs.page = 1;
        refresh();
      });
    });

    var clr = container.querySelector('#ms-clear-filters');
    if (clr) {
      clr.addEventListener('click', function () {
        vs.search = '';
        vs.filters = {};
        vs.page = 1;
        refresh();
      });
    }

    container.querySelectorAll('[data-view-mode]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        vs.viewMode = btn.getAttribute('data-view-mode');
        refresh();
      });
    });

    container.querySelectorAll('[data-sort-field]').forEach(function (th) {
      th.addEventListener('click', function () {
        var f = th.getAttribute('data-sort-field');
        if (vs.sortField === f) vs.sortDir = vs.sortDir === 'asc' ? 'desc' : 'asc';
        else { vs.sortField = f; vs.sortDir = 'asc'; }
        refresh();
      });
    });

    var prevBtn = container.querySelector('#ms-pg-prev');
    var nextBtn = container.querySelector('#ms-pg-next');
    if (prevBtn) prevBtn.addEventListener('click', function () { vs.page = Math.max(1, vs.page - 1); refresh(); });
    if (nextBtn) nextBtn.addEventListener('click', function () { vs.page = Math.min(pagination.totalPages, vs.page + 1); refresh(); });

    container.querySelectorAll('[data-act-detail]').forEach(function (btn) {
      btn.addEventListener('click', function () { openDetailModal(schema, btn.getAttribute('data-act-detail'), refresh); });
    });

    container.querySelectorAll('[data-act-edit]').forEach(function (btn) {
      btn.addEventListener('click', async function () {
        var r = await client.execute(schema, 'detail', { id: btn.getAttribute('data-act-edit') });
        if (r.ok) openRecordForm(schema, 'edit', r.payload.data, refresh);
        else toast(r.error || 'Unable to load record.', true);
      });
    });

    container.querySelectorAll('[data-act-del]').forEach(function (btn) {
      btn.addEventListener('click', async function () {
        var id = btn.getAttribute('data-act-del');
        var delRes = await client.execute(schema, 'delete', { id: id });
        if (!delRes.ok) toast(delRes.error || 'Delete failed.', true);
        else {
          var wfSumD = (delRes.payload && delRes.payload.workflowSummary) || null;
          var wfNoteD = wfSumD && wfSumD.ran ? (' · ' + wfSumD.ran + ' workflow' + (wfSumD.ran > 1 ? 's' : '') + ' ran') : '';
          toast(schema.title + ' deleted.' + wfNoteD);
          refresh();
        }
      });
    });
  }

  root.MetaWidgets = {
    esc: esc,
    icon: icon,
    toast: toast,
    openModal: openModal,
    closeModal: closeModal,
    renderGenericModuleView: renderGenericModuleView,
    openRecordForm: openRecordForm,
    openDetailModal: openDetailModal,
  };
})(typeof window !== 'undefined' ? window : globalThis);
