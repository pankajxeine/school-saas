import 'package:flutter/material.dart';
import '../state/school_controller.dart';
import '../widgets/kpi_strip.dart';
import '../widgets/status_label.dart';

class TransportScreen extends StatelessWidget {
  const TransportScreen({super.key, required this.controller});
  final SchoolController controller;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text('transport.vehicle · transport.route · transport.trip_log', style: Theme.of(context).textTheme.bodySmall),
        const SizedBox(height: 4),
        Text('Transport Fleet & Routes', style: Theme.of(context).textTheme.headlineMedium?.copyWith(fontWeight: FontWeight.w700)),
        const SizedBox(height: 4),
        Text('Track school bus seat capacities, insurance/fitness expiry dates, and stop check-ins.', style: Theme.of(context).textTheme.bodyMedium),
        const SizedBox(height: 16),
        Card(
          child: Padding(
            padding: const EdgeInsets.all(12),
            child: Column(
              children: [
                for (final v in controller.vehicles)
                  ListTile(
                    title: Text('${v.regNo} · ${v.route}'),
                    subtitle: Text('Driver: ${v.driver} · Seats ${v.assigned}/${v.capacity} · Insurance ${v.insuranceDue}'),
                    trailing: StatusLabel(status: v.status),
                  ),
              ],
            ),
          ),
        ),
      ],
    );
  }
}
