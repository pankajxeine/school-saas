import 'package:flutter/material.dart';
import '../state/school_controller.dart';
import '../widgets/kpi_strip.dart';
import '../widgets/status_label.dart';

class AttendanceScreen extends StatelessWidget {
  const AttendanceScreen({super.key, required this.controller});
  final SchoolController controller;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text('attendance.student_attendance_session · attendance.fn_student_attendance_pct', style: Theme.of(context).textTheme.bodySmall),
        const SizedBox(height: 4),
        Text('Attendance Register & Leaves', style: Theme.of(context).textTheme.headlineMedium?.copyWith(fontWeight: FontWeight.w700)),
        const SizedBox(height: 4),
        Text('Weighted P/L/OD=1.0, H=0.5, A=0.0, E excluded. Corrections after submit require audit reason.', style: Theme.of(context).textTheme.bodyMedium),
        const SizedBox(height: 16),
        Card(
          child: Padding(
            padding: const EdgeInsets.all(14),
            child: Column(
              children: [
                for (final s in controller.campusStudents)
                  ListTile(
                    title: Text('${s.name} (${s.section})'),
                    subtitle: Text('Recent codes: ${s.attendanceHistory.take(8).join(" ")}'),
                    trailing: const StatusLabel(status: 'active', label: 'Tracked'),
                  ),
              ],
            ),
          ),
        ),
      ],
    );
  }
}
