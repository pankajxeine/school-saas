import '../models/school_models.dart';

class GradeBand {
  const GradeBand({
    required this.letter,
    required this.point,
    required this.status,
  });

  final String letter;
  final double point;
  final String status;
}

class AllergenCheckResult {
  const AllergenCheckResult({
    required this.blocked,
    required this.requiresOverride,
    required this.conflicts,
  });

  final bool blocked;
  final bool requiresOverride;
  final List<String> conflicts;
}

class SchoolRules {
  const SchoolRules._();

  /// Mirrors attendance.fn_student_attendance_pct (E excluded, H = 0.5).
  static double? calcAttendancePct(List<String> marks) {
    double numSum = 0;
    int denom = 0;
    for (final raw in marks) {
      switch (raw.toUpperCase()) {
        case 'P':
        case 'L':
        case 'OD':
          numSum += 1.0;
          denom++;
          break;
        case 'H':
          numSum += 0.5;
          denom++;
          break;
        case 'A':
          denom++;
          break;
        case 'E':
          break;
      }
    }
    if (denom == 0) return null;
    return ((numSum / denom) * 1000).round() / 10;
  }

  static bool isLowAttendance(double? pct, {double threshold = 75}) {
    return pct != null && pct < threshold;
  }

  static GradeBand resolveGradeBand(double percentage) {
    final pct = percentage.clamp(0.0, 100.0);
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
    final total = weights.fold<double>(0, (sum, w) => sum + w);
    return weights.every((w) => w >= 0) && total <= 100.0;
  }

  static String deriveInvoiceStatus(FeeInvoice invoice, String asOfDate) {
    if (invoice.baseStatus == 'draft' || invoice.baseStatus == 'cancelled') {
      return invoice.baseStatus;
    }
    if (invoice.paidAmount >= invoice.totalAmount && invoice.totalAmount > 0) {
      return 'paid';
    }
    if (invoice.paidAmount > 0) {
      return 'partially_paid';
    }
    if (invoice.dueOn.compareTo(asOfDate) < 0) {
      return 'overdue';
    }
    return 'issued';
  }

  static double calcLibraryFine(String dueOn, String returnedOn, double ratePerDay) {
    final due = DateTime.tryParse(dueOn);
    final ret = DateTime.tryParse(returnedOn);
    if (due == null || ret == null) return 0;
    final daysLate = ret.difference(due).inDays;
    if (daysLate <= 0) return 0;
    return (daysLate * ratePerDay * 100).round() / 100;
  }

  /// Mirrors canteen.tg_canteen_order_validate (anaphylaxis HARD BLOCK).
  static AllergenCheckResult checkAllergenConflict(
    List<String> itemAllergens,
    List<AllergenProfile> personAllergens,
  ) {
    var blocked = false;
    var warn = false;
    final hits = <String>[];
    for (final code in itemAllergens) {
      for (final pa in personAllergens) {
        if (pa.allergen.toLowerCase() == code.toLowerCase()) {
          hits.add('${pa.allergen} (${pa.severity})');
          if (pa.severity.toLowerCase() == 'anaphylaxis') {
            blocked = true;
          } else {
            warn = true;
          }
        }
      }
    }
    return AllergenCheckResult(
      blocked: blocked,
      requiresOverride: !blocked && warn,
      conflicts: hits,
    );
  }
}
