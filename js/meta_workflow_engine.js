/* ==========================================================================
   MetaStudio Pure Workflow Engine (Node & Browser Compatible)
   Defines, validates, auto-layouts, and executes node-graph automation
   workflows triggered by CRUD events across any metadata-driven entity.
   ========================================================================== */

(function (root) {
  'use strict';

  var CRUD_EVENTS = [
    { id: 'beforeCreate', label: 'Before Create', phase: 'before' },
    { id: 'afterCreate', label: 'After Create', phase: 'after' },
    { id: 'beforeUpdate', label: 'Before Update', phase: 'before' },
    { id: 'afterUpdate', label: 'After Update', phase: 'after' },
    { id: 'beforeSave', label: 'Before Save (Create or Update)', phase: 'before' },
    { id: 'afterSave', label: 'After Save (Create or Update)', phase: 'after' },
    { id: 'beforeDelete', label: 'Before Delete', phase: 'before' },
    { id: 'afterDelete', label: 'After Delete', phase: 'after' },
  ];

  var NODE_TYPES = {
    trigger: { label: 'CRUD Trigger', paletteLabel: 'Trigger', category: 'trigger', ports: ['next'], description: 'Starts workflow when a matching CRUD event fires.' },
    condition: { label: 'Condition Branch', paletteLabel: 'Condition', category: 'logic', ports: ['yes', 'no'], description: 'Evaluates field condition and branches Yes or No.' },
    setField: { label: 'Set Field', paletteLabel: 'Set Field', category: 'mutate', ports: ['next'], description: 'Assigns a static or templated value to a field.' },
    transform: { label: 'Transform Field', paletteLabel: 'Transform', category: 'mutate', ports: ['next'], description: 'Normalizes a field (trim, upper, lower, slug, upperSnake).' },
    block: { label: 'Block Operation', paletteLabel: 'Block', category: 'guard', ports: [], description: 'Rejects a before* CRUD event with a business rule error.' },
    warn: { label: 'Emit Warning', paletteLabel: 'Warning', category: 'guard', ports: ['next'], description: 'Attaches a non-blocking warning banner to the save response.' },
    notify: { label: 'Send Notification', paletteLabel: 'Notify', category: 'action', ports: ['next'], description: 'Queues an in-app, email, or Slack notification payload.' },
    webhook: { label: 'Dispatch Webhook', paletteLabel: 'Webhook', category: 'action', ports: ['next'], description: 'Prepares or posts a JSON payload to an external endpoint.' },
    auditLog: { label: 'Write Audit Log', paletteLabel: 'Audit', category: 'action', ports: ['next'], description: 'Records a structured audit entry with templated summary.' },
  };

  function getMetaEngine() {
    if (root && root.MetaEngine) return root.MetaEngine;
    if (typeof require === 'function') {
      try { return require('./meta_engine.js'); } catch { return null; }
    }
    return null;
  }

  function clone(v) {
    return JSON.parse(JSON.stringify(v));
  }

  function makeId(prefix) {
    var rnd = Math.random().toString(36).slice(2, 8);
    return (prefix || 'wf') + '_' + rnd;
  }

  function eventMatches(triggerEvent, actualEvent) {
    if (!triggerEvent || !actualEvent) return false;
    if (triggerEvent === actualEvent) return true;
    if (triggerEvent === 'beforeSave' && (actualEvent === 'beforeCreate' || actualEvent === 'beforeUpdate')) return true;
    if (triggerEvent === 'afterSave' && (actualEvent === 'afterCreate' || actualEvent === 'afterUpdate')) return true;
    return false;
  }

  function interpolateTemplate(template, record, ctx) {
    if (template === null || template === undefined) return '';
    var rec = record || {};
    var c = ctx || {};
    return String(template).replace(/\{\{\s*([a-zA-Z0-9_.-]+)\s*\}\}/g, function (_, key) {
      if (key === 'event') return c.event || '';
      if (key === 'entity') return c.entity || c.table || '';
      if (key === 'timestamp') return c.timestamp || new Date().toISOString();
      if (key === 'actor') return c.actor || 'system';
      if (Object.prototype.hasOwnProperty.call(rec, key)) {
        var v = rec[key];
        return v === null || v === undefined ? '' : String(v);
      }
      return '';
    });
  }

  function parseLiteralValue(raw) {
    if (typeof raw !== 'string') return raw;
    var trimmed = raw.trim();
    if (trimmed === 'true') return true;
    if (trimmed === 'false') return false;
    if (trimmed === 'null') return null;
    if (trimmed !== '' && !isNaN(Number(trimmed)) && /^-?\d+(\.\d+)?$/.test(trimmed)) return Number(trimmed);
    return raw;
  }

  function detectCycle(nodes, edges) {
    var adj = {};
    (nodes || []).forEach(function (n) { adj[n.id] = []; });
    (edges || []).forEach(function (e) {
      if (adj[e.from]) adj[e.from].push(e.to);
    });

    var color = {}; // 0/undef unvisited, 1 visiting, 2 done
    function dfs(u) {
      color[u] = 1;
      var nbrs = adj[u] || [];
      for (var i = 0; i < nbrs.length; i++) {
        var v = nbrs[i];
        if (color[v] === 1) return true;
        if (!color[v] && dfs(v)) return true;
      }
      color[u] = 2;
      return false;
    }

    var ids = Object.keys(adj);
    for (var j = 0; j < ids.length; j++) {
      if (!color[ids[j]] && dfs(ids[j])) return true;
    }
    return false;
  }

  function findReachable(triggerId, edges) {
    var seen = {};
    if (!triggerId) return seen;
    var queue = [triggerId];
    seen[triggerId] = true;
    while (queue.length) {
      var cur = queue.shift();
      (edges || []).forEach(function (e) {
        if (e.from === cur && !seen[e.to]) {
          seen[e.to] = true;
          queue.push(e.to);
        }
      });
    }
    return seen;
  }

  function validateWorkflow(wf) {
    var errors = [];
    var warnings = [];

    if (!wf || typeof wf !== 'object') {
      return { ok: false, errors: ['Workflow must be an object.'], warnings: [] };
    }
    if (!wf.name || !String(wf.name).trim()) errors.push('Workflow name is required.');
    if (!wf.entity || !String(wf.entity).trim()) errors.push('Target entity table is required.');
    if (!wf.event || !CRUD_EVENTS.some(function (ev) { return ev.id === wf.event; })) {
      errors.push('Invalid trigger event "' + (wf.event || '') + '".');
    }

    var nodes = Array.isArray(wf.nodes) ? wf.nodes : [];
    var edges = Array.isArray(wf.edges) ? wf.edges : [];
    var idMap = {};
    var triggers = [];

    nodes.forEach(function (n, idx) {
      if (!n || !n.id) { errors.push('Node at index ' + idx + ' is missing an id.'); return; }
      if (idMap[n.id]) errors.push('Duplicate node id "' + n.id + '".');
      idMap[n.id] = n;
      if (!NODE_TYPES[n.type]) errors.push('Node "' + n.id + '" has unsupported type "' + n.type + '".');
      if (n.type === 'trigger') triggers.push(n);

      var cfg = n.config || {};
      if (n.type === 'condition' && !cfg.when && !cfg.field) {
        errors.push('Condition node "' + (n.label || n.id) + '" requires a condition rule.');
      }
      if (n.type === 'setField' && !cfg.field) {
        errors.push('Set Field node "' + (n.label || n.id) + '" requires a target field.');
      }
      if (n.type === 'transform' && (!cfg.field || !cfg.transform)) {
        errors.push('Transform node "' + (n.label || n.id) + '" requires both field and transform.');
      }
      if (n.type === 'block' && !cfg.message) {
        errors.push('Block node "' + (n.label || n.id) + '" requires an error message.');
      }
      if (n.type === 'webhook' && !cfg.url) {
        warnings.push('Webhook node "' + (n.label || n.id) + '" has no URL configured.');
      }
    });

    if (triggers.length === 0) errors.push('Workflow must include a CRUD Trigger node.');
    if (triggers.length > 1) errors.push('Workflow may only have one CRUD Trigger node.');

    edges.forEach(function (e, i) {
      if (!idMap[e.from] || !idMap[e.to]) {
        errors.push('Edge[' + i + '] connects unknown node id.');
      }
      if (e.from === e.to) {
        errors.push('Self-loop edge on node "' + e.from + '" is not allowed.');
      }
    });

    if (detectCycle(nodes, edges)) {
      errors.push('Workflow graph contains a cycle. Remove circular edges.');
    }

    if (triggers.length === 1) {
      var reachable = findReachable(triggers[0].id, edges);
      nodes.forEach(function (n) {
        if (!reachable[n.id]) {
          warnings.push('Node "' + (n.label || n.id) + '" is not connected to the trigger.');
        }
      });
    }

    if (wf.event && wf.event.indexOf('after') === 0) {
      var hasBlock = nodes.some(function (n) { return n.type === 'block'; });
      if (hasBlock) warnings.push('Block nodes only reject before* events; they become audit warnings on ' + wf.event + '.');
    }

    return { ok: errors.length === 0, errors: errors, warnings: warnings };
  }

  function autoLayout(wf) {
    var copy = clone(wf);
    var nodes = copy.nodes || [];
    var edges = copy.edges || [];
    var trigger = nodes.find(function (n) { return n.type === 'trigger'; }) || nodes[0];
    if (!trigger) return copy;

    var depthMap = {};
    depthMap[trigger.id] = 0;
    var queue = [trigger.id];
    var guard = 0;
    while (queue.length && guard < 200) {
      guard++;
      var cur = queue.shift();
      edges.forEach(function (e) {
        if (e.from !== cur) return;
        var nextDepth = depthMap[cur] + 1;
        if (depthMap[e.to] === undefined || nextDepth > depthMap[e.to]) {
          depthMap[e.to] = nextDepth;
          queue.push(e.to);
        }
      });
    }

    var maxDepth = 0;
    nodes.forEach(function (n) {
      if (depthMap[n.id] === undefined) {
        depthMap[n.id] = maxDepth + 1;
      } else if (depthMap[n.id] > maxDepth) {
        maxDepth = depthMap[n.id];
      }
    });

    var columns = {};
    nodes.forEach(function (n) {
      var d = depthMap[n.id];
      if (!columns[d]) columns[d] = [];
      columns[d].push(n);
    });

    var colGap = 248;
    var rowGap = 128;
    Object.keys(columns).forEach(function (dk) {
      var col = columns[dk];
      var d = Number(dk);
      var totalH = (col.length - 1) * rowGap;
      var startY = Math.max(36, 175 - totalH / 2);
      col.forEach(function (n, idx) {
        n.x = 28 + d * colGap;
        n.y = Math.round(startY + idx * rowGap);
      });
    });

    return copy;
  }

  function executeWorkflow(wf, record, context) {
    var engine = getMetaEngine();
    var ctx = Object.assign({
      event: wf.event,
      entity: wf.entity,
      timestamp: new Date().toISOString(),
      dryRun: false,
      previousRecord: null,
      existingRecords: [],
    }, context || {});

    var working = clone(record || {});
    var steps = [];
    var nodeStatuses = {};
    var edgeStatuses = {};
    var mutations = {};
    var warnings = [];
    var notifications = [];
    var webhooks = [];
    var auditEntries = [];
    var blocked = false;
    var blockMessage = null;
    var startedAt = Date.now();

    if (!wf || !Array.isArray(wf.nodes) || !wf.nodes.length) {
      return {
        workflowId: wf && wf.id,
        workflowName: wf && wf.name,
        event: ctx.event,
        status: 'error',
        blocked: false,
        blockMessage: null,
        error: 'Workflow has no nodes.',
        record: working,
        mutations: mutations,
        warnings: warnings,
        notifications: notifications,
        webhooks: webhooks,
        auditEntries: auditEntries,
        steps: steps,
        nodeStatuses: nodeStatuses,
        edgeStatuses: edgeStatuses,
        durationMs: Date.now() - startedAt,
        timestamp: ctx.timestamp,
      };
    }

    var nodeById = {};
    wf.nodes.forEach(function (n) { nodeById[n.id] = n; });
    var edges = Array.isArray(wf.edges) ? wf.edges : [];
    var trigger = wf.nodes.find(function (n) { return n.type === 'trigger'; });

    if (!trigger) {
      return {
        workflowId: wf.id,
        workflowName: wf.name,
        event: ctx.event,
        status: 'error',
        blocked: false,
        blockMessage: null,
        error: 'No trigger node found.',
        record: working,
        mutations: mutations,
        warnings: warnings,
        notifications: notifications,
        webhooks: webhooks,
        auditEntries: auditEntries,
        steps: steps,
        nodeStatuses: nodeStatuses,
        edgeStatuses: edgeStatuses,
        durationMs: Date.now() - startedAt,
        timestamp: ctx.timestamp,
      };
    }

    function outgoing(nodeId, port) {
      return edges.filter(function (e) {
        if (e.from !== nodeId) return false;
        if (!port) return true;
        return (e.port || 'next') === port;
      });
    }

    var queue = [trigger.id];
    var visits = 0;
    var maxSteps = 60;

    while (queue.length && visits < maxSteps && !blocked) {
      visits++;
      var nid = queue.shift();
      var node = nodeById[nid];
      if (!node) continue;
      var cfg = node.config || {};

      if (node.type === 'trigger') {
        nodeStatuses[node.id] = 'pass';
        steps.push({
          nodeId: node.id,
          type: node.type,
          label: node.label || 'CRUD Trigger',
          outcome: 'fired',
          detail: 'Matched ' + ctx.event + ' on ' + ctx.entity,
        });
        outgoing(node.id, 'next').forEach(function (e) {
          edgeStatuses[e.id || (e.from + '>' + e.to)] = 'active';
          queue.push(e.to);
        });
      } else if (node.type === 'condition') {
        var cond = cfg.when || { field: cfg.field, op: cfg.op || 'eq', value: parseLiteralValue(cfg.value) };
        var matched = engine ? engine.evaluateCondition(cond, working) : false;
        var chosenPort = matched ? 'yes' : 'no';
        nodeStatuses[node.id] = matched ? 'yes' : 'no';
        steps.push({
          nodeId: node.id,
          type: node.type,
          label: node.label || 'Condition',
          outcome: chosenPort,
          detail: (cond.field ? (cond.field + ' ' + (cond.op || 'eq') + (cond.value !== undefined && cond.value !== '' ? ' ' + String(cond.value) : '')) : 'Compound condition') + ' → ' + chosenPort.toUpperCase(),
        });
        outgoing(node.id, chosenPort).forEach(function (e) {
          edgeStatuses[e.id || (e.from + '>' + e.to)] = 'active';
          queue.push(e.to);
        });
        outgoing(node.id, matched ? 'no' : 'yes').forEach(function (e) {
          edgeStatuses[e.id || (e.from + '>' + e.to)] = 'skipped';
        });
      } else if (node.type === 'setField') {
        var nextVal = typeof cfg.value === 'string' && cfg.value.indexOf('{{') !== -1
          ? interpolateTemplate(cfg.value, working, ctx)
          : parseLiteralValue(cfg.value);
        var prevVal = working[cfg.field];
        working[cfg.field] = nextVal;
        mutations[cfg.field] = nextVal;
        nodeStatuses[node.id] = 'pass';
        steps.push({
          nodeId: node.id,
          type: node.type,
          label: node.label || 'Set Field',
          outcome: 'mutated',
          detail: cfg.field + ': ' + JSON.stringify(prevVal) + ' → ' + JSON.stringify(nextVal),
        });
        outgoing(node.id, 'next').forEach(function (e) {
          edgeStatuses[e.id || (e.from + '>' + e.to)] = 'active';
          queue.push(e.to);
        });
      } else if (node.type === 'transform') {
        var beforeT = working[cfg.field];
        var afterT = engine ? engine.applyTransform(beforeT, cfg.transform) : beforeT;
        if (afterT !== beforeT) {
          working[cfg.field] = afterT;
          mutations[cfg.field] = afterT;
        }
        nodeStatuses[node.id] = 'pass';
        steps.push({
          nodeId: node.id,
          type: node.type,
          label: node.label || 'Transform Field',
          outcome: afterT !== beforeT ? 'mutated' : 'unchanged',
          detail: cfg.field + ' (' + cfg.transform + '): ' + JSON.stringify(beforeT) + ' → ' + JSON.stringify(afterT),
        });
        outgoing(node.id, 'next').forEach(function (e) {
          edgeStatuses[e.id || (e.from + '>' + e.to)] = 'active';
          queue.push(e.to);
        });
      } else if (node.type === 'warn') {
        var warnMsg = interpolateTemplate(cfg.message || 'Workflow warning triggered.', working, ctx);
        warnings.push({ workflowId: wf.id, workflowName: wf.name, message: warnMsg });
        nodeStatuses[node.id] = 'warn';
        steps.push({
          nodeId: node.id,
          type: node.type,
          label: node.label || 'Warning',
          outcome: 'warned',
          detail: warnMsg,
        });
        outgoing(node.id, 'next').forEach(function (e) {
          edgeStatuses[e.id || (e.from + '>' + e.to)] = 'active';
          queue.push(e.to);
        });
      } else if (node.type === 'block') {
        var errMsg = interpolateTemplate(cfg.message || 'Operation blocked by workflow rule.', working, ctx);
        if (ctx.event && ctx.event.indexOf('before') === 0) {
          blocked = true;
          blockMessage = errMsg;
          nodeStatuses[node.id] = 'blocked';
          steps.push({
            nodeId: node.id,
            type: node.type,
            label: node.label || 'Block Operation',
            outcome: 'blocked',
            detail: errMsg,
          });
        } else {
          warnings.push({ workflowId: wf.id, workflowName: wf.name, message: errMsg });
          nodeStatuses[node.id] = 'warn';
          steps.push({
            nodeId: node.id,
            type: node.type,
            label: node.label || 'Block (Warning in after*)',
            outcome: 'warned',
            detail: errMsg,
          });
        }
      } else if (node.type === 'notify') {
        var nMsg = interpolateTemplate(cfg.message || 'Record {{name}} triggered {{event}}.', working, ctx);
        var notif = {
          channel: cfg.channel || 'in-app',
          recipient: cfg.recipient || 'admins@metastudio.dev',
          title: interpolateTemplate(cfg.title || wf.name, working, ctx),
          message: nMsg,
          ts: ctx.timestamp,
        };
        notifications.push(notif);
        nodeStatuses[node.id] = 'pass';
        steps.push({
          nodeId: node.id,
          type: node.type,
          label: node.label || 'Send Notification',
          outcome: 'notified',
          detail: '[' + notif.channel + '] → ' + notif.recipient + ': ' + nMsg,
        });
        outgoing(node.id, 'next').forEach(function (e) {
          edgeStatuses[e.id || (e.from + '>' + e.to)] = 'active';
          queue.push(e.to);
        });
      } else if (node.type === 'webhook') {
        var wUrl = interpolateTemplate(cfg.url || 'https://hooks.example.com/metastudio', working, ctx);
        var rawPayload = cfg.payloadTemplate || '{"event":"{{event}}","entity":"{{entity}}","record":"{{name}}","timestamp":"{{timestamp}}"}';
        var renderedPayload = interpolateTemplate(rawPayload, working, ctx);
        var hook = {
          method: (cfg.method || 'POST').toUpperCase(),
          url: wUrl,
          payload: renderedPayload,
          dryRun: Boolean(ctx.dryRun),
          ts: ctx.timestamp,
        };
        webhooks.push(hook);
        nodeStatuses[node.id] = 'pass';
        steps.push({
          nodeId: node.id,
          type: node.type,
          label: node.label || 'Webhook',
          outcome: ctx.dryRun ? 'simulated' : 'dispatched',
          detail: hook.method + ' ' + wUrl,
        });
        outgoing(node.id, 'next').forEach(function (e) {
          edgeStatuses[e.id || (e.from + '>' + e.to)] = 'active';
          queue.push(e.to);
        });
      } else if (node.type === 'auditLog') {
        var summary = interpolateTemplate(cfg.message || '{{event}} executed on {{entity}} ({{name}}).', working, ctx);
        var audit = {
          action: cfg.action || ctx.event,
          severity: cfg.severity || 'info',
          message: summary,
          ts: ctx.timestamp,
        };
        auditEntries.push(audit);
        nodeStatuses[node.id] = 'pass';
        steps.push({
          nodeId: node.id,
          type: node.type,
          label: node.label || 'Audit Log',
          outcome: 'logged',
          detail: '[' + audit.severity + '] ' + summary,
        });
        outgoing(node.id, 'next').forEach(function (e) {
          edgeStatuses[e.id || (e.from + '>' + e.to)] = 'active';
          queue.push(e.to);
        });
      }
    }

    return {
      workflowId: wf.id,
      workflowName: wf.name,
      entity: ctx.entity,
      event: ctx.event,
      dryRun: Boolean(ctx.dryRun),
      status: blocked ? 'blocked' : (visits >= maxSteps ? 'error' : 'completed'),
      blocked: blocked,
      blockMessage: blockMessage,
      error: visits >= maxSteps ? 'Max step limit exceeded.' : null,
      record: working,
      mutations: mutations,
      warnings: warnings,
      notifications: notifications,
      webhooks: webhooks,
      auditEntries: auditEntries,
      steps: steps,
      nodeStatuses: nodeStatuses,
      edgeStatuses: edgeStatuses,
      durationMs: Date.now() - startedAt,
      timestamp: ctx.timestamp,
    };
  }

  function executeWorkflowsForEvent(workflows, entityTable, event, record, context) {
    var matching = (workflows || []).filter(function (wf) {
      return wf && wf.enabled !== false && wf.entity === entityTable && eventMatches(wf.event, event);
    }).sort(function (a, b) {
      return (Number(a.priority) || 100) - (Number(b.priority) || 100);
    });

    var working = clone(record || {});
    var runs = [];
    var warnings = [];
    var notifications = [];
    var webhooks = [];
    var auditEntries = [];
    var mutations = {};
    var blocked = false;
    var blockMessage = null;
    var blockedBy = null;

    for (var i = 0; i < matching.length; i++) {
      var wf = matching[i];
      var res = executeWorkflow(wf, working, Object.assign({}, context || {}, { entity: entityTable, event: event }));
      runs.push(res);
      warnings = warnings.concat(res.warnings);
      notifications = notifications.concat(res.notifications);
      webhooks = webhooks.concat(res.webhooks);
      auditEntries = auditEntries.concat(res.auditEntries);
      Object.assign(mutations, res.mutations);
      working = res.record;
      if (res.blocked) {
        blocked = true;
        blockMessage = res.blockMessage;
        blockedBy = wf.name;
        break;
      }
    }

    return {
      ok: !blocked,
      blocked: blocked,
      blockMessage: blockMessage,
      blockedBy: blockedBy,
      record: working,
      mutations: mutations,
      warnings: warnings,
      notifications: notifications,
      webhooks: webhooks,
      auditEntries: auditEntries,
      runs: runs,
    };
  }

  function getDefaultWorkflows() {
    return [
      {
        id: 'wf_module_normalize_audit',
        name: 'Normalize Module Code & Warn Low Priority',
        description: 'Normalizes module_code to UPPER_SNAKE_CASE on save, warns when sort_order is over 100, and logs an audit summary.',
        entity: 'catalog_module',
        event: 'beforeSave',
        priority: 10,
        enabled: true,
        nodes: [
          { id: 'n_trg', type: 'trigger', label: 'Module Before Save', x: 36, y: 170, config: {} },
          { id: 'n_norm', type: 'transform', label: 'Format Code', x: 300, y: 170, config: { field: 'module_code', transform: 'upperSnake' } },
          { id: 'n_chk', type: 'condition', label: 'Low Priority (>100)?', x: 564, y: 170, config: { field: 'sort_order', op: 'gt', value: 100 } },
          { id: 'n_warn', type: 'warn', label: 'Sort Order Notice', x: 836, y: 80, config: { message: 'Module {{module_code}} uses low priority sort order ({{sort_order}}).' } },
          { id: 'n_audit', type: 'auditLog', label: 'Record Normalized', x: 836, y: 260, config: { severity: 'info', action: 'module.normalized', message: 'Prepared {{module_code}} for {{event}}.' } },
        ],
        edges: [
          { id: 'e1', from: 'n_trg', to: 'n_norm', port: 'next' },
          { id: 'e2', from: 'n_norm', to: 'n_chk', port: 'next' },
          { id: 'e3', from: 'n_chk', to: 'n_warn', port: 'yes' },
          { id: 'e4', from: 'n_chk', to: 'n_audit', port: 'no' },
        ],
      },
      {
        id: 'wf_core_delete_guard',
        name: 'Core Module Delete Guard',
        description: 'Blocks deletion of protected Core modules and alerts platform administrators if attempted.',
        entity: 'catalog_module',
        event: 'beforeDelete',
        priority: 5,
        enabled: true,
        nodes: [
          { id: 'n_trg', type: 'trigger', label: 'Module Before Delete', x: 36, y: 170, config: {} },
          { id: 'n_is_core', type: 'condition', label: 'Is Core Module?', x: 304, y: 170, config: { field: 'is_core', op: 'isTrue', value: '' } },
          { id: 'n_notify', type: 'notify', label: 'Alert Platform Ops', x: 576, y: 84, config: { channel: 'slack', recipient: '#platform-guards', message: 'Blocked deletion attempt on core module {{module_code}}.' } },
          { id: 'n_block', type: 'block', label: 'Deny Deletion', x: 848, y: 84, config: { message: 'Core module {{module_code}} cannot be deleted by policy.' } },
          { id: 'n_audit_ok', type: 'auditLog', label: 'Approve Delete Audit', x: 576, y: 256, config: { severity: 'warn', action: 'module.delete_allowed', message: 'Non-core module {{module_code}} cleared for deletion.' } },
        ],
        edges: [
          { id: 'e1', from: 'n_trg', to: 'n_is_core', port: 'next' },
          { id: 'e2', from: 'n_is_core', to: 'n_notify', port: 'yes' },
          { id: 'e3', from: 'n_notify', to: 'n_block', port: 'next' },
          { id: 'e4', from: 'n_is_core', to: 'n_audit_ok', port: 'no' },
        ],
      },
      {
        id: 'wf_module_create_webhook',
        name: 'New Module Sync Webhook',
        description: 'Dispatches a webhook and sends a notification whenever a new module is created.',
        entity: 'catalog_module',
        event: 'afterCreate',
        priority: 20,
        enabled: true,
        nodes: [
          { id: 'n_trg', type: 'trigger', label: 'Module Created', x: 36, y: 170, config: {} },
          { id: 'n_hook', type: 'webhook', label: 'Sync Catalog API', x: 304, y: 170, config: { method: 'POST', url: 'https://hooks.metastudio.dev/catalog/sync', payloadTemplate: '{"event":"{{event}}","code":"{{module_code}}","name":"{{name}}","category":"{{category}}"}' } },
          { id: 'n_chk', type: 'condition', label: 'Category == Security?', x: 572, y: 170, config: { field: 'category', op: 'eq', value: 'Security' } },
          { id: 'n_sec', type: 'notify', label: 'Notify SecOps', x: 844, y: 86, config: { channel: 'email', recipient: 'secops@metastudio.dev', message: 'New Security module {{module_code}} ({{name}}) created.' } },
          { id: 'n_log', type: 'auditLog', label: 'Log Creation', x: 844, y: 256, config: { severity: 'info', action: 'module.created', message: 'Synced module {{module_code}} to downstream catalog.' } },
        ],
        edges: [
          { id: 'e1', from: 'n_trg', to: 'n_hook', port: 'next' },
          { id: 'e2', from: 'n_hook', to: 'n_chk', port: 'next' },
          { id: 'e3', from: 'n_chk', to: 'n_sec', port: 'yes' },
          { id: 'e4', from: 'n_chk', to: 'n_log', port: 'no' },
        ],
      },
      {
        id: 'wf_app_deactivate_alert',
        name: 'Application Deactivation Alert',
        description: 'Detects inactive applications upon update and notifies tenant owners with an audit entry.',
        entity: 'catalog_application',
        event: 'afterUpdate',
        priority: 15,
        enabled: true,
        nodes: [
          { id: 'n_trg', type: 'trigger', label: 'App Updated', x: 36, y: 170, config: {} },
          { id: 'n_chk', type: 'condition', label: 'Is Inactive?', x: 304, y: 170, config: { field: 'is_active', op: 'isFalse', value: '' } },
          { id: 'n_notify', type: 'notify', label: 'Alert App Owners', x: 576, y: 92, config: { channel: 'in-app', recipient: 'tenant-admins', message: 'Application {{name}} ({{app_code}}) was marked inactive.' } },
          { id: 'n_log', type: 'auditLog', label: 'Audit Status Change', x: 848, y: 92, config: { severity: 'warn', action: 'application.deactivated', message: 'App {{app_code}} transitioned to inactive.' } },
        ],
        edges: [
          { id: 'e1', from: 'n_trg', to: 'n_chk', port: 'next' },
          { id: 'e2', from: 'n_chk', to: 'n_notify', port: 'yes' },
          { id: 'e3', from: 'n_notify', to: 'n_log', port: 'next' },
        ],
      },
    ];
  }

  var TEMPLATES = [
    {
      id: 'tpl_blank',
      label: 'Blank Workflow',
      description: 'Start with a single CRUD Trigger node.',
      build: function (entity, event) {
        return {
          id: makeId('wf'),
          name: 'New Automation Workflow',
          description: 'Custom CRUD automation rule.',
          entity: entity || 'catalog_module',
          event: event || 'beforeSave',
          priority: 50,
          enabled: true,
          nodes: [
            { id: makeId('n'), type: 'trigger', label: 'CRUD Trigger', x: 36, y: 170, config: {} },
          ],
          edges: [],
        };
      },
    },
    {
      id: 'tpl_auto_flag',
      label: 'Auto-Set Flag by Condition',
      description: 'Evaluates a field condition and assigns a value or warning.',
      build: function (entity, event) {
        var t = makeId('n');
        var c = makeId('n');
        var s = makeId('n');
        var w = makeId('n');
        return {
          id: makeId('wf'),
          name: 'Conditional Auto-Tagging',
          description: 'Automatically enforces active state or warns on match.',
          entity: entity || 'catalog_module',
          event: event || 'beforeSave',
          priority: 30,
          enabled: true,
          nodes: [
            { id: t, type: 'trigger', label: 'Before Save', x: 36, y: 170, config: {} },
            { id: c, type: 'condition', label: 'Check Category', x: 304, y: 170, config: { field: 'category', op: 'eq', value: 'Core' } },
            { id: s, type: 'setField', label: 'Force Core Flag', x: 576, y: 92, config: { field: 'is_core', value: true } },
            { id: w, type: 'warn', label: 'Review Category', x: 576, y: 256, config: { message: 'Record {{name}} is not classified as Core.' } },
          ],
          edges: [
            { id: makeId('e'), from: t, to: c, port: 'next' },
            { id: makeId('e'), from: c, to: s, port: 'yes' },
            { id: makeId('e'), from: c, to: w, port: 'no' },
          ],
        };
      },
    },
    {
      id: 'tpl_webhook_notify',
      label: 'Webhook & Notification',
      description: 'Pushes JSON payload to an external endpoint and notifies a channel.',
      build: function (entity, event) {
        var t = makeId('n');
        var h = makeId('n');
        var n = makeId('n');
        return {
          id: makeId('wf'),
          name: 'External Webhook Sync',
          description: 'Sends structured CRUD event webhook and team alert.',
          entity: entity || 'catalog_module',
          event: event || 'afterCreate',
          priority: 40,
          enabled: true,
          nodes: [
            { id: t, type: 'trigger', label: 'After Create', x: 36, y: 170, config: {} },
            { id: h, type: 'webhook', label: 'POST Webhook', x: 304, y: 170, config: { method: 'POST', url: 'https://hooks.example.com/events', payloadTemplate: '{"event":"{{event}}","entity":"{{entity}}","name":"{{name}}"}' } },
            { id: n, type: 'notify', label: 'Notify Channel', x: 576, y: 170, config: { channel: 'slack', recipient: '#ops-events', message: 'Dispatched {{event}} for {{name}}.' } },
          ],
          edges: [
            { id: makeId('e'), from: t, to: h, port: 'next' },
            { id: makeId('e'), from: h, to: n, port: 'next' },
          ],
        };
      },
    },
  ];

  var api = {
    CRUD_EVENTS: CRUD_EVENTS,
    NODE_TYPES: NODE_TYPES,
    makeId: makeId,
    clone: clone,
    eventMatches: eventMatches,
    interpolateTemplate: interpolateTemplate,
    detectCycle: detectCycle,
    validateWorkflow: validateWorkflow,
    autoLayout: autoLayout,
    executeWorkflow: executeWorkflow,
    executeWorkflowsForEvent: executeWorkflowsForEvent,
    getDefaultWorkflows: getDefaultWorkflows,
    TEMPLATES: TEMPLATES,
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.MetaWorkflowEngine = api;
})(typeof window !== 'undefined' ? window : globalThis);
