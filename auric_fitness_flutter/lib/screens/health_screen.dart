import 'package:flutter/material.dart';
import '../domain/fit_rules.dart';
import '../models/fitness_models.dart';
import '../state/fitness_controller.dart';
import '../theme/auric_theme.dart';
import '../widgets/auric_dialogs.dart';
import '../widgets/gold_widgets.dart';

class HealthScreen extends StatelessWidget {
  const HealthScreen({super.key, required this.controller});
  final FitnessController controller;

  @override
  Widget build(BuildContext context) {
    final h = controller.health;
    final bmi = FitRules.calculateBmi(h.weightKg, h.heightCm);
    final bmr = FitRules.calculateBmr(h);
    final tdee = FitRules.calculateTdee(h);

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
                Text('Health Profile & Biometrics', style: TextStyle(fontSize: 26, fontWeight: FontWeight.w800)),
                SizedBox(height: 4),
                Text('Body composition, resting cardiovascular markers, metabolic baselines & safety notes.', style: TextStyle(color: AuricColors.inkSecondary, fontSize: 13.5)),
              ],
            ),
            FilledButton.icon(
              onPressed: () => AuricDialogs.showEditHealth(context, controller),
              icon: const Icon(Icons.monitor_heart_outlined, size: 18),
              label: const Text('Update Biometrics'),
            ),
          ],
        ),
        const SizedBox(height: 16),
        AuricKpiStrip(
          items: [
            AuricKpiItem(label: 'BMI & Body Fat', value: '${bmi.bmi}', sub: '${bmi.category} · ${h.bodyFatPct}% body fat', highlightGold: true),
            AuricKpiItem(label: 'BMR / TDEE', value: '$tdee', sub: 'BMR $bmr kcal · ${h.activityLevel}'),
            AuricKpiItem(label: 'VO2 Max & RHR', value: '${h.vo2Max}', sub: 'RHR ${h.restingHr} bpm · BP ${h.bloodPressure}'),
            AuricKpiItem(label: 'HRV & Readiness', value: '${h.readinessScore}', sub: 'HRV ${h.hrvMs} ms · ${h.weightKg} kg'),
          ],
        ),
        const SizedBox(height: 16),
        Card(
          child: Padding(
            padding: const EdgeInsets.all(18),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text('Profile & Clinical Notes', style: TextStyle(fontSize: 16, fontWeight: FontWeight.w700)),
                const SizedBox(height: 12),
                _kv('Height / Weight', '${h.heightCm} cm · ${h.weightKg} kg'),
                _kv('Age / Sex', '${h.age} yrs · ${h.sex}'),
                _kv('Blood Pressure', '${h.bloodPressure} mmHg'),
                _kv('Allergies', h.allergies.isEmpty ? 'None listed' : h.allergies),
                _kv('Injury Notes', h.injuries.isEmpty ? 'Cleared for full training' : h.injuries),
              ],
            ),
          ),
        ),
        const SizedBox(height: 16),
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
            DataCell(Text('${r.weightKg} kg')),
            DataCell(Text('${r.restingHr} bpm')),
            DataCell(Text('${r.hrvMs} ms')),
            DataCell(Text('${r.sleepHrs} hrs')),
            DataCell(AuricStatusLabel(label: r.energy, tone: r.energy == 'High' ? AuricTone.ok : AuricTone.gold)),
          ],
          cardBuilder: (_, r) => Container(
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
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Text(r.date, style: const TextStyle(fontWeight: FontWeight.w700)),
                    AuricStatusLabel(label: r.energy, tone: r.energy == 'High' ? AuricTone.ok : AuricTone.gold),
                  ],
                ),
                const SizedBox(height: 4),
                Text('${r.weightKg} kg · RHR ${r.restingHr} bpm · HRV ${r.hrvMs} ms · ${r.sleepHrs} hrs sleep', style: const TextStyle(fontSize: 12, color: AuricColors.inkMuted)),
              ],
            ),
          ),
        ),
      ],
    );
  }

  Widget _kv(String k, String v) => Padding(
        padding: const EdgeInsets.only(bottom: 10),
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            SizedBox(width: 150, child: Text(k, style: const TextStyle(fontSize: 13, color: AuricColors.inkMuted))),
            Expanded(child: Text(v, style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w600, color: AuricColors.ink))),
          ],
        ),
      );
}
