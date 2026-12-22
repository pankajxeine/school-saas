/* Keyline Auth Flutter — Interactive Visual Workflow Builder (Steel-Teal monochrome, adaptive sheets & BLoC pattern). */
export function addAuthWorkflowsScreen(add) {
  add('lib/screens/workflows_screen.dart', 'Screens (15)', 'dart', 'Visual node-graph workflow builder backed by AuthBloc with draggable nodes, cubic bezier YES/NO edges, right/bottom sheet creation, inspector & dry-run simulator', `
import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import '../bloc/auth_bloc.dart';
import '../bloc/auth_event.dart';
import '../bloc/auth_state.dart';
import '../domain/auth_rules.dart';
import '../models/auth_models.dart';
import '../theme/auth_theme.dart';
import '../widgets/auth_sheets.dart';
import '../widgets/auth_ui.dart';
import '../widgets/status_text.dart';

class WorkflowsScreen extends StatefulWidget {
  const WorkflowsScreen({super.key});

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
  String _simScenario = 'platform_no_mfa';

  AuthWorkflow? _activeWf(AuthState st) {
    final list = st.workflows;
    if (list.isEmpty) return null;
    final desired = _selectedWfId ?? st.lastSelectedWorkflowId;
    if (desired != null && desired.isNotEmpty) {
      for (final w in list) {
        if (w.id == desired) return w;
      }
    }
    return list.first;
  }

  Color _catColor(BuildContext context, String type) => switch (type) {
        'block' => AuthPalette.danger,
        'warn' => AuthPalette.warn,
        'auditLog' => AuthPalette.ok,
        _ => Theme.of(context).colorScheme.primary,
      };

  IconData _catIcon(String type) => switch (type) {
        'trigger' => Icons.bolt_outlined,
        'condition' => Icons.call_split_outlined,
        'setField' => Icons.edit_note_outlined,
        'transform' => Icons.auto_fix_high_outlined,
        'block' => Icons.block_outlined,
        'warn' => Icons.warning_amber_outlined,
        'notify' => Icons.notifications_outlined,
        'webhook' => Icons.webhook_outlined,
        'auditLog' => Icons.receipt_long_outlined,
        _ => Icons.circle_outlined,
      };

  Map<String, dynamic> _scenarioPayload() => switch (_simScenario) {
        'platform_no_mfa' => {'has_platform_role': true, 'mfa_enrolled': false, 'email': 'ops@keyline.io', 'status': 'active', 'failed_count': 0, 'backlog_rows': 0},
        'bruteforce_lock' => {'has_platform_role': false, 'mfa_enrolled': true, 'email': 'daniel.chen@example.org', 'status': 'active', 'failed_count': 6, 'backlog_rows': 0},
        'tenant_suspend' => {'has_platform_role': false, 'mfa_enrolled': true, 'tenant': 'Oakridge Intl', 'status': 'suspended', 'failed_count': 0, 'backlog_rows': 0},
        'key_retire_blocked' => {'key_id': 'primary', 'status': 'decrypt_only', 'backlog_rows': 2},
        _ => {'has_platform_role': true, 'mfa_enrolled': true, 'status': 'active', 'failed_count': 0, 'backlog_rows': 0},
      };

  @override
  Widget build(BuildContext context) {
    return BlocBuilder<AuthBloc, AuthState>(
      builder: (context, st) {
        final bloc = context.read<AuthBloc>();
        final wf = _activeWf(st);
        if (wf == null) {
          return Center(
            child: FilledButton.icon(
              onPressed: () => AuthSheets.showNewWorkflow(context),
              icon: const Icon(Icons.add),
              label: const Text('Create First Workflow'),
            ),
          );
        }
        final validation = AuthRules.validateWorkflow(wf);
        final desiredNode = _selectedNodeId ?? st.lastSelectedNodeId;
        final selectedNode = wf.nodes.firstWhere((n) => n.id == desiredNode, orElse: () => wf.nodes.first);
        final lastRun = st.lastWorkflowRun?.workflowId == wf.id ? st.lastWorkflowRun : null;
        final wide = MediaQuery.sizeOf(context).width >= 1120;

        return ListView(
          padding: const EdgeInsets.fromLTRB(20, 18, 20, 32),
          children: [
            AuthPageHeader(
              schemaRef: 'auth_schema · Visual Policy & Automation Builder',
              title: 'Workflows Designer',
              subtitle: 'Drag nodes, wire YES/NO bezier branches, validate guards, and dry-run auth CRUD triggers with live execution traces.',
              icon: Icons.account_tree_outlined,
              actions: [
                OutlinedButton.icon(
                  onPressed: () => bloc.add(WorkflowAutoLayoutRequested(wf.id)),
                  icon: const Icon(Icons.auto_awesome_mosaic_outlined, size: 16),
                  label: const Text('Auto-Layout'),
                ),
                OutlinedButton.icon(
                  onPressed: () {
                    final msg = validation.isEmpty ? 'Workflow graph is valid — zero cycles or missing configs.' : validation.join(' · ');
                    ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(msg)));
                  },
                  icon: Icon(validation.isEmpty ? Icons.check_circle_outline : Icons.error_outline, size: 16, color: validation.isEmpty ? AuthPalette.ok : AuthPalette.danger),
                  label: Text(validation.isEmpty ? 'Valid' : '\${validation.length} Issues'),
                ),
                FilledButton.tonalIcon(
                  onPressed: () {
                    bloc.add(WorkflowSimulationExecuted(wf.id, _scenarioPayload()));
                    setState(() => _bottomTab = 'simulator');
                  },
                  icon: const Icon(Icons.play_arrow_outlined, size: 18),
                  label: const Text('Run Dry-Run'),
                ),
                FilledButton.icon(
                  onPressed: () => AuthSheets.showNewWorkflow(context),
                  icon: const Icon(Icons.add, size: 17),
                  label: const Text('New Flow'),
                ),
              ],
            ),
            const SizedBox(height: 16),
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
                          items: st.workflows
                              .map((w) => DropdownMenuItem(
                                    value: w.id,
                                    child: Text('\${w.name} (\${w.entity})', overflow: TextOverflow.ellipsis, style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 13.5)),
                                  ))
                              .toList(),
                          onChanged: (v) {
                            if (v != null) {
                              setState(() {
                                _selectedWfId = v;
                                final found = st.workflows.firstWhere((w) => w.id == v);
                                _selectedNodeId = found.nodes.isNotEmpty ? found.nodes.first.id : null;
                                _wiringFromId = null;
                              });
                            }
                          },
                        ),
                      ),
                    ),
                    AuthTagPill(label: wf.event, icon: Icons.bolt_outlined),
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
                      onChanged: (v) => bloc.add(WorkflowToggled(wf.id, v)),
                    ),
                  ],
                ),
              ),
            ),
            const SizedBox(height: 12),
            SingleChildScrollView(
              scrollDirection: Axis.horizontal,
              child: Row(
                children: const ['condition', 'setField', 'transform', 'block', 'warn', 'notify', 'webhook', 'auditLog'].map((type) {
                  final c = _catColor(context, type);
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
                      label: Text('+ \$label', style: TextStyle(fontSize: 12, fontWeight: FontWeight.w600, color: c)),
                      onPressed: () => bloc.add(WorkflowNodeAdded(wf.id, type, label)),
                    ),
                  );
                }).toList(),
              ),
            ),
            const SizedBox(height: 12),
            if (wide)
              Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Expanded(flex: 8, child: _buildCanvasCard(context, wf, lastRun)),
                  const SizedBox(width: 14),
                  Expanded(flex: 4, child: _buildInspectorCard(context, wf, selectedNode)),
                ],
              )
            else
              Column(
                children: [
                  _buildCanvasCard(context, wf, lastRun),
                  const SizedBox(height: 14),
                  _buildInspectorCard(context, wf, selectedNode),
                ],
              ),
            const SizedBox(height: 14),
            _buildBottomPanel(context, st, wf, lastRun),
          ],
        );
      },
    );
  }

  Widget _buildCanvasCard(BuildContext context, AuthWorkflow wf, WorkflowRunResult? lastRun) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final primary = Theme.of(context).colorScheme.primary;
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
            decoration: BoxDecoration(border: Border(bottom: BorderSide(color: Theme.of(context).dividerColor))),
            child: Wrap(
              spacing: 12,
              alignment: WrapAlignment.spaceBetween,
              crossAxisAlignment: WrapCrossAlignment.center,
              children: [
                Text('Interactive Node Graph · \${wf.nodes.length} nodes · \${wf.edges.length} edges', style: const TextStyle(fontSize: 12.5, fontWeight: FontWeight.w700)),
                Text(
                  _wiringFromId != null ? 'Tap any target node input dot to connect' : 'Drag nodes to arrange · Tap output dot to wire',
                  style: TextStyle(fontSize: 11.5, color: _wiringFromId != null ? primary : Theme.of(context).colorScheme.onSurfaceVariant),
                ),
              ],
            ),
          ),
          Container(
            height: 410,
            color: isDark ? const Color(0xFF0A0F14) : const Color(0xFFF3F6F9),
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
                        Positioned.fill(
                          child: CustomPaint(
                            painter: _DotGridPainter(dotColor: isDark ? const Color(0xFF1F2B38) : const Color(0xFFD2DCE6)),
                          ),
                        ),
                        Positioned.fill(
                          child: CustomPaint(
                            painter: _WorkflowEdgesPainter(
                              workflow: wf,
                              nodeW: _nodeW,
                              nodeH: _nodeH,
                              defaultColor: primary,
                              edgeStatuses: lastRun?.edgeStatuses ?? const {},
                            ),
                          ),
                        ),
                        for (final e in wf.edges) _buildEdgeDeleteButton(context, wf, e),
                        for (final n in wf.nodes) _buildNodeWidget(context, wf, n, lastRun),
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

  Widget _buildEdgeDeleteButton(BuildContext context, AuthWorkflow wf, WorkflowEdge e) {
    final bloc = context.read<AuthBloc>();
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
          onTap: () => bloc.add(WorkflowEdgeRemoved(wf.id, e.id)),
          child: Container(
            width: 20,
            height: 20,
            decoration: BoxDecoration(
              color: Theme.of(context).colorScheme.surface,
              shape: BoxShape.circle,
              border: Border.all(color: AuthPalette.danger.withValues(alpha: 0.6)),
            ),
            alignment: Alignment.center,
            child: const Icon(Icons.close, size: 12, color: AuthPalette.danger),
          ),
        ),
      ),
    );
  }

  Widget _buildNodeWidget(BuildContext context, AuthWorkflow wf, WorkflowNode n, WorkflowRunResult? lastRun) {
    final bloc = context.read<AuthBloc>();
    final c = _catColor(context, n.type);
    final primary = Theme.of(context).colorScheme.primary;
    final selected = n.id == _selectedNodeId;
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final stepState = lastRun?.nodeStatuses[n.id];

    return Positioned(
      left: n.x,
      top: n.y,
      child: GestureDetector(
        onTap: () {
          if (_wiringFromId != null && _wiringFromId != n.id && n.type != 'trigger') {
            bloc.add(WorkflowEdgeConnected(wf.id, _wiringFromId!, _wiringFromPort, n.id));
            setState(() => _wiringFromId = null);
            return;
          }
          setState(() {
            _selectedNodeId = n.id;
            _inspectorTab = 'node';
          });
        },
        onPanUpdate: (details) => bloc.add(WorkflowNodeMoved(wf.id, n.id, details.delta.dx / _zoom, details.delta.dy / _zoom)),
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
                  color: isDark ? const Color(0xFF141C25) : Colors.white,
                  borderRadius: BorderRadius.circular(8),
                  border: Border.all(
                    color: stepState == 'blocked'
                        ? AuthPalette.danger
                        : (stepState == 'ran'
                            ? AuthPalette.ok
                            : (selected ? primary : Theme.of(context).dividerColor)),
                    width: selected || stepState != null ? 2.0 : 1.2,
                  ),
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        Container(
                          padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                          decoration: BoxDecoration(
                            color: c.withValues(alpha: 0.11),
                            borderRadius: BorderRadius.circular(4),
                          ),
                          child: Row(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              Icon(_catIcon(n.type), size: 12, color: c),
                              const SizedBox(width: 4),
                              Text(n.type.toUpperCase(), style: TextStyle(fontSize: 9.5, fontWeight: FontWeight.w700, color: c, letterSpacing: 0.4)),
                            ],
                          ),
                        ),
                        const Spacer(),
                        if (stepState != null)
                          Icon(
                            stepState == 'blocked' ? Icons.block : Icons.check_circle_outline,
                            size: 15,
                            color: stepState == 'blocked' ? AuthPalette.danger : AuthPalette.ok,
                          ),
                      ],
                    ),
                    const SizedBox(height: 6),
                    Text(n.label, maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 12.6, fontWeight: FontWeight.w700)),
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
              if (n.type != 'trigger')
                Positioned(
                  left: -7,
                  top: _nodeH / 2 - 7,
                  child: Container(
                    width: 14,
                    height: 14,
                    decoration: BoxDecoration(
                      color: _wiringFromId != null ? primary : Theme.of(context).colorScheme.surface,
                      shape: BoxShape.circle,
                      border: Border.all(color: primary, width: 2),
                    ),
                  ),
                ),
              if (n.type == 'condition') ...[
                _portDot(context, nodeId: n.id, port: 'yes', top: _nodeH * 0.34 - 8, color: AuthPalette.ok, tag: 'Y'),
                _portDot(context, nodeId: n.id, port: 'no', top: _nodeH * 0.72 - 8, color: AuthPalette.danger, tag: 'N'),
              ] else if (n.type != 'block')
                _portDot(context, nodeId: n.id, port: 'next', top: _nodeH / 2 - 8, color: primary, tag: ''),
            ],
          ),
        ),
      ),
    );
  }

  Widget _portDot(BuildContext context, {required String nodeId, required String port, required double top, required Color color, required String tag}) {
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
              color: active ? Theme.of(context).colorScheme.primary : color,
              shape: BoxShape.circle,
              border: Border.all(color: Colors.white, width: 2),
            ),
            child: tag.isEmpty ? null : Text(tag, style: const TextStyle(fontSize: 8.5, fontWeight: FontWeight.w800, color: Colors.white)),
          ),
        ),
      ),
    );
  }

  Widget _buildInspectorCard(BuildContext context, AuthWorkflow wf, WorkflowNode node) {
    final bloc = context.read<AuthBloc>();
    return AuthSectionCard(
      title: 'Inspector',
      icon: Icons.tune_outlined,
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
                  onChanged: (v) => bloc.add(WorkflowMetaUpdated(wf.id, name: v)),
                ),
                const SizedBox(height: 10),
                TextFormField(
                  key: ValueKey('wf-desc-\${wf.id}'),
                  initialValue: wf.description,
                  maxLines: 2,
                  decoration: const InputDecoration(labelText: 'Description'),
                  onChanged: (v) => bloc.add(WorkflowMetaUpdated(wf.id, description: v)),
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
                      bloc.add(WorkflowDeleted(wf.id));
                      setState(() => _selectedWfId = null);
                    },
                    icon: const Icon(Icons.delete_outline, size: 16, color: AuthPalette.danger),
                    label: const Text('Delete Workflow', style: TextStyle(color: AuthPalette.danger)),
                  ),
                ),
              ],
            )
          : Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                AuthTagPill(label: node.type.toUpperCase(), icon: _catIcon(node.type)),
                const SizedBox(height: 10),
                TextFormField(
                  key: ValueKey('nd-lbl-\${node.id}'),
                  initialValue: node.label,
                  decoration: const InputDecoration(labelText: 'Node Label'),
                  onChanged: (v) => bloc.add(WorkflowNodeUpdated(wf.id, node.id, label: v)),
                ),
                const SizedBox(height: 10),
                TextFormField(
                  key: ValueKey('nd-sub-\${node.id}'),
                  initialValue: node.subtitle,
                  maxLines: 2,
                  decoration: const InputDecoration(labelText: 'Rule / Config Summary'),
                  onChanged: (v) => bloc.add(WorkflowNodeUpdated(wf.id, node.id, subtitle: v)),
                ),
                if (node.type == 'condition') ...[
                  const SizedBox(height: 10),
                  TextFormField(
                    key: ValueKey('nd-fld-\${node.id}'),
                    initialValue: node.field,
                    decoration: const InputDecoration(labelText: 'Condition Field', hintText: 'mfa_enrolled / failed_count'),
                    onChanged: (v) => bloc.add(WorkflowNodeUpdated(wf.id, node.id, field: v)),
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
                          if (v != null) bloc.add(WorkflowNodeUpdated(wf.id, node.id, op: v));
                        },
                      ),
                    ),
                    const SizedBox(width: 8),
                    Expanded(
                      child: TextFormField(
                        key: ValueKey('nd-val-\${node.id}'),
                        initialValue: node.compareValue,
                        decoration: const InputDecoration(labelText: 'Value'),
                        onChanged: (v) => bloc.add(WorkflowNodeUpdated(wf.id, node.id, compareValue: v)),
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
                        bloc.add(WorkflowNodeDeleted(wf.id, node.id));
                        setState(() => _selectedNodeId = null);
                      },
                      icon: const Icon(Icons.delete_outline, size: 16, color: AuthPalette.danger),
                      label: const Text('Delete Node', style: TextStyle(color: AuthPalette.danger)),
                    ),
                  ),
                ],
              ],
            ),
    );
  }

  Widget _buildBottomPanel(BuildContext context, AuthState st, AuthWorkflow wf, WorkflowRunResult? lastRun) {
    final bloc = context.read<AuthBloc>();
    final jsonText = const JsonEncoder.withIndent('  ').convert(wf.toJson());
    return AuthSectionCard(
      title: 'Execution Studio',
      icon: Icons.terminal_outlined,
      trailing: SegmentedButton<String>(
        showSelectedIcon: false,
        segments: [
          const ButtonSegment(value: 'simulator', label: Text('Simulator', style: TextStyle(fontSize: 11.5))),
          ButtonSegment(value: 'history', label: Text('History (\${st.workflowRuns.length})', style: const TextStyle(fontSize: 11.5))),
          const ButtonSegment(value: 'json', label: Text('JSON', style: TextStyle(fontSize: 11.5))),
        ],
        selected: {_bottomTab},
        onSelectionChanged: (s) {
          if (s.isNotEmpty) setState(() => _bottomTab = s.first);
        },
      ),
      child: switch (_bottomTab) {
        'history' => st.workflowRuns.isEmpty
            ? const Padding(padding: EdgeInsets.all(14), child: Text('No dry-runs recorded yet. Click Run Dry-Run above to trace this workflow.'))
            : Column(
                children: st.workflowRuns.take(6).map((r) => Container(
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
                  icon: const Icon(Icons.copy_outlined, size: 15),
                  label: const Text('Copy JSON'),
                ),
              ),
              Container(
                constraints: const BoxConstraints(maxHeight: 240),
                padding: const EdgeInsets.all(12),
                decoration: BoxDecoration(
                  color: Theme.of(context).brightness == Brightness.dark ? const Color(0xFF0A0F14) : const Color(0xFFF3F6F9),
                  borderRadius: BorderRadius.circular(8),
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
                    onPressed: () => bloc.add(WorkflowSimulationExecuted(wf.id, _scenarioPayload())),
                    icon: const Icon(Icons.play_arrow_outlined, size: 18),
                    label: const Text('Execute Trace'),
                  ),
                ],
              ),
              if (lastRun != null) ...[
                const SizedBox(height: 14),
                Container(
                  width: double.infinity,
                  padding: const EdgeInsets.all(12),
                  decoration: BoxDecoration(
                    color: (lastRun.blocked ? AuthPalette.danger : AuthPalette.ok).withValues(alpha: 0.09),
                    borderRadius: BorderRadius.circular(8),
                    border: Border.all(color: (lastRun.blocked ? AuthPalette.danger : AuthPalette.ok).withValues(alpha: 0.35)),
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        lastRun.blocked ? 'BLOCKED — \${lastRun.summary}' : 'ALLOWED — \${lastRun.summary}',
                        style: TextStyle(fontSize: 12.8, fontWeight: FontWeight.w700, color: lastRun.blocked ? AuthPalette.danger : AuthPalette.ok),
                      ),
                      const SizedBox(height: 8),
                      ...lastRun.steps.map((step) => Padding(
                            padding: const EdgeInsets.only(bottom: 4),
                            child: Text(
                              '• [\${step.nodeType.toUpperCase()}] \${step.label} → \${step.detail}',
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
    required this.defaultColor,
    required this.edgeStatuses,
  });

  final AuthWorkflow workflow;
  final double nodeW;
  final double nodeH;
  final Color defaultColor;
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
          ? AuthPalette.ok
          : (e.port == 'no' ? AuthPalette.danger : defaultColor);
      if (status == 'active') color = AuthPalette.ok;
      if (status == 'skipped') color = color.withValues(alpha: 0.25);

      final path = Path()
        ..moveTo(sx, sy)
        ..cubicTo(sx + dx, sy, tx - dx, ty, tx, ty);

      canvas.drawPath(
        path,
        Paint()
          ..color = color
          ..style = PaintingStyle.stroke
          ..strokeWidth = status == 'active' ? 3.0 : 2.0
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
          ..strokeWidth = 2.0
          ..strokeCap = StrokeCap.round,
      );
    }
  }

  @override
  bool shouldRepaint(covariant _WorkflowEdgesPainter oldDelegate) => true;
}
`);
}
