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
              KpiMetric(label: 'Visitors On Campus', value: '${visitors.length}'),
              KpiMetric(label: 'Watchlist Alerts', value: '$watchlist', tone: watchlist > 0 ? StatusTone.danger : StatusTone.ok),
              KpiMetric(label: 'Pending Gate Passes', value: '${gates.where((g) => g.status == "requested").length}', tone: StatusTone.warn),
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
                        title: Text('${v.name} (${v.badge})', style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 13)),
                        subtitle: Text('${v.type} · Host: ${v.host} · Checked in ${v.checkedInAt}', style: const TextStyle(fontSize: 12)),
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
                        subtitle: Text('${g.reason} · Guardian: ${g.guardian} · Exit ${g.exitAt}', style: const TextStyle(fontSize: 12)),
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
