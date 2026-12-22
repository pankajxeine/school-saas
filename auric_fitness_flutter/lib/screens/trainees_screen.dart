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
    final activeDelta = '${active.weightDeltaKg > 0 ? "+" : ""}${active.weightDeltaKg.toStringAsFixed(1)} kg';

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
                        Text('Active Profile · Coach ${controller.coachName(active.coachId)}', style: const TextStyle(fontSize: 11.5, color: AuricColors.goldInk, fontWeight: FontWeight.w600)),
                        const SizedBox(height: 3),
                        Text(active.name, style: const TextStyle(fontSize: 24, fontWeight: FontWeight.w700, letterSpacing: -0.45)),
                        const SizedBox(height: 3),
                        Text('${active.goal} · ${active.phase}', style: const TextStyle(fontSize: 13, color: AuricColors.inkSecondary)),
                      ],
                    ),
                  ),
                ],
              ),
              Wrap(
                spacing: 24,
                runSpacing: 12,
                children: [
                  _spot('Weight', '${active.weightKg} kg'),
                  _spot('Block Delta', activeDelta, gold: true),
                  _spot('Bench PR', '${active.benchKg} kg'),
                  _spot('Squat PR', '${active.squatKg} kg'),
                  _spot('Deadlift PR', '${active.deadliftKg} kg'),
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
                final deltaTxt = '${tr.weightDeltaKg > 0 ? "+" : ""}${tr.weightDeltaKg.toStringAsFixed(1)} kg';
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
                                    '${tr.phase} · Coach ${controller.coachName(tr.coachId)}',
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
                              Expanded(child: _cell('Weight', '${tr.weightKg} kg', false)),
                              Expanded(child: _cell('Delta', deltaTxt, true)),
                              Expanded(child: _cell('Body Fat', '${tr.bodyFatPct}%', false)),
                              Expanded(child: _cell('Adherence', '${tr.adherencePct}%', false)),
                            ],
                          ),
                        ),
                        const SizedBox(height: 12),
                        Text(
                          'Bench ${tr.benchKg} kg  ·  Squat ${tr.squatKg} kg  ·  Deadlift ${tr.deadliftKg} kg  ·  5K ${tr.run5k}',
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
