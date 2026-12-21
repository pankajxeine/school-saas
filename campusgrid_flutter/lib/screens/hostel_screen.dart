import 'package:flutter/material.dart';
import '../models/school_models.dart';
import '../state/school_controller.dart';
import '../widgets/kpi_strip.dart';
import '../widgets/responsive_data_view.dart';
import '../widgets/status_label.dart';

class HostelScreen extends StatelessWidget {
  const HostelScreen({super.key, required this.controller});
  final SchoolController controller;

  String? _next(String s) => switch (s) {
        'requested' => 'approved',
        'approved' => 'checked_out',
        'checked_out' => 'returned',
        _ => null,
      };

  @override
  Widget build(BuildContext context) {
    final items = controller.campusOutpasses;

    if (items.isEmpty) {
      return Center(
        child: Card(
          margin: const EdgeInsets.all(24),
          child: Padding(
            padding: const EdgeInsets.all(24),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                const Icon(Icons.home_work_outlined, size: 36),
                const SizedBox(height: 10),
                Text('No active hostel residences on ${controller.activeCampus.code}', style: const TextStyle(fontWeight: FontWeight.w700)),
                const SizedBox(height: 6),
                const Text('Switch to Greenwood University (GW-C) to manage residential outpasses.', textAlign: TextAlign.center),
                const SizedBox(height: 12),
                FilledButton(
                  onPressed: () => controller.setCampus('GW-C'),
                  child: const Text('Switch to GW-C'),
                ),
              ],
            ),
          ),
        ),
      );
    }

    return SingleChildScrollView(
      padding: const EdgeInsets.all(20),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          KpiStrip(
            metrics: [
              KpiMetric(label: 'Outpasses', value: '${items.length}'),
              KpiMetric(label: 'Requested', value: '${items.where((o) => o.status == "requested").length}', tone: StatusTone.warn),
              KpiMetric(label: 'Checked Out', value: '${items.where((o) => o.status == "checked_out").length}', tone: StatusTone.info),
              KpiMetric(label: 'Returned', value: '${items.where((o) => o.status == "returned").length}', tone: StatusTone.ok),
            ],
          ),
          const SizedBox(height: 16),
          ResponsiveDataView<OutpassRecord>(
            items: items,
            searchHint: 'Search student, hostel, reason...',
            searchMatcher: (o, q) =>
                o.studentName.toLowerCase().contains(q) ||
                o.hostel.toLowerCase().contains(q) ||
                o.reason.toLowerCase().contains(q),
            columns: const [
              DataColumn(label: Text('Student')),
              DataColumn(label: Text('Hostel')),
              DataColumn(label: Text('Reason')),
              DataColumn(label: Text('Window')),
              DataColumn(label: Text('Status')),
              DataColumn(label: Text('Workflow')),
            ],
            rowCells: (o) {
              final next = _next(o.status);
              return [
                DataCell(Text(o.studentName, style: const TextStyle(fontWeight: FontWeight.w600))),
                DataCell(Text(o.hostel)),
                DataCell(Text(o.reason)),
                DataCell(Text('${o.departOn} → ${o.returnOn}')),
                DataCell(StatusLabel(label: o.status, tone: StatusLabel.toneFor(o.status))),
                DataCell(
                  next != null
                      ? FilledButton.tonal(
                          onPressed: () => controller.updateOutpassStatus(o.id, next),
                          child: Text('→ ${next.replaceAll("_", " ")}'),
                        )
                      : const Text('Closed'),
                ),
              ];
            },
            cardBuilder: (_, o) {
              final next = _next(o.status);
              return Card(
                child: Padding(
                  padding: const EdgeInsets.all(14),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        children: [
                          Expanded(child: Text('${o.studentName} · ${o.hostel}', style: const TextStyle(fontWeight: FontWeight.w700))),
                          StatusLabel(label: o.status, tone: StatusLabel.toneFor(o.status)),
                        ],
                      ),
                      const SizedBox(height: 6),
                      Text('${o.reason} · ${o.departOn} → ${o.returnOn}', style: const TextStyle(fontSize: 12)),
                      if (next != null) ...[
                        const SizedBox(height: 8),
                        FilledButton.tonal(
                          onPressed: () => controller.updateOutpassStatus(o.id, next),
                          child: Text('Advance to ${next.replaceAll("_", " ")}'),
                        ),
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
