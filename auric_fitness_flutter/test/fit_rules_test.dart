import 'package:auric_fitness_flutter/domain/fit_rules.dart';
import 'package:auric_fitness_flutter/models/fitness_models.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  test('BMI calculates accurately and classifies normal range', () {
    final res = FitRules.calculateBmi(62.4, 168);
    expect(res.bmi, 22.1);
    expect(res.category, 'Normal');
  });

  test('Macro calories use 4/4/9 Atwater factors', () {
    expect(FitRules.calculateMacroCalories(40, 50, 10), 450);
  });

  test('HIIT duration omits rest after final round', () {
    expect(FitRules.calculateHiitDurationSec(6, 40, 20), 340);
    expect(FitRules.formatClock(340), '05:40');
  });

  test('Daily track summarizes completed sets and volume', () {
    final summary = FitRules.summarizeDailyTrack([
      TrackExercise(
        id: 'ex-1',
        name: 'Squat',
        restSec: 120,
        tempo: '3-1-1-0',
        cue: '',
        sets: [
          ExerciseSet(setNo: 1, weightKg: 80, reps: 5, done: true),
          ExerciseSet(setNo: 2, weightKg: 80, reps: 5, done: false),
        ],
      ),
    ]);
    expect(summary.completionPct, 50);
    expect(summary.doneVolumeKg, 400);
    expect(summary.totalVolumeKg, 800);
  });

  test('Epley 1RM calculator computes single and rep maxes accurately', () {
    expect(FitRules.calculateEpley1rm(100, 1), 100.0);
    expect(FitRules.calculateEpley1rm(100, 6), 120.0);
  });
}
