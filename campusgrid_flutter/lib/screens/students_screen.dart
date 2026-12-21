import 'package:flutter/material.dart';
import '../domain/school_rules.dart';
import '../models/school_models.dart';
import '../state/school_controller.dart';
import '../widgets/action_dialogs.dart';
import '../widgets/kpi_strip.dart';
import '../widgets/responsive_data_view.dart';
import '../widgets/status_label.dart';

class StudentsScreen extends StatelessWidget {
  const StudentsScreen({super.key, required this.controller});
  final SchoolController controller;

  @override
  Widget build(BuildContext context) {
    final students = controller.campusStudents;
    final lowAtt = students.where((s) => SchoolRules.isLowAttendance(SchoolRules.calcAttendancePct(s.attendanceHistory) ?? 100, threshold: controller.activeCampus.attendanceThreshold)).length;
    final anaphylaxis = students.where((s) => s.hasAnaphylaxis).length;
    final avgMerit = students.isEmpty ? 0 : (students.fold<int>(0, (a, b) => a + b.merits) / students.length).round();

    return SingleChildScrollView(
      padding: const EdgeInsets.all(20),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          KpiStrip(
            metrics: [
              KpiMetric(label: 'Campus Roster', value: '${students.length}', note: '${controller.activeCampus.code} loaded'),
              KpiMetric(label: 'Low Attendance', value: '$lowAtt', note: 'Below ${controller.activeCampus.attendanceThreshold.toInt()}%', tone: lowAtt > 0 ? StatusTone.warn : StatusTone.ok),
              KpiMetric(label: 'Anaphylaxis Profiles', value: '$anaphylaxis', note: 'Hard-blocked in canteen', tone: anaphylaxis > 0 ? StatusTone.danger : StatusTone.ok),
              KpiMetric(label: 'Avg House Merits', value: '$avgMerit', note: 'Term standing', tone: StatusTone.info),
            ],
          ),
          const SizedBox(height: 16),
          ResponsiveDataView<StudentRecord>(
            items: students,
            searchHint: 'Search student name, admission no, guardian...',
            searchMatcher: (s, q) =>
                s.name.toLowerCase().contains(q) ||
                s.admissionNo.toLowerCase().contains(q) ||
                s.guardianName.toLowerCase().contains(q) ||
                s.section.toLowerCase().contains(q),
            onRowTap: (s) => ActionDialogs.showStudentProfile(context, controller, s),
            columns: const [
              DataColumn(label: Text('Student')),
              DataColumn(label: Text('Program / Section')),
              DataColumn(label: Text('Attendance')),
              DataColumn(label: Text('Standing')),
              DataColumn(label: Text('Allergy Profile')),
              DataColumn(label: Text('Guardian')),
              DataColumn(label: Text('Action')),
            ],
            rowCells: (s) {
              final att = SchoolRules.calcAttendancePct(s.attendanceHistory) ?? 100.0;
              final attTone = att < controller.activeCampus.attendanceThreshold ? StatusTone.danger : StatusTone.ok;
              return [
                DataCell(Column(
                  mainAxisAlignment: MainAxisAlignment.center,
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(s.name, style: const TextStyle(fontWeight: FontWeight.w600)),
                    Text(s.admissionNo, style: TextStyle(fontSize: 11, color: Theme.of(context).colorScheme.onSurface.withValues(alpha: 0.6))),
                  ],
                )),
                DataCell(Text('${s.gradeOrProgram} · ${s.section}')),
                DataCell(StatusLabel(label: '${att.toStringAsFixed(1)}%', tone: attTone)),
                DataCell(Text(s.cgpa > 0 ? '${s.cgpa.toStringAsFixed(2)} GPA' : '${s.gpaOrPct.toStringAsFixed(1)}%')),
                DataCell(
                  s.allergens.isEmpty
                      ? const StatusLabel(label: 'None', tone: StatusTone.neutral)
                      : StatusLabel(
                          label: s.allergens.map((a) => a.allergen).join(', '),
                          tone: s.hasAnaphylaxis ? StatusTone.danger : StatusTone.warn,
                        ),
                ),
                DataCell(Text(s.guardianName)),
                DataCell(TextButton(
                  onPressed: () => ActionDialogs.showStudentProfile(context, controller, s),
                  child: const Text('Inspect'),
                )),
              ];
            },
            cardBuilder: (ctx, s) {
              final att = SchoolRules.calcAttendancePct(s.attendanceHistory) ?? 100.0;
              return Card(
                child: InkWell(
                  borderRadius: BorderRadius.circular(8),
                  onTap: () => ActionDialogs.showStudentProfile(ctx, controller, s),
                  child: Padding(
                    padding: const EdgeInsets.all(14),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          children: [
                            Expanded(
                              child: Text('${s.name} · ${s.admissionNo}', style: const TextStyle(fontWeight: FontWeight.w700)),
                            ),
                            StatusLabel(
                              label: '${att.toStringAsFixed(1)}%',
                              tone: att < controller.activeCampus.attendanceThreshold ? StatusTone.danger : StatusTone.ok,
                            ),
                          ],
                        ),
                        const SizedBox(height: 6),
                        Text('${s.gradeOrProgram} (${s.section}) · Guardian: ${s.guardianName}', style: const TextStyle(fontSize: 12)),
                        const SizedBox(height: 6),
                        Wrap(
                          spacing: 12,
                          runSpacing: 6,
                          children: [
                            Text(s.cgpa > 0 ? '${s.cgpa.toStringAsFixed(2)} CGPA' : '${s.gpaOrPct.toStringAsFixed(1)}%', style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w600)),
                            if (s.allergens.isNotEmpty)
                              StatusLabel(
                                label: s.hasAnaphylaxis ? 'ANAPHYLAXIS: ${s.allergens.first.allergen}' : s.allergens.first.allergen,
                                tone: s.hasAnaphylaxis ? StatusTone.danger : StatusTone.warn,
                              ),
                          ],
                        ),
                      ],
                    ),
                  ),
                ),
              );
            },
          ),
        ],
      ),
    );
  }
}
