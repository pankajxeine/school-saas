import 'package:flutter/material.dart';
import '../state/fitness_controller.dart';
import '../theme/auric_theme.dart';
import '../widgets/auric_dialogs.dart';
import '../widgets/gold_widgets.dart';

class TrainersScreen extends StatefulWidget {
  const TrainersScreen({super.key, required this.controller, required this.onOpenTrack});
  final FitnessController controller;
  final VoidCallback onOpenTrack;

  @override
  State<TrainersScreen> createState() => _TrainersScreenState();
}

class _TrainersScreenState extends State<TrainersScreen> {
  String _filter = 'All';
  static const _specs = ['All', 'Weight Training', 'HIIT', 'Nutrition', 'Cardio', 'Mobility'];

  @override
  Widget build(BuildContext context) {
    final ctrl = widget.controller;
    final list = ctrl.trainers.where((t) => _filter == 'All' || t.specialty == _filter).toList();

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
                Text('Trainer Portfolio', style: TextStyle(fontSize: 26, fontWeight: FontWeight.w800)),
                SizedBox(height: 4),
                Text('Certified performance coaches leading strength, HIIT, conditioning, mobility & nutrition.', style: TextStyle(color: AuricColors.inkSecondary, fontSize: 13.5)),
              ],
            ),
            FilledButton.icon(
              onPressed: () => AuricDialogs.showAddTrainer(context, ctrl),
              icon: const Icon(Icons.person_add_outlined, size: 18),
              label: const Text('Add Trainer'),
            ),
          ],
        ),
        const SizedBox(height: 16),
        Wrap(
          spacing: 8,
          runSpacing: 8,
          children: _specs.map((s) {
            return ChoiceChip(
              label: Text(s),
              selected: _filter == s,
              onSelected: (_) => setState(() => _filter = s),
            );
          }).toList(),
        ),
        const SizedBox(height: 16),
        if (list.isEmpty)
          Card(
            child: Padding(
              padding: const EdgeInsets.all(28),
              child: Text('No coaches listed under $_filter yet. Add a trainer or pick another specialty.', textAlign: TextAlign.center, style: const TextStyle(color: AuricColors.inkMuted)),
            ),
          )
        else
          LayoutBuilder(
            builder: (context, c) {
              final cols = c.maxWidth >= 980 ? 3 : (c.maxWidth >= 600 ? 2 : 1);
              final w = (c.maxWidth - (cols - 1) * 14) / cols;
              return Wrap(
                spacing: 14,
                runSpacing: 14,
                children: list.map((t) {
                  return SizedBox(
                    width: w,
                    child: Card(
                      child: Padding(
                        padding: const EdgeInsets.all(16),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Row(
                              children: [
                                AuricAvatarBadge(name: t.name, size: 52),
                                const SizedBox(width: 12),
                                Expanded(
                                  child: Column(
                                    crossAxisAlignment: CrossAxisAlignment.start,
                                    children: [
                                      Text('${t.specialty} · ${t.experienceYears} yrs', style: const TextStyle(fontSize: 11.5, color: AuricColors.goldInk, fontWeight: FontWeight.w600)),
                                      Text(t.name, style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w800)),
                                      Text(t.title, maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 12, color: AuricColors.inkMuted)),
                                    ],
                                  ),
                                ),
                              ],
                            ),
                            const SizedBox(height: 12),
                            Text(t.bio, maxLines: 3, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 12.5, color: AuricColors.inkSecondary, height: 1.4)),
                            const SizedBox(height: 12),
                            Row(
                              children: [
                                Expanded(child: _miniStat('Trainees', '${t.activeTrainees}')),
                                Expanded(child: _miniStat('Rating', '${t.rating.toStringAsFixed(1)} ★')),
                              ],
                            ),
                            const SizedBox(height: 10),
                            Text(t.certifications.join(' · '), style: const TextStyle(fontSize: 11, color: AuricColors.inkMuted)),
                            const SizedBox(height: 12),
                            Row(
                              children: [
                                Expanded(
                                  child: FilledButton(
                                    onPressed: () => AuricDialogs.showTrainerDetail(context, ctrl, t, widget.onOpenTrack),
                                    child: const Text('Inspect Coach'),
                                  ),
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

  Widget _miniStat(String label, String val) => Container(
        margin: const EdgeInsets.only(right: 6),
        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 7),
        decoration: BoxDecoration(
          color: AuricColors.surfaceAlt,
          borderRadius: BorderRadius.circular(7),
          border: Border.all(color: AuricColors.borderSubtle),
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(label.toUpperCase(), style: const TextStyle(fontSize: 9.5, color: AuricColors.inkMuted, letterSpacing: 0.7)),
            Text(val, style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w800, color: AuricColors.ink, fontFeatures: [FontFeature.tabularFigures()])),
          ],
        ),
      );
}
