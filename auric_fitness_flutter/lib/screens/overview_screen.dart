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
    final volTrend = controller.weeklyVolume.map((v) => v.minutes.toDouble()).toList();
    final kcalTrend = controller.weeklyVolume.map((v) => v.kcal.toDouble()).toList();
    final hrvTrend = controller.health.logs.reversed.map((l) => l.hrvMs.toDouble()).toList();

    return ListView(
      padding: const EdgeInsets.fromLTRB(24, 22, 24, 30),
      children: [
        AuricHeroBanner(
          imageAsset: AuricAssets.heroStudio,
          kicker: 'Auric Athletics  ·  Private Performance Studio',
          title: 'Elevate Every Rep, Mile & Recovery Cycle',
          subtitle: 'Bespoke strength coaching, conditioning protocols, macro precision, and biometric readiness unified across Web, Android, iOS, and Windows.',
          primaryLabel: 'Start Today\'s Workout',
          onPrimary: () => onNavigate(4),
          secondaryLabel: 'Review Daily Goals',
          onSecondary: () => onNavigate(5),
          footnote: '${controller.activeTrainee.name}  ·  ${controller.activeTrainee.phase}  ·  Coach ${controller.coachName(controller.activeTrainee.coachId)}',
        ),
        const SizedBox(height: 18),
        AuricKpiStrip(
          items: [
            AuricKpiItem(
              label: 'Active Burn',
              value: '${g.caloriesBurned} kcal',
              sub: 'Goal ${g.caloriesTarget} kcal · ${FitRules.clampPct(g.caloriesBurned.toDouble(), g.caloriesTarget.toDouble())}% reached',
              highlightGold: true,
              trend: kcalTrend,
            ),
            AuricKpiItem(
              label: 'Active Time',
              value: '${g.activeMin} min',
              sub: 'Target ${g.activeMinTarget} min · ${controller.workouts.length} sessions logged',
              trend: volTrend,
            ),
            AuricKpiItem(
              label: 'Daily Steps',
              value: '${g.stepsCurrent}',
              sub: 'Target ${g.stepsTarget} · ${g.streakDays}-day streak',
              trend: g.weeklyConsistency.map((e) => e.toDouble()).toList(),
            ),
            AuricKpiItem(
              label: 'Readiness',
              value: '${controller.health.readinessScore}',
              sub: 'HRV ${controller.health.hrvMs} ms · BMI ${bmi.bmi} (${bmi.category})',
              trend: hrvTrend,
            ),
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
                runSpacing: 12,
                alignment: WrapAlignment.spaceBetween,
                crossAxisAlignment: WrapCrossAlignment.center,
                children: [
                  Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const Text(
                        'Daily Targets',
                        style: TextStyle(fontSize: 17, fontWeight: FontWeight.w700, letterSpacing: -0.2, color: AuricColors.ink),
                      ),
                      const SizedBox(height: 3),
                      Text(
                        '${goalEval.metCount} of ${goalEval.totalCount} targets complete · ${goalEval.overallPct}% overall readiness index',
                        style: const TextStyle(fontSize: 12.5, color: AuricColors.inkMuted),
                      ),
                    ],
                  ),
                  Wrap(
                    spacing: 8,
                    runSpacing: 8,
                    children: [
                      OutlinedButton(onPressed: () => controller.incrementGoal(waterDelta: 0.25), child: const Text('+250 ml Water')),
                      OutlinedButton(onPressed: () => controller.incrementGoal(stepsDelta: 1000), child: const Text('+1,000 Steps')),
                      OutlinedButton(onPressed: () => AuricDialogs.showEditGoals(context, controller), child: const Text('Edit Targets')),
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
        const SizedBox(height: 18),
        LayoutBuilder(
          builder: (context, c) {
            final trackCard = AuricSurfaceCard(
              padding: const EdgeInsets.all(22),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      const Expanded(
                        child: Text('Today\'s Prescription', style: TextStyle(fontSize: 17, fontWeight: FontWeight.w700, letterSpacing: -0.2)),
                      ),
                      AuricStatusLabel(
                        label: today.completed ? 'Signed Off' : '${trackSum.completionPct}% complete',
                        tone: today.completed ? AuricTone.ok : AuricTone.gold,
                      ),
                    ],
                  ),
                  const SizedBox(height: 12),
                  Text(today.sessionTitle, style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w700, color: AuricColors.goldInk)),
                  const SizedBox(height: 4),
                  Text(
                    '${today.modality} · Coach ${controller.coachName(today.coachId)} · ${today.targetMin} min · ${trackSum.doneSets}/${trackSum.totalSets} sets',
                    style: const TextStyle(fontSize: 12.5, color: AuricColors.inkMuted),
                  ),
                  const SizedBox(height: 12),
                  ClipRRect(
                    borderRadius: BorderRadius.circular(4),
                    child: LinearProgressIndicator(
                      value: trackSum.completionPct / 100.0,
                      minHeight: 5,
                      backgroundColor: AuricColors.border,
                      valueColor: AlwaysStoppedAnimation<Color>(today.completed ? AuricColors.ok : AuricColors.gold),
                    ),
                  ),
                  const SizedBox(height: 14),
                  ...today.exercises.take(4).map((ex) {
                    final done = ex.sets.where((s) => s.done).length;
                    return Container(
                      padding: const EdgeInsets.symmetric(vertical: 10),
                      decoration: const BoxDecoration(
                        border: Border(bottom: BorderSide(color: AuricColors.borderSubtle)),
                      ),
                      child: Row(
                        children: [
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(ex.name, style: const TextStyle(fontSize: 13.5, fontWeight: FontWeight.w600, color: AuricColors.ink)),
                                const SizedBox(height: 2),
                                Text('Tempo ${ex.tempo} · Rest ${ex.restSec}s', style: const TextStyle(fontSize: 11.5, color: AuricColors.inkMuted)),
                              ],
                            ),
                          ),
                          Text(
                            '$done / ${ex.sets.length} sets',
                            style: TextStyle(
                              fontSize: 12,
                              fontWeight: FontWeight.w600,
                              color: done == ex.sets.length ? AuricColors.ok : AuricColors.inkSecondary,
                              fontFeatures: const [FontFeature.tabularFigures()],
                            ),
                          ),
                        ],
                      ),
                    );
                  }),
                  const SizedBox(height: 16),
                  FilledButton(onPressed: () => onNavigate(4), child: const Text('Open Workout Track')),
                ],
              ),
            );

            final barCard = AuricSurfaceCard(
              padding: const EdgeInsets.all(22),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      const Expanded(
                        child: Text('Weekly Volume', style: TextStyle(fontSize: 17, fontWeight: FontWeight.w700, letterSpacing: -0.2)),
                      ),
                      Text(
                        '$totalWeekMin min total',
                        style: const TextStyle(fontSize: 12.5, fontWeight: FontWeight.w600, color: AuricColors.goldInk, fontFeatures: [FontFeature.tabularFigures()]),
                      ),
                    ],
                  ),
                  const SizedBox(height: 4),
                  const Text(
                    'Champagne highlight indicates your highest conditioning output this week.',
                    style: TextStyle(fontSize: 12.5, color: AuricColors.inkMuted),
                  ),
                  const SizedBox(height: 20),
                  AuricWeeklyBarChart(
                    bars: controller.weeklyVolume
                        .map((v) => AuricWeeklyBarItem(day: v.day, minutes: v.minutes, kcal: v.kcal, label: v.label))
                        .toList(),
                  ),
                ],
              ),
            );

            if (c.maxWidth >= 880) {
              return Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Expanded(child: trackCard),
                  const SizedBox(width: 18),
                  Expanded(child: barCard),
                ],
              );
            }
            return Column(children: [trackCard, const SizedBox(height: 18), barCard]);
          },
        ),
      ],
    );
  }
}
