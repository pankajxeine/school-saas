import 'package:flutter/material.dart';
import '../models/school_models.dart';
import '../state/school_controller.dart';
import '../widgets/kpi_strip.dart';
import '../widgets/responsive_data_view.dart';
import '../widgets/status_label.dart';

class InventoryScreen extends StatelessWidget {
  const InventoryScreen({super.key, required this.controller});
  final SchoolController controller;

  @override
  Widget build(BuildContext context) {
    final items = controller.campusInventory;
    final low = items.where((i) => i.onHand <= i.reorderAt).length;

    return SingleChildScrollView(
      padding: const EdgeInsets.all(20),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          KpiStrip(
            metrics: [
              KpiMetric(label: 'Tracked SKUs', value: '${items.length}'),
              KpiMetric(label: 'Below Reorder', value: '$low', tone: low > 0 ? StatusTone.danger : StatusTone.ok),
              KpiMetric(label: 'Healthy Stock', value: '${items.length - low}', tone: StatusTone.ok),
            ],
          ),
          const SizedBox(height: 16),
          ResponsiveDataView<InventoryItem>(
            items: items,
            searchHint: 'Search SKU, item name, category...',
            searchMatcher: (i, q) =>
                i.sku.toLowerCase().contains(q) ||
                i.name.toLowerCase().contains(q) ||
                i.category.toLowerCase().contains(q),
            columns: const [
              DataColumn(label: Text('SKU')),
              DataColumn(label: Text('Item')),
              DataColumn(label: Text('Category')),
              DataColumn(label: Text('On Hand')),
              DataColumn(label: Text('Reorder At')),
              DataColumn(label: Text('Status')),
            ],
            rowCells: (i) {
              final isLow = i.onHand <= i.reorderAt;
              return [
                DataCell(Text(i.sku, style: const TextStyle(fontWeight: FontWeight.w600))),
                DataCell(Text(i.name)),
                DataCell(Text(i.category)),
                DataCell(Text('${i.onHand} ${i.unit}')),
                DataCell(Text('${i.reorderAt} ${i.unit}')),
                DataCell(StatusLabel(label: isLow ? 'Reorder' : 'In Stock', tone: isLow ? StatusTone.danger : StatusTone.ok)),
              ];
            },
            cardBuilder: (_, i) {
              final isLow = i.onHand <= i.reorderAt;
              return Card(
                child: ListTile(
                  title: Text('${i.name} (${i.sku})', style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 13)),
                  subtitle: Text('${i.category} · On hand: ${i.onHand} ${i.unit} (reorder at ${i.reorderAt})', style: const TextStyle(fontSize: 12)),
                  trailing: StatusLabel(label: isLow ? 'Reorder' : 'OK', tone: isLow ? StatusTone.danger : StatusTone.ok),
                ),
              );
            },
          ),
        ],
      ),
    );
  }
}
