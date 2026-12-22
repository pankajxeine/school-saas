/* Auric Athletics Flutter — All 8 luxury editorial interactive screens. */
export function addAuricScreens(add) {
  add('lib/screens/overview_screen.dart', 'screens', 'dart', 'Overview dashboard with cinematic photo hero, sparkline KPIs, watchmaker goal rings, workout track & weekly bars', `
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
          primaryLabel: 'Start Today\\'s Workout',
          onPrimary: () => onNavigate(4),
          secondaryLabel: 'Review Daily Goals',
          onSecondary: () => onNavigate(8),
          footnote: '\${controller.activeTrainee.name}  ·  \${controller.activeTrainee.phase}  ·  Coach \${controller.coachName(controller.activeTrainee.coachId)}',
        ),
        const SizedBox(height: 18),
        AuricKpiStrip(
          items: [
            AuricKpiItem(
              label: 'Active Burn',
              value: '\${g.caloriesBurned} kcal',
              sub: 'Goal \${g.caloriesTarget} kcal · \${FitRules.clampPct(g.caloriesBurned.toDouble(), g.caloriesTarget.toDouble())}% reached',
              highlightGold: true,
              trend: kcalTrend,
            ),
            AuricKpiItem(
              label: 'Active Time',
              value: '\${g.activeMin} min',
              sub: 'Target \${g.activeMinTarget} min · \${controller.workouts.length} sessions logged',
              trend: volTrend,
            ),
            AuricKpiItem(
              label: 'Daily Steps',
              value: '\${g.stepsCurrent}',
              sub: 'Target \${g.stepsTarget} · \${g.streakDays}-day streak',
              trend: g.weeklyConsistency.map((e) => e.toDouble()).toList(),
            ),
            AuricKpiItem(
              label: 'Readiness',
              value: '\${controller.health.readinessScore}',
              sub: 'HRV \${controller.health.hrvMs} ms · BMI \${bmi.bmi} (\${bmi.category})',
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
                        '\${goalEval.metCount} of \${goalEval.totalCount} targets complete · \${goalEval.overallPct}% overall readiness index',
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
                      SizedBox(width: w, child: AuricProgressRing(label: 'Steps', valueText: '\${g.stepsCurrent}', targetText: '\${g.stepsTarget}', percent: FitRules.clampPct(g.stepsCurrent.toDouble(), g.stepsTarget.toDouble()))),
                      SizedBox(width: w, child: AuricProgressRing(label: 'Burn', valueText: '\${g.caloriesBurned}', targetText: '\${g.caloriesTarget}', percent: FitRules.clampPct(g.caloriesBurned.toDouble(), g.caloriesTarget.toDouble()))),
                      SizedBox(width: w, child: AuricProgressRing(label: 'Hydration', valueText: '\${g.waterL.toStringAsFixed(1)}L', targetText: '\${g.waterTargetL}L', percent: FitRules.clampPct(g.waterL, g.waterTargetL))),
                      SizedBox(width: w, child: AuricProgressRing(label: 'Protein', valueText: '\${mealSum.proteinG}g', targetText: '\${g.proteinTargetG}g', percent: FitRules.clampPct(mealSum.proteinG.toDouble(), g.proteinTargetG.toDouble()))),
                      SizedBox(width: w, child: AuricProgressRing(label: 'Active', valueText: '\${g.activeMin}m', targetText: '\${g.activeMinTarget}m', percent: FitRules.clampPct(g.activeMin.toDouble(), g.activeMinTarget.toDouble()))),
                      SizedBox(width: w, child: AuricProgressRing(label: 'Sleep', valueText: '\${g.sleepHrs}h', targetText: '\${g.sleepTargetHrs}h', percent: FitRules.clampPct(g.sleepHrs, g.sleepTargetHrs))),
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
                        child: Text('Today\\'s Prescription', style: TextStyle(fontSize: 17, fontWeight: FontWeight.w700, letterSpacing: -0.2)),
                      ),
                      AuricStatusLabel(
                        label: today.completed ? 'Signed Off' : '\${trackSum.completionPct}% complete',
                        tone: today.completed ? AuricTone.ok : AuricTone.gold,
                      ),
                    ],
                  ),
                  const SizedBox(height: 12),
                  Text(today.sessionTitle, style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w700, color: AuricColors.goldInk)),
                  const SizedBox(height: 4),
                  Text(
                    '\${today.modality} · Coach \${controller.coachName(today.coachId)} · \${today.targetMin} min · \${trackSum.doneSets}/\${trackSum.totalSets} sets',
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
                                Text('Tempo \${ex.tempo} · Rest \${ex.restSec}s', style: const TextStyle(fontSize: 11.5, color: AuricColors.inkMuted)),
                              ],
                            ),
                          ),
                          Text(
                            '\$done / \${ex.sets.length} sets',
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
                        '\$totalWeekMin min total',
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
`);

  add('lib/screens/trainers_screen.dart', 'screens', 'dart', 'Editorial Trainer Portfolio with real studio portraits, underline specialty tabs & Inspect Coach modal', `
import 'package:flutter/material.dart';
import '../models/fitness_models.dart';
import '../state/fitness_controller.dart';
import '../theme/auric_theme.dart';
import '../widgets/auric_dialogs.dart';
import '../widgets/gold_widgets.dart';

class TrainersScreen extends StatefulWidget {
  const TrainersScreen({
    super.key,
    required this.controller,
    required this.onOpenTrack,
    required this.onInspectTrainer,
  });
  final FitnessController controller;
  final VoidCallback onOpenTrack;
  final ValueChanged<TrainerProfile> onInspectTrainer;

  @override
  State<TrainersScreen> createState() => _TrainersScreenState();
}

class _TrainersScreenState extends State<TrainersScreen> {
  String _filter = 'All';
  static const _specs = ['All', 'Weight Training', 'HIIT', 'Nutrition', 'Cardio', 'Mobility'];

  @override
  Widget build(BuildContext context) {
    final ctrl = widget.controller;
    final list = ctrl.trainers.where((t) => _filter == 'All' || t.specialty == _filter).toList();

    return ListView(
      padding: const EdgeInsets.fromLTRB(24, 22, 24, 30),
      children: [
        AuricSectionHeader(
          title: 'Coaching Faculty',
          subtitle: 'Certified performance specialists leading strength, HIIT conditioning, mobility, and precision nutrition.',
          trailing: FilledButton.icon(
            onPressed: () => AuricDialogs.showAddTrainer(context, ctrl),
            icon: const Icon(Icons.person_add_outlined, size: 17),
            label: const Text('Add Trainer'),
          ),
        ),
        const SizedBox(height: 16),
        AuricUnderlineTabs(
          items: _specs,
          selected: _filter,
          onSelected: (s) => setState(() => _filter = s),
        ),
        const SizedBox(height: 20),
        if (list.isEmpty)
          AuricSurfaceCard(
            padding: const EdgeInsets.all(32),
            child: Column(
              children: [
                Text('No coaches assigned to \$_filter yet.', style: const TextStyle(fontSize: 14.5, fontWeight: FontWeight.w600)),
                const SizedBox(height: 6),
                const Text('Add a specialist or choose another discipline above.', style: TextStyle(color: AuricColors.inkMuted, fontSize: 13)),
              ],
            ),
          )
        else
          LayoutBuilder(
            builder: (context, c) {
              final cols = c.maxWidth >= 980 ? 3 : (c.maxWidth >= 600 ? 2 : 1);
              final w = (c.maxWidth - (cols - 1) * 16) / cols;
              return Wrap(
                spacing: 16,
                runSpacing: 16,
                children: list.map((t) {
                  return SizedBox(
                    width: w,
                    child: AuricSurfaceCard(
                      goldAccent: t.id == 'co-marcus',
                      padding: const EdgeInsets.all(20),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Row(
                            children: [
                              AuricAvatarBadge(
                                name: t.name,
                                size: 64,
                                photoAsset: AuricAssets.portraitForTrainer(t.id),
                              ),
                              const SizedBox(width: 14),
                              Expanded(
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Text(
                                      '\${t.specialty} · \${t.experienceYears} yrs',
                                      style: const TextStyle(fontSize: 11.5, color: AuricColors.goldInk, fontWeight: FontWeight.w600),
                                    ),
                                    const SizedBox(height: 3),
                                    Text(
                                      t.name,
                                      maxLines: 1,
                                      overflow: TextOverflow.ellipsis,
                                      style: const TextStyle(fontSize: 19, fontWeight: FontWeight.w700, letterSpacing: -0.3),
                                    ),
                                    const SizedBox(height: 2),
                                    Text(
                                      t.title,
                                      maxLines: 1,
                                      overflow: TextOverflow.ellipsis,
                                      style: const TextStyle(fontSize: 12, color: AuricColors.inkMuted),
                                    ),
                                  ],
                                ),
                              ),
                            ],
                          ),
                          const SizedBox(height: 16),
                          Text(
                            t.bio,
                            maxLines: 3,
                            overflow: TextOverflow.ellipsis,
                            style: const TextStyle(fontSize: 13, color: AuricColors.inkSecondary, height: 1.5),
                          ),
                          const SizedBox(height: 16),
                          Container(
                            padding: const EdgeInsets.symmetric(vertical: 12),
                            decoration: const BoxDecoration(
                              border: Border(
                                top: BorderSide(color: AuricColors.borderSubtle),
                                bottom: BorderSide(color: AuricColors.borderSubtle),
                              ),
                            ),
                            child: Row(
                              children: [
                                Expanded(child: _stat('Roster', '\${t.activeTrainees} athletes')),
                                Container(width: 1, height: 28, color: AuricColors.borderSubtle),
                                const SizedBox(width: 14),
                                Expanded(child: _stat('Rating', '\${t.rating.toStringAsFixed(1)} / 5.0', gold: true)),
                              ],
                            ),
                          ),
                          const SizedBox(height: 12),
                          Text(
                            t.certifications.join(' · '),
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: const TextStyle(fontSize: 11.5, color: AuricColors.inkMuted),
                          ),
                          const SizedBox(height: 16),
                          SizedBox(
                            width: double.infinity,
                            child: FilledButton(
                              onPressed: () => widget.onInspectTrainer(t),
                              child: const Text('Inspect Coach Portfolio'),
                            ),
                          ),
                        ],
                      ),
                    ),
                  );
                }).toList(),
              );
            },
          ),
      ],
    );
  }

  Widget _stat(String label, String val, {bool gold = false}) => Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(label, style: const TextStyle(fontSize: 11, color: AuricColors.inkMuted)),
          const SizedBox(height: 2),
          Text(
            val,
            style: TextStyle(
              fontSize: 14.5,
              fontWeight: FontWeight.w700,
              color: gold ? AuricColors.goldBright : AuricColors.ink,
              fontFeatures: const [FontFeature.tabularFigures()],
            ),
          ),
        ],
      );
}
`);

  add('lib/screens/trainees_screen.dart', 'screens', 'dart', 'Trainee Portfolio with active athlete spotlight banner, portrait cards, strength PRs & roster switcher', `
import 'package:flutter/material.dart';
import '../models/fitness_models.dart';
import '../state/fitness_controller.dart';
import '../theme/auric_theme.dart';
import '../widgets/auric_dialogs.dart';
import '../widgets/gold_widgets.dart';

class TraineesScreen extends StatelessWidget {
  const TraineesScreen({
    super.key,
    required this.controller,
    required this.onInspectTrainee,
  });
  final FitnessController controller;
  final ValueChanged<TraineeProfile> onInspectTrainee;

  @override
  Widget build(BuildContext context) {
    final active = controller.activeTrainee;
    final activeDelta = '\${active.weightDeltaKg > 0 ? "+" : ""}\${active.weightDeltaKg.toStringAsFixed(1)} kg';

    return ListView(
      padding: const EdgeInsets.fromLTRB(24, 22, 24, 30),
      children: [
        AuricSectionHeader(
          title: 'Athlete Roster',
          subtitle: 'Individual training blocks, body composition deltas, strength PR benchmarks, and program adherence.',
          trailing: FilledButton.icon(
            onPressed: () => AuricDialogs.showAddTrainee(context, controller),
            icon: const Icon(Icons.person_add_outlined, size: 17),
            label: const Text('Add Trainee'),
          ),
        ),
        const SizedBox(height: 18),
        AuricSurfaceCard(
          goldAccent: true,
          padding: const EdgeInsets.all(22),
          child: Wrap(
            spacing: 22,
            runSpacing: 16,
            alignment: WrapAlignment.spaceBetween,
            crossAxisAlignment: WrapCrossAlignment.center,
            children: [
              Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  AuricAvatarBadge(
                    name: active.name,
                    size: 76,
                    photoAsset: AuricAssets.portraitForTrainee(active.id),
                  ),
                  const SizedBox(width: 18),
                  ConstrainedBox(
                    constraints: const BoxConstraints(maxWidth: 420),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text('Active Profile · Coach \${controller.coachName(active.coachId)}', style: const TextStyle(fontSize: 11.5, color: AuricColors.goldInk, fontWeight: FontWeight.w600)),
                        const SizedBox(height: 3),
                        Text(active.name, style: const TextStyle(fontSize: 24, fontWeight: FontWeight.w700, letterSpacing: -0.45)),
                        const SizedBox(height: 3),
                        Text('\${active.goal} · \${active.phase}', style: const TextStyle(fontSize: 13, color: AuricColors.inkSecondary)),
                      ],
                    ),
                  ),
                ],
              ),
              Wrap(
                spacing: 24,
                runSpacing: 12,
                children: [
                  _spot('Weight', '\${active.weightKg} kg'),
                  _spot('Block Delta', activeDelta, gold: true),
                  _spot('Bench PR', '\${active.benchKg} kg'),
                  _spot('Squat PR', '\${active.squatKg} kg'),
                  _spot('Deadlift PR', '\${active.deadliftKg} kg'),
                  _spot('5K Pace', active.run5k),
                ],
              ),
            ],
          ),
        ),
        const SizedBox(height: 18),
        LayoutBuilder(
          builder: (context, c) {
            final cols = c.maxWidth >= 820 ? 2 : 1;
            final w = (c.maxWidth - (cols - 1) * 16) / cols;
            return Wrap(
              spacing: 16,
              runSpacing: 16,
              children: controller.trainees.map((tr) {
                final isSelected = tr.id == controller.activeTraineeId;
                final deltaTxt = '\${tr.weightDeltaKg > 0 ? "+" : ""}\${tr.weightDeltaKg.toStringAsFixed(1)} kg';
                return SizedBox(
                  width: w,
                  child: AuricSurfaceCard(
                    goldAccent: isSelected,
                    padding: const EdgeInsets.all(20),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          children: [
                            AuricAvatarBadge(
                              name: tr.name,
                              size: 56,
                              goldBorder: isSelected,
                              photoAsset: AuricAssets.portraitForTrainee(tr.id),
                            ),
                            const SizedBox(width: 14),
                            Expanded(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text(
                                    '\${tr.phase} · Coach \${controller.coachName(tr.coachId)}',
                                    maxLines: 1,
                                    overflow: TextOverflow.ellipsis,
                                    style: const TextStyle(fontSize: 11.5, color: AuricColors.inkMuted),
                                  ),
                                  const SizedBox(height: 2),
                                  Text(tr.name, style: const TextStyle(fontSize: 18.5, fontWeight: FontWeight.w700, letterSpacing: -0.25)),
                                  Text(tr.goal, maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 12.5, color: AuricColors.inkSecondary)),
                                ],
                              ),
                            ),
                          ],
                        ),
                        const SizedBox(height: 16),
                        Container(
                          padding: const EdgeInsets.symmetric(vertical: 12),
                          decoration: const BoxDecoration(
                            border: Border(
                              top: BorderSide(color: AuricColors.borderSubtle),
                              bottom: BorderSide(color: AuricColors.borderSubtle),
                            ),
                          ),
                          child: Row(
                            children: [
                              Expanded(child: _cell('Weight', '\${tr.weightKg} kg', false)),
                              Expanded(child: _cell('Delta', deltaTxt, true)),
                              Expanded(child: _cell('Body Fat', '\${tr.bodyFatPct}%', false)),
                              Expanded(child: _cell('Adherence', '\${tr.adherencePct}%', false)),
                            ],
                          ),
                        ),
                        const SizedBox(height: 12),
                        Text(
                          'Bench \${tr.benchKg} kg  ·  Squat \${tr.squatKg} kg  ·  Deadlift \${tr.deadliftKg} kg  ·  5K \${tr.run5k}',
                          style: const TextStyle(fontSize: 12, color: AuricColors.inkSecondary, fontFeatures: [FontFeature.tabularFigures()]),
                        ),
                        const SizedBox(height: 16),
                        Wrap(
                          spacing: 10,
                          runSpacing: 8,
                          children: [
                            FilledButton(
                              onPressed: () => onInspectTrainee(tr),
                              child: const Text('Inspect Portfolio'),
                            ),
                            OutlinedButton(
                              onPressed: () => controller.setActiveTrainee(tr.id),
                              child: Text(isSelected ? 'Active Profile' : 'Set Active'),
                            ),
                          ],
                        ),
                      ],
                    ),
                  ),
                );
              }).toList(),
            );
          },
        ),
      ],
    );
  }

  Widget _spot(String label, String val, {bool gold = false}) => Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(label, style: const TextStyle(fontSize: 11, color: AuricColors.inkMuted)),
          const SizedBox(height: 2),
          Text(
            val,
            style: TextStyle(
              fontSize: 16,
              fontWeight: FontWeight.w700,
              color: gold ? AuricColors.goldBright : AuricColors.ink,
              fontFeatures: const [FontFeature.tabularFigures()],
            ),
          ),
        ],
      );

  Widget _cell(String label, String val, bool gold) => Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(label, style: const TextStyle(fontSize: 11, color: AuricColors.inkMuted)),
          const SizedBox(height: 2),
          Text(
            val,
            style: TextStyle(
              fontSize: 14.5,
              fontWeight: FontWeight.w700,
              color: gold ? AuricColors.goldBright : AuricColors.ink,
              fontFeatures: const [FontFeature.tabularFigures()],
            ),
          ),
        ],
      );
}
`);

  add('lib/screens/training_screen.dart', 'screens', 'dart', 'Training Profiles with cinematic HIIT photo banner, bespoke chronograph timer dial, underline filters & workout log', `
import 'dart:async';
import 'package:flutter/material.dart';
import '../domain/fit_rules.dart';
import '../models/fitness_models.dart';
import '../state/fitness_controller.dart';
import '../theme/auric_theme.dart';
import '../widgets/auric_dialogs.dart';
import '../widgets/gold_widgets.dart';

class TrainingScreen extends StatefulWidget {
  const TrainingScreen({super.key, required this.controller});
  final FitnessController controller;

  @override
  State<TrainingScreen> createState() => _TrainingScreenState();
}

class _TrainingScreenState extends State<TrainingScreen> {
  String _modality = 'All';
  int _rounds = 6;
  int _workSec = 40;
  int _restSec = 20;
  int _round = 1;
  String _phase = 'work';
  int _remaining = 40;
  bool _running = false;
  Timer? _timer;

  @override
  void dispose() {
    _timer?.cancel();
    super.dispose();
  }

  void _toggleTimer() {
    if (_running) {
      _timer?.cancel();
      setState(() => _running = false);
      return;
    }
    if (_phase == 'done') {
      _round = 1;
      _phase = 'work';
      _remaining = _workSec;
    }
    setState(() => _running = true);
    _timer = Timer.periodic(const Duration(seconds: 1), (_) {
      if (!mounted) return;
      setState(() {
        if (_remaining > 1) {
          _remaining -= 1;
        } else {
          _advancePhase();
        }
      });
    });
  }

  void _advancePhase() {
    if (_phase == 'work') {
      if (_round >= _rounds) {
        _phase = 'done';
        _remaining = 0;
        _running = false;
        _timer?.cancel();
      } else {
        _phase = 'rest';
        _remaining = _restSec;
      }
    } else if (_phase == 'rest') {
      _round += 1;
      _phase = 'work';
      _remaining = _workSec;
    }
  }

  void _resetTimer() {
    _timer?.cancel();
    setState(() {
      _running = false;
      _round = 1;
      _phase = 'work';
      _remaining = _workSec;
    });
  }

  @override
  Widget build(BuildContext context) {
    final ctrl = widget.controller;
    final mods = ['All', ...FitRules.modalities];
    final profiles = ctrl.trainingProfiles.where((p) => _modality == 'All' || p.modality == _modality).toList();
    final logs = ctrl.workouts.where((w) => _modality == 'All' || w.modality == _modality).toList();
    final totalHiit = FitRules.calculateHiitDurationSec(_rounds, _workSec, _restSec);
    final phaseDenom = _phase == 'rest' ? (_restSec == 0 ? 1 : _restSec) : _workSec;
    final dialProgress = _phase == 'done' ? 1.0 : (_remaining / phaseDenom).clamp(0.0, 1.0).toDouble();
    final accent = _phase == 'rest' ? AuricColors.info : (_phase == 'done' ? AuricColors.ok : AuricColors.gold);

    return ListView(
      padding: const EdgeInsets.fromLTRB(24, 22, 24, 30),
      children: [
        AuricSectionHeader(
          title: 'Training Profiles',
          subtitle: 'Structured weight training, cardio, HIIT, mobility, and cross-training protocols paired with a live studio chronograph.',
          trailing: FilledButton.icon(
            onPressed: () => AuricDialogs.showLogWorkout(context, ctrl),
            icon: const Icon(Icons.add, size: 17),
            label: const Text('Log Workout'),
          ),
        ),
        const SizedBox(height: 18),
        ClipRRect(
          borderRadius: BorderRadius.circular(16),
          child: Container(
            decoration: BoxDecoration(
              borderRadius: BorderRadius.circular(16),
              border: Border.all(color: AuricColors.goldBorder),
              gradient: AuricGradients.goldTintedCard,
            ),
            child: Stack(
              children: [
                Positioned.fill(
                  child: Image.asset(
                    AuricAssets.trainingHiit,
                    fit: BoxFit.cover,
                    errorBuilder: (_, __, ___) => const SizedBox.shrink(),
                  ),
                ),
                Positioned.fill(
                  child: DecoratedBox(
                    decoration: BoxDecoration(gradient: AuricGradients.heroScrim),
                  ),
                ),
                Padding(
                  padding: const EdgeInsets.all(26),
                  child: Wrap(
                    spacing: 28,
                    runSpacing: 22,
                    alignment: WrapAlignment.spaceBetween,
                    crossAxisAlignment: WrapCrossAlignment.center,
                    children: [
                      Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          AuricHiitDial(
                            clockText: FitRules.formatClock(_remaining),
                            phaseLabel: _phase == 'done' ? 'COMPLETE' : _phase.toUpperCase(),
                            progress: dialProgress,
                            accentColor: accent,
                          ),
                          const SizedBox(width: 24),
                          ConstrainedBox(
                            constraints: const BoxConstraints(maxWidth: 320),
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                const Text(
                                  'Interval Chronograph',
                                  style: TextStyle(fontSize: 22, fontWeight: FontWeight.w700, letterSpacing: -0.4, color: AuricColors.ink),
                                ),
                                const SizedBox(height: 6),
                                Text(
                                  'Round \$_round of \$_rounds  ·  \${_workSec}s work / \${_restSec}s rest',
                                  style: const TextStyle(fontSize: 13, color: AuricColors.goldInk, fontWeight: FontWeight.w600, fontFeatures: [FontFeature.tabularFigures()]),
                                ),
                                const SizedBox(height: 4),
                                Text(
                                  'Total protocol length \${FitRules.formatClock(totalHiit)}',
                                  style: const TextStyle(fontSize: 12.5, color: AuricColors.inkSecondary, fontFeatures: [FontFeature.tabularFigures()]),
                                ),
                                const SizedBox(height: 16),
                                Wrap(
                                  spacing: 10,
                                  runSpacing: 8,
                                  children: [
                                    FilledButton.icon(
                                      onPressed: _toggleTimer,
                                      icon: Icon(_running ? Icons.pause : Icons.play_arrow, size: 18),
                                      label: Text(_running ? 'Pause' : 'Start Timer'),
                                    ),
                                    OutlinedButton(
                                      onPressed: () => setState(_advancePhase),
                                      child: const Text('Next'),
                                    ),
                                    OutlinedButton(
                                      onPressed: _resetTimer,
                                      child: const Text('Reset'),
                                    ),
                                  ],
                                ),
                              ],
                            ),
                          ),
                        ],
                      ),
                      Wrap(
                        spacing: 10,
                        runSpacing: 10,
                        children: [
                          _presetButton('Classic 40/20', 6, 40, 20),
                          _presetButton('Tabata 20/10', 8, 20, 10),
                          _presetButton('EMOM 45/15', 10, 45, 15),
                        ],
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 20),
        AuricUnderlineTabs(
          items: mods,
          selected: _modality,
          onSelected: (m) => setState(() => _modality = m),
        ),
        const SizedBox(height: 18),
        LayoutBuilder(
          builder: (context, c) {
            final cols = c.maxWidth >= 900 ? 3 : (c.maxWidth >= 560 ? 2 : 1);
            final w = (c.maxWidth - (cols - 1) * 16) / cols;
            return Wrap(
              spacing: 16,
              runSpacing: 16,
              children: profiles.map((p) {
                return SizedBox(
                  width: w,
                  child: AuricSurfaceCard(
                    padding: const EdgeInsets.all(20),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: [
                            AuricStatusLabel(label: p.modality, tone: AuricTone.gold),
                            Text(p.frequency, style: const TextStyle(fontSize: 11.5, color: AuricColors.inkMuted)),
                          ],
                        ),
                        const SizedBox(height: 8),
                        Text(p.title, style: const TextStyle(fontSize: 17.5, fontWeight: FontWeight.w700, letterSpacing: -0.2)),
                        const SizedBox(height: 6),
                        Text(p.focus, style: const TextStyle(fontSize: 12.5, color: AuricColors.inkSecondary, height: 1.45)),
                        const SizedBox(height: 14),
                        Container(
                          padding: const EdgeInsets.only(top: 12),
                          decoration: const BoxDecoration(
                            border: Border(top: BorderSide(color: AuricColors.borderSubtle)),
                          ),
                          child: Row(
                            mainAxisAlignment: MainAxisAlignment.spaceBetween,
                            children: [
                              Text('\${p.avgDuration} · \${p.targetZone}', style: const TextStyle(fontSize: 11.5, color: AuricColors.inkMuted)),
                              Flexible(
                                child: Text(
                                  p.equipment,
                                  maxLines: 1,
                                  overflow: TextOverflow.ellipsis,
                                  style: const TextStyle(fontSize: 11.5, color: AuricColors.inkSecondary),
                                ),
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                  ),
                );
              }).toList(),
            );
          },
        ),
        const SizedBox(height: 20),
        AuricResponsiveDataView<WorkoutLog>(
          title: 'Logged Workouts',
          items: logs,
          searchHint: 'Search title or modality...',
          searchMatcher: (w, q) => w.title.toLowerCase().contains(q) || w.modality.toLowerCase().contains(q),
          columns: const [
            DataColumn(label: Text('Session')),
            DataColumn(label: Text('Modality')),
            DataColumn(label: Text('Date')),
            DataColumn(label: Text('Duration')),
            DataColumn(label: Text('Calories')),
            DataColumn(label: Text('Volume')),
            DataColumn(label: Text('Action')),
          ],
          rowCells: (w) => [
            DataCell(Text(w.title, style: const TextStyle(fontWeight: FontWeight.w600))),
            DataCell(AuricStatusLabel(label: w.modality, tone: AuricTone.gold)),
            DataCell(Text(w.date, style: const TextStyle(color: AuricColors.inkSecondary))),
            DataCell(Text('\${w.durationMin} min', style: const TextStyle(fontFeatures: [FontFeature.tabularFigures()]))),
            DataCell(Text('\${w.calories} kcal', style: const TextStyle(fontFeatures: [FontFeature.tabularFigures()]))),
            DataCell(Text('\${w.volumeKg.toInt()} kg', style: const TextStyle(fontFeatures: [FontFeature.tabularFigures()]))),
            DataCell(TextButton(
              onPressed: () => ctrl.deleteWorkout(w.id),
              child: const Text('Remove', style: TextStyle(color: AuricColors.danger)),
            )),
          ],
          cardBuilder: (_, w) => Container(
            padding: const EdgeInsets.all(15),
            decoration: BoxDecoration(
              color: AuricColors.surfaceAlt,
              borderRadius: BorderRadius.circular(10),
              border: Border.all(color: AuricColors.borderSubtle),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    Expanded(child: Text(w.title, style: const TextStyle(fontWeight: FontWeight.w700))),
                    AuricStatusLabel(label: w.modality, tone: AuricTone.gold),
                  ],
                ),
                const SizedBox(height: 5),
                Text('\${w.date} · \${w.durationMin} min · \${w.calories} kcal · \${w.volumeKg.toInt()} kg', style: const TextStyle(fontSize: 12, color: AuricColors.inkMuted, fontFeatures: [FontFeature.tabularFigures()])),
                if (w.notes.isNotEmpty) ...[
                  const SizedBox(height: 5),
                  Text(w.notes, style: const TextStyle(fontSize: 12.5, color: AuricColors.inkSecondary)),
                ],
                Align(
                  alignment: Alignment.centerRight,
                  child: TextButton(onPressed: () => ctrl.deleteWorkout(w.id), child: const Text('Remove', style: TextStyle(color: AuricColors.danger))),
                ),
              ],
            ),
          ),
        ),
      ],
    );
  }

  Widget _presetButton(String label, int r, int w, int rest) {
    final active = _rounds == r && _workSec == w && _restSec == rest;
    return InkWell(
      borderRadius: BorderRadius.circular(8),
      onTap: () {
        _timer?.cancel();
        setState(() {
          _running = false;
          _rounds = r;
          _workSec = w;
          _restSec = rest;
          _round = 1;
          _phase = 'work';
          _remaining = w;
        });
      },
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
        decoration: BoxDecoration(
          color: active ? AuricColors.goldSoft : const Color(0xCC0C0C10),
          borderRadius: BorderRadius.circular(8),
          border: Border.all(color: active ? AuricColors.gold : AuricColors.border),
        ),
        child: Text(
          label,
          style: TextStyle(
            fontSize: 12,
            fontWeight: FontWeight.w600,
            color: active ? AuricColors.goldBright : AuricColors.inkSecondary,
          ),
        ),
      ),
    );
  }
}
`);

  add('lib/screens/daily_track_screen.dart', 'screens', 'dart', 'Customizable multi-muscle Daily Workout Track with sculpted calendar strip, split combo loaders, inline alternative swaps, reorder & set controls', `
import 'package:flutter/material.dart';
import '../data/exercise_catalog.dart';
import '../domain/fit_rules.dart';
import '../state/fitness_controller.dart';
import '../theme/auric_theme.dart';
import '../widgets/auric_dialogs.dart';
import '../widgets/gold_widgets.dart';

class DailyTrackScreen extends StatelessWidget {
  const DailyTrackScreen({
    super.key,
    required this.controller,
    required this.onOpenLibrary,
    required this.onOpenPrograms,
  });
  final FitnessController controller;
  final VoidCallback onOpenLibrary;
  final VoidCallback onOpenPrograms;

  static const _muscleBar = [
    'Chest',
    'Back',
    'Legs',
    'Shoulders',
    'Biceps',
    'Triceps',
    'Arms',
    'Core',
    'Glutes',
    'Cardio',
  ];

  @override
  Widget build(BuildContext context) {
    final day = controller.activeDay;
    final sum = FitRules.summarizeDailyTrack(day.exercises);
    final isTrainer = controller.roleView == 'trainer';
    final selectedMuscles = controller.trackMuscleFilters;

    final visibleExercises = selectedMuscles.isEmpty
        ? day.exercises
        : day.exercises.where((ex) => ex.allMuscles.any(selectedMuscles.contains)).toList();

    final dayMuscles = <String>{};
    for (final ex in day.exercises) {
      dayMuscles.addAll(ex.allMuscles);
    }

    return ListView(
      padding: const EdgeInsets.fromLTRB(24, 22, 24, 34),
      children: [
        AuricSectionHeader(
          title: 'Daily Workout Track',
          subtitle: 'Fully customizable multi-muscle session planner with inline alternative swaps, reordering, and live volume tracking.',
          trailing: Wrap(
            spacing: 10,
            runSpacing: 8,
            children: [
              SegmentedButton<String>(
                showSelectedIcon: false,
                segments: const [
                  ButtonSegment(value: 'trainee', label: Text('Trainee')),
                  ButtonSegment(value: 'trainer', label: Text('Trainer')),
                ],
                selected: {controller.roleView},
                onSelectionChanged: (s) {
                  if (s.isNotEmpty) controller.setRoleView(s.first);
                },
              ),
              OutlinedButton.icon(
                onPressed: onOpenLibrary,
                icon: const Icon(Icons.menu_book_outlined, size: 16),
                label: const Text('Browse Library'),
              ),
              FilledButton.icon(
                onPressed: () => AuricDialogs.showAddExercise(context, controller),
                icon: const Icon(Icons.add, size: 17),
                label: const Text('Add Custom'),
              ),
            ],
          ),
        ),
        const SizedBox(height: 18),
        /* 7-day sculpted calendar strip */
        SingleChildScrollView(
          scrollDirection: Axis.horizontal,
          child: Row(
            children: List.generate(controller.dailyTracks.length, (idx) {
              final d = controller.dailyTracks[idx];
              final active = idx == controller.activeDayIndex;
              final dSum = FitRules.summarizeDailyTrack(d.exercises);
              return Padding(
                padding: const EdgeInsets.only(right: 10),
                child: InkWell(
                  borderRadius: BorderRadius.circular(12),
                  onTap: () => controller.setActiveDay(idx),
                  child: AnimatedContainer(
                    duration: const Duration(milliseconds: 160),
                    width: 102,
                    padding: const EdgeInsets.symmetric(vertical: 12, horizontal: 10),
                    decoration: BoxDecoration(
                      gradient: active ? AuricGradients.goldTintedCard : null,
                      color: active ? null : AuricColors.surface,
                      borderRadius: BorderRadius.circular(12),
                      border: Border.all(color: active ? AuricColors.gold : AuricColors.border),
                    ),
                    child: Column(
                      children: [
                        Text(d.dow, style: TextStyle(fontSize: 11, fontWeight: FontWeight.w600, color: active ? AuricColors.goldInk : AuricColors.inkMuted)),
                        const SizedBox(height: 3),
                        Text(
                          d.num,
                          style: TextStyle(
                            fontSize: 22,
                            fontWeight: FontWeight.w700,
                            color: active ? AuricColors.goldBright : AuricColors.ink,
                            fontFeatures: const [FontFeature.tabularFigures()],
                          ),
                        ),
                        const SizedBox(height: 4),
                        Text(
                          d.completed ? 'Signed Off' : d.tag,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: TextStyle(fontSize: 10.5, fontWeight: FontWeight.w600, color: d.completed ? AuricColors.ok : AuricColors.inkSecondary),
                        ),
                        const SizedBox(height: 6),
                        ClipRRect(
                          borderRadius: BorderRadius.circular(3),
                          child: LinearProgressIndicator(
                            value: dSum.completionPct / 100.0,
                            minHeight: 3,
                            backgroundColor: AuricColors.borderSubtle,
                            valueColor: AlwaysStoppedAnimation<Color>(d.completed ? AuricColors.ok : AuricColors.gold),
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
              );
            }),
          ),
        ),
        const SizedBox(height: 18),
        AuricKpiStrip(
          items: [
            AuricKpiItem(label: 'Session Focus', value: day.modality, sub: dayMuscles.isEmpty ? 'Coach \${controller.coachName(day.coachId)}' : dayMuscles.take(3).join(' · ')),
            AuricKpiItem(label: 'Completion', value: '\${sum.completionPct}%', sub: '\${sum.doneSets} / \${sum.totalSets} sets checked', highlightGold: true),
            AuricKpiItem(label: 'Volume Logged', value: '\${sum.doneVolumeKg} kg', sub: 'Planned \${sum.totalVolumeKg} kg'),
            AuricKpiItem(label: 'Exercises', value: '\${day.exercises.length}', sub: 'Target \${day.targetMin} min'),
          ],
        ),
        const SizedBox(height: 18),
        /* Split Combo Quick Loader + Multi-Muscle Filter Panel */
        AuricSurfaceCard(
          padding: const EdgeInsets.all(18),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Wrap(
                spacing: 10,
                runSpacing: 8,
                alignment: WrapAlignment.spaceBetween,
                crossAxisAlignment: WrapCrossAlignment.center,
                children: [
                  const Text('Customize Split & Muscle Focus', style: TextStyle(fontSize: 15, fontWeight: FontWeight.w700)),
                  Wrap(
                    spacing: 8,
                    children: [
                      TextButton.icon(
                        onPressed: onOpenPrograms,
                        icon: const Icon(Icons.view_week_outlined, size: 15),
                        label: const Text('Weekly Programs'),
                      ),
                      if (selectedMuscles.isNotEmpty)
                        TextButton(
                          onPressed: controller.clearTrackMuscleFilter,
                          child: const Text('Show All Muscles'),
                        ),
                    ],
                  ),
                ],
              ),
              const SizedBox(height: 10),
              const Text('Filter active day by one or multiple muscle groups (e.g. Biceps + Triceps):', style: TextStyle(fontSize: 12, color: AuricColors.inkMuted)),
              const SizedBox(height: 8),
              Wrap(
                spacing: 7,
                runSpacing: 7,
                children: [
                  FilterChip(
                    label: const Text('All'),
                    selected: selectedMuscles.isEmpty,
                    showCheckmark: false,
                    selectedColor: AuricColors.goldSoft,
                    backgroundColor: AuricColors.surfaceAlt,
                    side: BorderSide(color: selectedMuscles.isEmpty ? AuricColors.gold : AuricColors.border),
                    labelStyle: TextStyle(fontSize: 11.5, fontWeight: FontWeight.w600, color: selectedMuscles.isEmpty ? AuricColors.goldBright : AuricColors.inkSecondary),
                    onSelected: (_) => controller.clearTrackMuscleFilter(),
                  ),
                  ..._muscleBar.map((m) {
                    final on = selectedMuscles.contains(m);
                    return FilterChip(
                      label: Text(m),
                      selected: on,
                      showCheckmark: false,
                      selectedColor: AuricColors.goldSoft,
                      backgroundColor: AuricColors.surfaceAlt,
                      side: BorderSide(color: on ? AuricColors.gold : AuricColors.border),
                      labelStyle: TextStyle(fontSize: 11.5, fontWeight: FontWeight.w600, color: on ? AuricColors.goldBright : AuricColors.inkSecondary),
                      onSelected: (_) => controller.toggleTrackMuscleFilter(m),
                    );
                  }),
                ],
              ),
              const Divider(height: 24),
              const Text('Quick-load a Multi-Muscle Split Combo:', style: TextStyle(fontSize: 12, color: AuricColors.inkMuted)),
              const SizedBox(height: 8),
              SingleChildScrollView(
                scrollDirection: Axis.horizontal,
                child: Row(
                  children: ExerciseCatalog.splitCombos.map((combo) => Padding(
                        padding: const EdgeInsets.only(right: 8),
                        child: OutlinedButton(
                          onPressed: () {
                            controller.applySplitCombo(combo, replaceDay: true);
                            ScaffoldMessenger.of(context).showSnackBar(
                              SnackBar(content: Text('Loaded "\${combo.name}" for \${day.dow}.')),
                            );
                          },
                          child: Text(combo.name.split('(').first.trim(), style: const TextStyle(fontSize: 12)),
                        ),
                      )).toList(),
                ),
              ),
            ],
          ),
        ),
        const SizedBox(height: 18),
        AuricSurfaceCard(
          padding: const EdgeInsets.all(22),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Wrap(
                spacing: 14,
                runSpacing: 12,
                alignment: WrapAlignment.spaceBetween,
                crossAxisAlignment: WrapCrossAlignment.center,
                children: [
                  Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(day.sessionTitle, style: const TextStyle(fontSize: 20, fontWeight: FontWeight.w700, letterSpacing: -0.3)),
                      const SizedBox(height: 4),
                      Text(
                        '\${isTrainer ? "Trainer Prescription Cue" : "Coach Guidance"}: \${day.trainerCue}',
                        style: const TextStyle(fontSize: 13, color: AuricColors.inkSecondary),
                      ),
                    ],
                  ),
                  FilledButton(
                    onPressed: day.completed ? null : () => AuricDialogs.showCompleteDay(context, controller),
                    child: Text(day.completed ? 'Signed Off' : 'Complete & Sign Off'),
                  ),
                ],
              ),
              const SizedBox(height: 14),
              ClipRRect(
                borderRadius: BorderRadius.circular(4),
                child: LinearProgressIndicator(
                  value: sum.completionPct / 100.0,
                  minHeight: 5,
                  backgroundColor: AuricColors.border,
                  valueColor: AlwaysStoppedAnimation<Color>(day.completed ? AuricColors.ok : AuricColors.gold),
                ),
              ),
              if (day.feedback.isNotEmpty) ...[
                const SizedBox(height: 14),
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 11),
                  decoration: BoxDecoration(
                    color: AuricColors.ok.withValues(alpha: 0.08),
                    borderRadius: BorderRadius.circular(8),
                    border: Border.all(color: AuricColors.ok.withValues(alpha: 0.3)),
                  ),
                  child: Text('Sign-off note: \${day.feedback}', style: const TextStyle(fontSize: 12.5, color: AuricColors.ok)),
                ),
              ],
              const SizedBox(height: 18),
              if (visibleExercises.isEmpty)
                Padding(
                  padding: const EdgeInsets.symmetric(vertical: 28),
                  child: Column(
                    children: [
                      Text(
                        selectedMuscles.isEmpty
                            ? 'No exercises on this day yet.'
                            : 'No exercises match \${selectedMuscles.join(" + ")} on this day.',
                        style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w600),
                      ),
                      const SizedBox(height: 10),
                      Wrap(
                        spacing: 10,
                        children: [
                          if (selectedMuscles.isNotEmpty)
                            OutlinedButton(onPressed: controller.clearTrackMuscleFilter, child: const Text('Clear Muscle Filter')),
                          FilledButton(onPressed: onOpenLibrary, child: const Text('Add From Exercise Library')),
                        ],
                      ),
                    ],
                  ),
                )
              else
                ...visibleExercises.map((ex) {
                  final alts = ExerciseCatalog.alternativesForIds(
                    ex.alternativeIds,
                    fallbackMuscle: ex.primaryMuscle,
                    excludeName: ex.name,
                  );
                  final est1rm = FitRules.estimateExercise1rm(ex);
                  final exVol = ex.sets.fold<double>(0, (acc, s) => acc + (s.reps * s.weightKg)).round();
                  final realIdx = day.exercises.indexOf(ex);

                  return Container(
                    margin: const EdgeInsets.only(bottom: 16),
                    padding: const EdgeInsets.all(16),
                    decoration: BoxDecoration(
                      color: AuricColors.surfaceAlt.withValues(alpha: 0.65),
                      borderRadius: BorderRadius.circular(12),
                      border: Border.all(color: AuricColors.borderSubtle),
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Wrap(
                          spacing: 10,
                          runSpacing: 8,
                          alignment: WrapAlignment.spaceBetween,
                          crossAxisAlignment: WrapCrossAlignment.center,
                          children: [
                            ConstrainedBox(
                              constraints: const BoxConstraints(maxWidth: 520),
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text(
                                    '\${ex.primaryMuscle}\${ex.secondaryMuscles.isNotEmpty ? " · " + ex.secondaryMuscles.join(", ") : ""}  ·  \${ex.equipment}',
                                    style: const TextStyle(fontSize: 11.5, fontWeight: FontWeight.w600, color: AuricColors.goldInk),
                                  ),
                                  const SizedBox(height: 3),
                                  Text(ex.name, style: const TextStyle(fontSize: 16.5, fontWeight: FontWeight.w700)),
                                  const SizedBox(height: 2),
                                  Text(
                                    'Tempo \${ex.tempo}  ·  Rest \${ex.restSec}s  ·  \${ex.cue}',
                                    style: const TextStyle(fontSize: 12, color: AuricColors.inkMuted),
                                  ),
                                ],
                              ),
                            ),
                            Wrap(
                              spacing: 4,
                              runSpacing: 4,
                              crossAxisAlignment: WrapCrossAlignment.center,
                              children: [
                                if (alts.isNotEmpty)
                                  PopupMenuButton<ExerciseCatalogItem>(
                                    tooltip: 'Swap Alternative Exercise',
                                    color: AuricColors.surfaceElevated,
                                    onSelected: (alt) {
                                      controller.swapExerciseAlternative(ex.id, alt);
                                      ScaffoldMessenger.of(context).showSnackBar(
                                        SnackBar(content: Text('Swapped to \${alt.name}.')),
                                      );
                                    },
                                    itemBuilder: (_) => alts
                                        .map((alt) => PopupMenuItem<ExerciseCatalogItem>(
                                              value: alt,
                                              child: Column(
                                                crossAxisAlignment: CrossAxisAlignment.start,
                                                children: [
                                                  Text(alt.name, style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w600)),
                                                  Text('\${alt.equipment} · \${alt.primaryMuscle} · \${alt.defaultSets}×\${alt.defaultReps}', style: const TextStyle(fontSize: 11, color: AuricColors.inkMuted)),
                                                ],
                                              ),
                                            ))
                                        .toList(),
                                    child: Container(
                                      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
                                      decoration: BoxDecoration(
                                        color: AuricColors.goldSoft,
                                        borderRadius: BorderRadius.circular(8),
                                        border: Border.all(color: AuricColors.goldBorder),
                                      ),
                                      child: Row(
                                        mainAxisSize: MainAxisSize.min,
                                        children: [
                                          const Icon(Icons.swap_horiz, size: 15, color: AuricColors.goldBright),
                                          const SizedBox(width: 5),
                                          Text('Swap (\${alts.length})', style: const TextStyle(fontSize: 11.5, fontWeight: FontWeight.w700, color: AuricColors.goldBright)),
                                        ],
                                      ),
                                    ),
                                  ),
                                IconButton(
                                  tooltip: 'Move Up',
                                  onPressed: realIdx > 0 ? () => controller.moveExercise(ex.id, -1) : null,
                                  icon: const Icon(Icons.arrow_upward, size: 17),
                                ),
                                IconButton(
                                  tooltip: 'Move Down',
                                  onPressed: realIdx < day.exercises.length - 1 ? () => controller.moveExercise(ex.id, 1) : null,
                                  icon: const Icon(Icons.arrow_downward, size: 17),
                                ),
                                IconButton(
                                  tooltip: 'Remove Exercise',
                                  onPressed: () => controller.removeExercise(ex.id),
                                  icon: const Icon(Icons.delete_outline, size: 17, color: AuricColors.danger),
                                ),
                              ],
                            ),
                          ],
                        ),
                        const SizedBox(height: 8),
                        Wrap(
                          spacing: 16,
                          runSpacing: 4,
                          children: [
                            Text('\${ex.sets.where((s) => s.done).length}/\${ex.sets.length} sets logged', style: const TextStyle(fontSize: 11.5, fontWeight: FontWeight.w600, color: AuricColors.goldInk, fontFeatures: [FontFeature.tabularFigures()])),
                            Text('Volume: \$exVol kg', style: const TextStyle(fontSize: 11.5, color: AuricColors.inkSecondary, fontFeatures: [FontFeature.tabularFigures()])),
                            Text('Est. 1RM: \${est1rm.toStringAsFixed(1)} kg', style: const TextStyle(fontSize: 11.5, color: AuricColors.inkSecondary, fontFeatures: [FontFeature.tabularFigures()])),
                          ],
                        ),
                        const SizedBox(height: 10),
                        ...ex.sets.map((s) => Container(
                              padding: const EdgeInsets.symmetric(vertical: 6),
                              decoration: const BoxDecoration(
                                border: Border(top: BorderSide(color: AuricColors.borderSubtle)),
                              ),
                              child: Wrap(
                                spacing: 10,
                                runSpacing: 6,
                                crossAxisAlignment: WrapCrossAlignment.center,
                                children: [
                                  Checkbox(
                                    value: s.done,
                                    onChanged: (_) => controller.toggleSetDone(ex.id, s.setNo),
                                  ),
                                  SizedBox(
                                    width: 52,
                                    child: Text(
                                      'Set \${s.setNo}',
                                      style: TextStyle(
                                        fontWeight: FontWeight.w700,
                                        color: s.done ? AuricColors.ok : AuricColors.ink,
                                      ),
                                    ),
                                  ),
                                  _stepper(
                                    valueText: '\${s.weightKg.toStringAsFixed(1)} kg',
                                    onMinus: () => controller.adjustSet(ex.id, s.setNo, weightDelta: -2.5),
                                    onPlus: () => controller.adjustSet(ex.id, s.setNo, weightDelta: 2.5),
                                  ),
                                  _stepper(
                                    valueText: '\${s.reps} reps',
                                    onMinus: () => controller.adjustSet(ex.id, s.setNo, repsDelta: -1),
                                    onPlus: () => controller.adjustSet(ex.id, s.setNo, repsDelta: 1),
                                  ),
                                  if (s.done) const AuricStatusLabel(label: 'Logged', tone: AuricTone.ok),
                                ],
                              ),
                            )),
                        const SizedBox(height: 8),
                        Wrap(
                          spacing: 8,
                          children: [
                            TextButton.icon(
                              onPressed: () => controller.addSetToExercise(ex.id),
                              icon: const Icon(Icons.add, size: 15),
                              label: const Text('Add Set'),
                            ),
                            if (ex.sets.length > 1)
                              TextButton.icon(
                                onPressed: () => controller.removeSetFromExercise(ex.id),
                                icon: const Icon(Icons.remove, size: 15),
                                label: const Text('Remove Last Set'),
                              ),
                          ],
                        ),
                      ],
                    ),
                  );
                }),
            ],
          ),
        ),
      ],
    );
  }

  Widget _stepper({required String valueText, required VoidCallback onMinus, required VoidCallback onPlus}) {
    return Container(
      decoration: BoxDecoration(
        color: AuricColors.surface,
        borderRadius: BorderRadius.circular(8),
        border: Border.all(color: AuricColors.border),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          IconButton(
            constraints: const BoxConstraints(minWidth: 32, minHeight: 32),
            padding: EdgeInsets.zero,
            onPressed: onMinus,
            icon: const Icon(Icons.remove, size: 15, color: AuricColors.inkSecondary),
          ),
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 6),
            child: Text(
              valueText,
              style: const TextStyle(fontSize: 12.5, fontWeight: FontWeight.w700, fontFeatures: [FontFeature.tabularFigures()]),
            ),
          ),
          IconButton(
            constraints: const BoxConstraints(minWidth: 32, minHeight: 32),
            padding: EdgeInsets.zero,
            onPressed: onPlus,
            icon: const Icon(Icons.add, size: 15, color: AuricColors.goldInk),
          ),
        ],
      ),
    );
  }
}
`);

  add('lib/screens/goals_screen.dart', 'screens', 'dart', 'Daily Goals with watchmaker ring gallery, quick check-in console & 7-day consistency trend', `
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
              value: '\${eval.overallPct}%',
              sub: '\${eval.metCount} of \${eval.totalCount} targets achieved',
              highlightGold: true,
              trend: g.weeklyConsistency.map((e) => e.toDouble()).toList(),
            ),
            AuricKpiItem(label: 'Active Streak', value: '\${g.streakDays} days', sub: 'Consecutive 80%+ days'),
            AuricKpiItem(label: '7-Day Average', value: '\$avgConsistency%', sub: 'Weekly target adherence'),
            AuricKpiItem(label: 'Hydration Today', value: '\${g.waterL.toStringAsFixed(1)} L', sub: 'Goal \${g.waterTargetL} L'),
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
                      SizedBox(width: w, child: AuricProgressRing(size: 98, label: 'Steps', valueText: '\${g.stepsCurrent}', targetText: '\${g.stepsTarget}', percent: FitRules.clampPct(g.stepsCurrent.toDouble(), g.stepsTarget.toDouble()))),
                      SizedBox(width: w, child: AuricProgressRing(size: 98, label: 'Calories', valueText: '\${g.caloriesBurned}', targetText: '\${g.caloriesTarget}', percent: FitRules.clampPct(g.caloriesBurned.toDouble(), g.caloriesTarget.toDouble()))),
                      SizedBox(width: w, child: AuricProgressRing(size: 98, label: 'Water', valueText: '\${g.waterL.toStringAsFixed(1)}L', targetText: '\${g.waterTargetL}L', percent: FitRules.clampPct(g.waterL, g.waterTargetL))),
                      SizedBox(width: w, child: AuricProgressRing(size: 98, label: 'Protein', valueText: '\${mealSum.proteinG}g', targetText: '\${g.proteinTargetG}g', percent: FitRules.clampPct(mealSum.proteinG.toDouble(), g.proteinTargetG.toDouble()))),
                      SizedBox(width: w, child: AuricProgressRing(size: 98, label: 'Active', valueText: '\${g.activeMin}m', targetText: '\${g.activeMinTarget}m', percent: FitRules.clampPct(g.activeMin.toDouble(), g.activeMinTarget.toDouble()))),
                      SizedBox(width: w, child: AuricProgressRing(size: 98, label: 'Sleep', valueText: '\${g.sleepHrs}h', targetText: '\${g.sleepTargetHrs}h', percent: FitRules.clampPct(g.sleepHrs, g.sleepTargetHrs))),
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
                  Text('Avg \$avgConsistency%', style: const TextStyle(fontSize: 12.5, fontWeight: FontWeight.w600, color: AuricColors.goldInk, fontFeatures: [FontFeature.tabularFigures()])),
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
`);

  add('lib/screens/nutrition_screen.dart', 'screens', 'dart', 'Nutrition Profile with underline macro presets, bespoke caloric donut chart, meal ledger & supplements', `
import 'package:flutter/material.dart';
import '../domain/fit_rules.dart';
import '../models/fitness_models.dart';
import '../state/fitness_controller.dart';
import '../theme/auric_theme.dart';
import '../widgets/auric_dialogs.dart';
import '../widgets/gold_widgets.dart';

class NutritionScreen extends StatelessWidget {
  const NutritionScreen({super.key, required this.controller});
  final FitnessController controller;

  @override
  Widget build(BuildContext context) {
    final tdee = FitRules.calculateTdee(controller.health);
    final targets = FitRules.computeMacroTargets(tdee, controller.nutritionPreset);
    final sum = FitRules.summarizeMeals(controller.meals);
    final rem = targets.calories - sum.calories;
    final presetKeys = FitRules.macroPresets.keys.toList();

    return ListView(
      padding: const EdgeInsets.fromLTRB(24, 22, 24, 30),
      children: [
        AuricSectionHeader(
          title: 'Nutrition Profile',
          subtitle: '\${controller.dietStyle} · Targets dynamically calibrated from live TDEE (\$tdee kcal).',
          trailing: Wrap(
            spacing: 10,
            runSpacing: 8,
            children: [
              OutlinedButton(onPressed: () => controller.incrementGoal(waterDelta: 0.25), child: const Text('+250 ml Water')),
              FilledButton.icon(
                onPressed: () => AuricDialogs.showAddMeal(context, controller),
                icon: const Icon(Icons.add, size: 17),
                label: const Text('Add Meal'),
              ),
            ],
          ),
        ),
        const SizedBox(height: 16),
        AuricUnderlineTabs(
          items: presetKeys,
          selected: controller.nutritionPreset,
          labelBuilder: (k) => FitRules.macroPresets[k]?.label ?? k,
          onSelected: controller.setMacroPreset,
        ),
        const SizedBox(height: 18),
        AuricKpiStrip(
          items: [
            AuricKpiItem(
              label: 'Calories Intake',
              value: '\${sum.calories}',
              sub: 'Target \${targets.calories} (\${rem >= 0 ? "\$rem left" : "\${rem.abs()} over"})',
              highlightGold: true,
            ),
            AuricKpiItem(label: 'Protein', value: '\${sum.proteinG} g', sub: 'Target \${targets.proteinG} g · \${FitRules.clampPct(sum.proteinG.toDouble(), targets.proteinG.toDouble())}%'),
            AuricKpiItem(label: 'Carbohydrates', value: '\${sum.carbsG} g', sub: 'Target \${targets.carbsG} g · Fiber \${sum.fiberG} g'),
            AuricKpiItem(label: 'Healthy Fats', value: '\${sum.fatG} g', sub: 'Target \${targets.fatG} g · \${controller.goals.waterL.toStringAsFixed(1)} L water'),
          ],
        ),
        const SizedBox(height: 18),
        LayoutBuilder(
          builder: (context, c) {
            final donutCard = AuricSurfaceCard(
              padding: const EdgeInsets.all(22),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text('Caloric Split', style: TextStyle(fontSize: 17, fontWeight: FontWeight.w700)),
                  const SizedBox(height: 18),
                  Center(
                    child: AuricMacroDonutChart(
                      proteinG: sum.proteinG.toDouble(),
                      carbsG: sum.carbsG.toDouble(),
                      fatG: sum.fatG.toDouble(),
                      calories: sum.calories,
                    ),
                  ),
                ],
              ),
            );

            final barsCard = AuricSurfaceCard(
              padding: const EdgeInsets.all(22),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text('Macro Progress & Supplements', style: TextStyle(fontSize: 17, fontWeight: FontWeight.w700)),
                  const SizedBox(height: 16),
                  _bar('Protein', sum.proteinG.toDouble(), targets.proteinG.toDouble(), 'g', AuricColors.gold),
                  _bar('Carbohydrates', sum.carbsG.toDouble(), targets.carbsG.toDouble(), 'g', AuricColors.info),
                  _bar('Healthy Fats', sum.fatG.toDouble(), targets.fatG.toDouble(), 'g', AuricColors.goldDeep),
                  _bar('Hydration', controller.goals.waterL, controller.goals.waterTargetL, 'L', AuricColors.ok),
                  const Divider(height: 26),
                  const Text('Daily Supplements', style: TextStyle(fontSize: 13, fontWeight: FontWeight.w700, color: AuricColors.goldInk)),
                  const SizedBox(height: 6),
                  ...controller.supplements.map((sp) => CheckboxListTile(
                        contentPadding: EdgeInsets.zero,
                        dense: true,
                        value: sp.taken,
                        title: Text(sp.name, style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 13.5)),
                        subtitle: Text(sp.dose, style: const TextStyle(fontSize: 12, color: AuricColors.inkMuted)),
                        onChanged: (_) => controller.toggleSupplement(sp.id),
                      )),
                ],
              ),
            );

            if (c.maxWidth >= 860) {
              return Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  SizedBox(width: 310, child: donutCard),
                  const SizedBox(width: 18),
                  Expanded(child: barsCard),
                ],
              );
            }
            return Column(children: [donutCard, const SizedBox(height: 18), barsCard]);
          },
        ),
        const SizedBox(height: 18),
        AuricResponsiveDataView<MealEntry>(
          title: 'Daily Meals',
          items: controller.meals,
          searchHint: 'Search meal name or slot...',
          searchMatcher: (m, q) => m.name.toLowerCase().contains(q) || m.slot.toLowerCase().contains(q),
          columns: const [
            DataColumn(label: Text('Meal')),
            DataColumn(label: Text('Slot')),
            DataColumn(label: Text('Protein')),
            DataColumn(label: Text('Carbs')),
            DataColumn(label: Text('Fat')),
            DataColumn(label: Text('Calories')),
            DataColumn(label: Text('Action')),
          ],
          rowCells: (m) => [
            DataCell(Column(
              mainAxisAlignment: MainAxisAlignment.center,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(m.name, style: const TextStyle(fontWeight: FontWeight.w600)),
                Text('\${m.time} · Fiber \${m.fiberG.toInt()} g', style: const TextStyle(fontSize: 11, color: AuricColors.inkMuted)),
              ],
            )),
            DataCell(AuricStatusLabel(label: m.slot, tone: AuricTone.gold)),
            DataCell(Text('\${m.proteinG.toInt()} g', style: const TextStyle(fontFeatures: [FontFeature.tabularFigures()]))),
            DataCell(Text('\${m.carbsG.toInt()} g', style: const TextStyle(fontFeatures: [FontFeature.tabularFigures()]))),
            DataCell(Text('\${m.fatG.toInt()} g', style: const TextStyle(fontFeatures: [FontFeature.tabularFigures()]))),
            DataCell(Text('\${m.calories} kcal', style: const TextStyle(color: AuricColors.goldInk, fontWeight: FontWeight.w600, fontFeatures: [FontFeature.tabularFigures()]))),
            DataCell(TextButton(
              onPressed: () => controller.deleteMeal(m.id),
              child: const Text('Remove', style: TextStyle(color: AuricColors.danger)),
            )),
          ],
          cardBuilder: (_, m) => Container(
            padding: const EdgeInsets.all(15),
            decoration: BoxDecoration(
              color: AuricColors.surfaceAlt,
              borderRadius: BorderRadius.circular(10),
              border: Border.all(color: AuricColors.borderSubtle),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    Expanded(child: Text(m.name, style: const TextStyle(fontWeight: FontWeight.w700))),
                    Text('\${m.calories} kcal', style: const TextStyle(color: AuricColors.goldBright, fontWeight: FontWeight.w700, fontFeatures: [FontFeature.tabularFigures()])),
                  ],
                ),
                const SizedBox(height: 4),
                Text('\${m.slot} · \${m.time} · P \${m.proteinG.toInt()}g · C \${m.carbsG.toInt()}g · F \${m.fatG.toInt()}g', style: const TextStyle(fontSize: 12, color: AuricColors.inkMuted, fontFeatures: [FontFeature.tabularFigures()])),
                Align(
                  alignment: Alignment.centerRight,
                  child: TextButton(onPressed: () => controller.deleteMeal(m.id), child: const Text('Remove', style: TextStyle(color: AuricColors.danger))),
                ),
              ],
            ),
          ),
        ),
      ],
    );
  }

  Widget _bar(String label, double cur, double tgt, String unit, Color color) {
    final pct = FitRules.clampPct(cur, tgt);
    return Padding(
      padding: const EdgeInsets.only(bottom: 13),
      child: Column(
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text(label, style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w600)),
              Text(
                '\${cur.toStringAsFixed(unit == "L" ? 1 : 0)} / \${tgt.toStringAsFixed(unit == "L" ? 1 : 0)} \$unit (\$pct%)',
                style: const TextStyle(fontSize: 12, color: AuricColors.inkMuted, fontFeatures: [FontFeature.tabularFigures()]),
              ),
            ],
          ),
          const SizedBox(height: 6),
          ClipRRect(
            borderRadius: BorderRadius.circular(4),
            child: LinearProgressIndicator(
              value: pct / 100.0,
              minHeight: 6,
              backgroundColor: AuricColors.border,
              valueColor: AlwaysStoppedAnimation<Color>(pct >= 100 ? AuricColors.ok : color),
            ),
          ),
        ],
      ),
    );
  }
}
`);

  add('lib/screens/health_screen.dart', 'screens', 'dart', 'Health Profile & Biometrics with readiness dial, HRV/weight smooth area trend chart & clinical ledger', `
import 'package:flutter/material.dart';
import '../domain/fit_rules.dart';
import '../models/fitness_models.dart';
import '../state/fitness_controller.dart';
import '../theme/auric_theme.dart';
import '../widgets/auric_dialogs.dart';
import '../widgets/gold_widgets.dart';

class HealthScreen extends StatefulWidget {
  const HealthScreen({super.key, required this.controller});
  final FitnessController controller;

  @override
  State<HealthScreen> createState() => _HealthScreenState();
}

class _HealthScreenState extends State<HealthScreen> {
  String _metric = 'HRV';

  @override
  Widget build(BuildContext context) {
    final ctrl = widget.controller;
    final h = ctrl.health;
    final bmi = FitRules.calculateBmi(h.weightKg, h.heightCm);
    final bmr = FitRules.calculateBmr(h);
    final tdee = FitRules.calculateTdee(h);
    final ordered = h.logs.reversed.toList();
    final labels = ordered.map((e) => e.date.length >= 10 ? e.date.substring(5) : e.date).toList();
    final values = switch (_metric) {
      'Weight' => ordered.map((e) => e.weightKg).toList(),
      'Sleep' => ordered.map((e) => e.sleepHrs).toList(),
      _ => ordered.map((e) => e.hrvMs.toDouble()).toList(),
    };
    final unit = switch (_metric) {
      'Weight' => ' kg',
      'Sleep' => ' h',
      _ => ' ms',
    };

    return ListView(
      padding: const EdgeInsets.fromLTRB(24, 22, 24, 30),
      children: [
        AuricSectionHeader(
          title: 'Health & Biometrics',
          subtitle: 'Cardiovascular recovery markers, metabolic baselines, body composition trends, and coaching safety notes.',
          trailing: FilledButton.icon(
            onPressed: () => AuricDialogs.showEditHealth(context, ctrl),
            icon: const Icon(Icons.monitor_heart_outlined, size: 17),
            label: const Text('Update Biometrics'),
          ),
        ),
        const SizedBox(height: 18),
        AuricKpiStrip(
          items: [
            AuricKpiItem(label: 'BMI & Body Fat', value: '\${bmi.bmi}', sub: '\${bmi.category} · \${h.bodyFatPct}% body fat', highlightGold: true),
            AuricKpiItem(label: 'BMR / TDEE', value: '\$tdee', sub: 'BMR \$bmr kcal · \${h.activityLevel}'),
            AuricKpiItem(label: 'VO2 Max & RHR', value: '\${h.vo2Max}', sub: 'RHR \${h.restingHr} bpm · BP \${h.bloodPressure}'),
            AuricKpiItem(label: 'HRV & Readiness', value: '\${h.readinessScore}', sub: 'HRV \${h.hrvMs} ms · \${h.weightKg} kg'),
          ],
        ),
        const SizedBox(height: 18),
        LayoutBuilder(
          builder: (context, c) {
            final readinessCard = AuricSurfaceCard(
              goldAccent: true,
              padding: const EdgeInsets.all(22),
              child: Column(
                children: [
                  const Text('Recovery Readiness', style: TextStyle(fontSize: 16.5, fontWeight: FontWeight.w700)),
                  const SizedBox(height: 18),
                  AuricProgressRing(
                    size: 132,
                    label: 'Readiness Score',
                    valueText: '\${h.readinessScore}',
                    targetText: '100',
                    percent: h.readinessScore,
                  ),
                  const SizedBox(height: 14),
                  Text(
                    'HRV \${h.hrvMs} ms · RHR \${h.restingHr} bpm',
                    style: const TextStyle(fontSize: 12.5, color: AuricColors.inkSecondary, fontFeatures: [FontFeature.tabularFigures()]),
                  ),
                ],
              ),
            );

            final trendCard = AuricSurfaceCard(
              padding: const EdgeInsets.all(22),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Wrap(
                    spacing: 12,
                    runSpacing: 8,
                    alignment: WrapAlignment.spaceBetween,
                    crossAxisAlignment: WrapCrossAlignment.center,
                    children: [
                      const Text('Biometric Trend', style: TextStyle(fontSize: 17, fontWeight: FontWeight.w700)),
                      AuricUnderlineTabs(
                        items: const ['HRV', 'Weight', 'Sleep'],
                        selected: _metric,
                        onSelected: (m) => setState(() => _metric = m),
                      ),
                    ],
                  ),
                  const SizedBox(height: 18),
                  AuricTrendAreaChart(
                    labels: labels,
                    values: values,
                    unit: unit,
                    accentColor: _metric == 'Sleep' ? AuricColors.info : AuricColors.gold,
                  ),
                ],
              ),
            );

            if (c.maxWidth >= 860) {
              return Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  SizedBox(width: 280, child: readinessCard),
                  const SizedBox(width: 18),
                  Expanded(child: trendCard),
                ],
              );
            }
            return Column(children: [readinessCard, const SizedBox(height: 18), trendCard]);
          },
        ),
        const SizedBox(height: 18),
        AuricSurfaceCard(
          padding: const EdgeInsets.all(22),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Text('Profile & Clinical Notes', style: TextStyle(fontSize: 17, fontWeight: FontWeight.w700)),
              const SizedBox(height: 12),
              _kv('Height / Weight', '\${h.heightCm} cm · \${h.weightKg} kg'),
              _kv('Age / Sex', '\${h.age} yrs · \${h.sex}'),
              _kv('Blood Pressure', '\${h.bloodPressure} mmHg'),
              _kv('Allergies', h.allergies.isEmpty ? 'None listed' : h.allergies),
              _kv('Injury Notes', h.injuries.isEmpty ? 'Cleared for full training' : h.injuries),
            ],
          ),
        ),
        const SizedBox(height: 18),
        AuricResponsiveDataView<HealthLogEntry>(
          title: 'Biometric Check-Ins',
          items: h.logs,
          searchHint: 'Search date or energy level...',
          searchMatcher: (r, q) => r.date.toLowerCase().contains(q) || r.energy.toLowerCase().contains(q),
          columns: const [
            DataColumn(label: Text('Date')),
            DataColumn(label: Text('Weight')),
            DataColumn(label: Text('Resting HR')),
            DataColumn(label: Text('HRV')),
            DataColumn(label: Text('Sleep')),
            DataColumn(label: Text('Energy')),
          ],
          rowCells: (r) => [
            DataCell(Text(r.date, style: const TextStyle(fontWeight: FontWeight.w600))),
            DataCell(Text('\${r.weightKg} kg', style: const TextStyle(fontFeatures: [FontFeature.tabularFigures()]))),
            DataCell(Text('\${r.restingHr} bpm', style: const TextStyle(fontFeatures: [FontFeature.tabularFigures()]))),
            DataCell(Text('\${r.hrvMs} ms', style: const TextStyle(fontFeatures: [FontFeature.tabularFigures()]))),
            DataCell(Text('\${r.sleepHrs} hrs', style: const TextStyle(fontFeatures: [FontFeature.tabularFigures()]))),
            DataCell(AuricStatusLabel(label: r.energy, tone: r.energy == 'High' ? AuricTone.ok : AuricTone.gold)),
          ],
          cardBuilder: (_, r) => Container(
            padding: const EdgeInsets.all(15),
            decoration: BoxDecoration(
              color: AuricColors.surfaceAlt,
              borderRadius: BorderRadius.circular(10),
              border: Border.all(color: AuricColors.borderSubtle),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Text(r.date, style: const TextStyle(fontWeight: FontWeight.w700)),
                    AuricStatusLabel(label: r.energy, tone: r.energy == 'High' ? AuricTone.ok : AuricTone.gold),
                  ],
                ),
                const SizedBox(height: 5),
                Text('\${r.weightKg} kg · RHR \${r.restingHr} bpm · HRV \${r.hrvMs} ms · \${r.sleepHrs} hrs sleep', style: const TextStyle(fontSize: 12, color: AuricColors.inkMuted, fontFeatures: [FontFeature.tabularFigures()])),
              ],
            ),
          ),
        ),
      ],
    );
  }

  Widget _kv(String k, String v) => Container(
        padding: const EdgeInsets.symmetric(vertical: 9),
        decoration: const BoxDecoration(
          border: Border(bottom: BorderSide(color: AuricColors.borderSubtle)),
        ),
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            SizedBox(width: 150, child: Text(k, style: const TextStyle(fontSize: 13, color: AuricColors.inkMuted))),
            Expanded(child: Text(v, style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w600, color: AuricColors.ink))),
          ],
        ),
      );
}
`);
}
