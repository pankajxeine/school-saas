import 'package:flutter/material.dart';
import '../models/school_models.dart';
import '../state/school_controller.dart';
import '../widgets/action_dialogs.dart';
import '../widgets/kpi_strip.dart';
import '../widgets/responsive_data_view.dart';
import '../widgets/status_label.dart';

class LmsScreen extends StatelessWidget {
  const LmsScreen({super.key, required this.controller});
  final SchoolController controller;

  @override
  Widget build(BuildContext context) {
    final assignments = controller.campusAssignments;
    final submissions = controller.campusSubmissions;
    final pending = submissions.where((s) => s.status != 'graded').length;

    return SingleChildScrollView(
      padding: const EdgeInsets.all(20),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          KpiStrip(
            metrics: [
              KpiMetric(label: 'Assignments', value: '${assignments.length}'),
              KpiMetric(label: 'Submissions', value: '${submissions.length}'),
              KpiMetric(label: 'Awaiting Grade', value: '$pending', tone: pending > 0 ? StatusTone.warn : StatusTone.ok),
            ],
          ),
          const SizedBox(height: 16),
          Card(
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text('Active Assignments', style: Theme.of(context).textTheme.titleSmall?.copyWith(fontWeight: FontWeight.w700)),
                  const SizedBox(height: 8),
                  ...assignments.map((a) => ListTile(
                        dense: true,
                        contentPadding: EdgeInsets.zero,
                        title: Text('${a.course} — ${a.title}', style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 13)),
                        subtitle: Text('Section ${a.section} · Due ${a.dueOn} · ${a.submittedCount}/${a.totalCount} submitted', style: const TextStyle(fontSize: 12)),
                        trailing: StatusLabel(label: a.status, tone: StatusLabel.toneFor(a.status)),
                      )),
                ],
              ),
            ),
          ),
          const SizedBox(height: 16),
          ResponsiveDataView<SubmissionRecord>(
            items: submissions,
            searchHint: 'Search student or feedback...',
            searchMatcher: (s, q) => s.studentName.toLowerCase().contains(q) || s.feedback.toLowerCase().contains(q),
            columns: const [
              DataColumn(label: Text('Student')),
              DataColumn(label: Text('Submitted')),
              DataColumn(label: Text('Score')),
              DataColumn(label: Text('Feedback')),
              DataColumn(label: Text('Status')),
              DataColumn(label: Text('Action')),
            ],
            rowCells: (s) => [
              DataCell(Text(s.studentName, style: const TextStyle(fontWeight: FontWeight.w600))),
              DataCell(Text(s.submittedAt)),
              DataCell(Text(s.score != null ? '${s.score!.toStringAsFixed(0)}/${s.maxPoints}' : '—/${s.maxPoints}')),
              DataCell(Text(s.feedback.isEmpty ? 'Pending review' : s.feedback)),
              DataCell(StatusLabel(label: s.status, tone: StatusLabel.toneFor(s.status))),
              DataCell(FilledButton.tonal(
                onPressed: () => ActionDialogs.showGradeSubmissionDialog(context, controller, s),
                child: Text(s.status == 'graded' ? 'Edit' : 'Grade'),
              )),
            ],
            cardBuilder: (ctx, s) => Card(
              child: ListTile(
                title: Text(s.studentName, style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 13)),
                subtitle: Text('${s.submittedAt} · ${s.score != null ? "${s.score!.toStringAsFixed(0)}/${s.maxPoints}" : "Ungraded"} · ${s.feedback}', style: const TextStyle(fontSize: 12)),
                trailing: FilledButton.tonal(
                  onPressed: () => ActionDialogs.showGradeSubmissionDialog(ctx, controller, s),
                  child: const Text('Grade'),
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }
}
