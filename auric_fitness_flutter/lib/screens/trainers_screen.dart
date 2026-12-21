import 'package:flutter/material.dart';
import '../state/fitness_controller.dart';
import '../theme/auric_theme.dart';
import '../widgets/gold_widgets.dart';

class TrainersScreen extends StatelessWidget {
  const TrainersScreen({super.key, required this.controller});
  final FitnessController controller;

  @override
  Widget build(BuildContext context) {
    return ListView(
      padding: const EdgeInsets.all(20),
      children: [
        Text(
          'Trainer Portfolio',
          style: Theme.of(context).textTheme.headlineMedium,
        ),
        const SizedBox(height: 6),
        Text(
          'Certified coaches specializing in strength, HIIT, conditioning, and sports nutrition.',
          style: const TextStyle(color: AuricColors.inkMuted, fontSize: 13.5),
        ),
        const SizedBox(height: 18),
        Wrap(
          spacing: 12,
          runSpacing: 12,
          children: [
            GoldMetricTile(label: 'Coaches', value: '${controller.trainers.length}', subtitle: 'Active specialists', highlight: true),
          ],
        ),
        const SizedBox(height: 18),
        ...(controller.trainers.map((t) => SectionTileCard(
      title: t.name,
      meta: '${t.specialty} · ${t.experienceYears} yrs · ${t.certifications}',
      detail: t.outcome,
    ))),
      ],
    );
  }
}
