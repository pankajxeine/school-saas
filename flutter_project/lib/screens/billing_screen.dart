import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../state/workspace_controller.dart';

class BillingScreen extends StatefulWidget {
  const BillingScreen({super.key});
  @override
  State<BillingScreen> createState() => _BillingScreenState();
}

class _BillingScreenState extends State<BillingScreen> {
  double _seats = 60;

  @override
  Widget build(BuildContext context) {
    final tenant = context.watch<WorkspaceController>().activeTenant;
    final estimate = (_seats * 49).round() + 1200;
    return SingleChildScrollView(
      padding: const EdgeInsets.all(24),
      child: Card(
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text('Billing · ${tenant.name}', style: const TextStyle(fontSize: 20, fontWeight: FontWeight.w700)),
              const SizedBox(height: 16),
              Text('Licensed Seats: ${_seats.round()}'),
              Slider(value: _seats, min: 10, max: 250, onChanged: (v) => setState(() => _seats = v)),
              const SizedBox(height: 12),
              Text('Estimated Monthly: \$$estimate/mo', style: const TextStyle(fontSize: 24, fontWeight: FontWeight.w700)),
            ],
          ),
        ),
      ),
    );
  }
}
