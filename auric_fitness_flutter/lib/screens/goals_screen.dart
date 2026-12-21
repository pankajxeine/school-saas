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
    final ev = FitRules.evaluateGoals(g, mealSum.proteinG);
    final avgConsistency = g.weeklyConsistency.isEmpty
        ? 0
        : (g.weeklyConsistency.fold<int>(0, (a, b) => a + b) / g.weeklyConsistency.length).round();

    return ListView(
      padding: const EdgeInsets.all(20),
      children: [
        Wrap(
          spacing: 12,
          runSpacing: 12,
          alignment: WrapAlignment.spaceBetween,
          crossAxisAlignment: WrapCrossAlignment.center,
          children: [
            const Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text('Daily Goals', style: TextStyle(fontSize: 26, fontWeight: FontWeight.w800)),
                SizedBox(height: 4),
                Text('Steps, active burn, hydration, protein, training minutes & sleep consistency.', style: TextStyle(color: AuricColors.inkSecondary, fontSize: 13.5)),
              ],
            ),
            FilledButton.icon(
              onPressed: () => AuricDialogs.showEditGoals(context, controller),
              icon: const Icon(Icons.tune, size: 18),
              label: const Text('Edit Targets'),
            ),
          ],
        ),
        const SizedBox(height: 16),
        AuricKpiStrip(
          items: [
            AuricKpiItem(label: 'Daily Completion', value: '${ev.overallPct}%', sub: '${ev.metCount} of ${ev.totalCount} targets met', highlightGold: true),
            AuricKpiItem(label: 'Current Streak', value: '${g.streakDays} days', sub: 'Consecutive active days'),
            AuricKpiItem(label: 'Hydration', value: '${g.waterL.toStringAsFixed(2)} L', sub: 'Target ${g.waterTargetL} L'),
            AuricKpiItem(label: 'Protein Today', value: '${mealSum.proteinG} g', sub: 'Target ${g.proteinTargetG} g'),
          ],
        ),
        const SizedBox(height: 16),
        Card(
          child: Padding(
            padding: const EdgeInsets.all(18),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Wrap(
                  spacing: 10,
                  runSpacing: 8,
                  alignment: WrapAlignment.spaceBetween,
                  crossAxisAlignment: WrapCrossAlignment.center,
                  children: [
                    const Text('Quick Daily Check-In', style: TextStyle(fontSize: 16, fontWeight: FontWeight.w700)),
                    Wrap(
                      spacing: 8,
                      runSpacing: 8,
                      children: [
                        OutlinedButton(onPressed: () => controller.incrementGoal(waterDelta: 0.25), child: const Text('+250 ml Water')),
                        OutlinedButton(onPressed: () => controller.incrementGoal(stepsDelta: 1000), child: const Text('+1,000 Steps')),
                        OutlinedButton(onPressed: () => controller.incrementGoal(activeMinDelta: 15), child: const Text('+15 Active Min')),
                        OutlinedButton(onPressed: () => controller.incrementGoal(caloriesDelta: 150), child: const Text('+150 kcal Burn')),
                      ],
                    ),
                  ],
                ),
                const SizedBox(height: 16),
                LayoutBuilder(
                  builder: (context, c) {
                    final cols = c.maxWidth >= 900 ? 6 : (c.maxWidth >= 540 ? 3 : 2);
                    final w = (c.maxWidth - (cols - 1) * 10) / cols;
                    return Wrap(
                      spacing: 10,
                      runSpacing: 10,
                      children: [
                        SizedBox(width: w, child: AuricProgressRing(label: 'Steps', valueText: '${g.stepsCurrent}', targetText: '${g.stepsTarget}', percent: FitRules.clampPct(g.stepsCurrent.toDouble(), g.stepsTarget.toDouble()))),
                        SizedBox(width: w, child: AuricProgressRing(label: 'Active kcal', valueText: '${g.caloriesBurned}', targetText: '${g.caloriesTarget}', percent: FitRules.clampPct(g.caloriesBurned.toDouble(), g.caloriesTarget.toDouble()))),
                        SizedBox(width: w, child: AuricProgressRing(label: 'Water', valueText: '${g.waterL.toStringAsFixed(1)}L', targetText: '${g.waterTargetL}L', percent: FitRules.clampPct(g.waterL, g.waterTargetL))),
                        SizedBox(width: w, child: AuricProgressRing(label: 'Protein', valueText: '${mealSum.proteinG}g', targetText: '${g.proteinTargetG}g', percent: FitRules.clampPct(mealSum.proteinG.toDouble(), g.proteinTargetG.toDouble()))),
                        SizedBox(width: w, child: AuricProgressRing(label: 'Minutes', valueText: '${g.activeMin}m', targetText: '${g.activeMinTarget}m', percent: FitRules.clampPct(g.activeMin.toDouble(), g.activeMinTarget.toDouble()))),
                        SizedBox(width: w, child: AuricProgressRing(label: 'Sleep', valueText: '${g.sleepHrs}h', targetText: '${g.sleepTargetHrs}h', percent: FitRules.clampPct(g.sleepHrs, g.sleepTargetHrs))),
                      ],
                    );
                  },
                ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 16),
        Card(
          child: Padding(
            padding: const EdgeInsets.all(18),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    const Expanded(child: Text('7-Day Goal Consistency', style: TextStyle(fontSize: 16, fontWeight: FontWeight.w700))),
                    Text('Weekly avg $avgConsistency%', style: const TextStyle(fontSize: 12, color: AuricColors.goldInk)),
                  ],
                ),
                const SizedBox(height: 14),
                ...List.generate(g.weeklyConsistency.length.clamp(0, 7).toInt(), (i) {
                  final pct = g.weeklyConsistency[i];
                  return Padding(
                    padding: const EdgeInsets.only(bottom: 10),
                    child: Row(
                      children: [
                        SizedBox(width: 44, child: Text(_days[i], style: const TextStyle(color: AuricColors.inkSecondary, fontSize: 13))),
                        Expanded(
                          child: ClipRRect(
                            borderRadius: BorderRadius.circular(5),
                            child: LinearProgressIndicator(
                              value: (pct / 100.0).clamp(0.0, 1.0).toDouble(),
                              minHeight: 9,
                              backgroundColor: AuricColors.border,
                              valueColor: AlwaysStoppedAnimation<Color>(pct >= 100 ? AuricColors.ok : AuricColors.gold),
                            ),
                          ),
                        ),
                        const SizedBox(width: 12),
                        SizedBox(width: 42, child: Text('$pct%', textAlign: TextAlign.right, style: const TextStyle(fontSize: 12, color: AuricColors.inkMuted, fontFeatures: [FontFeature.tabularFigures()]))),
                      ],
                    ),
                  );
                }),
              ],
            ),
          ),
        ),
      ],
    );
  }
}
