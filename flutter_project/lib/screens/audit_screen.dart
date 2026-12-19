import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../models/workspace_models.dart';
import '../state/workspace_controller.dart';
import '../widgets/responsive_data_view.dart';
import '../widgets/status_label.dart';

class AuditScreen extends StatefulWidget {
  const AuditScreen({super.key});
  @override
  State<AuditScreen> createState() => _AuditScreenState();
}

class _AuditScreenState extends State<AuditScreen> {
  DataViewLayout _layout = DataViewLayout.auto;

  @override
  Widget build(BuildContext context) {
    final audits = context.watch<WorkspaceController>().audits;
    return SingleChildScrollView(
      padding: const EdgeInsets.all(24),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Wrap(
            alignment: WrapAlignment.spaceBetween,
            crossAxisAlignment: WrapCrossAlignment.center,
            spacing: 12,
            runSpacing: 12,
            children: [
              const Text('Audit Log', style: TextStyle(fontSize: 24, fontWeight: FontWeight.w800)),
              LayoutModeToggle(value: _layout, onChanged: (v) => setState(() => _layout = v)),
            ],
          ),
          const SizedBox(height: 16),
          ResponsiveDataView<AuditEvent>(
            items: audits,
            layout: _layout,
            columns: const [
              DataColumn(label: Text('Actor')),
              DataColumn(label: Text('Action')),
              DataColumn(label: Text('Summary')),
              DataColumn(label: Text('Timestamp')),
              DataColumn(label: Text('Outcome')),
            ],
            rowBuilder: (e) => DataRow(cells: [
              DataCell(Text(e.actor, style: const TextStyle(fontWeight: FontWeight.w700))),
              DataCell(Text(e.action)),
              DataCell(SizedBox(width: 280, child: Text(e.summary, overflow: TextOverflow.ellipsis))),
              DataCell(Text(e.timestamp)),
              DataCell(StatusLabel(e.outcome, isError: e.outcome == 'denied', isSuccess: e.outcome == 'success')),
            ]),
            cardBuilder: (context, e) => Card(
              child: ListTile(
                contentPadding: const EdgeInsets.all(20),
                title: Text(e.summary, style: const TextStyle(fontWeight: FontWeight.w600)),
                subtitle: Text('${e.actor} · ${e.action} · ${e.timestamp}'),
                trailing: StatusLabel(e.outcome, isError: e.outcome == 'denied', isSuccess: e.outcome == 'success'),
              ),
            ),
          ),
        ],
      ),
    );
  }
}
