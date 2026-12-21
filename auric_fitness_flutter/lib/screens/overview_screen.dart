import 'package:flutter/material.dart';
import '../state/fitness_controller.dart';
import '../theme/auric_theme.dart';
import '../widgets/gold_widgets.dart';

class OverviewScreen extends StatelessWidget {
  const OverviewScreen({super.key, required this.controller});
  final FitnessController controller;

  @override
  Widget build(BuildContext context) {
    return ListView(
      padding: const EdgeInsets.all(20),
      children: [
        Text(
          'Auric Athletics Overview',
          style: Theme.of(context).textTheme.headlineMedium,
        ),
        const SizedBox(height: 6),
        Text(
          'Black & gold daily fitness readiness, active calories, hydration, and assigned coaching workout.',
          style: const TextStyle(color: AuricColors.inkMuted, fontSize: 13.5),
        ),
        const SizedBox(height: 18),
        Wrap(
          spacing: 12,
          runSpacing: 12,
          children: [
            GoldMetricTile(label: 'Active Calories', value: '${controller.caloriesBurned}', subtitle: 'Goal ${controller.caloriesTarget} kcal', highlight: true),
            GoldMetricTile(label: 'Steps Today', value: '${controller.stepsCurrent}', subtitle: 'Goal ${controller.stepsTarget} steps'),
            GoldMetricTile(label: 'Hydration', value: '${controller.waterL.toStringAsFixed(1)} L', subtitle: 'Target ${controller.waterTargetL} L'),
            GoldMetricTile(label: 'Daily Track', value: '${controller.trackCompletionPct}%', subtitle: 'Assigned workout completion'),
          ],
        ),
        const SizedBox(height: 18),
        ...([
      SectionTileCard(
        title: 'Quick Daily Actions',
        meta: 'Instant Check-In',
        detail: 'Log water and step increments directly across Web, iOS, Android, and Windows.',
        trailing: FilledButton(
          onPressed: () => controller.addWater(0.25),
          child: const Text('+250 ml'),
        ),
      ),
    ]),
      ],
    );
  }
}
