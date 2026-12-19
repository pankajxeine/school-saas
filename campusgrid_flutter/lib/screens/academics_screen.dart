import 'package:flutter/material.dart';
import '../state/school_controller.dart';
import '../widgets/kpi_strip.dart';
import '../widgets/status_label.dart';

class AcademicsScreen extends StatelessWidget {
  const AcademicsScreen({super.key, required this.controller});
  final SchoolController controller;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text('academic.program · academic.grade_level · academic.course_offering', style: Theme.of(context).textTheme.bodySmall),
        const SizedBox(height: 4),
        Text('Academic Management System', style: Theme.of(context).textTheme.headlineMedium?.copyWith(fontWeight: FontWeight.w700)),
        const SizedBox(height: 4),
        Text('K-12 grade levels, homeroom sections, and higher-ed credit-bearing course offerings.', style: Theme.of(context).textTheme.bodyMedium),
        const SizedBox(height: 16),
        Card(
          child: Padding(
            padding: const EdgeInsets.all(12),
            child: Column(
              children: [
                for (final o in controller.offerings)
                  ListTile(
                    title: Text('${o.code} · ${o.title}'),
                    subtitle: Text('Section ${o.section} · ${o.instructor} · Room ${o.room}'),
                    trailing: Text('${o.avgScore.toStringAsFixed(1)}%'),
                  ),
              ],
            ),
          ),
        ),
      ],
    );
  }
}
