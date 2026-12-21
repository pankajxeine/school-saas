/* ==========================================================================
   MetaStudio Pluggable REST API Client
   Supports:
   1. Live Local REST Adapter (localStorage-persisted, honors full metadata.api,
      search, filters, sorting, pagination, RBAC, and business rules)
   2. External HTTP Base URL mode (dispatches real fetch() calls)
   Logs every metadata-driven API invocation for live inspection.
   ========================================================================== */

(function (root) {
  'use strict';

  var STORAGE_KEY = 'metastudio.v1.state';

  function nowIso() { return new Date().toISOString(); }

  function getWfEngine() { return root.MetaWorkflowEngine || null; }

  function defaultState() {
    var s = root.MetaSchemas;
    var wfe = getWfEngine();
    return {
      activeTable: 'catalog_module',
      apiMode: 'local', // 'local' | 'remote'
      remoteBaseUrl: '',
      bearerToken: '',
      permissions: s.DEFAULT_PERMISSIONS.slice(),
      schemas: s.getDefaultSchemas(),
      data: s.getDefaultData(),
      seq: { catalog_module: 12, catalog_application: 4 },
      logs: [],
      workflows: wfe ? wfe.getDefaultWorkflows() : [],
      workflowRuns: [],
    };
  }

  function loadState() {
    if (typeof localStorage === 'undefined') return defaultState();
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultState();
      var parsed = JSON.parse(raw);
      if (!parsed || !parsed.schemas || !parsed.data) return defaultState();
      var base = Object.assign(defaultState(), parsed);
      if (!Array.isArray(base.workflows) || base.workflows.length === 0) {
        var wfe = getWfEngine();
        if (!Array.isArray(parsed.workflows) && wfe) base.workflows = wfe.getDefaultWorkflows();
      }
      if (!Array.isArray(base.workflowRuns)) base.workflowRuns = [];
      return base;
    } catch {
      return defaultState();
    }
  }

  var state = loadState();
  var listeners = [];

  function saveState() {
    if (typeof localStorage === 'undefined') return;
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch { /* ignore quota */ }
  }

  function emit() {
    saveState();
    listeners.forEach(function (fn) { try { fn(state); } catch { /* isolate */ } });
  }

  function logCall(entry) {
    state.logs.unshift(Object.assign({ id: root.MetaEngine.makeUuid(), ts: nowIso() }, entry));
    if (state.logs.length > 60) state.logs.length = 60;
    saveState();
  }

  function recordWorkflowRuns(runs) {
    if (!Array.isArray(runs) || !runs.length) return;
    for (var i = runs.length - 1; i >= 0; i--) {
      var r = runs[i];
      state.workflowRuns.unshift({
        id: root.MetaEngine.makeUuid(),
        workflowId: r.workflowId,
        workflowName: r.workflowName,
        entity: r.entity,
        event: r.event,
        status: r.status,
        dryRun: Boolean(r.dryRun),
        blocked: Boolean(r.blocked),
        blockMessage: r.blockMessage || null,
        mutations: r.mutations || {},
        warnings: r.warnings || [],
        notifications: r.notifications || [],
        webhooks: r.webhooks || [],
        auditEntries: r.auditEntries || [],
        steps: r.steps || [],
        durationMs: r.durationMs || 0,
        ts: r.timestamp || nowIso(),
      });
    }
    if (state.workflowRuns.length > 80) state.workflowRuns.length = 80;
    saveState();
  }

  function nextRecordCode(table) {
    var next = (state.seq[table] || (state.data[table] || []).length) + 1;
    state.seq[table] = next;
    var prefix = table === 'catalog_module' ? 'MOD' : (table === 'catalog_application' ? 'APP' : table.slice(0, 3).toUpperCase());
    return prefix + '-' + String(next).padStart(4, '0');
  }

  function buildLookupMaps(schema) {
    var maps = {};
    (schema.fields || []).forEach(function (f) {
      if (f.widget === 'reference' && f.reference && f.reference.table) {
        var rows = state.data[f.reference.table] || [];
        var vf = (f.reference.lookup && f.reference.lookup.valueField) || f.reference.column || 'id';
        var df = (f.reference.lookup && f.reference.lookup.displayField) || 'name';
        maps[f.name] = {};
        rows.forEach(function (r) { maps[f.name][String(r[vf])] = r[df] || r[vf]; });
      }
    });
    return maps;
  }

  function delay(ms) {
    return new Promise(function (resolve) { setTimeout(resolve, ms); });
  }

  async function remoteFetch(req) {
    var base = String(state.remoteBaseUrl || '').replace(/\/+$/, '');
    var url = base + req.path;
    var headers = { 'Accept': 'application/json' };
    if (state.bearerToken) headers['Authorization'] = 'Bearer ' + state.bearerToken;
    if (req.body !== undefined) headers['Content-Type'] = 'application/json';
    var res = await fetch(url, {
      method: req.method,
      headers: headers,
      body: req.body !== undefined ? JSON.stringify(req.body) : undefined,
    });
    var text = await res.text();
    var json = null;
    try { json = text ? JSON.parse(text) : null; } catch { json = { raw: text }; }
    return { status: res.status, ok: res.ok, body: json };
  }

  async function execute(schema, operation, params) {
    var engine = root.MetaEngine;
    var started = Date.now();
    var req = engine.buildApiRequest(schema, operation, params);

    if (!req.ok) {
      logCall({ mode: state.apiMode, entity: schema.entity, operation: operation, method: 'ERR', path: req.error, status: 400, durationMs: 0, error: req.error });
      return { ok: false, status: 400, error: req.error };
    }

    if (!engine.hasPermission(state.permissions, req.permission)) {
      var denied = 'Permission denied: missing "' + req.permission + '"';
      logCall({ mode: state.apiMode, entity: schema.entity, operation: operation, method: req.method, path: req.path, status: 403, durationMs: Date.now() - started, error: denied });
      return { ok: false, status: 403, error: denied };
    }

    if (state.apiMode === 'remote' && state.remoteBaseUrl) {
      try {
        var rRes = await remoteFetch(req);
        logCall({
          mode: 'remote',
          entity: schema.entity,
          operation: operation,
          method: req.method,
          path: state.remoteBaseUrl.replace(/\/+$/, '') + req.path,
          status: rRes.status,
          durationMs: Date.now() - started,
          requestBody: req.body,
          responsePreview: rRes.body,
        });
        if (!rRes.ok) return { ok: false, status: rRes.status, error: (rRes.body && (rRes.body.error || rRes.body.message)) || ('HTTP ' + rRes.status) };
        return { ok: true, status: rRes.status, payload: rRes.body };
      } catch (err) {
        var msg = (err && err.message) || 'Network error';
        logCall({ mode: 'remote', entity: schema.entity, operation: operation, method: req.method, path: req.path, status: 0, durationMs: Date.now() - started, error: msg });
        return { ok: false, status: 0, error: 'Remote API failed: ' + msg };
      }
    }

    await delay(25);
    var table = schema.table;
    var pk = schema.primaryKey || 'id';
    if (!Array.isArray(state.data[table])) state.data[table] = [];
    var rows = state.data[table];
    var response = null;

    if (operation === 'list') {
      var qState = (params && params.queryState) || {};
      var res = engine.filterAndSortRecords(schema, rows, qState, buildLookupMaps(schema));
      response = {
        ok: true,
        status: 200,
        payload: {
          data: res.data,
          allMatched: res.allMatched,
          allRecords: rows.slice(),
          pagination: res.pagination,
          meta: { entity: schema.entity, table: table, endpoint: req.path },
        },
      };
    } else if (operation === 'detail') {
      var targetId = params && params.id;
      var found = rows.find(function (r) { return String(r[pk]) === String(targetId); });
      if (!found) {
        response = { ok: false, status: 404, error: schema.entity + ' not found.' };
      } else {
        response = { ok: true, status: 200, payload: { data: Object.assign({}, found) } };
      }
    } else if (operation === 'create') {
      var wfeC = getWfEngine();
      var incoming = Object.assign({}, params.body);
      var wfBeforeC = wfeC ? wfeC.executeWorkflowsForEvent(state.workflows, table, 'beforeCreate', incoming, { existingRecords: rows }) : { ok: true, record: incoming, warnings: [], runs: [] };
      if (wfBeforeC.runs.length) recordWorkflowRuns(wfBeforeC.runs);
      if (!wfBeforeC.ok) {
        response = {
          ok: false,
          status: 422,
          error: 'Workflow "' + wfBeforeC.blockedBy + '" blocked create: ' + wfBeforeC.blockMessage,
          validation: { ok: false, fieldErrors: {}, businessErrors: [{ ruleId: 'workflow', message: wfBeforeC.blockMessage }], businessWarnings: wfBeforeC.warnings },
        };
      } else {
        var check = engine.validateRecord(schema, wfBeforeC.record, 'create', state.permissions, rows);
        if (!check.ok) {
          response = { ok: false, status: 422, error: 'Validation or business rule failed.', validation: check };
        } else {
          var created = Object.assign({}, check.record);
          created[pk] = created[pk] || engine.makeUuid();
          if (schema.fields.some(function (f) { return f.name === 'record_code'; }) && !created.record_code) {
            created.record_code = nextRecordCode(table);
          }
          var ts = nowIso();
          if (schema.fields.some(function (f) { return f.name === 'created_at'; })) created.created_at = ts;
          if (schema.fields.some(function (f) { return f.name === 'updated_at'; })) created.updated_at = ts;
          if (schema.fields.some(function (f) { return f.name === 'created_by'; })) created.created_by = '99999999-9999-4999-8999-999999999901';
          if (schema.fields.some(function (f) { return f.name === 'updated_by'; })) created.updated_by = '99999999-9999-4999-8999-999999999901';
          rows.unshift(created);
          var wfAfterC = wfeC ? wfeC.executeWorkflowsForEvent(state.workflows, table, 'afterCreate', created, { existingRecords: rows }) : { warnings: [], notifications: [], webhooks: [], auditEntries: [], runs: [] };
          if (wfAfterC.runs.length) recordWorkflowRuns(wfAfterC.runs);
          var cWarnings = (check.businessWarnings || []).concat(wfBeforeC.warnings || [], wfAfterC.warnings || []);
          response = {
            ok: true,
            status: 201,
            payload: {
              data: created,
              warnings: cWarnings,
              workflowSummary: {
                ran: wfBeforeC.runs.length + wfAfterC.runs.length,
                notifications: (wfBeforeC.notifications || []).concat(wfAfterC.notifications || []),
                webhooks: (wfBeforeC.webhooks || []).concat(wfAfterC.webhooks || []),
                auditEntries: (wfBeforeC.auditEntries || []).concat(wfAfterC.auditEntries || []),
              },
            },
          };
        }
      }
    } else if (operation === 'update') {
      var uid = params && params.id;
      var idx = rows.findIndex(function (r) { return String(r[pk]) === String(uid); });
      if (idx === -1) {
        response = { ok: false, status: 404, error: schema.entity + ' not found.' };
      } else {
        var wfeU = getWfEngine();
        var merged = Object.assign({}, rows[idx], params.body);
        merged[pk] = rows[idx][pk];
        var wfBeforeU = wfeU ? wfeU.executeWorkflowsForEvent(state.workflows, table, 'beforeUpdate', merged, { previousRecord: rows[idx], existingRecords: rows }) : { ok: true, record: merged, warnings: [], runs: [] };
        if (wfBeforeU.runs.length) recordWorkflowRuns(wfBeforeU.runs);
        if (!wfBeforeU.ok) {
          response = {
            ok: false,
            status: 422,
            error: 'Workflow "' + wfBeforeU.blockedBy + '" blocked update: ' + wfBeforeU.blockMessage,
            validation: { ok: false, fieldErrors: {}, businessErrors: [{ ruleId: 'workflow', message: wfBeforeU.blockMessage }], businessWarnings: wfBeforeU.warnings },
          };
        } else {
          var uCheck = engine.validateRecord(schema, wfBeforeU.record, 'edit', state.permissions, rows);
          if (!uCheck.ok) {
            response = { ok: false, status: 422, error: 'Validation or business rule failed.', validation: uCheck };
          } else {
            var updated = Object.assign({}, uCheck.record);
            if (schema.fields.some(function (f) { return f.name === 'updated_at'; })) updated.updated_at = nowIso();
            if (schema.fields.some(function (f) { return f.name === 'updated_by'; })) updated.updated_by = '99999999-9999-4999-8999-999999999901';
            var prevSnap = rows[idx];
            rows[idx] = updated;
            var wfAfterU = wfeU ? wfeU.executeWorkflowsForEvent(state.workflows, table, 'afterUpdate', updated, { previousRecord: prevSnap, existingRecords: rows }) : { warnings: [], notifications: [], webhooks: [], auditEntries: [], runs: [] };
            if (wfAfterU.runs.length) recordWorkflowRuns(wfAfterU.runs);
            var uWarnings = (uCheck.businessWarnings || []).concat(wfBeforeU.warnings || [], wfAfterU.warnings || []);
            response = {
              ok: true,
              status: 200,
              payload: {
                data: updated,
                warnings: uWarnings,
                workflowSummary: {
                  ran: wfBeforeU.runs.length + wfAfterU.runs.length,
                  notifications: (wfBeforeU.notifications || []).concat(wfAfterU.notifications || []),
                  webhooks: (wfBeforeU.webhooks || []).concat(wfAfterU.webhooks || []),
                  auditEntries: (wfBeforeU.auditEntries || []).concat(wfAfterU.auditEntries || []),
                },
              },
            };
          }
        }
      }
    } else if (operation === 'delete') {
      var did = params && params.id;
      var dIdx = rows.findIndex(function (r) { return String(r[pk]) === String(did); });
      if (dIdx === -1) {
        response = { ok: false, status: 404, error: schema.entity + ' not found.' };
      } else {
        var wfeD = getWfEngine();
        var wfBeforeD = wfeD ? wfeD.executeWorkflowsForEvent(state.workflows, table, 'beforeDelete', rows[dIdx], { existingRecords: rows }) : { ok: true, warnings: [], runs: [] };
        if (wfBeforeD.runs.length) recordWorkflowRuns(wfBeforeD.runs);
        if (!wfBeforeD.ok) {
          response = {
            ok: false,
            status: 409,
            error: 'Workflow "' + wfBeforeD.blockedBy + '" blocked delete: ' + wfBeforeD.blockMessage,
            businessErrors: [{ ruleId: 'workflow', message: wfBeforeD.blockMessage }],
          };
        } else {
          var delRule = engine.evaluateBusinessRules(schema, rows[dIdx], 'beforeDelete', { existingRecords: rows });
          if (!delRule.ok) {
            response = { ok: false, status: 409, error: delRule.errors.map(function (e) { return e.message; }).join(' '), businessErrors: delRule.errors };
          } else {
            var removed = rows.splice(dIdx, 1)[0];
            var wfAfterD = wfeD ? wfeD.executeWorkflowsForEvent(state.workflows, table, 'afterDelete', removed, { existingRecords: rows }) : { warnings: [], notifications: [], webhooks: [], auditEntries: [], runs: [] };
            if (wfAfterD.runs.length) recordWorkflowRuns(wfAfterD.runs);
            response = {
              ok: true,
              status: 200,
              payload: {
                deleted: removed[pk],
                workflowSummary: {
                  ran: wfBeforeD.runs.length + wfAfterD.runs.length,
                  notifications: (wfBeforeD.notifications || []).concat(wfAfterD.notifications || []),
                  webhooks: (wfBeforeD.webhooks || []).concat(wfAfterD.webhooks || []),
                  auditEntries: (wfBeforeD.auditEntries || []).concat(wfAfterD.auditEntries || []),
                },
              },
            };
          }
        }
      }
    } else {
      response = { ok: false, status: 400, error: 'Unsupported operation: ' + operation };
    }

    logCall({
      mode: 'local',
      entity: schema.entity,
      operation: operation,
      method: req.method,
      path: req.path,
      status: response.status,
      durationMs: Date.now() - started,
      requestBody: req.body,
      error: response.error || null,
      responsePreview: response.ok ? (response.payload.data ? (Array.isArray(response.payload.data) ? { count: response.payload.data.length, pagination: response.payload.pagination } : response.payload.data) : response.payload) : response,
    });
    if (response.ok && (operation === 'create' || operation === 'update' || operation === 'delete')) emit();
    return response;
  }

  async function fetchLookup(lookupDef) {
    if (!lookupDef || !lookupDef.endpoint) return [];
    var endpoint = lookupDef.endpoint;
    if (state.apiMode === 'remote' && state.remoteBaseUrl) {
      try {
        var res = await remoteFetch({ method: 'GET', path: endpoint });
        var list = (res.body && (res.body.data || res.body)) || [];
        return Array.isArray(list) ? list : [];
      } catch { return []; }
    }
    var table = endpoint.replace(/^\/+/, '').split('?')[0];
    var rows = state.data[table] || [];
    logCall({ mode: 'local', entity: 'Lookup', operation: 'lookup', method: 'GET', path: endpoint, status: 200, durationMs: 4, responsePreview: { count: rows.length } });
    return rows.slice();
  }

  var api = {
    getState: function () { return state; },
    getActiveSchema: function () { return state.schemas[state.activeTable] || state.schemas.catalog_module; },
    subscribe: function (fn) { listeners.push(fn); return function () { listeners = listeners.filter(function (l) { return l !== fn; }); }; },
    setActiveTable: function (table) {
      if (state.schemas[table]) { state.activeTable = table; emit(); }
    },
    saveSchema: function (schema) {
      var check = root.MetaEngine.validateSchema(schema);
      if (!check.ok) return check;
      state.schemas[schema.table] = root.MetaSchemas.clone(schema);
      if (!Array.isArray(state.data[schema.table])) state.data[schema.table] = [];
      state.activeTable = schema.table;
      emit();
      return { ok: true, errors: [] };
    },
    setConnection: function (opts) {
      if (opts.apiMode) state.apiMode = opts.apiMode;
      if (typeof opts.remoteBaseUrl === 'string') state.remoteBaseUrl = opts.remoteBaseUrl.trim();
      if (typeof opts.bearerToken === 'string') state.bearerToken = opts.bearerToken.trim();
      emit();
    },
    togglePermission: function (perm, enabled) {
      var set = {};
      state.permissions.forEach(function (p) { set[p] = true; });
      if (enabled) set[perm] = true; else delete set[perm];
      state.permissions = Object.keys(set);
      emit();
    },
    clearLogs: function () { state.logs = []; emit(); },
    getWorkflows: function () { return state.workflows || []; },
    getWorkflowRuns: function () { return state.workflowRuns || []; },
    saveWorkflow: function (wf) {
      var wfe = getWfEngine();
      if (!wfe) return { ok: false, errors: ['Workflow engine unavailable.'] };
      var check = wfe.validateWorkflow(wf);
      if (!check.ok) return check;
      var saved = wfe.clone(wf);
      if (!saved.id) saved.id = wfe.makeId('wf');
      saved.updatedAt = nowIso();
      var idx = state.workflows.findIndex(function (item) { return item.id === saved.id; });
      if (idx === -1) state.workflows.push(saved);
      else state.workflows[idx] = saved;
      emit();
      return { ok: true, errors: [], warnings: check.warnings || [], workflow: saved };
    },
    deleteWorkflow: function (id) {
      state.workflows = state.workflows.filter(function (item) { return item.id !== id; });
      emit();
    },
    toggleWorkflow: function (id, enabled) {
      var target = state.workflows.find(function (item) { return item.id === id; });
      if (target) { target.enabled = Boolean(enabled); emit(); }
    },
    recordDryRun: function (run) {
      if (!run) return;
      recordWorkflowRuns([Object.assign({}, run, { dryRun: true })]);
      emit();
    },
    clearWorkflowRuns: function () { state.workflowRuns = []; emit(); },
    resetAll: function () { state = defaultState(); emit(); },
    execute: execute,
    fetchLookup: fetchLookup,
    buildLookupMaps: buildLookupMaps,
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.MetaApiClient = api;
})(typeof window !== 'undefined' ? window : globalThis);
