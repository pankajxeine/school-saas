import 'package:flutter/foundation.dart';
import '../domain/fit_rules.dart';
import '../models/fitness_models.dart';

class FitnessController extends ChangeNotifier {
  int activeIndex = 0;
  int stepsCurrent = 9240;
  final int stepsTarget = 12000;
  int caloriesBurned = 640;
  final int caloriesTarget = 800;
  double waterL = 2.5;
  final double waterTargetL = 3.2;
  int activeMin = 58;
  final int activeMinTarget = 75;
  double sleepHrs = 7.4;
  final double sleepTargetHrs = 8.0;

  double weightKg = 62.4;
  double heightCm = 168;
  double bodyFatPct = 21.8;
  int restingHr = 52;
  int hrvMs = 74;
  double vo2Max = 47.2;

  final List<TrainerProfile> trainers = const [
    TrainerProfile(
      id: 'co-marcus',
      name: 'Marcus Vance',
      specialty: 'Weight Training',
      certifications: 'CSCS · USAW-L2 · PN-L1',
      experienceYears: 11,
      activeTrainees: 18,
      outcome: '+28% compound lift total (16 wks)',
    ),
    TrainerProfile(
      id: 'co-elena',
      name: 'Elena Brooks',
      specialty: 'HIIT',
      certifications: 'ACSM-EP · FRCms · CF-L2',
      experienceYears: 8,
      activeTrainees: 22,
      outcome: '-4.2 min median 5K pace (10 wks)',
    ),
    TrainerProfile(
      id: 'co-devon',
      name: 'Devon Hart',
      specialty: 'Nutrition',
      certifications: 'RD · CSSD · ISSN',
      experienceYears: 9,
      activeTrainees: 15,
      outcome: '-5.8 kg fat mass preserving lean tissue',
    ),
  ];

  final List<TraineeProfile> trainees = const [
    TraineeProfile(
      id: 'tr-priya',
      name: 'Priya Nair',
      phase: 'Recomp · Week 7 of 12',
      goal: 'Body Recomposition & Half-Marathon Base',
      weightKg: 62.4,
      bodyFatPct: 21.8,
      adherencePct: 94,
    ),
    TraineeProfile(
      id: 'tr-daniel',
      name: 'Daniel Kim',
      phase: 'Hypertrophy · Week 4 of 12',
      goal: 'Lean Strength & Back Resilience',
      weightKg: 79.2,
      bodyFatPct: 14.6,
      adherencePct: 88,
    ),
    TraineeProfile(
      id: 'tr-maya',
      name: 'Maya Rodriguez',
      phase: 'Metabolic Cut · Week 9 of 12',
      goal: 'HIIT Conditioning & Fat Loss',
      weightKg: 66.8,
      bodyFatPct: 23.4,
      adherencePct: 92,
    ),
  ];

  final List<PrescribedExercise> dailyExercises = [
    PrescribedExercise(
      name: 'Barbell Back Squat',
      tempo: '3-1-1-0',
      restSec: 150,
      sets: [
        TrackSet(setNo: 1, weightKg: 70, reps: 8, done: true),
        TrackSet(setNo: 2, weightKg: 80, reps: 6, done: true),
        TrackSet(setNo: 3, weightKg: 85, reps: 5, done: false),
      ],
    ),
    PrescribedExercise(
      name: 'Romanian Deadlift',
      tempo: '3-0-1-1',
      restSec: 120,
      sets: [
        TrackSet(setNo: 1, weightKg: 75, reps: 10, done: true),
        TrackSet(setNo: 2, weightKg: 80, reps: 8, done: false),
      ],
    ),
  ];

  final List<MealItem> meals = [
    const MealItem(name: 'Skyr Bowl & Whey Isolate', slot: 'Breakfast', proteinG: 42, carbsG: 38, fatG: 9),
    const MealItem(name: 'Grilled Salmon & Quinoa', slot: 'Lunch', proteinG: 44, carbsG: 52, fatG: 18),
    const MealItem(name: 'Herb Chicken & Sweet Potato', slot: 'Dinner', proteinG: 48, carbsG: 48, fatG: 16),
  ];

  int get totalMealCalories => meals.fold(0, (s, m) => s + m.calories);
  int get totalProteinG => meals.fold(0, (s, m) => s + m.proteinG);
  double get bmi => FitRules.calculateBmi(weightKg, heightCm);

  int get trackCompletionPct {
    int total = 0;
    int done = 0;
    for (final ex in dailyExercises) {
      for (final s in ex.sets) {
        total++;
        if (s.done) done++;
      }
    }
    return FitRules.clampPct(done, total);
  }

  void setTab(int idx) {
    activeIndex = idx;
    notifyListeners();
  }

  void addWater(double delta) {
    waterL = ((waterL + delta) * 100).round() / 100.0;
    notifyListeners();
  }

  void addSteps(int delta) {
    stepsCurrent += delta;
    notifyListeners();
  }

  void toggleSet(TrackSet s) {
    s.done = !s.done;
    notifyListeners();
  }
}
