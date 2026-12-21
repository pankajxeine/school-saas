import 'package:flutter/material.dart';
import '../domain/school_rules.dart';
import '../models/school_models.dart';
import '../state/school_controller.dart';
import '../widgets/kpi_strip.dart';
import '../widgets/responsive_data_view.dart';
import '../widgets/status_label.dart';

class HealthScreen extends StatelessWidget {
  const HealthScreen({super.key, required this.controller});
  final SchoolController controller;

  @override
  Widget build(BuildContext context) {
    final visits = controller.campusClinicVisits;
    final severe = visits.where((v) => v.severeFlag).length;

    return SingleChildScrollView(
      padding: const EdgeInsets.all(20),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          KpiStrip(
            metrics: [
              KpiMetric(label: 'Clinic Visits', value: '${visits.length}'),
              KpiMetric(label: 'Severe Flags', value: '$severe', tone: severe > 0 ? StatusTone.danger : StatusTone.ok),
            ],
          ),
          const SizedBox(height: 16),
          ResponsiveDataView<ClinicVisit>(
            items: visits,
            searchHint: 'Search student, complaint, action...',
            searchMatcher: (v, q) =>
                v.studentName.toLowerCase().contains(q) ||
                v.complaint.toLowerCase().contains(q),
            columns: const [
              DataColumn(label: Text('Student')),
              DataColumn(label: Text('Date')),
              DataColumn(label: Text('Complaint')),
              DataColumn(label: Text('Action Taken')),
              DataColumn(label: Text('BMI')),
              DataColumn(label: Text('Severity')),
            ],
            rowCells: (v) {
              final bmi = SchoolRules.calcBmi(v.weightKg, v.heightCm);
              return [
                DataCell(Text(v.studentName, style: const TextStyle(fontWeight: FontWeight.w600))),
                DataCell(Text(v.date)),
                DataCell(Text(v.complaint)),
                DataCell(Text(v.action)),
                DataCell(Text(bmi != null ? bmi.toStringAsFixed(1) : '—')),
                DataCell(StatusLabel(label: v.severeFlag ? 'Severe' : 'Routine', tone: v.severeFlag ? StatusTone.danger : StatusTone.ok)),
              ];
            },
            cardBuilder: (_, v) {
              final bmi = SchoolRules.calcBmi(v.weightKg, v.heightCm);
              return Card(
                child: ListTile(
                  title: Text('${v.studentName} · ${v.complaint}', style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 13)),
                  subtitle: Text('${v.date} · ${v.action} · BMI ${bmi?.toStringAsFixed(1) ?? "—"}', style: const TextStyle(fontSize: 12)),
                  trailing: StatusLabel(label: v.severeFlag ? 'Severe' : 'OK', tone: v.severeFlag ? StatusTone.danger : StatusTone.ok),
                ),
              );
            },
          ),
        ],
      ),
    );
  }
}
