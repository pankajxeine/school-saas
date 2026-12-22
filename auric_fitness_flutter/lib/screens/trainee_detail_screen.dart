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
    final deltaTxt = '${trainee.weightDeltaKg > 0 ? "+" : ""}${trainee.weightDeltaKg.toStringAsFixed(1)} kg';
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
                          '${trainee.phase}  ·  Coach ${controller.coachName(trainee.coachId)}',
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
                  valueText: '${trainee.adherencePct}%',
                  targetText: '${trainee.streakDays}d streak',
                  percent: trainee.adherencePct,
                ),
              ),
            ],
          ),
        ),
        const SizedBox(height: 18),
        AuricKpiStrip(
          items: [
            AuricKpiItem(label: 'Body Weight', value: '${trainee.weightKg} kg', sub: 'Block delta $deltaTxt'),
            AuricKpiItem(label: 'Body Fat', value: '${trainee.bodyFatPct}%', sub: 'Measured composition'),
            AuricKpiItem(label: 'Big 3 Total', value: '${bigThree.toStringAsFixed(0)} kg', sub: 'Bench · Squat · Deadlift', highlightGold: true),
            AuricKpiItem(label: '5K Benchmark', value: trainee.run5k, sub: '${trainee.streakDays}-day consistency streak'),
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
                      Text('Est. Bench 1RM ${estBench1rm.toStringAsFixed(1)} kg', style: const TextStyle(fontSize: 11.5, color: AuricColors.goldInk, fontFeatures: [FontFeature.tabularFigures()])),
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
                  _row('Chest', '${trainee.chestCm} cm'),
                  _row('Waist', '${trainee.waistCm} cm'),
                  _row('Hip', '${trainee.hipCm} cm'),
                  _row('Arm', '${trainee.armCm} cm'),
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
              Text('${kg.toStringAsFixed(1)} kg', style: const TextStyle(fontSize: 13.5, fontWeight: FontWeight.w700, color: AuricColors.goldBright, fontFeatures: [FontFeature.tabularFigures()])),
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
