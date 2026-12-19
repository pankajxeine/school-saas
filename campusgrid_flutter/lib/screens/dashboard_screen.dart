import 'package:flutter/material.dart';
import '../state/school_controller.dart';
import '../widgets/kpi_strip.dart';
import '../widgets/status_label.dart';

class DashboardScreen extends StatelessWidget {
  const DashboardScreen({super.key, required this.controller});
  final SchoolController controller;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text('core.campus · iam.role · sis.student · finance.invoice', style: Theme.of(context).textTheme.bodySmall),
        const SizedBox(height: 4),
        Text('Campus Operations Dashboard', style: Theme.of(context).textTheme.headlineMedium?.copyWith(fontWeight: FontWeight.w700)),
        const SizedBox(height: 4),
        Text('Role-scoped live workspace for Staff, Teachers, Parents, and Students.', style: Theme.of(context).textTheme.bodyMedium),
        const SizedBox(height: 16),
        KpiStrip(metrics: [
          KpiMetric(label: 'Active Enrollment', value: '${controller.activeCampus.studentCount}', sub: '${controller.activeCampus.staffCount} staff'),
          KpiMetric(label: 'Campus Mode', value: controller.activeCampus.code, sub: controller.activeCampus.term),
          KpiMetric(label: 'Active Persona', value: controller.activePersona.name.toUpperCase(), sub: 'Switch via topbar'),
          KpiMetric(label: 'Schema Coverage', value: '26 / 203', sub: 'Schemas & tables mapped'),
        ]),
        const SizedBox(height: 16),
        Card(
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text('Recent Immutable Audit Log', style: Theme.of(context).textTheme.titleSmall?.copyWith(fontWeight: FontWeight.w700)),
                const SizedBox(height: 10),
                for (final a in controller.auditLogs.take(4))
                  ListTile(
                    dense: true,
                    contentPadding: EdgeInsets.zero,
                    title: Text(a.summary),
                    subtitle: Text('${a.table} · ${a.time}'),
                    trailing: StatusLabel(status: a.action == 'BLOCK' ? 'blocked' : 'active', label: a.action),
                  ),
              ],
            ),
          ),
        ),
      ],
    );
  }
}
