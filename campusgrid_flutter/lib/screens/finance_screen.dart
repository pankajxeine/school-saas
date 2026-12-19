import 'package:flutter/material.dart';
import '../state/school_controller.dart';
import '../widgets/kpi_strip.dart';
import '../widgets/status_label.dart';

class FinanceScreen extends StatelessWidget {
  const FinanceScreen({super.key, required this.controller});
  final SchoolController controller;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text('finance.invoice · finance.payment_allocation · finance.expense', style: Theme.of(context).textTheme.bodySmall),
        const SizedBox(height: 4),
        Text('Fee & Finance Management', style: Theme.of(context).textTheme.headlineMedium?.copyWith(fontWeight: FontWeight.w700)),
        const SizedBox(height: 4),
        Text('Invoices derive paid, partially_paid, overdue, and issued automatically.', style: Theme.of(context).textTheme.bodyMedium),
        const SizedBox(height: 16),
        Card(
          child: Padding(
            padding: const EdgeInsets.all(12),
            child: Column(
              children: [
                for (final inv in controller.campusInvoices)
                  ListTile(
                    title: Text('${inv.studentName} · ${inv.number}'),
                    subtitle: Text('${inv.item} · Paid \$${inv.paidAmount.toStringAsFixed(2)} / \$${inv.totalAmount.toStringAsFixed(2)}'),
                    trailing: inv.paidAmount < inv.totalAmount
                        ? FilledButton(
                            onPressed: () => controller.recordPayment(inv.id, inv.totalAmount - inv.paidAmount),
                            child: const Text('Pay Balance'),
                          )
                        : const StatusLabel(status: 'paid'),
                  ),
              ],
            ),
          ),
        ),
      ],
    );
  }
}
