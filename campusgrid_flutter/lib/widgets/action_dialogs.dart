import 'package:flutter/material.dart';
import '../domain/school_rules.dart';
import '../models/school_models.dart';
import '../state/school_controller.dart';
import 'status_label.dart';

class ActionDialogs {
  const ActionDialogs._();

  static void showStudentProfile(BuildContext context, SchoolController ctrl, StudentRecord stu) {
    final att = SchoolRules.calcAttendancePct(stu.attendanceHistory) ?? 100.0;
    final house = ctrl.houseById(stu.houseId);
    final wallet = ctrl.walletForStudent(stu.id);
    final loans = ctrl.campusLoans.where((l) => l.studentId == stu.id && !l.isReturned).toList();
    final invoices = ctrl.campusInvoices.where((i) => i.studentId == stu.id).toList();

    showDialog<void>(
      context: context,
      builder: (ctx) {
        final theme = Theme.of(ctx);
        return AlertDialog(
          title: Row(
            children: [
              CircleAvatar(
                radius: 20,
                backgroundColor: theme.colorScheme.primary.withValues(alpha: 0.14),
                child: Text(
                  stu.name.isNotEmpty ? stu.name[0] : 'S',
                  style: TextStyle(color: theme.colorScheme.primary, fontWeight: FontWeight.w700),
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(stu.name, style: theme.textTheme.titleMedium?.copyWith(fontWeight: FontWeight.w700)),
                    Text(
                      '${stu.admissionNo} · ${stu.gradeOrProgram} (${stu.section})',
                      style: theme.textTheme.bodySmall?.copyWith(
                        color: theme.colorScheme.onSurface.withValues(alpha: 0.65),
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
          content: SizedBox(
            width: 520,
            child: SingleChildScrollView(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                mainAxisSize: MainAxisSize.min,
                children: [
                  if (stu.hasAnaphylaxis)
                    Container(
                      width: double.infinity,
                      margin: const EdgeInsets.only(bottom: 12),
                      padding: const EdgeInsets.all(10),
                      decoration: BoxDecoration(
                        color: StatusLabel.colorFor(StatusTone.danger, theme.brightness).withValues(alpha: 0.12),
                        borderRadius: BorderRadius.circular(6),
                        border: Border.all(
                          color: StatusLabel.colorFor(StatusTone.danger, theme.brightness).withValues(alpha: 0.45),
                        ),
                      ),
                      child: Row(
                        children: [
                          Icon(Icons.warning_amber_rounded,
                              size: 18, color: StatusLabel.colorFor(StatusTone.danger, theme.brightness)),
                          const SizedBox(width: 8),
                          Expanded(
                            child: Text(
                              'ANAPHYLAXIS ALERT: ${stu.allergens.map((a) => "${a.allergen} (${a.severity})").join(", ")}',
                              style: TextStyle(
                                fontSize: 12,
                                fontWeight: FontWeight.w700,
                                color: StatusLabel.colorFor(StatusTone.danger, theme.brightness),
                              ),
                            ),
                          ),
                        ],
                      ),
                    )
                  else if (stu.allergens.isNotEmpty)
                    Container(
                      width: double.infinity,
                      margin: const EdgeInsets.only(bottom: 12),
                      padding: const EdgeInsets.all(10),
                      decoration: BoxDecoration(
                        color: StatusLabel.colorFor(StatusTone.warn, theme.brightness).withValues(alpha: 0.12),
                        borderRadius: BorderRadius.circular(6),
                      ),
                      child: Text(
                        'Allergy profile: ${stu.allergens.map((a) => "${a.allergen} (${a.severity})").join(", ")}',
                        style: TextStyle(
                          fontSize: 12,
                          fontWeight: FontWeight.w600,
                          color: StatusLabel.colorFor(StatusTone.warn, theme.brightness),
                        ),
                      ),
                    ),
                  Wrap(
                    spacing: 16,
                    runSpacing: 10,
                    children: [
                      _detailChip(ctx, 'Attendance', '${att.toStringAsFixed(1)}%'),
                      _detailChip(ctx, 'GPA / Score', stu.cgpa > 0 ? '${stu.cgpa.toStringAsFixed(2)} CGPA' : '${stu.gpaOrPct.toStringAsFixed(1)}%'),
                      _detailChip(ctx, 'House', house?.name ?? '—'),
                      _detailChip(ctx, 'Merit Points', '${stu.merits}'),
                      _detailChip(ctx, 'Blood Group', stu.bloodGroup),
                      _detailChip(ctx, 'Wallet Balance', wallet != null ? '\$${wallet.balance.toStringAsFixed(2)}' : '—'),
                    ],
                  ),
                  const Divider(height: 24),
                  _kvRow(ctx, 'Guardian', '${stu.guardianName} (${stu.guardianPhone})'),
                  _kvRow(ctx, 'Student Email', stu.email),
                  _kvRow(ctx, 'Date of Birth', stu.dob),
                  _kvRow(ctx, 'Transport Route', stu.routeName.isEmpty ? 'Self / Day Scholar' : '${stu.routeName} · ${stu.busStop}'),
                  _kvRow(ctx, 'Hostel Room', stu.hostelRoom.isEmpty ? 'Day Scholar' : stu.hostelRoom),
                  _kvRow(ctx, 'Active Library Loans', '${loans.length}'),
                  _kvRow(ctx, 'Campus Invoices', '${invoices.length}'),
                  _kvRow(ctx, 'Unified Person ID', stu.personId),
                ],
              ),
            ),
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.of(ctx).pop(),
              child: const Text('Close'),
            ),
          ],
        );
      },
    );
  }

  static void showNewAdmissionDialog(BuildContext context, SchoolController ctrl) {
    final nameCtrl = TextEditingController();
    final targetCtrl = TextEditingController(
      text: ctrl.activeCampus.isHigherEd ? 'BSc Computer Science' : 'Grade 6',
    );
    String source = 'Website';

    showDialog<void>(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setState) => AlertDialog(
          title: const Text('New Admission Inquiry'),
          content: SizedBox(
            width: 420,
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                TextField(
                  controller: nameCtrl,
                  decoration: const InputDecoration(labelText: 'Applicant Full Name'),
                ),
                const SizedBox(height: 12),
                TextField(
                  controller: targetCtrl,
                  decoration: const InputDecoration(labelText: 'Target Grade / Program'),
                ),
                const SizedBox(height: 12),
                DropdownButtonFormField<String>(
                  initialValue: source,
                  decoration: const InputDecoration(labelText: 'Inquiry Source'),
                  items: const ['Website', 'Open House', 'Referral', 'Walk-in', 'Partner School']
                      .map((s) => DropdownMenuItem(value: s, child: Text(s)))
                      .toList(),
                  onChanged: (v) {
                    if (v != null) setState(() => source = v);
                  },
                ),
              ],
            ),
          ),
          actions: [
            TextButton(onPressed: () => Navigator.of(ctx).pop(), child: const Text('Cancel')),
            FilledButton(
              onPressed: () {
                if (nameCtrl.text.trim().isEmpty) return;
                ctrl.addAdmissionInquiry(nameCtrl.text.trim(), targetCtrl.text.trim(), source);
                Navigator.of(ctx).pop();
                ScaffoldMessenger.of(context).showSnackBar(
                  SnackBar(content: Text('Admission inquiry added for ${nameCtrl.text.trim()}.')),
                );
              },
              child: const Text('Create Inquiry'),
            ),
          ],
        ),
      ),
    );
  }

  static void showGradeSubmissionDialog(
    BuildContext context,
    SchoolController ctrl,
    SubmissionRecord sub,
  ) {
    final scoreCtrl = TextEditingController(
      text: sub.score != null ? sub.score!.toString() : (sub.maxPoints * 0.85).round().toString(),
    );
    final feedbackCtrl = TextEditingController(text: sub.feedback);

    showDialog<void>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: Text('Grade Submission — ${sub.studentName}'),
        content: SizedBox(
          width: 420,
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              TextField(
                controller: scoreCtrl,
                keyboardType: TextInputType.number,
                decoration: InputDecoration(labelText: 'Score (out of ${sub.maxPoints})'),
              ),
              const SizedBox(height: 12),
              TextField(
                controller: feedbackCtrl,
                maxLines: 3,
                decoration: const InputDecoration(labelText: 'Instructor Feedback'),
              ),
            ],
          ),
        ),
        actions: [
          TextButton(onPressed: () => Navigator.of(ctx).pop(), child: const Text('Cancel')),
          FilledButton(
            onPressed: () {
              final raw = double.tryParse(scoreCtrl.text.trim()) ?? 0;
              final clamped = raw.clamp(0, sub.maxPoints).toDouble();
              ctrl.gradeSubmission(sub.id, clamped, feedbackCtrl.text.trim());
              Navigator.of(ctx).pop();
              ScaffoldMessenger.of(context).showSnackBar(
                SnackBar(content: Text('Graded ${sub.studentName}: ${clamped.toStringAsFixed(0)}/${sub.maxPoints}.')),
              );
            },
            child: const Text('Save Grade'),
          ),
        ],
      ),
    );
  }

  static void showLeaveRequestDialog(
    BuildContext context,
    SchoolController ctrl,
    StudentRecord student,
  ) {
    final fromCtrl = TextEditingController(text: SchoolController.todayIso);
    final toCtrl = TextEditingController(text: SchoolController.todayIso);
    final reasonCtrl = TextEditingController();

    showDialog<void>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: Text('Request Leave — ${student.name}'),
        content: SizedBox(
          width: 420,
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              TextField(controller: fromCtrl, decoration: const InputDecoration(labelText: 'From Date (YYYY-MM-DD)')),
              const SizedBox(height: 12),
              TextField(controller: toCtrl, decoration: const InputDecoration(labelText: 'To Date (YYYY-MM-DD)')),
              const SizedBox(height: 12),
              TextField(
                controller: reasonCtrl,
                maxLines: 2,
                decoration: const InputDecoration(labelText: 'Reason'),
              ),
            ],
          ),
        ),
        actions: [
          TextButton(onPressed: () => Navigator.of(ctx).pop(), child: const Text('Cancel')),
          FilledButton(
            onPressed: () {
              if (reasonCtrl.text.trim().isEmpty) return;
              ctrl.createStudentLeave(
                student.id,
                fromCtrl.text.trim(),
                toCtrl.text.trim(),
                reasonCtrl.text.trim(),
              );
              Navigator.of(ctx).pop();
              ScaffoldMessenger.of(context).showSnackBar(
                SnackBar(content: Text('Leave request submitted for ${student.name}.')),
              );
            },
            child: const Text('Submit Request'),
          ),
        ],
      ),
    );
  }

  static void showPublishNoticeDialog(BuildContext context, SchoolController ctrl) {
    final titleCtrl = TextEditingController();
    final bodyCtrl = TextEditingController();
    String audience = 'All Families';

    showDialog<void>(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setState) => AlertDialog(
          title: const Text('Publish Campus Notice'),
          content: SizedBox(
            width: 460,
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                TextField(controller: titleCtrl, decoration: const InputDecoration(labelText: 'Notice Title')),
                const SizedBox(height: 12),
                DropdownButtonFormField<String>(
                  initialValue: audience,
                  decoration: const InputDecoration(labelText: 'Target Audience'),
                  items: const ['All Families', 'Faculty & Staff', 'Students Only', 'Grade 7 Families', 'Hostel Residents']
                      .map((s) => DropdownMenuItem(value: s, child: Text(s)))
                      .toList(),
                  onChanged: (v) {
                    if (v != null) setState(() => audience = v);
                  },
                ),
                const SizedBox(height: 12),
                TextField(
                  controller: bodyCtrl,
                  maxLines: 3,
                  decoration: const InputDecoration(labelText: 'Message Body'),
                ),
              ],
            ),
          ),
          actions: [
            TextButton(onPressed: () => Navigator.of(ctx).pop(), child: const Text('Cancel')),
            FilledButton(
              onPressed: () {
                if (titleCtrl.text.trim().isEmpty || bodyCtrl.text.trim().isEmpty) return;
                ctrl.publishNotice(titleCtrl.text.trim(), audience, bodyCtrl.text.trim());
                Navigator.of(ctx).pop();
                ScaffoldMessenger.of(context).showSnackBar(
                  const SnackBar(content: Text('Notice published to campus feed.')),
                );
              },
              child: const Text('Publish'),
            ),
          ],
        ),
      ),
    );
  }

  static void showQuickSearchDialog(
    BuildContext context,
    SchoolController ctrl,
    ValueChanged<String> onNavigate,
  ) {
    final searchCtrl = TextEditingController();
    showDialog<void>(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setState) {
          final q = searchCtrl.text.trim().toLowerCase();
          final matchedStudents = ctrl.campusStudents
              .where((s) => q.isEmpty || s.name.toLowerCase().contains(q) || s.admissionNo.toLowerCase().contains(q))
              .take(4)
              .toList();
          final matchedStaff = ctrl.campusStaff
              .where((s) => q.isEmpty || s.name.toLowerCase().contains(q) || s.department.toLowerCase().contains(q))
              .take(3)
              .toList();
          final matchedSchemas = ctrl.schemas
              .where((s) =>
                  q.isNotEmpty &&
                  (s.name.toLowerCase().contains(q) ||
                      s.title.toLowerCase().contains(q) ||
                      s.tables.any((t) => t.toLowerCase().contains(q))))
              .take(4)
              .toList();

          return AlertDialog(
            title: const Text('Quick Search Across Campus'),
            content: SizedBox(
              width: 520,
              child: SingleChildScrollView(
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    TextField(
                      controller: searchCtrl,
                      autofocus: true,
                      onChanged: (_) => setState(() {}),
                      decoration: const InputDecoration(
                        hintText: 'Search students, staff, or SQL schemas/tables...',
                        prefixIcon: Icon(Icons.search),
                      ),
                    ),
                    const SizedBox(height: 14),
                    Text('STUDENTS', style: Theme.of(ctx).textTheme.labelSmall?.copyWith(fontWeight: FontWeight.w700)),
                    ...matchedStudents.map(
                      (s) => ListTile(
                        dense: true,
                        contentPadding: EdgeInsets.zero,
                        leading: const Icon(Icons.person_outline, size: 18),
                        title: Text(s.name),
                        subtitle: Text('${s.admissionNo} · ${s.gradeOrProgram}'),
                        onTap: () {
                          Navigator.of(ctx).pop();
                          showStudentProfile(context, ctrl, s);
                        },
                      ),
                    ),
                    const Divider(height: 16),
                    Text('FACULTY & STAFF', style: Theme.of(ctx).textTheme.labelSmall?.copyWith(fontWeight: FontWeight.w700)),
                    ...matchedStaff.map(
                      (s) => ListTile(
                        dense: true,
                        contentPadding: EdgeInsets.zero,
                        leading: const Icon(Icons.badge_outlined, size: 18),
                        title: Text(s.name),
                        subtitle: Text('${s.designation} · ${s.department}'),
                        onTap: () {
                          Navigator.of(ctx).pop();
                          onNavigate('/hr');
                        },
                      ),
                    ),
                    if (matchedSchemas.isNotEmpty) ...[
                      const Divider(height: 16),
                      Text('DATABASE SCHEMAS', style: Theme.of(ctx).textTheme.labelSmall?.copyWith(fontWeight: FontWeight.w700)),
                      ...matchedSchemas.map(
                        (sc) => ListTile(
                          dense: true,
                          contentPadding: EdgeInsets.zero,
                          leading: const Icon(Icons.storage_outlined, size: 18),
                          title: Text('${sc.name} — ${sc.title}'),
                          subtitle: Text('${sc.tables.length} tables · ${sc.group}'),
                          onTap: () {
                            Navigator.of(ctx).pop();
                            onNavigate('/schema');
                          },
                        ),
                      ),
                    ],
                  ],
                ),
              ),
            ),
            actions: [
              TextButton(onPressed: () => Navigator.of(ctx).pop(), child: const Text('Close')),
            ],
          );
        },
      ),
    );
  }

  static void showNotificationsDialog(
    BuildContext context,
    SchoolController ctrl,
    ValueChanged<String> onNavigate,
  ) {
    showDialog<void>(
      context: context,
      builder: (ctx) {
        final items = ctrl.campusNotifications;
        return AlertDialog(
          title: Row(
            children: [
              const Expanded(child: Text('Notifications')),
              if (ctrl.unreadNotificationCount > 0)
                TextButton(
                  onPressed: () {
                    ctrl.markAllNotificationsRead();
                    Navigator.of(ctx).pop();
                  },
                  child: const Text('Mark all read'),
                ),
            ],
          ),
          content: SizedBox(
            width: 460,
            child: items.isEmpty
                ? const Padding(
                    padding: EdgeInsets.all(16),
                    child: Text('All caught up! No notifications for this campus.'),
                  )
                : SingleChildScrollView(
                    child: Column(
                      mainAxisSize: MainAxisSize.min,
                      children: items.map((n) {
                        return ListTile(
                          contentPadding: EdgeInsets.zero,
                          leading: Icon(
                            n.read ? Icons.notifications_none : Icons.notifications_active,
                            color: n.read
                                ? Theme.of(ctx).colorScheme.onSurface.withValues(alpha: 0.45)
                                : Theme.of(ctx).colorScheme.primary,
                          ),
                          title: Text(
                            n.title,
                            style: TextStyle(fontWeight: n.read ? FontWeight.w500 : FontWeight.w700, fontSize: 13),
                          ),
                          subtitle: Text('${n.body} · ${n.time}', style: const TextStyle(fontSize: 12)),
                          onTap: () {
                            Navigator.of(ctx).pop();
                            onNavigate(n.route);
                          },
                        );
                      }).toList(),
                    ),
                  ),
          ),
          actions: [
            TextButton(onPressed: () => Navigator.of(ctx).pop(), child: const Text('Close')),
          ],
        );
      },
    );
  }

  static Widget _detailChip(BuildContext context, String label, String value) {
    final theme = Theme.of(context);
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
      decoration: BoxDecoration(
        color: theme.colorScheme.onSurface.withValues(alpha: 0.04),
        borderRadius: BorderRadius.circular(6),
        border: Border.all(color: theme.dividerColor),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            label.toUpperCase(),
            style: theme.textTheme.labelSmall?.copyWith(
              fontSize: 10,
              color: theme.colorScheme.onSurface.withValues(alpha: 0.6),
            ),
          ),
          Text(
            value,
            style: theme.textTheme.bodySmall?.copyWith(fontWeight: FontWeight.w700),
          ),
        ],
      ),
    );
  }

  static Widget _kvRow(BuildContext context, String k, String v) {
    final theme = Theme.of(context);
    return Padding(
      padding: const EdgeInsets.only(bottom: 6),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          SizedBox(
            width: 145,
            child: Text(
              k,
              style: theme.textTheme.bodySmall?.copyWith(
                color: theme.colorScheme.onSurface.withValues(alpha: 0.62),
              ),
            ),
          ),
          Expanded(
            child: Text(
              v,
              style: theme.textTheme.bodySmall?.copyWith(fontWeight: FontWeight.w600),
            ),
          ),
        ],
      ),
    );
  }
}
