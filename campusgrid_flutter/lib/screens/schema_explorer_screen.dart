import 'package:flutter/material.dart';
import '../state/school_controller.dart';
import '../widgets/kpi_strip.dart';

class SchemaExplorerScreen extends StatefulWidget {
  const SchemaExplorerScreen({super.key, required this.controller});
  final SchoolController controller;

  @override
  State<SchemaExplorerScreen> createState() => _SchemaExplorerScreenState();
}

class _SchemaExplorerScreenState extends State<SchemaExplorerScreen> {
  String _query = '';
  String _group = 'All';

  @override
  Widget build(BuildContext context) {
    final ctrl = widget.controller;
    final theme = Theme.of(context);
    final groups = <String>['All', ...{for (final s in ctrl.schemas) s.group}];
    final q = _query.trim().toLowerCase();

    final filtered = ctrl.schemas.where((s) {
      if (_group != 'All' && s.group != _group) return false;
      if (q.isEmpty) return true;
      return s.name.toLowerCase().contains(q) ||
          s.title.toLowerCase().contains(q) ||
          s.description.toLowerCase().contains(q) ||
          s.tables.any((t) => t.toLowerCase().contains(q));
    }).toList();

    return SingleChildScrollView(
      padding: const EdgeInsets.all(20),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          KpiStrip(
            metrics: [
              KpiMetric(label: 'PostgreSQL Schemas', value: '${ctrl.totalSchemas}'),
              KpiMetric(label: 'Tables', value: '${ctrl.totalTables}'),
              KpiMetric(label: 'SQL Views', value: '${ctrl.totalViews}'),
              KpiMetric(label: 'Functions & Triggers', value: '${ctrl.totalFunctions}'),
            ],
          ),
          const SizedBox(height: 16),
          TextField(
            onChanged: (v) => setState(() => _query = v),
            decoration: const InputDecoration(
              hintText: 'Search schema name, description, or table...',
              prefixIcon: Icon(Icons.search, size: 18),
            ),
          ),
          const SizedBox(height: 10),
          Wrap(
            spacing: 6,
            runSpacing: 6,
            children: groups.map((g) {
              return ChoiceChip(
                label: Text(g),
                selected: _group == g,
                visualDensity: VisualDensity.compact,
                onSelected: (_) => setState(() => _group = g),
              );
            }).toList(),
          ),
          const SizedBox(height: 16),
          ...filtered.map((s) => Padding(
                padding: const EdgeInsets.only(bottom: 12),
                child: Card(
                  child: ExpansionTile(
                    title: Text('${s.name} — ${s.title}', style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 14)),
                    subtitle: Text('${s.group} · ${s.tables.length} tables · ${s.views.length} views · ${s.rules.length} rules', style: const TextStyle(fontSize: 12)),
                    childrenPadding: const EdgeInsets.fromLTRB(16, 0, 16, 16),
                    expandedCrossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(s.description, style: theme.textTheme.bodySmall),
                      const SizedBox(height: 10),
                      Text('TABLES (${s.tables.length})', style: theme.textTheme.labelSmall?.copyWith(fontWeight: FontWeight.w700)),
                      const SizedBox(height: 4),
                      Text(s.tables.join(', '), style: const TextStyle(fontSize: 12)),
                      if (s.rules.isNotEmpty) ...[
                        const SizedBox(height: 10),
                        Text('BUSINESS RULES & TRIGGERS', style: theme.textTheme.labelSmall?.copyWith(fontWeight: FontWeight.w700)),
                        const SizedBox(height: 4),
                        ...s.rules.map((r) => Padding(
                              padding: const EdgeInsets.only(bottom: 2),
                              child: Text('• $r', style: const TextStyle(fontSize: 12)),
                            )),
                      ],
                    ],
                  ),
                ),
              )),
        ],
      ),
    );
  }
}
