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
                          '${trainer.specialty}  ·  ${trainer.experienceYears} years experience',
                          style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w600, color: AuricColors.goldInk, letterSpacing: 0.4),
                        ),
                        const SizedBox(height: 5),
                        Text(
                          trainer.name,
                          style: const TextStyle(fontSize: 30, fontWeight: FontWeight.w700, letterSpacing: -0.6, color: AuricColors.ink),
                        ),
                        const SizedBox(height: 4),
                        Text(
                          '${trainer.title}  ·  ${trainer.availability}',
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
            AuricKpiItem(label: 'Studio Rating', value: '${trainer.rating.toStringAsFixed(1)} / 5.0', sub: 'Verified client reviews', highlightGold: true),
            AuricKpiItem(label: 'Active Roster', value: '${assigned.length} athletes', sub: '${trainer.activeTrainees} total assigned'),
            AuricKpiItem(label: 'Programs Led', value: '${trainer.programs.length}', sub: 'Active block templates'),
            AuricKpiItem(label: 'Logged Sessions', value: '${recentSessions.length}', sub: 'Recent studio blocks'),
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
                  Text('Assigned Athletes (${assigned.length})', style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w700)),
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
                                      Text('${tr.phase} · ${tr.goal}', maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 12, color: AuricColors.inkMuted)),
                                    ],
                                  ),
                                ),
                                Column(
                                  crossAxisAlignment: CrossAxisAlignment.end,
                                  children: [
                                    Text('${tr.adherencePct}%', style: const TextStyle(fontSize: 13.5, fontWeight: FontWeight.w700, color: AuricColors.goldInk, fontFeatures: [FontFeature.tabularFigures()])),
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
                                    Text('${w.date} · ${w.modality}', style: const TextStyle(fontSize: 11.5, color: AuricColors.inkMuted)),
                                  ],
                                ),
                              ),
                              Text('${w.durationMin} min · ${w.calories} kcal', style: const TextStyle(fontSize: 12, color: AuricColors.inkSecondary, fontFeatures: [FontFeature.tabularFigures()])),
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
