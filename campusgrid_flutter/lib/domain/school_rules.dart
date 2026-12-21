import '../models/school_models.dart';

class GradeBand {
  const GradeBand({required this.letter, required this.point, required this.status});
  final String letter;
  final double point;
  final String status;
}

class AllergenCheckResult {
  const AllergenCheckResult({
    required this.safe,
    required this.blocked,
    required this.requiresOverride,
    required this.conflicts,
  });

  final bool safe;
  final bool blocked;
  final bool requiresOverride;
  final List<AllergenProfile> conflicts;
}

class SchoolRules {
  const SchoolRules._();

  static const Map<String, double?> attendanceWeights = {
    'P': 1.0,
    'L': 1.0,
    'OD': 1.0,
    'H': 0.5,
    'A': 0.0,
    'E': null,
  };

  static double? calcAttendancePct(List<String> marks) {
    if (marks.isEmpty) return null;
    double numerator = 0;
    double denominator = 0;
    for (final raw in marks) {
      final code = raw.toUpperCase();
      if (!attendanceWeights.containsKey(code)) continue;
      final weight = attendanceWeights[code];
      if (weight == null) continue;
      denominator += 1;
      numerator += weight;
    }
    if (denominator == 0) return null;
    return ((numerator / denominator) * 1000).round() / 10.0;
  }

  static bool isLowAttendance(double pct, {double threshold = 75}) => pct < threshold;

  static GradeBand resolveGradeBand(double percentage) {
    final pct = percentage.clamp(0, 100).toDouble();
    if (pct >= 93) return const GradeBand(letter: 'A', point: 4.0, status: 'pass');
    if (pct >= 90) return const GradeBand(letter: 'A-', point: 3.7, status: 'pass');
    if (pct >= 87) return const GradeBand(letter: 'B+', point: 3.3, status: 'pass');
    if (pct >= 83) return const GradeBand(letter: 'B', point: 3.0, status: 'pass');
    if (pct >= 80) return const GradeBand(letter: 'B-', point: 2.7, status: 'pass');
    if (pct >= 77) return const GradeBand(letter: 'C+', point: 2.3, status: 'pass');
    if (pct >= 73) return const GradeBand(letter: 'C', point: 2.0, status: 'pass');
    if (pct >= 70) return const GradeBand(letter: 'C-', point: 1.7, status: 'pass');
    if (pct >= 60) return const GradeBand(letter: 'D', point: 1.0, status: 'pass');
    return const GradeBand(letter: 'F', point: 0.0, status: 'fail');
  }

  static bool validateWeightsCap(List<double> weights) {
    double sum = 0;
    for (final w in weights) {
      if (w < 0) return false;
      sum += w;
    }
    return ((sum * 100).round() / 100.0) <= 100.0;
  }

  static double? calcTermGpa(List<({int credits, double gradePoint, String status})> results) {
    if (results.isEmpty) return null;
    double creditsSum = 0;
    double pointsSum = 0;
    for (final r in results) {
      if (r.status == 'withheld' || r.status == 'incomplete' || r.credits <= 0) continue;
      creditsSum += r.credits;
      pointsSum += r.credits * r.gradePoint;
    }
    if (creditsSum <= 0) return null;
    return ((pointsSum / creditsSum) * 100).round() / 100.0;
  }

  static String deriveInvoiceStatus(FeeInvoice invoice, String asOfIsoDate) {
    final base = invoice.status.toLowerCase();
    if (base == 'draft' || base == 'cancelled') return base;
    if (invoice.paidAmount >= invoice.totalAmount && invoice.totalAmount > 0) return 'paid';
    if (invoice.paidAmount > 0) return 'partially_paid';
    if (invoice.dueOn.isNotEmpty && invoice.dueOn.compareTo(asOfIsoDate) < 0) return 'overdue';
    return 'issued';
  }

  static double calcLibraryFine(String dueIsoDate, String returnedIsoDate, double finePerDay) {
    final due = DateTime.tryParse(dueIsoDate);
    final ret = DateTime.tryParse(returnedIsoDate);
    if (due == null || ret == null) return 0;
    final daysLate = ret.difference(due).inDays;
    if (daysLate <= 0) return 0;
    return ((daysLate * finePerDay) * 100).round() / 100.0;
  }

  static AllergenCheckResult checkAllergenConflict(
    List<String> itemAllergens,
    List<AllergenProfile> personAllergens,
  ) {
    final conflicts = <AllergenProfile>[];
    bool blocked = false;
    bool warn = false;
    for (final itemCode in itemAllergens) {
      final low = itemCode.toLowerCase();
      for (final pa in personAllergens) {
        if (pa.allergen.toLowerCase() != low) continue;
        conflicts.add(pa);
        if (pa.severity.toLowerCase() == 'anaphylaxis') {
          blocked = true;
        } else {
          warn = true;
        }
      }
    }
    return AllergenCheckResult(
      safe: conflicts.isEmpty,
      blocked: blocked,
      requiresOverride: !blocked && warn,
      conflicts: conflicts,
    );
  }

  static double? calcBmi(double weightKg, double heightCm) {
    final h = heightCm / 100.0;
    if (weightKg <= 0 || h <= 0) return null;
    return ((weightKg / (h * h)) * 10).round() / 10.0;
  }
}
