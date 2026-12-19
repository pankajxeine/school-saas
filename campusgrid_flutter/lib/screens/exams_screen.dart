import 'package:flutter/material.dart';
import '../state/school_controller.dart';
import '../widgets/kpi_strip.dart';
import '../widgets/status_label.dart';

class ExamsScreen extends StatelessWidget {
  const ExamsScreen({super.key, required this.controller});
  final SchoolController controller;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text('exam.assessment_weight · exam.student_mark · exam.report_card', style: Theme.of(context).textTheme.bodySmall),
        const SizedBox(height: 4),
        Text('Examination & Grading System', style: Theme.of(context).textTheme.headlineMedium?.copyWith(fontWeight: FontWeight.w700)),
        const SizedBox(height: 4),
        Text('Validates <=100% assessment weights and resolves letter bands & 4.0 GPA points.', style: Theme.of(context).textTheme.bodyMedium),
        const SizedBox(height: 16),
        Card(
          child: Padding(
            padding: const EdgeInsets.all(12),
            child: Column(
              children: [
                for (final e in controller.exams)
                  ListTile(
                    title: Text('${e.name} · ${e.course}'),
                    subtitle: Text('Weights: ${e.weights.join(" / ")}% · ${e.date}'),
                    trailing: StatusLabel(status: e.status),
                  ),
              ],
            ),
          ),
        ),
      ],
    );
  }
}
