import 'package:flutter/material.dart';
import '../state/school_controller.dart';
import '../widgets/kpi_strip.dart';
import '../widgets/status_label.dart';

class TimetableScreen extends StatelessWidget {
  const TimetableScreen({super.key, required this.controller});
  final SchoolController controller;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text('timetable.bell_schedule · timetable.timetable_entry · timetable.substitution', style: Theme.of(context).textTheme.bodySmall),
        const SizedBox(height: 4),
        Text('Timetable & Substitutions', style: Theme.of(context).textTheme.headlineMedium?.copyWith(fontWeight: FontWeight.w700)),
        const SizedBox(height: 4),
        Text('Room, teacher, and section clash-free schedules with live substitution cover.', style: Theme.of(context).textTheme.bodyMedium),
        const SizedBox(height: 16),
        Card(
          child: Padding(
            padding: const EdgeInsets.all(12),
            child: Column(
              children: [
                for (final t in controller.timetable)
                  ListTile(
                    title: Text('${t.day} · ${t.course} (Room ${t.room})'),
                    subtitle: Text('${t.period} · ${t.teacher}${t.substitution != null ? " — " + t.substitution! : ""}'),
                    trailing: StatusLabel(status: t.substitution != null ? 'pending' : 'active', label: t.substitution != null ? 'Substituted' : 'Scheduled'),
                  ),
              ],
            ),
          ),
        ),
      ],
    );
  }
}
