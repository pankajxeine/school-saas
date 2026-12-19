import 'package:flutter/material.dart';
import '../domain/school_rules.dart';
import '../models/school_models.dart';
import '../state/school_controller.dart';
import '../widgets/responsive_data_view.dart';
import '../widgets/status_label.dart';

class StudentsScreen extends StatelessWidget {
  const StudentsScreen({super.key, required this.controller});
  final SchoolController controller;

  @override
  Widget build(BuildContext context) {
    final rows = controller.campusStudents;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text('sis.student · people.person · people.guardian', style: Theme.of(context).textTheme.bodySmall),
        const SizedBox(height: 4),
        Text('Students & Guardians (SIS)', style: Theme.of(context).textTheme.headlineMedium?.copyWith(fontWeight: FontWeight.w700)),
        const SizedBox(height: 14),
        ResponsiveDataView<Student>(
          items: rows,
          columns: const [
            DataColumn(label: Text('Student')),
            DataColumn(label: Text('Program / Section')),
            DataColumn(label: Text('Guardian')),
            DataColumn(label: Text('Attendance')),
          ],
          rowBuilder: (s) {
            final pct = SchoolRules.calcAttendancePct(s.attendanceHistory) ?? 0;
            return DataRow(cells: [
              DataCell(Text('${s.name} (${s.admissionNo})')),
              DataCell(Text('${s.gradeOrProgram} · ${s.section}')),
              DataCell(Text(s.guardianName)),
              DataCell(StatusLabel(status: pct < 75 ? 'overdue' : 'active', label: '${pct.toStringAsFixed(1)}%')),
            ]);
          },
          cardBuilder: (s) => Card(
            child: Padding(
              padding: const EdgeInsets.all(14),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(s.name, style: const TextStyle(fontWeight: FontWeight.w700)),
                  Text('${s.admissionNo} · ${s.gradeOrProgram} · ${s.section}'),
                  const SizedBox(height: 6),
                  Text('Guardian: ${s.guardianName} (${s.guardianPhone})'),
                ],
              ),
            ),
          ),
        ),
      ],
    );
  }
}
