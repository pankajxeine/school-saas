import 'package:flutter/material.dart';
import '../domain/fit_rules.dart';
import '../state/fitness_controller.dart';
import '../theme/auric_theme.dart';
import '../widgets/gold_widgets.dart';

class RecordsScreen extends StatefulWidget {
  const RecordsScreen({super.key, required this.controller});
  final FitnessController controller;

  @override
  State<RecordsScreen> createState() => _RecordsScreenState();
}

class _RecordsScreenState extends State<RecordsScreen> {
  double _weightKg = 80;
  int _reps = 6;

  @override
  Widget build(BuildContext context) {
    final active = widget.controller.activeTrainee;
    final bigThree = active.benchKg + active.squatKg + active.deadliftKg;
    final est1rm = FitRules.calculateEpley1rm(_weightKg, _reps);
    const pcts = [100, 95, 90, 85, 80, 75, 70, 65];

    return ListView(
      padding: const EdgeInsets.fromLTRB(24, 22, 24, 34),
      children: [
        AuricSectionHeader(
          title: 'PRs & 1RM Lab',
          subtitle: 'Verified athlete strength benchmarks, Big 3 total, and interactive Epley 1-Rep Max load prescription table.',
        ),
        const SizedBox(height: 18),
        AuricKpiStrip(
          items: [
            AuricKpiItem(label: 'Big 3 Total', value: '${bigThree.toStringAsFixed(0)} kg', sub: active.name, highlightGold: true),
            AuricKpiItem(label: 'Squat PR', value: '${active.squatKg} kg', sub: '${(active.squatKg / (active.weightKg > 0 ? active.weightKg : 1)).toStringAsFixed(2)}× BW'),
            AuricKpiItem(label: 'Deadlift PR', value: '${active.deadliftKg} kg', sub: '${(active.deadliftKg / (active.weightKg > 0 ? active.weightKg : 1)).toStringAsFixed(2)}× BW'),
            AuricKpiItem(label: 'Bench PR', value: '${active.benchKg} kg', sub: '5K pace ${active.run5k}'),
          ],
        ),
        const SizedBox(height: 18),
        LayoutBuilder(
          builder: (context, c) {
            final calcCard = AuricSurfaceCard(
              goldAccent: true,
              padding: const EdgeInsets.all(22),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text('Epley 1RM Calculator', style: TextStyle(fontSize: 18, fontWeight: FontWeight.w700)),
                  const SizedBox(height: 4),
                  const Text('Adjust working weight and reps to derive estimated max and training load zones.', style: TextStyle(fontSize: 12.5, color: AuricColors.inkMuted)),
                  const SizedBox(height: 18),
                  Center(
                    child: Column(
                      children: [
                        const Text('ESTIMATED 1-REP MAX', style: TextStyle(fontSize: 11, fontWeight: FontWeight.w600, letterSpacing: 1.5, color: AuricColors.goldInk)),
                        const SizedBox(height: 4),
                        Text(
                          '${est1rm.toStringAsFixed(1)} kg',
                          style: const TextStyle(fontSize: 42, fontWeight: FontWeight.w800, color: AuricColors.goldBright, letterSpacing: -1, fontFeatures: [FontFeature.tabularFigures()]),
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(height: 18),
                  _sliderRow(
                    label: 'Working Weight',
                    valueLabel: '${_weightKg.toStringAsFixed(1)} kg',
                    value: _weightKg,
                    min: 20,
                    max: 240,
                    divisions: 88,
                    onChanged: (v) => setState(() => _weightKg = (v / 2.5).round() * 2.5),
                  ),
                  const SizedBox(height: 10),
                  _sliderRow(
                    label: 'Completed Reps',
                    valueLabel: '$_reps reps',
                    value: _reps.toDouble(),
                    min: 1,
                    max: 15,
                    divisions: 14,
                    onChanged: (v) => setState(() => _reps = v.round()),
                  ),
                  const SizedBox(height: 14),
                  const Divider(height: 1),
                  const SizedBox(height: 12),
                  Wrap(
                    spacing: 8,
                    runSpacing: 8,
                    children: [
                      _presetChip('Bench PR', active.benchKg, 1),
                      _presetChip('Squat PR', active.squatKg, 1),
                      _presetChip('Deadlift PR', active.deadliftKg, 1),
                      _presetChip('5×5 Volume', (active.squatKg * 0.8).roundToDouble(), 5),
                    ],
                  ),
                ],
              ),
            );

            final tableCard = AuricSurfaceCard(
              padding: const EdgeInsets.all(22),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text('Percentage Training Load Table', style: TextStyle(fontSize: 16, fontWeight: FontWeight.w700)),
                  const SizedBox(height: 4),
                  const Text('Prescribe intensity blocks straight from your calculated 1RM.', style: TextStyle(fontSize: 12.5, color: AuricColors.inkMuted)),
                  const SizedBox(height: 14),
                  ...pcts.map((p) {
                    final load = (est1rm * p / 100.0);
                    final zone = p >= 95
                        ? 'Peak / Singles'
                        : (p >= 85 ? 'Max Strength (3–5 reps)' : (p >= 75 ? 'Hypertrophy (6–10 reps)' : 'Volume / Speed (10–15 reps)'));
                    return Container(
                      padding: const EdgeInsets.symmetric(vertical: 10),
                      decoration: const BoxDecoration(border: Border(bottom: BorderSide(color: AuricColors.borderSubtle))),
                      child: Row(
                        children: [
                          SizedBox(
                            width: 54,
                            child: Text('$p%', style: TextStyle(fontSize: 13.5, fontWeight: FontWeight.w700, color: p >= 90 ? AuricColors.goldBright : AuricColors.ink, fontFeatures: const [FontFeature.tabularFigures()])),
                          ),
                          Expanded(child: Text(zone, style: const TextStyle(fontSize: 12.5, color: AuricColors.inkSecondary))),
                          Text('${load.toStringAsFixed(1)} kg', style: const TextStyle(fontSize: 13.5, fontWeight: FontWeight.w700, color: AuricColors.goldInk, fontFeatures: [FontFeature.tabularFigures()])),
                        ],
                      ),
                    );
                  }),
                ],
              ),
            );

            if (c.maxWidth >= 880) {
              return Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Expanded(child: calcCard),
                  const SizedBox(width: 18),
                  Expanded(child: tableCard),
                ],
              );
            }
            return Column(children: [calcCard, const SizedBox(height: 18), tableCard]);
          },
        ),
        const SizedBox(height: 18),
        AuricSurfaceCard(
          padding: const EdgeInsets.all(22),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Text('Roster Strength & Composition Comparison', style: TextStyle(fontSize: 16, fontWeight: FontWeight.w700)),
              const SizedBox(height: 14),
              SingleChildScrollView(
                scrollDirection: Axis.horizontal,
                child: DataTable(
                  headingRowHeight: 40,
                  headingRowColor: WidgetStateProperty.all(AuricColors.surfaceAlt),
                  columns: const [
                    DataColumn(label: Text('Athlete')),
                    DataColumn(label: Text('Weight')),
                    DataColumn(label: Text('Body Fat')),
                    DataColumn(label: Text('Bench')),
                    DataColumn(label: Text('Squat')),
                    DataColumn(label: Text('Deadlift')),
                    DataColumn(label: Text('Total')),
                    DataColumn(label: Text('Waist / Chest / Arm')),
                  ],
                  rows: widget.controller.trainees.map((t) {
                    final tot = t.benchKg + t.squatKg + t.deadliftKg;
                    return DataRow(cells: [
                      DataCell(Text(t.name, style: const TextStyle(fontWeight: FontWeight.w600))),
                      DataCell(Text('${t.weightKg} kg', style: const TextStyle(fontFeatures: [FontFeature.tabularFigures()]))),
                      DataCell(Text('${t.bodyFatPct}%', style: const TextStyle(fontFeatures: [FontFeature.tabularFigures()]))),
                      DataCell(Text('${t.benchKg} kg', style: const TextStyle(fontFeatures: [FontFeature.tabularFigures()]))),
                      DataCell(Text('${t.squatKg} kg', style: const TextStyle(fontFeatures: [FontFeature.tabularFigures()]))),
                      DataCell(Text('${t.deadliftKg} kg', style: const TextStyle(fontFeatures: [FontFeature.tabularFigures()]))),
                      DataCell(Text('${tot.toStringAsFixed(0)} kg', style: const TextStyle(fontWeight: FontWeight.w700, color: AuricColors.goldInk, fontFeatures: [FontFeature.tabularFigures()]))),
                      DataCell(Text('${t.waistCm} / ${t.chestCm} / ${t.armCm} cm', style: const TextStyle(fontSize: 12, color: AuricColors.inkSecondary, fontFeatures: [FontFeature.tabularFigures()]))),
                    ]);
                  }).toList(),
                ),
              ),
            ],
          ),
        ),
      ],
    );
  }

  Widget _sliderRow({
    required String label,
    required String valueLabel,
    required double value,
    required double min,
    required double max,
    required int divisions,
    required ValueChanged<double> onChanged,
  }) =>
      Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Expanded(child: Text(label, style: const TextStyle(fontSize: 12.5, color: AuricColors.inkSecondary))),
              Text(valueLabel, style: const TextStyle(fontSize: 13.5, fontWeight: FontWeight.w700, color: AuricColors.goldInk, fontFeatures: [FontFeature.tabularFigures()])),
            ],
          ),
          Slider(
            value: value.clamp(min, max).toDouble(),
            min: min,
            max: max,
            divisions: divisions,
            activeColor: AuricColors.gold,
            inactiveColor: AuricColors.border,
            onChanged: onChanged,
          ),
        ],
      );

  Widget _presetChip(String label, double wt, int reps) => OutlinedButton(
        onPressed: () => setState(() {
          _weightKg = wt.clamp(20, 240).toDouble();
          _reps = reps.clamp(1, 15).toInt();
        }),
        child: Text(label),
      );
}
