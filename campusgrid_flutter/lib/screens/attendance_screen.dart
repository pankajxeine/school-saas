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
              KpiMetric(label: 'Active Sessions', value: '${sessions.length}', note: 'P/L/OD=1 · H=0.5 · A=0 · E=excl.'),
              KpiMetric(label: 'Threshold', value: '${controller.activeCampus.attendanceThreshold.toInt()}%', tone: StatusTone.info),
              KpiMetric(
                label: 'Pending Student Leaves',
                value: '${leaves.where((l) => l.status == "pending").length}',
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
                              Text('${sess.course} · Section ${sess.section} (${sess.period})', style: theme.textTheme.titleSmall?.copyWith(fontWeight: FontWeight.w700)),
                              Text('${sess.date} · Taken by ${sess.takenBy} · Weighted: ${pct.toStringAsFixed(1)}%', style: theme.textTheme.bodySmall),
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
                          subtitle: Text('${l.from} → ${l.to} · ${l.reason}', style: const TextStyle(fontSize: 12)),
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
