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
                  '${profile.name} — ${profile.title}',
                  style: theme.textTheme.titleSmall?.copyWith(fontWeight: FontWeight.w700),
                ),
                Text(
                  '${controller.activeCampus.name} (${controller.activeCampus.code}) · ${controller.activeCampus.term}',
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
        label: '${s.name} (${s.section})',
        value: pct,
        displayValue: '${pct.toStringAsFixed(1)}%',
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
              value: '${controller.activeCampus.studentCount}',
              note: '${students.length} loaded · ${lowAttStudents.length} below ${controller.activeCampus.attendanceThreshold.toInt()}%',
              tone: lowAttStudents.isNotEmpty ? StatusTone.warn : StatusTone.ok,
            ),
            KpiMetric(
              label: 'Fee Recovery',
              value: '${recoveryPct.toStringAsFixed(1)}%',
              note: '\$${paidTotal.toStringAsFixed(0)} of \$${billedTotal.toStringAsFixed(0)} collected',
              tone: overdueTotal > 0 ? StatusTone.warn : StatusTone.ok,
            ),
            KpiMetric(
              label: 'Pending Approvals',
              value: '$pendingApprovals',
              note: '${staffLeaves.length} staff · ${studentLeaves.length} leave · ${outpasses.length + gatePasses.length} passes',
              tone: pendingApprovals > 0 ? StatusTone.info : StatusTone.ok,
            ),
            KpiMetric(
              label: 'Compliance Alerts',
              value: '${expiringFleet.length + reorderItems.length}',
              note: '${expiringFleet.length} fleet · ${reorderItems.length} stock reorder',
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
            centerValue: '${recoveryPct.toStringAsFixed(0)}%',
            centerLabel: 'collected',
            slices: [
              DonutSlice(label: 'Collected', value: paidTotal, color: CampusPalette.ok, displayValue: '\$${paidTotal.toStringAsFixed(0)}'),
              DonutSlice(label: 'Partially Paid', value: partialTotal, color: CampusPalette.warn, displayValue: '\$${partialTotal.toStringAsFixed(0)}'),
              DonutSlice(label: 'Overdue', value: overdueTotal, color: CampusPalette.danger, displayValue: '\$${overdueTotal.toStringAsFixed(0)}'),
              DonutSlice(label: 'Issued', value: issuedTotal, color: CampusPalette.info, displayValue: '\$${issuedTotal.toStringAsFixed(0)}'),
            ],
          ),
          right: BarChartCard(
            title: 'Attendance Snapshot',
            subtitle: 'Threshold: ${controller.activeCampus.attendanceThreshold.toInt()}% (E excluded, H = 0.5)',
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
                      label: pendingApprovals == 0 ? 'All Clear' : '$pendingApprovals pending',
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
                      title: 'Staff Leave · ${l.staffName}',
                      subtitle: '${l.type} (${l.days}d) · ${l.from} → ${l.to}',
                      onApprove: () => controller.reviewStaffLeave(l.id, 'approved'),
                      onReject: () => controller.reviewStaffLeave(l.id, 'rejected'),
                    ),
                  ),
                  ...studentLeaves.map(
                    (l) => _approvalRow(
                      context,
                      title: 'Student Leave · ${l.studentName}',
                      subtitle: '${l.reason} · ${l.from} → ${l.to}',
                      onApprove: () => controller.reviewStudentLeave(l.id, 'approved'),
                      onReject: () => controller.reviewStudentLeave(l.id, 'rejected'),
                    ),
                  ),
                  ...outpasses.map(
                    (o) => _approvalRow(
                      context,
                      title: 'Hostel Outpass · ${o.studentName}',
                      subtitle: '${o.hostel} · ${o.reason}',
                      onApprove: () => controller.updateOutpassStatus(o.id, 'approved'),
                    ),
                  ),
                  ...gatePasses.map(
                    (g) => _approvalRow(
                      context,
                      title: 'Early Gate Pass · ${g.studentName}',
                      subtitle: '${g.reason} · ${g.exitAt}',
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
                      title: Text('${v.regNo} · ${v.route}', style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w600)),
                      subtitle: Text('Insurance due in ${v.daysToInsuranceExpiry} days', style: const TextStyle(fontSize: 12)),
                      trailing: TextButton(onPressed: () => onNavigate('/transport'), child: const Text('Fleet')),
                    ),
                  ),
                  ...reorderItems.map(
                    (i) => ListTile(
                      dense: true,
                      contentPadding: EdgeInsets.zero,
                      leading: const Icon(Icons.inventory_2_outlined, size: 18, color: CampusPalette.danger),
                      title: Text(i.name, style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w600)),
                      subtitle: Text('${i.onHand} ${i.unit} left (reorder at ${i.reorderAt})', style: const TextStyle(fontSize: 12)),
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
                      subtitle: Text('${a.table} · ${a.action} · ${a.actor} (${a.time})', style: const TextStyle(fontSize: 11)),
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
        label: '${o.code} · ${o.section}',
        value: o.avgScore,
        displayValue: '${o.avgScore.toStringAsFixed(1)}%',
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
                    'Unified Person Identity — ${persona.dualRoleNote}',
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
            KpiMetric(label: 'Assigned Offerings', value: '${offerings.length}', note: '${controller.activeCampus.term}'),
            KpiMetric(
              label: 'Grading Queue',
              value: '${ungraded.length}',
              note: '${submissions.length} total submissions',
              tone: ungraded.isNotEmpty ? StatusTone.warn : StatusTone.ok,
            ),
            KpiMetric(label: 'Today Classes', value: '${tt.length}', note: 'Clash-free schedule'),
            KpiMetric(label: 'PTM Slots', value: '${ptm.where((p) => p.status == "booked").length}/${ptm.length}', note: 'Booked parent meetings', tone: StatusTone.info),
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
                        subtitle: Text('Submitted ${s.submittedAt} · Max ${s.maxPoints} pts', style: const TextStyle(fontSize: 12)),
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
                      title: Text('${t.course} · Section ${t.section}', style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w600)),
                      subtitle: Text('${t.day} · ${t.period} · ${t.room}', style: const TextStyle(fontSize: 12)),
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
                  label: Text('${c.name} (${c.section})'),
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
                    'Canteen Allergy Guard Active for ${child.name}: ${child.allergens.map((a) => "${a.allergen} (${a.severity})").join(", ")}.',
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
              value: '${att.toStringAsFixed(1)}%',
              note: 'Min ${controller.activeCampus.attendanceThreshold.toInt()}% required',
              tone: att < controller.activeCampus.attendanceThreshold ? StatusTone.danger : StatusTone.ok,
            ),
            KpiMetric(
              label: 'Standing',
              value: child.cgpa > 0 ? '${child.cgpa.toStringAsFixed(2)} GPA' : '${child.gpaOrPct.toStringAsFixed(1)}%',
              note: '${child.merits} merit points',
              tone: StatusTone.info,
            ),
            KpiMetric(
              label: 'Canteen Wallet',
              value: wallet != null ? '\$${wallet.balance.toStringAsFixed(2)}' : 'N/A',
              note: wallet != null ? 'Daily cap \$${wallet.dailyLimit.toStringAsFixed(0)}' : 'No wallet',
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
                    SnackBar(content: Text('Added \$25.00 to ${child.name} wallet.')),
                  );
                },
                icon: const Icon(Icons.add_card_outlined, size: 18),
                label: const Text('Top Up Wallet (+\$25)'),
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
                  Text('Fee Invoices — ${child.name}', style: theme.textTheme.titleSmall?.copyWith(fontWeight: FontWeight.w700)),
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
                        title: Text('${inv.number} · ${inv.item}', style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w600)),
                        subtitle: Text('Due ${inv.dueOn} · Bal \$${bal.toStringAsFixed(2)}', style: const TextStyle(fontSize: 12)),
                        trailing: bal > 0
                            ? FilledButton.tonal(
                                onPressed: () => controller.recordInvoicePayment(inv.id, bal),
                                child: Text('Pay \$${bal.toStringAsFixed(0)}'),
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
                        title: Text('${r.course} — ${r.title}', style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w600)),
                        subtitle: Text('${r.credits} credits · ${r.percentage.toStringAsFixed(1)}%', style: const TextStyle(fontSize: 12)),
                        trailing: Text(
                          '${band.letter} (${band.point.toStringAsFixed(1)})',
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
              value: '${att.toStringAsFixed(1)}%',
              note: stu.section,
              tone: att < controller.activeCampus.attendanceThreshold ? StatusTone.danger : StatusTone.ok,
            ),
            KpiMetric(
              label: 'Current Standing',
              value: stu.cgpa > 0 ? '${stu.cgpa.toStringAsFixed(2)} CGPA' : '${stu.gpaOrPct.toStringAsFixed(1)}%',
              note: '${stu.merits} house merits',
              tone: StatusTone.info,
            ),
            KpiMetric(label: 'Assignments', value: '${assignments.length}', note: 'Active coursework'),
            KpiMetric(
              label: 'Active Loans',
              value: '${loans.length}',
              note: controller.activeCampus.isHigherEd ? '${drives.length} placement drives' : 'Library circulation',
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
                      title: Text('${a.course}: ${a.title}', style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w600)),
                      subtitle: Text('Due ${a.dueOn} · ${a.maxPoints} pts', style: const TextStyle(fontSize: 12)),
                      trailing: FilledButton.tonal(
                        onPressed: () {
                          controller.submitAssignment(a.id, stu.id);
                          ScaffoldMessenger.of(context).showSnackBar(
                            SnackBar(content: Text('Submitted "${a.title}".')),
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
                      title: Text('${t.course} · ${t.room}', style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w600)),
                      subtitle: Text('${t.day} · ${t.period} · ${t.teacher}', style: const TextStyle(fontSize: 12)),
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
                            Expanded(child: Text('${r.course} — ${r.title}', style: const TextStyle(fontSize: 12))),
                            Text('${r.percentage.toStringAsFixed(0)}% (${band.letter})', style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w700)),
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
                      title: Text('${d.company} — ${d.role}', style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w600)),
                      subtitle: Text('${d.packageLabel} · Min CGPA ${d.minCgpa.toStringAsFixed(1)} · Deadline ${d.deadline}', style: const TextStyle(fontSize: 12)),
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
                        subtitle: Text('Due ${l.dueOn} · Borrower: ${l.borrower}', style: const TextStyle(fontSize: 12)),
                        trailing: StatusLabel(
                          label: fine > 0 ? 'Fine \$${fine.toStringAsFixed(2)}' : 'On time',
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
                title: Text('${p.teacher} · ${p.room}', style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w600)),
                subtitle: Text('${p.date} · ${p.time}', style: const TextStyle(fontSize: 12)),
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
                subtitle: Text('${n.audience} · ${n.date} — ${n.body}', maxLines: 2, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 12)),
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
