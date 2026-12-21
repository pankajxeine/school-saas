/* CampusGrid Flutter screens — Part 2: Operations, Student Life, Community & System (14 screens). */
export function addCampusGridCampusScreens(add) {
  add('lib/screens/library_screen.dart', 'Screens (24)', 'dart', 'Library Management: catalog, issue/return loans & live overdue fine calculation', `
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
              KpiMetric(label: 'Catalog Titles', value: '\${books.length}'),
              KpiMetric(label: 'Available Copies', value: '\${books.fold<int>(0, (a, b) => a + b.available)}', tone: StatusTone.ok),
              KpiMetric(label: 'Active Loans', value: '\${activeLoans.length}', tone: StatusTone.info),
              KpiMetric(label: 'Accrued Fines', value: '\\$\${totalFines.toStringAsFixed(2)}', tone: totalFines > 0 ? StatusTone.danger : StatusTone.ok),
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
              DataCell(Text('\${b.available}/\${b.totalCopies}')),
              DataCell(
                b.available > 0 && controller.campusStudents.isNotEmpty
                    ? TextButton(
                        onPressed: () {
                          controller.issueBookLoan(b.id, controller.currentStudent.id);
                          ScaffoldMessenger.of(context).showSnackBar(
                            SnackBar(content: Text('Issued "\${b.title}" to \${controller.currentStudent.name}.')),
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
                subtitle: Text('\${b.author} · \${b.category} · \${b.available}/\${b.totalCopies} available', style: const TextStyle(fontSize: 12)),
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
                      subtitle: Text('Borrower: \${l.borrower} · Due \${l.dueOn}\${fine > 0 ? " · Fine \\$\${fine.toStringAsFixed(2)}" : ""}', style: const TextStyle(fontSize: 12)),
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
`);

  add('lib/screens/transport_screen.dart', 'Screens (24)', 'dart', 'Transport fleet compliance, seat utilization and days-to-insurance-expiry alerts', `
import 'package:flutter/material.dart';
import '../models/school_models.dart';
import '../state/school_controller.dart';
import '../widgets/kpi_strip.dart';
import '../widgets/responsive_data_view.dart';
import '../widgets/status_label.dart';

class TransportScreen extends StatelessWidget {
  const TransportScreen({super.key, required this.controller});
  final SchoolController controller;

  @override
  Widget build(BuildContext context) {
    final fleet = controller.campusVehicles;
    final expiring = fleet.where((v) => v.daysToInsuranceExpiry <= 30).length;
    final totalSeats = fleet.fold<int>(0, (a, b) => a + b.capacity);
    final usedSeats = fleet.fold<int>(0, (a, b) => a + b.assigned);

    return SingleChildScrollView(
      padding: const EdgeInsets.all(20),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          KpiStrip(
            metrics: [
              KpiMetric(label: 'Fleet Vehicles', value: '\${fleet.length}'),
              KpiMetric(label: 'Seat Utilization', value: '\$usedSeats/\$totalSeats', tone: StatusTone.info),
              KpiMetric(label: 'Expiring <=30d', value: '\$expiring', tone: expiring > 0 ? StatusTone.danger : StatusTone.ok),
            ],
          ),
          const SizedBox(height: 16),
          ResponsiveDataView<VehicleRecord>(
            items: fleet,
            searchHint: 'Search reg no, route, driver...',
            searchMatcher: (v, q) =>
                v.regNo.toLowerCase().contains(q) ||
                v.route.toLowerCase().contains(q) ||
                v.driver.toLowerCase().contains(q),
            columns: const [
              DataColumn(label: Text('Reg No')),
              DataColumn(label: Text('Route')),
              DataColumn(label: Text('Driver')),
              DataColumn(label: Text('Occupancy')),
              DataColumn(label: Text('Insurance Due')),
              DataColumn(label: Text('Status')),
            ],
            rowCells: (v) {
              final d = v.daysToInsuranceExpiry;
              return [
                DataCell(Text(v.regNo, style: const TextStyle(fontWeight: FontWeight.w700))),
                DataCell(Text(v.route)),
                DataCell(Text(v.driver)),
                DataCell(Text('\${v.assigned}/\${v.capacity}')),
                DataCell(StatusLabel(
                  label: '\${v.insuranceDue} (\${d}d)',
                  tone: d <= 14 ? StatusTone.danger : (d <= 30 ? StatusTone.warn : StatusTone.ok),
                )),
                DataCell(StatusLabel(label: v.status, tone: StatusLabel.toneFor(v.status))),
              ];
            },
            cardBuilder: (_, v) {
              final d = v.daysToInsuranceExpiry;
              return Card(
                child: Padding(
                  padding: const EdgeInsets.all(14),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        children: [
                          Expanded(child: Text('\${v.regNo} · \${v.route}', style: const TextStyle(fontWeight: FontWeight.w700))),
                          StatusLabel(label: v.status, tone: StatusLabel.toneFor(v.status)),
                        ],
                      ),
                      const SizedBox(height: 6),
                      Text('Driver: \${v.driver} · Seats: \${v.assigned}/\${v.capacity} · Last stop: \${v.lastStop}', style: const TextStyle(fontSize: 12)),
                      const SizedBox(height: 6),
                      StatusLabel(
                        label: 'Insurance due \${v.insuranceDue} (\${d}d)',
                        tone: d <= 14 ? StatusTone.danger : (d <= 30 ? StatusTone.warn : StatusTone.ok),
                      ),
                    ],
                  ),
                ),
              );
            },
          ),
        ],
      ),
    );
  }
}
`);

  add('lib/screens/hostel_screen.dart', 'Screens (24)', 'dart', 'Hostel gate outpass workflow (requested -> approved -> checked_out -> returned)', `
import 'package:flutter/material.dart';
import '../models/school_models.dart';
import '../state/school_controller.dart';
import '../widgets/kpi_strip.dart';
import '../widgets/responsive_data_view.dart';
import '../widgets/status_label.dart';

class HostelScreen extends StatelessWidget {
  const HostelScreen({super.key, required this.controller});
  final SchoolController controller;

  String? _next(String s) => switch (s) {
        'requested' => 'approved',
        'approved' => 'checked_out',
        'checked_out' => 'returned',
        _ => null,
      };

  @override
  Widget build(BuildContext context) {
    final items = controller.campusOutpasses;

    if (items.isEmpty) {
      return Center(
        child: Card(
          margin: const EdgeInsets.all(24),
          child: Padding(
            padding: const EdgeInsets.all(24),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                const Icon(Icons.home_work_outlined, size: 36),
                const SizedBox(height: 10),
                Text('No active hostel residences on \${controller.activeCampus.code}', style: const TextStyle(fontWeight: FontWeight.w700)),
                const SizedBox(height: 6),
                const Text('Switch to Greenwood University (GW-C) to manage residential outpasses.', textAlign: TextAlign.center),
                const SizedBox(height: 12),
                FilledButton(
                  onPressed: () => controller.setCampus('GW-C'),
                  child: const Text('Switch to GW-C'),
                ),
              ],
            ),
          ),
        ),
      );
    }

    return SingleChildScrollView(
      padding: const EdgeInsets.all(20),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          KpiStrip(
            metrics: [
              KpiMetric(label: 'Outpasses', value: '\${items.length}'),
              KpiMetric(label: 'Requested', value: '\${items.where((o) => o.status == "requested").length}', tone: StatusTone.warn),
              KpiMetric(label: 'Checked Out', value: '\${items.where((o) => o.status == "checked_out").length}', tone: StatusTone.info),
              KpiMetric(label: 'Returned', value: '\${items.where((o) => o.status == "returned").length}', tone: StatusTone.ok),
            ],
          ),
          const SizedBox(height: 16),
          ResponsiveDataView<OutpassRecord>(
            items: items,
            searchHint: 'Search student, hostel, reason...',
            searchMatcher: (o, q) =>
                o.studentName.toLowerCase().contains(q) ||
                o.hostel.toLowerCase().contains(q) ||
                o.reason.toLowerCase().contains(q),
            columns: const [
              DataColumn(label: Text('Student')),
              DataColumn(label: Text('Hostel')),
              DataColumn(label: Text('Reason')),
              DataColumn(label: Text('Window')),
              DataColumn(label: Text('Status')),
              DataColumn(label: Text('Workflow')),
            ],
            rowCells: (o) {
              final next = _next(o.status);
              return [
                DataCell(Text(o.studentName, style: const TextStyle(fontWeight: FontWeight.w600))),
                DataCell(Text(o.hostel)),
                DataCell(Text(o.reason)),
                DataCell(Text('\${o.departOn} → \${o.returnOn}')),
                DataCell(StatusLabel(label: o.status, tone: StatusLabel.toneFor(o.status))),
                DataCell(
                  next != null
                      ? FilledButton.tonal(
                          onPressed: () => controller.updateOutpassStatus(o.id, next),
                          child: Text('→ \${next.replaceAll("_", " ")}'),
                        )
                      : const Text('Closed'),
                ),
              ];
            },
            cardBuilder: (_, o) {
              final next = _next(o.status);
              return Card(
                child: Padding(
                  padding: const EdgeInsets.all(14),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        children: [
                          Expanded(child: Text('\${o.studentName} · \${o.hostel}', style: const TextStyle(fontWeight: FontWeight.w700))),
                          StatusLabel(label: o.status, tone: StatusLabel.toneFor(o.status)),
                        ],
                      ),
                      const SizedBox(height: 6),
                      Text('\${o.reason} · \${o.departOn} → \${o.returnOn}', style: const TextStyle(fontSize: 12)),
                      if (next != null) ...[
                        const SizedBox(height: 8),
                        FilledButton.tonal(
                          onPressed: () => controller.updateOutpassStatus(o.id, next),
                          child: Text('Advance to \${next.replaceAll("_", " ")}'),
                        ),
                      ],
                    ],
                  ),
                ),
              );
            },
          ),
        ],
      ),
    );
  }
}
`);

  add('lib/screens/inventory_screen.dart', 'Screens (24)', 'dart', 'Inventory stock ledger and reorder threshold alerts', `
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
              KpiMetric(label: 'Tracked SKUs', value: '\${items.length}'),
              KpiMetric(label: 'Below Reorder', value: '\$low', tone: low > 0 ? StatusTone.danger : StatusTone.ok),
              KpiMetric(label: 'Healthy Stock', value: '\${items.length - low}', tone: StatusTone.ok),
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
                DataCell(Text('\${i.onHand} \${i.unit}')),
                DataCell(Text('\${i.reorderAt} \${i.unit}')),
                DataCell(StatusLabel(label: isLow ? 'Reorder' : 'In Stock', tone: isLow ? StatusTone.danger : StatusTone.ok)),
              ];
            },
            cardBuilder: (_, i) {
              final isLow = i.onHand <= i.reorderAt;
              return Card(
                child: ListTile(
                  title: Text('\${i.name} (\${i.sku})', style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 13)),
                  subtitle: Text('\${i.category} · On hand: \${i.onHand} \${i.unit} (reorder at \${i.reorderAt})', style: const TextStyle(fontSize: 12)),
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
`);

  add('lib/screens/health_screen.dart', 'Screens (24)', 'dart', 'Clinic visits, severe allergy flags and live BMI tracking', `
import 'package:flutter/material.dart';
import '../domain/school_rules.dart';
import '../models/school_models.dart';
import '../state/school_controller.dart';
import '../widgets/kpi_strip.dart';
import '../widgets/responsive_data_view.dart';
import '../widgets/status_label.dart';

class HealthScreen extends StatelessWidget {
  const HealthScreen({super.key, required this.controller});
  final SchoolController controller;

  @override
  Widget build(BuildContext context) {
    final visits = controller.campusClinicVisits;
    final severe = visits.where((v) => v.severeFlag).length;

    return SingleChildScrollView(
      padding: const EdgeInsets.all(20),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          KpiStrip(
            metrics: [
              KpiMetric(label: 'Clinic Visits', value: '\${visits.length}'),
              KpiMetric(label: 'Severe Flags', value: '\$severe', tone: severe > 0 ? StatusTone.danger : StatusTone.ok),
            ],
          ),
          const SizedBox(height: 16),
          ResponsiveDataView<ClinicVisit>(
            items: visits,
            searchHint: 'Search student, complaint, action...',
            searchMatcher: (v, q) =>
                v.studentName.toLowerCase().contains(q) ||
                v.complaint.toLowerCase().contains(q),
            columns: const [
              DataColumn(label: Text('Student')),
              DataColumn(label: Text('Date')),
              DataColumn(label: Text('Complaint')),
              DataColumn(label: Text('Action Taken')),
              DataColumn(label: Text('BMI')),
              DataColumn(label: Text('Severity')),
            ],
            rowCells: (v) {
              final bmi = SchoolRules.calcBmi(v.weightKg, v.heightCm);
              return [
                DataCell(Text(v.studentName, style: const TextStyle(fontWeight: FontWeight.w600))),
                DataCell(Text(v.date)),
                DataCell(Text(v.complaint)),
                DataCell(Text(v.action)),
                DataCell(Text(bmi != null ? bmi.toStringAsFixed(1) : '—')),
                DataCell(StatusLabel(label: v.severeFlag ? 'Severe' : 'Routine', tone: v.severeFlag ? StatusTone.danger : StatusTone.ok)),
              ];
            },
            cardBuilder: (_, v) {
              final bmi = SchoolRules.calcBmi(v.weightKg, v.heightCm);
              return Card(
                child: ListTile(
                  title: Text('\${v.studentName} · \${v.complaint}', style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 13)),
                  subtitle: Text('\${v.date} · \${v.action} · BMI \${bmi?.toStringAsFixed(1) ?? "—"}', style: const TextStyle(fontSize: 12)),
                  trailing: StatusLabel(label: v.severeFlag ? 'Severe' : 'OK', tone: v.severeFlag ? StatusTone.danger : StatusTone.ok),
                ),
              );
            },
          ),
        ],
      ),
    );
  }
}
`);

  add('lib/screens/discipline_screen.dart', 'Screens (24)', 'dart', 'House standings bar chart, Award +5 Merit action and behavior ledger', `
import 'package:flutter/material.dart';
import '../models/school_models.dart';
import '../state/school_controller.dart';
import '../theme/campus_theme.dart';
import '../widgets/bar_chart_card.dart';
import '../widgets/kpi_strip.dart';
import '../widgets/responsive_data_view.dart';
import '../widgets/status_label.dart';

class DisciplineScreen extends StatelessWidget {
  const DisciplineScreen({super.key, required this.controller});
  final SchoolController controller;

  @override
  Widget build(BuildContext context) {
    final houses = controller.campusHouses;
    final records = controller.campusDiscipline;
    final students = controller.campusStudents;

    final houseTotals = houses.map((h) {
      final pts = students.where((s) => s.houseId == h.id).fold<int>(0, (a, b) => a + b.merits);
      return BarChartDatum(
        label: h.name,
        value: pts.toDouble(),
        displayValue: '\$pts pts',
        color: CampusPalette.accentLight,
      );
    }).toList();

    return SingleChildScrollView(
      padding: const EdgeInsets.all(20),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          KpiStrip(
            metrics: [
              KpiMetric(label: 'Campus Houses', value: '\${houses.length}'),
              KpiMetric(label: 'Total Records', value: '\${records.length}'),
              KpiMetric(label: 'Merits Awarded', value: '\${records.where((r) => r.kind == "merit").length}', tone: StatusTone.ok),
            ],
          ),
          const SizedBox(height: 16),
          BarChartCard(
            title: 'House Standings',
            subtitle: 'Live cumulative merits across campus houses',
            items: houseTotals,
            trailing: students.isNotEmpty
                ? FilledButton.tonalIcon(
                    onPressed: () {
                      final target = students.first;
                      controller.addMeritRecord(target.id, 'Leadership', 5, 'Recognized for peer mentoring');
                      ScaffoldMessenger.of(context).showSnackBar(
                        SnackBar(content: Text('Awarded +5 merit points to \${target.name}.')),
                      );
                    },
                    icon: const Icon(Icons.star_outline, size: 16),
                    label: const Text('Award +5 Merit'),
                  )
                : null,
          ),
          const SizedBox(height: 16),
          ResponsiveDataView<DisciplineRecord>(
            items: records,
            searchHint: 'Search student, category, note...',
            searchMatcher: (r, q) =>
                r.studentName.toLowerCase().contains(q) ||
                r.category.toLowerCase().contains(q) ||
                r.note.toLowerCase().contains(q),
            columns: const [
              DataColumn(label: Text('Student')),
              DataColumn(label: Text('Kind')),
              DataColumn(label: Text('Category')),
              DataColumn(label: Text('Points')),
              DataColumn(label: Text('Date')),
              DataColumn(label: Text('Status')),
            ],
            rowCells: (r) => [
              DataCell(Text(r.studentName, style: const TextStyle(fontWeight: FontWeight.w600))),
              DataCell(StatusLabel(label: r.kind, tone: r.kind == 'merit' ? StatusTone.ok : StatusTone.warn)),
              DataCell(Text(r.category)),
              DataCell(Text(r.points > 0 ? '+\${r.points}' : '\${r.points}')),
              DataCell(Text(r.date)),
              DataCell(StatusLabel(label: r.status, tone: StatusLabel.toneFor(r.status))),
            ],
            cardBuilder: (_, r) => Card(
              child: ListTile(
                title: Text('\${r.studentName} · \${r.category}', style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 13)),
                subtitle: Text('\${r.date} · \${r.note}', style: const TextStyle(fontSize: 12)),
                trailing: StatusLabel(label: r.points > 0 ? '+\${r.points}' : '\${r.points}', tone: r.kind == 'merit' ? StatusTone.ok : StatusTone.warn),
              ),
            ),
          ),
        ],
      ),
    );
  }
}
`);

  add('lib/screens/visitor_screen.dart', 'Screens (24)', 'dart', 'On-campus visitor log with watchlist alerts and early exit gate pass approvals', `
import 'package:flutter/material.dart';
import '../state/school_controller.dart';
import '../widgets/kpi_strip.dart';
import '../widgets/status_label.dart';

class VisitorScreen extends StatelessWidget {
  const VisitorScreen({super.key, required this.controller});
  final SchoolController controller;

  @override
  Widget build(BuildContext context) {
    final visitors = controller.campusVisitors;
    final gates = controller.campusGatePasses;
    final watchlist = visitors.where((v) => v.watchlist).length;

    return SingleChildScrollView(
      padding: const EdgeInsets.all(20),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          KpiStrip(
            metrics: [
              KpiMetric(label: 'Visitors On Campus', value: '\${visitors.length}'),
              KpiMetric(label: 'Watchlist Alerts', value: '\$watchlist', tone: watchlist > 0 ? StatusTone.danger : StatusTone.ok),
              KpiMetric(label: 'Pending Gate Passes', value: '\${gates.where((g) => g.status == "requested").length}', tone: StatusTone.warn),
            ],
          ),
          const SizedBox(height: 16),
          Card(
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text('On-Campus-Now Board', style: Theme.of(context).textTheme.titleSmall?.copyWith(fontWeight: FontWeight.w700)),
                  const SizedBox(height: 8),
                  ...visitors.map((v) => ListTile(
                        dense: true,
                        contentPadding: EdgeInsets.zero,
                        leading: Icon(Icons.badge_outlined, color: v.watchlist ? Colors.red : null),
                        title: Text('\${v.name} (\${v.badge})', style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 13)),
                        subtitle: Text('\${v.type} · Host: \${v.host} · Checked in \${v.checkedInAt}', style: const TextStyle(fontSize: 12)),
                        trailing: StatusLabel(label: v.watchlist ? 'WATCHLIST' : 'Cleared', tone: v.watchlist ? StatusTone.danger : StatusTone.ok),
                      )),
                ],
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
                  Text('Student Early Exit Gate Passes', style: Theme.of(context).textTheme.titleSmall?.copyWith(fontWeight: FontWeight.w700)),
                  const SizedBox(height: 8),
                  ...gates.map((g) => ListTile(
                        dense: true,
                        contentPadding: EdgeInsets.zero,
                        title: Text(g.studentName, style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 13)),
                        subtitle: Text('\${g.reason} · Guardian: \${g.guardian} · Exit \${g.exitAt}', style: const TextStyle(fontSize: 12)),
                        trailing: g.status == 'requested'
                            ? FilledButton.tonal(
                                onPressed: () => controller.updateGatePassStatus(g.id, 'approved'),
                                child: const Text('Approve'),
                              )
                            : StatusLabel(label: g.status, tone: StatusLabel.toneFor(g.status)),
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
`);

  add('lib/screens/events_screen.dart', 'Screens (24)', 'dart', 'School events calendar with capacity progress and bookable PTM conference slots', `
import 'package:flutter/material.dart';
import '../state/school_controller.dart';
import '../widgets/kpi_strip.dart';
import '../widgets/status_label.dart';

class EventsScreen extends StatelessWidget {
  const EventsScreen({super.key, required this.controller});
  final SchoolController controller;

  @override
  Widget build(BuildContext context) {
    final events = controller.campusEvents;
    final ptm = controller.campusPtmSlots;

    return SingleChildScrollView(
      padding: const EdgeInsets.all(20),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          KpiStrip(
            metrics: [
              KpiMetric(label: 'Campus Events', value: '\${events.length}'),
              KpiMetric(label: 'PTM Slots Open', value: '\${ptm.where((p) => p.status == "available").length}', tone: StatusTone.info),
              KpiMetric(label: 'PTM Booked', value: '\${ptm.where((p) => p.status == "booked").length}', tone: StatusTone.ok),
            ],
          ),
          const SizedBox(height: 16),
          Card(
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text('Upcoming Events & RSVP Capacity', style: Theme.of(context).textTheme.titleSmall?.copyWith(fontWeight: FontWeight.w700)),
                  const SizedBox(height: 10),
                  ...events.map((ev) {
                    final pct = ev.capacity > 0 ? (ev.rsvp / ev.capacity).clamp(0.0, 1.0) : 0.0;
                    return Padding(
                      padding: const EdgeInsets.only(bottom: 12),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Row(
                            children: [
                              Expanded(child: Text(ev.title, style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 13))),
                              StatusLabel(label: ev.status, tone: StatusLabel.toneFor(ev.status)),
                            ],
                          ),
                          const SizedBox(height: 2),
                          Text('\${ev.type} · \${ev.date} · \${ev.location} · \${ev.rsvp}/\${ev.capacity} RSVPs', style: const TextStyle(fontSize: 12)),
                          const SizedBox(height: 6),
                          LinearProgressIndicator(value: pct, minHeight: 6, borderRadius: BorderRadius.circular(4)),
                        ],
                      ),
                    );
                  }),
                ],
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
                  Text('Parent-Teacher Meeting (PTM) Slots', style: Theme.of(context).textTheme.titleSmall?.copyWith(fontWeight: FontWeight.w700)),
                  const SizedBox(height: 8),
                  ...ptm.map((p) => ListTile(
                        dense: true,
                        contentPadding: EdgeInsets.zero,
                        title: Text('\${p.teacher} — \${p.room}', style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 13)),
                        subtitle: Text('\${p.date} · \${p.time}\${p.bookedBy.isNotEmpty ? " · Booked by \${p.bookedBy}" : ""}', style: const TextStyle(fontSize: 12)),
                        trailing: p.status == 'available'
                            ? FilledButton.tonal(
                                onPressed: () => controller.bookPtmSlot(p.id),
                                child: const Text('Book Slot'),
                              )
                            : StatusLabel(label: p.status, tone: StatusLabel.toneFor(p.status)),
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
`);

  add('lib/screens/comms_events_screen.dart', 'Screens (24)', 'dart', 'Targeted campus notices feed with Publish Notice modal', `
import 'package:flutter/material.dart';
import '../state/school_controller.dart';
import '../widgets/action_dialogs.dart';
import '../widgets/kpi_strip.dart';
import '../widgets/status_label.dart';

class CommsEventsScreen extends StatelessWidget {
  const CommsEventsScreen({super.key, required this.controller});
  final SchoolController controller;

  @override
  Widget build(BuildContext context) {
    final notices = controller.campusNotices;

    return SingleChildScrollView(
      padding: const EdgeInsets.all(20),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          KpiStrip(
            metrics: [
              KpiMetric(label: 'Published Notices', value: '\${notices.length}', tone: StatusTone.info),
              KpiMetric(label: 'Campus', value: controller.activeCampus.code),
            ],
          ),
          const SizedBox(height: 16),
          Align(
            alignment: Alignment.centerRight,
            child: FilledButton.icon(
              onPressed: () => ActionDialogs.showPublishNoticeDialog(context, controller),
              icon: const Icon(Icons.campaign_outlined, size: 18),
              label: const Text('Publish Notice'),
            ),
          ),
          const SizedBox(height: 12),
          ...notices.map((n) => Padding(
                padding: const EdgeInsets.only(bottom: 12),
                child: Card(
                  child: Padding(
                    padding: const EdgeInsets.all(16),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          children: [
                            Expanded(child: Text(n.title, style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 14))),
                            StatusLabel(label: n.status, tone: StatusLabel.toneFor(n.status)),
                          ],
                        ),
                        const SizedBox(height: 4),
                        Text('\${n.audience} · By \${n.author} · \${n.date}', style: TextStyle(fontSize: 12, color: Theme.of(context).colorScheme.onSurface.withValues(alpha: 0.65))),
                        const SizedBox(height: 8),
                        Text(n.body, style: const TextStyle(fontSize: 13)),
                      ],
                    ),
                  ),
                ),
              )),
        ],
      ),
    );
  }
}
`);

  add('lib/screens/staff_hr_screen.dart', 'Screens (24)', 'dart', 'Staff directory with dual-role guardian badge and leave approval workflow deducting balances', `
import 'package:flutter/material.dart';
import '../models/school_models.dart';
import '../state/school_controller.dart';
import '../widgets/kpi_strip.dart';
import '../widgets/responsive_data_view.dart';
import '../widgets/status_label.dart';

class StaffHrScreen extends StatelessWidget {
  const StaffHrScreen({super.key, required this.controller});
  final SchoolController controller;

  @override
  Widget build(BuildContext context) {
    final staff = controller.campusStaff;
    final leaves = controller.campusStaffLeaves;
    final payroll = staff.fold<double>(0, (a, b) => a + b.salary);

    return SingleChildScrollView(
      padding: const EdgeInsets.all(20),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          KpiStrip(
            metrics: [
              KpiMetric(label: 'Faculty & Staff', value: '\${staff.length}'),
              KpiMetric(label: 'Monthly Payroll', value: '\\$\${payroll.toStringAsFixed(0)}', tone: StatusTone.info),
              KpiMetric(label: 'Pending Leaves', value: '\${leaves.where((l) => l.status == "pending").length}', tone: leaves.any((l) => l.status == 'pending') ? StatusTone.warn : StatusTone.ok),
            ],
          ),
          const SizedBox(height: 16),
          ResponsiveDataView<StaffRecord>(
            items: staff,
            searchHint: 'Search staff name, code, department...',
            searchMatcher: (s, q) =>
                s.name.toLowerCase().contains(q) ||
                s.code.toLowerCase().contains(q) ||
                s.department.toLowerCase().contains(q),
            columns: const [
              DataColumn(label: Text('Code')),
              DataColumn(label: Text('Name')),
              DataColumn(label: Text('Designation')),
              DataColumn(label: Text('Department')),
              DataColumn(label: Text('Leave Bal')),
              DataColumn(label: Text('Identity')),
              DataColumn(label: Text('Status')),
            ],
            rowCells: (s) => [
              DataCell(Text(s.code, style: const TextStyle(fontWeight: FontWeight.w600))),
              DataCell(Text(s.name)),
              DataCell(Text(s.designation)),
              DataCell(Text(s.department)),
              DataCell(Text('\${s.leaveBalance} d')),
              DataCell(StatusLabel(label: s.alsoGuardian ? 'Also Guardian' : s.type, tone: s.alsoGuardian ? StatusTone.info : StatusTone.neutral)),
              DataCell(StatusLabel(label: s.status, tone: StatusLabel.toneFor(s.status))),
            ],
            cardBuilder: (_, s) => Card(
              child: ListTile(
                title: Text('\${s.name} (\${s.code})', style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 13)),
                subtitle: Text('\${s.designation} · \${s.department} · \${s.leaveBalance}d leave', style: const TextStyle(fontSize: 12)),
                trailing: s.alsoGuardian
                    ? const StatusLabel(label: 'Also Guardian', tone: StatusTone.info)
                    : StatusLabel(label: s.status, tone: StatusLabel.toneFor(s.status)),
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
                  Text('Staff Leave Queue (Deducts Balance on Approval)', style: Theme.of(context).textTheme.titleSmall?.copyWith(fontWeight: FontWeight.w700)),
                  const SizedBox(height: 8),
                  ...leaves.map((l) => ListTile(
                        dense: true,
                        contentPadding: EdgeInsets.zero,
                        title: Text('\${l.staffName} — \${l.type} (\${l.days}d)', style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 13)),
                        subtitle: Text('\${l.from} → \${l.to} · \${l.note}', style: const TextStyle(fontSize: 12)),
                        trailing: l.status == 'pending'
                            ? Wrap(
                                spacing: 6,
                                children: [
                                  TextButton(
                                    onPressed: () => controller.reviewStaffLeave(l.id, 'rejected'),
                                    child: const Text('Decline'),
                                  ),
                                  FilledButton.tonal(
                                    onPressed: () => controller.reviewStaffLeave(l.id, 'approved'),
                                    child: const Text('Approve'),
                                  ),
                                ],
                              )
                            : StatusLabel(label: l.status, tone: StatusLabel.toneFor(l.status)),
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
`);

  add('lib/screens/alumni_screen.dart', 'Screens (24)', 'dart', 'Alumni network directory and donation campaign progress bars', `
import 'package:flutter/material.dart';
import '../state/school_controller.dart';
import '../widgets/kpi_strip.dart';
import '../widgets/status_label.dart';

class AlumniScreen extends StatelessWidget {
  const AlumniScreen({super.key, required this.controller});
  final SchoolController controller;

  @override
  Widget build(BuildContext context) {
    final alumni = controller.campusAlumni;
    final campaigns = controller.campusCampaigns;

    return SingleChildScrollView(
      padding: const EdgeInsets.all(20),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          KpiStrip(
            metrics: [
              KpiMetric(label: 'Alumni Profiles', value: '\${alumni.length}'),
              KpiMetric(label: 'Active Mentors', value: '\${alumni.where((a) => a.mentorAvailable).length}', tone: StatusTone.ok),
              KpiMetric(label: 'Fundraising Drives', value: '\${campaigns.length}', tone: StatusTone.info),
            ],
          ),
          const SizedBox(height: 16),
          if (campaigns.isNotEmpty)
            Card(
              child: Padding(
                padding: const EdgeInsets.all(16),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text('Donation Campaigns', style: Theme.of(context).textTheme.titleSmall?.copyWith(fontWeight: FontWeight.w700)),
                    const SizedBox(height: 10),
                    ...campaigns.map((c) {
                      final pct = c.goal > 0 ? (c.raised / c.goal).clamp(0.0, 1.0) : 0.0;
                      return Padding(
                        padding: const EdgeInsets.only(bottom: 12),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Row(
                              mainAxisAlignment: MainAxisAlignment.spaceBetween,
                              children: [
                                Expanded(child: Text(c.title, style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 13))),
                                Text('\\$\${c.raised.toStringAsFixed(0)} / \\$\${c.goal.toStringAsFixed(0)}', style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 12)),
                              ],
                            ),
                            const SizedBox(height: 6),
                            LinearProgressIndicator(value: pct, minHeight: 8, borderRadius: BorderRadius.circular(4)),
                            const SizedBox(height: 4),
                            Text('\${c.donors} donors · \${(pct * 100).round()}% funded', style: const TextStyle(fontSize: 11)),
                          ],
                        ),
                      );
                    }),
                  ],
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
                  Text('Alumni Directory', style: Theme.of(context).textTheme.titleSmall?.copyWith(fontWeight: FontWeight.w700)),
                  const SizedBox(height: 8),
                  ...alumni.map((a) => ListTile(
                        dense: true,
                        contentPadding: EdgeInsets.zero,
                        title: Text('\${a.name} (Batch \${a.batch})', style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 13)),
                        subtitle: Text('\${a.program} · \${a.role}', style: const TextStyle(fontSize: 12)),
                        trailing: StatusLabel(label: a.mentorAvailable ? 'Mentor' : 'Member', tone: a.mentorAvailable ? StatusTone.ok : StatusTone.neutral),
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
`);

  add('lib/screens/partners_screen.dart', 'Screens (24)', 'dart', 'Higher-Ed employer placement drives with live minimum CGPA eligibility check', `
import 'package:flutter/material.dart';
import '../state/school_controller.dart';
import '../widgets/kpi_strip.dart';
import '../widgets/status_label.dart';

class PartnersScreen extends StatelessWidget {
  const PartnersScreen({super.key, required this.controller});
  final SchoolController controller;

  @override
  Widget build(BuildContext context) {
    final drives = controller.campusPlacements;
    final stu = controller.currentStudent;

    return SingleChildScrollView(
      padding: const EdgeInsets.all(20),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          KpiStrip(
            metrics: [
              KpiMetric(label: 'Active Drives', value: '\${drives.length}', tone: StatusTone.info),
              KpiMetric(label: 'Current Student CGPA', value: stu.cgpa > 0 ? stu.cgpa.toStringAsFixed(2) : 'K-12'),
            ],
          ),
          const SizedBox(height: 16),
          if (drives.isEmpty)
            Card(
              child: Padding(
                padding: const EdgeInsets.all(24),
                child: Column(
                  children: [
                    const Icon(Icons.business_center_outlined, size: 36),
                    const SizedBox(height: 8),
                    Text('No placement drives on \${controller.activeCampus.code}', style: const TextStyle(fontWeight: FontWeight.w700)),
                    const SizedBox(height: 6),
                    const Text('Switch to Greenwood University (GW-C) to view Higher-Ed employer recruiting drives.'),
                    const SizedBox(height: 12),
                    FilledButton(onPressed: () => controller.setCampus('GW-C'), child: const Text('Switch to GW-C')),
                  ],
                ),
              ),
            )
          else
            ...drives.map((d) {
              final eligible = stu.cgpa >= d.minCgpa;
              return Padding(
                padding: const EdgeInsets.only(bottom: 12),
                child: Card(
                  child: Padding(
                    padding: const EdgeInsets.all(16),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          children: [
                            Expanded(child: Text('\${d.company} — \${d.role}', style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 14))),
                            StatusLabel(label: d.status, tone: StatusLabel.toneFor(d.status)),
                          ],
                        ),
                        const SizedBox(height: 6),
                        Text('\${d.packageLabel} · Min CGPA \${d.minCgpa.toStringAsFixed(1)} · \${d.applicants}/\${d.eligibleCount} applied · Deadline \${d.deadline}', style: const TextStyle(fontSize: 12)),
                        const SizedBox(height: 8),
                        StatusLabel(
                          label: eligible ? 'Eligible (\${stu.name})' : 'Requires >= \${d.minCgpa.toStringAsFixed(1)} CGPA',
                          tone: eligible ? StatusTone.ok : StatusTone.danger,
                        ),
                      ],
                    ),
                  ),
                ),
              );
            }),
        ],
      ),
    );
  }
}
`);

  add('lib/screens/iam_schema_screen.dart', 'Screens (24)', 'dart', 'Issued Certificates, IAM append-only audit trail and Reset Demo Data control', `
import 'package:flutter/material.dart';
import '../state/school_controller.dart';
import '../widgets/kpi_strip.dart';
import '../widgets/status_label.dart';

class IamSchemaScreen extends StatelessWidget {
  const IamSchemaScreen({super.key, required this.controller});
  final SchoolController controller;

  @override
  Widget build(BuildContext context) {
    final certs = controller.campusCertificates;
    final logs = controller.campusAuditLogs;

    return SingleChildScrollView(
      padding: const EdgeInsets.all(20),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          KpiStrip(
            metrics: [
              KpiMetric(label: 'Certificates', value: '\${certs.length}'),
              KpiMetric(label: 'Audit Events', value: '\${logs.length}', tone: StatusTone.info),
              KpiMetric(label: 'SQL Schemas', value: '\${controller.totalSchemas}', note: '\${controller.totalTables} tables'),
            ],
          ),
          const SizedBox(height: 16),
          Card(
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text('Issued Certificates & Verification Codes', style: Theme.of(context).textTheme.titleSmall?.copyWith(fontWeight: FontWeight.w700)),
                  const SizedBox(height: 8),
                  ...certs.map((c) => ListTile(
                        dense: true,
                        contentPadding: EdgeInsets.zero,
                        title: Text('\${c.serial} · \${c.studentName}', style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 13)),
                        subtitle: Text('\${c.type} · Issued \${c.issuedOn} · Verify: \${c.verifyCode}', style: const TextStyle(fontSize: 12)),
                        trailing: c.status == 'issued'
                            ? const StatusLabel(label: 'Issued', tone: StatusTone.ok)
                            : FilledButton.tonal(
                                onPressed: () => controller.issueCertificate(c.id),
                                child: const Text('Issue'),
                              ),
                      )),
                ],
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
                  Row(
                    children: [
                      Expanded(child: Text('Append-Only Audit Trail', style: Theme.of(context).textTheme.titleSmall?.copyWith(fontWeight: FontWeight.w700))),
                      OutlinedButton.icon(
                        onPressed: () {
                          controller.resetDemo();
                          ScaffoldMessenger.of(context).showSnackBar(
                            const SnackBar(content: Text('Demo workspace data reset to bundled seed.')),
                          );
                        },
                        icon: const Icon(Icons.restore, size: 16),
                        label: const Text('Reset Demo Data'),
                      ),
                    ],
                  ),
                  const SizedBox(height: 8),
                  ...logs.map((a) => ListTile(
                        dense: true,
                        contentPadding: EdgeInsets.zero,
                        title: Text(a.summary, style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 13)),
                        subtitle: Text('\${a.table} · \${a.action} · Actor: \${a.actor} · \${a.time}', style: const TextStyle(fontSize: 12)),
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
`);

  add('lib/screens/schema_explorer_screen.dart', 'Screens (24)', 'dart', 'Searchable 26-schema, 203-table, 14-view, 152-function PostgreSQL architecture explorer', `
import 'package:flutter/material.dart';
import '../state/school_controller.dart';
import '../widgets/kpi_strip.dart';

class SchemaExplorerScreen extends StatefulWidget {
  const SchemaExplorerScreen({super.key, required this.controller});
  final SchoolController controller;

  @override
  State<SchemaExplorerScreen> createState() => _SchemaExplorerScreenState();
}

class _SchemaExplorerScreenState extends State<SchemaExplorerScreen> {
  String _query = '';
  String _group = 'All';

  @override
  Widget build(BuildContext context) {
    final ctrl = widget.controller;
    final theme = Theme.of(context);
    final groups = <String>['All', ...{for (final s in ctrl.schemas) s.group}];
    final q = _query.trim().toLowerCase();

    final filtered = ctrl.schemas.where((s) {
      if (_group != 'All' && s.group != _group) return false;
      if (q.isEmpty) return true;
      return s.name.toLowerCase().contains(q) ||
          s.title.toLowerCase().contains(q) ||
          s.description.toLowerCase().contains(q) ||
          s.tables.any((t) => t.toLowerCase().contains(q));
    }).toList();

    return SingleChildScrollView(
      padding: const EdgeInsets.all(20),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          KpiStrip(
            metrics: [
              KpiMetric(label: 'PostgreSQL Schemas', value: '\${ctrl.totalSchemas}'),
              KpiMetric(label: 'Tables', value: '\${ctrl.totalTables}'),
              KpiMetric(label: 'SQL Views', value: '\${ctrl.totalViews}'),
              KpiMetric(label: 'Functions & Triggers', value: '\${ctrl.totalFunctions}'),
            ],
          ),
          const SizedBox(height: 16),
          TextField(
            onChanged: (v) => setState(() => _query = v),
            decoration: const InputDecoration(
              hintText: 'Search schema name, description, or table...',
              prefixIcon: Icon(Icons.search, size: 18),
            ),
          ),
          const SizedBox(height: 10),
          Wrap(
            spacing: 6,
            runSpacing: 6,
            children: groups.map((g) {
              return ChoiceChip(
                label: Text(g),
                selected: _group == g,
                visualDensity: VisualDensity.compact,
                onSelected: (_) => setState(() => _group = g),
              );
            }).toList(),
          ),
          const SizedBox(height: 16),
          ...filtered.map((s) => Padding(
                padding: const EdgeInsets.only(bottom: 12),
                child: Card(
                  child: ExpansionTile(
                    title: Text('\${s.name} — \${s.title}', style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 14)),
                    subtitle: Text('\${s.group} · \${s.tables.length} tables · \${s.views.length} views · \${s.rules.length} rules', style: const TextStyle(fontSize: 12)),
                    childrenPadding: const EdgeInsets.fromLTRB(16, 0, 16, 16),
                    expandedCrossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(s.description, style: theme.textTheme.bodySmall),
                      const SizedBox(height: 10),
                      Text('TABLES (\${s.tables.length})', style: theme.textTheme.labelSmall?.copyWith(fontWeight: FontWeight.w700)),
                      const SizedBox(height: 4),
                      Text(s.tables.join(', '), style: const TextStyle(fontSize: 12)),
                      if (s.rules.isNotEmpty) ...[
                        const SizedBox(height: 10),
                        Text('BUSINESS RULES & TRIGGERS', style: theme.textTheme.labelSmall?.copyWith(fontWeight: FontWeight.w700)),
                        const SizedBox(height: 4),
                        ...s.rules.map((r) => Padding(
                              padding: const EdgeInsets.only(bottom: 2),
                              child: Text('• \$r', style: const TextStyle(fontSize: 12)),
                            )),
                      ],
                    ],
                  ),
                ),
              )),
        ],
      ),
    );
  }
}
`);
}
