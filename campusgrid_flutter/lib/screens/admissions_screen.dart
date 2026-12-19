import 'package:flutter/material.dart';
import '../state/school_controller.dart';
import '../widgets/kpi_strip.dart';
import '../widgets/status_label.dart';

class AdmissionsScreen extends StatelessWidget {
  const AdmissionsScreen({super.key, required this.controller});
  final SchoolController controller;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text('admission.inquiry · admission.application · admission.admission_cycle_seat', style: Theme.of(context).textTheme.bodySmall),
        const SizedBox(height: 4),
        Text('Admissions Pipeline', style: Theme.of(context).textTheme.headlineMedium?.copyWith(fontWeight: FontWeight.w700)),
        const SizedBox(height: 4),
        Text('Prospective inquiries, seat caps, assessments, and one-tap status progression.', style: Theme.of(context).textTheme.bodyMedium),
        const SizedBox(height: 16),
        Card(
          child: Padding(
            padding: const EdgeInsets.all(12),
            child: Column(
              children: [
                for (final a in controller.admissions)
                  ListTile(
                    title: Text('${a.applicant} · ${a.refNo}'),
                    subtitle: Text('${a.target} · ${a.source} · ${a.submittedOn}'),
                    trailing: FilledButton(
                      onPressed: () => controller.advanceAdmission(a.id, 'offered'),
                      child: const Text('Offer Seat'),
                    ),
                  ),
              ],
            ),
          ),
        ),
      ],
    );
  }
}
