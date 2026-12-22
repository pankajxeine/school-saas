/* Auric Athletics Flutter — 5 new luxury editorial screens: Full-page Inspect Coach/Athlete portfolios, Exercise Library, Weekly Programs & PRs/1RM Lab. */
export function addAuricExtraScreens(add) {
  /* ---------- 1. FULL-PAGE INSPECT TRAINER PORTFOLIO ---------- */
  add('lib/screens/trainer_detail_screen.dart', 'screens', 'dart', 'Full-page coach portfolio inspection with portrait hero, certifications, programs & clickable assigned athletes', `
import 'package:flutter/material.dart';
import '../models/fitness_models.dart';
import '../state/fitness_controller.dart';
import '../theme/auric_theme.dart';
import '../widgets/auric_dialogs.dart';
import '../widgets/gold_widgets.dart';

class TrainerDetailScreen extends StatelessWidget {
  const TrainerDetailScreen({
    super.key,
    required this.controller,
    required this.trainer,
    required this.onBack,
    required this.onOpenTrack,
    required this.onInspectTrainee,
  });

  final FitnessController controller;
  final TrainerProfile trainer;
  final VoidCallback onBack;
  final VoidCallback onOpenTrack;
  final ValueChanged<TraineeProfile> onInspectTrainee;

  @override
  Widget build(BuildContext context) {
    final assigned = controller.trainees.where((c) => c.coachId == trainer.id).toList();
    final recentSessions = controller.workouts.where((w) => w.coachId == trainer.id).take(5).toList();

    return ListView(
      padding: const EdgeInsets.fromLTRB(24, 20, 24, 34),
      children: [
        Row(
          children: [
            OutlinedButton.icon(
              onPressed: onBack,
              icon: const Icon(Icons.arrow_back, size: 16),
              label: const Text('Back to Coaching Faculty'),
            ),
            const Spacer(),
            FilledButton.icon(
              onPressed: onOpenTrack,
              icon: const Icon(Icons.calendar_today_outlined, size: 16),
              label: const Text('Open Daily Track'),
            ),
          ],
        ),
        const SizedBox(height: 18),
        AuricSurfaceCard(
          goldAccent: true,
          padding: const EdgeInsets.all(26),
          child: Wrap(
            spacing: 24,
            runSpacing: 18,
            alignment: WrapAlignment.spaceBetween,
            crossAxisAlignment: WrapCrossAlignment.center,
            children: [
              Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  AuricAvatarBadge(
                    name: trainer.name,
                    size: 92,
                    photoAsset: AuricAssets.portraitForTrainer(trainer.id),
                  ),
                  const SizedBox(width: 22),
                  ConstrainedBox(
                    constraints: const BoxConstraints(maxWidth: 460),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          '\${trainer.specialty}  ·  \${trainer.experienceYears} years experience',
                          style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w600, color: AuricColors.goldInk, letterSpacing: 0.4),
                        ),
                        const SizedBox(height: 5),
                        Text(
                          trainer.name,
                          style: const TextStyle(fontSize: 30, fontWeight: FontWeight.w700, letterSpacing: -0.6, color: AuricColors.ink),
                        ),
                        const SizedBox(height: 4),
                        Text(
                          '\${trainer.title}  ·  \${trainer.availability}',
                          style: const TextStyle(fontSize: 13.5, color: AuricColors.inkSecondary),
                        ),
                        const SizedBox(height: 10),
                        Text(
                          trainer.bio,
                          style: const TextStyle(fontSize: 13, color: AuricColors.inkMuted, height: 1.5),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
              OutlinedButton.icon(
                onPressed: () => AuricDialogs.showLogWorkout(context, controller),
                icon: const Icon(Icons.add, size: 16),
                label: const Text('Log Session'),
              ),
            ],
          ),
        ),
        const SizedBox(height: 18),
        AuricKpiStrip(
          items: [
            AuricKpiItem(label: 'Studio Rating', value: '\${trainer.rating.toStringAsFixed(1)} / 5.0', sub: 'Verified client reviews', highlightGold: true),
            AuricKpiItem(label: 'Active Roster', value: '\${assigned.length} athletes', sub: '\${trainer.activeTrainees} total assigned'),
            AuricKpiItem(label: 'Programs Led', value: '\${trainer.programs.length}', sub: 'Active block templates'),
            AuricKpiItem(label: 'Logged Sessions', value: '\${recentSessions.length}', sub: 'Recent studio blocks'),
          ],
        ),
        const SizedBox(height: 18),
        LayoutBuilder(
          builder: (context, c) {
            final outcomeCard = AuricSurfaceCard(
              padding: const EdgeInsets.all(22),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text('Verified Outcome', style: TextStyle(fontSize: 16, fontWeight: FontWeight.w700)),
                  const SizedBox(height: 8),
                  Text(
                    trainer.outcome,
                    style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w600, color: AuricColors.goldInk, height: 1.45),
                  ),
                  const Divider(height: 28),
                  const Text('Credentials & Certifications', style: TextStyle(fontSize: 14, fontWeight: FontWeight.w700)),
                  const SizedBox(height: 10),
                  ...trainer.certifications.map((cert) => Padding(
                        padding: const EdgeInsets.only(bottom: 8),
                        child: Row(
                          children: [
                            const Icon(Icons.verified_outlined, size: 16, color: AuricColors.gold),
                            const SizedBox(width: 10),
                            Expanded(child: Text(cert, style: const TextStyle(fontSize: 13, color: AuricColors.inkSecondary))),
                          ],
                        ),
                      )),
                  const Divider(height: 28),
                  const Text('Signature Programs', style: TextStyle(fontSize: 14, fontWeight: FontWeight.w700)),
                  const SizedBox(height: 10),
                  ...trainer.programs.map((prog) => Container(
                        width: double.infinity,
                        margin: const EdgeInsets.only(bottom: 8),
                        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 11),
                        decoration: BoxDecoration(
                          color: AuricColors.surfaceAlt,
                          borderRadius: BorderRadius.circular(10),
                          border: Border.all(color: AuricColors.borderSubtle),
                        ),
                        child: Text(prog, style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w600, color: AuricColors.ink)),
                      )),
                ],
              ),
            );

            final rosterCard = AuricSurfaceCard(
              padding: const EdgeInsets.all(22),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text('Assigned Athletes (\${assigned.length})', style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w700)),
                  const SizedBox(height: 4),
                  const Text('Select any athlete to inspect their full portfolio page.', style: TextStyle(fontSize: 12.5, color: AuricColors.inkMuted)),
                  const SizedBox(height: 14),
                  if (assigned.isEmpty)
                    const Padding(
                      padding: EdgeInsets.symmetric(vertical: 20),
                      child: Text('Accepting new athlete roster placements.', style: TextStyle(color: AuricColors.inkMuted)),
                    )
                  else
                    ...assigned.map((tr) => InkWell(
                          borderRadius: BorderRadius.circular(10),
                          onTap: () => onInspectTrainee(tr),
                          child: Container(
                            margin: const EdgeInsets.only(bottom: 10),
                            padding: const EdgeInsets.all(14),
                            decoration: BoxDecoration(
                              color: AuricColors.surfaceAlt,
                              borderRadius: BorderRadius.circular(10),
                              border: Border.all(color: AuricColors.borderSubtle),
                            ),
                            child: Row(
                              children: [
                                AuricAvatarBadge(name: tr.name, size: 46, photoAsset: AuricAssets.portraitForTrainee(tr.id)),
                                const SizedBox(width: 12),
                                Expanded(
                                  child: Column(
                                    crossAxisAlignment: CrossAxisAlignment.start,
                                    children: [
                                      Text(tr.name, style: const TextStyle(fontSize: 14.5, fontWeight: FontWeight.w700)),
                                      const SizedBox(height: 2),
                                      Text('\${tr.phase} · \${tr.goal}', maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 12, color: AuricColors.inkMuted)),
                                    ],
                                  ),
                                ),
                                Column(
                                  crossAxisAlignment: CrossAxisAlignment.end,
                                  children: [
                                    Text('\${tr.adherencePct}%', style: const TextStyle(fontSize: 13.5, fontWeight: FontWeight.w700, color: AuricColors.goldInk, fontFeatures: [FontFeature.tabularFigures()])),
                                    const Text('adherence', style: TextStyle(fontSize: 10.5, color: AuricColors.inkMuted)),
                                  ],
                                ),
                                const SizedBox(width: 8),
                                const Icon(Icons.chevron_right, size: 18, color: AuricColors.inkMuted),
                              ],
                            ),
                          ),
                        )),
                  const Divider(height: 26),
                  const Text('Recent Sessions Coached', style: TextStyle(fontSize: 14, fontWeight: FontWeight.w700)),
                  const SizedBox(height: 10),
                  if (recentSessions.isEmpty)
                    const Text('No sessions logged under this coach yet.', style: TextStyle(fontSize: 12.5, color: AuricColors.inkMuted))
                  else
                    ...recentSessions.map((w) => Padding(
                          padding: const EdgeInsets.only(bottom: 10),
                          child: Row(
                            children: [
                              Expanded(
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Text(w.title, style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w600)),
                                    Text('\${w.date} · \${w.modality}', style: const TextStyle(fontSize: 11.5, color: AuricColors.inkMuted)),
                                  ],
                                ),
                              ),
                              Text('\${w.durationMin} min · \${w.calories} kcal', style: const TextStyle(fontSize: 12, color: AuricColors.inkSecondary, fontFeatures: [FontFeature.tabularFigures()])),
                            ],
                          ),
                        )),
                ],
              ),
            );

            if (c.maxWidth >= 880) {
              return Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Expanded(flex: 5, child: outcomeCard),
                  const SizedBox(width: 18),
                  Expanded(flex: 6, child: rosterCard),
                ],
              );
            }
            return Column(children: [outcomeCard, const SizedBox(height: 18), rosterCard]);
          },
        ),
      ],
    );
  }
}
`);

  /* ---------- 2. FULL-PAGE INSPECT TRAINEE PORTFOLIO ---------- */
  add('lib/screens/trainee_detail_screen.dart', 'screens', 'dart', 'Full-page athlete portfolio inspection with adherence ring, Big 3 PR podium, measurements & coaching notes', `
import 'package:flutter/material.dart';
import '../domain/fit_rules.dart';
import '../models/fitness_models.dart';
import '../state/fitness_controller.dart';
import '../theme/auric_theme.dart';
import '../widgets/auric_dialogs.dart';
import '../widgets/gold_widgets.dart';

class TraineeDetailScreen extends StatelessWidget {
  const TraineeDetailScreen({
    super.key,
    required this.controller,
    required this.trainee,
    required this.onBack,
    required this.onOpenTrack,
  });

  final FitnessController controller;
  final TraineeProfile trainee;
  final VoidCallback onBack;
  final VoidCallback onOpenTrack;

  @override
  Widget build(BuildContext context) {
    final isActive = controller.activeTraineeId == trainee.id;
    final bigThree = trainee.benchKg + trainee.squatKg + trainee.deadliftKg;
    final deltaTxt = '\${trainee.weightDeltaKg > 0 ? "+" : ""}\${trainee.weightDeltaKg.toStringAsFixed(1)} kg';
    final estBench1rm = FitRules.calculateEpley1rm(trainee.benchKg, 1);

    return ListView(
      padding: const EdgeInsets.fromLTRB(24, 20, 24, 34),
      children: [
        Row(
          children: [
            OutlinedButton.icon(
              onPressed: onBack,
              icon: const Icon(Icons.arrow_back, size: 16),
              label: const Text('Back to Athlete Roster'),
            ),
            const Spacer(),
            Wrap(
              spacing: 10,
              children: [
                OutlinedButton(
                  onPressed: () => controller.setActiveTrainee(trainee.id),
                  child: Text(isActive ? 'Active Profile' : 'Set as Active'),
                ),
                FilledButton.icon(
                  onPressed: onOpenTrack,
                  icon: const Icon(Icons.calendar_today_outlined, size: 16),
                  label: const Text('Open Daily Track'),
                ),
              ],
            ),
          ],
        ),
        const SizedBox(height: 18),
        AuricSurfaceCard(
          goldAccent: true,
          padding: const EdgeInsets.all(26),
          child: Wrap(
            spacing: 26,
            runSpacing: 18,
            alignment: WrapAlignment.spaceBetween,
            crossAxisAlignment: WrapCrossAlignment.center,
            children: [
              Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  AuricAvatarBadge(
                    name: trainee.name,
                    size: 92,
                    photoAsset: AuricAssets.portraitForTrainee(trainee.id),
                  ),
                  const SizedBox(width: 22),
                  ConstrainedBox(
                    constraints: const BoxConstraints(maxWidth: 440),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          '\${trainee.phase}  ·  Coach \${controller.coachName(trainee.coachId)}',
                          style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w600, color: AuricColors.goldInk, letterSpacing: 0.4),
                        ),
                        const SizedBox(height: 5),
                        Text(
                          trainee.name,
                          style: const TextStyle(fontSize: 30, fontWeight: FontWeight.w700, letterSpacing: -0.6, color: AuricColors.ink),
                        ),
                        const SizedBox(height: 4),
                        Text(
                          trainee.goal,
                          style: const TextStyle(fontSize: 14, color: AuricColors.inkSecondary),
                        ),
                        const SizedBox(height: 8),
                        Text(
                          trainee.notes,
                          style: const TextStyle(fontSize: 12.5, color: AuricColors.inkMuted, height: 1.45),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
              SizedBox(
                width: 126,
                child: AuricProgressRing(
                  label: 'Adherence',
                  valueText: '\${trainee.adherencePct}%',
                  targetText: '\${trainee.streakDays}d streak',
                  percent: trainee.adherencePct,
                ),
              ),
            ],
          ),
        ),
        const SizedBox(height: 18),
        AuricKpiStrip(
          items: [
            AuricKpiItem(label: 'Body Weight', value: '\${trainee.weightKg} kg', sub: 'Block delta \$deltaTxt'),
            AuricKpiItem(label: 'Body Fat', value: '\${trainee.bodyFatPct}%', sub: 'Measured composition'),
            AuricKpiItem(label: 'Big 3 Total', value: '\${bigThree.toStringAsFixed(0)} kg', sub: 'Bench · Squat · Deadlift', highlightGold: true),
            AuricKpiItem(label: '5K Benchmark', value: trainee.run5k, sub: '\${trainee.streakDays}-day consistency streak'),
          ],
        ),
        const SizedBox(height: 18),
        LayoutBuilder(
          builder: (context, c) {
            final prCard = AuricSurfaceCard(
              padding: const EdgeInsets.all(22),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      const Expanded(child: Text('Strength Personal Records', style: TextStyle(fontSize: 16, fontWeight: FontWeight.w700))),
                      Text('Est. Bench 1RM \${estBench1rm.toStringAsFixed(1)} kg', style: const TextStyle(fontSize: 11.5, color: AuricColors.goldInk, fontFeatures: [FontFeature.tabularFigures()])),
                    ],
                  ),
                  const SizedBox(height: 16),
                  _prBar('Barbell Back Squat', trainee.squatKg, 200),
                  _prBar('Barbell Deadlift', trainee.deadliftKg, 240),
                  _prBar('Barbell Bench Press', trainee.benchKg, 150),
                  const SizedBox(height: 8),
                  SizedBox(
                    width: double.infinity,
                    child: OutlinedButton.icon(
                      onPressed: () => AuricDialogs.showLogWorkout(context, controller),
                      icon: const Icon(Icons.fitness_center_outlined, size: 16),
                      label: const Text('Log New Strength Session'),
                    ),
                  ),
                ],
              ),
            );

            final measCard = AuricSurfaceCard(
              padding: const EdgeInsets.all(22),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text('Body Circumferences (cm)', style: TextStyle(fontSize: 16, fontWeight: FontWeight.w700)),
                  const SizedBox(height: 4),
                  const Text('Latest studio tape baseline captured during block check-in.', style: TextStyle(fontSize: 12.5, color: AuricColors.inkMuted)),
                  const SizedBox(height: 14),
                  _row('Chest', '\${trainee.chestCm} cm'),
                  _row('Waist', '\${trainee.waistCm} cm'),
                  _row('Hip', '\${trainee.hipCm} cm'),
                  _row('Arm', '\${trainee.armCm} cm'),
                  _row('Assigned Coach', controller.coachName(trainee.coachId), gold: true),
                  _row('Current Phase', trainee.phase),
                ],
              ),
            );

            if (c.maxWidth >= 860) {
              return Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Expanded(child: prCard),
                  const SizedBox(width: 18),
                  Expanded(child: measCard),
                ],
              );
            }
            return Column(children: [prCard, const SizedBox(height: 18), measCard]);
          },
        ),
      ],
    );
  }

  Widget _prBar(String label, double kg, double ceiling) {
    final pct = (kg / ceiling).clamp(0.08, 1.0).toDouble();
    return Padding(
      padding: const EdgeInsets.only(bottom: 16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Expanded(child: Text(label, style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w600, color: AuricColors.ink))),
              Text('\${kg.toStringAsFixed(1)} kg', style: const TextStyle(fontSize: 13.5, fontWeight: FontWeight.w700, color: AuricColors.goldBright, fontFeatures: [FontFeature.tabularFigures()])),
            ],
          ),
          const SizedBox(height: 6),
          ClipRRect(
            borderRadius: BorderRadius.circular(4),
            child: LinearProgressIndicator(
              value: pct,
              minHeight: 7,
              backgroundColor: AuricColors.border,
              valueColor: const AlwaysStoppedAnimation<Color>(AuricColors.gold),
            ),
          ),
        ],
      ),
    );
  }

  Widget _row(String k, String v, {bool gold = false}) => Container(
        padding: const EdgeInsets.symmetric(vertical: 11),
        decoration: const BoxDecoration(border: Border(bottom: BorderSide(color: AuricColors.borderSubtle))),
        child: Row(
          children: [
            Expanded(child: Text(k, style: const TextStyle(fontSize: 13, color: AuricColors.inkMuted))),
            Text(v, style: TextStyle(fontSize: 13, fontWeight: FontWeight.w600, color: gold ? AuricColors.goldInk : AuricColors.ink, fontFeatures: const [FontFeature.tabularFigures()])),
          ],
        ),
      );
}
`);

  /* ---------- 3. MULTI-MUSCLE EXERCISE LIBRARY ---------- */
  add('lib/screens/exercise_library_screen.dart', 'screens', 'dart', 'Searchable multi-muscle exercise library with inline alternatives, equipment filters & 1-click split combo loaders', `
import 'package:flutter/material.dart';
import '../data/exercise_catalog.dart';
import '../state/fitness_controller.dart';
import '../theme/auric_theme.dart';
import '../widgets/gold_widgets.dart';

class ExerciseLibraryScreen extends StatefulWidget {
  const ExerciseLibraryScreen({super.key, required this.controller, required this.onOpenTrack});
  final FitnessController controller;
  final VoidCallback onOpenTrack;

  @override
  State<ExerciseLibraryScreen> createState() => _ExerciseLibraryScreenState();
}

class _ExerciseLibraryScreenState extends State<ExerciseLibraryScreen> {
  final Set<String> _selectedMuscles = {};
  String _equipment = 'All';
  String _mechanics = 'All';
  String _query = '';
  final Set<String> _expandedAlts = {};

  @override
  Widget build(BuildContext context) {
    final ctrl = widget.controller;
    final q = _query.trim().toLowerCase();

    final filtered = ExerciseCatalog.exercises.where((e) {
      if (_selectedMuscles.isNotEmpty) {
        final match = e.allMuscles.any((m) => _selectedMuscles.contains(m));
        if (!match) return false;
      }
      if (_equipment != 'All' && e.equipment != _equipment) return false;
      if (_mechanics != 'All' && e.mechanics != _mechanics) return false;
      if (q.isNotEmpty) {
        final hay = '\${e.name} \${e.primaryMuscle} \${e.secondaryMuscles.join(" ")} \${e.equipment}'.toLowerCase();
        if (!hay.contains(q)) return false;
      }
      return true;
    }).toList();

    return ListView(
      padding: const EdgeInsets.fromLTRB(24, 22, 24, 34),
      children: [
        AuricSectionHeader(
          title: 'Exercise Library',
          subtitle: 'Filter by multiple muscle groups (e.g. Biceps + Triceps, Back + Biceps), explore alternatives, and send directly to today\\'s track.',
          trailing: FilledButton.icon(
            onPressed: widget.onOpenTrack,
            icon: const Icon(Icons.calendar_today_outlined, size: 16),
            label: const Text('Open Daily Track'),
          ),
        ),
        const SizedBox(height: 18),
        const Text('Multi-Muscle Split Combos', style: TextStyle(fontSize: 15, fontWeight: FontWeight.w700, color: AuricColors.ink)),
        const SizedBox(height: 4),
        const Text('Load a curated multi-muscle session into today\\'s workout track in one tap.', style: TextStyle(fontSize: 12.5, color: AuricColors.inkMuted)),
        const SizedBox(height: 12),
        SingleChildScrollView(
          scrollDirection: Axis.horizontal,
          child: Row(
            children: ExerciseCatalog.splitCombos.map((combo) {
              return Container(
                width: 278,
                margin: const EdgeInsets.only(right: 14),
                child: AuricSurfaceCard(
                  padding: const EdgeInsets.all(18),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        combo.targetMuscles.join(' · '),
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w600, color: AuricColors.goldInk),
                      ),
                      const SizedBox(height: 5),
                      Text(combo.name, style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w700)),
                      const SizedBox(height: 5),
                      Text(combo.subtitle, maxLines: 2, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 12, color: AuricColors.inkSecondary, height: 1.4)),
                      const SizedBox(height: 12),
                      Row(
                        children: [
                          Text('\${combo.exerciseIds.length} lifts · \${combo.targetMin}m', style: const TextStyle(fontSize: 11.5, color: AuricColors.inkMuted, fontFeatures: [FontFeature.tabularFigures()])),
                          const Spacer(),
                          OutlinedButton(
                            onPressed: () {
                              ctrl.applySplitCombo(combo, replaceDay: true);
                              ScaffoldMessenger.of(context).showSnackBar(
                                SnackBar(content: Text('Loaded "\${combo.name}" into \${ctrl.activeDay.dow} track.')),
                              );
                            },
                            child: const Text('Load Day'),
                          ),
                        ],
                      ),
                    ],
                  ),
                ),
              );
            }).toList(),
          ),
        ),
        const SizedBox(height: 22),
        AuricSurfaceCard(
          padding: const EdgeInsets.all(18),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Wrap(
                spacing: 10,
                runSpacing: 10,
                crossAxisAlignment: WrapCrossAlignment.center,
                children: [
                  SizedBox(
                    width: 260,
                    child: TextField(
                      onChanged: (v) => setState(() => _query = v),
                      decoration: const InputDecoration(
                        hintText: 'Search exercise, muscle or gear...',
                        prefixIcon: Icon(Icons.search, size: 17),
                      ),
                    ),
                  ),
                  DropdownButton<String>(
                    value: _equipment,
                    underline: const SizedBox.shrink(),
                    dropdownColor: AuricColors.surfaceElevated,
                    items: ExerciseCatalog.equipmentTypes.map((e) => DropdownMenuItem(value: e, child: Text('Gear: \$e', style: const TextStyle(fontSize: 12.5)))).toList(),
                    onChanged: (v) {
                      if (v != null) setState(() => _equipment = v);
                    },
                  ),
                  SegmentedButton<String>(
                    showSelectedIcon: false,
                    segments: const [
                      ButtonSegment(value: 'All', label: Text('All')),
                      ButtonSegment(value: 'Compound', label: Text('Compound')),
                      ButtonSegment(value: 'Isolation', label: Text('Isolation')),
                    ],
                    selected: {_mechanics},
                    onSelectionChanged: (s) {
                      if (s.isNotEmpty) setState(() => _mechanics = s.first);
                    },
                  ),
                  if (_selectedMuscles.isNotEmpty)
                    TextButton(
                      onPressed: () => setState(_selectedMuscles.clear),
                      child: const Text('Clear Muscles'),
                    ),
                ],
              ),
              const SizedBox(height: 14),
              const Text('Select one or multiple muscle groups:', style: TextStyle(fontSize: 11.5, color: AuricColors.inkMuted)),
              const SizedBox(height: 8),
              Wrap(
                spacing: 8,
                runSpacing: 8,
                children: ExerciseCatalog.muscleGroups.map((m) {
                  final on = _selectedMuscles.contains(m);
                  return FilterChip(
                    label: Text(m),
                    selected: on,
                    showCheckmark: false,
                    selectedColor: AuricColors.goldSoft,
                    backgroundColor: AuricColors.surfaceAlt,
                    side: BorderSide(color: on ? AuricColors.gold : AuricColors.border),
                    labelStyle: TextStyle(fontSize: 12, fontWeight: FontWeight.w600, color: on ? AuricColors.goldBright : AuricColors.inkSecondary),
                    onSelected: (sel) => setState(() {
                      if (sel) {
                        _selectedMuscles.add(m);
                      } else {
                        _selectedMuscles.remove(m);
                      }
                    }),
                  );
                }).toList(),
              ),
            ],
          ),
        ),
        const SizedBox(height: 18),
        Row(
          children: [
            Text('\${filtered.length} exercises matched', style: const TextStyle(fontSize: 13.5, fontWeight: FontWeight.w700, color: AuricColors.ink)),
            if (_selectedMuscles.isNotEmpty)
              Text('  ·  \${_selectedMuscles.join(" + ")}', style: const TextStyle(fontSize: 12.5, color: AuricColors.goldInk)),
          ],
        ),
        const SizedBox(height: 12),
        LayoutBuilder(
          builder: (context, c) {
            final cols = c.maxWidth >= 900 ? 2 : 1;
            final w = (c.maxWidth - (cols - 1) * 16) / cols;
            return Wrap(
              spacing: 16,
              runSpacing: 16,
              children: filtered.map((ex) {
                final alts = ExerciseCatalog.alternativesForIds(ex.alternativeIds, fallbackMuscle: ex.primaryMuscle, excludeName: ex.name);
                final showAlts = _expandedAlts.contains(ex.id);
                return SizedBox(
                  width: w,
                  child: AuricSurfaceCard(
                    padding: const EdgeInsets.all(20),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          children: [
                            Expanded(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text(
                                    '\${ex.primaryMuscle}\${ex.secondaryMuscles.isNotEmpty ? " · " + ex.secondaryMuscles.join(", ") : ""}',
                                    style: const TextStyle(fontSize: 11.5, fontWeight: FontWeight.w600, color: AuricColors.goldInk),
                                  ),
                                  const SizedBox(height: 3),
                                  Text(ex.name, style: const TextStyle(fontSize: 16.5, fontWeight: FontWeight.w700)),
                                ],
                              ),
                            ),
                            Text(
                              '\${ex.equipment} · \${ex.mechanics}',
                              style: const TextStyle(fontSize: 11.5, color: AuricColors.inkMuted),
                            ),
                          ],
                        ),
                        const SizedBox(height: 8),
                        Text(ex.cue, style: const TextStyle(fontSize: 12.5, color: AuricColors.inkSecondary, height: 1.45)),
                        const SizedBox(height: 12),
                        Text(
                          '\${ex.defaultSets} sets × \${ex.defaultReps} reps  ·  \${ex.defaultWeightKg} kg  ·  Tempo \${ex.tempo}  ·  Rest \${ex.restSec}s',
                          style: const TextStyle(fontSize: 12, color: AuricColors.inkMuted, fontFeatures: [FontFeature.tabularFigures()]),
                        ),
                        const SizedBox(height: 14),
                        Wrap(
                          spacing: 10,
                          runSpacing: 8,
                          children: [
                            FilledButton.icon(
                              onPressed: () {
                                ctrl.addExerciseFromCatalog(ex);
                                ScaffoldMessenger.of(context).showSnackBar(
                                  SnackBar(content: Text('Added \${ex.name} to \${ctrl.activeDay.dow} track.')),
                                );
                              },
                              icon: const Icon(Icons.add, size: 16),
                              label: const Text('Add to Track'),
                            ),
                            if (alts.isNotEmpty)
                              OutlinedButton.icon(
                                onPressed: () => setState(() {
                                  if (showAlts) {
                                    _expandedAlts.remove(ex.id);
                                  } else {
                                    _expandedAlts.add(ex.id);
                                  }
                                }),
                                icon: Icon(showAlts ? Icons.expand_less : Icons.swap_horiz, size: 16),
                                label: Text('Alternatives (\${alts.length})'),
                              ),
                          ],
                        ),
                        if (showAlts && alts.isNotEmpty) ...[
                          const Divider(height: 22),
                          const Text('Swap-ready Alternatives', style: TextStyle(fontSize: 11.5, fontWeight: FontWeight.w600, color: AuricColors.inkMuted)),
                          const SizedBox(height: 8),
                          ...alts.map((alt) => Container(
                                margin: const EdgeInsets.only(bottom: 6),
                                padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                                decoration: BoxDecoration(
                                  color: AuricColors.surfaceAlt,
                                  borderRadius: BorderRadius.circular(8),
                                  border: Border.all(color: AuricColors.borderSubtle),
                                ),
                                child: Row(
                                  children: [
                                    Expanded(
                                      child: Column(
                                        crossAxisAlignment: CrossAxisAlignment.start,
                                        children: [
                                          Text(alt.name, style: const TextStyle(fontSize: 12.5, fontWeight: FontWeight.w600)),
                                          Text('\${alt.equipment} · \${alt.primaryMuscle} · \${alt.defaultSets}×\${alt.defaultReps}', style: const TextStyle(fontSize: 11, color: AuricColors.inkMuted)),
                                        ],
                                      ),
                                    ),
                                    TextButton(
                                      onPressed: () {
                                        ctrl.addExerciseFromCatalog(alt);
                                        ScaffoldMessenger.of(context).showSnackBar(
                                          SnackBar(content: Text('Added alternative \${alt.name} to \${ctrl.activeDay.dow} track.')),
                                        );
                                      },
                                      child: const Text('+ Add'),
                                    ),
                                  ],
                                ),
                              )),
                        ],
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
}
`);

  /* ---------- 4. WEEKLY PROGRAMS & CUSTOM SPLIT BUILDER ---------- */
  add('lib/screens/programs_screen.dart', 'screens', 'dart', 'Multi-week training split builder with templates, muscle balance breakdown & apply-to-track action', `
import 'package:flutter/material.dart';
import '../data/exercise_catalog.dart';
import '../models/fitness_models.dart';
import '../state/fitness_controller.dart';
import '../theme/auric_theme.dart';
import '../widgets/gold_widgets.dart';

class ProgramsScreen extends StatefulWidget {
  const ProgramsScreen({super.key, required this.controller, required this.onOpenTrack});
  final FitnessController controller;
  final VoidCallback onOpenTrack;

  @override
  State<ProgramsScreen> createState() => _ProgramsScreenState();
}

class _ProgramsScreenState extends State<ProgramsScreen> {
  String _selectedId = '';

  void _showCreateProgramDialog(BuildContext context) {
    final nameCtrl = TextEditingController();
    final descCtrl = TextEditingController();
    final selectedMuscles = <String>{'Biceps', 'Triceps'};
    int weeks = 8;

    showDialog<void>(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setState) => AlertDialog(
          title: const Text('Create Custom Split Program'),
          content: SizedBox(
            width: 440,
            child: SingleChildScrollView(
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  TextField(controller: nameCtrl, decoration: const InputDecoration(labelText: 'Program Name')),
                  const SizedBox(height: 12),
                  TextField(controller: descCtrl, maxLines: 2, decoration: const InputDecoration(labelText: 'Focus Summary')),
                  const SizedBox(height: 12),
                  DropdownButtonFormField<int>(
                    initialValue: weeks,
                    decoration: const InputDecoration(labelText: 'Block Length'),
                    items: const [4, 6, 8, 12].map((w) => DropdownMenuItem(value: w, child: Text('\$w Weeks'))).toList(),
                    onChanged: (v) {
                      if (v != null) setState(() => weeks = v);
                    },
                  ),
                  const SizedBox(height: 14),
                  const Text('Target Muscle Focus:', style: TextStyle(fontSize: 12, color: AuricColors.inkMuted)),
                  const SizedBox(height: 8),
                  Wrap(
                    spacing: 6,
                    runSpacing: 6,
                    children: ExerciseCatalog.muscleGroups.map((m) {
                      final on = selectedMuscles.contains(m);
                      return FilterChip(
                        label: Text(m),
                        selected: on,
                        showCheckmark: false,
                        onSelected: (sel) => setState(() {
                          if (sel) {
                            selectedMuscles.add(m);
                          } else if (selectedMuscles.length > 1) {
                            selectedMuscles.remove(m);
                          }
                        }),
                      );
                    }).toList(),
                  ),
                ],
              ),
            ),
          ),
          actions: [
            TextButton(onPressed: () => Navigator.of(ctx).pop(), child: const Text('Cancel')),
            FilledButton(
              onPressed: () {
                if (nameCtrl.text.trim().isEmpty) return;
                widget.controller.createCustomProgram(
                  name: nameCtrl.text.trim(),
                  description: descCtrl.text.trim().isEmpty ? 'Custom multi-muscle periodized program.' : descCtrl.text.trim(),
                  weeks: weeks,
                  focusMuscles: selectedMuscles.toList(),
                );
                Navigator.of(ctx).pop();
              },
              child: const Text('Create Program'),
            ),
          ],
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final ctrl = widget.controller;
    final programs = ctrl.programs;
    final activeProg = programs.firstWhere(
      (p) => p.id == _selectedId,
      orElse: () => programs.first,
    );

    final muscleCounts = <String, int>{};
    for (final d in activeProg.days) {
      for (final m in d.targetMuscles) {
        muscleCounts[m] = (muscleCounts[m] ?? 0) + 1;
      }
    }

    return ListView(
      padding: const EdgeInsets.fromLTRB(24, 22, 24, 34),
      children: [
        AuricSectionHeader(
          title: 'Weekly Programs',
          subtitle: 'Curated Push/Pull/Legs, Upper/Lower, Arnold, and custom multi-muscle splits ready to deploy into your Daily Track.',
          trailing: FilledButton.icon(
            onPressed: () => _showCreateProgramDialog(context),
            icon: const Icon(Icons.add, size: 17),
            label: const Text('Build Custom Split'),
          ),
        ),
        const SizedBox(height: 18),
        SingleChildScrollView(
          scrollDirection: Axis.horizontal,
          child: Row(
            children: programs.map((p) {
              final selected = p.id == activeProg.id;
              return Padding(
                padding: const EdgeInsets.only(right: 12),
                child: InkWell(
                  borderRadius: BorderRadius.circular(12),
                  onTap: () => setState(() => _selectedId = p.id),
                  child: Container(
                    width: 248,
                    padding: const EdgeInsets.all(18),
                    decoration: BoxDecoration(
                      gradient: selected ? AuricGradients.goldTintedCard : null,
                      color: selected ? null : AuricColors.surface,
                      borderRadius: BorderRadius.circular(12),
                      border: Border.all(color: selected ? AuricColors.gold : AuricColors.border),
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text('\${p.weeks} weeks · \${p.days.length} training days', style: TextStyle(fontSize: 11, fontWeight: FontWeight.w600, color: selected ? AuricColors.goldInk : AuricColors.inkMuted)),
                        const SizedBox(height: 4),
                        Text(p.name, style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w700)),
                        const SizedBox(height: 4),
                        Text(p.level, style: const TextStyle(fontSize: 12, color: AuricColors.inkSecondary)),
                      ],
                    ),
                  ),
                ),
              );
            }).toList(),
          ),
        ),
        const SizedBox(height: 20),
        AuricSurfaceCard(
          goldAccent: true,
          padding: const EdgeInsets.all(22),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(activeProg.name, style: const TextStyle(fontSize: 22, fontWeight: FontWeight.w700, letterSpacing: -0.3)),
              const SizedBox(height: 6),
              Text(activeProg.description, style: const TextStyle(fontSize: 13, color: AuricColors.inkSecondary, height: 1.45)),
              const SizedBox(height: 16),
              const Text('Weekly Muscle Frequency Balance', style: TextStyle(fontSize: 12, fontWeight: FontWeight.w600, color: AuricColors.inkMuted)),
              const SizedBox(height: 10),
              Wrap(
                spacing: 14,
                runSpacing: 8,
                children: muscleCounts.entries.map((e) => Text(
                      '\${e.key}: \${e.value}× / wk',
                      style: const TextStyle(fontSize: 12.5, fontWeight: FontWeight.w600, color: AuricColors.goldInk, fontFeatures: [FontFeature.tabularFigures()]),
                    )).toList(),
              ),
            ],
          ),
        ),
        const SizedBox(height: 18),
        LayoutBuilder(
          builder: (context, c) {
            final cols = c.maxWidth >= 900 ? 2 : 1;
            final w = (c.maxWidth - (cols - 1) * 16) / cols;
            return Wrap(
              spacing: 16,
              runSpacing: 16,
              children: activeProg.days.map((day) => SizedBox(
                    width: w,
                    child: AuricSurfaceCard(
                      padding: const EdgeInsets.all(20),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Row(
                            children: [
                              Expanded(
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Text(day.targetMuscles.join(' · '), style: const TextStyle(fontSize: 11.5, fontWeight: FontWeight.w600, color: AuricColors.goldInk)),
                                    const SizedBox(height: 2),
                                    Text(day.title, style: const TextStyle(fontSize: 16.5, fontWeight: FontWeight.w700)),
                                  ],
                                ),
                              ),
                              Text('\${day.exerciseIds.length} lifts', style: const TextStyle(fontSize: 12, color: AuricColors.inkMuted, fontFeatures: [FontFeature.tabularFigures()])),
                            ],
                          ),
                          const SizedBox(height: 12),
                          ...day.exerciseIds.map((id) {
                            final item = ExerciseCatalog.byId(id);
                            if (item == null) return const SizedBox.shrink();
                            return Padding(
                              padding: const EdgeInsets.only(bottom: 6),
                              child: Row(
                                children: [
                                  Expanded(child: Text(item.name, style: const TextStyle(fontSize: 12.5, color: AuricColors.inkSecondary))),
                                  Text('\${item.defaultSets}×\${item.defaultReps}', style: const TextStyle(fontSize: 12, color: AuricColors.inkMuted, fontFeatures: [FontFeature.tabularFigures()])),
                                ],
                              ),
                            );
                          }),
                          const SizedBox(height: 12),
                          SizedBox(
                            width: double.infinity,
                            child: OutlinedButton(
                              onPressed: () {
                                ctrl.applyProgramDayToTrack(day);
                                widget.onOpenTrack();
                              },
                              child: Text('Deploy to \${ctrl.activeDay.dow} Track'),
                            ),
                          ),
                        ],
                      ),
                    ),
                  )).toList(),
            );
          },
        ),
      ],
    );
  }
}
`);

  /* ---------- 5. PRs & INTERACTIVE 1RM LAB ---------- */
  add('lib/screens/records_screen.dart', 'screens', 'dart', 'Strength PR podium, Big 3 total, interactive Epley 1RM calculator with percentage load table & circumference comparison', `
import 'package:flutter/material.dart';
import '../domain/fit_rules.dart';
import '../state/fitness_controller.dart';
import '../theme/auric_theme.dart';
import '../widgets/gold_widgets.dart';

class RecordsScreen extends StatefulWidget {
  const RecordsScreen({super.key, required this.controller});
  final FitnessController controller;

  @override
  State<RecordsScreen> createState() => _RecordsScreenState();
}

class _RecordsScreenState extends State<RecordsScreen> {
  double _weightKg = 80;
  int _reps = 6;

  @override
  Widget build(BuildContext context) {
    final active = widget.controller.activeTrainee;
    final bigThree = active.benchKg + active.squatKg + active.deadliftKg;
    final est1rm = FitRules.calculateEpley1rm(_weightKg, _reps);
    const pcts = [100, 95, 90, 85, 80, 75, 70, 65];

    return ListView(
      padding: const EdgeInsets.fromLTRB(24, 22, 24, 34),
      children: [
        AuricSectionHeader(
          title: 'PRs & 1RM Lab',
          subtitle: 'Verified athlete strength benchmarks, Big 3 total, and interactive Epley 1-Rep Max load prescription table.',
        ),
        const SizedBox(height: 18),
        AuricKpiStrip(
          items: [
            AuricKpiItem(label: 'Big 3 Total', value: '\${bigThree.toStringAsFixed(0)} kg', sub: active.name, highlightGold: true),
            AuricKpiItem(label: 'Squat PR', value: '\${active.squatKg} kg', sub: '\${(active.squatKg / (active.weightKg > 0 ? active.weightKg : 1)).toStringAsFixed(2)}× BW'),
            AuricKpiItem(label: 'Deadlift PR', value: '\${active.deadliftKg} kg', sub: '\${(active.deadliftKg / (active.weightKg > 0 ? active.weightKg : 1)).toStringAsFixed(2)}× BW'),
            AuricKpiItem(label: 'Bench PR', value: '\${active.benchKg} kg', sub: '5K pace \${active.run5k}'),
          ],
        ),
        const SizedBox(height: 18),
        LayoutBuilder(
          builder: (context, c) {
            final calcCard = AuricSurfaceCard(
              goldAccent: true,
              padding: const EdgeInsets.all(22),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text('Epley 1RM Calculator', style: TextStyle(fontSize: 18, fontWeight: FontWeight.w700)),
                  const SizedBox(height: 4),
                  const Text('Adjust working weight and reps to derive estimated max and training load zones.', style: TextStyle(fontSize: 12.5, color: AuricColors.inkMuted)),
                  const SizedBox(height: 18),
                  Center(
                    child: Column(
                      children: [
                        const Text('ESTIMATED 1-REP MAX', style: TextStyle(fontSize: 11, fontWeight: FontWeight.w600, letterSpacing: 1.5, color: AuricColors.goldInk)),
                        const SizedBox(height: 4),
                        Text(
                          '\${est1rm.toStringAsFixed(1)} kg',
                          style: const TextStyle(fontSize: 42, fontWeight: FontWeight.w800, color: AuricColors.goldBright, letterSpacing: -1, fontFeatures: [FontFeature.tabularFigures()]),
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(height: 18),
                  _sliderRow(
                    label: 'Working Weight',
                    valueLabel: '\${_weightKg.toStringAsFixed(1)} kg',
                    value: _weightKg,
                    min: 20,
                    max: 240,
                    divisions: 88,
                    onChanged: (v) => setState(() => _weightKg = (v / 2.5).round() * 2.5),
                  ),
                  const SizedBox(height: 10),
                  _sliderRow(
                    label: 'Completed Reps',
                    valueLabel: '\$_reps reps',
                    value: _reps.toDouble(),
                    min: 1,
                    max: 15,
                    divisions: 14,
                    onChanged: (v) => setState(() => _reps = v.round()),
                  ),
                  const SizedBox(height: 14),
                  const Divider(height: 1),
                  const SizedBox(height: 12),
                  Wrap(
                    spacing: 8,
                    runSpacing: 8,
                    children: [
                      _presetChip('Bench PR', active.benchKg, 1),
                      _presetChip('Squat PR', active.squatKg, 1),
                      _presetChip('Deadlift PR', active.deadliftKg, 1),
                      _presetChip('5×5 Volume', (active.squatKg * 0.8).roundToDouble(), 5),
                    ],
                  ),
                ],
              ),
            );

            final tableCard = AuricSurfaceCard(
              padding: const EdgeInsets.all(22),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text('Percentage Training Load Table', style: TextStyle(fontSize: 16, fontWeight: FontWeight.w700)),
                  const SizedBox(height: 4),
                  const Text('Prescribe intensity blocks straight from your calculated 1RM.', style: TextStyle(fontSize: 12.5, color: AuricColors.inkMuted)),
                  const SizedBox(height: 14),
                  ...pcts.map((p) {
                    final load = (est1rm * p / 100.0);
                    final zone = p >= 95
                        ? 'Peak / Singles'
                        : (p >= 85 ? 'Max Strength (3–5 reps)' : (p >= 75 ? 'Hypertrophy (6–10 reps)' : 'Volume / Speed (10–15 reps)'));
                    return Container(
                      padding: const EdgeInsets.symmetric(vertical: 10),
                      decoration: const BoxDecoration(border: Border(bottom: BorderSide(color: AuricColors.borderSubtle))),
                      child: Row(
                        children: [
                          SizedBox(
                            width: 54,
                            child: Text('\$p%', style: TextStyle(fontSize: 13.5, fontWeight: FontWeight.w700, color: p >= 90 ? AuricColors.goldBright : AuricColors.ink, fontFeatures: const [FontFeature.tabularFigures()])),
                          ),
                          Expanded(child: Text(zone, style: const TextStyle(fontSize: 12.5, color: AuricColors.inkSecondary))),
                          Text('\${load.toStringAsFixed(1)} kg', style: const TextStyle(fontSize: 13.5, fontWeight: FontWeight.w700, color: AuricColors.goldInk, fontFeatures: [FontFeature.tabularFigures()])),
                        ],
                      ),
                    );
                  }),
                ],
              ),
            );

            if (c.maxWidth >= 880) {
              return Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Expanded(child: calcCard),
                  const SizedBox(width: 18),
                  Expanded(child: tableCard),
                ],
              );
            }
            return Column(children: [calcCard, const SizedBox(height: 18), tableCard]);
          },
        ),
        const SizedBox(height: 18),
        AuricSurfaceCard(
          padding: const EdgeInsets.all(22),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Text('Roster Strength & Composition Comparison', style: TextStyle(fontSize: 16, fontWeight: FontWeight.w700)),
              const SizedBox(height: 14),
              SingleChildScrollView(
                scrollDirection: Axis.horizontal,
                child: DataTable(
                  headingRowHeight: 40,
                  headingRowColor: WidgetStateProperty.all(AuricColors.surfaceAlt),
                  columns: const [
                    DataColumn(label: Text('Athlete')),
                    DataColumn(label: Text('Weight')),
                    DataColumn(label: Text('Body Fat')),
                    DataColumn(label: Text('Bench')),
                    DataColumn(label: Text('Squat')),
                    DataColumn(label: Text('Deadlift')),
                    DataColumn(label: Text('Total')),
                    DataColumn(label: Text('Waist / Chest / Arm')),
                  ],
                  rows: widget.controller.trainees.map((t) {
                    final tot = t.benchKg + t.squatKg + t.deadliftKg;
                    return DataRow(cells: [
                      DataCell(Text(t.name, style: const TextStyle(fontWeight: FontWeight.w600))),
                      DataCell(Text('\${t.weightKg} kg', style: const TextStyle(fontFeatures: [FontFeature.tabularFigures()]))),
                      DataCell(Text('\${t.bodyFatPct}%', style: const TextStyle(fontFeatures: [FontFeature.tabularFigures()]))),
                      DataCell(Text('\${t.benchKg} kg', style: const TextStyle(fontFeatures: [FontFeature.tabularFigures()]))),
                      DataCell(Text('\${t.squatKg} kg', style: const TextStyle(fontFeatures: [FontFeature.tabularFigures()]))),
                      DataCell(Text('\${t.deadliftKg} kg', style: const TextStyle(fontFeatures: [FontFeature.tabularFigures()]))),
                      DataCell(Text('\${tot.toStringAsFixed(0)} kg', style: const TextStyle(fontWeight: FontWeight.w700, color: AuricColors.goldInk, fontFeatures: [FontFeature.tabularFigures()]))),
                      DataCell(Text('\${t.waistCm} / \${t.chestCm} / \${t.armCm} cm', style: const TextStyle(fontSize: 12, color: AuricColors.inkSecondary, fontFeatures: [FontFeature.tabularFigures()]))),
                    ]);
                  }).toList(),
                ),
              ),
            ],
          ),
        ),
      ],
    );
  }

  Widget _sliderRow({
    required String label,
    required String valueLabel,
    required double value,
    required double min,
    required double max,
    required int divisions,
    required ValueChanged<double> onChanged,
  }) =>
      Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Expanded(child: Text(label, style: const TextStyle(fontSize: 12.5, color: AuricColors.inkSecondary))),
              Text(valueLabel, style: const TextStyle(fontSize: 13.5, fontWeight: FontWeight.w700, color: AuricColors.goldInk, fontFeatures: [FontFeature.tabularFigures()])),
            ],
          ),
          Slider(
            value: value.clamp(min, max).toDouble(),
            min: min,
            max: max,
            divisions: divisions,
            activeColor: AuricColors.gold,
            inactiveColor: AuricColors.border,
            onChanged: onChanged,
          ),
        ],
      );

  Widget _presetChip(String label, double wt, int reps) => OutlinedButton(
        onPressed: () => setState(() {
          _weightKg = wt.clamp(20, 240).toDouble();
          _reps = reps.clamp(1, 15).toInt();
        }),
        child: Text(label),
      );
}
`);
}
