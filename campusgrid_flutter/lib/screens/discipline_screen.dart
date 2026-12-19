import 'package:flutter/material.dart';
import '../state/school_controller.dart';
import '../widgets/kpi_strip.dart';
import '../widgets/status_label.dart';

class DisciplineScreen extends StatelessWidget {
  const DisciplineScreen({super.key, required this.controller});
  final SchoolController controller;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text('discipline.incident · discipline.merit_record · v_house_standing', style: Theme.of(context).textTheme.bodySmall),
        const SizedBox(height: 4),
        Text('Discipline & House Merits', style: Theme.of(context).textTheme.headlineMedium?.copyWith(fontWeight: FontWeight.w700)),
        const SizedBox(height: 4),
        Text('Positive merit ledger feeds live student and house standings.', style: Theme.of(context).textTheme.bodyMedium),
        const SizedBox(height: 16),
        const Card(
          child: Padding(
            padding: EdgeInsets.all(16),
            child: Text('Tracks incidents, restorative actions, peer mentoring merits, and campus house point totals.'),
          ),
        ),
      ],
    );
  }
}
