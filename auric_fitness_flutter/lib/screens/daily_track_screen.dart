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
            AuricKpiItem(label: 'Session Focus', value: day.modality, sub: 'Coach ${controller.coachName(day.coachId)}'),
            AuricKpiItem(label: 'Completion', value: '${sum.completionPct}%', sub: '${sum.doneSets} / ${sum.totalSets} sets checked', highlightGold: true),
            AuricKpiItem(label: 'Completed Volume', value: '${sum.doneVolumeKg} kg', sub: 'Planned ${sum.totalVolumeKg} kg'),
            AuricKpiItem(label: 'Status', value: day.completed ? 'Signed Off' : 'In Progress', sub: 'Target ${day.targetMin} min'),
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
                        Text('${isTrainer ? "Trainer Cue" : "Coach Note"}: ${day.trainerCue}', style: const TextStyle(fontSize: 12.5, color: AuricColors.inkSecondary)),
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
                    child: Text('Sign-off Feedback: ${day.feedback}', style: const TextStyle(fontSize: 12.5, color: AuricColors.ok)),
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
                              Text('Tempo ${ex.tempo} · Rest ${ex.restSec}s', style: const TextStyle(fontSize: 11.5, color: AuricColors.inkMuted)),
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
                                      Text('Set ${s.setNo}', style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 13)),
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
                                      Text('${s.weightKg.toStringAsFixed(1)} kg', style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w700, fontFeatures: [FontFeature.tabularFigures()])),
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
                                      Text('${s.reps} reps', style: const TextStyle(fontSize: 13, fontFeatures: [FontFeature.tabularFigures()])),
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
