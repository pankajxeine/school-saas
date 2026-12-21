import 'package:flutter/material.dart';
import '../state/fitness_controller.dart';
import '../theme/auric_theme.dart';
import '../widgets/gold_widgets.dart';

class HealthScreen extends StatelessWidget {
  const HealthScreen({super.key, required this.controller});
  final FitnessController controller;

  @override
  Widget build(BuildContext context) {
    return ListView(
      padding: const EdgeInsets.all(20),
      children: [
        Text(
          'Health Profile',
          style: Theme.of(context).textTheme.headlineMedium,
        ),
        const SizedBox(height: 6),
        Text(
          'BMI, resting cardiovascular vitals, HRV, VO2 Max, and readiness metrics.',
          style: const TextStyle(color: AuricColors.inkMuted, fontSize: 13.5),
        ),
        const SizedBox(height: 18),
        Wrap(
          spacing: 12,
          runSpacing: 12,
          children: [
            GoldMetricTile(label: 'BMI', value: '${controller.bmi}', subtitle: 'Weight ${controller.weightKg} kg', highlight: true),
            GoldMetricTile(label: 'HRV', value: '${controller.hrvMs} ms', subtitle: 'Resting HR ${controller.restingHr} bpm'),
            GoldMetricTile(label: 'VO2 Max', value: '${controller.vo2Max}', subtitle: 'Body fat ${controller.bodyFatPct}%'),
          ],
        ),
        const SizedBox(height: 18),
        ...(const [
      SectionTileCard(
        title: 'Readiness & Recovery',
        meta: 'Daily Biometrics',
        detail: 'All cardiovascular indicators within optimal training zone.',
      ),
    ]),
      ],
    );
  }
}
