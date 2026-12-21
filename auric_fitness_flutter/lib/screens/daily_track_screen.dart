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
      padding: const EdgeInsets.fromLTRB(24, 22, 24, 30),
      children: [
        AuricSectionHeader(
          title: 'Daily Workout Track',
          subtitle: 'Coach-prescribed schedule with set completion toggles, progressive load steppers, and daily volume sign-off.',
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
              FilledButton.icon(
                onPressed: () => AuricDialogs.showAddExercise(context, controller),
                icon: const Icon(Icons.add, size: 17),
                label: const Text('Add Exercise'),
              ),
            ],
          ),
        ),
        const SizedBox(height: 18),
        SingleChildScrollView(
          scrollDirection: Axis.horizontal,
          child: Row(
            children: List.generate(controller.dailyTracks.length, (idx) {
              final d = controller.dailyTracks[idx];
              final active = idx == controller.activeDayIndex;
              return Padding(
                padding: const EdgeInsets.only(right: 10),
                child: InkWell(
                  borderRadius: BorderRadius.circular(12),
                  onTap: () => controller.setActiveDay(idx),
                  child: AnimatedContainer(
                    duration: const Duration(milliseconds: 160),
                    width: 88,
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
                        const SizedBox(height: 3),
                        Text(
                          d.completed ? 'Done' : d.tag,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: TextStyle(fontSize: 10.5, fontWeight: FontWeight.w600, color: d.completed ? AuricColors.ok : AuricColors.inkSecondary),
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
            AuricKpiItem(label: 'Session Focus', value: day.modality, sub: 'Coach ${controller.coachName(day.coachId)}'),
            AuricKpiItem(label: 'Completion', value: '${sum.completionPct}%', sub: '${sum.doneSets} / ${sum.totalSets} sets checked', highlightGold: true),
            AuricKpiItem(label: 'Volume Logged', value: '${sum.doneVolumeKg} kg', sub: 'Planned ${sum.totalVolumeKg} kg'),
            AuricKpiItem(label: 'Status', value: day.completed ? 'Signed Off' : 'Active', sub: 'Target ${day.targetMin} min'),
          ],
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
              ...day.exercises.map((ex) => Container(
                    margin: const EdgeInsets.only(bottom: 16),
                    padding: const EdgeInsets.all(16),
                    decoration: BoxDecoration(
                      color: AuricColors.surfaceAlt.withValues(alpha: 0.6),
                      borderRadius: BorderRadius.circular(12),
                      border: Border.all(color: AuricColors.borderSubtle),
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          children: [
                            Expanded(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text(ex.name, style: const TextStyle(fontSize: 15.5, fontWeight: FontWeight.w700)),
                                  const SizedBox(height: 2),
                                  Text(
                                    'Tempo ${ex.tempo}  ·  Rest ${ex.restSec}s  ·  ${ex.cue}',
                                    style: const TextStyle(fontSize: 12, color: AuricColors.inkMuted),
                                  ),
                                ],
                              ),
                            ),
                            Text(
                              '${ex.sets.where((s) => s.done).length}/${ex.sets.length} done',
                              style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w600, color: AuricColors.goldInk, fontFeatures: [FontFeature.tabularFigures()]),
                            ),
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
                      ],
                    ),
                  )),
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
