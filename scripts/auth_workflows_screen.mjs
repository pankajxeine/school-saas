/* Keyline Auth Flutter — Interactive Visual Workflow Builder matching the preview design. */
export function addAuthWorkflowsScreen(add) {
  add('lib/screens/workflows_screen.dart', 'Screens (15)', 'dart', 'Visual node-graph workflow builder with draggable nodes, cubic bezier YES/NO edges, palette, live inspector, dry-run simulator, run history & JSON viewer', `
import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import '../domain/auth_rules.dart';
import '../models/auth_models.dart';
import '../state/auth_controller.dart';
import '../theme/auth_theme.dart';
import '../widgets/auth_ui.dart';
import '../widgets/status_text.dart';

class WorkflowsScreen extends StatefulWidget {
  const WorkflowsScreen({super.key, required this.controller});
  final AuthController controller;

  @override
  State<WorkflowsScreen> createState() => _WorkflowsScreenState();
}

class _WorkflowsScreenState extends State<WorkflowsScreen> {
  static const double _nodeW = 216;
  static const double _nodeH = 92;

  String? _selectedWfId;
  String? _selectedNodeId;
  String? _wiringFromId;
  String _wiringFromPort = 'next';
  String _inspectorTab = 'node';
  String _bottomTab = 'simulator';
  double _zoom = 0.92;
  WorkflowRunResult? _lastRun;
  String _simScenario = 'platform_no_mfa';

  AuthWorkflow? _activeWf() {
    final list = widget.controller.workflows;
    if (list.isEmpty) return null;
    if (_selectedWfId != null) {
      for (final w in list) {
        if (w.id == _selectedWfId) return w;
      }
    }
    _selectedWfId = list.first.id;
    _selectedNodeId = list.first.nodes.isNotEmpty ? list.first.nodes.first.id : null;
    return list.first;
  }

  Color _catColor(String type) => switch (type) {
        'trigger' => AuthPalette.indigo,
        'condition' => AuthPalette.amber,
        'setField' => AuthPalette.sky,
        'transform' => AuthPalette.teal,
        'block' => AuthPalette.rose,
        'warn' => const Color(0xFFF97316),
        'notify' => AuthPalette.violet,
        'webhook' => AuthPalette.cyan,
        'auditLog' => AuthPalette.emerald,
        _ => AuthPalette.indigo,
      };

  IconData _catIcon(String type) => switch (type) {
        'trigger' => Icons.bolt_rounded,
        'condition' => Icons.call_split_rounded,
        'setField' => Icons.edit_note_rounded,
        'transform' => Icons.auto_fix_high_rounded,
        'block' => Icons.block_rounded,
        'warn' => Icons.warning_amber_rounded,
        'notify' => Icons.notifications_active_rounded,
        'webhook' => Icons.webhook_rounded,
        'auditLog' => Icons.receipt_long_rounded,
        _ => Icons.circle_outlined,
      };

  Map<String, dynamic> _scenarioPayload() => switch (_simScenario) {
        'platform_no_mfa' => {'has_platform_role': true, 'mfa_enrolled': false, 'email': 'ops@keyline.io', 'status': 'active', 'failed_count': 0, 'backlog_rows': 0},
        'bruteforce_lock' => {'has_platform_role': false, 'mfa_enrolled': true, 'email': 'daniel.chen@example.org', 'status': 'active', 'failed_count': 6, 'backlog_rows': 0},
        'tenant_suspend' => {'has_platform_role': false, 'mfa_enrolled': true, 'tenant': 'Oakridge Intl', 'status': 'suspended', 'failed_count': 0, 'backlog_rows': 0},
        'key_retire_blocked' => {'key_id': 'primary', 'status': 'decrypt_only', 'backlog_rows': 2},
        _ => {'has_platform_role': true, 'mfa_enrolled': true, 'status': 'active', 'failed_count': 0, 'backlog_rows': 0},
      };

  void _runSim(AuthWorkflow wf) {
    final res = widget.controller.runWorkflowSimulation(wf.id, _scenarioPayload());
    setState(() {
      _lastRun = res;
      _bottomTab = 'simulator';
    });
  }

  void _showNewWorkflowDialog(BuildContext context) {
    final nameCtrl = TextEditingController();
    final descCtrl = TextEditingController();
    String entity = 'auth_sessions';
    String event = 'beforeCreate';

    showDialog<void>(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setState) => AlertDialog(
          title: const Text('Create Auth Automation Workflow'),
          content: SizedBox(
            width: 440,
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                TextField(controller: nameCtrl, decoration: const InputDecoration(labelText: 'Workflow Name')),
                const SizedBox(height: 12),
                TextField(controller: descCtrl, maxLines: 2, decoration: const InputDecoration(labelText: 'Description')),
                const SizedBox(height: 12),
                DropdownButtonFormField<String>(
                  initialValue: entity,
                  decoration: const InputDecoration(labelText: 'Target Auth Entity'),
                  items: const ['auth_sessions', 'login_attempts', 'tenants', 'oauth_clients', 'encryption_keys', 'users', 'tenant_memberships']
                      .map((e) => DropdownMenuItem(value: e, child: Text(e)))
                      .toList(),
                  onChanged: (v) {
                    if (v != null) setState(() => entity = v);
                  },
                ),
                const SizedBox(height: 12),
                DropdownButtonFormField<String>(
                  initialValue: event,
                  decoration: const InputDecoration(labelText: 'CRUD / Auth Event'),
                  items: const ['beforeCreate', 'afterCreate', 'beforeUpdate', 'afterUpdate', 'beforeDelete', 'afterDelete']
                      .map((e) => DropdownMenuItem(value: e, child: Text(e)))
                      .toList(),
                  onChanged: (v) {
                    if (v != null) setState(() => event = v);
                  },
                ),
              ],
            ),
          ),
          actions: [
            TextButton(onPressed: () => Navigator.of(ctx).pop(), child: const Text('Cancel')),
            FilledButton(
              onPressed: () {
                if (nameCtrl.text.trim().isEmpty) return;
                final created = widget.controller.createWorkflow(
                  name: nameCtrl.text.trim(),
                  description: descCtrl.text.trim(),
                  entity: entity,
                  event: event,
                );
                Navigator.of(ctx).pop();
                this.setState(() {
                  _selectedWfId = created.id;
                  _selectedNodeId = created.nodes.first.id;
                  _lastRun = null;
                });
              },
              child: const Text('Create Workflow'),
            ),
          ],
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final ctrl = widget.controller;
    final wf = _activeWf();
    if (wf == null) {
      return Center(
        child: FilledButton.icon(
          onPressed: () => _showNewWorkflowDialog(context),
          icon: const Icon(Icons.add),
          label: const Text('Create First Workflow'),
        ),
      );
    }
    final validation = AuthRules.validateWorkflow(wf);
    final selectedNode = wf.nodes.firstWhere((n) => n.id == _selectedNodeId, orElse: () => wf.nodes.first);
    final width = MediaQuery.sizeOf(context).width;
    final wide = width >= 1120;

    return ListView(
      padding: const EdgeInsets.fromLTRB(20, 18, 20, 32),
      children: [
        AuthPageHeader(
          schemaRef: 'auth_schema · Visual Policy & Automation Builder',
          title: 'Workflows Designer',
          subtitle: 'Drag nodes, wire YES/NO bezier branches, validate guards, and dry-run auth CRUD triggers with live execution traces.',
          accent: AuthPalette.violet,
          icon: Icons.account_tree_rounded,
          actions: [
            OutlinedButton.icon(
              onPressed: () {
                ctrl.autoLayoutWorkflow(wf.id);
                setState(() {});
              },
              icon: const Icon(Icons.auto_awesome_mosaic_rounded, size: 16),
              label: const Text('Auto-Layout'),
            ),
            OutlinedButton.icon(
              onPressed: () {
                final msg = validation.isEmpty ? 'Workflow graph is valid — zero cycles or missing configs.' : validation.join(' · ');
                ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(msg)));
              },
              icon: Icon(validation.isEmpty ? Icons.check_circle_outline : Icons.error_outline, size: 16, color: validation.isEmpty ? AuthPalette.emerald : AuthPalette.rose),
              label: Text(validation.isEmpty ? 'Valid' : '\${validation.length} Issues'),
            ),
            FilledButton.icon(
              style: FilledButton.styleFrom(backgroundColor: AuthPalette.violet),
              onPressed: () => _runSim(wf),
              icon: const Icon(Icons.play_arrow_rounded, size: 18),
              label: const Text('Run Dry-Run'),
            ),
            FilledButton.icon(
              onPressed: () => _showNewWorkflowDialog(context),
              icon: const Icon(Icons.add, size: 17),
              label: const Text('New Flow'),
            ),
          ],
        ),
        const SizedBox(height: 16),
        /* Workflow Selector & Toolbar Strip */
        Card(
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
            child: Wrap(
              spacing: 12,
              runSpacing: 10,
              crossAxisAlignment: WrapCrossAlignment.center,
              children: [
                ConstrainedBox(
                  constraints: const BoxConstraints(minWidth: 220, maxWidth: 320),
                  child: DropdownButtonHideUnderline(
                    child: DropdownButton<String>(
                      value: wf.id,
                      isExpanded: true,
                      items: ctrl.workflows
                          .map((w) => DropdownMenuItem(
                                value: w.id,
                                child: Text('\${w.name} (\${w.entity})', overflow: TextOverflow.ellipsis, style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 13.5)),
                              ))
                          .toList(),
                      onChanged: (v) {
                        if (v != null) {
                          setState(() {
                            _selectedWfId = v;
                            final found = ctrl.workflows.firstWhere((w) => w.id == v);
                            _selectedNodeId = found.nodes.isNotEmpty ? found.nodes.first.id : null;
                            _wiringFromId = null;
                            _lastRun = null;
                          });
                        }
                      },
                    ),
                  ),
                ),
                AuthTagPill(label: wf.event, color: AuthPalette.indigo, icon: Icons.bolt_rounded),
                StatusText(status: wf.enabled ? 'active' : 'suspended', label: wf.enabled ? 'Enabled' : 'Paused', compact: true),
                Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    IconButton(
                      tooltip: 'Zoom out',
                      icon: const Icon(Icons.remove_circle_outline, size: 18),
                      onPressed: () => setState(() => _zoom = (_zoom - 0.1).clamp(0.6, 1.3).toDouble()),
                    ),
                    Text('\${(_zoom * 100).round()}%', style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w700, fontFeatures: [FontFeature.tabularFigures()])),
                    IconButton(
                      tooltip: 'Zoom in',
                      icon: const Icon(Icons.add_circle_outline, size: 18),
                      onPressed: () => setState(() => _zoom = (_zoom + 0.1).clamp(0.6, 1.3).toDouble()),
                    ),
                  ],
                ),
                if (_wiringFromId != null)
                  FilledButton.tonalIcon(
                    onPressed: () => setState(() => _wiringFromId = null),
                    icon: const Icon(Icons.close, size: 15),
                    label: Text('Cancel Wiring (\$_wiringFromPort)'),
                  ),
                Switch(
                  value: wf.enabled,
                  onChanged: (v) => ctrl.toggleWorkflowEnabled(wf.id, v),
                ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 14),
        /* Node Palette Bar (tap any block to add onto canvas) */
        SingleChildScrollView(
          scrollDirection: Axis.horizontal,
          child: Row(
            children: const ['condition', 'setField', 'transform', 'block', 'warn', 'notify', 'webhook', 'auditLog'].map((type) {
              final c = _catColor(type);
              final label = switch (type) {
                'condition' => 'Condition',
                'setField' => 'Set Field',
                'transform' => 'Transform',
                'block' => 'Block Guard',
                'warn' => 'Warning',
                'notify' => 'Notify',
                'webhook' => 'Webhook',
                'auditLog' => 'Audit Log',
                _ => type,
              };
              return Padding(
                padding: const EdgeInsets.only(right: 8),
                child: ActionChip(
                  avatar: Icon(_catIcon(type), size: 15, color: c),
                  label: Text('+ \$label', style: TextStyle(fontSize: 12, fontWeight: FontWeight.w700, color: c)),
                  backgroundColor: c.withValues(alpha: 0.1),
                  side: BorderSide(color: c.withValues(alpha: 0.35)),
                  onPressed: () {
                    final added = ctrl.addWorkflowNode(wf.id, type, label);
                    setState(() => _selectedNodeId = added.id);
                  },
                ),
              );
            }).toList(),
          ),
        ),
        const SizedBox(height: 14),
        /* Main Visual Canvas + Right Inspector */
        if (wide)
          Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Expanded(flex: 8, child: _buildCanvasCard(wf)),
              const SizedBox(width: 14),
              Expanded(flex: 4, child: _buildInspectorCard(wf, selectedNode)),
            ],
          )
        else
          Column(
            children: [
              _buildCanvasCard(wf),
              const SizedBox(height: 14),
              _buildInspectorCard(wf, selectedNode),
            ],
          ),
        const SizedBox(height: 14),
        _buildBottomPanel(wf),
      ],
    );
  }

  Widget _buildCanvasCard(AuthWorkflow wf) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    double maxX = 1040;
    double maxY = 390;
    for (final n in wf.nodes) {
      if (n.x + _nodeW + 90 > maxX) maxX = n.x + _nodeW + 90;
      if (n.y + _nodeH + 90 > maxY) maxY = n.y + _nodeH + 90;
    }

    return Card(
      clipBehavior: Clip.antiAlias,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
            decoration: BoxDecoration(
              border: Border(bottom: BorderSide(color: Theme.of(context).dividerColor)),
            ),
            child: Wrap(
              spacing: 12,
              alignment: WrapAlignment.spaceBetween,
              crossAxisAlignment: WrapCrossAlignment.center,
              children: [
                Text(
                  'Interactive Node Graph · \${wf.nodes.length} nodes · \${wf.edges.length} edges',
                  style: const TextStyle(fontSize: 12.5, fontWeight: FontWeight.w700),
                ),
                Text(
                  _wiringFromId != null ? 'Tap any target node input dot to connect' : 'Drag nodes to arrange · Tap output dot to wire',
                  style: TextStyle(fontSize: 11.5, color: _wiringFromId != null ? AuthPalette.violet : Theme.of(context).colorScheme.onSurfaceVariant),
                ),
              ],
            ),
          ),
          Container(
            height: 410,
            color: isDark ? const Color(0xFF0A0F1A) : const Color(0xFFF3F6FC),
            child: SingleChildScrollView(
              scrollDirection: Axis.horizontal,
              child: SingleChildScrollView(
                child: Transform.scale(
                  scale: _zoom,
                  alignment: Alignment.topLeft,
                  child: SizedBox(
                    width: maxX,
                    height: maxY,
                    child: Stack(
                      children: [
                        /* Dot Grid Background */
                        Positioned.fill(
                          child: CustomPaint(
                            painter: _DotGridPainter(
                              dotColor: isDark ? const Color(0xFF1F2B42) : const Color(0xFFD2DCEB),
                            ),
                          ),
                        ),
                        /* Cubic Bezier Edges Layer */
                        Positioned.fill(
                          child: CustomPaint(
                            painter: _WorkflowEdgesPainter(
                              workflow: wf,
                              nodeW: _nodeW,
                              nodeH: _nodeH,
                              edgeStatuses: _lastRun?.edgeStatuses ?? const {},
                            ),
                          ),
                        ),
                        /* Edge Delete Buttons at Midpoints */
                        for (final e in wf.edges) _buildEdgeDeleteButton(wf, e),
                        /* Draggable Workflow Nodes */
                        for (final n in wf.nodes) _buildNodeWidget(wf, n),
                      ],
                    ),
                  ),
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildEdgeDeleteButton(AuthWorkflow wf, WorkflowEdge e) {
    WorkflowNode? from;
    WorkflowNode? to;
    for (final n in wf.nodes) {
      if (n.id == e.from) from = n;
      if (n.id == e.to) to = n;
    }
    if (from == null || to == null) return const SizedBox.shrink();
    final sy = e.port == 'yes' ? from.y + _nodeH * 0.34 : (e.port == 'no' ? from.y + _nodeH * 0.72 : from.y + _nodeH * 0.5);
    final sx = from.x + _nodeW;
    final tx = to.x;
    final ty = to.y + _nodeH * 0.5;
    final mx = (sx + tx) / 2;
    final my = (sy + ty) / 2;
    return Positioned(
      left: mx - 10,
      top: my - 10,
      child: Tooltip(
        message: 'Remove edge',
        child: InkWell(
          onTap: () {
            widget.controller.removeWorkflowEdge(wf.id, e.id);
            setState(() => _lastRun = null);
          },
          child: Container(
            width: 20,
            height: 20,
            decoration: BoxDecoration(
              color: Theme.of(context).colorScheme.surface,
              shape: BoxShape.circle,
              border: Border.all(color: AuthPalette.rose.withValues(alpha: 0.6)),
            ),
            alignment: Alignment.center,
            child: const Icon(Icons.close, size: 12, color: AuthPalette.rose),
          ),
        ),
      ),
    );
  }

  Widget _buildNodeWidget(AuthWorkflow wf, WorkflowNode n) {
    final c = _catColor(n.type);
    final selected = n.id == _selectedNodeId;
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final stepState = _lastRun?.nodeStatuses[n.id];

    return Positioned(
      left: n.x,
      top: n.y,
      child: GestureDetector(
        onTap: () {
          if (_wiringFromId != null && _wiringFromId != n.id && n.type != 'trigger') {
            widget.controller.connectWorkflowEdge(wf.id, _wiringFromId!, _wiringFromPort, n.id);
            setState(() {
              _wiringFromId = null;
              _lastRun = null;
            });
            return;
          }
          setState(() {
            _selectedNodeId = n.id;
            _inspectorTab = 'node';
          });
        },
        onPanUpdate: (details) {
          widget.controller.moveWorkflowNode(wf.id, n.id, details.delta.dx / _zoom, details.delta.dy / _zoom);
          setState(() {});
        },
        child: SizedBox(
          width: _nodeW,
          height: _nodeH,
          child: Stack(
            clipBehavior: Clip.none,
            children: [
              Container(
                width: _nodeW,
                height: _nodeH,
                padding: const EdgeInsets.all(11),
                decoration: BoxDecoration(
                  color: isDark ? const Color(0xFF131C2E) : Colors.white,
                  borderRadius: BorderRadius.circular(12),
                  border: Border.all(
                    color: stepState == 'blocked'
                        ? AuthPalette.rose
                        : (stepState == 'ran'
                            ? AuthPalette.emerald
                            : (selected ? c : c.withValues(alpha: 0.45))),
                    width: selected || stepState != null ? 2.2 : 1.3,
                  ),
                  boxShadow: [
                    BoxShadow(
                      color: (selected ? c : Colors.black).withValues(alpha: selected ? 0.25 : 0.08),
                      blurRadius: selected ? 14 : 6,
                      offset: const Offset(0, 4),
                    ),
                  ],
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        Container(
                          padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                          decoration: BoxDecoration(
                            color: c.withValues(alpha: 0.14),
                            borderRadius: BorderRadius.circular(5),
                          ),
                          child: Row(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              Icon(_catIcon(n.type), size: 12, color: c),
                              const SizedBox(width: 4),
                              Text(
                                n.type.toUpperCase(),
                                style: TextStyle(fontSize: 9.5, fontWeight: FontWeight.w800, color: c, letterSpacing: 0.5),
                              ),
                            ],
                          ),
                        ),
                        const Spacer(),
                        if (stepState != null)
                          Icon(
                            stepState == 'blocked' ? Icons.block : Icons.check_circle,
                            size: 15,
                            color: stepState == 'blocked' ? AuthPalette.rose : AuthPalette.emerald,
                          ),
                      ],
                    ),
                    const SizedBox(height: 6),
                    Text(
                      n.label,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: const TextStyle(fontSize: 12.8, fontWeight: FontWeight.w700),
                    ),
                    const SizedBox(height: 2),
                    Text(
                      n.subtitle,
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                      style: TextStyle(fontSize: 10.6, color: Theme.of(context).colorScheme.onSurfaceVariant, fontFamily: 'monospace'),
                    ),
                  ],
                ),
              ),
              /* Input port dot */
              if (n.type != 'trigger')
                Positioned(
                  left: -7,
                  top: _nodeH / 2 - 7,
                  child: Container(
                    width: 14,
                    height: 14,
                    decoration: BoxDecoration(
                      color: _wiringFromId != null ? AuthPalette.violet : Theme.of(context).colorScheme.surface,
                      shape: BoxShape.circle,
                      border: Border.all(color: _wiringFromId != null ? Colors.white : c, width: 2),
                    ),
                  ),
                ),
              /* Output ports (YES/NO for condition, single dot for others) */
              if (n.type == 'condition') ...[
                _portDot(
                  wf: wf,
                  nodeId: n.id,
                  port: 'yes',
                  top: _nodeH * 0.34 - 8,
                  color: AuthPalette.emerald,
                  tag: 'Y',
                ),
                _portDot(
                  wf: wf,
                  nodeId: n.id,
                  port: 'no',
                  top: _nodeH * 0.72 - 8,
                  color: AuthPalette.rose,
                  tag: 'N',
                ),
              ] else if (n.type != 'block')
                _portDot(
                  wf: wf,
                  nodeId: n.id,
                  port: 'next',
                  top: _nodeH / 2 - 8,
                  color: c,
                  tag: '',
                ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _portDot({
    required AuthWorkflow wf,
    required String nodeId,
    required String port,
    required double top,
    required Color color,
    required String tag,
  }) {
    final active = _wiringFromId == nodeId && _wiringFromPort == port;
    return Positioned(
      right: -8,
      top: top,
      child: Tooltip(
        message: 'Connect \${port.toUpperCase()} port',
        child: InkWell(
          onTap: () => setState(() {
            _wiringFromId = nodeId;
            _wiringFromPort = port;
          }),
          child: Container(
            width: 16,
            height: 16,
            alignment: Alignment.center,
            decoration: BoxDecoration(
              color: active ? AuthPalette.violet : color,
              shape: BoxShape.circle,
              border: Border.all(color: Colors.white, width: 2),
            ),
            child: tag.isEmpty ? null : Text(tag, style: const TextStyle(fontSize: 8.5, fontWeight: FontWeight.w800, color: Colors.white)),
          ),
        ),
      ),
    );
  }

  Widget _buildInspectorCard(AuthWorkflow wf, WorkflowNode node) {
    final c = _catColor(node.type);
    return AuthSectionCard(
      title: 'Inspector',
      icon: Icons.tune_rounded,
      accent: c,
      trailing: SegmentedButton<String>(
        showSelectedIcon: false,
        segments: const [
          ButtonSegment(value: 'node', label: Text('Node', style: TextStyle(fontSize: 11.5))),
          ButtonSegment(value: 'workflow', label: Text('Flow', style: TextStyle(fontSize: 11.5))),
        ],
        selected: {_inspectorTab},
        onSelectionChanged: (s) {
          if (s.isNotEmpty) setState(() => _inspectorTab = s.first);
        },
      ),
      child: _inspectorTab == 'workflow'
          ? Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                TextFormField(
                  key: ValueKey('wf-name-\${wf.id}'),
                  initialValue: wf.name,
                  decoration: const InputDecoration(labelText: 'Workflow Name'),
                  onChanged: (v) => widget.controller.updateWorkflowMeta(wf.id, name: v),
                ),
                const SizedBox(height: 10),
                TextFormField(
                  key: ValueKey('wf-desc-\${wf.id}'),
                  initialValue: wf.description,
                  maxLines: 2,
                  decoration: const InputDecoration(labelText: 'Description'),
                  onChanged: (v) => widget.controller.updateWorkflowMeta(wf.id, description: v),
                ),
                const SizedBox(height: 10),
                AuthKvRow(label: 'Entity Table', value: wf.entity, mono: true),
                AuthKvRow(label: 'Trigger Event', value: wf.event, mono: true),
                AuthKvRow(label: 'Priority', value: '\${wf.priority}'),
                const SizedBox(height: 12),
                SizedBox(
                  width: double.infinity,
                  child: OutlinedButton.icon(
                    onPressed: () {
                      widget.controller.deleteWorkflow(wf.id);
                      setState(() {
                        _selectedWfId = null;
                        _lastRun = null;
                      });
                    },
                    icon: const Icon(Icons.delete_outline, size: 16, color: AuthPalette.rose),
                    label: const Text('Delete Workflow', style: TextStyle(color: AuthPalette.rose)),
                  ),
                ),
              ],
            )
          : Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                AuthTagPill(label: node.type.toUpperCase(), color: c, icon: _catIcon(node.type)),
                const SizedBox(height: 10),
                TextFormField(
                  key: ValueKey('nd-lbl-\${node.id}'),
                  initialValue: node.label,
                  decoration: const InputDecoration(labelText: 'Node Label'),
                  onChanged: (v) => widget.controller.updateWorkflowNode(wf.id, node.id, label: v),
                ),
                const SizedBox(height: 10),
                TextFormField(
                  key: ValueKey('nd-sub-\${node.id}'),
                  initialValue: node.subtitle,
                  maxLines: 2,
                  decoration: const InputDecoration(labelText: 'Rule / Config Summary'),
                  onChanged: (v) => widget.controller.updateWorkflowNode(wf.id, node.id, subtitle: v),
                ),
                if (node.type == 'condition') ...[
                  const SizedBox(height: 10),
                  TextFormField(
                    key: ValueKey('nd-fld-\${node.id}'),
                    initialValue: node.field,
                    decoration: const InputDecoration(labelText: 'Condition Field', hintText: 'mfa_enrolled / failed_count'),
                    onChanged: (v) => widget.controller.updateWorkflowNode(wf.id, node.id, field: v),
                  ),
                  const SizedBox(height: 10),
                  Row(children: [
                    Expanded(
                      child: DropdownButtonFormField<String>(
                        key: ValueKey('nd-op-\${node.id}'),
                        initialValue: const ['eq', 'neq', 'gt', 'gte', 'lt', 'lte'].contains(node.op) ? node.op : 'eq',
                        decoration: const InputDecoration(labelText: 'Operator'),
                        items: const ['eq', 'neq', 'gt', 'gte', 'lt', 'lte'].map((o) => DropdownMenuItem(value: o, child: Text(o))).toList(),
                        onChanged: (v) {
                          if (v != null) widget.controller.updateWorkflowNode(wf.id, node.id, op: v);
                        },
                      ),
                    ),
                    const SizedBox(width: 8),
                    Expanded(
                      child: TextFormField(
                        key: ValueKey('nd-val-\${node.id}'),
                        initialValue: node.compareValue,
                        decoration: const InputDecoration(labelText: 'Value'),
                        onChanged: (v) => widget.controller.updateWorkflowNode(wf.id, node.id, compareValue: v),
                      ),
                    ),
                  ]),
                ],
                if (node.type != 'trigger') ...[
                  const SizedBox(height: 14),
                  SizedBox(
                    width: double.infinity,
                    child: OutlinedButton.icon(
                      onPressed: () {
                        widget.controller.deleteWorkflowNode(wf.id, node.id);
                        setState(() {
                          _selectedNodeId = wf.nodes.isNotEmpty ? wf.nodes.first.id : null;
                          _lastRun = null;
                        });
                      },
                      icon: const Icon(Icons.delete_outline, size: 16, color: AuthPalette.rose),
                      label: const Text('Delete Node', style: TextStyle(color: AuthPalette.rose)),
                    ),
                  ),
                ],
              ],
            ),
    );
  }

  Widget _buildBottomPanel(AuthWorkflow wf) {
    final jsonText = const JsonEncoder.withIndent('  ').convert(wf.toJson());
    return AuthSectionCard(
      title: 'Execution Studio',
      icon: Icons.terminal_rounded,
      accent: AuthPalette.cyan,
      trailing: SegmentedButton<String>(
        showSelectedIcon: false,
        segments: [
          const ButtonSegment(value: 'simulator', label: Text('Simulator', style: TextStyle(fontSize: 11.5))),
          ButtonSegment(value: 'history', label: Text('History (\${widget.controller.workflowRuns.length})', style: const TextStyle(fontSize: 11.5))),
          const ButtonSegment(value: 'json', label: Text('JSON', style: TextStyle(fontSize: 11.5))),
        ],
        selected: {_bottomTab},
        onSelectionChanged: (s) {
          if (s.isNotEmpty) setState(() => _bottomTab = s.first);
        },
      ),
      child: switch (_bottomTab) {
        'history' => widget.controller.workflowRuns.isEmpty
            ? const Padding(padding: EdgeInsets.all(14), child: Text('No dry-runs recorded yet. Click Run Dry-Run above to trace this workflow.'))
            : Column(
                children: widget.controller.workflowRuns.take(6).map((r) => Container(
                      padding: const EdgeInsets.symmetric(vertical: 9),
                      decoration: BoxDecoration(border: Border(bottom: BorderSide(color: Theme.of(context).dividerColor.withValues(alpha: 0.6)))),
                      child: Row(
                        children: [
                          StatusText(status: r.blocked ? 'blocked' : 'allowed', label: r.blocked ? 'Blocked' : 'Passed', compact: true),
                          const SizedBox(width: 12),
                          Expanded(child: Text('\${r.workflowName} · \${r.steps.length} steps', style: const TextStyle(fontSize: 12.5, fontWeight: FontWeight.w600))),
                          Text(r.summary, maxLines: 1, overflow: TextOverflow.ellipsis, style: TextStyle(fontSize: 11.5, color: Theme.of(context).colorScheme.onSurfaceVariant)),
                        ],
                      ),
                    )).toList(),
              ),
        'json' => Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Align(
                alignment: Alignment.centerRight,
                child: TextButton.icon(
                  onPressed: () {
                    Clipboard.setData(ClipboardData(text: jsonText));
                    ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Workflow JSON copied to clipboard.')));
                  },
                  icon: const Icon(Icons.copy_rounded, size: 15),
                  label: const Text('Copy JSON'),
                ),
              ),
              Container(
                constraints: const BoxConstraints(maxHeight: 240),
                padding: const EdgeInsets.all(12),
                decoration: BoxDecoration(
                  color: Theme.of(context).brightness == Brightness.dark ? const Color(0xFF0A0F1A) : const Color(0xFFF3F6FC),
                  borderRadius: BorderRadius.circular(10),
                  border: Border.all(color: Theme.of(context).dividerColor),
                ),
                child: SingleChildScrollView(
                  child: SelectableText(jsonText, style: const TextStyle(fontFamily: 'monospace', fontSize: 11.5)),
                ),
              ),
            ],
          ),
        _ => Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Wrap(
                spacing: 10,
                runSpacing: 8,
                crossAxisAlignment: WrapCrossAlignment.center,
                children: [
                  SizedBox(
                    width: 280,
                    child: DropdownButtonFormField<String>(
                      initialValue: _simScenario,
                      decoration: const InputDecoration(labelText: 'Test Auth Payload'),
                      items: const [
                        DropdownMenuItem(value: 'platform_no_mfa', child: Text('Operator without MFA')),
                        DropdownMenuItem(value: 'bruteforce_lock', child: Text('6 Failed Logins (Lockout)')),
                        DropdownMenuItem(value: 'tenant_suspend', child: Text('Tenant Suspended Cascade')),
                        DropdownMenuItem(value: 'key_retire_blocked', child: Text('Retire Key w/ Backlog')),
                        DropdownMenuItem(value: 'happy_path', child: Text('Healthy Operator w/ MFA')),
                      ],
                      onChanged: (v) {
                        if (v != null) setState(() => _simScenario = v);
                      },
                    ),
                  ),
                  FilledButton.icon(
                    style: FilledButton.styleFrom(backgroundColor: AuthPalette.violet),
                    onPressed: () => _runSim(wf),
                    icon: const Icon(Icons.play_arrow_rounded, size: 18),
                    label: const Text('Execute Trace'),
                  ),
                ],
              ),
              if (_lastRun != null) ...[
                const SizedBox(height: 14),
                Container(
                  width: double.infinity,
                  padding: const EdgeInsets.all(12),
                  decoration: BoxDecoration(
                    color: (_lastRun!.blocked ? AuthPalette.rose : AuthPalette.emerald).withValues(alpha: 0.1),
                    borderRadius: BorderRadius.circular(10),
                    border: Border.all(color: (_lastRun!.blocked ? AuthPalette.rose : AuthPalette.emerald).withValues(alpha: 0.4)),
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        _lastRun!.blocked ? 'BLOCKED — \${_lastRun!.summary}' : 'ALLOWED — \${_lastRun!.summary}',
                        style: TextStyle(fontSize: 12.8, fontWeight: FontWeight.w800, color: _lastRun!.blocked ? AuthPalette.rose : AuthPalette.emerald),
                      ),
                      const SizedBox(height: 8),
                      ..._lastRun!.steps.map((st) => Padding(
                            padding: const EdgeInsets.only(bottom: 4),
                            child: Text(
                              '• [\${st.nodeType.toUpperCase()}] \${st.label} → \${st.detail}',
                              style: const TextStyle(fontSize: 11.8, fontFamily: 'monospace'),
                            ),
                          )),
                    ],
                  ),
                ),
              ],
            ],
          ),
      },
    );
  }
}

class _DotGridPainter extends CustomPainter {
  _DotGridPainter({required this.dotColor});
  final Color dotColor;

  @override
  void paint(Canvas canvas, Size size) {
    final p = Paint()..color = dotColor;
    for (double x = 18; x < size.width; x += 26) {
      for (double y = 18; y < size.height; y += 26) {
        canvas.drawCircle(Offset(x, y), 1.25, p);
      }
    }
  }

  @override
  bool shouldRepaint(covariant _DotGridPainter oldDelegate) => oldDelegate.dotColor != dotColor;
}

class _WorkflowEdgesPainter extends CustomPainter {
  _WorkflowEdgesPainter({
    required this.workflow,
    required this.nodeW,
    required this.nodeH,
    required this.edgeStatuses,
  });

  final AuthWorkflow workflow;
  final double nodeW;
  final double nodeH;
  final Map<String, String> edgeStatuses;

  @override
  void paint(Canvas canvas, Size size) {
    final map = <String, WorkflowNode>{for (final n in workflow.nodes) n.id: n};
    for (final e in workflow.edges) {
      final from = map[e.from];
      final to = map[e.to];
      if (from == null || to == null) continue;
      final sy = e.port == 'yes' ? from.y + nodeH * 0.34 : (e.port == 'no' ? from.y + nodeH * 0.72 : from.y + nodeH * 0.5);
      final sx = from.x + nodeW;
      final tx = to.x;
      final ty = to.y + nodeH * 0.5;
      final dx = ((tx - sx).abs() * 0.5).clamp(52, 180).toDouble();

      final status = edgeStatuses[e.id] ?? '';
      Color color = e.port == 'yes'
          ? AuthPalette.emerald
          : (e.port == 'no' ? AuthPalette.rose : AuthPalette.indigo);
      if (status == 'active') color = AuthPalette.emerald;
      if (status == 'skipped') color = color.withValues(alpha: 0.25);

      final path = Path()
        ..moveTo(sx, sy)
        ..cubicTo(sx + dx, sy, tx - dx, ty, tx, ty);

      canvas.drawPath(
        path,
        Paint()
          ..color = color
          ..style = PaintingStyle.stroke
          ..strokeWidth = status == 'active' ? 3.2 : 2.2
          ..strokeCap = StrokeCap.round,
      );

      final arrow = Path()
        ..moveTo(tx - 8, ty - 5)
        ..lineTo(tx, ty)
        ..lineTo(tx - 8, ty + 5);
      canvas.drawPath(
        arrow,
        Paint()
          ..color = color
          ..style = PaintingStyle.stroke
          ..strokeWidth = 2.2
          ..strokeCap = StrokeCap.round,
      );
    }
  }

  @override
  bool shouldRepaint(covariant _WorkflowEdgesPainter oldDelegate) => true;
}
`);
}
