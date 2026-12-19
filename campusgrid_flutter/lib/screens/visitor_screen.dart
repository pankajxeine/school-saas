import 'package:flutter/material.dart';
import '../state/school_controller.dart';
import '../widgets/kpi_strip.dart';
import '../widgets/status_label.dart';

class VisitorScreen extends StatelessWidget {
  const VisitorScreen({super.key, required this.controller});
  final SchoolController controller;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text('visitor.v_on_campus_now · visitor.watchlist · visitor.gate_pass', style: Theme.of(context).textTheme.bodySmall),
        const SizedBox(height: 4),
        Text('Visitors, Watchlist & Gate Passes', style: Theme.of(context).textTheme.headlineMedium?.copyWith(fontWeight: FontWeight.w700)),
        const SizedBox(height: 4),
        Text('Live check-in board with watchlist alerts and guardian-approved early exit passes.', style: Theme.of(context).textTheme.bodyMedium),
        const SizedBox(height: 16),
        const Card(
          child: Padding(
            padding: EdgeInsets.all(16),
            child: Text('Supports pre-registration, deny_entry/notify_security watchlist checks, and early dismissal approvals.'),
          ),
        ),
      ],
    );
  }
}
