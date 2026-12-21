/* CampusGrid Flutter screens — Part 1: 4-Persona Dashboard, Academics (7), Finance, Canteen (10 screens). */
export function addCampusGridCoreScreens(add) {
  add('lib/screens/dashboard_screen.dart', 'Screens (24)', 'dart', 'Adaptive 4-persona dashboards (Staff/Admin, Teacher, Parent/Guardian, Student) with charts & inline actions', `
import 'package:flutter/material.dart';
import '../domain/school_rules.dart';
import '../models/school_models.dart';
import '../state/school_controller.dart';
import '../theme/campus_theme.dart';
import '../widgets/action_dialogs.dart';
import '../widgets/bar_chart_card.dart';
import '../widgets/donut_chart_card.dart';
import '../widgets/kpi_strip.dart';
import '../widgets/status_label.dart';

class DashboardScreen extends StatelessWidget {
  const DashboardScreen({
    super.key,
    required this.controller,
    required this.onNavigate,
  });

  final SchoolController controller;
  final ValueChanged<String> onNavigate;

  @override
  Widget build(BuildContext context) {
    return SingleChildScrollView(
      padding: const EdgeInsets.all(20),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          _personaSwitchBar(context),
          const SizedBox(height: 16),
          switch (controller.activePersona) {
            CampusPersona.staff => _buildStaffDashboard(context),
            CampusPersona.teacher => _buildTeacherDashboard(context),
            CampusPersona.parent => _buildParentDashboard(context),
            CampusPersona.student => _buildStudentDashboard(context),
          },
        ],
      ),
    );
  }

  Widget _personaSwitchBar(BuildContext context) {
    final theme = Theme.of(context);
    final profile = controller.currentPersonaProfile;
    return Card(
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
        child: Wrap(
          spacing: 12,
          runSpacing: 8,
          alignment: WrapAlignment.spaceBetween,
          crossAxisAlignment: WrapCrossAlignment.center,
          children: [
            Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  '\${profile.name} — \${profile.title}',
                  style: theme.textTheme.titleSmall?.copyWith(fontWeight: FontWeight.w700),
                ),
                Text(
                  '\${controller.activeCampus.name} (\${controller.activeCampus.code}) · \${controller.activeCampus.term}',
                  style: theme.textTheme.bodySmall?.copyWith(
                    color: theme.colorScheme.onSurface.withValues(alpha: 0.65),
                  ),
                ),
              ],
            ),
            SegmentedButton<CampusPersona>(
              showSelectedIcon: false,
              segments: const [
                ButtonSegment(value: CampusPersona.staff, label: Text('Staff')),
                ButtonSegment(value: CampusPersona.teacher, label: Text('Teacher')),
                ButtonSegment(value: CampusPersona.parent, label: Text('Parent')),
                ButtonSegment(value: CampusPersona.student, label: Text('Student')),
              ],
              selected: {controller.activePersona},
              onSelectionChanged: (sel) {
                if (sel.isNotEmpty) controller.setPersona(sel.first);
              },
            ),
          ],
        ),
      ),
    );
  }

  /* ================= 1. STAFF / ADMIN DASHBOARD ================= */
  Widget _buildStaffDashboard(BuildContext context) {
    final theme = Theme.of(context);
    final students = controller.campusStudents;
    final invoices = controller.campusInvoices;
    final staffLeaves = controller.campusStaffLeaves.where((l) => l.status == 'pending').toList();
    final studentLeaves = controller.campusStudentLeaves.where((l) => l.status == 'pending').toList();
    final outpasses = controller.campusOutpasses.where((o) => o.status == 'requested').toList();
    final gatePasses = controller.campusGatePasses.where((g) => g.status == 'requested').toList();
    final pendingApprovals = staffLeaves.length + studentLeaves.length + outpasses.length + gatePasses.length;

    double paidTotal = 0, partialTotal = 0, overdueTotal = 0, issuedTotal = 0;
    for (final inv in invoices) {
      final st = SchoolRules.deriveInvoiceStatus(inv, SchoolController.todayIso);
      final bal = (inv.totalAmount - inv.paidAmount).clamp(0, double.infinity);
      paidTotal += inv.paidAmount;
      if (st == 'partially_paid') {
        partialTotal += bal;
      } else if (st == 'overdue') {
        overdueTotal += bal;
      } else if (st == 'issued') {
        issuedTotal += bal;
      }
    }
    final billedTotal = paidTotal + partialTotal + overdueTotal + issuedTotal;
    final recoveryPct = billedTotal > 0 ? (paidTotal / billedTotal) * 100 : 100.0;

    final lowAttStudents = students.where((s) {
      final pct = SchoolRules.calcAttendancePct(s.attendanceHistory) ?? 100.0;
      return SchoolRules.isLowAttendance(pct, threshold: controller.activeCampus.attendanceThreshold);
    }).toList();

    final expiringFleet = controller.campusVehicles.where((v) => v.daysToInsuranceExpiry <= 30).toList();
    final reorderItems = controller.campusInventory.where((i) => i.onHand <= i.reorderAt).toList();
    final attBars = students.take(6).map((s) {
      final pct = SchoolRules.calcAttendancePct(s.attendanceHistory) ?? 100.0;
      final isLow = SchoolRules.isLowAttendance(pct, threshold: controller.activeCampus.attendanceThreshold);
      return BarChartDatum(
        label: '\${s.name} (\${s.section})',
        value: pct,
        displayValue: '\${pct.toStringAsFixed(1)}%',
        color: isLow ? CampusPalette.danger : CampusPalette.ok,
      );
    }).toList();

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        KpiStrip(
          metrics: [
            KpiMetric(
              label: 'Enrolled Students',
              value: '\${controller.activeCampus.studentCount}',
              note: '\${students.length} loaded · \${lowAttStudents.length} below \${controller.activeCampus.attendanceThreshold.toInt()}%',
              tone: lowAttStudents.isNotEmpty ? StatusTone.warn : StatusTone.ok,
            ),
            KpiMetric(
              label: 'Fee Recovery',
              value: '\${recoveryPct.toStringAsFixed(1)}%',
              note: '\\$\${paidTotal.toStringAsFixed(0)} of \\$\${billedTotal.toStringAsFixed(0)} collected',
              tone: overdueTotal > 0 ? StatusTone.warn : StatusTone.ok,
            ),
            KpiMetric(
              label: 'Pending Approvals',
              value: '\$pendingApprovals',
              note: '\${staffLeaves.length} staff · \${studentLeaves.length} leave · \${outpasses.length + gatePasses.length} passes',
              tone: pendingApprovals > 0 ? StatusTone.info : StatusTone.ok,
            ),
            KpiMetric(
              label: 'Compliance Alerts',
              value: '\${expiringFleet.length + reorderItems.length}',
              note: '\${expiringFleet.length} fleet · \${reorderItems.length} stock reorder',
              tone: (expiringFleet.length + reorderItems.length) > 0 ? StatusTone.danger : StatusTone.ok,
            ),
          ],
        ),
        const SizedBox(height: 16),
        _responsiveTwoCol(
          context,
          left: DonutChartCard(
            title: 'Fee Aging & Recovery',
            subtitle: 'Live status derived via finance.fn_invoice_status',
            centerValue: '\${recoveryPct.toStringAsFixed(0)}%',
            centerLabel: 'collected',
            slices: [
              DonutSlice(label: 'Collected', value: paidTotal, color: CampusPalette.ok, displayValue: '\\$\${paidTotal.toStringAsFixed(0)}'),
              DonutSlice(label: 'Partially Paid', value: partialTotal, color: CampusPalette.warn, displayValue: '\\$\${partialTotal.toStringAsFixed(0)}'),
              DonutSlice(label: 'Overdue', value: overdueTotal, color: CampusPalette.danger, displayValue: '\\$\${overdueTotal.toStringAsFixed(0)}'),
              DonutSlice(label: 'Issued', value: issuedTotal, color: CampusPalette.info, displayValue: '\\$\${issuedTotal.toStringAsFixed(0)}'),
            ],
          ),
          right: BarChartCard(
            title: 'Attendance Snapshot',
            subtitle: 'Threshold: \${controller.activeCampus.attendanceThreshold.toInt()}% (E excluded, H = 0.5)',
            maxValue: 100,
            items: attBars,
            trailing: TextButton(
              onPressed: () => onNavigate('/attendance'),
              child: const Text('Open Register'),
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
                    Expanded(
                      child: Text('Approvals Queue', style: theme.textTheme.titleSmall?.copyWith(fontWeight: FontWeight.w700)),
                    ),
                    StatusLabel(
                      label: pendingApprovals == 0 ? 'All Clear' : '\$pendingApprovals pending',
                      tone: pendingApprovals == 0 ? StatusTone.ok : StatusTone.warn,
                    ),
                  ],
                ),
                const SizedBox(height: 10),
                if (pendingApprovals == 0)
                  Text('No pending staff leaves, student leaves, outpasses, or gate passes.', style: theme.textTheme.bodySmall)
                else ...[
                  ...staffLeaves.map(
                    (l) => _approvalRow(
                      context,
                      title: 'Staff Leave · \${l.staffName}',
                      subtitle: '\${l.type} (\${l.days}d) · \${l.from} → \${l.to}',
                      onApprove: () => controller.reviewStaffLeave(l.id, 'approved'),
                      onReject: () => controller.reviewStaffLeave(l.id, 'rejected'),
                    ),
                  ),
                  ...studentLeaves.map(
                    (l) => _approvalRow(
                      context,
                      title: 'Student Leave · \${l.studentName}',
                      subtitle: '\${l.reason} · \${l.from} → \${l.to}',
                      onApprove: () => controller.reviewStudentLeave(l.id, 'approved'),
                      onReject: () => controller.reviewStudentLeave(l.id, 'rejected'),
                    ),
                  ),
                  ...outpasses.map(
                    (o) => _approvalRow(
                      context,
                      title: 'Hostel Outpass · \${o.studentName}',
                      subtitle: '\${o.hostel} · \${o.reason}',
                      onApprove: () => controller.updateOutpassStatus(o.id, 'approved'),
                    ),
                  ),
                  ...gatePasses.map(
                    (g) => _approvalRow(
                      context,
                      title: 'Early Gate Pass · \${g.studentName}',
                      subtitle: '\${g.reason} · \${g.exitAt}',
                      onApprove: () => controller.updateGatePassStatus(g.id, 'approved'),
                    ),
                  ),
                ],
              ],
            ),
          ),
        ),
        const SizedBox(height: 16),
        _responsiveTwoCol(
          context,
          left: Card(
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text('Compliance Watch & Low Stock', style: theme.textTheme.titleSmall?.copyWith(fontWeight: FontWeight.w700)),
                  const SizedBox(height: 10),
                  ...expiringFleet.map(
                    (v) => ListTile(
                      dense: true,
                      contentPadding: EdgeInsets.zero,
                      leading: const Icon(Icons.directions_bus_outlined, size: 18, color: CampusPalette.warn),
                      title: Text('\${v.regNo} · \${v.route}', style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w600)),
                      subtitle: Text('Insurance due in \${v.daysToInsuranceExpiry} days', style: const TextStyle(fontSize: 12)),
                      trailing: TextButton(onPressed: () => onNavigate('/transport'), child: const Text('Fleet')),
                    ),
                  ),
                  ...reorderItems.map(
                    (i) => ListTile(
                      dense: true,
                      contentPadding: EdgeInsets.zero,
                      leading: const Icon(Icons.inventory_2_outlined, size: 18, color: CampusPalette.danger),
                      title: Text(i.name, style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w600)),
                      subtitle: Text('\${i.onHand} \${i.unit} left (reorder at \${i.reorderAt})', style: const TextStyle(fontSize: 12)),
                      trailing: TextButton(onPressed: () => onNavigate('/inventory'), child: const Text('Stock')),
                    ),
                  ),
                  if (expiringFleet.isEmpty && reorderItems.isEmpty)
                    const Text('All fleet policies and inventory thresholds are healthy.', style: TextStyle(fontSize: 13)),
                ],
              ),
            ),
          ),
          right: Card(
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      Expanded(child: Text('Recent Audit Trail', style: theme.textTheme.titleSmall?.copyWith(fontWeight: FontWeight.w700))),
                      TextButton(onPressed: () => onNavigate('/iam'), child: const Text('View All')),
                    ],
                  ),
                  ...controller.campusAuditLogs.take(4).map(
                    (a) => ListTile(
                      dense: true,
                      contentPadding: EdgeInsets.zero,
                      title: Text(a.summary, style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w600)),
                      subtitle: Text('\${a.table} · \${a.action} · \${a.actor} (\${a.time})', style: const TextStyle(fontSize: 11)),
                    ),
                  ),
                ],
              ),
            ),
          ),
        ),
        const SizedBox(height: 16),
        _noticesCard(context),
      ],
    );
  }

  /* ================= 2. TEACHER / FACULTY DASHBOARD ================= */
  Widget _buildTeacherDashboard(BuildContext context) {
    final theme = Theme.of(context);
    final persona = controller.currentPersonaProfile;
    final offerings = controller.campusOfferings;
    final submissions = controller.campusSubmissions;
    final ungraded = submissions.where((s) => s.status != 'graded').toList();
    final tt = controller.campusTimetable.take(5).toList();
    final ptm = controller.campusPtmSlots;

    final classAvgBars = offerings.map((o) {
      return BarChartDatum(
        label: '\${o.code} · \${o.section}',
        value: o.avgScore,
        displayValue: '\${o.avgScore.toStringAsFixed(1)}%',
        color: o.avgScore >= 85 ? CampusPalette.ok : CampusPalette.info,
      );
    }).toList();

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        if (persona.dualRoleNote.isNotEmpty)
          Container(
            margin: const EdgeInsets.only(bottom: 14),
            padding: const EdgeInsets.all(12),
            decoration: BoxDecoration(
              color: theme.colorScheme.primary.withValues(alpha: 0.08),
              borderRadius: BorderRadius.circular(8),
              border: Border.all(color: theme.colorScheme.primary.withValues(alpha: 0.25)),
            ),
            child: Row(
              children: [
                Icon(Icons.badge_outlined, color: theme.colorScheme.primary, size: 20),
                const SizedBox(width: 10),
                Expanded(
                  child: Text(
                    'Unified Person Identity — \${persona.dualRoleNote}',
                    style: theme.textTheme.bodySmall?.copyWith(fontWeight: FontWeight.w600),
                  ),
                ),
                TextButton(
                  onPressed: () => controller.setPersona(CampusPersona.parent),
                  child: const Text('Switch to Parent'),
                ),
              ],
            ),
          ),
        KpiStrip(
          metrics: [
            KpiMetric(label: 'Assigned Offerings', value: '\${offerings.length}', note: '\${controller.activeCampus.term}'),
            KpiMetric(
              label: 'Grading Queue',
              value: '\${ungraded.length}',
              note: '\${submissions.length} total submissions',
              tone: ungraded.isNotEmpty ? StatusTone.warn : StatusTone.ok,
            ),
            KpiMetric(label: 'Today Classes', value: '\${tt.length}', note: 'Clash-free schedule'),
            KpiMetric(label: 'PTM Slots', value: '\${ptm.where((p) => p.status == "booked").length}/\${ptm.length}', note: 'Booked parent meetings', tone: StatusTone.info),
          ],
        ),
        const SizedBox(height: 16),
        _responsiveTwoCol(
          context,
          left: Card(
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      Expanded(child: Text('LMS Grading Queue', style: theme.textTheme.titleSmall?.copyWith(fontWeight: FontWeight.w700))),
                      TextButton(onPressed: () => onNavigate('/lms'), child: const Text('All Work')),
                    ],
                  ),
                  if (ungraded.isEmpty)
                    const Text('All submissions are graded.', style: TextStyle(fontSize: 13))
                  else
                    ...ungraded.map(
                      (s) => ListTile(
                        dense: true,
                        contentPadding: EdgeInsets.zero,
                        title: Text(s.studentName, style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w600)),
                        subtitle: Text('Submitted \${s.submittedAt} · Max \${s.maxPoints} pts', style: const TextStyle(fontSize: 12)),
                        trailing: FilledButton.tonal(
                          onPressed: () => ActionDialogs.showGradeSubmissionDialog(context, controller, s),
                          child: const Text('Grade'),
                        ),
                      ),
                    ),
                ],
              ),
            ),
          ),
          right: BarChartCard(
            title: 'Class Average by Offering',
            subtitle: 'Mean assessment performance across sections',
            maxValue: 100,
            items: classAvgBars,
          ),
        ),
        const SizedBox(height: 16),
        _responsiveTwoCol(
          context,
          left: Card(
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      Expanded(child: Text('Teaching Schedule', style: theme.textTheme.titleSmall?.copyWith(fontWeight: FontWeight.w700))),
                      TextButton(onPressed: () => onNavigate('/timetable'), child: const Text('Full Timetable')),
                    ],
                  ),
                  ...tt.map(
                    (t) => ListTile(
                      dense: true,
                      contentPadding: EdgeInsets.zero,
                      title: Text('\${t.course} · Section \${t.section}', style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w600)),
                      subtitle: Text('\${t.day} · \${t.period} · \${t.room}', style: const TextStyle(fontSize: 12)),
                      trailing: t.substitution ? const StatusLabel(label: 'Sub', tone: StatusTone.warn) : null,
                    ),
                  ),
                ],
              ),
            ),
          ),
          right: _ptmCard(context, ptm, allowBook: false),
        ),
      ],
    );
  }

  /* ================= 3. PARENT / GUARDIAN DASHBOARD ================= */
  Widget _buildParentDashboard(BuildContext context) {
    final theme = Theme.of(context);
    final children = controller.parentChildren;
    final child = controller.selectedChild;
    final att = SchoolRules.calcAttendancePct(child.attendanceHistory) ?? 100.0;
    final wallet = controller.walletForStudent(child.id);
    final invoices = controller.campusInvoices.where((i) => i.studentId == child.id).toList();
    final results = controller.campusResults.where((r) => r.studentId == child.id).toList();
    final ptm = controller.campusPtmSlots;

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        if (children.length > 1)
          Padding(
            padding: const EdgeInsets.only(bottom: 12),
            child: Wrap(
              spacing: 8,
              runSpacing: 8,
              children: children.map((c) {
                final sel = c.id == child.id;
                return ChoiceChip(
                  label: Text('\${c.name} (\${c.section})'),
                  selected: sel,
                  onSelected: (_) => controller.setSelectedChild(c.id),
                );
              }).toList(),
            ),
          ),
        if (child.allergens.isNotEmpty)
          Container(
            margin: const EdgeInsets.only(bottom: 14),
            padding: const EdgeInsets.all(12),
            decoration: BoxDecoration(
              color: StatusLabel.colorFor(child.hasAnaphylaxis ? StatusTone.danger : StatusTone.warn, theme.brightness)
                  .withValues(alpha: 0.1),
              borderRadius: BorderRadius.circular(8),
              border: Border.all(
                color: StatusLabel.colorFor(child.hasAnaphylaxis ? StatusTone.danger : StatusTone.warn, theme.brightness)
                    .withValues(alpha: 0.35),
              ),
            ),
            child: Row(
              children: [
                Icon(
                  Icons.health_and_safety_outlined,
                  color: StatusLabel.colorFor(child.hasAnaphylaxis ? StatusTone.danger : StatusTone.warn, theme.brightness),
                ),
                const SizedBox(width: 10),
                Expanded(
                  child: Text(
                    'Canteen Allergy Guard Active for \${child.name}: \${child.allergens.map((a) => "\${a.allergen} (\${a.severity})").join(", ")}.',
                    style: theme.textTheme.bodySmall?.copyWith(fontWeight: FontWeight.w700),
                  ),
                ),
                TextButton(
                  onPressed: () => onNavigate('/canteen'),
                  child: const Text('Test Guard'),
                ),
              ],
            ),
          ),
        KpiStrip(
          metrics: [
            KpiMetric(
              label: 'Attendance',
              value: '\${att.toStringAsFixed(1)}%',
              note: 'Min \${controller.activeCampus.attendanceThreshold.toInt()}% required',
              tone: att < controller.activeCampus.attendanceThreshold ? StatusTone.danger : StatusTone.ok,
            ),
            KpiMetric(
              label: 'Standing',
              value: child.cgpa > 0 ? '\${child.cgpa.toStringAsFixed(2)} GPA' : '\${child.gpaOrPct.toStringAsFixed(1)}%',
              note: '\${child.merits} merit points',
              tone: StatusTone.info,
            ),
            KpiMetric(
              label: 'Canteen Wallet',
              value: wallet != null ? '\\$\${wallet.balance.toStringAsFixed(2)}' : 'N/A',
              note: wallet != null ? 'Daily cap \\$\${wallet.dailyLimit.toStringAsFixed(0)}' : 'No wallet',
              tone: StatusTone.ok,
            ),
            KpiMetric(
              label: 'Transport Route',
              value: child.routeName.isEmpty ? 'Day Scholar' : child.routeName,
              note: child.busStop.isEmpty ? 'No bus stop assigned' : child.busStop,
            ),
          ],
        ),
        const SizedBox(height: 14),
        Wrap(
          spacing: 10,
          runSpacing: 8,
          children: [
            FilledButton.icon(
              onPressed: () => ActionDialogs.showLeaveRequestDialog(context, controller, child),
              icon: const Icon(Icons.event_busy_outlined, size: 18),
              label: const Text('Request Student Leave'),
            ),
            if (wallet != null)
              OutlinedButton.icon(
                onPressed: () {
                  controller.topUpWallet(child.id, 25);
                  ScaffoldMessenger.of(context).showSnackBar(
                    SnackBar(content: Text('Added \\$25.00 to \${child.name} wallet.')),
                  );
                },
                icon: const Icon(Icons.add_card_outlined, size: 18),
                label: const Text('Top Up Wallet (+\\$25)'),
              ),
          ],
        ),
        const SizedBox(height: 16),
        _responsiveTwoCol(
          context,
          left: Card(
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text('Fee Invoices — \${child.name}', style: theme.textTheme.titleSmall?.copyWith(fontWeight: FontWeight.w700)),
                  const SizedBox(height: 8),
                  if (invoices.isEmpty)
                    const Text('No invoices assigned.', style: TextStyle(fontSize: 13))
                  else
                    ...invoices.map((inv) {
                      final st = SchoolRules.deriveInvoiceStatus(inv, SchoolController.todayIso);
                      final bal = (inv.totalAmount - inv.paidAmount).clamp(0, double.infinity).toDouble();
                      return ListTile(
                        dense: true,
                        contentPadding: EdgeInsets.zero,
                        title: Text('\${inv.number} · \${inv.item}', style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w600)),
                        subtitle: Text('Due \${inv.dueOn} · Bal \\$\${bal.toStringAsFixed(2)}', style: const TextStyle(fontSize: 12)),
                        trailing: bal > 0
                            ? FilledButton.tonal(
                                onPressed: () => controller.recordInvoicePayment(inv.id, bal),
                                child: Text('Pay \\$\${bal.toStringAsFixed(0)}'),
                              )
                            : StatusLabel(label: st, tone: StatusLabel.toneFor(st)),
                      );
                    }),
                ],
              ),
            ),
          ),
          right: Card(
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text('Published Report Card', style: theme.textTheme.titleSmall?.copyWith(fontWeight: FontWeight.w700)),
                  const SizedBox(height: 8),
                  if (results.isEmpty)
                    const Text('No published results yet for this term.', style: TextStyle(fontSize: 13))
                  else
                    ...results.map((r) {
                      final band = SchoolRules.resolveGradeBand(r.percentage);
                      return ListTile(
                        dense: true,
                        contentPadding: EdgeInsets.zero,
                        title: Text('\${r.course} — \${r.title}', style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w600)),
                        subtitle: Text('\${r.credits} credits · \${r.percentage.toStringAsFixed(1)}%', style: const TextStyle(fontSize: 12)),
                        trailing: Text(
                          '\${band.letter} (\${band.point.toStringAsFixed(1)})',
                          style: const TextStyle(fontWeight: FontWeight.w700),
                        ),
                      );
                    }),
                ],
              ),
            ),
          ),
        ),
        const SizedBox(height: 16),
        _ptmCard(context, ptm, allowBook: true),
      ],
    );
  }

  /* ================= 4. STUDENT DASHBOARD ================= */
  Widget _buildStudentDashboard(BuildContext context) {
    final theme = Theme.of(context);
    final stu = controller.currentStudent;
    final att = SchoolRules.calcAttendancePct(stu.attendanceHistory) ?? 100.0;
    final assignments = controller.campusAssignments;
    final loans = controller.campusLoans.where((l) => !l.isReturned).toList();
    final results = controller.campusResults.where((r) => r.studentId == stu.id).toList();
    final drives = controller.campusPlacements;
    final timetable = controller.campusTimetable.take(4).toList();

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        KpiStrip(
          metrics: [
            KpiMetric(
              label: 'My Attendance',
              value: '\${att.toStringAsFixed(1)}%',
              note: stu.section,
              tone: att < controller.activeCampus.attendanceThreshold ? StatusTone.danger : StatusTone.ok,
            ),
            KpiMetric(
              label: 'Current Standing',
              value: stu.cgpa > 0 ? '\${stu.cgpa.toStringAsFixed(2)} CGPA' : '\${stu.gpaOrPct.toStringAsFixed(1)}%',
              note: '\${stu.merits} house merits',
              tone: StatusTone.info,
            ),
            KpiMetric(label: 'Assignments', value: '\${assignments.length}', note: 'Active coursework'),
            KpiMetric(
              label: 'Active Loans',
              value: '\${loans.length}',
              note: controller.activeCampus.isHigherEd ? '\${drives.length} placement drives' : 'Library circulation',
              tone: loans.isNotEmpty ? StatusTone.warn : StatusTone.ok,
            ),
          ],
        ),
        const SizedBox(height: 16),
        _responsiveTwoCol(
          context,
          left: Card(
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text('Upcoming Assignments', style: theme.textTheme.titleSmall?.copyWith(fontWeight: FontWeight.w700)),
                  const SizedBox(height: 8),
                  ...assignments.map(
                    (a) => ListTile(
                      dense: true,
                      contentPadding: EdgeInsets.zero,
                      title: Text('\${a.course}: \${a.title}', style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w600)),
                      subtitle: Text('Due \${a.dueOn} · \${a.maxPoints} pts', style: const TextStyle(fontSize: 12)),
                      trailing: FilledButton.tonal(
                        onPressed: () {
                          controller.submitAssignment(a.id, stu.id);
                          ScaffoldMessenger.of(context).showSnackBar(
                            SnackBar(content: Text('Submitted "\${a.title}".')),
                          );
                        },
                        child: const Text('Submit'),
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ),
          right: Card(
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text('Today Schedule & Recent Grades', style: theme.textTheme.titleSmall?.copyWith(fontWeight: FontWeight.w700)),
                  const SizedBox(height: 8),
                  ...timetable.map(
                    (t) => ListTile(
                      dense: true,
                      contentPadding: EdgeInsets.zero,
                      leading: const Icon(Icons.schedule_outlined, size: 18),
                      title: Text('\${t.course} · \${t.room}', style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w600)),
                      subtitle: Text('\${t.day} · \${t.period} · \${t.teacher}', style: const TextStyle(fontSize: 12)),
                    ),
                  ),
                  if (results.isNotEmpty) ...[
                    const Divider(),
                    ...results.map((r) {
                      final band = SchoolRules.resolveGradeBand(r.percentage);
                      return Padding(
                        padding: const EdgeInsets.symmetric(vertical: 4),
                        child: Row(
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: [
                            Expanded(child: Text('\${r.course} — \${r.title}', style: const TextStyle(fontSize: 12))),
                            Text('\${r.percentage.toStringAsFixed(0)}% (\${band.letter})', style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w700)),
                          ],
                        ),
                      );
                    }),
                  ],
                ],
              ),
            ),
          ),
        ),
        const SizedBox(height: 16),
        if (controller.activeCampus.isHigherEd && drives.isNotEmpty)
          Card(
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      Expanded(child: Text('Employer Placement Drives', style: theme.textTheme.titleSmall?.copyWith(fontWeight: FontWeight.w700))),
                      TextButton(onPressed: () => onNavigate('/partners'), child: const Text('View Drives')),
                    ],
                  ),
                  ...drives.map((d) {
                    final eligible = stu.cgpa >= d.minCgpa;
                    return ListTile(
                      dense: true,
                      contentPadding: EdgeInsets.zero,
                      title: Text('\${d.company} — \${d.role}', style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w600)),
                      subtitle: Text('\${d.packageLabel} · Min CGPA \${d.minCgpa.toStringAsFixed(1)} · Deadline \${d.deadline}', style: const TextStyle(fontSize: 12)),
                      trailing: StatusLabel(
                        label: eligible ? 'Eligible' : 'Below CGPA',
                        tone: eligible ? StatusTone.ok : StatusTone.danger,
                      ),
                    );
                  }),
                ],
              ),
            ),
          )
        else
          Card(
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      Expanded(child: Text('Library Loans & Live Fines', style: theme.textTheme.titleSmall?.copyWith(fontWeight: FontWeight.w700))),
                      TextButton(onPressed: () => onNavigate('/library'), child: const Text('Library')),
                    ],
                  ),
                  if (loans.isEmpty)
                    const Text('No active library loans.', style: TextStyle(fontSize: 13))
                  else
                    ...loans.map((l) {
                      final fine = SchoolRules.calcLibraryFine(l.dueOn, SchoolController.todayIso, l.finePerDay);
                      return ListTile(
                        dense: true,
                        contentPadding: EdgeInsets.zero,
                        title: Text(l.title, style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w600)),
                        subtitle: Text('Due \${l.dueOn} · Borrower: \${l.borrower}', style: const TextStyle(fontSize: 12)),
                        trailing: StatusLabel(
                          label: fine > 0 ? 'Fine \\$\${fine.toStringAsFixed(2)}' : 'On time',
                          tone: fine > 0 ? StatusTone.danger : StatusTone.ok,
                        ),
                      );
                    }),
                ],
              ),
            ),
          ),
      ],
    );
  }

  Widget _approvalRow(
    BuildContext context, {
    required String title,
    required String subtitle,
    required VoidCallback onApprove,
    VoidCallback? onReject,
  }) {
    return Container(
      padding: const EdgeInsets.symmetric(vertical: 8),
      decoration: BoxDecoration(
        border: Border(top: BorderSide(color: Theme.of(context).dividerColor)),
      ),
      child: Row(
        children: [
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(title, style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w600)),
                Text(subtitle, style: TextStyle(fontSize: 12, color: Theme.of(context).colorScheme.onSurface.withValues(alpha: 0.65))),
              ],
            ),
          ),
          const SizedBox(width: 8),
          if (onReject != null)
            TextButton(onPressed: onReject, child: const Text('Decline')),
          FilledButton.tonal(onPressed: onApprove, child: const Text('Approve')),
        ],
      ),
    );
  }

  Widget _ptmCard(BuildContext context, List<PtmSlotRecord> ptm, {required bool allowBook}) {
    final theme = Theme.of(context);
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Expanded(child: Text('PTM Conference Slots', style: theme.textTheme.titleSmall?.copyWith(fontWeight: FontWeight.w700))),
                TextButton(onPressed: () => onNavigate('/events'), child: const Text('All Events')),
              ],
            ),
            ...ptm.map(
              (p) => ListTile(
                dense: true,
                contentPadding: EdgeInsets.zero,
                title: Text('\${p.teacher} · \${p.room}', style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w600)),
                subtitle: Text('\${p.date} · \${p.time}', style: const TextStyle(fontSize: 12)),
                trailing: (allowBook && p.status == 'available')
                    ? FilledButton.tonal(
                        onPressed: () => controller.bookPtmSlot(p.id),
                        child: const Text('Book'),
                      )
                    : StatusLabel(label: p.status, tone: StatusLabel.toneFor(p.status)),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _noticesCard(BuildContext context) {
    final theme = Theme.of(context);
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Expanded(child: Text('Campus Notices', style: theme.textTheme.titleSmall?.copyWith(fontWeight: FontWeight.w700))),
                TextButton(onPressed: () => onNavigate('/comms'), child: const Text('Manage Notices')),
              ],
            ),
            ...controller.campusNotices.take(3).map(
              (n) => ListTile(
                dense: true,
                contentPadding: EdgeInsets.zero,
                title: Text(n.title, style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w600)),
                subtitle: Text('\${n.audience} · \${n.date} — \${n.body}', maxLines: 2, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 12)),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _responsiveTwoCol(BuildContext context, {required Widget left, required Widget right}) {
    return LayoutBuilder(
      builder: (context, constraints) {
        if (constraints.maxWidth >= 880) {
          return Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Expanded(child: left),
              const SizedBox(width: 16),
              Expanded(child: right),
            ],
          );
        }
        return Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            left,
            const SizedBox(height: 16),
            right,
          ],
        );
      },
    );
  }
}
`);

  add('lib/screens/students_screen.dart', 'Screens (24)', 'dart', 'Student Management System (SIS) with searchable Table/Cards, allergy alerts & profile inspector dialog', `
import 'package:flutter/material.dart';
import '../domain/school_rules.dart';
import '../models/school_models.dart';
import '../state/school_controller.dart';
import '../widgets/action_dialogs.dart';
import '../widgets/kpi_strip.dart';
import '../widgets/responsive_data_view.dart';
import '../widgets/status_label.dart';

class StudentsScreen extends StatelessWidget {
  const StudentsScreen({super.key, required this.controller});
  final SchoolController controller;

  @override
  Widget build(BuildContext context) {
    final students = controller.campusStudents;
    final lowAtt = students.where((s) => SchoolRules.isLowAttendance(SchoolRules.calcAttendancePct(s.attendanceHistory) ?? 100, threshold: controller.activeCampus.attendanceThreshold)).length;
    final anaphylaxis = students.where((s) => s.hasAnaphylaxis).length;
    final avgMerit = students.isEmpty ? 0 : (students.fold<int>(0, (a, b) => a + b.merits) / students.length).round();

    return SingleChildScrollView(
      padding: const EdgeInsets.all(20),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          KpiStrip(
            metrics: [
              KpiMetric(label: 'Campus Roster', value: '\${students.length}', note: '\${controller.activeCampus.code} loaded'),
              KpiMetric(label: 'Low Attendance', value: '\$lowAtt', note: 'Below \${controller.activeCampus.attendanceThreshold.toInt()}%', tone: lowAtt > 0 ? StatusTone.warn : StatusTone.ok),
              KpiMetric(label: 'Anaphylaxis Profiles', value: '\$anaphylaxis', note: 'Hard-blocked in canteen', tone: anaphylaxis > 0 ? StatusTone.danger : StatusTone.ok),
              KpiMetric(label: 'Avg House Merits', value: '\$avgMerit', note: 'Term standing', tone: StatusTone.info),
            ],
          ),
          const SizedBox(height: 16),
          ResponsiveDataView<StudentRecord>(
            items: students,
            searchHint: 'Search student name, admission no, guardian...',
            searchMatcher: (s, q) =>
                s.name.toLowerCase().contains(q) ||
                s.admissionNo.toLowerCase().contains(q) ||
                s.guardianName.toLowerCase().contains(q) ||
                s.section.toLowerCase().contains(q),
            onRowTap: (s) => ActionDialogs.showStudentProfile(context, controller, s),
            columns: const [
              DataColumn(label: Text('Student')),
              DataColumn(label: Text('Program / Section')),
              DataColumn(label: Text('Attendance')),
              DataColumn(label: Text('Standing')),
              DataColumn(label: Text('Allergy Profile')),
              DataColumn(label: Text('Guardian')),
              DataColumn(label: Text('Action')),
            ],
            rowCells: (s) {
              final att = SchoolRules.calcAttendancePct(s.attendanceHistory) ?? 100.0;
              final attTone = att < controller.activeCampus.attendanceThreshold ? StatusTone.danger : StatusTone.ok;
              return [
                DataCell(Column(
                  mainAxisAlignment: MainAxisAlignment.center,
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(s.name, style: const TextStyle(fontWeight: FontWeight.w600)),
                    Text(s.admissionNo, style: TextStyle(fontSize: 11, color: Theme.of(context).colorScheme.onSurface.withValues(alpha: 0.6))),
                  ],
                )),
                DataCell(Text('\${s.gradeOrProgram} · \${s.section}')),
                DataCell(StatusLabel(label: '\${att.toStringAsFixed(1)}%', tone: attTone)),
                DataCell(Text(s.cgpa > 0 ? '\${s.cgpa.toStringAsFixed(2)} GPA' : '\${s.gpaOrPct.toStringAsFixed(1)}%')),
                DataCell(
                  s.allergens.isEmpty
                      ? const StatusLabel(label: 'None', tone: StatusTone.neutral)
                      : StatusLabel(
                          label: s.allergens.map((a) => a.allergen).join(', '),
                          tone: s.hasAnaphylaxis ? StatusTone.danger : StatusTone.warn,
                        ),
                ),
                DataCell(Text(s.guardianName)),
                DataCell(TextButton(
                  onPressed: () => ActionDialogs.showStudentProfile(context, controller, s),
                  child: const Text('Inspect'),
                )),
              ];
            },
            cardBuilder: (ctx, s) {
              final att = SchoolRules.calcAttendancePct(s.attendanceHistory) ?? 100.0;
              return Card(
                child: InkWell(
                  borderRadius: BorderRadius.circular(8),
                  onTap: () => ActionDialogs.showStudentProfile(ctx, controller, s),
                  child: Padding(
                    padding: const EdgeInsets.all(14),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          children: [
                            Expanded(
                              child: Text('\${s.name} · \${s.admissionNo}', style: const TextStyle(fontWeight: FontWeight.w700)),
                            ),
                            StatusLabel(
                              label: '\${att.toStringAsFixed(1)}%',
                              tone: att < controller.activeCampus.attendanceThreshold ? StatusTone.danger : StatusTone.ok,
                            ),
                          ],
                        ),
                        const SizedBox(height: 6),
                        Text('\${s.gradeOrProgram} (\${s.section}) · Guardian: \${s.guardianName}', style: const TextStyle(fontSize: 12)),
                        const SizedBox(height: 6),
                        Wrap(
                          spacing: 12,
                          runSpacing: 6,
                          children: [
                            Text(s.cgpa > 0 ? '\${s.cgpa.toStringAsFixed(2)} CGPA' : '\${s.gpaOrPct.toStringAsFixed(1)}%', style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w600)),
                            if (s.allergens.isNotEmpty)
                              StatusLabel(
                                label: s.hasAnaphylaxis ? 'ANAPHYLAXIS: \${s.allergens.first.allergen}' : s.allergens.first.allergen,
                                tone: s.hasAnaphylaxis ? StatusTone.danger : StatusTone.warn,
                              ),
                          ],
                        ),
                      ],
                    ),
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

  add('lib/screens/admissions_screen.dart', 'Screens (24)', 'dart', 'Admissions pipeline with New Inquiry modal and status progression', `
import 'package:flutter/material.dart';
import '../models/school_models.dart';
import '../state/school_controller.dart';
import '../widgets/action_dialogs.dart';
import '../widgets/kpi_strip.dart';
import '../widgets/responsive_data_view.dart';
import '../widgets/status_label.dart';

class AdmissionsScreen extends StatelessWidget {
  const AdmissionsScreen({super.key, required this.controller});
  final SchoolController controller;

  static const _flow = ['inquiry', 'applied', 'offered', 'enrolled'];

  String? _nextStatus(String current) {
    final idx = _flow.indexOf(current);
    if (idx < 0 || idx >= _flow.length - 1) return null;
    return _flow[idx + 1];
  }

  @override
  Widget build(BuildContext context) {
    final items = controller.campusAdmissions;
    final enrolled = items.where((a) => a.status == 'enrolled').length;
    final offered = items.where((a) => a.status == 'offered').length;

    return SingleChildScrollView(
      padding: const EdgeInsets.all(20),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          KpiStrip(
            metrics: [
              KpiMetric(label: 'Active Pipeline', value: '\${items.length}', note: '\${controller.activeCampus.code} cycle'),
              KpiMetric(label: 'Offers Extended', value: '\$offered', tone: StatusTone.info),
              KpiMetric(label: 'Enrolled', value: '\$enrolled', tone: StatusTone.ok),
              KpiMetric(label: 'Waitlisted', value: '\${items.where((a) => a.status == "waitlisted").length}', tone: StatusTone.warn),
            ],
          ),
          const SizedBox(height: 16),
          ResponsiveDataView<AdmissionRecord>(
            items: items,
            searchHint: 'Search applicant, ref no, target program...',
            searchMatcher: (a, q) =>
                a.applicant.toLowerCase().contains(q) ||
                a.refNo.toLowerCase().contains(q) ||
                a.target.toLowerCase().contains(q),
            toolbarTrailing: FilledButton.icon(
              onPressed: () => ActionDialogs.showNewAdmissionDialog(context, controller),
              icon: const Icon(Icons.person_add_outlined, size: 18),
              label: const Text('New Inquiry'),
            ),
            columns: const [
              DataColumn(label: Text('Ref No')),
              DataColumn(label: Text('Applicant')),
              DataColumn(label: Text('Target')),
              DataColumn(label: Text('Source')),
              DataColumn(label: Text('Score')),
              DataColumn(label: Text('Status')),
              DataColumn(label: Text('Advance')),
            ],
            rowCells: (a) {
              final next = _nextStatus(a.status);
              return [
                DataCell(Text(a.refNo, style: const TextStyle(fontWeight: FontWeight.w600))),
                DataCell(Text(a.applicant)),
                DataCell(Text(a.target)),
                DataCell(Text(a.source)),
                DataCell(Text(a.score > 0 ? '\${a.score}' : '—')),
                DataCell(StatusLabel(label: a.status, tone: StatusLabel.toneFor(a.status))),
                DataCell(
                  next == null
                      ? const Text('—')
                      : TextButton(
                          onPressed: () => controller.advanceApplicationStatus(a.id, next),
                          child: Text('→ \$next'),
                        ),
                ),
              ];
            },
            cardBuilder: (_, a) {
              final next = _nextStatus(a.status);
              return Card(
                child: Padding(
                  padding: const EdgeInsets.all(14),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        children: [
                          Expanded(child: Text('\${a.applicant} (\${a.refNo})', style: const TextStyle(fontWeight: FontWeight.w700))),
                          StatusLabel(label: a.status, tone: StatusLabel.toneFor(a.status)),
                        ],
                      ),
                      const SizedBox(height: 6),
                      Text('\${a.target} · Source: \${a.source} · Score: \${a.score > 0 ? a.score : "TBD"}', style: const TextStyle(fontSize: 12)),
                      if (next != null) ...[
                        const SizedBox(height: 8),
                        FilledButton.tonal(
                          onPressed: () => controller.advanceApplicationStatus(a.id, next),
                          child: Text('Move to \$next'),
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

  add('lib/screens/academics_screen.dart', 'Screens (24)', 'dart', 'Academic Management System: K-12 subjects & Higher-Ed credit offerings', `
import 'package:flutter/material.dart';
import '../models/school_models.dart';
import '../state/school_controller.dart';
import '../widgets/kpi_strip.dart';
import '../widgets/responsive_data_view.dart';
import '../widgets/status_label.dart';

class AcademicsScreen extends StatelessWidget {
  const AcademicsScreen({super.key, required this.controller});
  final SchoolController controller;

  @override
  Widget build(BuildContext context) {
    final offerings = controller.campusOfferings;
    final avgScore = offerings.isEmpty ? 0.0 : offerings.fold<double>(0, (a, b) => a + b.avgScore) / offerings.length;
    final totalEnrolled = offerings.fold<int>(0, (a, b) => a + b.enrolled);

    return SingleChildScrollView(
      padding: const EdgeInsets.all(20),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          KpiStrip(
            metrics: [
              KpiMetric(label: controller.activeCampus.isHigherEd ? 'Credit Courses' : 'Active Subjects', value: '\${offerings.length}', note: controller.activeCampus.term),
              KpiMetric(label: 'Total Seats Filled', value: '\$totalEnrolled'),
              KpiMetric(label: 'Mean Score', value: '\${avgScore.toStringAsFixed(1)}%', tone: avgScore >= 82 ? StatusTone.ok : StatusTone.info),
              KpiMetric(label: 'Campus Model', value: controller.activeCampus.type.toUpperCase()),
            ],
          ),
          const SizedBox(height: 16),
          ResponsiveDataView<OfferingRecord>(
            items: offerings,
            searchHint: 'Search code, title, instructor, room...',
            searchMatcher: (o, q) =>
                o.code.toLowerCase().contains(q) ||
                o.title.toLowerCase().contains(q) ||
                o.instructor.toLowerCase().contains(q) ||
                o.section.toLowerCase().contains(q),
            columns: const [
              DataColumn(label: Text('Code')),
              DataColumn(label: Text('Title')),
              DataColumn(label: Text('Section')),
              DataColumn(label: Text('Instructor')),
              DataColumn(label: Text('Room / Schedule')),
              DataColumn(label: Text('Avg Score')),
              DataColumn(label: Text('Status')),
            ],
            rowCells: (o) => [
              DataCell(Text(o.code, style: const TextStyle(fontWeight: FontWeight.w700))),
              DataCell(Text('\${o.title}\${o.credits > 0 ? " (\${o.credits} cr)" : ""}')),
              DataCell(Text(o.section)),
              DataCell(Text(o.instructor)),
              DataCell(Text('\${o.room} · \${o.schedule}')),
              DataCell(Text('\${o.avgScore.toStringAsFixed(1)}%')),
              DataCell(StatusLabel(label: o.status, tone: StatusLabel.toneFor(o.status))),
            ],
            cardBuilder: (_, o) => Card(
              child: Padding(
                padding: const EdgeInsets.all(14),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        Expanded(child: Text('\${o.code} — \${o.title}', style: const TextStyle(fontWeight: FontWeight.w700))),
                        StatusLabel(label: o.status, tone: StatusLabel.toneFor(o.status)),
                      ],
                    ),
                    const SizedBox(height: 6),
                    Text('Section \${o.section} · \${o.instructor} · \${o.room}', style: const TextStyle(fontSize: 12)),
                    const SizedBox(height: 4),
                    Text('\${o.schedule} · \${o.enrolled} enrolled · Avg \${o.avgScore.toStringAsFixed(1)}%', style: const TextStyle(fontSize: 12)),
                  ],
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }
}
`);

  add('lib/screens/timetable_screen.dart', 'Screens (24)', 'dart', 'Clash-free weekly bell timetable and teacher substitutions', `
import 'package:flutter/material.dart';
import '../models/school_models.dart';
import '../state/school_controller.dart';
import '../widgets/kpi_strip.dart';
import '../widgets/responsive_data_view.dart';
import '../widgets/status_label.dart';

class TimetableScreen extends StatelessWidget {
  const TimetableScreen({super.key, required this.controller});
  final SchoolController controller;

  @override
  Widget build(BuildContext context) {
    final rows = controller.campusTimetable;
    final subs = rows.where((r) => r.substitution).length;

    return SingleChildScrollView(
      padding: const EdgeInsets.all(20),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          KpiStrip(
            metrics: [
              KpiMetric(label: 'Scheduled Periods', value: '\${rows.length}', note: 'Clash-free verified'),
              KpiMetric(label: 'Substitutions', value: '\$subs', tone: subs > 0 ? StatusTone.warn : StatusTone.ok),
              KpiMetric(label: 'Campus', value: controller.activeCampus.code),
            ],
          ),
          const SizedBox(height: 16),
          ResponsiveDataView<TimetableSlot>(
            items: rows,
            searchHint: 'Search day, course, teacher, room...',
            searchMatcher: (r, q) =>
                r.day.toLowerCase().contains(q) ||
                r.course.toLowerCase().contains(q) ||
                r.teacher.toLowerCase().contains(q) ||
                r.section.toLowerCase().contains(q),
            columns: const [
              DataColumn(label: Text('Day')),
              DataColumn(label: Text('Period')),
              DataColumn(label: Text('Section')),
              DataColumn(label: Text('Course')),
              DataColumn(label: Text('Teacher')),
              DataColumn(label: Text('Room')),
              DataColumn(label: Text('Status')),
            ],
            rowCells: (r) => [
              DataCell(Text(r.day, style: const TextStyle(fontWeight: FontWeight.w600))),
              DataCell(Text(r.period)),
              DataCell(Text(r.section)),
              DataCell(Text(r.course)),
              DataCell(Text(r.teacher)),
              DataCell(Text(r.room)),
              DataCell(StatusLabel(label: r.substitution ? 'Substitution' : 'Regular', tone: r.substitution ? StatusTone.warn : StatusTone.ok)),
            ],
            cardBuilder: (_, r) => Card(
              child: ListTile(
                title: Text('\${r.course} · Section \${r.section}', style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 14)),
                subtitle: Text('\${r.day} · \${r.period} · \${r.teacher} · \${r.room}', style: const TextStyle(fontSize: 12)),
                trailing: StatusLabel(label: r.substitution ? 'Sub' : 'OK', tone: r.substitution ? StatusTone.warn : StatusTone.ok),
              ),
            ),
          ),
        ],
      ),
    );
  }
}
`);

  add('lib/screens/attendance_screen.dart', 'Screens (24)', 'dart', 'Interactive P/A/L/E/H/OD attendance register with live weighted rules and leave approvals', `
import 'package:flutter/material.dart';
import '../domain/school_rules.dart';
import '../state/school_controller.dart';
import '../widgets/kpi_strip.dart';
import '../widgets/status_label.dart';

class AttendanceScreen extends StatelessWidget {
  const AttendanceScreen({super.key, required this.controller});
  final SchoolController controller;

  static const _codes = ['P', 'A', 'L', 'E', 'H', 'OD'];

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final sessions = controller.campusAttendanceSessions;
    final leaves = controller.campusStudentLeaves;

    return SingleChildScrollView(
      padding: const EdgeInsets.all(20),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          KpiStrip(
            metrics: [
              KpiMetric(label: 'Active Sessions', value: '\${sessions.length}', note: 'P/L/OD=1 · H=0.5 · A=0 · E=excl.'),
              KpiMetric(label: 'Threshold', value: '\${controller.activeCampus.attendanceThreshold.toInt()}%', tone: StatusTone.info),
              KpiMetric(
                label: 'Pending Student Leaves',
                value: '\${leaves.where((l) => l.status == "pending").length}',
                tone: leaves.any((l) => l.status == 'pending') ? StatusTone.warn : StatusTone.ok,
              ),
            ],
          ),
          const SizedBox(height: 16),
          ...sessions.map((sess) {
            final pct = SchoolRules.calcAttendancePct(sess.entries.map((e) => e.code).toList()) ?? 100.0;
            return Padding(
              padding: const EdgeInsets.only(bottom: 16),
              child: Card(
                child: Padding(
                  padding: const EdgeInsets.all(16),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Wrap(
                        spacing: 12,
                        runSpacing: 8,
                        alignment: WrapAlignment.spaceBetween,
                        crossAxisAlignment: WrapCrossAlignment.center,
                        children: [
                          Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text('\${sess.course} · Section \${sess.section} (\${sess.period})', style: theme.textTheme.titleSmall?.copyWith(fontWeight: FontWeight.w700)),
                              Text('\${sess.date} · Taken by \${sess.takenBy} · Weighted: \${pct.toStringAsFixed(1)}%', style: theme.textTheme.bodySmall),
                            ],
                          ),
                          Row(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              StatusLabel(label: sess.status, tone: StatusLabel.toneFor(sess.status)),
                              if (sess.status != 'submitted') ...[
                                const SizedBox(width: 10),
                                FilledButton.tonal(
                                  onPressed: () => controller.submitAttendanceSession(sess.id),
                                  child: const Text('Submit Register'),
                                ),
                              ],
                            ],
                          ),
                        ],
                      ),
                      const Divider(height: 20),
                      ...sess.entries.map((entry) {
                        final stu = controller.studentById(entry.studentId);
                        final stuName = stu?.name ?? entry.studentId;
                        return Padding(
                          padding: const EdgeInsets.only(bottom: 10),
                          child: Wrap(
                            spacing: 10,
                            runSpacing: 6,
                            crossAxisAlignment: WrapCrossAlignment.center,
                            alignment: WrapAlignment.spaceBetween,
                            children: [
                              Text(stuName, style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 13)),
                              Wrap(
                                spacing: 4,
                                children: _codes.map((code) {
                                  final sel = entry.code == code;
                                  return ChoiceChip(
                                    label: Text(code, style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w700)),
                                    selected: sel,
                                    visualDensity: VisualDensity.compact,
                                    onSelected: (_) => controller.markAttendance(sess.id, entry.studentId, code),
                                  );
                                }).toList(),
                              ),
                            ],
                          ),
                        );
                      }),
                    ],
                  ),
                ),
              ),
            );
          }),
          Card(
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text('Student Leave Requests', style: theme.textTheme.titleSmall?.copyWith(fontWeight: FontWeight.w700)),
                  const SizedBox(height: 8),
                  if (leaves.isEmpty)
                    const Text('No student leave requests for this campus.', style: TextStyle(fontSize: 13))
                  else
                    ...leaves.map((l) => ListTile(
                          dense: true,
                          contentPadding: EdgeInsets.zero,
                          title: Text(l.studentName, style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 13)),
                          subtitle: Text('\${l.from} → \${l.to} · \${l.reason}', style: const TextStyle(fontSize: 12)),
                          trailing: l.status == 'pending'
                              ? FilledButton.tonal(
                                  onPressed: () => controller.reviewStudentLeave(l.id, 'approved'),
                                  child: const Text('Approve'),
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

  add('lib/screens/exams_screen.dart', 'Screens (24)', 'dart', 'Examinations: weight cap <=100% validation, published results, grade bands & GPA', `
import 'package:flutter/material.dart';
import '../domain/school_rules.dart';
import '../models/school_models.dart';
import '../state/school_controller.dart';
import '../widgets/kpi_strip.dart';
import '../widgets/responsive_data_view.dart';
import '../widgets/status_label.dart';

class ExamsScreen extends StatelessWidget {
  const ExamsScreen({super.key, required this.controller});
  final SchoolController controller;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final exams = controller.campusExams;
    final results = controller.campusResults;
    final gpa = SchoolRules.calcTermGpa(results.map((r) => (credits: r.credits, gradePoint: SchoolRules.resolveGradeBand(r.percentage).point, status: r.status)).toList());

    return SingleChildScrollView(
      padding: const EdgeInsets.all(20),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          KpiStrip(
            metrics: [
              KpiMetric(label: 'Exam Cycles', value: '\${exams.length}', note: '100% weight cap enforced'),
              KpiMetric(label: 'Published Results', value: '\${results.length}'),
              KpiMetric(label: 'Term GPA Mean', value: gpa != null ? gpa.toStringAsFixed(2) : '—', tone: StatusTone.info),
            ],
          ),
          const SizedBox(height: 16),
          Card(
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text('Assessment Plans & Weight Cap Validation', style: theme.textTheme.titleSmall?.copyWith(fontWeight: FontWeight.w700)),
                  const SizedBox(height: 8),
                  ...exams.map((e) {
                    final total = e.weights.fold<double>(0, (a, b) => a + b.weight);
                    final valid = SchoolRules.validateWeightsCap(e.weights.map((w) => w.weight).toList());
                    return ListTile(
                      dense: true,
                      contentPadding: EdgeInsets.zero,
                      title: Text('\${e.name} — \${e.course}', style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 13)),
                      subtitle: Text('\${e.date} · \${e.weights.map((w) => "\${w.label} \${w.weight.toInt()}%").join(" + ")}', style: const TextStyle(fontSize: 12)),
                      trailing: StatusLabel(
                        label: valid ? '\${total.toInt()}% valid' : '\${total.toInt()}% OVER CAP',
                        tone: valid ? StatusTone.ok : StatusTone.danger,
                      ),
                    );
                  }),
                ],
              ),
            ),
          ),
          const SizedBox(height: 16),
          ResponsiveDataView<CourseResultRecord>(
            items: results,
            searchHint: 'Search course, title, student...',
            searchMatcher: (r, q) => r.course.toLowerCase().contains(q) || r.title.toLowerCase().contains(q),
            columns: const [
              DataColumn(label: Text('Course')),
              DataColumn(label: Text('Title')),
              DataColumn(label: Text('Student')),
              DataColumn(label: Text('Credits')),
              DataColumn(label: Text('Score %')),
              DataColumn(label: Text('Grade Band')),
              DataColumn(label: Text('Status')),
            ],
            rowCells: (r) {
              final band = SchoolRules.resolveGradeBand(r.percentage);
              final stu = controller.studentById(r.studentId);
              return [
                DataCell(Text(r.course, style: const TextStyle(fontWeight: FontWeight.w700))),
                DataCell(Text(r.title)),
                DataCell(Text(stu?.name ?? r.studentId)),
                DataCell(Text('\${r.credits}')),
                DataCell(Text('\${r.percentage.toStringAsFixed(1)}%')),
                DataCell(Text('\${band.letter} (\${band.point.toStringAsFixed(1)})', style: const TextStyle(fontWeight: FontWeight.w700))),
                DataCell(StatusLabel(label: r.status, tone: StatusLabel.toneFor(r.status))),
              ];
            },
            cardBuilder: (_, r) {
              final band = SchoolRules.resolveGradeBand(r.percentage);
              final stu = controller.studentById(r.studentId);
              return Card(
                child: ListTile(
                  title: Text('\${r.course} — \${r.title}', style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 13)),
                  subtitle: Text('\${stu?.name ?? r.studentId} · \${r.credits} cr · \${r.percentage.toStringAsFixed(1)}%', style: const TextStyle(fontSize: 12)),
                  trailing: Text('\${band.letter} (\${band.point.toStringAsFixed(1)})', style: const TextStyle(fontWeight: FontWeight.w700)),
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

  add('lib/screens/lms_screen.dart', 'Screens (24)', 'dart', 'LMS assignments and interactive submission grading queue', `
import 'package:flutter/material.dart';
import '../models/school_models.dart';
import '../state/school_controller.dart';
import '../widgets/action_dialogs.dart';
import '../widgets/kpi_strip.dart';
import '../widgets/responsive_data_view.dart';
import '../widgets/status_label.dart';

class LmsScreen extends StatelessWidget {
  const LmsScreen({super.key, required this.controller});
  final SchoolController controller;

  @override
  Widget build(BuildContext context) {
    final assignments = controller.campusAssignments;
    final submissions = controller.campusSubmissions;
    final pending = submissions.where((s) => s.status != 'graded').length;

    return SingleChildScrollView(
      padding: const EdgeInsets.all(20),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          KpiStrip(
            metrics: [
              KpiMetric(label: 'Assignments', value: '\${assignments.length}'),
              KpiMetric(label: 'Submissions', value: '\${submissions.length}'),
              KpiMetric(label: 'Awaiting Grade', value: '\$pending', tone: pending > 0 ? StatusTone.warn : StatusTone.ok),
            ],
          ),
          const SizedBox(height: 16),
          Card(
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text('Active Assignments', style: Theme.of(context).textTheme.titleSmall?.copyWith(fontWeight: FontWeight.w700)),
                  const SizedBox(height: 8),
                  ...assignments.map((a) => ListTile(
                        dense: true,
                        contentPadding: EdgeInsets.zero,
                        title: Text('\${a.course} — \${a.title}', style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 13)),
                        subtitle: Text('Section \${a.section} · Due \${a.dueOn} · \${a.submittedCount}/\${a.totalCount} submitted', style: const TextStyle(fontSize: 12)),
                        trailing: StatusLabel(label: a.status, tone: StatusLabel.toneFor(a.status)),
                      )),
                ],
              ),
            ),
          ),
          const SizedBox(height: 16),
          ResponsiveDataView<SubmissionRecord>(
            items: submissions,
            searchHint: 'Search student or feedback...',
            searchMatcher: (s, q) => s.studentName.toLowerCase().contains(q) || s.feedback.toLowerCase().contains(q),
            columns: const [
              DataColumn(label: Text('Student')),
              DataColumn(label: Text('Submitted')),
              DataColumn(label: Text('Score')),
              DataColumn(label: Text('Feedback')),
              DataColumn(label: Text('Status')),
              DataColumn(label: Text('Action')),
            ],
            rowCells: (s) => [
              DataCell(Text(s.studentName, style: const TextStyle(fontWeight: FontWeight.w600))),
              DataCell(Text(s.submittedAt)),
              DataCell(Text(s.score != null ? '\${s.score!.toStringAsFixed(0)}/\${s.maxPoints}' : '—/\${s.maxPoints}')),
              DataCell(Text(s.feedback.isEmpty ? 'Pending review' : s.feedback)),
              DataCell(StatusLabel(label: s.status, tone: StatusLabel.toneFor(s.status))),
              DataCell(FilledButton.tonal(
                onPressed: () => ActionDialogs.showGradeSubmissionDialog(context, controller, s),
                child: Text(s.status == 'graded' ? 'Edit' : 'Grade'),
              )),
            ],
            cardBuilder: (ctx, s) => Card(
              child: ListTile(
                title: Text(s.studentName, style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 13)),
                subtitle: Text('\${s.submittedAt} · \${s.score != null ? "\${s.score!.toStringAsFixed(0)}/\${s.maxPoints}" : "Ungraded"} · \${s.feedback}', style: const TextStyle(fontSize: 12)),
                trailing: FilledButton.tonal(
                  onPressed: () => ActionDialogs.showGradeSubmissionDialog(ctx, controller, s),
                  child: const Text('Grade'),
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }
}
`);

  add('lib/screens/finance_screen.dart', 'Screens (24)', 'dart', 'Fee & Finance Management with live derived invoice status, payment allocation & expenses', `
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
              KpiMetric(label: 'Total Billed', value: '\\$\${billed.toStringAsFixed(0)}'),
              KpiMetric(label: 'Collected', value: '\\$\${paid.toStringAsFixed(0)}', tone: StatusTone.ok),
              KpiMetric(label: 'Overdue Invoices', value: '\$overdue', tone: overdue > 0 ? StatusTone.danger : StatusTone.ok),
              KpiMetric(label: 'Campus Expenses', value: '\\$\${expTotal.toStringAsFixed(0)}', tone: StatusTone.warn),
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
                DataCell(Text('\\$\${inv.totalAmount.toStringAsFixed(2)}')),
                DataCell(Text('\\$\${inv.paidAmount.toStringAsFixed(2)}')),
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
                          Expanded(child: Text('\${inv.number} · \${inv.studentName}', style: const TextStyle(fontWeight: FontWeight.w700))),
                          StatusLabel(label: st, tone: StatusLabel.toneFor(st)),
                        ],
                      ),
                      const SizedBox(height: 6),
                      Text('\${inv.item} · Paid \\$\${inv.paidAmount.toStringAsFixed(2)} of \\$\${inv.totalAmount.toStringAsFixed(2)} · Due \${inv.dueOn}', style: const TextStyle(fontSize: 12)),
                      if (bal > 0) ...[
                        const SizedBox(height: 8),
                        FilledButton.tonal(
                          onPressed: () => controller.recordInvoicePayment(inv.id, bal),
                          child: Text('Record Payment (\\$\${bal.toStringAsFixed(2)})'),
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
                        title: Text('\${e.ref} · \${e.vendor}', style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 13)),
                        subtitle: Text('\${e.category} · \${e.date}', style: const TextStyle(fontSize: 12)),
                        trailing: Text('\\$\${e.amount.toStringAsFixed(2)}', style: const TextStyle(fontWeight: FontWeight.w700)),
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

  add('lib/screens/canteen_screen.dart', 'Screens (24)', 'dart', 'Allergy-safe Canteen POS with patron selector, anaphylaxis HARD BLOCK, wallets & order log', `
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
              KpiMetric(label: 'Menu Items', value: '\${menu.length}'),
              KpiMetric(
                label: 'Patron Wallet',
                value: wallet != null ? '\\$\${wallet.balance.toStringAsFixed(2)}' : 'N/A',
                note: wallet != null ? 'Daily cap \\$\${wallet.dailyLimit.toStringAsFixed(0)}' : 'No wallet',
                tone: StatusTone.ok,
              ),
              KpiMetric(
                label: 'Allergen Guard',
                value: selectedStu.hasAnaphylaxis ? 'HARD BLOCK' : (selectedStu.allergens.isEmpty ? 'CLEAR' : 'WARN'),
                tone: selectedStu.hasAnaphylaxis ? StatusTone.danger : (selectedStu.allergens.isEmpty ? StatusTone.ok : StatusTone.warn),
              ),
              KpiMetric(label: 'Orders Today', value: '\${orders.length}'),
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
                            .map((s) => DropdownMenuItem(value: s.id, child: Text('\${s.name}\${s.hasAnaphylaxis ? " (ANAPHYLAXIS)" : ""}')))
                            .toList(),
                        onChanged: (v) => setState(() => _patronId = v),
                      ),
                    ],
                  ),
                  if (wallet != null)
                    OutlinedButton.icon(
                      onPressed: () => ctrl.topUpWallet(selectedStu.id, 20),
                      icon: const Icon(Icons.add_card_outlined, size: 18),
                      label: const Text('Top Up +\\$20'),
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
                            Text('\\$\${item.price.toStringAsFixed(2)}', style: const TextStyle(fontWeight: FontWeight.w700)),
                          ],
                        ),
                        const SizedBox(height: 4),
                        Text('\${item.category} · \${item.calories} kcal', style: theme.textTheme.bodySmall),
                        const SizedBox(height: 6),
                        Text(
                          item.allergens.isEmpty ? 'Allergens: None' : 'Allergens: \${item.allergens.join(", ")}',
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
                        title: Text('\${o.studentName} — \${o.itemName}', style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 13)),
                        subtitle: Text('\${o.channel} · \${o.orderedAt}\${o.note.isNotEmpty ? " · \${o.note}" : ""}', style: const TextStyle(fontSize: 12)),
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
`);
}
