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
              KpiMetric(label: 'Published Notices', value: '${notices.length}', tone: StatusTone.info),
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
                        Text('${n.audience} · By ${n.author} · ${n.date}', style: TextStyle(fontSize: 12, color: Theme.of(context).colorScheme.onSurface.withValues(alpha: 0.65))),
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
