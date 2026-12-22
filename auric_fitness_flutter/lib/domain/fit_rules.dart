import '../models/fitness_models.dart';

class BmiResult {
  const BmiResult({required this.bmi, required this.category});
  final double bmi;
  final String category;
}

class MacroPreset {
  const MacroPreset({
    required this.label,
    required this.proteinRatio,
    required this.carbRatio,
    required this.fatRatio,
    required this.kcalOffset,
  });
  final String label;
  final double proteinRatio;
  final double carbRatio;
  final double fatRatio;
  final int kcalOffset;
}

class MacroTargets {
  const MacroTargets({
    required this.calories,
    required this.proteinG,
    required this.carbsG,
    required this.fatG,
  });
  final int calories;
  final int proteinG;
  final int carbsG;
  final int fatG;
}

class MealSummary {
  const MealSummary({
    required this.calories,
    required this.proteinG,
    required this.carbsG,
    required this.fatG,
    required this.fiberG,
  });
  final int calories;
  final int proteinG;
  final int carbsG;
  final int fatG;
  final int fiberG;
}

class TrackSummary {
  const TrackSummary({
    required this.totalSets,
    required this.doneSets,
    required this.completionPct,
    required this.totalVolumeKg,
    required this.doneVolumeKg,
  });
  final int totalSets;
  final int doneSets;
  final int completionPct;
  final int totalVolumeKg;
  final int doneVolumeKg;
}

class GoalEvaluation {
  const GoalEvaluation({required this.overallPct, required this.metCount, required this.totalCount});
  final int overallPct;
  final int metCount;
  final int totalCount;
}

class FitRules {
  const FitRules._();

  static const List<String> modalities = [
    'Weight Training',
    'Cardio',
    'HIIT',
    'Mobility',
    'Cross-Training',
  ];

  static const Map<String, double> activityMultipliers = {
    'sedentary': 1.2,
    'light': 1.375,
    'moderate': 1.55,
    'high': 1.725,
    'athlete': 1.9,
  };

  static const Map<String, MacroPreset> macroPresets = {
    'lean_cut': MacroPreset(label: 'Lean Cut', proteinRatio: 0.38, carbRatio: 0.34, fatRatio: 0.28, kcalOffset: -450),
    'recomp': MacroPreset(label: 'Body Recomp', proteinRatio: 0.35, carbRatio: 0.40, fatRatio: 0.25, kcalOffset: 0),
    'lean_bulk': MacroPreset(label: 'Lean Bulk', proteinRatio: 0.28, carbRatio: 0.47, fatRatio: 0.25, kcalOffset: 300),
    'endurance': MacroPreset(label: 'Endurance', proteinRatio: 0.24, carbRatio: 0.54, fatRatio: 0.22, kcalOffset: 250),
  };

  static int clampPct(double current, double target) {
    if (target <= 0) return 0;
    return ((current / target) * 100).round().clamp(0, 100).toInt();
  }

  static BmiResult calculateBmi(double weightKg, double heightCm) {
    if (weightKg <= 0 || heightCm <= 0) return const BmiResult(bmi: 0, category: 'Invalid');
    final m = heightCm / 100.0;
    final bmi = ((weightKg / (m * m)) * 10).round() / 10.0;
    final cat = bmi < 18.5
        ? 'Underweight'
        : (bmi < 25 ? 'Normal' : (bmi < 30 ? 'Overweight' : 'Elevated'));
    return BmiResult(bmi: bmi, category: cat);
  }

  static int calculateBmr(HealthProfileData h) {
    final base = (10 * h.weightKg) + (6.25 * h.heightCm) - (5 * h.age);
    return (h.sex == 'female' ? base - 161 : base + 5).round();
  }

  static int calculateTdee(HealthProfileData h) {
    final bmr = calculateBmr(h);
    final mult = activityMultipliers[h.activityLevel] ?? 1.55;
    return (bmr * mult).round();
  }

  static int calculateMacroCalories(double proteinG, double carbsG, double fatG) =>
      ((proteinG * 4) + (carbsG * 4) + (fatG * 9)).round();

  static MacroTargets computeMacroTargets(int tdee, String presetKey) {
    final preset = macroPresets[presetKey] ?? macroPresets['recomp']!;
    final kcal = (tdee + preset.kcalOffset).clamp(1200, 6000).toInt();
    return MacroTargets(
      calories: kcal,
      proteinG: ((kcal * preset.proteinRatio) / 4).round(),
      carbsG: ((kcal * preset.carbRatio) / 4).round(),
      fatG: ((kcal * preset.fatRatio) / 9).round(),
    );
  }

  static MealSummary summarizeMeals(List<MealEntry> meals) {
    double p = 0, c = 0, f = 0, fi = 0;
    int kcal = 0;
    for (final m in meals) {
      p += m.proteinG;
      c += m.carbsG;
      f += m.fatG;
      fi += m.fiberG;
      kcal += m.calories > 0 ? m.calories : calculateMacroCalories(m.proteinG, m.carbsG, m.fatG);
    }
    return MealSummary(calories: kcal, proteinG: p.round(), carbsG: c.round(), fatG: f.round(), fiberG: fi.round());
  }

  static TrackSummary summarizeDailyTrack(List<TrackExercise> exercises) {
    int totalSets = 0, doneSets = 0;
    double totalVol = 0, doneVol = 0;
    for (final ex in exercises) {
      for (final s in ex.sets) {
        totalSets += 1;
        final vol = s.reps * s.weightKg;
        totalVol += vol;
        if (s.done) {
          doneSets += 1;
          doneVol += vol;
        }
      }
    }
    final pct = totalSets > 0 ? ((doneSets / totalSets) * 100).round() : 0;
    return TrackSummary(
      totalSets: totalSets,
      doneSets: doneSets,
      completionPct: pct,
      totalVolumeKg: totalVol.round(),
      doneVolumeKg: doneVol.round(),
    );
  }

  static int calculateHiitDurationSec(int rounds, int workSec, int restSec) {
    final r = rounds < 1 ? 1 : rounds;
    final w = workSec < 5 ? 5 : workSec;
    return (r * w) + ((r - 1) * (restSec < 0 ? 0 : restSec));
  }

  static String formatClock(int sec) {
    final s = sec < 0 ? 0 : sec;
    final m = s ~/ 60;
    final rem = s % 60;
    return '${m.toString().padLeft(2, "0")}:${rem.toString().padLeft(2, "0")}';
  }

  static GoalEvaluation evaluateGoals(DailyGoalsModel g, int liveProteinG) {
    final pcts = [
      clampPct(g.stepsCurrent.toDouble(), g.stepsTarget.toDouble()),
      clampPct(g.caloriesBurned.toDouble(), g.caloriesTarget.toDouble()),
      clampPct(g.waterL, g.waterTargetL),
      clampPct(liveProteinG.toDouble(), g.proteinTargetG.toDouble()),
      clampPct(g.activeMin.toDouble(), g.activeMinTarget.toDouble()),
      clampPct(g.sleepHrs, g.sleepTargetHrs),
    ];
    final met = pcts.where((p) => p >= 100).length;
    final avg = (pcts.fold<int>(0, (a, b) => a + b) / pcts.length).round();
    return GoalEvaluation(overallPct: avg, metCount: met, totalCount: pcts.length);
  }

  static double calculateEpley1rm(double weightKg, int reps) {
    if (weightKg <= 0) return 0;
    final r = reps < 1 ? 1 : reps;
    if (r == 1) return ((weightKg * 10).round()) / 10.0;
    final est = weightKg * (1.0 + (r / 30.0));
    return ((est * 10).round()) / 10.0;
  }

  static double estimateExercise1rm(TrackExercise ex) {
    double best = 0;
    for (final s in ex.sets) {
      final est = calculateEpley1rm(s.weightKg, s.reps);
      if (est > best) best = est;
    }
    return best;
  }
}
