import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:provider/provider.dart';

import '../state/workspace_controller.dart';
import '../widgets/api_bar_chart.dart';
import '../widgets/metric_tile.dart';

class OverviewScreen extends StatelessWidget {
  const OverviewScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final ctrl = context.watch<WorkspaceController>();
    final tenant = ctrl.activeTenant;
    final scheme = Theme.of(context).colorScheme;
    final activeFlags = ctrl.flags.where((f) => f.prodEnabled).length;

    return SingleChildScrollView(
      padding: const EdgeInsets.all(24),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Card(
            child: Padding(
              padding: const EdgeInsets.all(24),
              child: Wrap(
                alignment: WrapAlignment.spaceBetween,
                crossAxisAlignment: WrapCrossAlignment.center,
                spacing: 16,
                runSpacing: 12,
                children: [
                  Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(tenant.name, style: Theme.of(context).textTheme.headlineMedium?.copyWith(fontWeight: FontWeight.w800)),
                      const SizedBox(height: 6),
                      Text('Scoped to ${tenant.domain} · ${tenant.region}', style: TextStyle(color: scheme.onSurfaceVariant)),
                    ],
                  ),
                  Wrap(
                    spacing: 10,
                    runSpacing: 8,
                    children: [
                      FilledButton(onPressed: () => context.go('/rbac'), child: const Text('Invite Member')),
                      OutlinedButton(onPressed: () => context.go('/flags'), child: const Text('Manage Flags')),
                      OutlinedButton(onPressed: () => context.go('/tenants'), child: const Text('All Tenants')),
                    ],
                  ),
                ],
              ),
            ),
          ),
          const SizedBox(height: 20),
          LayoutBuilder(
            builder: (context, constraints) {
              final cols = constraints.maxWidth >= 900 ? 4 : (constraints.maxWidth >= 560 ? 2 : 1);
              final itemWidth = (constraints.maxWidth - (cols - 1) * 16) / cols;
              return Wrap(
                spacing: 16,
                runSpacing: 16,
                children: [
                  SizedBox(width: itemWidth, child: MetricTile(label: 'Active Seats', value: '${tenant.activeSeats} / ${tenant.seatCap}', subtitle: 'SSO enforced · MFA required')),
                  SizedBox(width: itemWidth, child: MetricTile(label: 'Monthly Recurring', value: '\$${tenant.mrr}', subtitle: '${tenant.plan.name} tier')),
                  SizedBox(width: itemWidth, child: MetricTile(label: 'SLA Uptime · 30d', value: '${tenant.slaUptime}%', subtitle: 'p95 68ms · Error budget 94%')),
                  SizedBox(width: itemWidth, child: MetricTile(label: 'Flags Active (PROD)', value: '$activeFlags / ${ctrl.flags.length}', subtitle: 'Live environment rules')),
                ],
              );
            },
          ),
          const SizedBox(height: 20),
          Card(
            child: Padding(
              padding: const EdgeInsets.all(24),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text('API & Storage Quotas', style: TextStyle(fontSize: 18, fontWeight: FontWeight.w700)),
                  const SizedBox(height: 14),
                  LinearProgressIndicator(value: tenant.apiUtilization, minHeight: 8, borderRadius: BorderRadius.circular(99)),
                  const SizedBox(height: 20),
                  ApiBarChart(series: tenant.dailyApiSeries),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}
