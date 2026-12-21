import 'package:flutter/material.dart';
import '../models/school_models.dart';
import '../state/school_controller.dart';
import '../widgets/kpi_strip.dart';
import '../widgets/responsive_data_view.dart';
import '../widgets/status_label.dart';

class AcademicsScreen extends StatelessWidget {
  const AcademicsScreen({super.key, required this.controller});
  final SchoolController controller;

  @override
  Widget build(BuildContext context) {
    final offerings = controller.campusOfferings;
    final avgScore = offerings.isEmpty ? 0.0 : offerings.fold<double>(0, (a, b) => a + b.avgScore) / offerings.length;
    final totalEnrolled = offerings.fold<int>(0, (a, b) => a + b.enrolled);

    return SingleChildScrollView(
      padding: const EdgeInsets.all(20),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          KpiStrip(
            metrics: [
              KpiMetric(label: controller.activeCampus.isHigherEd ? 'Credit Courses' : 'Active Subjects', value: '${offerings.length}', note: controller.activeCampus.term),
              KpiMetric(label: 'Total Seats Filled', value: '$totalEnrolled'),
              KpiMetric(label: 'Mean Score', value: '${avgScore.toStringAsFixed(1)}%', tone: avgScore >= 82 ? StatusTone.ok : StatusTone.info),
              KpiMetric(label: 'Campus Model', value: controller.activeCampus.type.toUpperCase()),
            ],
          ),
          const SizedBox(height: 16),
          ResponsiveDataView<OfferingRecord>(
            items: offerings,
            searchHint: 'Search code, title, instructor, room...',
            searchMatcher: (o, q) =>
                o.code.toLowerCase().contains(q) ||
                o.title.toLowerCase().contains(q) ||
                o.instructor.toLowerCase().contains(q) ||
                o.section.toLowerCase().contains(q),
            columns: const [
              DataColumn(label: Text('Code')),
              DataColumn(label: Text('Title')),
              DataColumn(label: Text('Section')),
              DataColumn(label: Text('Instructor')),
              DataColumn(label: Text('Room / Schedule')),
              DataColumn(label: Text('Avg Score')),
              DataColumn(label: Text('Status')),
            ],
            rowCells: (o) => [
              DataCell(Text(o.code, style: const TextStyle(fontWeight: FontWeight.w700))),
              DataCell(Text('${o.title}${o.credits > 0 ? " (${o.credits} cr)" : ""}')),
              DataCell(Text(o.section)),
              DataCell(Text(o.instructor)),
              DataCell(Text('${o.room} · ${o.schedule}')),
              DataCell(Text('${o.avgScore.toStringAsFixed(1)}%')),
              DataCell(StatusLabel(label: o.status, tone: StatusLabel.toneFor(o.status))),
            ],
            cardBuilder: (_, o) => Card(
              child: Padding(
                padding: const EdgeInsets.all(14),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        Expanded(child: Text('${o.code} — ${o.title}', style: const TextStyle(fontWeight: FontWeight.w700))),
                        StatusLabel(label: o.status, tone: StatusLabel.toneFor(o.status)),
                      ],
                    ),
                    const SizedBox(height: 6),
                    Text('Section ${o.section} · ${o.instructor} · ${o.room}', style: const TextStyle(fontSize: 12)),
                    const SizedBox(height: 4),
                    Text('${o.schedule} · ${o.enrolled} enrolled · Avg ${o.avgScore.toStringAsFixed(1)}%', style: const TextStyle(fontSize: 12)),
                  ],
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }
}
