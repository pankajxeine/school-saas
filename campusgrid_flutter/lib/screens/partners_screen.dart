import 'package:flutter/material.dart';
import '../state/school_controller.dart';
import '../widgets/kpi_strip.dart';
import '../widgets/status_label.dart';

class PartnersScreen extends StatelessWidget {
  const PartnersScreen({super.key, required this.controller});
  final SchoolController controller;

  @override
  Widget build(BuildContext context) {
    final drives = controller.campusPlacements;
    final stu = controller.currentStudent;

    return SingleChildScrollView(
      padding: const EdgeInsets.all(20),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          KpiStrip(
            metrics: [
              KpiMetric(label: 'Active Drives', value: '${drives.length}', tone: StatusTone.info),
              KpiMetric(label: 'Current Student CGPA', value: stu.cgpa > 0 ? stu.cgpa.toStringAsFixed(2) : 'K-12'),
            ],
          ),
          const SizedBox(height: 16),
          if (drives.isEmpty)
            Card(
              child: Padding(
                padding: const EdgeInsets.all(24),
                child: Column(
                  children: [
                    const Icon(Icons.business_center_outlined, size: 36),
                    const SizedBox(height: 8),
                    Text('No placement drives on ${controller.activeCampus.code}', style: const TextStyle(fontWeight: FontWeight.w700)),
                    const SizedBox(height: 6),
                    const Text('Switch to Greenwood University (GW-C) to view Higher-Ed employer recruiting drives.'),
                    const SizedBox(height: 12),
                    FilledButton(onPressed: () => controller.setCampus('GW-C'), child: const Text('Switch to GW-C')),
                  ],
                ),
              ),
            )
          else
            ...drives.map((d) {
              final eligible = stu.cgpa >= d.minCgpa;
              return Padding(
                padding: const EdgeInsets.only(bottom: 12),
                child: Card(
                  child: Padding(
                    padding: const EdgeInsets.all(16),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          children: [
                            Expanded(child: Text('${d.company} — ${d.role}', style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 14))),
                            StatusLabel(label: d.status, tone: StatusLabel.toneFor(d.status)),
                          ],
                        ),
                        const SizedBox(height: 6),
                        Text('${d.packageLabel} · Min CGPA ${d.minCgpa.toStringAsFixed(1)} · ${d.applicants}/${d.eligibleCount} applied · Deadline ${d.deadline}', style: const TextStyle(fontSize: 12)),
                        const SizedBox(height: 8),
                        StatusLabel(
                          label: eligible ? 'Eligible (${stu.name})' : 'Requires >= ${d.minCgpa.toStringAsFixed(1)} CGPA',
                          tone: eligible ? StatusTone.ok : StatusTone.danger,
                        ),
                      ],
                    ),
                  ),
                ),
              );
            }),
        ],
      ),
    );
  }
}
