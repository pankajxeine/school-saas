import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../models/workspace_models.dart';
import '../state/workspace_controller.dart';
import '../widgets/responsive_data_view.dart';
import '../widgets/status_label.dart';

class ApplicationsScreen extends StatefulWidget {
  const ApplicationsScreen({super.key});
  @override
  State<ApplicationsScreen> createState() => _ApplicationsScreenState();
}

class _ApplicationsScreenState extends State<ApplicationsScreen> {
  String _query = '';
  String _status = 'All';
  DataViewLayout _layout = DataViewLayout.auto;

  void _openAddDialog(BuildContext context) {
    final ctrl = context.read<WorkspaceController>();
    final nameCtrl = TextEditingController();
    var platform = 'Web';
    showDialog<void>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Register Application'),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            TextField(controller: nameCtrl, decoration: const InputDecoration(labelText: 'Application name')),
            const SizedBox(height: 12),
            DropdownButtonFormField<String>(
              value: platform,
              items: const [
                DropdownMenuItem(value: 'Web', child: Text('Web')),
                DropdownMenuItem(value: 'iOS & Android', child: Text('iOS & Android')),
                DropdownMenuItem(value: 'Windows', child: Text('Windows')),
                DropdownMenuItem(value: 'API Service', child: Text('API Service')),
              ],
              onChanged: (v) => platform = v ?? 'Web',
            ),
          ],
        ),
        actions: [
          TextButton(onPressed: () => Navigator.of(ctx).pop(), child: const Text('Cancel')),
          FilledButton(
            onPressed: () {
              final name = nameCtrl.text.trim();
              if (name.isEmpty) return;
              ctrl.addApplication(
                AppRecord(
                  id: 'app_${DateTime.now().millisecondsSinceEpoch}',
                  name: name,
                  slug: name.toLowerCase().replaceAll(' ', '-'),
                  tenantId: ctrl.activeTenant.id,
                  platform: platform,
                  env: 'prod',
                  status: 'Active',
                  version: 'v1.0.0',
                  latencyMs: 38,
                  requests24h: 1200,
                  owner: 'Maren Lindqvist',
                ),
              );
              Navigator.of(ctx).pop();
            },
            child: const Text('Register'),
          ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final ctrl = context.watch<WorkspaceController>();
    final q = _query.trim().toLowerCase();
    final items = ctrl.applications.where((a) {
      if (_status != 'All' && a.status != _status) return false;
      if (q.isEmpty) return true;
      return a.name.toLowerCase().contains(q) || a.platform.toLowerCase().contains(q) || a.owner.toLowerCase().contains(q);
    }).toList();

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
              const Text('Applications', style: TextStyle(fontSize: 24, fontWeight: FontWeight.w800)),
              FilledButton.icon(
                onPressed: () => _openAddDialog(context),
                icon: const Icon(Icons.add_rounded),
                label: const Text('New Application'),
              ),
            ],
          ),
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
                      decoration: const InputDecoration(prefixIcon: Icon(Icons.search_rounded), hintText: 'Search apps...'),
                    ),
                  ),
                  DropdownButton<String>(
                    value: _status,
                    items: const [
                      DropdownMenuItem(value: 'All', child: Text('All Statuses')),
                      DropdownMenuItem(value: 'Active', child: Text('Active')),
                      DropdownMenuItem(value: 'Degraded', child: Text('Degraded')),
                      DropdownMenuItem(value: 'Maintenance', child: Text('Maintenance')),
                    ],
                    onChanged: (v) => setState(() => _status = v ?? 'All'),
                  ),
                ],
              ),
              LayoutModeToggle(value: _layout, onChanged: (v) => setState(() => _layout = v)),
            ],
          ),
          const SizedBox(height: 16),
          ResponsiveDataView<AppRecord>(
            items: items,
            layout: _layout,
            columns: const [
              DataColumn(label: Text('Application')),
              DataColumn(label: Text('Tenant')),
              DataColumn(label: Text('Platform')),
              DataColumn(label: Text('Env')),
              DataColumn(label: Text('Status')),
              DataColumn(label: Text('Version')),
              DataColumn(label: Text('Latency')),
            ],
            rowBuilder: (a) {
              final tenant = ctrl.findTenant(a.tenantId)?.name ?? a.tenantId;
              return DataRow(cells: [
                DataCell(Text(a.name, style: const TextStyle(fontWeight: FontWeight.w700))),
                DataCell(Text(tenant)),
                DataCell(Text(a.platform)),
                DataCell(Text(a.env.toUpperCase())),
                DataCell(StatusLabel(a.status, isSuccess: a.status == 'Active', isError: a.status == 'Degraded')),
                DataCell(Text(a.version)),
                DataCell(Text('${a.latencyMs} ms')),
              ]);
            },
            cardBuilder: (context, a) {
              final tenant = ctrl.findTenant(a.tenantId)?.name ?? a.tenantId;
              return Card(
                child: Padding(
                  padding: const EdgeInsets.all(16),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          Expanded(child: Text(a.name, style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w700))),
                          StatusLabel(a.status, isSuccess: a.status == 'Active', isError: a.status == 'Degraded'),
                        ],
                      ),
                      const SizedBox(height: 6),
                      Text('$tenant · ${a.platform} · ${a.env.toUpperCase()}'),
                      const SizedBox(height: 10),
                      Text('Version ${a.version} · p95 ${a.latencyMs} ms · ${a.requests24h} req/24h'),
                    ],
                  ),
                ),
              );
            },
          ),
        ],
      ),
    );
  }
}
