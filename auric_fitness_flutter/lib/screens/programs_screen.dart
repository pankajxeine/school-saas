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
                    items: const [4, 6, 8, 12].map((w) => DropdownMenuItem(value: w, child: Text('$w Weeks'))).toList(),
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
                        Text('${p.weeks} weeks · ${p.days.length} training days', style: TextStyle(fontSize: 11, fontWeight: FontWeight.w600, color: selected ? AuricColors.goldInk : AuricColors.inkMuted)),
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
                      '${e.key}: ${e.value}× / wk',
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
                              Text('${day.exerciseIds.length} lifts', style: const TextStyle(fontSize: 12, color: AuricColors.inkMuted, fontFeatures: [FontFeature.tabularFigures()])),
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
                                  Text('${item.defaultSets}×${item.defaultReps}', style: const TextStyle(fontSize: 12, color: AuricColors.inkMuted, fontFeatures: [FontFeature.tabularFigures()])),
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
                              child: Text('Deploy to ${ctrl.activeDay.dow} Track'),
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
