import 'package:flutter/material.dart';
import '../models/school_models.dart';
import '../state/school_controller.dart';
import '../widgets/kpi_strip.dart';
import '../widgets/responsive_data_view.dart';
import '../widgets/status_label.dart';

class TimetableScreen extends StatelessWidget {
  const TimetableScreen({super.key, required this.controller});
  final SchoolController controller;

  @override
  Widget build(BuildContext context) {
    final rows = controller.campusTimetable;
    final subs = rows.where((r) => r.substitution).length;

    return SingleChildScrollView(
      padding: const EdgeInsets.all(20),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          KpiStrip(
            metrics: [
              KpiMetric(label: 'Scheduled Periods', value: '${rows.length}', note: 'Clash-free verified'),
              KpiMetric(label: 'Substitutions', value: '$subs', tone: subs > 0 ? StatusTone.warn : StatusTone.ok),
              KpiMetric(label: 'Campus', value: controller.activeCampus.code),
            ],
          ),
          const SizedBox(height: 16),
          ResponsiveDataView<TimetableSlot>(
            items: rows,
            searchHint: 'Search day, course, teacher, room...',
            searchMatcher: (r, q) =>
                r.day.toLowerCase().contains(q) ||
                r.course.toLowerCase().contains(q) ||
                r.teacher.toLowerCase().contains(q) ||
                r.section.toLowerCase().contains(q),
            columns: const [
              DataColumn(label: Text('Day')),
              DataColumn(label: Text('Period')),
              DataColumn(label: Text('Section')),
              DataColumn(label: Text('Course')),
              DataColumn(label: Text('Teacher')),
              DataColumn(label: Text('Room')),
              DataColumn(label: Text('Status')),
            ],
            rowCells: (r) => [
              DataCell(Text(r.day, style: const TextStyle(fontWeight: FontWeight.w600))),
              DataCell(Text(r.period)),
              DataCell(Text(r.section)),
              DataCell(Text(r.course)),
              DataCell(Text(r.teacher)),
              DataCell(Text(r.room)),
              DataCell(StatusLabel(label: r.substitution ? 'Substitution' : 'Regular', tone: r.substitution ? StatusTone.warn : StatusTone.ok)),
            ],
            cardBuilder: (_, r) => Card(
              child: ListTile(
                title: Text('${r.course} · Section ${r.section}', style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 14)),
                subtitle: Text('${r.day} · ${r.period} · ${r.teacher} · ${r.room}', style: const TextStyle(fontSize: 12)),
                trailing: StatusLabel(label: r.substitution ? 'Sub' : 'OK', tone: r.substitution ? StatusTone.warn : StatusTone.ok),
              ),
            ),
          ),
        ],
      ),
    );
  }
}
