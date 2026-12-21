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
              KpiMetric(label: 'Alumni Profiles', value: '${alumni.length}'),
              KpiMetric(label: 'Active Mentors', value: '${alumni.where((a) => a.mentorAvailable).length}', tone: StatusTone.ok),
              KpiMetric(label: 'Fundraising Drives', value: '${campaigns.length}', tone: StatusTone.info),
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
                                Text('\$${c.raised.toStringAsFixed(0)} / \$${c.goal.toStringAsFixed(0)}', style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 12)),
                              ],
                            ),
                            const SizedBox(height: 6),
                            LinearProgressIndicator(value: pct, minHeight: 8, borderRadius: BorderRadius.circular(4)),
                            const SizedBox(height: 4),
                            Text('${c.donors} donors · ${(pct * 100).round()}% funded', style: const TextStyle(fontSize: 11)),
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
                        title: Text('${a.name} (Batch ${a.batch})', style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 13)),
                        subtitle: Text('${a.program} · ${a.role}', style: const TextStyle(fontSize: 12)),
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
