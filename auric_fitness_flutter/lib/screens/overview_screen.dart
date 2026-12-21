import 'package:flutter/material.dart';
import '../domain/fit_rules.dart';
import '../state/fitness_controller.dart';
import '../theme/auric_theme.dart';
import '../widgets/auric_dialogs.dart';
import '../widgets/gold_widgets.dart';

class OverviewScreen extends StatelessWidget {
  const OverviewScreen({super.key, required this.controller, required this.onNavigate});
  final FitnessController controller;
  final ValueChanged<int> onNavigate;

  @override
  Widget build(BuildContext context) {
    final g = controller.goals;
    final mealSum = FitRules.summarizeMeals(controller.meals);
    final goalEval = FitRules.evaluateGoals(g, mealSum.proteinG);
    final today = controller.activeDay;
    final trackSum = FitRules.summarizeDailyTrack(today.exercises);
    final bmi = FitRules.calculateBmi(controller.health.weightKg, controller.health.heightCm);
    final totalWeekMin = controller.weeklyVolume.fold<int>(0, (s, v) => s + v.minutes);

    return ListView(
      padding: const EdgeInsets.all(20),
      children: [
        AuricHeroBanner(
          kicker: 'Auric Athletics · Obsidian & Gold Performance Studio',
          title: 'Train With Precision Every Day',
          subtitle: 'Unify strength, cardio, HIIT, daily trainer prescriptions, macro nutrition, and recovery biometrics across Web, Android, iOS, and Windows.',
          primaryLabel: 'Start Today\'s Workout',
          onPrimary: () => onNavigate(4),
          secondaryLabel: 'Review Daily Goals',
          onSecondary: () => onNavigate(5),
        ),
        const SizedBox(height: 16),
        AuricKpiStrip(
          items: [
            AuricKpiItem(
              label: 'Active Calories',
              value: '${g.caloriesBurned}',
              sub: 'Goal ${g.caloriesTarget} kcal · ${FitRules.clampPct(g.caloriesBurned.toDouble(), g.caloriesTarget.toDouble())}%',
              highlightGold: true,
            ),
            AuricKpiItem(
              label: 'Active Minutes',
              value: '${g.activeMin}',
              sub: 'Target ${g.activeMinTarget} min · ${controller.workouts.length} logged',
            ),
            AuricKpiItem(
              label: 'Steps Today',
              value: '${g.stepsCurrent}',
              sub: 'Target ${g.stepsTarget} · ${g.streakDays}-day streak',
            ),
            AuricKpiItem(
              label: 'Readiness & BMI',
              value: '${controller.health.readinessScore}',
              sub: 'HRV ${controller.health.hrvMs} ms · BMI ${bmi.bmi} (${bmi.category})',
            ),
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
                  spacing: 12,
                  runSpacing: 10,
                  alignment: WrapAlignment.spaceBetween,
                  crossAxisAlignment: WrapCrossAlignment.center,
                  children: [
                    Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        const Text('Daily Goal Progress', style: TextStyle(fontSize: 16, fontWeight: FontWeight.w700, color: AuricColors.ink)),
                        const SizedBox(height: 2),
                        Text('${goalEval.metCount} of ${goalEval.totalCount} targets met · ${goalEval.overallPct}% overall completion', style: const TextStyle(fontSize: 12.5, color: AuricColors.inkMuted)),
                      ],
                    ),
                    Wrap(
                      spacing: 8,
                      runSpacing: 8,
                      children: [
                        OutlinedButton(onPressed: () => controller.incrementGoal(waterDelta: 0.25), child: const Text('+250 ml Water')),
                        OutlinedButton(onPressed: () => controller.incrementGoal(stepsDelta: 1000), child: const Text('+1,000 Steps')),
                        OutlinedButton(onPressed: () => AuricDialogs.showEditGoals(context, controller), child: const Text('Edit Goals')),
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
                        SizedBox(width: w, child: AuricProgressRing(label: 'Burn', valueText: '${g.caloriesBurned}', targetText: '${g.caloriesTarget}', percent: FitRules.clampPct(g.caloriesBurned.toDouble(), g.caloriesTarget.toDouble()))),
                        SizedBox(width: w, child: AuricProgressRing(label: 'Hydration', valueText: '${g.waterL.toStringAsFixed(1)}L', targetText: '${g.waterTargetL}L', percent: FitRules.clampPct(g.waterL, g.waterTargetL))),
                        SizedBox(width: w, child: AuricProgressRing(label: 'Protein', valueText: '${mealSum.proteinG}g', targetText: '${g.proteinTargetG}g', percent: FitRules.clampPct(mealSum.proteinG.toDouble(), g.proteinTargetG.toDouble()))),
                        SizedBox(width: w, child: AuricProgressRing(label: 'Active', valueText: '${g.activeMin}m', targetText: '${g.activeMinTarget}m', percent: FitRules.clampPct(g.activeMin.toDouble(), g.activeMinTarget.toDouble()))),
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
        LayoutBuilder(
          builder: (context, c) {
            final trackCard = Card(
              child: Padding(
                padding: const EdgeInsets.all(18),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        const Expanded(child: Text('Today\'s Trainer Workout Track', style: TextStyle(fontSize: 16, fontWeight: FontWeight.w700))),
                        AuricStatusLabel(
                          label: today.completed ? 'Completed' : '${trackSum.completionPct}% done',
                          tone: today.completed ? AuricTone.ok : AuricTone.gold,
                        ),
                      ],
                    ),
                    const SizedBox(height: 10),
                    Text(today.sessionTitle, style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w700, color: AuricColors.goldInk)),
                    const SizedBox(height: 3),
                    Text('${today.modality} · Coach ${controller.coachName(today.coachId)} · ${today.targetMin} min · ${trackSum.doneSets}/${trackSum.totalSets} sets', style: const TextStyle(fontSize: 12.5, color: AuricColors.inkMuted)),
                    const SizedBox(height: 10),
                    ClipRRect(
                      borderRadius: BorderRadius.circular(5),
                      child: LinearProgressIndicator(
                        value: trackSum.completionPct / 100.0,
                        minHeight: 7,
                        backgroundColor: AuricColors.border,
                        valueColor: AlwaysStoppedAnimation<Color>(today.completed ? AuricColors.ok : AuricColors.gold),
                      ),
                    ),
                    const SizedBox(height: 12),
                    ...today.exercises.take(3).map((ex) {
                      final done = ex.sets.where((s) => s.done).length;
                      return Padding(
                        padding: const EdgeInsets.symmetric(vertical: 6),
                        child: Row(
                          children: [
                            Expanded(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text(ex.name, style: const TextStyle(fontSize: 13.5, fontWeight: FontWeight.w600)),
                                  Text('Tempo ${ex.tempo} · Rest ${ex.restSec}s', style: const TextStyle(fontSize: 11.5, color: AuricColors.inkMuted)),
                                ],
                              ),
                            ),
                            Text('$done / ${ex.sets.length} sets', style: const TextStyle(fontSize: 12, color: AuricColors.inkSecondary, fontFeatures: [FontFeature.tabularFigures()])),
                          ],
                        ),
                      );
                    }),
                    const SizedBox(height: 10),
                    FilledButton(onPressed: () => onNavigate(4), child: const Text('Open Full Workout Track')),
                  ],
                ),
              ),
            );

            final barCard = Card(
              child: Padding(
                padding: const EdgeInsets.all(18),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        const Expanded(child: Text('Weekly Training Minutes', style: TextStyle(fontSize: 16, fontWeight: FontWeight.w700))),
                        Text('$totalWeekMin min total', style: const TextStyle(fontSize: 12, color: AuricColors.goldInk, fontFeatures: [FontFeature.tabularFigures()])),
                      ],
                    ),
                    const SizedBox(height: 14),
                    AuricWeeklyBarChart(
                      bars: controller.weeklyVolume
                          .map((v) => AuricWeeklyBarItem(day: v.day, minutes: v.minutes, kcal: v.kcal, label: v.label))
                          .toList(),
                    ),
                    const SizedBox(height: 10),
                    const Text('Highlighted brushed-gold bar marks peak training volume this week.', style: TextStyle(fontSize: 12, color: AuricColors.inkMuted)),
                  ],
                ),
              ),
            );

            if (c.maxWidth >= 860) {
              return Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Expanded(child: trackCard),
                  const SizedBox(width: 16),
                  Expanded(child: barCard),
                ],
              );
            }
            return Column(children: [trackCard, const SizedBox(height: 16), barCard]);
          },
        ),
      ],
    );
  }
}
