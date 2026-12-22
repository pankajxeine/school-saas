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
            AuricKpiItem(label: 'Session Focus', value: day.modality, sub: dayMuscles.isEmpty ? 'Coach ${controller.coachName(day.coachId)}' : dayMuscles.take(3).join(' · ')),
            AuricKpiItem(label: 'Completion', value: '${sum.completionPct}%', sub: '${sum.doneSets} / ${sum.totalSets} sets checked', highlightGold: true),
            AuricKpiItem(label: 'Volume Logged', value: '${sum.doneVolumeKg} kg', sub: 'Planned ${sum.totalVolumeKg} kg'),
            AuricKpiItem(label: 'Exercises', value: '${day.exercises.length}', sub: 'Target ${day.targetMin} min'),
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
                              SnackBar(content: Text('Loaded "${combo.name}" for ${day.dow}.')),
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
                        '${isTrainer ? "Trainer Prescription Cue" : "Coach Guidance"}: ${day.trainerCue}',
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
                  child: Text('Sign-off note: ${day.feedback}', style: const TextStyle(fontSize: 12.5, color: AuricColors.ok)),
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
                            : 'No exercises match ${selectedMuscles.join(" + ")} on this day.',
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
                                    '${ex.primaryMuscle}${ex.secondaryMuscles.isNotEmpty ? " · " + ex.secondaryMuscles.join(", ") : ""}  ·  ${ex.equipment}',
                                    style: const TextStyle(fontSize: 11.5, fontWeight: FontWeight.w600, color: AuricColors.goldInk),
                                  ),
                                  const SizedBox(height: 3),
                                  Text(ex.name, style: const TextStyle(fontSize: 16.5, fontWeight: FontWeight.w700)),
                                  const SizedBox(height: 2),
                                  Text(
                                    'Tempo ${ex.tempo}  ·  Rest ${ex.restSec}s  ·  ${ex.cue}',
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
                                        SnackBar(content: Text('Swapped to ${alt.name}.')),
                                      );
                                    },
                                    itemBuilder: (_) => alts
                                        .map((alt) => PopupMenuItem<ExerciseCatalogItem>(
                                              value: alt,
                                              child: Column(
                                                crossAxisAlignment: CrossAxisAlignment.start,
                                                children: [
                                                  Text(alt.name, style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w600)),
                                                  Text('${alt.equipment} · ${alt.primaryMuscle} · ${alt.defaultSets}×${alt.defaultReps}', style: const TextStyle(fontSize: 11, color: AuricColors.inkMuted)),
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
                                          Text('Swap (${alts.length})', style: const TextStyle(fontSize: 11.5, fontWeight: FontWeight.w700, color: AuricColors.goldBright)),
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
                            Text('${ex.sets.where((s) => s.done).length}/${ex.sets.length} sets logged', style: const TextStyle(fontSize: 11.5, fontWeight: FontWeight.w600, color: AuricColors.goldInk, fontFeatures: [FontFeature.tabularFigures()])),
                            Text('Volume: $exVol kg', style: const TextStyle(fontSize: 11.5, color: AuricColors.inkSecondary, fontFeatures: [FontFeature.tabularFigures()])),
                            Text('Est. 1RM: ${est1rm.toStringAsFixed(1)} kg', style: const TextStyle(fontSize: 11.5, color: AuricColors.inkSecondary, fontFeatures: [FontFeature.tabularFigures()])),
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
                                      'Set ${s.setNo}',
                                      style: TextStyle(
                                        fontWeight: FontWeight.w700,
                                        color: s.done ? AuricColors.ok : AuricColors.ink,
                                      ),
                                    ),
                                  ),
                                  _stepper(
                                    valueText: '${s.weightKg.toStringAsFixed(1)} kg',
                                    onMinus: () => controller.adjustSet(ex.id, s.setNo, weightDelta: -2.5),
                                    onPlus: () => controller.adjustSet(ex.id, s.setNo, weightDelta: 2.5),
                                  ),
                                  _stepper(
                                    valueText: '${s.reps} reps',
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
