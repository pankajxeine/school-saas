import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:provider/provider.dart';

import '../models/workspace_models.dart';
import '../state/workspace_controller.dart';
import '../widgets/responsive_data_view.dart';
import '../widgets/status_label.dart';

class UsersScreen extends StatefulWidget {
  const UsersScreen({super.key});
  @override
  State<UsersScreen> createState() => _UsersScreenState();
}

class _UsersScreenState extends State<UsersScreen> {
  String _query = '';
  String _status = 'All';
  DataViewLayout _layout = DataViewLayout.auto;

  @override
  Widget build(BuildContext context) {
    final ctrl = context.watch<WorkspaceController>();
    final q = _query.trim().toLowerCase();
    final items = ctrl.allUsers.where((u) {
      if (_status != 'All' && u.status != _status) return false;
      if (q.isEmpty) return true;
      return u.name.toLowerCase().contains(q) || u.email.toLowerCase().contains(q) || u.tenantName.toLowerCase().contains(q);
    }).toList();

    return SingleChildScrollView(
      padding: const EdgeInsets.all(24),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          const Text('All Users', style: TextStyle(fontSize: 24, fontWeight: FontWeight.w800)),
          const SizedBox(height: 16),
          Wrap(
            spacing: 12,
            runSpacing: 12,
            crossAxisAlignment: WrapCrossAlignment.center,
            alignment: WrapAlignment.spaceBetween,
            children: [
              Wrap(
                spacing: 10,
                runSpacing: 10,
                children: [
                  SizedBox(
                    width: 240,
                    child: TextField(
                      onChanged: (v) => setState(() => _query = v),
                      decoration: const InputDecoration(prefixIcon: Icon(Icons.search_rounded), hintText: 'Search users...'),
                    ),
                  ),
                  DropdownButton<String>(
                    value: _status,
                    items: const [
                      DropdownMenuItem(value: 'All', child: Text('All Statuses')),
                      DropdownMenuItem(value: 'Active', child: Text('Active')),
                      DropdownMenuItem(value: 'Pending', child: Text('Pending')),
                      DropdownMenuItem(value: 'Suspended', child: Text('Suspended')),
                    ],
                    onChanged: (v) => setState(() => _status = v ?? 'All'),
                  ),
                ],
              ),
              LayoutModeToggle(value: _layout, onChanged: (v) => setState(() => _layout = v)),
            ],
          ),
          const SizedBox(height: 16),
          ResponsiveDataView<GlobalUser>(
            items: items,
            layout: _layout,
            columns: const [
              DataColumn(label: Text('User')),
              DataColumn(label: Text('Workspace')),
              DataColumn(label: Text('Role')),
              DataColumn(label: Text('MFA')),
              DataColumn(label: Text('Status')),
              DataColumn(label: Text('Action')),
            ],
            rowBuilder: (u) => DataRow(cells: [
              DataCell(Column(crossAxisAlignment: CrossAxisAlignment.start, mainAxisAlignment: MainAxisAlignment.center, children: [Text(u.name, style: const TextStyle(fontWeight: FontWeight.w700)), Text(u.email, style: const TextStyle(fontSize: 12))])),
              DataCell(Text(u.tenantName)),
              DataCell(Text(u.roleName)),
              DataCell(Text(u.mfaEnabled ? 'On' : 'Off')),
              DataCell(StatusLabel(u.status, isSuccess: u.status == 'Active', isError: u.status == 'Suspended')),
              DataCell(OutlinedButton(
                onPressed: () {
                  ctrl.selectTenant(u.tenantId);
                  context.go('/rbac');
                },
                child: const Text('Open Workspace'),
              )),
            ]),
            cardBuilder: (context, u) => Card(
              child: Padding(
                padding: const EdgeInsets.all(16),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Expanded(child: Text(u.name, style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w700))),
                        StatusLabel(u.status, isSuccess: u.status == 'Active', isError: u.status == 'Suspended'),
                      ],
                    ),
                    const SizedBox(height: 4),
                    Text(u.email),
                    const SizedBox(height: 8),
                    Text('${u.tenantName} · ${u.roleName} · MFA ${u.mfaEnabled ? 'On' : 'Off'}'),
                    const SizedBox(height: 12),
                    OutlinedButton(
                      onPressed: () {
                        ctrl.selectTenant(u.tenantId);
                        context.go('/rbac');
                      },
                      child: const Text('Open Workspace'),
                    ),
                  ],
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }
}
