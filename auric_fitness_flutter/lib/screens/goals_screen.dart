import 'package:flutter/material.dart';
import '../domain/fit_rules.dart';
import '../state/fitness_controller.dart';
import '../theme/auric_theme.dart';
import '../widgets/auric_dialogs.dart';
import '../widgets/gold_widgets.dart';

class GoalsScreen extends StatelessWidget {
  const GoalsScreen({super.key, required this.controller});
  final FitnessController controller;

  static const _days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  @override
  Widget build(BuildContext context) {
    final g = controller.goals;
    final mealSum = FitRules.summarizeMeals(controller.meals);
    final eval = FitRules.evaluateGoals(g, mealSum.proteinG);
    final avgConsistency = g.weeklyConsistency.isEmpty
        ? 0
        : (g.weeklyConsistency.fold<int>(0, (a, b) => a + b) / g.weeklyConsistency.length).round();

    return ListView(
      padding: const EdgeInsets.fromLTRB(24, 22, 24, 30),
      children: [
        AuricSectionHeader(
          title: 'Daily Goals',
          subtitle: 'Live progress rings synchronized with logged workouts, meal protein, hydration, and nightly recovery.',
          trailing: FilledButton.icon(
            onPressed: () => AuricDialogs.showEditGoals(context, controller),
            icon: const Icon(Icons.tune, size: 17),
            label: const Text('Edit Targets'),
          ),
        ),
        const SizedBox(height: 18),
        AuricKpiStrip(
          items: [
            AuricKpiItem(
              label: 'Overall Completion',
              value: '${eval.overallPct}%',
              sub: '${eval.metCount} of ${eval.totalCount} targets achieved',
              highlightGold: true,
              trend: g.weeklyConsistency.map((e) => e.toDouble()).toList(),
            ),
            AuricKpiItem(label: 'Active Streak', value: '${g.streakDays} days', sub: 'Consecutive 80%+ days'),
            AuricKpiItem(label: '7-Day Average', value: '$avgConsistency%', sub: 'Weekly target adherence'),
            AuricKpiItem(label: 'Hydration Today', value: '${g.waterL.toStringAsFixed(1)} L', sub: 'Goal ${g.waterTargetL} L'),
          ],
        ),
        const SizedBox(height: 18),
        AuricSurfaceCard(
          padding: const EdgeInsets.all(22),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Wrap(
                spacing: 12,
                runSpacing: 10,
                alignment: WrapAlignment.spaceBetween,
                crossAxisAlignment: WrapCrossAlignment.center,
                children: [
                  const Text('Watchmaker Progress Rings', style: TextStyle(fontSize: 17, fontWeight: FontWeight.w700)),
                  Wrap(
                    spacing: 8,
                    runSpacing: 8,
                    children: [
                      OutlinedButton(onPressed: () => controller.incrementGoal(stepsDelta: 1000), child: const Text('+1,000 Steps')),
                      OutlinedButton(onPressed: () => controller.incrementGoal(waterDelta: 0.25), child: const Text('+250 ml Water')),
                      OutlinedButton(onPressed: () => controller.incrementGoal(caloriesDelta: 120, activeMinDelta: 15), child: const Text('+15 min Activity')),
                    ],
                  ),
                ],
              ),
              const SizedBox(height: 18),
              LayoutBuilder(
                builder: (context, c) {
                  final cols = c.maxWidth >= 900 ? 6 : (c.maxWidth >= 540 ? 3 : 2);
                  final w = (c.maxWidth - (cols - 1) * 12) / cols;
                  return Wrap(
                    spacing: 12,
                    runSpacing: 12,
                    children: [
                      SizedBox(width: w, child: AuricProgressRing(size: 98, label: 'Steps', valueText: '${g.stepsCurrent}', targetText: '${g.stepsTarget}', percent: FitRules.clampPct(g.stepsCurrent.toDouble(), g.stepsTarget.toDouble()))),
                      SizedBox(width: w, child: AuricProgressRing(size: 98, label: 'Calories', valueText: '${g.caloriesBurned}', targetText: '${g.caloriesTarget}', percent: FitRules.clampPct(g.caloriesBurned.toDouble(), g.caloriesTarget.toDouble()))),
                      SizedBox(width: w, child: AuricProgressRing(size: 98, label: 'Water', valueText: '${g.waterL.toStringAsFixed(1)}L', targetText: '${g.waterTargetL}L', percent: FitRules.clampPct(g.waterL, g.waterTargetL))),
                      SizedBox(width: w, child: AuricProgressRing(size: 98, label: 'Protein', valueText: '${mealSum.proteinG}g', targetText: '${g.proteinTargetG}g', percent: FitRules.clampPct(mealSum.proteinG.toDouble(), g.proteinTargetG.toDouble()))),
                      SizedBox(width: w, child: AuricProgressRing(size: 98, label: 'Active', valueText: '${g.activeMin}m', targetText: '${g.activeMinTarget}m', percent: FitRules.clampPct(g.activeMin.toDouble(), g.activeMinTarget.toDouble()))),
                      SizedBox(width: w, child: AuricProgressRing(size: 98, label: 'Sleep', valueText: '${g.sleepHrs}h', targetText: '${g.sleepTargetHrs}h', percent: FitRules.clampPct(g.sleepHrs, g.sleepTargetHrs))),
                    ],
                  );
                },
              ),
            ],
          ),
        ),
        const SizedBox(height: 18),
        AuricSurfaceCard(
          padding: const EdgeInsets.all(22),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  const Expanded(child: Text('7-Day Consistency Curve', style: TextStyle(fontSize: 17, fontWeight: FontWeight.w700))),
                  Text('Avg $avgConsistency%', style: const TextStyle(fontSize: 12.5, fontWeight: FontWeight.w600, color: AuricColors.goldInk, fontFeatures: [FontFeature.tabularFigures()])),
                ],
              ),
              const SizedBox(height: 18),
              AuricTrendAreaChart(
                labels: List.generate(g.weeklyConsistency.length.clamp(0, 7).toInt(), (i) => _days[i]),
                values: g.weeklyConsistency.take(7).map((v) => v.toDouble()).toList(),
                unit: '%',
                height: 170,
              ),
            ],
          ),
        ),
      ],
    );
  }
}
