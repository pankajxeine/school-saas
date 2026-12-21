import 'package:flutter/material.dart';
import '../state/fitness_controller.dart';
import '../theme/auric_theme.dart';
import '../widgets/gold_widgets.dart';

class TraineesScreen extends StatelessWidget {
  const TraineesScreen({super.key, required this.controller});
  final FitnessController controller;

  @override
  Widget build(BuildContext context) {
    return ListView(
      padding: const EdgeInsets.all(20),
      children: [
        Text(
          'Trainee Portfolio',
          style: Theme.of(context).textTheme.headlineMedium,
        ),
        const SizedBox(height: 6),
        Text(
          'Athlete progress tracking, current training phase, body composition, and adherence.',
          style: const TextStyle(color: AuricColors.inkMuted, fontSize: 13.5),
        ),
        const SizedBox(height: 18),
        Wrap(
          spacing: 12,
          runSpacing: 12,
          children: [
            GoldMetricTile(label: 'Trainees', value: '${controller.trainees.length}', subtitle: 'Active athletes', highlight: true),
          ],
        ),
        const SizedBox(height: 18),
        ...(controller.trainees.map((tr) => SectionTileCard(
      title: tr.name,
      meta: '${tr.phase} · Adherence ${tr.adherencePct}%',
      detail: '${tr.goal} · ${tr.weightKg} kg · ${tr.bodyFatPct}% BF',
    ))),
      ],
    );
  }
}
