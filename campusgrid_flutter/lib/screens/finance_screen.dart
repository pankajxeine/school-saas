import 'package:flutter/material.dart';
import '../domain/school_rules.dart';
import '../models/school_models.dart';
import '../state/school_controller.dart';
import '../widgets/kpi_strip.dart';
import '../widgets/responsive_data_view.dart';
import '../widgets/status_label.dart';

class FinanceScreen extends StatelessWidget {
  const FinanceScreen({super.key, required this.controller});
  final SchoolController controller;

  @override
  Widget build(BuildContext context) {
    final invoices = controller.campusInvoices;
    final expenses = controller.campusExpenses;
    final billed = invoices.fold<double>(0, (a, b) => a + b.totalAmount);
    final paid = invoices.fold<double>(0, (a, b) => a + b.paidAmount);
    final overdue = invoices.where((i) => SchoolRules.deriveInvoiceStatus(i, SchoolController.todayIso) == 'overdue').length;
    final expTotal = expenses.fold<double>(0, (a, b) => a + b.amount);

    return SingleChildScrollView(
      padding: const EdgeInsets.all(20),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          KpiStrip(
            metrics: [
              KpiMetric(label: 'Total Billed', value: '\$${billed.toStringAsFixed(0)}'),
              KpiMetric(label: 'Collected', value: '\$${paid.toStringAsFixed(0)}', tone: StatusTone.ok),
              KpiMetric(label: 'Overdue Invoices', value: '$overdue', tone: overdue > 0 ? StatusTone.danger : StatusTone.ok),
              KpiMetric(label: 'Campus Expenses', value: '\$${expTotal.toStringAsFixed(0)}', tone: StatusTone.warn),
            ],
          ),
          const SizedBox(height: 16),
          ResponsiveDataView<FeeInvoice>(
            items: invoices,
            searchHint: 'Search invoice no, student, item...',
            searchMatcher: (i, q) =>
                i.number.toLowerCase().contains(q) ||
                i.studentName.toLowerCase().contains(q) ||
                i.item.toLowerCase().contains(q),
            columns: const [
              DataColumn(label: Text('Invoice #')),
              DataColumn(label: Text('Student')),
              DataColumn(label: Text('Item')),
              DataColumn(label: Text('Total')),
              DataColumn(label: Text('Paid')),
              DataColumn(label: Text('Due Date')),
              DataColumn(label: Text('Status')),
              DataColumn(label: Text('Action')),
            ],
            rowCells: (inv) {
              final st = SchoolRules.deriveInvoiceStatus(inv, SchoolController.todayIso);
              final bal = (inv.totalAmount - inv.paidAmount).clamp(0, double.infinity).toDouble();
              return [
                DataCell(Text(inv.number, style: const TextStyle(fontWeight: FontWeight.w700))),
                DataCell(Text(inv.studentName)),
                DataCell(Text(inv.item)),
                DataCell(Text('\$${inv.totalAmount.toStringAsFixed(2)}')),
                DataCell(Text('\$${inv.paidAmount.toStringAsFixed(2)}')),
                DataCell(Text(inv.dueOn)),
                DataCell(StatusLabel(label: st, tone: StatusLabel.toneFor(st))),
                DataCell(
                  bal > 0
                      ? FilledButton.tonal(
                          onPressed: () => controller.recordInvoicePayment(inv.id, bal),
                          child: const Text('Mark Paid'),
                        )
                      : const Text('Settled'),
                ),
              ];
            },
            cardBuilder: (_, inv) {
              final st = SchoolRules.deriveInvoiceStatus(inv, SchoolController.todayIso);
              final bal = (inv.totalAmount - inv.paidAmount).clamp(0, double.infinity).toDouble();
              return Card(
                child: Padding(
                  padding: const EdgeInsets.all(14),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        children: [
                          Expanded(child: Text('${inv.number} · ${inv.studentName}', style: const TextStyle(fontWeight: FontWeight.w700))),
                          StatusLabel(label: st, tone: StatusLabel.toneFor(st)),
                        ],
                      ),
                      const SizedBox(height: 6),
                      Text('${inv.item} · Paid \$${inv.paidAmount.toStringAsFixed(2)} of \$${inv.totalAmount.toStringAsFixed(2)} · Due ${inv.dueOn}', style: const TextStyle(fontSize: 12)),
                      if (bal > 0) ...[
                        const SizedBox(height: 8),
                        FilledButton.tonal(
                          onPressed: () => controller.recordInvoicePayment(inv.id, bal),
                          child: Text('Record Payment (\$${bal.toStringAsFixed(2)})'),
                        ),
                      ],
                    ],
                  ),
                ),
              );
            },
          ),
          const SizedBox(height: 16),
          Card(
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text('Campus Expenses', style: Theme.of(context).textTheme.titleSmall?.copyWith(fontWeight: FontWeight.w700)),
                  const SizedBox(height: 8),
                  ...expenses.map((e) => ListTile(
                        dense: true,
                        contentPadding: EdgeInsets.zero,
                        title: Text('${e.ref} · ${e.vendor}', style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 13)),
                        subtitle: Text('${e.category} · ${e.date}', style: const TextStyle(fontSize: 12)),
                        trailing: Text('\$${e.amount.toStringAsFixed(2)}', style: const TextStyle(fontWeight: FontWeight.w700)),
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
