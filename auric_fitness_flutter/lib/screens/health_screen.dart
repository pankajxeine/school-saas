import 'package:flutter/material.dart';
import '../domain/fit_rules.dart';
import '../models/fitness_models.dart';
import '../state/fitness_controller.dart';
import '../theme/auric_theme.dart';
import '../widgets/auric_dialogs.dart';
import '../widgets/gold_widgets.dart';

class HealthScreen extends StatefulWidget {
  const HealthScreen({super.key, required this.controller});
  final FitnessController controller;

  @override
  State<HealthScreen> createState() => _HealthScreenState();
}

class _HealthScreenState extends State<HealthScreen> {
  String _metric = 'HRV';

  @override
  Widget build(BuildContext context) {
    final ctrl = widget.controller;
    final h = ctrl.health;
    final bmi = FitRules.calculateBmi(h.weightKg, h.heightCm);
    final bmr = FitRules.calculateBmr(h);
    final tdee = FitRules.calculateTdee(h);
    final ordered = h.logs.reversed.toList();
    final labels = ordered.map((e) => e.date.length >= 10 ? e.date.substring(5) : e.date).toList();
    final values = switch (_metric) {
      'Weight' => ordered.map((e) => e.weightKg).toList(),
      'Sleep' => ordered.map((e) => e.sleepHrs).toList(),
      _ => ordered.map((e) => e.hrvMs.toDouble()).toList(),
    };
    final unit = switch (_metric) {
      'Weight' => ' kg',
      'Sleep' => ' h',
      _ => ' ms',
    };

    return ListView(
      padding: const EdgeInsets.fromLTRB(24, 22, 24, 30),
      children: [
        AuricSectionHeader(
          title: 'Health & Biometrics',
          subtitle: 'Cardiovascular recovery markers, metabolic baselines, body composition trends, and coaching safety notes.',
          trailing: FilledButton.icon(
            onPressed: () => AuricDialogs.showEditHealth(context, ctrl),
            icon: const Icon(Icons.monitor_heart_outlined, size: 17),
            label: const Text('Update Biometrics'),
          ),
        ),
        const SizedBox(height: 18),
        AuricKpiStrip(
          items: [
            AuricKpiItem(label: 'BMI & Body Fat', value: '${bmi.bmi}', sub: '${bmi.category} · ${h.bodyFatPct}% body fat', highlightGold: true),
            AuricKpiItem(label: 'BMR / TDEE', value: '$tdee', sub: 'BMR $bmr kcal · ${h.activityLevel}'),
            AuricKpiItem(label: 'VO2 Max & RHR', value: '${h.vo2Max}', sub: 'RHR ${h.restingHr} bpm · BP ${h.bloodPressure}'),
            AuricKpiItem(label: 'HRV & Readiness', value: '${h.readinessScore}', sub: 'HRV ${h.hrvMs} ms · ${h.weightKg} kg'),
          ],
        ),
        const SizedBox(height: 18),
        LayoutBuilder(
          builder: (context, c) {
            final readinessCard = AuricSurfaceCard(
              goldAccent: true,
              padding: const EdgeInsets.all(22),
              child: Column(
                children: [
                  const Text('Recovery Readiness', style: TextStyle(fontSize: 16.5, fontWeight: FontWeight.w700)),
                  const SizedBox(height: 18),
                  AuricProgressRing(
                    size: 132,
                    label: 'Readiness Score',
                    valueText: '${h.readinessScore}',
                    targetText: '100',
                    percent: h.readinessScore,
                  ),
                  const SizedBox(height: 14),
                  Text(
                    'HRV ${h.hrvMs} ms · RHR ${h.restingHr} bpm',
                    style: const TextStyle(fontSize: 12.5, color: AuricColors.inkSecondary, fontFeatures: [FontFeature.tabularFigures()]),
                  ),
                ],
              ),
            );

            final trendCard = AuricSurfaceCard(
              padding: const EdgeInsets.all(22),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Wrap(
                    spacing: 12,
                    runSpacing: 8,
                    alignment: WrapAlignment.spaceBetween,
                    crossAxisAlignment: WrapCrossAlignment.center,
                    children: [
                      const Text('Biometric Trend', style: TextStyle(fontSize: 17, fontWeight: FontWeight.w700)),
                      AuricUnderlineTabs(
                        items: const ['HRV', 'Weight', 'Sleep'],
                        selected: _metric,
                        onSelected: (m) => setState(() => _metric = m),
                      ),
                    ],
                  ),
                  const SizedBox(height: 18),
                  AuricTrendAreaChart(
                    labels: labels,
                    values: values,
                    unit: unit,
                    accentColor: _metric == 'Sleep' ? AuricColors.info : AuricColors.gold,
                  ),
                ],
              ),
            );

            if (c.maxWidth >= 860) {
              return Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  SizedBox(width: 280, child: readinessCard),
                  const SizedBox(width: 18),
                  Expanded(child: trendCard),
                ],
              );
            }
            return Column(children: [readinessCard, const SizedBox(height: 18), trendCard]);
          },
        ),
        const SizedBox(height: 18),
        AuricSurfaceCard(
          padding: const EdgeInsets.all(22),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Text('Profile & Clinical Notes', style: TextStyle(fontSize: 17, fontWeight: FontWeight.w700)),
              const SizedBox(height: 12),
              _kv('Height / Weight', '${h.heightCm} cm · ${h.weightKg} kg'),
              _kv('Age / Sex', '${h.age} yrs · ${h.sex}'),
              _kv('Blood Pressure', '${h.bloodPressure} mmHg'),
              _kv('Allergies', h.allergies.isEmpty ? 'None listed' : h.allergies),
              _kv('Injury Notes', h.injuries.isEmpty ? 'Cleared for full training' : h.injuries),
            ],
          ),
        ),
        const SizedBox(height: 18),
        AuricResponsiveDataView<HealthLogEntry>(
          title: 'Biometric Check-Ins',
          items: h.logs,
          searchHint: 'Search date or energy level...',
          searchMatcher: (r, q) => r.date.toLowerCase().contains(q) || r.energy.toLowerCase().contains(q),
          columns: const [
            DataColumn(label: Text('Date')),
            DataColumn(label: Text('Weight')),
            DataColumn(label: Text('Resting HR')),
            DataColumn(label: Text('HRV')),
            DataColumn(label: Text('Sleep')),
            DataColumn(label: Text('Energy')),
          ],
          rowCells: (r) => [
            DataCell(Text(r.date, style: const TextStyle(fontWeight: FontWeight.w600))),
            DataCell(Text('${r.weightKg} kg', style: const TextStyle(fontFeatures: [FontFeature.tabularFigures()]))),
            DataCell(Text('${r.restingHr} bpm', style: const TextStyle(fontFeatures: [FontFeature.tabularFigures()]))),
            DataCell(Text('${r.hrvMs} ms', style: const TextStyle(fontFeatures: [FontFeature.tabularFigures()]))),
            DataCell(Text('${r.sleepHrs} hrs', style: const TextStyle(fontFeatures: [FontFeature.tabularFigures()]))),
            DataCell(AuricStatusLabel(label: r.energy, tone: r.energy == 'High' ? AuricTone.ok : AuricTone.gold)),
          ],
          cardBuilder: (_, r) => Container(
            padding: const EdgeInsets.all(15),
            decoration: BoxDecoration(
              color: AuricColors.surfaceAlt,
              borderRadius: BorderRadius.circular(10),
              border: Border.all(color: AuricColors.borderSubtle),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Text(r.date, style: const TextStyle(fontWeight: FontWeight.w700)),
                    AuricStatusLabel(label: r.energy, tone: r.energy == 'High' ? AuricTone.ok : AuricTone.gold),
                  ],
                ),
                const SizedBox(height: 5),
                Text('${r.weightKg} kg · RHR ${r.restingHr} bpm · HRV ${r.hrvMs} ms · ${r.sleepHrs} hrs sleep', style: const TextStyle(fontSize: 12, color: AuricColors.inkMuted, fontFeatures: [FontFeature.tabularFigures()])),
              ],
            ),
          ),
        ),
      ],
    );
  }

  Widget _kv(String k, String v) => Container(
        padding: const EdgeInsets.symmetric(vertical: 9),
        decoration: const BoxDecoration(
          border: Border(bottom: BorderSide(color: AuricColors.borderSubtle)),
        ),
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            SizedBox(width: 150, child: Text(k, style: const TextStyle(fontSize: 13, color: AuricColors.inkMuted))),
            Expanded(child: Text(v, style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w600, color: AuricColors.ink))),
          ],
        ),
      );
}
