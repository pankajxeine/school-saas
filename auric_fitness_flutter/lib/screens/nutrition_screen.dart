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
    final presetKeys = FitRules.macroPresets.keys.toList();

    return ListView(
      padding: const EdgeInsets.fromLTRB(24, 22, 24, 30),
      children: [
        AuricSectionHeader(
          title: 'Nutrition Profile',
          subtitle: '${controller.dietStyle} · Targets dynamically calibrated from live TDEE ($tdee kcal).',
          trailing: Wrap(
            spacing: 10,
            runSpacing: 8,
            children: [
              OutlinedButton(onPressed: () => controller.incrementGoal(waterDelta: 0.25), child: const Text('+250 ml Water')),
              FilledButton.icon(
                onPressed: () => AuricDialogs.showAddMeal(context, controller),
                icon: const Icon(Icons.add, size: 17),
                label: const Text('Add Meal'),
              ),
            ],
          ),
        ),
        const SizedBox(height: 16),
        AuricUnderlineTabs(
          items: presetKeys,
          selected: controller.nutritionPreset,
          labelBuilder: (k) => FitRules.macroPresets[k]?.label ?? k,
          onSelected: controller.setMacroPreset,
        ),
        const SizedBox(height: 18),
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
            AuricKpiItem(label: 'Healthy Fats', value: '${sum.fatG} g', sub: 'Target ${targets.fatG} g · ${controller.goals.waterL.toStringAsFixed(1)} L water'),
          ],
        ),
        const SizedBox(height: 18),
        LayoutBuilder(
          builder: (context, c) {
            final donutCard = AuricSurfaceCard(
              padding: const EdgeInsets.all(22),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text('Caloric Split', style: TextStyle(fontSize: 17, fontWeight: FontWeight.w700)),
                  const SizedBox(height: 18),
                  Center(
                    child: AuricMacroDonutChart(
                      proteinG: sum.proteinG.toDouble(),
                      carbsG: sum.carbsG.toDouble(),
                      fatG: sum.fatG.toDouble(),
                      calories: sum.calories,
                    ),
                  ),
                ],
              ),
            );

            final barsCard = AuricSurfaceCard(
              padding: const EdgeInsets.all(22),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text('Macro Progress & Supplements', style: TextStyle(fontSize: 17, fontWeight: FontWeight.w700)),
                  const SizedBox(height: 16),
                  _bar('Protein', sum.proteinG.toDouble(), targets.proteinG.toDouble(), 'g', AuricColors.gold),
                  _bar('Carbohydrates', sum.carbsG.toDouble(), targets.carbsG.toDouble(), 'g', AuricColors.info),
                  _bar('Healthy Fats', sum.fatG.toDouble(), targets.fatG.toDouble(), 'g', AuricColors.goldDeep),
                  _bar('Hydration', controller.goals.waterL, controller.goals.waterTargetL, 'L', AuricColors.ok),
                  const Divider(height: 26),
                  const Text('Daily Supplements', style: TextStyle(fontSize: 13, fontWeight: FontWeight.w700, color: AuricColors.goldInk)),
                  const SizedBox(height: 6),
                  ...controller.supplements.map((sp) => CheckboxListTile(
                        contentPadding: EdgeInsets.zero,
                        dense: true,
                        value: sp.taken,
                        title: Text(sp.name, style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 13.5)),
                        subtitle: Text(sp.dose, style: const TextStyle(fontSize: 12, color: AuricColors.inkMuted)),
                        onChanged: (_) => controller.toggleSupplement(sp.id),
                      )),
                ],
              ),
            );

            if (c.maxWidth >= 860) {
              return Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  SizedBox(width: 310, child: donutCard),
                  const SizedBox(width: 18),
                  Expanded(child: barsCard),
                ],
              );
            }
            return Column(children: [donutCard, const SizedBox(height: 18), barsCard]);
          },
        ),
        const SizedBox(height: 18),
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
                Text(m.name, style: const TextStyle(fontWeight: FontWeight.w600)),
                Text('${m.time} · Fiber ${m.fiberG.toInt()} g', style: const TextStyle(fontSize: 11, color: AuricColors.inkMuted)),
              ],
            )),
            DataCell(AuricStatusLabel(label: m.slot, tone: AuricTone.gold)),
            DataCell(Text('${m.proteinG.toInt()} g', style: const TextStyle(fontFeatures: [FontFeature.tabularFigures()]))),
            DataCell(Text('${m.carbsG.toInt()} g', style: const TextStyle(fontFeatures: [FontFeature.tabularFigures()]))),
            DataCell(Text('${m.fatG.toInt()} g', style: const TextStyle(fontFeatures: [FontFeature.tabularFigures()]))),
            DataCell(Text('${m.calories} kcal', style: const TextStyle(color: AuricColors.goldInk, fontWeight: FontWeight.w600, fontFeatures: [FontFeature.tabularFigures()]))),
            DataCell(TextButton(
              onPressed: () => controller.deleteMeal(m.id),
              child: const Text('Remove', style: TextStyle(color: AuricColors.danger)),
            )),
          ],
          cardBuilder: (_, m) => Container(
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
                  children: [
                    Expanded(child: Text(m.name, style: const TextStyle(fontWeight: FontWeight.w700))),
                    Text('${m.calories} kcal', style: const TextStyle(color: AuricColors.goldBright, fontWeight: FontWeight.w700, fontFeatures: [FontFeature.tabularFigures()])),
                  ],
                ),
                const SizedBox(height: 4),
                Text('${m.slot} · ${m.time} · P ${m.proteinG.toInt()}g · C ${m.carbsG.toInt()}g · F ${m.fatG.toInt()}g', style: const TextStyle(fontSize: 12, color: AuricColors.inkMuted, fontFeatures: [FontFeature.tabularFigures()])),
                Align(
                  alignment: Alignment.centerRight,
                  child: TextButton(onPressed: () => controller.deleteMeal(m.id), child: const Text('Remove', style: TextStyle(color: AuricColors.danger))),
                ),
              ],
            ),
          ),
        ),
      ],
    );
  }

  Widget _bar(String label, double cur, double tgt, String unit, Color color) {
    final pct = FitRules.clampPct(cur, tgt);
    return Padding(
      padding: const EdgeInsets.only(bottom: 13),
      child: Column(
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text(label, style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w600)),
              Text(
                '${cur.toStringAsFixed(unit == "L" ? 1 : 0)} / ${tgt.toStringAsFixed(unit == "L" ? 1 : 0)} $unit ($pct%)',
                style: const TextStyle(fontSize: 12, color: AuricColors.inkMuted, fontFeatures: [FontFeature.tabularFigures()]),
              ),
            ],
          ),
          const SizedBox(height: 6),
          ClipRRect(
            borderRadius: BorderRadius.circular(4),
            child: LinearProgressIndicator(
              value: pct / 100.0,
              minHeight: 6,
              backgroundColor: AuricColors.border,
              valueColor: AlwaysStoppedAnimation<Color>(pct >= 100 ? AuricColors.ok : color),
            ),
          ),
        ],
      ),
    );
  }
}
