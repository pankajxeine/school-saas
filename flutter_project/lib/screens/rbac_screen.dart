import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../models/workspace_models.dart';
import '../state/workspace_controller.dart';
import '../widgets/responsive_data_view.dart';
import '../widgets/status_label.dart';

class RbacScreen extends StatefulWidget {
  const RbacScreen({super.key});
  @override
  State<RbacScreen> createState() => _RbacScreenState();
}

class _RbacScreenState extends State<RbacScreen> {
  DataViewLayout _layout = DataViewLayout.auto;

  @override
  Widget build(BuildContext context) {
    final members = context.watch<WorkspaceController>().members;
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
              const Text('Users & Access (RBAC)', style: TextStyle(fontSize: 24, fontWeight: FontWeight.w800)),
              LayoutModeToggle(value: _layout, onChanged: (v) => setState(() => _layout = v)),
            ],
          ),
          const SizedBox(height: 16),
          ResponsiveDataView<TeamMember>(
            items: members,
            layout: _layout,
            columns: const [
              DataColumn(label: Text('Member')),
              DataColumn(label: Text('Email')),
              DataColumn(label: Text('Role')),
              DataColumn(label: Text('MFA')),
              DataColumn(label: Text('Status')),
            ],
            rowBuilder: (m) => DataRow(cells: [
              DataCell(Text(m.name, style: const TextStyle(fontWeight: FontWeight.w700))),
              DataCell(Text(m.email)),
              DataCell(Text(m.role)),
              DataCell(Text(m.mfaEnabled ? 'On' : 'Off')),
              DataCell(StatusLabel(m.status, isError: m.status == 'Suspended', isSuccess: m.status == 'Active')),
            ]),
            cardBuilder: (context, m) => Card(
              child: ListTile(
                contentPadding: const EdgeInsets.symmetric(horizontal: 20, vertical: 10),
                title: Text(m.name, style: const TextStyle(fontWeight: FontWeight.w700)),
                subtitle: Text('${m.email} · ${m.role} · MFA ${m.mfaEnabled ? 'On' : 'Off'}'),
                trailing: StatusLabel(m.status, isError: m.status == 'Suspended', isSuccess: m.status == 'Active'),
              ),
            ),
          ),
        ],
      ),
    );
  }
}
