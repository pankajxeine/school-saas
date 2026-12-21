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

  function defaultState() {
    var s = root.MetaSchemas;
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
    };
  }

  function loadState() {
    if (typeof localStorage === 'undefined') return defaultState();
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultState();
      var parsed = JSON.parse(raw);
      if (!parsed || !parsed.schemas || !parsed.data) return defaultState();
      return Object.assign(defaultState(), parsed);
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
      var incoming = Object.assign({}, params.body);
      var check = engine.validateRecord(schema, incoming, 'create', state.permissions, rows);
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
        response = { ok: true, status: 201, payload: { data: created, warnings: check.businessWarnings } };
      }
    } else if (operation === 'update') {
      var uid = params && params.id;
      var idx = rows.findIndex(function (r) { return String(r[pk]) === String(uid); });
      if (idx === -1) {
        response = { ok: false, status: 404, error: schema.entity + ' not found.' };
      } else {
        var merged = Object.assign({}, rows[idx], params.body);
        merged[pk] = rows[idx][pk];
        var uCheck = engine.validateRecord(schema, merged, 'edit', state.permissions, rows);
        if (!uCheck.ok) {
          response = { ok: false, status: 422, error: 'Validation or business rule failed.', validation: uCheck };
        } else {
          var updated = Object.assign({}, uCheck.record);
          if (schema.fields.some(function (f) { return f.name === 'updated_at'; })) updated.updated_at = nowIso();
          if (schema.fields.some(function (f) { return f.name === 'updated_by'; })) updated.updated_by = '99999999-9999-4999-8999-999999999901';
          rows[idx] = updated;
          response = { ok: true, status: 200, payload: { data: updated, warnings: uCheck.businessWarnings } };
        }
      }
    } else if (operation === 'delete') {
      var did = params && params.id;
      var dIdx = rows.findIndex(function (r) { return String(r[pk]) === String(did); });
      if (dIdx === -1) {
        response = { ok: false, status: 404, error: schema.entity + ' not found.' };
      } else {
        var delRule = engine.evaluateBusinessRules(schema, rows[dIdx], 'beforeDelete', { existingRecords: rows });
        if (!delRule.ok) {
          response = { ok: false, status: 409, error: delRule.errors.map(function (e) { return e.message; }).join(' '), businessErrors: delRule.errors };
        } else {
          var removed = rows.splice(dIdx, 1)[0];
          response = { ok: true, status: 200, payload: { deleted: removed[pk] } };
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
    resetAll: function () { state = defaultState(); emit(); },
    execute: execute,
    fetchLookup: fetchLookup,
    buildLookupMaps: buildLookupMaps,
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.MetaApiClient = api;
})(typeof window !== 'undefined' ? window : globalThis);
