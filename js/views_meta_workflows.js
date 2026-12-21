/* ==========================================================================
   MetaStudio Visual Workflow Builder View
   Interactive node-graph canvas, SVG bezier edge wiring, live inspector,
   dry-run CRUD simulator, and execution history for automated business rules.
   ========================================================================== */

(function (root) {
  'use strict';

  var NODE_W = 216;
  var NODE_H_FALLBACK = 92;

  var viewState = {
    selectedWfId: null,
    draft: null,
    dirty: false,
    selectedNodeId: null,
    wiringFrom: null, // { nodeId, port }
    zoom: typeof window !== 'undefined' && window.innerWidth < 1600 ? 0.75 : 0.9,
    inspectorTab: 'node', // 'node' | 'workflow'
    bottomTab: 'simulator', // 'simulator' | 'history' | 'json'
    simRecordId: '',
    simCustomJson: '',
    lastRun: null,
    expandedRunId: null,
  };

  function getWfe() { return root.MetaWorkflowEngine; }
  function getEngine() { return root.MetaEngine; }
  function getClient() { return root.MetaApiClient; }
  function getW() { return root.MetaWidgets; }

  function ensureSelection() {
    var client = getClient();
    var wfe = getWfe();
    var list = client.getWorkflows();
    if (!list.length) {
      viewState.selectedWfId = null;
      viewState.draft = null;
      return;
    }
    if (!viewState.selectedWfId || !list.some(function (w) { return w.id === viewState.selectedWfId; })) {
      viewState.selectedWfId = list[0].id;
      viewState.draft = wfe.clone(list[0]);
      viewState.dirty = false;
      viewState.selectedNodeId = (viewState.draft.nodes[0] && viewState.draft.nodes[0].id) || null;
      viewState.wiringFrom = null;
      viewState.lastRun = null;
      viewState.simRecordId = '';
      viewState.simCustomJson = '';
    } else if (!viewState.draft) {
      var found = list.find(function (w) { return w.id === viewState.selectedWfId; });
      viewState.draft = wfe.clone(found);
      viewState.selectedNodeId = (viewState.draft.nodes[0] && viewState.draft.nodes[0].id) || null;
    }
  }

  function loadWorkflow(wfId) {
    var client = getClient();
    var wfe = getWfe();
    var found = client.getWorkflows().find(function (w) { return w.id === wfId; });
    if (!found) return;
    viewState.selectedWfId = found.id;
    viewState.draft = wfe.clone(found);
    viewState.dirty = false;
    viewState.selectedNodeId = (found.nodes[0] && found.nodes[0].id) || null;
    viewState.wiringFrom = null;
    viewState.lastRun = null;
    viewState.simRecordId = '';
    viewState.simCustomJson = '';
  }

  function getEntityFields(entityTable) {
    var state = getClient().getState();
    var schema = state.schemas[entityTable];
    if (!schema || !Array.isArray(schema.fields)) return [];
    return schema.fields;
  }

  function getEventLabel(eventId) {
    var ev = getWfe().CRUD_EVENTS.find(function (e) { return e.id === eventId; });
    return ev ? ev.label : eventId;
  }

  function nodeSubtitle(node) {
    var c = node.config || {};
    switch (node.type) {
      case 'trigger':
        return (viewState.draft ? viewState.draft.entity : '') + ' · ' + (viewState.draft ? viewState.draft.event : '');
      case 'condition':
        if (c.when) return 'Compound JSON rule';
        var op = c.op || 'eq';
        if (op === 'isTrue' || op === 'isFalse' || op === 'isEmpty' || op === 'notEmpty') {
          return (c.field || 'field') + ' ' + op;
        }
        return (c.field || 'field') + ' ' + op + ' ' + (c.value !== undefined && c.value !== '' ? String(c.value) : '""');
      case 'setField':
        return (c.field || 'field') + ' = ' + JSON.stringify(c.value !== undefined ? c.value : '');
      case 'transform':
        return (c.field || 'field') + ' → ' + (c.transform || 'trim');
      case 'block':
        return c.message || 'Reject CRUD operation';
      case 'warn':
        return c.message || 'Emit non-blocking warning';
      case 'notify':
        return '[' + (c.channel || 'in-app') + '] → ' + (c.recipient || 'admins');
      case 'webhook':
        return (c.method || 'POST') + ' ' + (c.url || 'https://...');
      case 'auditLog':
        return '[' + (c.severity || 'info') + '] ' + (c.action || 'audit.event');
      default:
        return '';
    }
  }

  function nodeCategoryClass(type) {
    var def = getWfe().NODE_TYPES[type];
    return def ? 'cat-' + def.category : 'cat-action';
  }

  function nodeTypeBadge(type) {
    var map = {
      trigger: 'TRIGGER',
      condition: 'CONDITION',
      setField: 'SET FIELD',
      transform: 'TRANSFORM',
      block: 'BLOCK',
      warn: 'WARNING',
      notify: 'NOTIFY',
      webhook: 'WEBHOOK',
      auditLog: 'AUDIT',
    };
    return map[type] || String(type).toUpperCase();
  }

  function getPortOffsets(node, canvasEl) {
    var el = canvasEl ? canvasEl.querySelector('[data-wf-node="' + node.id + '"]') : null;
    var h = el ? el.offsetHeight : NODE_H_FALLBACK;
    var x = Number(node.x) || 0;
    var y = Number(node.y) || 0;
    return {
      in: { x: x, y: y + h / 2 },
      next: { x: x + NODE_W, y: y + h / 2 },
      yes: { x: x + NODE_W, y: y + Math.round(h * 0.34) },
      no: { x: x + NODE_W, y: y + Math.round(h * 0.72) },
      h: h,
    };
  }

  function computeCanvasBounds(wf) {
    var maxX = 1100;
    var maxY = 440;
    (wf.nodes || []).forEach(function (n) {
      maxX = Math.max(maxX, (Number(n.x) || 0) + NODE_W + 90);
      maxY = Math.max(maxY, (Number(n.y) || 0) + 160);
    });
    return { width: maxX, height: maxY };
  }

  function buildEdgesSvgHtml(wf, canvasEl) {
    var w = getW();
    var nodeMap = {};
    (wf.nodes || []).forEach(function (n) { nodeMap[n.id] = n; });
    var runEdgeMap = (viewState.lastRun && viewState.lastRun.edgeStatuses) || {};

    var paths = (wf.edges || []).map(function (e) {
      var fromNode = nodeMap[e.from];
      var toNode = nodeMap[e.to];
      if (!fromNode || !toNode) return '';
      var fp = getPortOffsets(fromNode, canvasEl);
      var tp = getPortOffsets(toNode, canvasEl);
      var port = e.port || 'next';
      var start = fp[port] || fp.next;
      var end = tp.in;
      var dx = Math.max(54, Math.abs(end.x - start.x) * 0.5);
      var d = 'M ' + start.x + ' ' + start.y +
              ' C ' + (start.x + dx) + ' ' + start.y + ', ' +
              (end.x - dx) + ' ' + end.y + ', ' +
              end.x + ' ' + end.y;
      var mx = Math.round((start.x + end.x) / 2);
      var my = Math.round((start.y + end.y) / 2);
      var status = runEdgeMap[e.id || (e.from + '>' + e.to)] || '';
      var cls = 'wf-edge' +
        (port === 'yes' ? ' is-yes' : (port === 'no' ? ' is-no' : '')) +
        (status === 'active' ? ' is-run-active' : (status === 'skipped' ? ' is-run-skipped' : ''));

      var labelHtml = port === 'yes' || port === 'no'
        ? '<g class="wf-edge-tag-g" transform="translate(' + (start.x + 18) + ',' + (start.y - 9) + ')">' +
            '<rect width="30" height="16" rx="4" class="wf-edge-tag-bg ' + (port === 'yes' ? 'is-yes' : 'is-no') + '"></rect>' +
            '<text x="15" y="11" text-anchor="middle" class="wf-edge-tag-txt">' + port.toUpperCase() + '</text>' +
          '</g>'
        : '';

      return '<g class="wf-edge-group" data-wf-edge="' + w.esc(e.id) + '">' +
        '<path d="' + d + '" class="wf-edge-hit"></path>' +
        '<path d="' + d + '" class="' + cls + '"></path>' +
        labelHtml +
        '<g class="wf-edge-del" data-wf-del-edge="' + w.esc(e.id) + '" transform="translate(' + mx + ',' + my + ')" role="button" aria-label="Disconnect edge">' +
          '<circle r="9" class="wf-edge-del-bg"></circle>' +
          '<text x="0" y="3.5" text-anchor="middle" class="wf-edge-del-x">×</text>' +
        '</g>' +
      '</g>';
    }).join('');

    return paths;
  }

  function redrawEdges(container) {
    var wf = viewState.draft;
    if (!wf) return;
    var svg = container.querySelector('#wf-edges-svg');
    var stage = container.querySelector('#wf-canvas-stage');
    if (!svg || !stage) return;
    var bounds = computeCanvasBounds(wf);
    stage.style.width = bounds.width + 'px';
    stage.style.height = bounds.height + 'px';
    svg.setAttribute('viewBox', '0 0 ' + bounds.width + ' ' + bounds.height);
    svg.setAttribute('width', String(bounds.width));
    svg.setAttribute('height', String(bounds.height));
    svg.innerHTML = buildEdgesSvgHtml(wf, stage);
    bindEdgeDeleteHandlers(container);
  }

  function bindEdgeDeleteHandlers(container) {
    container.querySelectorAll('[data-wf-del-edge]').forEach(function (g) {
      g.addEventListener('click', function (ev) {
        ev.stopPropagation();
        var eid = g.getAttribute('data-wf-del-edge');
        viewState.draft.edges = viewState.draft.edges.filter(function (e) { return e.id !== eid; });
        viewState.dirty = true;
        viewState.lastRun = null;
        redrawEdges(container);
        updateDirtyBadge(container);
      });
    });
  }

  function updateDirtyBadge(container) {
    var el = container.querySelector('#wf-dirty-flag');
    if (el) el.style.display = viewState.dirty ? 'inline-flex' : 'none';
  }

  function renderInspectorHtml() {
    var w = getW();
    var wfe = getWfe();
    var engine = getEngine();
    var wf = viewState.draft;
    var state = getClient().getState();
    if (!wf) return '<div class="ms-empty">Select or create a workflow.</div>';

    var node = wf.nodes.find(function (n) { return n.id === viewState.selectedNodeId; }) || wf.nodes[0];
    var fields = getEntityFields(wf.entity);
    var tables = Object.keys(state.schemas);

    var tabHeader =
      '<div class="ms-seg" style="width:100%;" role="tablist">' +
        '<button type="button" class="ms-seg-btn' + (viewState.inspectorTab === 'node' ? ' is-active' : '') + '" style="flex:1;" data-wf-itab="node">Node Config</button>' +
        '<button type="button" class="ms-seg-btn' + (viewState.inspectorTab === 'workflow' ? ' is-active' : '') + '" style="flex:1;" data-wf-itab="workflow">Workflow</button>' +
      '</div>';

    if (viewState.inspectorTab === 'workflow' || !node) {
      return tabHeader +
        '<div class="wf-inspector-body">' +
          '<div class="ms-field">' +
            '<label class="ms-label" for="wf-prop-name">Workflow Name</label>' +
            '<input id="wf-prop-name" class="ms-input" value="' + w.esc(wf.name) + '" />' +
          '</div>' +
          '<div class="ms-field">' +
            '<label class="ms-label" for="wf-prop-desc">Description</label>' +
            '<textarea id="wf-prop-desc" class="ms-textarea" rows="2">' + w.esc(wf.description || '') + '</textarea>' +
          '</div>' +
          '<div class="ms-field">' +
            '<label class="ms-label" for="wf-prop-entity">Target Entity</label>' +
            '<select id="wf-prop-entity" class="ms-select">' +
              tables.map(function (t) {
                return '<option value="' + w.esc(t) + '"' + (wf.entity === t ? ' selected' : '') + '>' + w.esc(state.schemas[t].title) + ' (' + w.esc(t) + ')</option>';
              }).join('') +
            '</select>' +
          '</div>' +
          '<div class="ms-field">' +
            '<label class="ms-label" for="wf-prop-event">CRUD Trigger Event</label>' +
            '<select id="wf-prop-event" class="ms-select">' +
              wfe.CRUD_EVENTS.map(function (ev) {
                return '<option value="' + w.esc(ev.id) + '"' + (wf.event === ev.id ? ' selected' : '') + '>' + w.esc(ev.label) + '</option>';
              }).join('') +
            '</select>' +
          '</div>' +
          '<div class="ms-field">' +
            '<label class="ms-label" for="wf-prop-prio">Priority (lower runs first)</label>' +
            '<input id="wf-prop-prio" type="number" class="ms-input mono" min="1" max="999" value="' + w.esc(wf.priority || 50) + '" />' +
          '</div>' +
          '<label class="ms-switch-row">' +
            '<span class="text-sm">Workflow Enabled</span>' +
            '<input id="wf-prop-enabled" type="checkbox" class="ms-switch"' + (wf.enabled !== false ? ' checked' : '') + ' />' +
          '</label>' +
          '<div class="ms-alert ms-alert-info">' +
            '<strong>Template Tokens</strong>' +
            '<span class="mono text-xs">' + fields.slice(0, 6).map(function (f) { return '{{' + w.esc(f.name) + '}}'; }).join(' ') + ' {{event}} {{entity}}</span>' +
          '</div>' +
        '</div>';
    }

    var cfg = node.config || {};
    var fieldOptions = '<option value="">Select field...</option>' + fields.map(function (f) {
      return '<option value="' + w.esc(f.name) + '"' + (cfg.field === f.name ? ' selected' : '') + '>' + w.esc((f.ui && f.ui.label) || f.label || f.name) + ' (' + w.esc(f.name) + ')</option>';
    }).join('');

    var body = '<div class="wf-inspector-body">' +
      '<div class="wf-inspector-node-head">' +
        '<span class="wf-cat-tag ' + nodeCategoryClass(node.type) + '">' + nodeTypeBadge(node.type) + '</span>' +
        '<span class="mono text-xs muted">' + w.esc(node.id) + '</span>' +
      '</div>' +
      '<div class="ms-field">' +
        '<label class="ms-label" for="wf-node-label">Node Label</label>' +
        '<input id="wf-node-label" class="ms-input" value="' + w.esc(node.label || '') + '" />' +
      '</div>';

    if (node.type === 'trigger') {
      body +=
        '<div class="ms-field">' +
          '<label class="ms-label" for="wf-trg-entity">Target Entity</label>' +
          '<select id="wf-trg-entity" class="ms-select">' +
            tables.map(function (t) {
              return '<option value="' + w.esc(t) + '"' + (wf.entity === t ? ' selected' : '') + '>' + w.esc(state.schemas[t].title) + ' (' + w.esc(t) + ')</option>';
            }).join('') +
          '</select>' +
        '</div>' +
        '<div class="ms-field">' +
          '<label class="ms-label" for="wf-trg-event">CRUD Event</label>' +
          '<select id="wf-trg-event" class="ms-select">' +
            wfe.CRUD_EVENTS.map(function (ev) {
              return '<option value="' + w.esc(ev.id) + '"' + (wf.event === ev.id ? ' selected' : '') + '>' + w.esc(ev.label) + '</option>';
            }).join('') +
          '</select>' +
        '</div>' +
        '<div class="ms-helper">Drag from the right port dot to connect to your first condition or action node.</div>';
    } else if (node.type === 'condition') {
      var curOp = cfg.op || 'eq';
      var isUnary = curOp === 'isTrue' || curOp === 'isFalse' || curOp === 'isEmpty' || curOp === 'notEmpty';
      body +=
        '<div class="ms-field">' +
          '<label class="ms-label" for="wf-c-field">Field</label>' +
          '<select id="wf-c-field" class="ms-select" data-wf-cfg="field">' + fieldOptions + '</select>' +
        '</div>' +
        '<div class="ms-field">' +
          '<label class="ms-label" for="wf-c-op">Operator</label>' +
          '<select id="wf-c-op" class="ms-select" data-wf-cfg="op">' +
            engine.CONDITION_OPS.map(function (op) {
              return '<option value="' + op + '"' + (curOp === op ? ' selected' : '') + '>' + op + '</option>';
            }).join('') +
          '</select>' +
        '</div>' +
        (isUnary ? '' :
          '<div class="ms-field">' +
            '<label class="ms-label" for="wf-c-val">Compare Value</label>' +
            '<input id="wf-c-val" class="ms-input mono" data-wf-cfg="value" value="' + w.esc(cfg.value !== undefined ? cfg.value : '') + '" placeholder="e.g. Security or 100" />' +
          '</div>') +
        '<div class="ms-helper">Wire the green <strong>YES</strong> port for matches and slate <strong>NO</strong> port for fallback.</div>';
    } else if (node.type === 'setField') {
      body +=
        '<div class="ms-field">' +
          '<label class="ms-label" for="wf-s-field">Target Field</label>' +
          '<select id="wf-s-field" class="ms-select" data-wf-cfg="field">' + fieldOptions + '</select>' +
        '</div>' +
        '<div class="ms-field">' +
          '<label class="ms-label" for="wf-s-val">Value (supports {{tokens}})</label>' +
          '<input id="wf-s-val" class="ms-input mono" data-wf-cfg="value" value="' + w.esc(cfg.value !== undefined ? cfg.value : '') + '" placeholder="true, 10, or {{module_code}}" />' +
        '</div>';
    } else if (node.type === 'transform') {
      body +=
        '<div class="ms-field">' +
          '<label class="ms-label" for="wf-t-field">Target Field</label>' +
          '<select id="wf-t-field" class="ms-select" data-wf-cfg="field">' + fieldOptions + '</select>' +
        '</div>' +
        '<div class="ms-field">' +
          '<label class="ms-label" for="wf-t-fn">Transform Rule</label>' +
          '<select id="wf-t-fn" class="ms-select" data-wf-cfg="transform">' +
            ['trim', 'upper', 'lower', 'upperSnake', 'lowerSlug'].map(function (t) {
              return '<option value="' + t + '"' + ((cfg.transform || 'upperSnake') === t ? ' selected' : '') + '>' + t + '</option>';
            }).join('') +
          '</select>' +
        '</div>';
    } else if (node.type === 'block' || node.type === 'warn') {
      body +=
        '<div class="ms-field">' +
          '<label class="ms-label" for="wf-m-msg">' + (node.type === 'block' ? 'Rejection Error Message' : 'Warning Banner Message') + '</label>' +
          '<textarea id="wf-m-msg" class="ms-textarea" rows="3" data-wf-cfg="message" placeholder="Supports {{field}} tokens...">' + w.esc(cfg.message || '') + '</textarea>' +
        '</div>';
      if (node.type === 'block') {
        body += '<div class="ms-helper">Stops execution and rejects the API request (HTTP 422 / 409) on <span class="mono">before*</span> events.</div>';
      }
    } else if (node.type === 'notify') {
      body +=
        '<div class="ms-field">' +
          '<label class="ms-label" for="wf-n-ch">Channel</label>' +
          '<select id="wf-n-ch" class="ms-select" data-wf-cfg="channel">' +
            ['in-app', 'email', 'slack', 'teams'].map(function (ch) {
              return '<option value="' + ch + '"' + ((cfg.channel || 'in-app') === ch ? ' selected' : '') + '>' + ch + '</option>';
            }).join('') +
          '</select>' +
        '</div>' +
        '<div class="ms-field">' +
          '<label class="ms-label" for="wf-n-rec">Recipient</label>' +
          '<input id="wf-n-rec" class="ms-input mono" data-wf-cfg="recipient" value="' + w.esc(cfg.recipient || '') + '" placeholder="ops@metastudio.dev or #alerts" />' +
        '</div>' +
        '<div class="ms-field">' +
          '<label class="ms-label" for="wf-n-msg">Message Template</label>' +
          '<textarea id="wf-n-msg" class="ms-textarea" rows="3" data-wf-cfg="message">' + w.esc(cfg.message || '') + '</textarea>' +
        '</div>';
    } else if (node.type === 'webhook') {
      body +=
        '<div class="ms-field">' +
          '<label class="ms-label" for="wf-h-m">HTTP Method</label>' +
          '<select id="wf-h-m" class="ms-select" data-wf-cfg="method">' +
            ['POST', 'PUT', 'PATCH'].map(function (m) {
              return '<option value="' + m + '"' + ((cfg.method || 'POST') === m ? ' selected' : '') + '>' + m + '</option>';
            }).join('') +
          '</select>' +
        '</div>' +
        '<div class="ms-field">' +
          '<label class="ms-label" for="wf-h-url">Endpoint URL</label>' +
          '<input id="wf-h-url" class="ms-input mono" data-wf-cfg="url" value="' + w.esc(cfg.url || '') + '" placeholder="https://hooks.example.com/events" />' +
        '</div>' +
        '<div class="ms-field">' +
          '<label class="ms-label" for="wf-h-body">JSON Payload Template</label>' +
          '<textarea id="wf-h-body" class="ms-textarea mono" rows="4" data-wf-cfg="payloadTemplate">' + w.esc(cfg.payloadTemplate || '{"event":"{{event}}","entity":"{{entity}}"}') + '</textarea>' +
        '</div>';
    } else if (node.type === 'auditLog') {
      body +=
        '<div class="ms-field">' +
          '<label class="ms-label" for="wf-a-sev">Severity</label>' +
          '<select id="wf-a-sev" class="ms-select" data-wf-cfg="severity">' +
            ['info', 'warn', 'critical'].map(function (sv) {
              return '<option value="' + sv + '"' + ((cfg.severity || 'info') === sv ? ' selected' : '') + '>' + sv + '</option>';
            }).join('') +
          '</select>' +
        '</div>' +
        '<div class="ms-field">' +
          '<label class="ms-label" for="wf-a-act">Action Key</label>' +
          '<input id="wf-a-act" class="ms-input mono" data-wf-cfg="action" value="' + w.esc(cfg.action || '') + '" placeholder="module.audit_event" />' +
        '</div>' +
        '<div class="ms-field">' +
          '<label class="ms-label" for="wf-a-msg">Summary Template</label>' +
          '<textarea id="wf-a-msg" class="ms-textarea" rows="3" data-wf-cfg="message">' + w.esc(cfg.message || '') + '</textarea>' +
        '</div>';
    }

    if (node.type !== 'trigger') {
      body +=
        '<div class="wf-inspector-actions">' +
          '<button type="button" class="ms-btn ms-btn-sm" id="wf-node-dup">' + w.icon('copy') + 'Duplicate</button>' +
          '<button type="button" class="ms-btn ms-btn-sm ms-btn-danger" id="wf-node-del">' + w.icon('trash') + 'Delete Node</button>' +
        '</div>';
    }

    body += '</div>';
    return tabHeader + body;
  }

  function renderBottomHtml() {
    var w = getW();
    var client = getClient();
    var state = client.getState();
    var wf = viewState.draft;
    var runs = client.getWorkflowRuns();

    var tabs =
      '<div class="ms-surface-head">' +
        '<div class="ms-seg" role="tablist">' +
          '<button type="button" class="ms-seg-btn' + (viewState.bottomTab === 'simulator' ? ' is-active' : '') + '" data-wf-btab="simulator">Dry-Run Simulator</button>' +
          '<button type="button" class="ms-seg-btn' + (viewState.bottomTab === 'history' ? ' is-active' : '') + '" data-wf-btab="history">Run History (' + runs.length + ')</button>' +
          '<button type="button" class="ms-seg-btn' + (viewState.bottomTab === 'json' ? ' is-active' : '') + '" data-wf-btab="json">Workflow JSON</button>' +
        '</div>' +
        (viewState.bottomTab === 'history' && runs.length
          ? '<button type="button" class="ms-btn ms-btn-sm" id="wf-clear-runs">Clear History</button>'
          : (viewState.bottomTab === 'json'
            ? '<button type="button" class="ms-btn ms-btn-sm" id="wf-copy-json">Copy JSON</button>'
            : '')) +
      '</div>';

    if (viewState.bottomTab === 'json') {
      return '<section class="ms-surface">' + tabs +
        '<div class="ms-surface-body"><pre class="ms-code-box" style="max-height:360px;">' + w.esc(JSON.stringify(wf, null, 2)) + '</pre></div>' +
      '</section>';
    }

    if (viewState.bottomTab === 'history') {
      if (!runs.length) {
        return '<section class="ms-surface">' + tabs +
          '<div class="ms-empty">No workflow executions yet. Save or edit a record in Modules/Apps, or run the Dry-Run Simulator above.</div>' +
        '</section>';
      }
      var listHtml = '<div class="ms-table-wrap"><table class="ms-table">' +
        '<thead><tr><th>Time</th><th>Workflow</th><th>Event</th><th>Status</th><th>Effects</th><th></th></tr></thead>' +
        '<tbody>' +
        runs.slice(0, 25).map(function (r) {
          var tone = r.status === 'blocked' ? 'danger' : (r.status === 'error' ? 'danger' : (r.warnings && r.warnings.length ? 'warn' : 'ok'));
          var effects = [];
          var mCount = Object.keys(r.mutations || {}).length;
          if (mCount) effects.push(mCount + ' mutated');
          if (r.warnings && r.warnings.length) effects.push(r.warnings.length + ' warn');
          if (r.notifications && r.notifications.length) effects.push(r.notifications.length + ' notify');
          if (r.webhooks && r.webhooks.length) effects.push(r.webhooks.length + ' hook');
          if (r.auditEntries && r.auditEntries.length) effects.push(r.auditEntries.length + ' audit');
          var isOpen = viewState.expandedRunId === r.id;
          return '<tr>' +
            '<td class="mono text-xs muted">' + w.esc((r.ts || '').replace('T', ' ').slice(0, 19)) + '</td>' +
            '<td><span class="ms-cell-primary">' + w.esc(r.workflowName) + '</span>' + (r.dryRun ? ' <span class="text-xs muted">(dry-run)</span>' : '') + '</td>' +
            '<td class="mono text-xs">' + w.esc(r.entity) + ' · ' + w.esc(r.event) + '</td>' +
            '<td><span class="ms-status ms-tone-' + tone + '"><span class="ms-dot"></span>' + w.esc(r.status) + '</span></td>' +
            '<td class="text-xs muted">' + w.esc(effects.join(', ') || 'none') + '</td>' +
            '<td><button type="button" class="ms-btn ms-btn-sm ms-btn-link" data-wf-exp-run="' + w.esc(r.id) + '">' + (isOpen ? 'Hide' : 'Trace') + '</button></td>' +
          '</tr>' +
          (isOpen
            ? '<tr><td colspan="6" style="background:var(--bg-surface-alt);padding:12px 16px;">' +
                '<div class="wf-trace-list">' +
                  (r.steps || []).map(function (st, idx) {
                    return '<div class="wf-trace-item">' +
                      '<span class="mono text-xs muted">' + (idx + 1) + '.</span>' +
                      '<strong>' + w.esc(st.label) + '</strong>' +
                      '<span class="ms-status ms-tone-' + (st.outcome === 'blocked' ? 'danger' : (st.outcome === 'warned' ? 'warn' : (st.outcome === 'no' ? 'muted' : 'ok'))) + '">' + w.esc(st.outcome) + '</span>' +
                      '<span class="text-xs muted">' + w.esc(st.detail) + '</span>' +
                    '</div>';
                  }).join('') +
                '</div>' +
              '</td></tr>'
            : '');
        }).join('') +
        '</tbody></table></div>';

      return '<section class="ms-surface">' + tabs + listHtml + '</section>';
    }

    // Simulator tab
    var rows = state.data[wf.entity] || [];
    var schema = state.schemas[wf.entity];
    var pk = (schema && schema.primaryKey) || 'id';
    if (!viewState.simRecordId && rows.length) {
      viewState.simRecordId = String(rows[0][pk]);
      viewState.simCustomJson = JSON.stringify(rows[0], null, 2);
    } else if (!viewState.simCustomJson) {
      viewState.simCustomJson = JSON.stringify({}, null, 2);
    }

    var run = viewState.lastRun;
    var resultHtml = '';
    if (run) {
      var rTone = run.blocked ? 'danger' : (run.warnings.length ? 'warn' : 'ok');
      var mKeys = Object.keys(run.mutations || {});
      resultHtml =
        '<div class="wf-sim-result">' +
          '<div class="ms-alert ms-alert-' + rTone + '">' +
            '<strong>Dry-Run Result: ' + w.esc(run.status.toUpperCase()) + ' (' + run.steps.length + ' steps · ' + run.durationMs + 'ms)</strong>' +
            (run.blocked ? '<span>Blocked reason: ' + w.esc(run.blockMessage) + '</span>' : '') +
            (!run.blocked && mKeys.length ? '<span>Mutations: ' + mKeys.map(function (k) { return k + ' = ' + JSON.stringify(run.mutations[k]); }).join(', ') + '</span>' : '') +
          '</div>' +
          '<div class="wf-trace-list">' +
            run.steps.map(function (st, idx) {
              var stTone = st.outcome === 'blocked' ? 'danger' : (st.outcome === 'warned' ? 'warn' : (st.outcome === 'no' ? 'muted' : 'ok'));
              return '<div class="wf-trace-item">' +
                '<span class="mono text-xs muted">' + (idx + 1) + '.</span>' +
                '<strong>' + w.esc(st.label) + '</strong>' +
                '<span class="ms-status ms-tone-' + stTone + '">' + w.esc(st.outcome) + '</span>' +
                '<span class="text-xs muted">' + w.esc(st.detail) + '</span>' +
              '</div>';
            }).join('') +
          '</div>' +
          (run.notifications.length || run.webhooks.length || run.auditEntries.length
            ? '<div class="ms-grid-2" style="margin-top:8px;">' +
                (run.notifications.length
                  ? '<div class="wf-effect-box"><div class="ms-label">Notifications (' + run.notifications.length + ')</div>' +
                      run.notifications.map(function (n) { return '<div class="text-xs"><span class="mono">[' + w.esc(n.channel) + ']</span> ' + w.esc(n.recipient) + ' — ' + w.esc(n.message) + '</div>'; }).join('') +
                    '</div>'
                  : '') +
                (run.webhooks.length
                  ? '<div class="wf-effect-box"><div class="ms-label">Webhooks (' + run.webhooks.length + ')</div>' +
                      run.webhooks.map(function (h) { return '<div class="text-xs mono">' + w.esc(h.method) + ' ' + w.esc(h.url) + '</div><div class="text-xs mono muted">' + w.esc(h.payload) + '</div>'; }).join('') +
                    '</div>'
                  : '') +
                (run.auditEntries.length
                  ? '<div class="wf-effect-box"><div class="ms-label">Audit Entries (' + run.auditEntries.length + ')</div>' +
                      run.auditEntries.map(function (a) { return '<div class="text-xs"><span class="mono">[' + w.esc(a.severity) + ']</span> ' + w.esc(a.message) + '</div>'; }).join('') +
                    '</div>'
                  : '') +
              '</div>'
            : '') +
        '</div>';
    } else {
      resultHtml = '<div class="ms-empty" style="padding:20px;">Choose a sample record or edit the JSON payload, then click <strong>Run Dry-Run</strong> to trace every branch directly on the canvas.</div>';
    }

    return '<section class="ms-surface">' + tabs +
      '<div class="ms-surface-body">' +
        '<div class="wf-sim-grid">' +
          '<div style="display:flex;flex-direction:column;gap:10px;min-width:0;">' +
            '<div class="ms-field">' +
              '<label class="ms-label" for="wf-sim-rec">Sample Record (' + w.esc(wf.entity) + ')</label>' +
              '<select id="wf-sim-rec" class="ms-select">' +
                rows.map(function (r) {
                  var id = String(r[pk]);
                  var title = getEngine().resolveRecordTitle(schema, r);
                  return '<option value="' + w.esc(id) + '"' + (id === viewState.simRecordId ? ' selected' : '') + '>' + w.esc(title) + '</option>';
                }).join('') +
              '</select>' +
            '</div>' +
            '<div class="ms-field">' +
              '<label class="ms-label" for="wf-sim-json">Input Payload JSON</label>' +
              '<textarea id="wf-sim-json" class="ms-textarea mono" rows="7">' + w.esc(viewState.simCustomJson) + '</textarea>' +
            '</div>' +
            '<button type="button" class="ms-btn ms-btn-primary" id="wf-sim-run">' + w.icon('play') + 'Run Dry-Run Simulation</button>' +
          '</div>' +
          '<div style="min-width:0;">' + resultHtml + '</div>' +
        '</div>' +
      '</div>' +
    '</section>';
  }

  function openNewWorkflowModal(rerender) {
    var w = getW();
    var wfe = getWfe();
    var state = getClient().getState();
    var tables = Object.keys(state.schemas);

    var bodyHtml =
      '<div class="ms-field">' +
        '<label class="ms-label" for="wf-new-tpl">Template</label>' +
        '<select id="wf-new-tpl" class="ms-select">' +
          wfe.TEMPLATES.map(function (t) {
            return '<option value="' + w.esc(t.id) + '">' + w.esc(t.label) + ' — ' + w.esc(t.description) + '</option>';
          }).join('') +
        '</select>' +
      '</div>' +
      '<div class="ms-form-grid">' +
        '<div class="ms-field">' +
          '<label class="ms-label" for="wf-new-ent">Target Entity</label>' +
          '<select id="wf-new-ent" class="ms-select">' +
            tables.map(function (t) {
              return '<option value="' + w.esc(t) + '">' + w.esc(state.schemas[t].title) + '</option>';
            }).join('') +
          '</select>' +
        '</div>' +
        '<div class="ms-field">' +
          '<label class="ms-label" for="wf-new-ev">Trigger Event</label>' +
          '<select id="wf-new-ev" class="ms-select">' +
            wfe.CRUD_EVENTS.map(function (ev) {
              return '<option value="' + w.esc(ev.id) + '">' + w.esc(ev.label) + '</option>';
            }).join('') +
          '</select>' +
        '</div>' +
      '</div>';

    var footHtml =
      '<button type="button" class="ms-btn" id="wf-new-cancel">Cancel</button>' +
      '<button type="button" class="ms-btn ms-btn-primary" id="wf-new-create">Create Workflow</button>';

    var modal = w.openModal({ title: 'Create Automation Workflow', bodyHtml: bodyHtml, footHtml: footHtml });
    modal.querySelector('#wf-new-cancel').addEventListener('click', w.closeModal);
    modal.querySelector('#wf-new-create').addEventListener('click', function () {
      var tplId = modal.querySelector('#wf-new-tpl').value;
      var ent = modal.querySelector('#wf-new-ent').value;
      var ev = modal.querySelector('#wf-new-ev').value;
      var tpl = wfe.TEMPLATES.find(function (t) { return t.id === tplId; }) || wfe.TEMPLATES[0];
      var created = tpl.build(ent, ev);
      var res = getClient().saveWorkflow(created);
      if (!res.ok) {
        w.toast(res.errors[0] || 'Could not create workflow.', true);
        return;
      }
      w.closeModal();
      loadWorkflow(res.workflow.id);
      w.toast('Created workflow "' + res.workflow.name + '".');
      rerender();
    });
  }

  function addNodeToDraft(type) {
    var wf = viewState.draft;
    var wfe = getWfe();
    if (!wf) return;
    var fields = getEntityFields(wf.entity);
    var firstField = (fields[0] && fields[0].name) || 'name';
    var baseX = 120 + (wf.nodes.length % 4) * 240;
    var baseY = 60 + Math.floor(wf.nodes.length / 4) * 140;
    var defaults = {
      condition: { field: firstField, op: 'eq', value: '' },
      setField: { field: firstField, value: '' },
      transform: { field: firstField, transform: 'upperSnake' },
      warn: { message: 'Check {{name}} before proceeding.' },
      block: { message: 'Operation rejected by workflow rule.' },
      notify: { channel: 'in-app', recipient: 'admins@metastudio.dev', message: 'Workflow event {{event}} on {{name}}.' },
      webhook: { method: 'POST', url: 'https://hooks.example.com/events', payloadTemplate: '{"event":"{{event}}","entity":"{{entity}}"}' },
      auditLog: { severity: 'info', action: wf.entity + '.event', message: '{{event}} completed on {{name}}.' },
    };
    var node = {
      id: wfe.makeId('n'),
      type: type,
      label: wfe.NODE_TYPES[type].label,
      x: baseX,
      y: baseY,
      config: defaults[type] || {},
    };
    wf.nodes.push(node);

    // Auto-connect from currently selected node if it has a free single output port
    var sel = wf.nodes.find(function (n) { return n.id === viewState.selectedNodeId; });
    if (sel && (sel.type !== 'block' && sel.type !== 'condition')) {
      var hasOut = wf.edges.some(function (e) { return e.from === sel.id; });
      if (!hasOut) {
        wf.edges.push({ id: wfe.makeId('e'), from: sel.id, to: node.id, port: 'next' });
      }
    }
    viewState.selectedNodeId = node.id;
    viewState.inspectorTab = 'node';
    viewState.dirty = true;
    viewState.lastRun = null;
  }

  function runDryRunSimulation(container) {
    var wf = viewState.draft;
    var wfe = getWfe();
    var w = getW();
    var client = getClient();
    if (!wf) return;

    var rawJson = viewState.simCustomJson;
    var jsonEl = container.querySelector('#wf-sim-json');
    if (jsonEl) {
      rawJson = jsonEl.value;
      viewState.simCustomJson = rawJson;
    }
    var payload = {};
    try {
      payload = rawJson && rawJson.trim() ? JSON.parse(rawJson) : {};
    } catch {
      w.toast('Simulator payload must be valid JSON.', true);
      return;
    }

    var res = wfe.executeWorkflow(wf, payload, {
      event: wf.event,
      entity: wf.entity,
      dryRun: true,
      existingRecords: client.getState().data[wf.entity] || [],
    });
    viewState.lastRun = res;
    client.recordDryRun(res);
    viewState.bottomTab = 'simulator';
    w.toast(res.blocked ? ('Dry-run blocked: ' + res.blockMessage) : ('Dry-run finished (' + res.steps.length + ' steps).'), res.blocked);
  }

  function renderWorkflowsView(container, rerender) {
    ensureSelection();
    var w = getW();
    var wfe = getWfe();
    var client = getClient();
    var workflows = client.getWorkflows();
    var runs = client.getWorkflowRuns();
    var wf = viewState.draft;

    var activeCount = workflows.filter(function (x) { return x.enabled !== false; }).length;
    var blockedCount = runs.filter(function (r) { return r.blocked; }).length;
    var bounds = wf ? computeCanvasBounds(wf) : { width: 1100, height: 420 };
    var runNodes = (viewState.lastRun && viewState.lastRun.nodeStatuses) || {};

    var wfListHtml = workflows.map(function (item) {
      var isSel = wf && item.id === wf.id;
      return '<button type="button" class="wf-list-item' + (isSel ? ' is-active' : '') + '" data-wf-pick="' + w.esc(item.id) + '">' +
        '<div class="wf-list-item-top">' +
          '<span class="wf-list-item-name">' + w.esc(item.name) + '</span>' +
          '<span class="ms-dot" style="background:' + (item.enabled !== false ? 'var(--ok)' : 'var(--border-strong)') + ';" title="' + (item.enabled !== false ? 'Enabled' : 'Disabled') + '"></span>' +
        '</div>' +
        '<div class="mono text-xs muted">' + w.esc(item.entity) + ' · ' + w.esc(item.event) + ' · ' + item.nodes.length + ' nodes</div>' +
      '</button>';
    }).join('');

    var paletteTypes = ['condition', 'setField', 'transform', 'warn', 'block', 'notify', 'webhook', 'auditLog'];

    var nodesHtml = wf ? wf.nodes.map(function (node) {
      var isSel = node.id === viewState.selectedNodeId;
      var runSt = runNodes[node.id] || '';
      var isCond = node.type === 'condition';
      var isEnd = node.type === 'block';
      var wiringHint = viewState.wiringFrom && viewState.wiringFrom.nodeId !== node.id && node.type !== 'trigger';

      var outPortsHtml = isEnd ? '' : (isCond
        ? '<button type="button" class="wf-port wf-port-out is-yes' + (viewState.wiringFrom && viewState.wiringFrom.nodeId === node.id && viewState.wiringFrom.port === 'yes' ? ' is-wiring' : '') + '" data-wf-out="' + w.esc(node.id) + '" data-wf-port="yes" title="Wire YES branch"></button>' +
          '<button type="button" class="wf-port wf-port-out is-no' + (viewState.wiringFrom && viewState.wiringFrom.nodeId === node.id && viewState.wiringFrom.port === 'no' ? ' is-wiring' : '') + '" data-wf-out="' + w.esc(node.id) + '" data-wf-port="no" title="Wire NO branch"></button>'
        : '<button type="button" class="wf-port wf-port-out' + (viewState.wiringFrom && viewState.wiringFrom.nodeId === node.id ? ' is-wiring' : '') + '" data-wf-out="' + w.esc(node.id) + '" data-wf-port="next" title="Wire next step"></button>');

      var inPortHtml = node.type === 'trigger' ? '' :
        '<button type="button" class="wf-port wf-port-in' + (wiringHint ? ' is-target' : '') + '" data-wf-in="' + w.esc(node.id) + '" title="Connect incoming edge here"></button>';

      var runBadge = runSt
        ? '<span class="wf-node-run-badge is-' + runSt + '">' + runSt.toUpperCase() + '</span>'
        : '';

      return '<div class="wf-node ' + nodeCategoryClass(node.type) + (isSel ? ' is-selected' : '') + (runSt ? ' is-run-' + runSt : '') + '" data-wf-node="' + w.esc(node.id) + '" style="left:' + (Number(node.x) || 0) + 'px;top:' + (Number(node.y) || 0) + 'px;">' +
        inPortHtml +
        '<div class="wf-node-head" data-wf-drag="' + w.esc(node.id) + '">' +
          '<span class="wf-cat-tag ' + nodeCategoryClass(node.type) + '">' + nodeTypeBadge(node.type) + '</span>' +
          runBadge +
        '</div>' +
        '<div class="wf-node-title">' + w.esc(node.label || node.type) + '</div>' +
        '<div class="wf-node-sub mono">' + w.esc(nodeSubtitle(node)) + '</div>' +
        outPortsHtml +
      '</div>';
    }).join('') : '';

    container.innerHTML =
      '<div class="ms-page-head">' +
        '<div>' +
          '<h1 class="ms-page-title">Workflow Builder</h1>' +
          '<p class="ms-page-sub">Design visual business-rule pipelines triggered on CRUD events. Drag nodes, wire conditional branches, simulate payloads, and run live on Modules &amp; Applications.</p>' +
        '</div>' +
        '<div class="ms-page-actions">' +
          '<button type="button" class="ms-btn" id="wf-btn-new">' + w.icon('plus') + 'New Workflow</button>' +
          (wf ? '<button type="button" class="ms-btn" id="wf-btn-dry">' + w.icon('play') + 'Test Run</button>' : '') +
          (wf ? '<button type="button" class="ms-btn ms-btn-primary" id="wf-btn-save">' + w.icon('save') + 'Save Workflow</button>' : '') +
        '</div>' +
      '</div>' +

      '<section class="ms-kpi-strip cols-4">' +
        '<div class="ms-kpi-cell"><div class="ms-kpi-label">Active Workflows</div><div class="ms-kpi-value is-primary">' + activeCount + '</div><div class="ms-kpi-sub mono">' + workflows.length + ' total</div></div>' +
        '<div class="ms-kpi-cell"><div class="ms-kpi-label">Triggered Runs</div><div class="ms-kpi-value is-ok">' + runs.length + '</div><div class="ms-kpi-sub mono">live + dry-run</div></div>' +
        '<div class="ms-kpi-cell"><div class="ms-kpi-label">Blocked Operations</div><div class="ms-kpi-value is-warn">' + blockedCount + '</div><div class="ms-kpi-sub mono">guard hits</div></div>' +
        '<div class="ms-kpi-cell"><div class="ms-kpi-label">Canvas Nodes</div><div class="ms-kpi-value is-info">' + (wf ? wf.nodes.length : 0) + '</div><div class="ms-kpi-sub mono">' + (wf ? wf.edges.length : 0) + ' edges</div></div>' +
      '</section>' +

      '<div class="wf-selector-bar">' +
        '<div class="wf-list-strip">' + (wfListHtml || '<span class="muted text-xs">No workflows defined. Click New Workflow to start.</span>') + '</div>' +
        (wf
          ? '<div class="ms-row-actions" style="flex-shrink:0;">' +
              '<span class="ms-status ms-tone-warn" id="wf-dirty-flag" style="display:' + (viewState.dirty ? 'inline-flex' : 'none') + ';"><span class="ms-dot"></span>Unsaved</span>' +
              '<button type="button" class="ms-btn ms-btn-sm" id="wf-btn-dup" title="Duplicate workflow">' + w.icon('copy') + 'Duplicate</button>' +
              '<button type="button" class="ms-btn ms-btn-sm ms-btn-danger" id="wf-btn-del" title="Delete workflow">' + w.icon('trash') + 'Delete</button>' +
            '</div>'
          : '') +
      '</div>' +

      (wf
        ? '<div class="wf-studio-grid">' +
            '<section class="ms-surface wf-canvas-card">' +
              '<div class="wf-toolbar">' +
                '<div class="wf-palette">' +
                  paletteTypes.map(function (pt) {
                    return '<button type="button" class="ms-btn ms-btn-sm wf-pal-btn" data-wf-add="' + pt + '">+ ' + w.esc(wfe.NODE_TYPES[pt].paletteLabel || wfe.NODE_TYPES[pt].label) + '</button>';
                  }).join('') +
                '</div>' +
                '<div class="wf-toolbar-right">' +
                  '<button type="button" class="ms-btn ms-btn-sm" id="wf-auto-layout" title="Auto-layout nodes">' + w.icon('layout') + 'Layout</button>' +
                  '<div class="ms-seg">' +
                    '<button type="button" class="ms-seg-btn" id="wf-zoom-out" aria-label="Zoom out">−</button>' +
                    '<button type="button" class="ms-seg-btn mono" id="wf-zoom-reset" title="Reset zoom to fit">' + Math.round(viewState.zoom * 100) + '%</button>' +
                    '<button type="button" class="ms-seg-btn" id="wf-zoom-in" aria-label="Zoom in">+</button>' +
                  '</div>' +
                '</div>' +
              '</div>' +
              (viewState.wiringFrom
                ? '<div class="wf-wiring-banner">Wiring from <strong>' + w.esc(viewState.wiringFrom.nodeId) + ' (' + viewState.wiringFrom.port.toUpperCase() + ')</strong> — click any target node\'s left port dot to connect, or <button type="button" class="ms-btn ms-btn-sm ms-btn-link" id="wf-cancel-wire">Cancel</button></div>'
                : '') +
              '<div class="wf-canvas-viewport" id="wf-canvas-viewport">' +
                '<div class="wf-canvas-stage" id="wf-canvas-stage" style="width:' + bounds.width + 'px;height:' + bounds.height + 'px;transform:scale(' + viewState.zoom + ');transform-origin:0 0;">' +
                  '<svg id="wf-edges-svg" class="wf-edges-svg" viewBox="0 0 ' + bounds.width + ' ' + bounds.height + '" width="' + bounds.width + '" height="' + bounds.height + '"></svg>' +
                  nodesHtml +
                '</div>' +
              '</div>' +
            '</section>' +

            '<aside class="ms-surface wf-inspector">' +
              renderInspectorHtml() +
            '</aside>' +
          '</div>' +
          renderBottomHtml()
        : '<section class="ms-surface"><div class="ms-empty">Create your first workflow to automate business rules on CRUD events.</div></section>');

    // Initial edge draw after DOM layout settles
    redrawEdges(container);
    setTimeout(function () { redrawEdges(container); }, 20);

    // Top actions
    container.querySelector('#wf-btn-new').addEventListener('click', function () {
      openNewWorkflowModal(function () { renderWorkflowsView(container, rerender); });
    });

    if (!wf) return;

    container.querySelector('#wf-btn-save').addEventListener('click', function () {
      var res = client.saveWorkflow(viewState.draft);
      if (!res.ok) {
        w.toast(res.errors[0] || 'Fix workflow validation errors before saving.', true);
        return;
      }
      viewState.draft = wfe.clone(res.workflow);
      viewState.dirty = false;
      w.toast('Saved "' + res.workflow.name + '"' + (res.warnings.length ? ' (' + res.warnings[0] + ')' : '.'));
      rerender();
    });

    container.querySelector('#wf-btn-dry').addEventListener('click', function () {
      runDryRunSimulation(container);
      renderWorkflowsView(container, rerender);
    });

    container.querySelector('#wf-btn-dup').addEventListener('click', function () {
      var copy = wfe.clone(viewState.draft);
      copy.id = wfe.makeId('wf');
      copy.name = copy.name + ' (Copy)';
      var res = client.saveWorkflow(copy);
      if (res.ok) {
        loadWorkflow(res.workflow.id);
        w.toast('Duplicated workflow.');
        rerender();
      }
    });

    container.querySelector('#wf-btn-del').addEventListener('click', function () {
      client.deleteWorkflow(wf.id);
      viewState.selectedWfId = null;
      viewState.draft = null;
      w.toast('Deleted workflow "' + wf.name + '".');
      rerender();
    });

    container.querySelectorAll('[data-wf-pick]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        loadWorkflow(btn.getAttribute('data-wf-pick'));
        renderWorkflowsView(container, rerender);
      });
    });

    // Palette add
    container.querySelectorAll('[data-wf-add]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        addNodeToDraft(btn.getAttribute('data-wf-add'));
        renderWorkflowsView(container, rerender);
      });
    });

    // Layout & zoom
    container.querySelector('#wf-auto-layout').addEventListener('click', function () {
      viewState.draft = wfe.autoLayout(viewState.draft);
      viewState.dirty = true;
      renderWorkflowsView(container, rerender);
    });
    container.querySelector('#wf-zoom-out').addEventListener('click', function () {
      viewState.zoom = Math.max(0.6, Math.round((viewState.zoom - 0.1) * 10) / 10);
      renderWorkflowsView(container, rerender);
    });
    container.querySelector('#wf-zoom-in').addEventListener('click', function () {
      viewState.zoom = Math.min(1.4, Math.round((viewState.zoom + 0.1) * 10) / 10);
      renderWorkflowsView(container, rerender);
    });
    container.querySelector('#wf-zoom-reset').addEventListener('click', function () {
      var vp = container.querySelector('#wf-canvas-viewport');
      var b = computeCanvasBounds(viewState.draft);
      if (vp && b.width > 0) {
        viewState.zoom = Math.max(0.6, Math.min(1, Math.round(((vp.clientWidth - 16) / b.width) * 20) / 20));
      } else {
        viewState.zoom = 0.8;
      }
      renderWorkflowsView(container, rerender);
    });

    var cancelWire = container.querySelector('#wf-cancel-wire');
    if (cancelWire) {
      cancelWire.addEventListener('click', function () {
        viewState.wiringFrom = null;
        renderWorkflowsView(container, rerender);
      });
    }

    // Node selection & pointer dragging
    container.querySelectorAll('[data-wf-node]').forEach(function (nodeEl) {
      var nid = nodeEl.getAttribute('data-wf-node');
      nodeEl.addEventListener('click', function (ev) {
        if (ev.target.closest('.wf-port')) return;
        viewState.selectedNodeId = nid;
        viewState.inspectorTab = 'node';
        renderWorkflowsView(container, rerender);
      });
    });

    container.querySelectorAll('[data-wf-drag]').forEach(function (headEl) {
      headEl.addEventListener('pointerdown', function (ev) {
        if (ev.button !== 0 && ev.pointerType === 'mouse') return;
        var nid = headEl.getAttribute('data-wf-drag');
        var node = viewState.draft.nodes.find(function (n) { return n.id === nid; });
        var nodeEl = container.querySelector('[data-wf-node="' + nid + '"]');
        if (!node || !nodeEl) return;
        var startX = ev.clientX;
        var startY = ev.clientY;
        var origX = Number(node.x) || 0;
        var origY = Number(node.y) || 0;
        var moved = false;

        function onMove(mv) {
          var dx = (mv.clientX - startX) / viewState.zoom;
          var dy = (mv.clientY - startY) / viewState.zoom;
          if (Math.abs(dx) > 2 || Math.abs(dy) > 2) moved = true;
          node.x = Math.max(12, Math.round(origX + dx));
          node.y = Math.max(12, Math.round(origY + dy));
          nodeEl.style.left = node.x + 'px';
          nodeEl.style.top = node.y + 'px';
          redrawEdges(container);
        }

        function onUp() {
          window.removeEventListener('pointermove', onMove);
          window.removeEventListener('pointerup', onUp);
          if (moved) {
            viewState.dirty = true;
            updateDirtyBadge(container);
          }
        }

        window.addEventListener('pointermove', onMove);
        window.addEventListener('pointerup', onUp);
      });
    });

    // Edge wiring via ports
    container.querySelectorAll('[data-wf-out]').forEach(function (btn) {
      btn.addEventListener('click', function (ev) {
        ev.stopPropagation();
        var fromId = btn.getAttribute('data-wf-out');
        var port = btn.getAttribute('data-wf-port') || 'next';
        viewState.wiringFrom = { nodeId: fromId, port: port };
        renderWorkflowsView(container, rerender);
      });
    });

    container.querySelectorAll('[data-wf-in]').forEach(function (btn) {
      btn.addEventListener('click', function (ev) {
        ev.stopPropagation();
        var toId = btn.getAttribute('data-wf-in');
        if (!viewState.wiringFrom) return;
        var fromId = viewState.wiringFrom.nodeId;
        var port = viewState.wiringFrom.port;
        if (fromId === toId) {
          w.toast('Cannot connect a node to itself.', true);
          return;
        }
        var exists = viewState.draft.edges.some(function (e) { return e.from === fromId && e.to === toId && (e.port || 'next') === port; });
        if (!exists) {
          var testEdges = viewState.draft.edges.concat([{ id: 'tmp', from: fromId, to: toId, port: port }]);
          if (wfe.detectCycle(viewState.draft.nodes, testEdges)) {
            w.toast('That connection would create a loop.', true);
            return;
          }
          // Replace previous edge on same port for clarity
          viewState.draft.edges = viewState.draft.edges.filter(function (e) { return !(e.from === fromId && (e.port || 'next') === port); });
          viewState.draft.edges.push({ id: wfe.makeId('e'), from: fromId, to: toId, port: port });
          viewState.dirty = true;
          viewState.lastRun = null;
        }
        viewState.wiringFrom = null;
        renderWorkflowsView(container, rerender);
      });
    });

    // Inspector tabs & inputs
    container.querySelectorAll('[data-wf-itab]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        viewState.inspectorTab = btn.getAttribute('data-wf-itab');
        renderWorkflowsView(container, rerender);
      });
    });

    function bindInput(sel, handler) {
      var el = container.querySelector(sel);
      if (!el) return;
      var evt = (el.type === 'checkbox' || el.tagName === 'SELECT') ? 'change' : 'input';
      el.addEventListener(evt, function () { handler(el); viewState.dirty = true; updateDirtyBadge(container); });
    }

    // Workflow props
    bindInput('#wf-prop-name', function (el) { viewState.draft.name = el.value; });
    bindInput('#wf-prop-desc', function (el) { viewState.draft.description = el.value; });
    bindInput('#wf-prop-entity', function (el) { viewState.draft.entity = el.value; viewState.simRecordId = ''; viewState.simCustomJson = ''; renderWorkflowsView(container, rerender); });
    bindInput('#wf-prop-event', function (el) { viewState.draft.event = el.value; renderWorkflowsView(container, rerender); });
    bindInput('#wf-prop-prio', function (el) { viewState.draft.priority = Number(el.value) || 50; });
    bindInput('#wf-prop-enabled', function (el) { viewState.draft.enabled = el.checked; });

    // Trigger node quick selectors
    bindInput('#wf-trg-entity', function (el) { viewState.draft.entity = el.value; viewState.simRecordId = ''; viewState.simCustomJson = ''; renderWorkflowsView(container, rerender); });
    bindInput('#wf-trg-event', function (el) { viewState.draft.event = el.value; renderWorkflowsView(container, rerender); });

    // Node label & config
    var selNode = wf.nodes.find(function (n) { return n.id === viewState.selectedNodeId; });
    if (selNode) {
      bindInput('#wf-node-label', function (el) {
        selNode.label = el.value;
        var titleEl = container.querySelector('[data-wf-node="' + selNode.id + '"] .wf-node-title');
        if (titleEl) titleEl.textContent = el.value || selNode.type;
      });
      container.querySelectorAll('[data-wf-cfg]').forEach(function (el) {
        var key = el.getAttribute('data-wf-cfg');
        var evt = el.tagName === 'SELECT' ? 'change' : 'input';
        el.addEventListener(evt, function () {
          if (!selNode.config) selNode.config = {};
          selNode.config[key] = el.value;
          viewState.dirty = true;
          viewState.lastRun = null;
          updateDirtyBadge(container);
          var subEl = container.querySelector('[data-wf-node="' + selNode.id + '"] .wf-node-sub');
          if (subEl) subEl.textContent = nodeSubtitle(selNode);
          if (key === 'op') renderWorkflowsView(container, rerender);
        });
      });

      var dupNodeBtn = container.querySelector('#wf-node-dup');
      if (dupNodeBtn) {
        dupNodeBtn.addEventListener('click', function () {
          var copy = wfe.clone(selNode);
          copy.id = wfe.makeId('n');
          copy.label = (copy.label || copy.type) + ' Copy';
          copy.x = (Number(copy.x) || 0) + 40;
          copy.y = (Number(copy.y) || 0) + 60;
          wf.nodes.push(copy);
          viewState.selectedNodeId = copy.id;
          viewState.dirty = true;
          renderWorkflowsView(container, rerender);
        });
      }

      var delNodeBtn = container.querySelector('#wf-node-del');
      if (delNodeBtn) {
        delNodeBtn.addEventListener('click', function () {
          wf.nodes = wf.nodes.filter(function (n) { return n.id !== selNode.id; });
          wf.edges = wf.edges.filter(function (e) { return e.from !== selNode.id && e.to !== selNode.id; });
          viewState.selectedNodeId = (wf.nodes[0] && wf.nodes[0].id) || null;
          viewState.dirty = true;
          viewState.lastRun = null;
          renderWorkflowsView(container, rerender);
        });
      }
    }

    // Bottom tabs
    container.querySelectorAll('[data-wf-btab]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        viewState.bottomTab = btn.getAttribute('data-wf-btab');
        renderWorkflowsView(container, rerender);
      });
    });

    var simSel = container.querySelector('#wf-sim-rec');
    if (simSel) {
      simSel.addEventListener('change', function () {
        viewState.simRecordId = simSel.value;
        var st = client.getState();
        var sc = st.schemas[wf.entity];
        var pk = (sc && sc.primaryKey) || 'id';
        var found = (st.data[wf.entity] || []).find(function (r) { return String(r[pk]) === simSel.value; });
        viewState.simCustomJson = found ? JSON.stringify(found, null, 2) : '{}';
        renderWorkflowsView(container, rerender);
      });
    }

    var simJsonEl = container.querySelector('#wf-sim-json');
    if (simJsonEl) {
      simJsonEl.addEventListener('input', function () { viewState.simCustomJson = simJsonEl.value; });
    }

    var simRunBtn = container.querySelector('#wf-sim-run');
    if (simRunBtn) {
      simRunBtn.addEventListener('click', function () {
        runDryRunSimulation(container);
        renderWorkflowsView(container, rerender);
      });
    }

    var clearRunsBtn = container.querySelector('#wf-clear-runs');
    if (clearRunsBtn) {
      clearRunsBtn.addEventListener('click', function () {
        client.clearWorkflowRuns();
        w.toast('Cleared workflow run history.');
        renderWorkflowsView(container, rerender);
      });
    }

    var copyJsonBtn = container.querySelector('#wf-copy-json');
    if (copyJsonBtn) {
      copyJsonBtn.addEventListener('click', function () {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(JSON.stringify(wf, null, 2)).then(function () { w.toast('Copied workflow JSON.'); });
        }
      });
    }

    container.querySelectorAll('[data-wf-exp-run]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var rid = btn.getAttribute('data-wf-exp-run');
        viewState.expandedRunId = viewState.expandedRunId === rid ? null : rid;
        renderWorkflowsView(container, rerender);
      });
    });
  }

  root.MetaWorkflowsView = { renderWorkflowsView: renderWorkflowsView };
})(typeof window !== 'undefined' ? window : globalThis);
