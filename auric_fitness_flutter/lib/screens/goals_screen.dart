import 'package:flutter/material.dart';
import '../state/fitness_controller.dart';
import '../theme/auric_theme.dart';
import '../widgets/gold_widgets.dart';

class GoalsScreen extends StatelessWidget {
  const GoalsScreen({super.key, required this.controller});
  final FitnessController controller;

  @override
  Widget build(BuildContext context) {
    return ListView(
      padding: const EdgeInsets.all(20),
      children: [
        Text(
          'Daily Goals',
          style: Theme.of(context).textTheme.headlineMedium,
        ),
        const SizedBox(height: 6),
        Text(
          'Track daily steps, active burn, hydration, minutes, and sleep consistency.',
          style: const TextStyle(color: AuricColors.inkMuted, fontSize: 13.5),
        ),
        const SizedBox(height: 18),
        Wrap(
          spacing: 12,
          runSpacing: 12,
          children: [
            GoldMetricTile(label: 'Steps', value: '${controller.stepsCurrent}', subtitle: 'Target ${controller.stepsTarget}', highlight: true),
            GoldMetricTile(label: 'Water', value: '${controller.waterL.toStringAsFixed(1)} L', subtitle: 'Target ${controller.waterTargetL} L'),
            GoldMetricTile(label: 'Sleep', value: '${controller.sleepHrs} h', subtitle: 'Target ${controller.sleepTargetHrs} h'),
          ],
        ),
        const SizedBox(height: 18),
        ...([
      SectionTileCard(
        title: 'Add 1,000 Steps',
        meta: 'Activity Check-In',
        detail: 'Increment step count across all synced devices.',
        trailing: FilledButton(
          onPressed: () => controller.addSteps(1000),
          child: const Text('+1,000'),
        ),
      ),
    ]),
      ],
    );
  }
}
