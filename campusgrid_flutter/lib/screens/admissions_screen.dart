import 'package:flutter/material.dart';
import '../models/school_models.dart';
import '../state/school_controller.dart';
import '../widgets/action_dialogs.dart';
import '../widgets/kpi_strip.dart';
import '../widgets/responsive_data_view.dart';
import '../widgets/status_label.dart';

class AdmissionsScreen extends StatelessWidget {
  const AdmissionsScreen({super.key, required this.controller});
  final SchoolController controller;

  static const _flow = ['inquiry', 'applied', 'offered', 'enrolled'];

  String? _nextStatus(String current) {
    final idx = _flow.indexOf(current);
    if (idx < 0 || idx >= _flow.length - 1) return null;
    return _flow[idx + 1];
  }

  @override
  Widget build(BuildContext context) {
    final items = controller.campusAdmissions;
    final enrolled = items.where((a) => a.status == 'enrolled').length;
    final offered = items.where((a) => a.status == 'offered').length;

    return SingleChildScrollView(
      padding: const EdgeInsets.all(20),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          KpiStrip(
            metrics: [
              KpiMetric(label: 'Active Pipeline', value: '${items.length}', note: '${controller.activeCampus.code} cycle'),
              KpiMetric(label: 'Offers Extended', value: '$offered', tone: StatusTone.info),
              KpiMetric(label: 'Enrolled', value: '$enrolled', tone: StatusTone.ok),
              KpiMetric(label: 'Waitlisted', value: '${items.where((a) => a.status == "waitlisted").length}', tone: StatusTone.warn),
            ],
          ),
          const SizedBox(height: 16),
          ResponsiveDataView<AdmissionRecord>(
            items: items,
            searchHint: 'Search applicant, ref no, target program...',
            searchMatcher: (a, q) =>
                a.applicant.toLowerCase().contains(q) ||
                a.refNo.toLowerCase().contains(q) ||
                a.target.toLowerCase().contains(q),
            toolbarTrailing: FilledButton.icon(
              onPressed: () => ActionDialogs.showNewAdmissionDialog(context, controller),
              icon: const Icon(Icons.person_add_outlined, size: 18),
              label: const Text('New Inquiry'),
            ),
            columns: const [
              DataColumn(label: Text('Ref No')),
              DataColumn(label: Text('Applicant')),
              DataColumn(label: Text('Target')),
              DataColumn(label: Text('Source')),
              DataColumn(label: Text('Score')),
              DataColumn(label: Text('Status')),
              DataColumn(label: Text('Advance')),
            ],
            rowCells: (a) {
              final next = _nextStatus(a.status);
              return [
                DataCell(Text(a.refNo, style: const TextStyle(fontWeight: FontWeight.w600))),
                DataCell(Text(a.applicant)),
                DataCell(Text(a.target)),
                DataCell(Text(a.source)),
                DataCell(Text(a.score > 0 ? '${a.score}' : '—')),
                DataCell(StatusLabel(label: a.status, tone: StatusLabel.toneFor(a.status))),
                DataCell(
                  next == null
                      ? const Text('—')
                      : TextButton(
                          onPressed: () => controller.advanceApplicationStatus(a.id, next),
                          child: Text('→ $next'),
                        ),
                ),
              ];
            },
            cardBuilder: (_, a) {
              final next = _nextStatus(a.status);
              return Card(
                child: Padding(
                  padding: const EdgeInsets.all(14),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        children: [
                          Expanded(child: Text('${a.applicant} (${a.refNo})', style: const TextStyle(fontWeight: FontWeight.w700))),
                          StatusLabel(label: a.status, tone: StatusLabel.toneFor(a.status)),
                        ],
                      ),
                      const SizedBox(height: 6),
                      Text('${a.target} · Source: ${a.source} · Score: ${a.score > 0 ? a.score : "TBD"}', style: const TextStyle(fontSize: 12)),
                      if (next != null) ...[
                        const SizedBox(height: 8),
                        FilledButton.tonal(
                          onPressed: () => controller.advanceApplicationStatus(a.id, next),
                          child: Text('Move to $next'),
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
