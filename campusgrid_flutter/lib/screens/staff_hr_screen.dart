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
              KpiMetric(label: 'Faculty & Staff', value: '${staff.length}'),
              KpiMetric(label: 'Monthly Payroll', value: '\$${payroll.toStringAsFixed(0)}', tone: StatusTone.info),
              KpiMetric(label: 'Pending Leaves', value: '${leaves.where((l) => l.status == "pending").length}', tone: leaves.any((l) => l.status == 'pending') ? StatusTone.warn : StatusTone.ok),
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
              DataCell(Text('${s.leaveBalance} d')),
              DataCell(StatusLabel(label: s.alsoGuardian ? 'Also Guardian' : s.type, tone: s.alsoGuardian ? StatusTone.info : StatusTone.neutral)),
              DataCell(StatusLabel(label: s.status, tone: StatusLabel.toneFor(s.status))),
            ],
            cardBuilder: (_, s) => Card(
              child: ListTile(
                title: Text('${s.name} (${s.code})', style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 13)),
                subtitle: Text('${s.designation} · ${s.department} · ${s.leaveBalance}d leave', style: const TextStyle(fontSize: 12)),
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
                        title: Text('${l.staffName} — ${l.type} (${l.days}d)', style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 13)),
                        subtitle: Text('${l.from} → ${l.to} · ${l.note}', style: const TextStyle(fontSize: 12)),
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
