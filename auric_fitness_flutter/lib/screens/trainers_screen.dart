import 'package:flutter/material.dart';
import '../models/fitness_models.dart';
import '../state/fitness_controller.dart';
import '../theme/auric_theme.dart';
import '../widgets/auric_dialogs.dart';
import '../widgets/gold_widgets.dart';

class TrainersScreen extends StatefulWidget {
  const TrainersScreen({
    super.key,
    required this.controller,
    required this.onOpenTrack,
    required this.onInspectTrainer,
  });
  final FitnessController controller;
  final VoidCallback onOpenTrack;
  final ValueChanged<TrainerProfile> onInspectTrainer;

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
      padding: const EdgeInsets.fromLTRB(24, 22, 24, 30),
      children: [
        AuricSectionHeader(
          title: 'Coaching Faculty',
          subtitle: 'Certified performance specialists leading strength, HIIT conditioning, mobility, and precision nutrition.',
          trailing: FilledButton.icon(
            onPressed: () => AuricDialogs.showAddTrainer(context, ctrl),
            icon: const Icon(Icons.person_add_outlined, size: 17),
            label: const Text('Add Trainer'),
          ),
        ),
        const SizedBox(height: 16),
        AuricUnderlineTabs(
          items: _specs,
          selected: _filter,
          onSelected: (s) => setState(() => _filter = s),
        ),
        const SizedBox(height: 20),
        if (list.isEmpty)
          AuricSurfaceCard(
            padding: const EdgeInsets.all(32),
            child: Column(
              children: [
                Text('No coaches assigned to $_filter yet.', style: const TextStyle(fontSize: 14.5, fontWeight: FontWeight.w600)),
                const SizedBox(height: 6),
                const Text('Add a specialist or choose another discipline above.', style: TextStyle(color: AuricColors.inkMuted, fontSize: 13)),
              ],
            ),
          )
        else
          LayoutBuilder(
            builder: (context, c) {
              final cols = c.maxWidth >= 980 ? 3 : (c.maxWidth >= 600 ? 2 : 1);
              final w = (c.maxWidth - (cols - 1) * 16) / cols;
              return Wrap(
                spacing: 16,
                runSpacing: 16,
                children: list.map((t) {
                  return SizedBox(
                    width: w,
                    child: AuricSurfaceCard(
                      goldAccent: t.id == 'co-marcus',
                      padding: const EdgeInsets.all(20),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Row(
                            children: [
                              AuricAvatarBadge(
                                name: t.name,
                                size: 64,
                                photoAsset: AuricAssets.portraitForTrainer(t.id),
                              ),
                              const SizedBox(width: 14),
                              Expanded(
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Text(
                                      '${t.specialty} · ${t.experienceYears} yrs',
                                      style: const TextStyle(fontSize: 11.5, color: AuricColors.goldInk, fontWeight: FontWeight.w600),
                                    ),
                                    const SizedBox(height: 3),
                                    Text(
                                      t.name,
                                      maxLines: 1,
                                      overflow: TextOverflow.ellipsis,
                                      style: const TextStyle(fontSize: 19, fontWeight: FontWeight.w700, letterSpacing: -0.3),
                                    ),
                                    const SizedBox(height: 2),
                                    Text(
                                      t.title,
                                      maxLines: 1,
                                      overflow: TextOverflow.ellipsis,
                                      style: const TextStyle(fontSize: 12, color: AuricColors.inkMuted),
                                    ),
                                  ],
                                ),
                              ),
                            ],
                          ),
                          const SizedBox(height: 16),
                          Text(
                            t.bio,
                            maxLines: 3,
                            overflow: TextOverflow.ellipsis,
                            style: const TextStyle(fontSize: 13, color: AuricColors.inkSecondary, height: 1.5),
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
                                Expanded(child: _stat('Roster', '${t.activeTrainees} athletes')),
                                Container(width: 1, height: 28, color: AuricColors.borderSubtle),
                                const SizedBox(width: 14),
                                Expanded(child: _stat('Rating', '${t.rating.toStringAsFixed(1)} / 5.0', gold: true)),
                              ],
                            ),
                          ),
                          const SizedBox(height: 12),
                          Text(
                            t.certifications.join(' · '),
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: const TextStyle(fontSize: 11.5, color: AuricColors.inkMuted),
                          ),
                          const SizedBox(height: 16),
                          SizedBox(
                            width: double.infinity,
                            child: FilledButton(
                              onPressed: () => widget.onInspectTrainer(t),
                              child: const Text('Inspect Coach Portfolio'),
                            ),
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

  Widget _stat(String label, String val, {bool gold = false}) => Column(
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
