import 'package:flutter/material.dart';
import '../state/school_controller.dart';
import '../widgets/kpi_strip.dart';
import '../widgets/status_label.dart';

class CommsEventsScreen extends StatelessWidget {
  const CommsEventsScreen({super.key, required this.controller});
  final SchoolController controller;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text('comms.notice · events.ptm_slot · alumni.campaign · partner.placement_drive', style: Theme.of(context).textTheme.bodySmall),
        const SizedBox(height: 4),
        Text('Notices, Events & PTM', style: Theme.of(context).textTheme.headlineMedium?.copyWith(fontWeight: FontWeight.w700)),
        const SizedBox(height: 4),
        Text('Audience-scoped announcements, RSVP events, PTM conference booking & employer drives.', style: Theme.of(context).textTheme.bodyMedium),
        const SizedBox(height: 16),
        Card(
          child: Padding(
            padding: const EdgeInsets.all(12),
            child: Column(
              children: [
                for (final n in controller.notices)
                  ListTile(
                    title: Text(n.title),
                    subtitle: Text('${n.audience} · ${n.date} — ${n.body}'),
                  ),
              ],
            ),
          ),
        ),
      ],
    );
  }
}
