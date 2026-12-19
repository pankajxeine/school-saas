import 'package:flutter/material.dart';
import '../state/school_controller.dart';
import '../widgets/kpi_strip.dart';
import '../widgets/status_label.dart';

class LibraryScreen extends StatelessWidget {
  const LibraryScreen({super.key, required this.controller});
  final SchoolController controller;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text('library.book · library.book_copy · library.loan · library.fn_loan_fine', style: Theme.of(context).textTheme.bodySmall),
        const SizedBox(height: 4),
        Text('Library Catalog & Circulation', style: Theme.of(context).textTheme.headlineMedium?.copyWith(fontWeight: FontWeight.w700)),
        const SizedBox(height: 4),
        Text('Issue/return barcoded book copies with automatic overdue fine calculation.', style: Theme.of(context).textTheme.bodyMedium),
        const SizedBox(height: 16),
        Card(
          child: Padding(
            padding: const EdgeInsets.all(12),
            child: Column(
              children: [
                for (final l in controller.loans)
                  ListTile(
                    title: Text('${l.title} · ${l.borrower}'),
                    subtitle: Text('Due ${l.dueOn}'),
                    trailing: l.returnedOn != null
                        ? const StatusLabel(status: 'active', label: 'Returned')
                        : OutlinedButton(onPressed: () => controller.returnLoan(l.id), child: const Text('Return')),
                  ),
              ],
            ),
          ),
        ),
      ],
    );
  }
}
