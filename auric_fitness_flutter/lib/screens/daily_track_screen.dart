import 'package:flutter/material.dart';
import '../state/fitness_controller.dart';
import '../theme/auric_theme.dart';
import '../widgets/gold_widgets.dart';

class DailyTrackScreen extends StatelessWidget {
  const DailyTrackScreen({super.key, required this.controller});
  final FitnessController controller;

  @override
  Widget build(BuildContext context) {
    return ListView(
      padding: const EdgeInsets.all(20),
      children: [
        Text(
          'Daily Trainer Workout Track',
          style: Theme.of(context).textTheme.headlineMedium,
        ),
        const SizedBox(height: 6),
        Text(
          'Coach-prescribed exercises with live set checkboxes and completion progress.',
          style: const TextStyle(color: AuricColors.inkMuted, fontSize: 13.5),
        ),
        const SizedBox(height: 18),
        Wrap(
          spacing: 12,
          runSpacing: 12,
          children: [
            GoldMetricTile(label: 'Completion', value: '${controller.trackCompletionPct}%', subtitle: 'Sets completed today', highlight: true),
          ],
        ),
        const SizedBox(height: 18),
        ...(controller.dailyExercises.map((ex) => SectionTileCard(
      title: ex.name,
      meta: 'Tempo ${ex.tempo} · Rest ${ex.restSec}s',
      detail: '${ex.sets.where((s) => s.done).length} / ${ex.sets.length} sets completed',
      trailing: IconButton(
        icon: const Icon(Icons.check_circle_outline, color: AuricColors.gold),
        onPressed: () {
          final next = ex.sets.firstWhere((s) => !s.done, orElse: () => ex.sets.first);
          controller.toggleSet(next);
        },
      ),
    ))),
      ],
    );
  }
}
