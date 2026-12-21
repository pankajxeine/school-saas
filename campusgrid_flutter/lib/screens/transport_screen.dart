import 'package:flutter/material.dart';
import '../models/school_models.dart';
import '../state/school_controller.dart';
import '../widgets/kpi_strip.dart';
import '../widgets/responsive_data_view.dart';
import '../widgets/status_label.dart';

class TransportScreen extends StatelessWidget {
  const TransportScreen({super.key, required this.controller});
  final SchoolController controller;

  @override
  Widget build(BuildContext context) {
    final fleet = controller.campusVehicles;
    final expiring = fleet.where((v) => v.daysToInsuranceExpiry <= 30).length;
    final totalSeats = fleet.fold<int>(0, (a, b) => a + b.capacity);
    final usedSeats = fleet.fold<int>(0, (a, b) => a + b.assigned);

    return SingleChildScrollView(
      padding: const EdgeInsets.all(20),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          KpiStrip(
            metrics: [
              KpiMetric(label: 'Fleet Vehicles', value: '${fleet.length}'),
              KpiMetric(label: 'Seat Utilization', value: '$usedSeats/$totalSeats', tone: StatusTone.info),
              KpiMetric(label: 'Expiring <=30d', value: '$expiring', tone: expiring > 0 ? StatusTone.danger : StatusTone.ok),
            ],
          ),
          const SizedBox(height: 16),
          ResponsiveDataView<VehicleRecord>(
            items: fleet,
            searchHint: 'Search reg no, route, driver...',
            searchMatcher: (v, q) =>
                v.regNo.toLowerCase().contains(q) ||
                v.route.toLowerCase().contains(q) ||
                v.driver.toLowerCase().contains(q),
            columns: const [
              DataColumn(label: Text('Reg No')),
              DataColumn(label: Text('Route')),
              DataColumn(label: Text('Driver')),
              DataColumn(label: Text('Occupancy')),
              DataColumn(label: Text('Insurance Due')),
              DataColumn(label: Text('Status')),
            ],
            rowCells: (v) {
              final d = v.daysToInsuranceExpiry;
              return [
                DataCell(Text(v.regNo, style: const TextStyle(fontWeight: FontWeight.w700))),
                DataCell(Text(v.route)),
                DataCell(Text(v.driver)),
                DataCell(Text('${v.assigned}/${v.capacity}')),
                DataCell(StatusLabel(
                  label: '${v.insuranceDue} (${d}d)',
                  tone: d <= 14 ? StatusTone.danger : (d <= 30 ? StatusTone.warn : StatusTone.ok),
                )),
                DataCell(StatusLabel(label: v.status, tone: StatusLabel.toneFor(v.status))),
              ];
            },
            cardBuilder: (_, v) {
              final d = v.daysToInsuranceExpiry;
              return Card(
                child: Padding(
                  padding: const EdgeInsets.all(14),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        children: [
                          Expanded(child: Text('${v.regNo} · ${v.route}', style: const TextStyle(fontWeight: FontWeight.w700))),
                          StatusLabel(label: v.status, tone: StatusLabel.toneFor(v.status)),
                        ],
                      ),
                      const SizedBox(height: 6),
                      Text('Driver: ${v.driver} · Seats: ${v.assigned}/${v.capacity} · Last stop: ${v.lastStop}', style: const TextStyle(fontSize: 12)),
                      const SizedBox(height: 6),
                      StatusLabel(
                        label: 'Insurance due ${v.insuranceDue} (${d}d)',
                        tone: d <= 14 ? StatusTone.danger : (d <= 30 ? StatusTone.warn : StatusTone.ok),
                      ),
                    ],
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
