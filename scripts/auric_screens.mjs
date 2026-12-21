/* Auric Athletics Flutter — All 8 full interactive screens (1:1 web preview parity). */
export function addAuricScreens(add) {
  add('lib/screens/overview_screen.dart', 'screens', 'dart', 'Overview dashboard with luxury hero, 4 KPIs, 6 circular progress rings, today workout track & gold weekly bars', `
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
          primaryLabel: 'Start Today\\'s Workout',
          onPrimary: () => onNavigate(4),
          secondaryLabel: 'Review Daily Goals',
          onSecondary: () => onNavigate(5),
        ),
        const SizedBox(height: 16),
        AuricKpiStrip(
          items: [
            AuricKpiItem(
              label: 'Active Calories',
              value: '\${g.caloriesBurned}',
              sub: 'Goal \${g.caloriesTarget} kcal · \${FitRules.clampPct(g.caloriesBurned.toDouble(), g.caloriesTarget.toDouble())}%',
              highlightGold: true,
            ),
            AuricKpiItem(
              label: 'Active Minutes',
              value: '\${g.activeMin}',
              sub: 'Target \${g.activeMinTarget} min · \${controller.workouts.length} logged',
            ),
            AuricKpiItem(
              label: 'Steps Today',
              value: '\${g.stepsCurrent}',
              sub: 'Target \${g.stepsTarget} · \${g.streakDays}-day streak',
            ),
            AuricKpiItem(
              label: 'Readiness & BMI',
              value: '\${controller.health.readinessScore}',
              sub: 'HRV \${controller.health.hrvMs} ms · BMI \${bmi.bmi} (\${bmi.category})',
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
                        Text('\${goalEval.metCount} of \${goalEval.totalCount} targets met · \${goalEval.overallPct}% overall completion', style: const TextStyle(fontSize: 12.5, color: AuricColors.inkMuted)),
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
                        const Expanded(child: Text('Today\\'s Trainer Workout Track', style: TextStyle(fontSize: 16, fontWeight: FontWeight.w700))),
                        AuricStatusLabel(
                          label: today.completed ? 'Completed' : '\${trackSum.completionPct}% done',
                          tone: today.completed ? AuricTone.ok : AuricTone.gold,
                        ),
                      ],
                    ),
                    const SizedBox(height: 10),
                    Text(today.sessionTitle, style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w700, color: AuricColors.goldInk)),
                    const SizedBox(height: 3),
                    Text('\${today.modality} · Coach \${controller.coachName(today.coachId)} · \${today.targetMin} min · \${trackSum.doneSets}/\${trackSum.totalSets} sets', style: const TextStyle(fontSize: 12.5, color: AuricColors.inkMuted)),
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
                                  Text('Tempo \${ex.tempo} · Rest \${ex.restSec}s', style: const TextStyle(fontSize: 11.5, color: AuricColors.inkMuted)),
                                ],
                              ),
                            ),
                            Text('\$done / \${ex.sets.length} sets', style: const TextStyle(fontSize: 12, color: AuricColors.inkSecondary, fontFeatures: [FontFeature.tabularFigures()])),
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
                        Text('\$totalWeekMin min total', style: const TextStyle(fontSize: 12, color: AuricColors.goldInk, fontFeatures: [FontFeature.tabularFigures()])),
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
`);

  add('lib/screens/trainers_screen.dart', 'screens', 'dart', 'Trainer Portfolio with specialty filters, coach cards, Inspect modal & Add Trainer modal', `
import 'package:flutter/material.dart';
import '../state/fitness_controller.dart';
import '../theme/auric_theme.dart';
import '../widgets/auric_dialogs.dart';
import '../widgets/gold_widgets.dart';

class TrainersScreen extends StatefulWidget {
  const TrainersScreen({super.key, required this.controller, required this.onOpenTrack});
  final FitnessController controller;
  final VoidCallback onOpenTrack;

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
                Text('Trainer Portfolio', style: TextStyle(fontSize: 26, fontWeight: FontWeight.w800)),
                SizedBox(height: 4),
                Text('Certified performance coaches leading strength, HIIT, conditioning, mobility & nutrition.', style: TextStyle(color: AuricColors.inkSecondary, fontSize: 13.5)),
              ],
            ),
            FilledButton.icon(
              onPressed: () => AuricDialogs.showAddTrainer(context, ctrl),
              icon: const Icon(Icons.person_add_outlined, size: 18),
              label: const Text('Add Trainer'),
            ),
          ],
        ),
        const SizedBox(height: 16),
        Wrap(
          spacing: 8,
          runSpacing: 8,
          children: _specs.map((s) {
            return ChoiceChip(
              label: Text(s),
              selected: _filter == s,
              onSelected: (_) => setState(() => _filter = s),
            );
          }).toList(),
        ),
        const SizedBox(height: 16),
        if (list.isEmpty)
          Card(
            child: Padding(
              padding: const EdgeInsets.all(28),
              child: Text('No coaches listed under \$_filter yet. Add a trainer or pick another specialty.', textAlign: TextAlign.center, style: const TextStyle(color: AuricColors.inkMuted)),
            ),
          )
        else
          LayoutBuilder(
            builder: (context, c) {
              final cols = c.maxWidth >= 980 ? 3 : (c.maxWidth >= 600 ? 2 : 1);
              final w = (c.maxWidth - (cols - 1) * 14) / cols;
              return Wrap(
                spacing: 14,
                runSpacing: 14,
                children: list.map((t) {
                  return SizedBox(
                    width: w,
                    child: Card(
                      child: Padding(
                        padding: const EdgeInsets.all(16),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Row(
                              children: [
                                AuricAvatarBadge(name: t.name, size: 52),
                                const SizedBox(width: 12),
                                Expanded(
                                  child: Column(
                                    crossAxisAlignment: CrossAxisAlignment.start,
                                    children: [
                                      Text('\${t.specialty} · \${t.experienceYears} yrs', style: const TextStyle(fontSize: 11.5, color: AuricColors.goldInk, fontWeight: FontWeight.w600)),
                                      Text(t.name, style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w800)),
                                      Text(t.title, maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 12, color: AuricColors.inkMuted)),
                                    ],
                                  ),
                                ),
                              ],
                            ),
                            const SizedBox(height: 12),
                            Text(t.bio, maxLines: 3, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 12.5, color: AuricColors.inkSecondary, height: 1.4)),
                            const SizedBox(height: 12),
                            Row(
                              children: [
                                Expanded(child: _miniStat('Trainees', '\${t.activeTrainees}')),
                                Expanded(child: _miniStat('Rating', '\${t.rating.toStringAsFixed(1)} ★')),
                              ],
                            ),
                            const SizedBox(height: 10),
                            Text(t.certifications.join(' · '), style: const TextStyle(fontSize: 11, color: AuricColors.inkMuted)),
                            const SizedBox(height: 12),
                            Row(
                              children: [
                                Expanded(
                                  child: FilledButton(
                                    onPressed: () => AuricDialogs.showTrainerDetail(context, ctrl, t, widget.onOpenTrack),
                                    child: const Text('Inspect Coach'),
                                  ),
                                ),
                              ],
                            ),
                          ],
                        ),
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

  Widget _miniStat(String label, String val) => Container(
        margin: const EdgeInsets.only(right: 6),
        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 7),
        decoration: BoxDecoration(
          color: AuricColors.surfaceAlt,
          borderRadius: BorderRadius.circular(7),
          border: Border.all(color: AuricColors.borderSubtle),
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(label.toUpperCase(), style: const TextStyle(fontSize: 9.5, color: AuricColors.inkMuted, letterSpacing: 0.7)),
            Text(val, style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w800, color: AuricColors.ink, fontFeatures: [FontFeature.tabularFigures()])),
          ],
        ),
      );
}
`);

  add('lib/screens/trainees_screen.dart', 'screens', 'dart', 'Trainee Portfolio with PRs, body composition, active switcher, Inspect & Add Trainee modals', `
import 'package:flutter/material.dart';
import '../state/fitness_controller.dart';
import '../theme/auric_theme.dart';
import '../widgets/auric_dialogs.dart';
import '../widgets/gold_widgets.dart';

class TraineesScreen extends StatelessWidget {
  const TraineesScreen({super.key, required this.controller});
  final FitnessController controller;

  @override
  Widget build(BuildContext context) {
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
                Text('Trainee Portfolio', style: TextStyle(fontSize: 26, fontWeight: FontWeight.w800)),
                SizedBox(height: 4),
                Text('Athlete profiles tracking phase, body composition delta, strength PRs & adherence.', style: TextStyle(color: AuricColors.inkSecondary, fontSize: 13.5)),
              ],
            ),
            FilledButton.icon(
              onPressed: () => AuricDialogs.showAddTrainee(context, controller),
              icon: const Icon(Icons.person_add_outlined, size: 18),
              label: const Text('Add Trainee'),
            ),
          ],
        ),
        const SizedBox(height: 16),
        LayoutBuilder(
          builder: (context, c) {
            final cols = c.maxWidth >= 820 ? 2 : 1;
            final w = (c.maxWidth - (cols - 1) * 14) / cols;
            return Wrap(
              spacing: 14,
              runSpacing: 14,
              children: controller.trainees.map((tr) {
                final isSelected = tr.id == controller.activeTraineeId;
                final deltaTxt = '\${tr.weightDeltaKg > 0 ? "+" : ""}\${tr.weightDeltaKg.toStringAsFixed(1)} kg';
                return SizedBox(
                  width: w,
                  child: Card(
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(12),
                      side: BorderSide(color: isSelected ? AuricColors.goldBorder : AuricColors.border),
                    ),
                    child: Padding(
                      padding: const EdgeInsets.all(16),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Row(
                            children: [
                              AuricAvatarBadge(name: tr.name, size: 56, goldBorder: isSelected),
                              const SizedBox(width: 12),
                              Expanded(
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Text('\${tr.phase} · Coach \${controller.coachName(tr.coachId)}', style: const TextStyle(fontSize: 11.5, color: AuricColors.inkMuted)),
                                    Text(tr.name, style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w800)),
                                    Text(tr.goal, maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 12.5, color: AuricColors.inkSecondary)),
                                  ],
                                ),
                              ),
                            ],
                          ),
                          const SizedBox(height: 14),
                          Row(
                            children: [
                              Expanded(child: _cell('Weight', '\${tr.weightKg} kg', false)),
                              Expanded(child: _cell('Delta', deltaTxt, true)),
                              Expanded(child: _cell('Body Fat', '\${tr.bodyFatPct}%', false)),
                              Expanded(child: _cell('Adherence', '\${tr.adherencePct}%', false)),
                            ],
                          ),
                          const SizedBox(height: 12),
                          Text(
                            'PRs: Bench \${tr.benchKg}kg · Squat \${tr.squatKg}kg · Deadlift \${tr.deadliftKg}kg · 5K \${tr.run5k}',
                            style: const TextStyle(fontSize: 11.5, color: AuricColors.inkSecondary, fontFeatures: [FontFeature.tabularFigures()]),
                          ),
                          const SizedBox(height: 14),
                          Wrap(
                            spacing: 8,
                            runSpacing: 8,
                            children: [
                              FilledButton(
                                onPressed: () => AuricDialogs.showTraineeDetail(context, controller, tr),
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
                  ),
                );
              }).toList(),
            );
          },
        ),
      ],
    );
  }

  Widget _cell(String label, String val, bool gold) => Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(label.toUpperCase(), style: const TextStyle(fontSize: 9.5, color: AuricColors.inkMuted, letterSpacing: 0.6)),
          const SizedBox(height: 2),
          Text(val, style: TextStyle(fontSize: 14.5, fontWeight: FontWeight.w800, color: gold ? AuricColors.goldInk : AuricColors.ink, fontFeatures: const [FontFeature.tabularFigures()])),
        ],
      );
}
`);

  add('lib/screens/training_screen.dart', 'screens', 'dart', 'Training Profiles (Weight/Cardio/HIIT/Mobility/Cross) + Live HIIT Interval Timer + Workout Log Table/Cards', `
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
                Text('Training Profiles & Fitness Track', style: TextStyle(fontSize: 26, fontWeight: FontWeight.w800)),
                SizedBox(height: 4),
                Text('Weight training, cardio, HIIT, mobility & cross-training blueprints with live interval timer.', style: TextStyle(color: AuricColors.inkSecondary, fontSize: 13.5)),
              ],
            ),
            FilledButton.icon(
              onPressed: () => AuricDialogs.showLogWorkout(context, ctrl),
              icon: const Icon(Icons.add, size: 18),
              label: const Text('Log Workout'),
            ),
          ],
        ),
        const SizedBox(height: 16),
        Container(
          padding: const EdgeInsets.all(22),
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(14),
            border: Border.all(color: AuricColors.goldBorder),
            gradient: const LinearGradient(
              colors: [Color(0xFF1D180F), Color(0xFF0C0C0E)],
            ),
          ),
          child: Wrap(
            spacing: 20,
            runSpacing: 16,
            alignment: WrapAlignment.spaceBetween,
            crossAxisAlignment: WrapCrossAlignment.end,
            children: [
              Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    'LIVE HIIT INTERVAL TIMER · ROUND \$_round OF \$_rounds · \${_phase == "done" ? "COMPLETE" : _phase.toUpperCase()}',
                    style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w700, letterSpacing: 1.0, color: AuricColors.goldInk),
                  ),
                  const SizedBox(height: 6),
                  Text(
                    FitRules.formatClock(_remaining),
                    style: TextStyle(
                      fontSize: 52,
                      height: 1.0,
                      fontWeight: FontWeight.w800,
                      color: _phase == 'rest' ? AuricColors.info : (_phase == 'done' ? AuricColors.ok : AuricColors.gold),
                      fontFeatures: const [FontFeature.tabularFigures()],
                    ),
                  ),
                  const SizedBox(height: 6),
                  Text(
                    '\${_workSec}s work / \${_restSec}s rest · Total \${FitRules.formatClock(totalHiit)}',
                    style: const TextStyle(fontSize: 12.5, color: AuricColors.inkSecondary),
                  ),
                ],
              ),
              Wrap(
                spacing: 8,
                runSpacing: 8,
                children: [
                  FilledButton.icon(
                    onPressed: _toggleTimer,
                    icon: Icon(_running ? Icons.pause : Icons.play_arrow, size: 18),
                    label: Text(_running ? 'Pause' : 'Start Timer'),
                  ),
                  OutlinedButton(
                    onPressed: () => setState(_advancePhase),
                    child: const Text('Next Interval'),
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
        const SizedBox(height: 16),
        Wrap(
          spacing: 8,
          runSpacing: 8,
          children: mods.map((m) {
            return ChoiceChip(
              label: Text(m),
              selected: _modality == m,
              onSelected: (_) => setState(() => _modality = m),
            );
          }).toList(),
        ),
        const SizedBox(height: 14),
        LayoutBuilder(
          builder: (context, c) {
            final cols = c.maxWidth >= 960 ? 3 : (c.maxWidth >= 600 ? 2 : 1);
            final w = (c.maxWidth - (cols - 1) * 12) / cols;
            return Wrap(
              spacing: 12,
              runSpacing: 12,
              children: profiles.map((p) {
                return SizedBox(
                  width: w,
                  child: Card(
                    child: Padding(
                      padding: const EdgeInsets.all(16),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text('\${p.modality} · \${p.frequency}', style: const TextStyle(fontSize: 11.5, fontWeight: FontWeight.w700, color: AuricColors.goldInk)),
                          const SizedBox(height: 6),
                          Text(p.title, style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w800)),
                          const SizedBox(height: 6),
                          Text(p.focus, style: const TextStyle(fontSize: 12.5, color: AuricColors.inkSecondary)),
                          const SizedBox(height: 8),
                          Text('Avg \${p.avgDuration} · \${p.targetZone}', style: const TextStyle(fontSize: 11.5, color: AuricColors.inkMuted)),
                          Text(p.equipment, style: const TextStyle(fontSize: 11.5, color: AuricColors.inkMuted)),
                        ],
                      ),
                    ),
                  ),
                );
              }).toList(),
            );
          },
        ),
        const SizedBox(height: 16),
        AuricResponsiveDataView<WorkoutLog>(
          title: 'Workout History',
          items: logs,
          searchHint: 'Search title, modality, notes...',
          searchMatcher: (w, q) =>
              w.title.toLowerCase().contains(q) ||
              w.modality.toLowerCase().contains(q) ||
              w.notes.toLowerCase().contains(q),
          columns: const [
            DataColumn(label: Text('Workout')),
            DataColumn(label: Text('Modality')),
            DataColumn(label: Text('Coach')),
            DataColumn(label: Text('Duration')),
            DataColumn(label: Text('Calories')),
            DataColumn(label: Text('Volume')),
            DataColumn(label: Text('Action')),
          ],
          rowCells: (w) => [
            DataCell(Column(
              mainAxisAlignment: MainAxisAlignment.center,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(w.title, style: const TextStyle(fontWeight: FontWeight.w700)),
                Text(w.date, style: const TextStyle(fontSize: 11, color: AuricColors.inkMuted)),
              ],
            )),
            DataCell(AuricStatusLabel(label: w.modality, tone: w.modality == 'HIIT' ? AuricTone.gold : (w.modality == 'Mobility' ? AuricTone.ok : AuricTone.info))),
            DataCell(Text(ctrl.coachName(w.coachId))),
            DataCell(Text('\${w.durationMin} min')),
            DataCell(Text('\${w.calories} kcal')),
            DataCell(Text(w.volumeKg > 0 ? '\${w.volumeKg.toStringAsFixed(0)} kg' : '—')),
            DataCell(TextButton(
              onPressed: () => ctrl.deleteWorkout(w.id),
              child: const Text('Delete', style: TextStyle(color: AuricColors.danger)),
            )),
          ],
          cardBuilder: (_, w) => Container(
            padding: const EdgeInsets.all(14),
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
                const SizedBox(height: 4),
                Text('\${w.date} · \${ctrl.coachName(w.coachId)} · \${w.durationMin} min · \${w.calories} kcal', style: const TextStyle(fontSize: 12, color: AuricColors.inkMuted)),
                if (w.notes.isNotEmpty) ...[
                  const SizedBox(height: 4),
                  Text(w.notes, style: const TextStyle(fontSize: 12, color: AuricColors.inkSecondary)),
                ],
                Align(
                  alignment: Alignment.centerRight,
                  child: TextButton(
                    onPressed: () => ctrl.deleteWorkout(w.id),
                    child: const Text('Delete', style: TextStyle(color: AuricColors.danger)),
                  ),
                ),
              ],
            ),
          ),
        ),
      ],
    );
  }
}
`);

  add('lib/screens/daily_track_screen.dart', 'screens', 'dart', 'Daily Trainer Workout Track with 7-day strip, Trainee/Trainer toggle, set checkboxes, live volume & sign-off', `
import 'package:flutter/material.dart';
import '../domain/fit_rules.dart';
import '../state/fitness_controller.dart';
import '../theme/auric_theme.dart';
import '../widgets/auric_dialogs.dart';
import '../widgets/gold_widgets.dart';

class DailyTrackScreen extends StatelessWidget {
  const DailyTrackScreen({super.key, required this.controller});
  final FitnessController controller;

  @override
  Widget build(BuildContext context) {
    final day = controller.activeDay;
    final sum = FitRules.summarizeDailyTrack(day.exercises);
    final isTrainer = controller.roleView == 'trainer';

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
                Text('Daily Trainer Workout Track', style: TextStyle(fontSize: 26, fontWeight: FontWeight.w800)),
                SizedBox(height: 4),
                Text('Coach-prescribed schedule with set checkboxes, weight/rep adjustments & volume sign-off.', style: TextStyle(color: AuricColors.inkSecondary, fontSize: 13.5)),
              ],
            ),
            Wrap(
              spacing: 10,
              runSpacing: 8,
              children: [
                SegmentedButton<String>(
                  showSelectedIcon: false,
                  segments: const [
                    ButtonSegment(value: 'trainee', label: Text('Trainee View')),
                    ButtonSegment(value: 'trainer', label: Text('Trainer View')),
                  ],
                  selected: {controller.roleView},
                  onSelectionChanged: (s) {
                    if (s.isNotEmpty) controller.setRoleView(s.first);
                  },
                ),
                FilledButton.icon(
                  onPressed: () => AuricDialogs.showAddExercise(context, controller),
                  icon: const Icon(Icons.add, size: 18),
                  label: const Text('Add Exercise'),
                ),
              ],
            ),
          ],
        ),
        const SizedBox(height: 16),
        SingleChildScrollView(
          scrollDirection: Axis.horizontal,
          child: Row(
            children: List.generate(controller.dailyTracks.length, (idx) {
              final d = controller.dailyTracks[idx];
              final active = idx == controller.activeDayIndex;
              return Padding(
                padding: const EdgeInsets.only(right: 8),
                child: InkWell(
                  borderRadius: BorderRadius.circular(10),
                  onTap: () => controller.setActiveDay(idx),
                  child: Container(
                    width: 82,
                    padding: const EdgeInsets.symmetric(vertical: 10, horizontal: 8),
                    decoration: BoxDecoration(
                      color: active ? AuricColors.goldSoft : AuricColors.surface,
                      borderRadius: BorderRadius.circular(10),
                      border: Border.all(color: active ? AuricColors.gold : AuricColors.border),
                    ),
                    child: Column(
                      children: [
                        Text(d.dow.toUpperCase(), style: TextStyle(fontSize: 10.5, fontWeight: FontWeight.w700, color: active ? AuricColors.goldInk : AuricColors.inkMuted)),
                        const SizedBox(height: 2),
                        Text(d.num, style: TextStyle(fontSize: 20, fontWeight: FontWeight.w800, color: active ? AuricColors.gold : AuricColors.ink)),
                        const SizedBox(height: 2),
                        Text(d.completed ? 'Done' : d.tag, maxLines: 1, overflow: TextOverflow.ellipsis, style: TextStyle(fontSize: 10.5, color: d.completed ? AuricColors.ok : AuricColors.inkSecondary)),
                      ],
                    ),
                  ),
                ),
              );
            }),
          ),
        ),
        const SizedBox(height: 16),
        AuricKpiStrip(
          items: [
            AuricKpiItem(label: 'Session Focus', value: day.modality, sub: 'Coach \${controller.coachName(day.coachId)}'),
            AuricKpiItem(label: 'Completion', value: '\${sum.completionPct}%', sub: '\${sum.doneSets} / \${sum.totalSets} sets checked', highlightGold: true),
            AuricKpiItem(label: 'Completed Volume', value: '\${sum.doneVolumeKg} kg', sub: 'Planned \${sum.totalVolumeKg} kg'),
            AuricKpiItem(label: 'Status', value: day.completed ? 'Signed Off' : 'In Progress', sub: 'Target \${day.targetMin} min'),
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
                        Text(day.sessionTitle, style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w800)),
                        const SizedBox(height: 3),
                        Text('\${isTrainer ? "Trainer Cue" : "Coach Note"}: \${day.trainerCue}', style: const TextStyle(fontSize: 12.5, color: AuricColors.inkSecondary)),
                      ],
                    ),
                    FilledButton(
                      onPressed: day.completed ? null : () => AuricDialogs.showCompleteDay(context, controller),
                      child: Text(day.completed ? 'Completed' : 'Complete & Save'),
                    ),
                  ],
                ),
                if (day.feedback.isNotEmpty) ...[
                  const SizedBox(height: 10),
                  Container(
                    padding: const EdgeInsets.all(10),
                    decoration: BoxDecoration(color: AuricColors.ok.withValues(alpha: 0.1), borderRadius: BorderRadius.circular(8)),
                    child: Text('Sign-off Feedback: \${day.feedback}', style: const TextStyle(fontSize: 12.5, color: AuricColors.ok)),
                  ),
                ],
                const Divider(height: 24),
                ...day.exercises.map((ex) => Container(
                      margin: const EdgeInsets.only(bottom: 14),
                      padding: const EdgeInsets.all(14),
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
                              Expanded(child: Text(ex.name, style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w700, color: AuricColors.goldInk))),
                              Text('Tempo \${ex.tempo} · Rest \${ex.restSec}s', style: const TextStyle(fontSize: 11.5, color: AuricColors.inkMuted)),
                            ],
                          ),
                          if (ex.cue.isNotEmpty) ...[
                            const SizedBox(height: 3),
                            Text(ex.cue, style: const TextStyle(fontSize: 12, color: AuricColors.inkSecondary)),
                          ],
                          const SizedBox(height: 10),
                          ...ex.sets.map((s) {
                            return Padding(
                              padding: const EdgeInsets.symmetric(vertical: 4),
                              child: Wrap(
                                spacing: 10,
                                runSpacing: 6,
                                crossAxisAlignment: WrapCrossAlignment.center,
                                alignment: WrapAlignment.spaceBetween,
                                children: [
                                  Row(
                                    mainAxisSize: MainAxisSize.min,
                                    children: [
                                      Checkbox(
                                        value: s.done,
                                        onChanged: (_) => controller.toggleSetDone(ex.id, s.setNo),
                                      ),
                                      Text('Set \${s.setNo}', style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 13)),
                                    ],
                                  ),
                                  Row(
                                    mainAxisSize: MainAxisSize.min,
                                    children: [
                                      IconButton(
                                        visualDensity: VisualDensity.compact,
                                        onPressed: () => controller.adjustSet(ex.id, s.setNo, weightDelta: -2.5),
                                        icon: const Icon(Icons.remove_circle_outline, size: 18),
                                      ),
                                      Text('\${s.weightKg.toStringAsFixed(1)} kg', style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w700, fontFeatures: [FontFeature.tabularFigures()])),
                                      IconButton(
                                        visualDensity: VisualDensity.compact,
                                        onPressed: () => controller.adjustSet(ex.id, s.setNo, weightDelta: 2.5),
                                        icon: const Icon(Icons.add_circle_outline, size: 18),
                                      ),
                                      const SizedBox(width: 8),
                                      IconButton(
                                        visualDensity: VisualDensity.compact,
                                        onPressed: () => controller.adjustSet(ex.id, s.setNo, repsDelta: -1),
                                        icon: const Icon(Icons.remove, size: 16),
                                      ),
                                      Text('\${s.reps} reps', style: const TextStyle(fontSize: 13, fontFeatures: [FontFeature.tabularFigures()])),
                                      IconButton(
                                        visualDensity: VisualDensity.compact,
                                        onPressed: () => controller.adjustSet(ex.id, s.setNo, repsDelta: 1),
                                        icon: const Icon(Icons.add, size: 16),
                                      ),
                                    ],
                                  ),
                                ],
                              ),
                            );
                          }),
                        ],
                      ),
                    )),
              ],
            ),
          ),
        ),
      ],
    );
  }
}
`);

  add('lib/screens/goals_screen.dart', 'screens', 'dart', 'Daily Goals with 6 circular rings, quick check-ins, 7-day consistency bars & Edit Targets modal', `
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
            AuricKpiItem(label: 'Daily Completion', value: '\${ev.overallPct}%', sub: '\${ev.metCount} of \${ev.totalCount} targets met', highlightGold: true),
            AuricKpiItem(label: 'Current Streak', value: '\${g.streakDays} days', sub: 'Consecutive active days'),
            AuricKpiItem(label: 'Hydration', value: '\${g.waterL.toStringAsFixed(2)} L', sub: 'Target \${g.waterTargetL} L'),
            AuricKpiItem(label: 'Protein Today', value: '\${mealSum.proteinG} g', sub: 'Target \${g.proteinTargetG} g'),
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
                        SizedBox(width: w, child: AuricProgressRing(label: 'Steps', valueText: '\${g.stepsCurrent}', targetText: '\${g.stepsTarget}', percent: FitRules.clampPct(g.stepsCurrent.toDouble(), g.stepsTarget.toDouble()))),
                        SizedBox(width: w, child: AuricProgressRing(label: 'Active kcal', valueText: '\${g.caloriesBurned}', targetText: '\${g.caloriesTarget}', percent: FitRules.clampPct(g.caloriesBurned.toDouble(), g.caloriesTarget.toDouble()))),
                        SizedBox(width: w, child: AuricProgressRing(label: 'Water', valueText: '\${g.waterL.toStringAsFixed(1)}L', targetText: '\${g.waterTargetL}L', percent: FitRules.clampPct(g.waterL, g.waterTargetL))),
                        SizedBox(width: w, child: AuricProgressRing(label: 'Protein', valueText: '\${mealSum.proteinG}g', targetText: '\${g.proteinTargetG}g', percent: FitRules.clampPct(mealSum.proteinG.toDouble(), g.proteinTargetG.toDouble()))),
                        SizedBox(width: w, child: AuricProgressRing(label: 'Minutes', valueText: '\${g.activeMin}m', targetText: '\${g.activeMinTarget}m', percent: FitRules.clampPct(g.activeMin.toDouble(), g.activeMinTarget.toDouble()))),
                        SizedBox(width: w, child: AuricProgressRing(label: 'Sleep', valueText: '\${g.sleepHrs}h', targetText: '\${g.sleepTargetHrs}h', percent: FitRules.clampPct(g.sleepHrs, g.sleepTargetHrs))),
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
                    Text('Weekly avg \$avgConsistency%', style: const TextStyle(fontSize: 12, color: AuricColors.goldInk)),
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
                        SizedBox(width: 42, child: Text('\$pct%', textAlign: TextAlign.right, style: const TextStyle(fontSize: 12, color: AuricColors.inkMuted, fontFeatures: [FontFeature.tabularFigures()]))),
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
`);

  add('lib/screens/nutrition_screen.dart', 'screens', 'dart', 'Nutrition Profile with macro presets, live TDEE targets, searchable meal Table/Cards & supplements checklist', `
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

    return ListView(
      padding: const EdgeInsets.all(20),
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
                const Text('Nutrition Profile', style: TextStyle(fontSize: 26, fontWeight: FontWeight.w800)),
                const SizedBox(height: 4),
                Text('\${controller.dietStyle} · Targets auto-computed from live TDEE (\$tdee kcal).', style: const TextStyle(color: AuricColors.inkSecondary, fontSize: 13.5)),
              ],
            ),
            Wrap(
              spacing: 8,
              children: [
                OutlinedButton(onPressed: () => controller.incrementGoal(waterDelta: 0.25), child: const Text('+250 ml Water')),
                FilledButton.icon(
                  onPressed: () => AuricDialogs.showAddMeal(context, controller),
                  icon: const Icon(Icons.add, size: 18),
                  label: const Text('Add Meal'),
                ),
              ],
            ),
          ],
        ),
        const SizedBox(height: 16),
        Wrap(
          spacing: 8,
          runSpacing: 8,
          children: FitRules.macroPresets.entries.map((e) {
            return ChoiceChip(
              label: Text(e.value.label),
              selected: controller.nutritionPreset == e.key,
              onSelected: (_) => controller.setMacroPreset(e.key),
            );
          }).toList(),
        ),
        const SizedBox(height: 16),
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
            AuricKpiItem(label: 'Fats & Water', value: '\${sum.fatG} g', sub: 'Target \${targets.fatG} g · \${controller.goals.waterL.toStringAsFixed(1)} L'),
          ],
        ),
        const SizedBox(height: 16),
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
                Text(m.name, style: const TextStyle(fontWeight: FontWeight.w700)),
                Text('\${m.time} · Fiber \${m.fiberG.toInt()} g', style: const TextStyle(fontSize: 11, color: AuricColors.inkMuted)),
              ],
            )),
            DataCell(AuricStatusLabel(label: m.slot, tone: AuricTone.gold)),
            DataCell(Text('\${m.proteinG.toInt()} g')),
            DataCell(Text('\${m.carbsG.toInt()} g')),
            DataCell(Text('\${m.fatG.toInt()} g')),
            DataCell(Text('\${m.calories} kcal')),
            DataCell(TextButton(
              onPressed: () => controller.deleteMeal(m.id),
              child: const Text('Remove', style: TextStyle(color: AuricColors.danger)),
            )),
          ],
          cardBuilder: (_, m) => Container(
            padding: const EdgeInsets.all(14),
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
                    Text('\${m.calories} kcal', style: const TextStyle(color: AuricColors.goldInk, fontWeight: FontWeight.w700)),
                  ],
                ),
                const SizedBox(height: 4),
                Text('\${m.slot} · \${m.time} · P \${m.proteinG.toInt()}g · C \${m.carbsG.toInt()}g · F \${m.fatG.toInt()}g', style: const TextStyle(fontSize: 12, color: AuricColors.inkMuted)),
                Align(
                  alignment: Alignment.centerRight,
                  child: TextButton(onPressed: () => controller.deleteMeal(m.id), child: const Text('Remove', style: TextStyle(color: AuricColors.danger))),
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
                const Text('Macro Split & Daily Supplements', style: TextStyle(fontSize: 16, fontWeight: FontWeight.w700)),
                const SizedBox(height: 14),
                _bar('Protein', sum.proteinG.toDouble(), targets.proteinG.toDouble(), 'g'),
                _bar('Carbohydrates', sum.carbsG.toDouble(), targets.carbsG.toDouble(), 'g'),
                _bar('Healthy Fats', sum.fatG.toDouble(), targets.fatG.toDouble(), 'g'),
                _bar('Hydration', controller.goals.waterL, controller.goals.waterTargetL, 'L'),
                const Divider(height: 24),
                const Text('DAILY SUPPLEMENTS', style: TextStyle(fontSize: 10.5, fontWeight: FontWeight.w700, letterSpacing: 0.9, color: AuricColors.inkMuted)),
                const SizedBox(height: 6),
                ...controller.supplements.map((sp) => CheckboxListTile(
                      contentPadding: EdgeInsets.zero,
                      value: sp.taken,
                      title: Text(sp.name, style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 13.5)),
                      subtitle: Text(sp.dose, style: const TextStyle(fontSize: 12, color: AuricColors.inkMuted)),
                      onChanged: (_) => controller.toggleSupplement(sp.id),
                    )),
              ],
            ),
          ),
        ),
      ],
    );
  }

  Widget _bar(String label, double cur, double tgt, String unit) {
    final pct = FitRules.clampPct(cur, tgt);
    return Padding(
      padding: const EdgeInsets.only(bottom: 12),
      child: Column(
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text(label, style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w600)),
              Text('\${cur.toStringAsFixed(unit == "L" ? 1 : 0)} / \${tgt.toStringAsFixed(unit == "L" ? 1 : 0)} \$unit (\$pct%)', style: const TextStyle(fontSize: 12, color: AuricColors.inkMuted, fontFeatures: [FontFeature.tabularFigures()])),
            ],
          ),
          const SizedBox(height: 5),
          ClipRRect(
            borderRadius: BorderRadius.circular(5),
            child: LinearProgressIndicator(
              value: pct / 100.0,
              minHeight: 8,
              backgroundColor: AuricColors.border,
              valueColor: AlwaysStoppedAnimation<Color>(pct >= 100 ? AuricColors.ok : AuricColors.gold),
            ),
          ),
        ],
      ),
    );
  }
}
`);

  add('lib/screens/health_screen.dart', 'screens', 'dart', 'Health Profile & Biometrics with BMI/BMR/TDEE, clinical notes, check-in history & Update modal', `
import 'package:flutter/material.dart';
import '../domain/fit_rules.dart';
import '../models/fitness_models.dart';
import '../state/fitness_controller.dart';
import '../theme/auric_theme.dart';
import '../widgets/auric_dialogs.dart';
import '../widgets/gold_widgets.dart';

class HealthScreen extends StatelessWidget {
  const HealthScreen({super.key, required this.controller});
  final FitnessController controller;

  @override
  Widget build(BuildContext context) {
    final h = controller.health;
    final bmi = FitRules.calculateBmi(h.weightKg, h.heightCm);
    final bmr = FitRules.calculateBmr(h);
    final tdee = FitRules.calculateTdee(h);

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
                Text('Health Profile & Biometrics', style: TextStyle(fontSize: 26, fontWeight: FontWeight.w800)),
                SizedBox(height: 4),
                Text('Body composition, resting cardiovascular markers, metabolic baselines & safety notes.', style: TextStyle(color: AuricColors.inkSecondary, fontSize: 13.5)),
              ],
            ),
            FilledButton.icon(
              onPressed: () => AuricDialogs.showEditHealth(context, controller),
              icon: const Icon(Icons.monitor_heart_outlined, size: 18),
              label: const Text('Update Biometrics'),
            ),
          ],
        ),
        const SizedBox(height: 16),
        AuricKpiStrip(
          items: [
            AuricKpiItem(label: 'BMI & Body Fat', value: '\${bmi.bmi}', sub: '\${bmi.category} · \${h.bodyFatPct}% body fat', highlightGold: true),
            AuricKpiItem(label: 'BMR / TDEE', value: '\$tdee', sub: 'BMR \$bmr kcal · \${h.activityLevel}'),
            AuricKpiItem(label: 'VO2 Max & RHR', value: '\${h.vo2Max}', sub: 'RHR \${h.restingHr} bpm · BP \${h.bloodPressure}'),
            AuricKpiItem(label: 'HRV & Readiness', value: '\${h.readinessScore}', sub: 'HRV \${h.hrvMs} ms · \${h.weightKg} kg'),
          ],
        ),
        const SizedBox(height: 16),
        Card(
          child: Padding(
            padding: const EdgeInsets.all(18),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text('Profile & Clinical Notes', style: TextStyle(fontSize: 16, fontWeight: FontWeight.w700)),
                const SizedBox(height: 12),
                _kv('Height / Weight', '\${h.heightCm} cm · \${h.weightKg} kg'),
                _kv('Age / Sex', '\${h.age} yrs · \${h.sex}'),
                _kv('Blood Pressure', '\${h.bloodPressure} mmHg'),
                _kv('Allergies', h.allergies.isEmpty ? 'None listed' : h.allergies),
                _kv('Injury Notes', h.injuries.isEmpty ? 'Cleared for full training' : h.injuries),
              ],
            ),
          ),
        ),
        const SizedBox(height: 16),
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
            DataCell(Text('\${r.weightKg} kg')),
            DataCell(Text('\${r.restingHr} bpm')),
            DataCell(Text('\${r.hrvMs} ms')),
            DataCell(Text('\${r.sleepHrs} hrs')),
            DataCell(AuricStatusLabel(label: r.energy, tone: r.energy == 'High' ? AuricTone.ok : AuricTone.gold)),
          ],
          cardBuilder: (_, r) => Container(
            padding: const EdgeInsets.all(14),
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
                const SizedBox(height: 4),
                Text('\${r.weightKg} kg · RHR \${r.restingHr} bpm · HRV \${r.hrvMs} ms · \${r.sleepHrs} hrs sleep', style: const TextStyle(fontSize: 12, color: AuricColors.inkMuted)),
              ],
            ),
          ),
        ),
      ],
    );
  }

  Widget _kv(String k, String v) => Padding(
        padding: const EdgeInsets.only(bottom: 10),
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
