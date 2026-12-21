import 'package:flutter/material.dart';
import '../domain/fit_rules.dart';
import '../models/fitness_models.dart';
import '../state/fitness_controller.dart';
import '../theme/auric_theme.dart';
import '../widgets/auric_dialogs.dart';
import '../widgets/gold_widgets.dart';

class NutritionScreen extends StatelessWidget {
  const NutritionScreen({super.key, required this.controller});
  final FitnessController controller;

  @override
  Widget build(BuildContext context) {
    final tdee = FitRules.calculateTdee(controller.health);
    final targets = FitRules.computeMacroTargets(tdee, controller.nutritionPreset);
    final sum = FitRules.summarizeMeals(controller.meals);
    final rem = targets.calories - sum.calories;

    return ListView(
      padding: const EdgeInsets.all(20),
      children: [
        Wrap(
          spacing: 12,
          runSpacing: 12,
          alignment: WrapAlignment.spaceBetween,
          crossAxisAlignment: WrapCrossAlignment.center,
          children: [
            Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text('Nutrition Profile', style: TextStyle(fontSize: 26, fontWeight: FontWeight.w800)),
                const SizedBox(height: 4),
                Text('${controller.dietStyle} · Targets auto-computed from live TDEE ($tdee kcal).', style: const TextStyle(color: AuricColors.inkSecondary, fontSize: 13.5)),
              ],
            ),
            Wrap(
              spacing: 8,
              children: [
                OutlinedButton(onPressed: () => controller.incrementGoal(waterDelta: 0.25), child: const Text('+250 ml Water')),
                FilledButton.icon(
                  onPressed: () => AuricDialogs.showAddMeal(context, controller),
                  icon: const Icon(Icons.add, size: 18),
                  label: const Text('Add Meal'),
                ),
              ],
            ),
          ],
        ),
        const SizedBox(height: 16),
        Wrap(
          spacing: 8,
          runSpacing: 8,
          children: FitRules.macroPresets.entries.map((e) {
            return ChoiceChip(
              label: Text(e.value.label),
              selected: controller.nutritionPreset == e.key,
              onSelected: (_) => controller.setMacroPreset(e.key),
            );
          }).toList(),
        ),
        const SizedBox(height: 16),
        AuricKpiStrip(
          items: [
            AuricKpiItem(
              label: 'Calories Intake',
              value: '${sum.calories}',
              sub: 'Target ${targets.calories} (${rem >= 0 ? "$rem left" : "${rem.abs()} over"})',
              highlightGold: true,
            ),
            AuricKpiItem(label: 'Protein', value: '${sum.proteinG} g', sub: 'Target ${targets.proteinG} g · ${FitRules.clampPct(sum.proteinG.toDouble(), targets.proteinG.toDouble())}%'),
            AuricKpiItem(label: 'Carbohydrates', value: '${sum.carbsG} g', sub: 'Target ${targets.carbsG} g · Fiber ${sum.fiberG} g'),
            AuricKpiItem(label: 'Fats & Water', value: '${sum.fatG} g', sub: 'Target ${targets.fatG} g · ${controller.goals.waterL.toStringAsFixed(1)} L'),
          ],
        ),
        const SizedBox(height: 16),
        AuricResponsiveDataView<MealEntry>(
          title: 'Daily Meals',
          items: controller.meals,
          searchHint: 'Search meal name or slot...',
          searchMatcher: (m, q) => m.name.toLowerCase().contains(q) || m.slot.toLowerCase().contains(q),
          columns: const [
            DataColumn(label: Text('Meal')),
            DataColumn(label: Text('Slot')),
            DataColumn(label: Text('Protein')),
            DataColumn(label: Text('Carbs')),
            DataColumn(label: Text('Fat')),
            DataColumn(label: Text('Calories')),
            DataColumn(label: Text('Action')),
          ],
          rowCells: (m) => [
            DataCell(Column(
              mainAxisAlignment: MainAxisAlignment.center,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(m.name, style: const TextStyle(fontWeight: FontWeight.w700)),
                Text('${m.time} · Fiber ${m.fiberG.toInt()} g', style: const TextStyle(fontSize: 11, color: AuricColors.inkMuted)),
              ],
            )),
            DataCell(AuricStatusLabel(label: m.slot, tone: AuricTone.gold)),
            DataCell(Text('${m.proteinG.toInt()} g')),
            DataCell(Text('${m.carbsG.toInt()} g')),
            DataCell(Text('${m.fatG.toInt()} g')),
            DataCell(Text('${m.calories} kcal')),
            DataCell(TextButton(
              onPressed: () => controller.deleteMeal(m.id),
              child: const Text('Remove', style: TextStyle(color: AuricColors.danger)),
            )),
          ],
          cardBuilder: (_, m) => Container(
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
                    Expanded(child: Text(m.name, style: const TextStyle(fontWeight: FontWeight.w700))),
                    Text('${m.calories} kcal', style: const TextStyle(color: AuricColors.goldInk, fontWeight: FontWeight.w700)),
                  ],
                ),
                const SizedBox(height: 4),
                Text('${m.slot} · ${m.time} · P ${m.proteinG.toInt()}g · C ${m.carbsG.toInt()}g · F ${m.fatG.toInt()}g', style: const TextStyle(fontSize: 12, color: AuricColors.inkMuted)),
                Align(
                  alignment: Alignment.centerRight,
                  child: TextButton(onPressed: () => controller.deleteMeal(m.id), child: const Text('Remove', style: TextStyle(color: AuricColors.danger))),
                ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 16),
        Card(
          child: Padding(
            padding: const EdgeInsets.all(18),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text('Macro Split & Daily Supplements', style: TextStyle(fontSize: 16, fontWeight: FontWeight.w700)),
                const SizedBox(height: 14),
                _bar('Protein', sum.proteinG.toDouble(), targets.proteinG.toDouble(), 'g'),
                _bar('Carbohydrates', sum.carbsG.toDouble(), targets.carbsG.toDouble(), 'g'),
                _bar('Healthy Fats', sum.fatG.toDouble(), targets.fatG.toDouble(), 'g'),
                _bar('Hydration', controller.goals.waterL, controller.goals.waterTargetL, 'L'),
                const Divider(height: 24),
                const Text('DAILY SUPPLEMENTS', style: TextStyle(fontSize: 10.5, fontWeight: FontWeight.w700, letterSpacing: 0.9, color: AuricColors.inkMuted)),
                const SizedBox(height: 6),
                ...controller.supplements.map((sp) => CheckboxListTile(
                      contentPadding: EdgeInsets.zero,
                      value: sp.taken,
                      title: Text(sp.name, style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 13.5)),
                      subtitle: Text(sp.dose, style: const TextStyle(fontSize: 12, color: AuricColors.inkMuted)),
                      onChanged: (_) => controller.toggleSupplement(sp.id),
                    )),
              ],
            ),
          ),
        ),
      ],
    );
  }

  Widget _bar(String label, double cur, double tgt, String unit) {
    final pct = FitRules.clampPct(cur, tgt);
    return Padding(
      padding: const EdgeInsets.only(bottom: 12),
      child: Column(
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text(label, style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w600)),
              Text('${cur.toStringAsFixed(unit == "L" ? 1 : 0)} / ${tgt.toStringAsFixed(unit == "L" ? 1 : 0)} $unit ($pct%)', style: const TextStyle(fontSize: 12, color: AuricColors.inkMuted, fontFeatures: [FontFeature.tabularFigures()])),
            ],
          ),
          const SizedBox(height: 5),
          ClipRRect(
            borderRadius: BorderRadius.circular(5),
            child: LinearProgressIndicator(
              value: pct / 100.0,
              minHeight: 8,
              backgroundColor: AuricColors.border,
              valueColor: AlwaysStoppedAnimation<Color>(pct >= 100 ? AuricColors.ok : AuricColors.gold),
            ),
          ),
        ],
      ),
    );
  }
}
