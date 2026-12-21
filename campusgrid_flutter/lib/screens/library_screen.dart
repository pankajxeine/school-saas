import 'package:flutter/material.dart';
import '../domain/school_rules.dart';
import '../models/school_models.dart';
import '../state/school_controller.dart';
import '../widgets/kpi_strip.dart';
import '../widgets/responsive_data_view.dart';
import '../widgets/status_label.dart';

class LibraryScreen extends StatelessWidget {
  const LibraryScreen({super.key, required this.controller});
  final SchoolController controller;

  @override
  Widget build(BuildContext context) {
    final books = controller.campusBooks;
    final loans = controller.campusLoans;
    final activeLoans = loans.where((l) => !l.isReturned).toList();
    final totalFines = activeLoans.fold<double>(
      0,
      (a, l) => a + SchoolRules.calcLibraryFine(l.dueOn, SchoolController.todayIso, l.finePerDay),
    );

    return SingleChildScrollView(
      padding: const EdgeInsets.all(20),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          KpiStrip(
            metrics: [
              KpiMetric(label: 'Catalog Titles', value: '${books.length}'),
              KpiMetric(label: 'Available Copies', value: '${books.fold<int>(0, (a, b) => a + b.available)}', tone: StatusTone.ok),
              KpiMetric(label: 'Active Loans', value: '${activeLoans.length}', tone: StatusTone.info),
              KpiMetric(label: 'Accrued Fines', value: '\$${totalFines.toStringAsFixed(2)}', tone: totalFines > 0 ? StatusTone.danger : StatusTone.ok),
            ],
          ),
          const SizedBox(height: 16),
          ResponsiveDataView<LibraryBook>(
            items: books,
            searchHint: 'Search title, author, ISBN, category...',
            searchMatcher: (b, q) =>
                b.title.toLowerCase().contains(q) ||
                b.author.toLowerCase().contains(q) ||
                b.isbn.toLowerCase().contains(q),
            columns: const [
              DataColumn(label: Text('ISBN')),
              DataColumn(label: Text('Title')),
              DataColumn(label: Text('Author')),
              DataColumn(label: Text('Category')),
              DataColumn(label: Text('Stock')),
              DataColumn(label: Text('Issue')),
            ],
            rowCells: (b) => [
              DataCell(Text(b.isbn, style: const TextStyle(fontSize: 12))),
              DataCell(Text(b.title, style: const TextStyle(fontWeight: FontWeight.w600))),
              DataCell(Text(b.author)),
              DataCell(Text(b.category)),
              DataCell(Text('${b.available}/${b.totalCopies}')),
              DataCell(
                b.available > 0 && controller.campusStudents.isNotEmpty
                    ? TextButton(
                        onPressed: () {
                          controller.issueBookLoan(b.id, controller.currentStudent.id);
                          ScaffoldMessenger.of(context).showSnackBar(
                            SnackBar(content: Text('Issued "${b.title}" to ${controller.currentStudent.name}.')),
                          );
                        },
                        child: const Text('Issue Copy'),
                      )
                    : const StatusLabel(label: 'Unavailable', tone: StatusTone.warn),
              ),
            ],
            cardBuilder: (_, b) => Card(
              child: ListTile(
                title: Text(b.title, style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 13)),
                subtitle: Text('${b.author} · ${b.category} · ${b.available}/${b.totalCopies} available', style: const TextStyle(fontSize: 12)),
                trailing: b.available > 0 && controller.campusStudents.isNotEmpty
                    ? FilledButton.tonal(
                        onPressed: () => controller.issueBookLoan(b.id, controller.currentStudent.id),
                        child: const Text('Issue'),
                      )
                    : const StatusLabel(label: 'Out', tone: StatusTone.warn),
              ),
            ),
          ),
          const SizedBox(height: 16),
          Card(
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text('Circulation Loans & Live Overdue Fines', style: Theme.of(context).textTheme.titleSmall?.copyWith(fontWeight: FontWeight.w700)),
                  const SizedBox(height: 8),
                  ...loans.map((l) {
                    final fine = l.isReturned
                        ? 0.0
                        : SchoolRules.calcLibraryFine(l.dueOn, SchoolController.todayIso, l.finePerDay);
                    return ListTile(
                      dense: true,
                      contentPadding: EdgeInsets.zero,
                      title: Text(l.title, style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 13)),
                      subtitle: Text('Borrower: ${l.borrower} · Due ${l.dueOn}${fine > 0 ? " · Fine \$${fine.toStringAsFixed(2)}" : ""}', style: const TextStyle(fontSize: 12)),
                      trailing: l.isReturned
                          ? const StatusLabel(label: 'Returned', tone: StatusTone.ok)
                          : FilledButton.tonal(
                              onPressed: () => controller.returnBookLoan(l.id),
                              child: const Text('Return'),
                            ),
                    );
                  }),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}
