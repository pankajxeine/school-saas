import 'package:flutter/material.dart';
import '../state/school_controller.dart';
import '../widgets/kpi_strip.dart';
import '../widgets/status_label.dart';

class HostelScreen extends StatelessWidget {
  const HostelScreen({super.key, required this.controller});
  final SchoolController controller;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text('hostel.hostel · hostel.bed_allocation · hostel.outpass', style: Theme.of(context).textTheme.bodySmall),
        const SizedBox(height: 4),
        Text('Hostel & Outpass Management', style: Theme.of(context).textTheme.headlineMedium?.copyWith(fontWeight: FontWeight.w700)),
        const SizedBox(height: 4),
        Text('Workflow enforces requested -> approved -> checked_out -> returned.', style: Theme.of(context).textTheme.bodyMedium),
        const SizedBox(height: 16),
        Card(
          child: Padding(
            padding: const EdgeInsets.all(12),
            child: Column(
              children: [
                for (final op in controller.outpasses)
                  ListTile(
                    title: Text('${op.studentName} · ${op.hostel}'),
                    subtitle: Text('${op.reason} (${op.window})'),
                    trailing: op.status == 'requested'
                        ? FilledButton(onPressed: () => controller.advanceOutpass(op.id, 'approved'), child: const Text('Approve'))
                        : StatusLabel(status: op.status),
                  ),
              ],
            ),
          ),
        ),
      ],
    );
  }
}
