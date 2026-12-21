import 'package:flutter/material.dart';
import '../domain/school_rules.dart';
import '../state/school_controller.dart';
import '../widgets/kpi_strip.dart';
import '../widgets/status_label.dart';

class CanteenScreen extends StatefulWidget {
  const CanteenScreen({super.key, required this.controller});
  final SchoolController controller;

  @override
  State<CanteenScreen> createState() => _CanteenScreenState();
}

class _CanteenScreenState extends State<CanteenScreen> {
  String? _patronId;

  @override
  Widget build(BuildContext context) {
    final ctrl = widget.controller;
    final theme = Theme.of(context);
    final students = ctrl.campusStudents;
    if (students.isEmpty) return const Center(child: Text('No students loaded.'));

    final selectedStu = students.firstWhere(
      (s) => s.id == _patronId,
      orElse: () => students.first,
    );
    final wallet = ctrl.walletForStudent(selectedStu.id);
    final menu = ctrl.campusCanteenMenu;
    final orders = ctrl.campusCanteenOrders;

    return SingleChildScrollView(
      padding: const EdgeInsets.all(20),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          KpiStrip(
            metrics: [
              KpiMetric(label: 'Menu Items', value: '${menu.length}'),
              KpiMetric(
                label: 'Patron Wallet',
                value: wallet != null ? '\$${wallet.balance.toStringAsFixed(2)}' : 'N/A',
                note: wallet != null ? 'Daily cap \$${wallet.dailyLimit.toStringAsFixed(0)}' : 'No wallet',
                tone: StatusTone.ok,
              ),
              KpiMetric(
                label: 'Allergen Guard',
                value: selectedStu.hasAnaphylaxis ? 'HARD BLOCK' : (selectedStu.allergens.isEmpty ? 'CLEAR' : 'WARN'),
                tone: selectedStu.hasAnaphylaxis ? StatusTone.danger : (selectedStu.allergens.isEmpty ? StatusTone.ok : StatusTone.warn),
              ),
              KpiMetric(label: 'Orders Today', value: '${orders.length}'),
            ],
          ),
          const SizedBox(height: 16),
          Card(
            child: Padding(
              padding: const EdgeInsets.all(14),
              child: Wrap(
                spacing: 14,
                runSpacing: 10,
                crossAxisAlignment: WrapCrossAlignment.center,
                alignment: WrapAlignment.spaceBetween,
                children: [
                  Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      const Text('Patron Student: ', style: TextStyle(fontWeight: FontWeight.w700)),
                      const SizedBox(width: 8),
                      DropdownButton<String>(
                        value: selectedStu.id,
                        items: students
                            .map((s) => DropdownMenuItem(value: s.id, child: Text('${s.name}${s.hasAnaphylaxis ? " (ANAPHYLAXIS)" : ""}')))
                            .toList(),
                        onChanged: (v) => setState(() => _patronId = v),
                      ),
                    ],
                  ),
                  if (wallet != null)
                    OutlinedButton.icon(
                      onPressed: () => ctrl.topUpWallet(selectedStu.id, 20),
                      icon: const Icon(Icons.add_card_outlined, size: 18),
                      label: const Text('Top Up +\$20'),
                    ),
                ],
              ),
            ),
          ),
          const SizedBox(height: 16),
          Wrap(
            spacing: 12,
            runSpacing: 12,
            children: menu.map((item) {
              final conflict = SchoolRules.checkAllergenConflict(item.allergens, selectedStu.allergens);
              return SizedBox(
                width: 280,
                child: Card(
                  child: Padding(
                    padding: const EdgeInsets.all(14),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          children: [
                            Expanded(child: Text(item.name, style: const TextStyle(fontWeight: FontWeight.w700))),
                            Text('\$${item.price.toStringAsFixed(2)}', style: const TextStyle(fontWeight: FontWeight.w700)),
                          ],
                        ),
                        const SizedBox(height: 4),
                        Text('${item.category} · ${item.calories} kcal', style: theme.textTheme.bodySmall),
                        const SizedBox(height: 6),
                        Text(
                          item.allergens.isEmpty ? 'Allergens: None' : 'Allergens: ${item.allergens.join(", ")}',
                          style: const TextStyle(fontSize: 12),
                        ),
                        const SizedBox(height: 8),
                        Row(
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: [
                            StatusLabel(
                              label: conflict.blocked
                                  ? 'HARD BLOCKED'
                                  : (conflict.requiresOverride ? 'Warning' : 'Safe'),
                              tone: conflict.blocked
                                  ? StatusTone.danger
                                  : (conflict.requiresOverride ? StatusTone.warn : StatusTone.ok),
                            ),
                            FilledButton.tonal(
                              onPressed: () {
                                final msg = ctrl.placeCanteenOrder(selectedStu.id, item.id);
                                ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(msg)));
                              },
                              child: const Text('Order'),
                            ),
                          ],
                        ),
                      ],
                    ),
                  ),
                ),
              );
            }).toList(),
          ),
          const SizedBox(height: 16),
          Card(
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text('Recent Canteen Orders', style: theme.textTheme.titleSmall?.copyWith(fontWeight: FontWeight.w700)),
                  const SizedBox(height: 8),
                  ...orders.map((o) => ListTile(
                        dense: true,
                        contentPadding: EdgeInsets.zero,
                        title: Text('${o.studentName} — ${o.itemName}', style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 13)),
                        subtitle: Text('${o.channel} · ${o.orderedAt}${o.note.isNotEmpty ? " · ${o.note}" : ""}', style: const TextStyle(fontSize: 12)),
                        trailing: StatusLabel(label: o.status, tone: StatusLabel.toneFor(o.status)),
                      )),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}
