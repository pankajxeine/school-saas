import 'package:flutter/material.dart';
import '../state/school_controller.dart';
import '../widgets/kpi_strip.dart';
import '../widgets/status_label.dart';

class IamSchemaScreen extends StatelessWidget {
  const IamSchemaScreen({super.key, required this.controller});
  final SchoolController controller;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text('iam.role · docs.issued_certificate · audit.row_change_log', style: Theme.of(context).textTheme.bodySmall),
        const SizedBox(height: 4),
        Text('IAM, Audit & 26-Schema Reference', style: Theme.of(context).textTheme.headlineMedium?.copyWith(fontWeight: FontWeight.w700)),
        const SizedBox(height: 4),
        Text('Complete mapping to all 26 PostgreSQL schemas, 203 tables, 14 views & 152 triggers.', style: Theme.of(context).textTheme.bodyMedium),
        const SizedBox(height: 16),
        const KpiStrip(metrics: [
          KpiMetric(label: 'Schemas', value: '26', sub: '7 domain groups'),
          KpiMetric(label: 'Tables', value: '203', sub: 'Full SMS DDL'),
          KpiMetric(label: 'SQL Views', value: '14', sub: 'Reporting views'),
          KpiMetric(label: 'Triggers', value: '152', sub: 'Integrity & guards'),
        ]),
      ],
    );
  }
}
