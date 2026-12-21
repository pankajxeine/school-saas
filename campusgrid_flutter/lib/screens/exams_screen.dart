import 'package:flutter/material.dart';
import '../domain/school_rules.dart';
import '../models/school_models.dart';
import '../state/school_controller.dart';
import '../widgets/kpi_strip.dart';
import '../widgets/responsive_data_view.dart';
import '../widgets/status_label.dart';

class ExamsScreen extends StatelessWidget {
  const ExamsScreen({super.key, required this.controller});
  final SchoolController controller;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final exams = controller.campusExams;
    final results = controller.campusResults;
    final gpa = SchoolRules.calcTermGpa(results.map((r) => (credits: r.credits, gradePoint: SchoolRules.resolveGradeBand(r.percentage).point, status: r.status)).toList());

    return SingleChildScrollView(
      padding: const EdgeInsets.all(20),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          KpiStrip(
            metrics: [
              KpiMetric(label: 'Exam Cycles', value: '${exams.length}', note: '100% weight cap enforced'),
              KpiMetric(label: 'Published Results', value: '${results.length}'),
              KpiMetric(label: 'Term GPA Mean', value: gpa != null ? gpa.toStringAsFixed(2) : '—', tone: StatusTone.info),
            ],
          ),
          const SizedBox(height: 16),
          Card(
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text('Assessment Plans & Weight Cap Validation', style: theme.textTheme.titleSmall?.copyWith(fontWeight: FontWeight.w700)),
                  const SizedBox(height: 8),
                  ...exams.map((e) {
                    final total = e.weights.fold<double>(0, (a, b) => a + b.weight);
                    final valid = SchoolRules.validateWeightsCap(e.weights.map((w) => w.weight).toList());
                    return ListTile(
                      dense: true,
                      contentPadding: EdgeInsets.zero,
                      title: Text('${e.name} — ${e.course}', style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 13)),
                      subtitle: Text('${e.date} · ${e.weights.map((w) => "${w.label} ${w.weight.toInt()}%").join(" + ")}', style: const TextStyle(fontSize: 12)),
                      trailing: StatusLabel(
                        label: valid ? '${total.toInt()}% valid' : '${total.toInt()}% OVER CAP',
                        tone: valid ? StatusTone.ok : StatusTone.danger,
                      ),
                    );
                  }),
                ],
              ),
            ),
          ),
          const SizedBox(height: 16),
          ResponsiveDataView<CourseResultRecord>(
            items: results,
            searchHint: 'Search course, title, student...',
            searchMatcher: (r, q) => r.course.toLowerCase().contains(q) || r.title.toLowerCase().contains(q),
            columns: const [
              DataColumn(label: Text('Course')),
              DataColumn(label: Text('Title')),
              DataColumn(label: Text('Student')),
              DataColumn(label: Text('Credits')),
              DataColumn(label: Text('Score %')),
              DataColumn(label: Text('Grade Band')),
              DataColumn(label: Text('Status')),
            ],
            rowCells: (r) {
              final band = SchoolRules.resolveGradeBand(r.percentage);
              final stu = controller.studentById(r.studentId);
              return [
                DataCell(Text(r.course, style: const TextStyle(fontWeight: FontWeight.w700))),
                DataCell(Text(r.title)),
                DataCell(Text(stu?.name ?? r.studentId)),
                DataCell(Text('${r.credits}')),
                DataCell(Text('${r.percentage.toStringAsFixed(1)}%')),
                DataCell(Text('${band.letter} (${band.point.toStringAsFixed(1)})', style: const TextStyle(fontWeight: FontWeight.w700))),
                DataCell(StatusLabel(label: r.status, tone: StatusLabel.toneFor(r.status))),
              ];
            },
            cardBuilder: (_, r) {
              final band = SchoolRules.resolveGradeBand(r.percentage);
              final stu = controller.studentById(r.studentId);
              return Card(
                child: ListTile(
                  title: Text('${r.course} — ${r.title}', style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 13)),
                  subtitle: Text('${stu?.name ?? r.studentId} · ${r.credits} cr · ${r.percentage.toStringAsFixed(1)}%', style: const TextStyle(fontSize: 12)),
                  trailing: Text('${band.letter} (${band.point.toStringAsFixed(1)})', style: const TextStyle(fontWeight: FontWeight.w700)),
                ),
              );
            },
          ),
        ],
      ),
    );
  }
}
