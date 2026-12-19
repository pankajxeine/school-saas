import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../models/workspace_models.dart';
import '../state/workspace_controller.dart';
import '../widgets/responsive_data_view.dart';
import '../widgets/status_label.dart';

class TenantsScreen extends StatefulWidget {
  const TenantsScreen({super.key});
  @override
  State<TenantsScreen> createState() => _TenantsScreenState();
}

class _TenantsScreenState extends State<TenantsScreen> {
  String _query = '';
  DataViewLayout _layout = DataViewLayout.auto;

  @override
  Widget build(BuildContext context) {
    final ctrl = context.watch<WorkspaceController>();
    final q = _query.trim().toLowerCase();
    final items = ctrl.tenants.where((t) {
      if (q.isEmpty) return true;
      return t.name.toLowerCase().contains(q) || t.region.toLowerCase().contains(q) || t.domain.toLowerCase().contains(q);
    }).toList();

    return SingleChildScrollView(
      padding: const EdgeInsets.all(24),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          const Text('Organizations & Tenants', style: TextStyle(fontSize: 24, fontWeight: FontWeight.w800)),
          const SizedBox(height: 16),
          Wrap(
            spacing: 12,
            runSpacing: 12,
            crossAxisAlignment: WrapCrossAlignment.center,
            alignment: WrapAlignment.spaceBetween,
            children: [
              SizedBox(
                width: 280,
                child: TextField(
                  onChanged: (v) => setState(() => _query = v),
                  decoration: const InputDecoration(prefixIcon: Icon(Icons.search_rounded), hintText: 'Filter organizations...'),
                ),
              ),
              LayoutModeToggle(value: _layout, onChanged: (v) => setState(() => _layout = v)),
            ],
          ),
          const SizedBox(height: 16),
          ResponsiveDataView<Tenant>(
            items: items,
            layout: _layout,
            columns: const [
              DataColumn(label: Text('Organization')),
              DataColumn(label: Text('Plan')),
              DataColumn(label: Text('Region')),
              DataColumn(label: Text('MRR')),
              DataColumn(label: Text('Seats')),
              DataColumn(label: Text('Action')),
            ],
            rowBuilder: (t) {
              final isCur = t.id == ctrl.activeTenant.id;
              return DataRow(cells: [
                DataCell(Text(t.name, style: const TextStyle(fontWeight: FontWeight.w700))),
                DataCell(Text(t.plan.name.toUpperCase())),
                DataCell(Text(t.region)),
                DataCell(Text('\$${t.mrr}/mo')),
                DataCell(Text('${t.activeSeats} / ${t.seatCap}')),
                DataCell(isCur
                    ? const StatusLabel('Active Scope', isSuccess: true)
                    : OutlinedButton(onPressed: () => ctrl.selectTenant(t.id), child: const Text('Switch'))),
              ]);
            },
            cardBuilder: (context, t) {
              final isCur = t.id == ctrl.activeTenant.id;
              return Card(
                child: Padding(
                  padding: const EdgeInsets.all(16),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          Expanded(child: Text(t.name, style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w700))),
                          if (isCur) const StatusLabel('Active Scope', isSuccess: true),
                        ],
                      ),
                      const SizedBox(height: 4),
                      Text('${t.domain} · ${t.region}'),
                      const SizedBox(height: 12),
                      Wrap(
                        spacing: 16,
                        runSpacing: 8,
                        children: [
                          Text('Plan: ${t.plan.name.toUpperCase()}'),
                          Text('MRR: \$${t.mrr}/mo'),
                          Text('Seats: ${t.activeSeats}/${t.seatCap}'),
                        ],
                      ),
                      if (!isCur) ...[
                        const SizedBox(height: 12),
                        OutlinedButton(onPressed: () => ctrl.selectTenant(t.id), child: const Text('Switch Workspace')),
                      ],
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
