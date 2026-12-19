import 'package:flutter/material.dart';
import '../state/school_controller.dart';
import '../widgets/kpi_strip.dart';
import '../widgets/status_label.dart';

class HealthScreen extends StatelessWidget {
  const HealthScreen({super.key, required this.controller});
  final SchoolController controller;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text('health.medical_profile · health.clinic_visit · health.health_checkup', style: Theme.of(context).textTheme.bodySmall),
        const SizedBox(height: 4),
        Text('Clinic, Allergies & Checkups', style: Theme.of(context).textTheme.headlineMedium?.copyWith(fontWeight: FontWeight.w700)),
        const SizedBox(height: 4),
        Text('Severe allergy flags sync directly with the canteen POS hard block.', style: Theme.of(context).textTheme.bodyMedium),
        const SizedBox(height: 16),
        const Card(
          child: Padding(
            padding: EdgeInsets.all(16),
            child: Text('Nurse clinic visit logs, annual health checkups with generated BMI, and immunization records.'),
          ),
        ),
      ],
    );
  }
}
