import 'package:flutter/material.dart';
import '../state/fitness_controller.dart';
import '../theme/auric_theme.dart';
import '../widgets/gold_widgets.dart';

class NutritionScreen extends StatelessWidget {
  const NutritionScreen({super.key, required this.controller});
  final FitnessController controller;

  @override
  Widget build(BuildContext context) {
    return ListView(
      padding: const EdgeInsets.all(20),
      children: [
        Text(
          'Nutrition Profile',
          style: Theme.of(context).textTheme.headlineMedium,
        ),
        const SizedBox(height: 6),
        Text(
          'Daily macro tracking, meal log, and calorie balance.',
          style: const TextStyle(color: AuricColors.inkMuted, fontSize: 13.5),
        ),
        const SizedBox(height: 18),
        Wrap(
          spacing: 12,
          runSpacing: 12,
          children: [
            GoldMetricTile(label: 'Calories', value: '${controller.totalMealCalories}', subtitle: 'Logged today', highlight: true),
            GoldMetricTile(label: 'Protein', value: '${controller.totalProteinG} g', subtitle: 'Daily protein total'),
          ],
        ),
        const SizedBox(height: 18),
        ...(controller.meals.map((m) => SectionTileCard(
      title: m.name,
      meta: '${m.slot} · ${m.calories} kcal',
      detail: 'P ${m.proteinG}g · C ${m.carbsG}g · F ${m.fatG}g',
    ))),
      ],
    );
  }
}
