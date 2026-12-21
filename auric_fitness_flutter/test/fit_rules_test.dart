import 'package:flutter_test/flutter_test.dart';
import 'package:auric_fitness_flutter/domain/fit_rules.dart';

void main() {
  test('BMI and category compute accurately', () {
    final bmi = FitRules.calculateBmi(62.4, 168);
    expect(bmi, 22.1);
    expect(FitRules.bmiCategory(bmi), 'Normal');
  });

  test('Atwater macro calories compute 4/4/9', () {
    expect(FitRules.macroCalories(150, 200, 60), 1940);
  });

  test('HIIT total duration includes work and rest gaps', () {
    expect(FitRules.hiitTotalSeconds(6, 40, 20), 340);
  });
}
