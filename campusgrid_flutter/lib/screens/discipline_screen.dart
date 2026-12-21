import 'package:flutter/material.dart';
import '../models/school_models.dart';
import '../state/school_controller.dart';
import '../theme/campus_theme.dart';
import '../widgets/bar_chart_card.dart';
import '../widgets/kpi_strip.dart';
import '../widgets/responsive_data_view.dart';
import '../widgets/status_label.dart';

class DisciplineScreen extends StatelessWidget {
  const DisciplineScreen({super.key, required this.controller});
  final SchoolController controller;

  @override
  Widget build(BuildContext context) {
    final houses = controller.campusHouses;
    final records = controller.campusDiscipline;
    final students = controller.campusStudents;

    final houseTotals = houses.map((h) {
      final pts = students.where((s) => s.houseId == h.id).fold<int>(0, (a, b) => a + b.merits);
      return BarChartDatum(
        label: h.name,
        value: pts.toDouble(),
        displayValue: '$pts pts',
        color: CampusPalette.accentLight,
      );
    }).toList();

    return SingleChildScrollView(
      padding: const EdgeInsets.all(20),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          KpiStrip(
            metrics: [
              KpiMetric(label: 'Campus Houses', value: '${houses.length}'),
              KpiMetric(label: 'Total Records', value: '${records.length}'),
              KpiMetric(label: 'Merits Awarded', value: '${records.where((r) => r.kind == "merit").length}', tone: StatusTone.ok),
            ],
          ),
          const SizedBox(height: 16),
          BarChartCard(
            title: 'House Standings',
            subtitle: 'Live cumulative merits across campus houses',
            items: houseTotals,
            trailing: students.isNotEmpty
                ? FilledButton.tonalIcon(
                    onPressed: () {
                      final target = students.first;
                      controller.addMeritRecord(target.id, 'Leadership', 5, 'Recognized for peer mentoring');
                      ScaffoldMessenger.of(context).showSnackBar(
                        SnackBar(content: Text('Awarded +5 merit points to ${target.name}.')),
                      );
                    },
                    icon: const Icon(Icons.star_outline, size: 16),
                    label: const Text('Award +5 Merit'),
                  )
                : null,
          ),
          const SizedBox(height: 16),
          ResponsiveDataView<DisciplineRecord>(
            items: records,
            searchHint: 'Search student, category, note...',
            searchMatcher: (r, q) =>
                r.studentName.toLowerCase().contains(q) ||
                r.category.toLowerCase().contains(q) ||
                r.note.toLowerCase().contains(q),
            columns: const [
              DataColumn(label: Text('Student')),
              DataColumn(label: Text('Kind')),
              DataColumn(label: Text('Category')),
              DataColumn(label: Text('Points')),
              DataColumn(label: Text('Date')),
              DataColumn(label: Text('Status')),
            ],
            rowCells: (r) => [
              DataCell(Text(r.studentName, style: const TextStyle(fontWeight: FontWeight.w600))),
              DataCell(StatusLabel(label: r.kind, tone: r.kind == 'merit' ? StatusTone.ok : StatusTone.warn)),
              DataCell(Text(r.category)),
              DataCell(Text(r.points > 0 ? '+${r.points}' : '${r.points}')),
              DataCell(Text(r.date)),
              DataCell(StatusLabel(label: r.status, tone: StatusLabel.toneFor(r.status))),
            ],
            cardBuilder: (_, r) => Card(
              child: ListTile(
                title: Text('${r.studentName} · ${r.category}', style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 13)),
                subtitle: Text('${r.date} · ${r.note}', style: const TextStyle(fontSize: 12)),
                trailing: StatusLabel(label: r.points > 0 ? '+${r.points}' : '${r.points}', tone: r.kind == 'merit' ? StatusTone.ok : StatusTone.warn),
              ),
            ),
          ),
        ],
      ),
    );
  }
}
