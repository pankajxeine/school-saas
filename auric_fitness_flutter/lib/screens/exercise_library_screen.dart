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
        final hay = '${e.name} ${e.primaryMuscle} ${e.secondaryMuscles.join(" ")} ${e.equipment}'.toLowerCase();
        if (!hay.contains(q)) return false;
      }
      return true;
    }).toList();

    return ListView(
      padding: const EdgeInsets.fromLTRB(24, 22, 24, 34),
      children: [
        AuricSectionHeader(
          title: 'Exercise Library',
          subtitle: 'Filter by multiple muscle groups (e.g. Biceps + Triceps, Back + Biceps), explore alternatives, and send directly to today\'s track.',
          trailing: FilledButton.icon(
            onPressed: widget.onOpenTrack,
            icon: const Icon(Icons.calendar_today_outlined, size: 16),
            label: const Text('Open Daily Track'),
          ),
        ),
        const SizedBox(height: 18),
        const Text('Multi-Muscle Split Combos', style: TextStyle(fontSize: 15, fontWeight: FontWeight.w700, color: AuricColors.ink)),
        const SizedBox(height: 4),
        const Text('Load a curated multi-muscle session into today\'s workout track in one tap.', style: TextStyle(fontSize: 12.5, color: AuricColors.inkMuted)),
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
                          Text('${combo.exerciseIds.length} lifts · ${combo.targetMin}m', style: const TextStyle(fontSize: 11.5, color: AuricColors.inkMuted, fontFeatures: [FontFeature.tabularFigures()])),
                          const Spacer(),
                          OutlinedButton(
                            onPressed: () {
                              ctrl.applySplitCombo(combo, replaceDay: true);
                              ScaffoldMessenger.of(context).showSnackBar(
                                SnackBar(content: Text('Loaded "${combo.name}" into ${ctrl.activeDay.dow} track.')),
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
                    items: ExerciseCatalog.equipmentTypes.map((e) => DropdownMenuItem(value: e, child: Text('Gear: $e', style: const TextStyle(fontSize: 12.5)))).toList(),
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
            Text('${filtered.length} exercises matched', style: const TextStyle(fontSize: 13.5, fontWeight: FontWeight.w700, color: AuricColors.ink)),
            if (_selectedMuscles.isNotEmpty)
              Text('  ·  ${_selectedMuscles.join(" + ")}', style: const TextStyle(fontSize: 12.5, color: AuricColors.goldInk)),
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
                                    '${ex.primaryMuscle}${ex.secondaryMuscles.isNotEmpty ? " · " + ex.secondaryMuscles.join(", ") : ""}',
                                    style: const TextStyle(fontSize: 11.5, fontWeight: FontWeight.w600, color: AuricColors.goldInk),
                                  ),
                                  const SizedBox(height: 3),
                                  Text(ex.name, style: const TextStyle(fontSize: 16.5, fontWeight: FontWeight.w700)),
                                ],
                              ),
                            ),
                            Text(
                              '${ex.equipment} · ${ex.mechanics}',
                              style: const TextStyle(fontSize: 11.5, color: AuricColors.inkMuted),
                            ),
                          ],
                        ),
                        const SizedBox(height: 8),
                        Text(ex.cue, style: const TextStyle(fontSize: 12.5, color: AuricColors.inkSecondary, height: 1.45)),
                        const SizedBox(height: 12),
                        Text(
                          '${ex.defaultSets} sets × ${ex.defaultReps} reps  ·  ${ex.defaultWeightKg} kg  ·  Tempo ${ex.tempo}  ·  Rest ${ex.restSec}s',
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
                                  SnackBar(content: Text('Added ${ex.name} to ${ctrl.activeDay.dow} track.')),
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
                                label: Text('Alternatives (${alts.length})'),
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
                                          Text('${alt.equipment} · ${alt.primaryMuscle} · ${alt.defaultSets}×${alt.defaultReps}', style: const TextStyle(fontSize: 11, color: AuricColors.inkMuted)),
                                        ],
                                      ),
                                    ),
                                    TextButton(
                                      onPressed: () {
                                        ctrl.addExerciseFromCatalog(alt);
                                        ScaffoldMessenger.of(context).showSnackBar(
                                          SnackBar(content: Text('Added alternative ${alt.name} to ${ctrl.activeDay.dow} track.')),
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
