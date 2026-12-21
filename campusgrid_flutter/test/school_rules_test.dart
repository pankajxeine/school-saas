import 'package:campusgrid_flutter/domain/school_rules.dart';
import 'package:campusgrid_flutter/models/school_models.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  test('attendance excludes excused and weights half-day at 0.5', () {
    expect(SchoolRules.calcAttendancePct(['P', 'L', 'OD', 'H', 'A', 'E']), 70.0);
    expect(SchoolRules.isLowAttendance(72.0, threshold: 75), isTrue);
  });

  test('assessment weights cap at 100%', () {
    expect(SchoolRules.validateWeightsCap([20, 50, 30]), isTrue);
    expect(SchoolRules.validateWeightsCap([40, 40, 30]), isFalse);
  });

  test('term GPA ignores withheld results and weights by credits', () {
    final gpa = SchoolRules.calcTermGpa([
      (credits: 4, gradePoint: 4.0, status: 'published'),
      (credits: 2, gradePoint: 3.0, status: 'published'),
      (credits: 3, gradePoint: 0.0, status: 'withheld'),
    ]);
    expect(gpa, 3.67);
  });

  test('BMI calculation handles valid and invalid inputs', () {
    expect(SchoolRules.calcBmi(70, 175), 22.9);
    expect(SchoolRules.calcBmi(0, 175), isNull);
  });

  test('invoice status derives paid, partially_paid, and overdue', () {
    final overdue = FeeInvoice(
      id: '1',
      campusId: 'GW-N',
      number: 'INV-1',
      studentId: 's1',
      studentName: 'Test',
      item: 'Tuition',
      totalAmount: 1000,
      paidAmount: 0,
      dueOn: '2026-01-01',
    );
    expect(SchoolRules.deriveInvoiceStatus(overdue, '2026-02-01'), 'overdue');
    overdue.paidAmount = 400;
    expect(SchoolRules.deriveInvoiceStatus(overdue, '2026-02-01'), 'partially_paid');
    overdue.paidAmount = 1000;
    expect(SchoolRules.deriveInvoiceStatus(overdue, '2026-02-01'), 'paid');
  });

  test('canteen hard blocks anaphylaxis allergen', () {
    final res = SchoolRules.checkAllergenConflict(
      ['Peanuts'],
      const [AllergenProfile(allergen: 'Peanuts', severity: 'anaphylaxis')],
    );
    expect(res.blocked, isTrue);
    expect(res.requiresOverride, isFalse);
  });

  test('library overdue fine calculates days * finePerDay', () {
    expect(SchoolRules.calcLibraryFine('2026-12-10', '2026-12-20', 0.5), 5.0);
    expect(SchoolRules.calcLibraryFine('2026-12-25', '2026-12-20', 0.5), 0.0);
  });
}
