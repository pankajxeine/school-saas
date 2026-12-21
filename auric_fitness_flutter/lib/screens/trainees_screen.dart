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
                final deltaTxt = '${tr.weightDeltaKg > 0 ? "+" : ""}${tr.weightDeltaKg.toStringAsFixed(1)} kg';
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
                                    Text('${tr.phase} · Coach ${controller.coachName(tr.coachId)}', style: const TextStyle(fontSize: 11.5, color: AuricColors.inkMuted)),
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
                              Expanded(child: _cell('Weight', '${tr.weightKg} kg', false)),
                              Expanded(child: _cell('Delta', deltaTxt, true)),
                              Expanded(child: _cell('Body Fat', '${tr.bodyFatPct}%', false)),
                              Expanded(child: _cell('Adherence', '${tr.adherencePct}%', false)),
                            ],
                          ),
                          const SizedBox(height: 12),
                          Text(
                            'PRs: Bench ${tr.benchKg}kg · Squat ${tr.squatKg}kg · Deadlift ${tr.deadliftKg}kg · 5K ${tr.run5k}',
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
