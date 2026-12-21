import 'package:flutter/material.dart';
import '../state/school_controller.dart';
import '../widgets/kpi_strip.dart';
import '../widgets/status_label.dart';

class IamSchemaScreen extends StatelessWidget {
  const IamSchemaScreen({super.key, required this.controller});
  final SchoolController controller;

  @override
  Widget build(BuildContext context) {
    final certs = controller.campusCertificates;
    final logs = controller.campusAuditLogs;

    return SingleChildScrollView(
      padding: const EdgeInsets.all(20),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          KpiStrip(
            metrics: [
              KpiMetric(label: 'Certificates', value: '${certs.length}'),
              KpiMetric(label: 'Audit Events', value: '${logs.length}', tone: StatusTone.info),
              KpiMetric(label: 'SQL Schemas', value: '${controller.totalSchemas}', note: '${controller.totalTables} tables'),
            ],
          ),
          const SizedBox(height: 16),
          Card(
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text('Issued Certificates & Verification Codes', style: Theme.of(context).textTheme.titleSmall?.copyWith(fontWeight: FontWeight.w700)),
                  const SizedBox(height: 8),
                  ...certs.map((c) => ListTile(
                        dense: true,
                        contentPadding: EdgeInsets.zero,
                        title: Text('${c.serial} · ${c.studentName}', style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 13)),
                        subtitle: Text('${c.type} · Issued ${c.issuedOn} · Verify: ${c.verifyCode}', style: const TextStyle(fontSize: 12)),
                        trailing: c.status == 'issued'
                            ? const StatusLabel(label: 'Issued', tone: StatusTone.ok)
                            : FilledButton.tonal(
                                onPressed: () => controller.issueCertificate(c.id),
                                child: const Text('Issue'),
                              ),
                      )),
                ],
              ),
            ),
          ),
          const SizedBox(height: 16),
          Card(
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      Expanded(child: Text('Append-Only Audit Trail', style: Theme.of(context).textTheme.titleSmall?.copyWith(fontWeight: FontWeight.w700))),
                      OutlinedButton.icon(
                        onPressed: () {
                          controller.resetDemo();
                          ScaffoldMessenger.of(context).showSnackBar(
                            const SnackBar(content: Text('Demo workspace data reset to bundled seed.')),
                          );
                        },
                        icon: const Icon(Icons.restore, size: 16),
                        label: const Text('Reset Demo Data'),
                      ),
                    ],
                  ),
                  const SizedBox(height: 8),
                  ...logs.map((a) => ListTile(
                        dense: true,
                        contentPadding: EdgeInsets.zero,
                        title: Text(a.summary, style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 13)),
                        subtitle: Text('${a.table} · ${a.action} · Actor: ${a.actor} · ${a.time}', style: const TextStyle(fontSize: 12)),
                      )),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}
