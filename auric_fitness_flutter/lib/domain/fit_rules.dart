class FitRules {
  static double calculateBmi(double weightKg, double heightCm) {
    if (weightKg <= 0 || heightCm <= 0) return 0;
    final meters = heightCm / 100.0;
    return (weightKg / (meters * meters) * 10).round() / 10.0;
  }

  static String bmiCategory(double bmi) {
    if (bmi < 18.5) return 'Underweight';
    if (bmi < 25) return 'Normal';
    if (bmi < 30) return 'Overweight';
    return 'Elevated';
  }

  static int calculateBmr({
    required double weightKg,
    required double heightCm,
    required int age,
    required bool isFemale,
  }) {
    final base = (10 * weightKg) + (6.25 * heightCm) - (5 * age);
    return (isFemale ? base - 161 : base + 5).round();
  }

  static int macroCalories(int proteinG, int carbsG, int fatG) {
    return (proteinG * 4) + (carbsG * 4) + (fatG * 9);
  }

  static int hiitTotalSeconds(int rounds, int workSec, int restSec) {
    final safeRounds = rounds < 1 ? 1 : rounds;
    return (safeRounds * workSec) + ((safeRounds - 1) * restSec);
  }

  static int clampPct(num current, num target) {
    if (target <= 0) return 0;
    final pct = (current / target * 100).round();
    if (pct < 0) return 0;
    if (pct > 100) return 100;
    return pct;
  }
}
