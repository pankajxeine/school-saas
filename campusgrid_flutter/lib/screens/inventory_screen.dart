import 'package:flutter/material.dart';
import '../state/school_controller.dart';
import '../widgets/kpi_strip.dart';
import '../widgets/status_label.dart';

class InventoryScreen extends StatelessWidget {
  const InventoryScreen({super.key, required this.controller});
  final SchoolController controller;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text('inventory.item · inventory.purchase_order · inventory.stock_transaction', style: Theme.of(context).textTheme.bodySmall),
        const SizedBox(height: 4),
        Text('Inventory & Asset Management', style: Theme.of(context).textTheme.headlineMedium?.copyWith(fontWeight: FontWeight.w700)),
        const SizedBox(height: 4),
        Text('Consumables reorder alerts, purchase orders, and append-only stock transactions.', style: Theme.of(context).textTheme.bodyMedium),
        const SizedBox(height: 16),
        const Card(
          child: Padding(
            padding: EdgeInsets.all(16),
            child: Text('Tracks lab glassware, IT hardware, clinic supplies, reorder points, and asset maintenance schedules.'),
          ),
        ),
      ],
    );
  }
}
