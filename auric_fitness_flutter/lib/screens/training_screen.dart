import 'package:flutter/material.dart';
import '../state/fitness_controller.dart';
import '../theme/auric_theme.dart';
import '../widgets/gold_widgets.dart';

class TrainingScreen extends StatelessWidget {
  const TrainingScreen({super.key, required this.controller});
  final FitnessController controller;

  @override
  Widget build(BuildContext context) {
    return ListView(
      padding: const EdgeInsets.all(20),
      children: [
        Text(
          'Training Profiles',
          style: Theme.of(context).textTheme.headlineMedium,
        ),
        const SizedBox(height: 6),
        Text(
          'Weight training, cardio, HIIT, mobility, and cross-training protocols.',
          style: const TextStyle(color: AuricColors.inkMuted, fontSize: 13.5),
        ),
        const SizedBox(height: 18),
        Wrap(
          spacing: 12,
          runSpacing: 12,
          children: [
            const GoldMetricTile(label: 'Modalities', value: '5', subtitle: 'Strength · Cardio · HIIT · Mobility', highlight: true),
          ],
        ),
        const SizedBox(height: 18),
        ...(const [
      SectionTileCard(title: 'Weight Training', meta: '4 days / week · 60 min', detail: 'Progressive barbell hypertrophy & RPE 7–9.'),
      SectionTileCard(title: 'Cardio (Zone 2)', meta: '2–3 days / week · 45 min', detail: 'Aerobic base pacing & lactate threshold.'),
      SectionTileCard(title: 'HIIT Conditioning', meta: '2 days / week · 28 min', detail: '40/20 work-rest kettlebell, ropes & sled intervals.'),
      SectionTileCard(title: 'Mobility & Recovery', meta: 'Daily · 20 min', detail: 'Joint capsule, thoracic & breathwork flow.'),
      SectionTileCard(title: 'Cross-Training', meta: '1 day / week · 50 min', detail: 'Loaded carries, sled pushes & rotational power.'),
    ]),
      ],
    );
  }
}
