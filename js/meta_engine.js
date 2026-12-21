/* ==========================================================================
   MetaStudio Pure Metadata Engine (Node & Browser Compatible)
   Evaluates conditions, validations, field rules, business rules,
   conditional views, masking, search/filter/sort, statistics, & API paths.
   ========================================================================== */

(function (root) {
  'use strict';

  var UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  var URL_RE = /^https?:\/\/.+/i;
  var ISO_DT_RE = /^\d{4}-\d{2}-\d{2}([T ]\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2})?)?$/;

  var CONDITION_OPS = [
    'eq', 'neq', 'gt', 'gte', 'lt', 'lte',
    'contains', 'startsWith', 'endsWith',
    'in', 'notIn', 'isEmpty', 'notEmpty', 'isTrue', 'isFalse',
  ];

  function isEmpty(val) {
    return val === null || val === undefined || (typeof val === 'string' && val.trim() === '') || (Array.isArray(val) && val.length === 0);
  }

  function toNumber(val) {
    if (typeof val === 'number') return Number.isFinite(val) ? val : NaN;
    if (typeof val === 'string' && val.trim() !== '') {
      var n = Number(val);
      return Number.isFinite(n) ? n : NaN;
    }
    return NaN;
  }

  function evaluateCondition(cond, record) {
    if (!cond || typeof cond !== 'object') return true;
    var rec = record || {};

    if (Array.isArray(cond.all)) {
      return cond.all.every(function (sub) { return evaluateCondition(sub, rec); });
    }
    if (Array.isArray(cond.any)) {
      return cond.any.some(function (sub) { return evaluateCondition(sub, rec); });
    }
    if (cond.not) {
      return !evaluateCondition(cond.not, rec);
    }

    var actual = rec[cond.field];
    var target = cond.value;
    var op = cond.op || 'eq';

    switch (op) {
      case 'eq': return actual === target || (actual !== null && actual !== undefined && String(actual) === String(target));
      case 'neq': return !(actual === target || (actual !== null && actual !== undefined && String(actual) === String(target)));
      case 'gt': return toNumber(actual) > toNumber(target);
      case 'gte': return toNumber(actual) >= toNumber(target);
      case 'lt': return toNumber(actual) < toNumber(target);
      case 'lte': return toNumber(actual) <= toNumber(target);
      case 'contains': return String(actual == null ? '' : actual).toLowerCase().indexOf(String(target == null ? '' : target).toLowerCase()) !== -1;
      case 'startsWith': return String(actual == null ? '' : actual).toLowerCase().indexOf(String(target == null ? '' : target).toLowerCase()) === 0;
      case 'endsWith': {
        var a = String(actual == null ? '' : actual).toLowerCase();
        var t = String(target == null ? '' : target).toLowerCase();
        return t.length > 0 && a.slice(-t.length) === t;
      }
      case 'in': return Array.isArray(target) && target.some(function (v) { return String(v) === String(actual); });
      case 'notIn': return Array.isArray(target) && !target.some(function (v) { return String(v) === String(actual); });
      case 'isEmpty': return isEmpty(actual);
      case 'notEmpty': return !isEmpty(actual);
      case 'isTrue': return actual === true || actual === 'true';
      case 'isFalse': return actual === false || actual === 'false' || actual == null;
      default: return false;
    }
  }

  function hasPermission(userPermissions, requiredPerm) {
    if (!requiredPerm) return true;
    if (!Array.isArray(userPermissions)) return true;
    if (userPermissions.indexOf('*') !== -1) return true;
    return userPermissions.indexOf(requiredPerm) !== -1;
  }

  function getApiOp(schema, operation) {
    var apis = (schema && Array.isArray(schema.api)) ? schema.api : [];
    return apis.find(function (a) { return a.operation === operation; }) || null;
  }

  function buildApiRequest(schema, operation, params) {
    var opDef = getApiOp(schema, operation);
    if (!opDef) {
      return { ok: false, error: 'Operation "' + operation + '" is not declared in metadata.api' };
    }
    if (opDef.enabled === false) {
      return { ok: false, error: 'Operation "' + operation + '" is disabled in metadata.api' };
    }
    var p = params || {};
    var path = String(opDef.path || '').replace(/\{([^}]+)\}/g, function (_, key) {
      var val = p.pathParams && p.pathParams[key] != null ? p.pathParams[key] : p.id;
      return encodeURIComponent(val == null ? '' : String(val));
    });

    var qsParts = [];
    if (p.query && typeof p.query === 'object') {
      Object.keys(p.query).forEach(function (k) {
        var v = p.query[k];
        if (v !== null && v !== undefined && v !== '') {
          qsParts.push(encodeURIComponent(k) + '=' + encodeURIComponent(String(v)));
        }
      });
    }
    var fullPath = path + (qsParts.length ? '?' + qsParts.join('&') : '');

    return {
      ok: true,
      method: String(opDef.method || 'GET').toUpperCase(),
      path: fullPath,
      rawPath: opDef.path,
      operation: operation,
      permission: opDef.permission || null,
      body: p.body !== undefined ? p.body : undefined,
    };
  }

  function evaluateFieldRules(schema, record, mode, userPermissions) {
    var fields = (schema && Array.isArray(schema.fields)) ? schema.fields : [];
    var states = {};

    fields.forEach(function (field) {
      var vis = field.visibility || {};
      var showList = Array.isArray(vis.show) ? vis.show : ['create', 'edit', 'table', 'detail'];
      var reqList = Array.isArray(vis.required) ? vis.required : [];
      var roList = Array.isArray(vis.readOnly) ? vis.readOnly : [];
      var perms = (field.security && field.security.permissions) || {};

      var visible = !(field.ui && field.ui.hidden) && showList.indexOf(mode) !== -1;
      var required = reqList.indexOf(mode) !== -1;
      var readOnly = roList.indexOf(mode) !== -1;

      if (mode === 'table' || mode === 'detail') {
        if (!hasPermission(userPermissions, perms.read)) visible = false;
      } else if (mode === 'create') {
        if (!hasPermission(userPermissions, perms.create)) readOnly = true;
      } else if (mode === 'edit') {
        if (!hasPermission(userPermissions, perms.update)) readOnly = true;
      }

      var customError = null;
      var derivedValue = undefined;
      var clearValue = false;
      var helperOverride = null;

      var rules = Array.isArray(field.rules) ? field.rules : [];
      rules.forEach(function (rule) {
        if (!rule || rule.enabled === false) return;
        if (Array.isArray(rule.modes) && rule.modes.indexOf(mode) === -1) return;
        if (!evaluateCondition(rule.when, record)) return;

        var actions = Array.isArray(rule.actions) ? rule.actions : (rule.action ? [rule] : []);
        actions.forEach(function (act) {
          switch (act.action || act.type) {
            case 'show': visible = true; break;
            case 'hide': visible = false; break;
            case 'require': required = true; break;
            case 'optional': required = false; break;
            case 'readOnly': readOnly = true; break;
            case 'editable': readOnly = false; break;
            case 'setValue': derivedValue = act.value; break;
            case 'clearValue': clearValue = true; break;
            case 'setError': customError = act.message || 'Invalid value per field rule.'; break;
            case 'setHelper': helperOverride = act.message || ''; break;
            default: break;
          }
        });
      });

      states[field.name] = {
        visible: visible,
        required: visible ? required : false,
        readOnly: readOnly,
        customError: visible ? customError : null,
        derivedValue: derivedValue,
        clearValue: clearValue,
        helperText: helperOverride != null ? helperOverride : (field.ui && field.ui.helperText) || '',
      };
    });

    return states;
  }

  function validateField(field, value, fieldState, mode) {
    var errors = [];
    var label = (field.ui && field.ui.label) || field.label || field.name;
    var state = fieldState || { visible: true, required: false, readOnly: false, customError: null };

    if (!state.visible || (state.readOnly && mode === 'create')) {
      return errors;
    }

    if (state.customError) {
      errors.push(state.customError);
      return errors;
    }

    var empty = isEmpty(value);
    var vRules = Array.isArray(field.validationRules) ? field.validationRules : [];
    var isRequired = state.required || vRules.some(function (r) { return r.type === 'required'; });

    if (isRequired && empty && field.type !== 'boolean') {
      var reqRule = vRules.find(function (r) { return r.type === 'required'; });
      errors.push((reqRule && reqRule.message) || (label + ' is required.'));
      return errors;
    }

    if (empty) return errors;

    if (field.type === 'integer') {
      var iv = toNumber(value);
      if (!Number.isInteger(iv)) errors.push(label + ' must be a whole integer.');
    } else if (field.type === 'number') {
      var nv = toNumber(value);
      if (!Number.isFinite(nv)) errors.push(label + ' must be a valid number.');
    }

    vRules.forEach(function (rule) {
      if (!rule || !rule.type) return;
      switch (rule.type) {
        case 'minLength':
          if (String(value).trim().length < Number(rule.value)) {
            errors.push(rule.message || (label + ' must be at least ' + rule.value + ' characters.'));
          }
          break;
        case 'maxLength':
          if (String(value).length > Number(rule.value)) {
            errors.push(rule.message || (label + ' must be at most ' + rule.value + ' characters.'));
          }
          break;
        case 'min': {
          var nMin = toNumber(value);
          if (Number.isFinite(nMin) && nMin < Number(rule.value)) {
            errors.push(rule.message || (label + ' must be at least ' + rule.value + '.'));
          }
          break;
        }
        case 'max': {
          var nMax = toNumber(value);
          if (Number.isFinite(nMax) && nMax > Number(rule.value)) {
            errors.push(rule.message || (label + ' must be at most ' + rule.value + '.'));
          }
          break;
        }
        case 'pattern':
          try {
            var re = new RegExp(rule.value);
            if (!re.test(String(value))) {
              errors.push(rule.message || (label + ' does not match required pattern.'));
            }
          } catch {
            errors.push('Invalid regex pattern configured on ' + label + '.');
          }
          break;
        case 'format':
          if (rule.value === 'uuid' && !UUID_RE.test(String(value))) {
            errors.push(rule.message || (label + ' must be a valid UUID.'));
          } else if (rule.value === 'email' && !EMAIL_RE.test(String(value))) {
            errors.push(rule.message || (label + ' must be a valid email address.'));
          } else if (rule.value === 'url' && !URL_RE.test(String(value))) {
            errors.push(rule.message || (label + ' must be a valid http(s) URL.'));
          } else if (rule.value === 'date-time' && !ISO_DT_RE.test(String(value))) {
            errors.push(rule.message || (label + ' must be a valid ISO date-time.'));
          } else if (rule.value === 'int32') {
            var i32 = toNumber(value);
            if (!Number.isInteger(i32) || i32 < -2147483648 || i32 > 2147483647) {
              errors.push(rule.message || (label + ' must be a valid 32-bit integer.'));
            }
          }
          break;
        default: break;
      }
    });

    return errors;
  }

  function applyTransform(value, transform) {
    var s = value == null ? '' : String(value);
    switch (transform) {
      case 'trim': return s.trim();
      case 'upper': return s.toUpperCase();
      case 'lower': return s.toLowerCase();
      case 'upperSnake':
        return s.trim().replace(/[^a-zA-Z0-9]+/g, '_').replace(/^_+|_+$/g, '').toUpperCase();
      case 'lowerSlug':
        return s.trim().replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-+|-+$/g, '').toLowerCase();
      default: return value;
    }
  }

  function evaluateBusinessRules(schema, record, trigger, context) {
    var ctx = context || {};
    var rules = (schema && Array.isArray(schema.businessRules)) ? schema.businessRules : [];
    var errors = [];
    var warnings = [];
    var infos = [];
    var mutations = {};
    var nextRec = Object.assign({}, record);

    rules.forEach(function (rule) {
      if (!rule || rule.enabled === false) return;
      var triggers = Array.isArray(rule.triggers) ? rule.triggers : [rule.trigger || 'beforeSave'];
      if (trigger && triggers.indexOf(trigger) === -1) return;

      if (!evaluateCondition(rule.when, nextRec)) return;

      if (rule.type === 'transform' && rule.field && rule.transform) {
        var transformed = applyTransform(nextRec[rule.field], rule.transform);
        if (transformed !== nextRec[rule.field]) {
          mutations[rule.field] = transformed;
          nextRec[rule.field] = transformed;
        }
        return;
      }

      if (rule.type === 'setField' && rule.field) {
        mutations[rule.field] = rule.value;
        nextRec[rule.field] = rule.value;
        return;
      }

      if (rule.type === 'unique' && rule.field && Array.isArray(ctx.existingRecords)) {
        var pk = schema.primaryKey || 'id';
        var dup = ctx.existingRecords.find(function (row) {
          return String(row[pk]) !== String(nextRec[pk]) &&
            String(row[rule.field] || '').toLowerCase() === String(nextRec[rule.field] || '').toLowerCase();
        });
        if (dup) {
          errors.push({ ruleId: rule.id || rule.name, message: rule.message || (rule.field + ' must be unique.') });
        }
        return;
      }

      var severity = rule.severity || 'error';
      var item = { ruleId: rule.id || rule.name || 'rule', message: rule.message || rule.name || 'Business rule triggered.' };
      if (severity === 'warning') warnings.push(item);
      else if (severity === 'info') infos.push(item);
      else errors.push(item);
    });

    return {
      ok: errors.length === 0,
      errors: errors,
      warnings: warnings,
      infos: infos,
      mutations: mutations,
      record: nextRec,
    };
  }

  function validateRecord(schema, record, mode, userPermissions, existingRecords) {
    var fieldStates = evaluateFieldRules(schema, record, mode, userPermissions);
    var fieldErrors = {};
    var working = Object.assign({}, record);

    (schema.fields || []).forEach(function (field) {
      var st = fieldStates[field.name];
      if (st.clearValue) working[field.name] = field.type === 'boolean' ? false : '';
      else if (st.derivedValue !== undefined) working[field.name] = st.derivedValue;
    });

    (schema.fields || []).forEach(function (field) {
      var errs = validateField(field, working[field.name], fieldStates[field.name], mode);
      if (errs.length) fieldErrors[field.name] = errs;
    });

    var biz = evaluateBusinessRules(schema, working, 'beforeSave', { existingRecords: existingRecords || [], mode: mode });
    var uniqueErrs = [];
    (schema.fields || []).forEach(function (field) {
      var uniqRule = (field.validationRules || []).find(function (r) { return r.type === 'unique'; });
      if (uniqRule && Array.isArray(existingRecords) && !isEmpty(working[field.name])) {
        var pk = schema.primaryKey || 'id';
        var clash = existingRecords.find(function (r) {
          return String(r[pk]) !== String(working[pk]) &&
            String(r[field.name] || '').toLowerCase() === String(working[field.name] || '').toLowerCase();
        });
        if (clash) {
          var msg = uniqRule.message || (((field.ui && field.ui.label) || field.label || field.name) + ' must be unique.');
          fieldErrors[field.name] = (fieldErrors[field.name] || []).concat([msg]);
          uniqueErrs.push(msg);
        }
      }
    });

    return {
      ok: Object.keys(fieldErrors).length === 0 && biz.ok,
      fieldStates: fieldStates,
      fieldErrors: fieldErrors,
      businessErrors: biz.errors,
      businessWarnings: biz.warnings,
      businessInfos: biz.infos,
      mutations: biz.mutations,
      record: biz.record,
    };
  }

  function evaluateConditionalViews(schema, record) {
    var rules = (schema && Array.isArray(schema.conditionalViews)) ? schema.conditionalViews : [];
    var rowTone = null;
    var rowLabels = [];
    var cardTone = null;
    var cells = {};

    rules.forEach(function (rule) {
      if (!rule || rule.enabled === false) return;
      if (!evaluateCondition(rule.when, record)) return;

      var target = rule.target || 'row';
      if (target === 'row') {
        if (rule.style && !rowTone) rowTone = rule.style;
        if (rule.label) rowLabels.push({ label: rule.label, style: rule.style || 'muted' });
      } else if (target === 'card') {
        if (rule.style && !cardTone) cardTone = rule.style;
      } else if (target === 'cell' && rule.field) {
        cells[rule.field] = {
          style: rule.style || 'muted',
          label: rule.label || null,
          hidden: rule.display === 'hide',
          prefix: rule.prefix || '',
          suffix: rule.suffix || '',
        };
      }
    });

    return { rowTone: rowTone, cardTone: cardTone || rowTone, rowLabels: rowLabels, cells: cells };
  }

  function applyMasking(value, masking) {
    if (value === null || value === undefined || value === '') return '';
    if (!masking || !masking.enabled || masking.strategy === 'none') return String(value);
    var s = String(value);
    switch (masking.strategy) {
      case 'full': return '••••••••';
      case 'last4': return s.length <= 4 ? s : '••••' + s.slice(-4);
      case 'partial':
        if (s.length <= 4) return s.charAt(0) + '•••';
        return s.slice(0, 2) + '••••' + s.slice(-2);
      default: return s;
    }
  }

  function filterAndSortRecords(schema, records, queryState, lookupMaps) {
    var q = queryState || {};
    var searchCfg = (schema && schema.search) || {};
    var quickFields = Array.isArray(searchCfg.quickSearch) ? searchCfg.quickSearch : [];
    var term = String(q.search || '').trim().toLowerCase();
    var filters = q.filters || {};
    var maps = lookupMaps || {};

    var filtered = (records || []).filter(function (row) {
      if (term) {
        var fieldsToCheck = quickFields.length ? quickFields : Object.keys(row);
        var matched = fieldsToCheck.some(function (f) {
          var v = row[f];
          if (v !== null && v !== undefined && String(v).toLowerCase().indexOf(term) !== -1) return true;
          if (maps[f] && maps[f][String(v)] && String(maps[f][String(v)]).toLowerCase().indexOf(term) !== -1) return true;
          return false;
        });
        if (!matched) return false;
      }

      var filterDefs = Array.isArray(searchCfg.filters) ? searchCfg.filters : [];
      for (var i = 0; i < filterDefs.length; i++) {
        var fd = filterDefs[i];
        var fv = filters[fd.field];
        if (fv === undefined || fv === null || fv === '' || fv === '__all__') continue;
        var op = fd.operator || 'eq';
        if (!evaluateCondition({ field: fd.field, op: op, value: fv }, row)) return false;
      }
      return true;
    });

    var defSort = (schema && schema.grid && schema.grid.defaultSort) || {};
    var sortField = q.sortField || defSort.field || schema.primaryKey;
    var sortDir = (q.sortDir || defSort.direction || 'asc').toLowerCase() === 'desc' ? -1 : 1;

    var sorted = filtered.slice().sort(function (a, b) {
      var av = a[sortField];
      var bv = b[sortField];
      if (av === bv) return 0;
      if (av == null) return 1;
      if (bv == null) return -1;
      if (typeof av === 'number' && typeof bv === 'number') return (av - bv) * sortDir;
      if (typeof av === 'boolean' && typeof bv === 'boolean') return (Number(av) - Number(bv)) * sortDir;
      return String(av).localeCompare(String(bv), undefined, { numeric: true }) * sortDir;
    });

    var pageSize = Number(q.pageSize || (schema.grid && schema.grid.pageSize) || 20);
    var total = sorted.length;
    var totalPages = Math.max(1, Math.ceil(total / pageSize));
    var page = Math.min(Math.max(1, Number(q.page || 1)), totalPages);
    var start = (page - 1) * pageSize;

    return {
      allMatched: sorted,
      data: sorted.slice(start, start + pageSize),
      pagination: { total: total, page: page, pageSize: pageSize, totalPages: totalPages },
    };
  }

  function computeStatistics(schema, allRecords, filteredRecords, pagination) {
    var defs = (schema && schema.presentation && Array.isArray(schema.presentation.statistics))
      ? schema.presentation.statistics
      : [];
    var rows = Array.isArray(allRecords) ? allRecords : [];

    return defs.map(function (st) {
      var src = String(st.source || 'pagination.total');
      var value = 0;

      if (src === 'pagination.total') {
        value = pagination ? pagination.total : rows.length;
      } else if (src === 'records.all') {
        value = rows.length;
      } else if (src.indexOf('count(') === 0 && src.slice(-1) === ')') {
        var expr = src.slice(6, -1).trim();
        var m = expr.match(/^([a-zA-Z0-9_]+)\s*(==|!=|>|>=|<|<=)\s*(.+)$/);
        if (m) {
          var opMap = { '==': 'eq', '!=': 'neq', '>': 'gt', '>=': 'gte', '<': 'lt', '<=': 'lte' };
          var rawVal = m[3].trim().replace(/^['"]|['"]$/g, '');
          var parsedVal = rawVal === 'true' ? true : (rawVal === 'false' ? false : rawVal);
          value = rows.filter(function (r) {
            return evaluateCondition({ field: m[1], op: opMap[m[2]], value: parsedVal }, r);
          }).length;
        }
      } else if (src.indexOf('distinct(') === 0 && src.slice(-1) === ')') {
        var df = src.slice(9, -1).trim();
        var seen = {};
        rows.forEach(function (r) { if (!isEmpty(r[df])) seen[String(r[df])] = true; });
        value = Object.keys(seen).length;
      } else if (src.indexOf('sum(') === 0 && src.slice(-1) === ')') {
        var sf = src.slice(4, -1).trim();
        value = rows.reduce(function (acc, r) { return acc + (toNumber(r[sf]) || 0); }, 0);
      }

      return {
        label: st.label || src,
        value: value,
        color: st.color || 'primary',
        source: src,
      };
    });
  }

  function validateSchema(schema) {
    var errors = [];
    if (!schema || typeof schema !== 'object' || Array.isArray(schema)) {
      return { ok: false, errors: ['Schema root must be a JSON object.'] };
    }
    ['entity', 'title', 'table', 'primaryKey'].forEach(function (k) {
      if (!schema[k] || typeof schema[k] !== 'string') errors.push('Missing required string property "' + k + '".');
    });
    if (!Array.isArray(schema.api) || schema.api.length === 0) {
      errors.push('"api" must be a non-empty array of endpoint descriptors.');
    } else {
      schema.api.forEach(function (a, i) {
        if (!a.path || !a.method || !a.operation) errors.push('api[' + i + '] requires path, method, and operation.');
      });
    }
    if (!Array.isArray(schema.fields) || schema.fields.length === 0) {
      errors.push('"fields" must be a non-empty array.');
    } else {
      var seenNames = {};
      var sectionIds = {};
      (schema.sections || []).forEach(function (s) { sectionIds[s.id] = true; });
      schema.fields.forEach(function (f, i) {
        if (!f.name) errors.push('fields[' + i + '] is missing "name".');
        else if (seenNames[f.name]) errors.push('Duplicate field name "' + f.name + '".');
        else seenNames[f.name] = true;
        if (f.section && Object.keys(sectionIds).length && !sectionIds[f.section]) {
          errors.push('Field "' + f.name + '" references unknown section "' + f.section + '".');
        }
        if (f.widget === 'reference' && (!f.reference || !f.reference.lookup || !f.reference.lookup.endpoint)) {
          errors.push('Reference field "' + f.name + '" requires reference.lookup.endpoint.');
        }
      });
    }
    return { ok: errors.length === 0, errors: errors };
  }

  function resolveRecordTitle(schema, record) {
    var titleCfg = (schema && schema.presentation && schema.presentation.title) || {};
    var fields = Array.isArray(titleCfg.fields) ? titleCfg.fields : [schema.primaryKey];
    for (var i = 0; i < fields.length; i++) {
      if (!isEmpty(record[fields[i]])) return String(record[fields[i]]);
    }
    return titleCfg.fallback || schema.title || 'Record';
  }

  function makeUuid() {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID();
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
      var r = Math.random() * 16 | 0;
      var v = c === 'x' ? r : (r & 0x3 | 0x8);
      return v.toString(16);
    });
  }

  var api = {
    CONDITION_OPS: CONDITION_OPS,
    isEmpty: isEmpty,
    evaluateCondition: evaluateCondition,
    hasPermission: hasPermission,
    getApiOp: getApiOp,
    buildApiRequest: buildApiRequest,
    evaluateFieldRules: evaluateFieldRules,
    validateField: validateField,
    applyTransform: applyTransform,
    evaluateBusinessRules: evaluateBusinessRules,
    validateRecord: validateRecord,
    evaluateConditionalViews: evaluateConditionalViews,
    applyMasking: applyMasking,
    filterAndSortRecords: filterAndSortRecords,
    computeStatistics: computeStatistics,
    validateSchema: validateSchema,
    resolveRecordTitle: resolveRecordTitle,
    makeUuid: makeUuid,
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.MetaEngine = api;
})(typeof window !== 'undefined' ? window : globalThis);
