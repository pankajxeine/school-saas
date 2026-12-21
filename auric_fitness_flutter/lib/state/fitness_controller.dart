import 'package:flutter/foundation.dart';
import '../domain/fit_rules.dart';
import '../models/fitness_models.dart';
import '../services/mock_fitness_api.dart';

class FitnessController extends ChangeNotifier {
  FitnessController({MockFitnessApi? api}) : _api = api ?? const MockFitnessApi();

  final MockFitnessApi _api;
  bool loaded = false;
  String roleView = 'trainee';
  String activeTraineeId = 'tr-priya';
  int activeDayIndex = 0;
  String nutritionPreset = 'recomp';
  String dietStyle = 'High-Protein Mediterranean';

  List<TrainerProfile> trainers = [];
  List<TraineeProfile> trainees = [];
  List<WeeklyVolumeBar> weeklyVolume = [];
  List<TrainingProfileBlueprint> trainingProfiles = [];
  List<WorkoutLog> workouts = [];
  List<DailyTrackDay> dailyTracks = [];
  List<MealEntry> meals = [];
  List<SupplementItem> supplements = [];

  DailyGoalsModel goals = DailyGoalsModel(
    stepsCurrent: 0,
    stepsTarget: 10000,
    caloriesBurned: 0,
    caloriesTarget: 750,
    waterL: 0,
    waterTargetL: 3.2,
    proteinG: 0,
    proteinTargetG: 155,
    activeMin: 0,
    activeMinTarget: 60,
    sleepHrs: 7.4,
    sleepTargetHrs: 8.0,
    streakDays: 12,
    weeklyConsistency: const [90, 95, 85, 100, 92, 88, 84],
  );

  HealthProfileData health = HealthProfileData(
    sex: 'female',
    age: 28,
    heightCm: 168,
    weightKg: 62.4,
    bodyFatPct: 21.8,
    activityLevel: 'high',
    restingHr: 52,
    vo2Max: 47.2,
    hrvMs: 74,
    bloodPressure: '112 / 72',
    readinessScore: 88,
    injuries: '',
    allergies: '',
    logs: [],
  );

  Future<void> initialize() async {
    final json = await _api.fetchStudioState();
    roleView = json['roleView']?.toString() ?? 'trainee';
    activeTraineeId = json['activeTraineeId']?.toString() ?? 'tr-priya';
    activeDayIndex = (json['activeDayIndex'] as num?)?.toInt() ?? 0;

    trainers = (json['trainers'] as List? ?? const [])
        .map((e) => TrainerProfile.fromJson(Map<String, dynamic>.from(e as Map)))
        .toList();
    trainees = (json['trainees'] as List? ?? const [])
        .map((e) => TraineeProfile.fromJson(Map<String, dynamic>.from(e as Map)))
        .toList();
    weeklyVolume = (json['weeklyVolume'] as List? ?? const [])
        .map((e) => WeeklyVolumeBar.fromJson(Map<String, dynamic>.from(e as Map)))
        .toList();
    trainingProfiles = (json['trainingProfiles'] as List? ?? const [])
        .map((e) => TrainingProfileBlueprint.fromJson(Map<String, dynamic>.from(e as Map)))
        .toList();
    workouts = (json['workouts'] as List? ?? const [])
        .map((e) => WorkoutLog.fromJson(Map<String, dynamic>.from(e as Map)))
        .toList();
    dailyTracks = (json['dailyTracks'] as List? ?? const [])
        .map((e) => DailyTrackDay.fromJson(Map<String, dynamic>.from(e as Map)))
        .toList();
    if (json['dailyGoals'] is Map) {
      goals = DailyGoalsModel.fromJson(Map<String, dynamic>.from(json['dailyGoals'] as Map));
    }
    if (json['nutrition'] is Map) {
      final n = Map<String, dynamic>.from(json['nutrition'] as Map);
      nutritionPreset = n['preset']?.toString() ?? 'recomp';
      dietStyle = n['dietStyle']?.toString() ?? 'High-Protein Mediterranean';
      meals = (n['meals'] as List? ?? const [])
          .map((e) => MealEntry.fromJson(Map<String, dynamic>.from(e as Map)))
          .toList();
      supplements = (n['supplements'] as List? ?? const [])
          .map((e) => SupplementItem.fromJson(Map<String, dynamic>.from(e as Map)))
          .toList();
    }
    if (json['health'] is Map) {
      health = HealthProfileData.fromJson(Map<String, dynamic>.from(json['health'] as Map));
    }
    loaded = true;
    notifyListeners();
  }

  Future<void> resetDemo() => initialize();

  TraineeProfile get activeTrainee => trainees.firstWhere(
        (t) => t.id == activeTraineeId,
        orElse: () => trainees.first,
      );

  DailyTrackDay get activeDay =>
      dailyTracks[activeDayIndex.clamp(0, dailyTracks.length - 1).toInt()];

  String coachName(String id) {
    for (final t in trainers) {
      if (t.id == id) return t.name;
    }
    return 'Head Coach';
  }

  void setActiveTrainee(String id) {
    activeTraineeId = id;
    notifyListeners();
  }

  void setRoleView(String role) {
    roleView = role;
    notifyListeners();
  }

  void setActiveDay(int idx) {
    activeDayIndex = idx.clamp(0, dailyTracks.length - 1).toInt();
    notifyListeners();
  }

  void setMacroPreset(String presetKey) {
    nutritionPreset = presetKey;
    final tdee = FitRules.calculateTdee(health);
    final targets = FitRules.computeMacroTargets(tdee, presetKey);
    goals.proteinTargetG = targets.proteinG;
    notifyListeners();
  }

  void incrementGoal({int stepsDelta = 0, int caloriesDelta = 0, double waterDelta = 0, int activeMinDelta = 0}) {
    goals.stepsCurrent += stepsDelta;
    goals.caloriesBurned += caloriesDelta;
    goals.waterL = ((goals.waterL + waterDelta) * 100).round() / 100.0;
    goals.activeMin += activeMinDelta;
    notifyListeners();
  }

  void updateGoalTargets({
    required int stepsTarget,
    required int caloriesTarget,
    required double waterTargetL,
    required int proteinTargetG,
    required int activeMinTarget,
    required double sleepTargetHrs,
  }) {
    goals.stepsTarget = stepsTarget;
    goals.caloriesTarget = caloriesTarget;
    goals.waterTargetL = waterTargetL;
    goals.proteinTargetG = proteinTargetG;
    goals.activeMinTarget = activeMinTarget;
    goals.sleepTargetHrs = sleepTargetHrs;
    notifyListeners();
  }

  void addTrainer({
    required String name,
    required String specialty,
    required String title,
    required List<String> certifications,
    required int experienceYears,
    required String bio,
  }) {
    trainers.insert(
      0,
      TrainerProfile(
        id: 'co-${DateTime.now().microsecondsSinceEpoch}',
        name: name,
        title: title,
        specialty: specialty,
        certifications: certifications,
        experienceYears: experienceYears,
        activeTrainees: 0,
        rating: 5.0,
        availability: 'Mon–Fri · 07:00–15:00',
        outcome: 'New Auric coaching block open',
        bio: bio,
        programs: const ['Custom 12-Wk Plan'],
      ),
    );
    notifyListeners();
  }

  void addTrainee({
    required String name,
    required String coachId,
    required String goal,
    required double weightKg,
    required double bodyFatPct,
    required double benchKg,
    required double squatKg,
  }) {
    trainees.insert(
      0,
      TraineeProfile(
        id: 'tr-${DateTime.now().microsecondsSinceEpoch}',
        name: name,
        goal: goal,
        phase: 'Onboarding · Week 1 of 12',
        coachId: coachId,
        adherencePct: 100,
        weightKg: weightKg,
        weightDeltaKg: 0.0,
        bodyFatPct: bodyFatPct,
        streakDays: 1,
        benchKg: benchKg,
        squatKg: squatKg,
        deadliftKg: squatKg * 1.25,
        run5k: '25:00',
        waistCm: 74,
        chestCm: 94,
        hipCm: 96,
        armCm: 31,
        notes: 'Initial baseline captured.',
      ),
    );
    notifyListeners();
  }

  void addWorkout({
    required String title,
    required String modality,
    required String coachId,
    required int durationMin,
    required int calories,
    required double volumeKg,
    required String notes,
  }) {
    workouts.insert(
      0,
      WorkoutLog(
        id: 'wk-${DateTime.now().microsecondsSinceEpoch}',
        date: '2026-12-21',
        title: title,
        modality: modality,
        coachId: coachId,
        durationMin: durationMin,
        calories: calories,
        volumeKg: volumeKg,
        rpe: 8.0,
        notes: notes,
      ),
    );
    goals.activeMin += durationMin;
    goals.caloriesBurned += calories;
    notifyListeners();
  }

  void deleteWorkout(String id) {
    workouts.removeWhere((w) => w.id == id);
    notifyListeners();
  }

  void toggleSetDone(String exId, int setNo) {
    final ex = activeDay.exercises.firstWhere((e) => e.id == exId);
    final set = ex.sets.firstWhere((s) => s.setNo == setNo);
    set.done = !set.done;
    notifyListeners();
  }

  void adjustSet(String exId, int setNo, {double weightDelta = 0, int repsDelta = 0}) {
    final ex = activeDay.exercises.firstWhere((e) => e.id == exId);
    final set = ex.sets.firstWhere((s) => s.setNo == setNo);
    set.weightKg = (set.weightKg + weightDelta).clamp(0, 500).toDouble();
    set.reps = (set.reps + repsDelta).clamp(1, 100).toInt();
    notifyListeners();
  }

  void addExerciseToActiveDay({
    required String name,
    required String tempo,
    required int restSec,
    required int setsCount,
    required int reps,
    required double weightKg,
  }) {
    final sets = List.generate(
      setsCount.clamp(1, 10).toInt(),
      (i) => ExerciseSet(setNo: i + 1, weightKg: weightKg, reps: reps, done: false),
    );
    activeDay.exercises.add(
      TrackExercise(
        id: 'ex-${DateTime.now().microsecondsSinceEpoch}',
        name: name,
        restSec: restSec,
        tempo: tempo,
        cue: 'Maintain controlled tempo and full range of motion.',
        sets: sets,
      ),
    );
    notifyListeners();
  }

  void completeActiveDay(String feedback) {
    activeDay.completed = true;
    activeDay.feedback = feedback.isEmpty ? 'Completed as prescribed.' : feedback;
    notifyListeners();
  }

  void addMeal({
    required String name,
    required String slot,
    required double proteinG,
    required double carbsG,
    required double fatG,
    required double fiberG,
  }) {
    final kcal = FitRules.calculateMacroCalories(proteinG, carbsG, fatG);
    meals.add(
      MealEntry(
        id: 'ml-${DateTime.now().microsecondsSinceEpoch}',
        slot: slot,
        time: '13:15',
        name: name,
        proteinG: proteinG,
        carbsG: carbsG,
        fatG: fatG,
        fiberG: fiberG,
        calories: kcal,
      ),
    );
    notifyListeners();
  }

  void deleteMeal(String id) {
    meals.removeWhere((m) => m.id == id);
    notifyListeners();
  }

  void toggleSupplement(String id) {
    final sp = supplements.firstWhere((s) => s.id == id);
    sp.taken = !sp.taken;
    notifyListeners();
  }

  void updateBiometrics({
    required double weightKg,
    required double bodyFatPct,
    required int restingHr,
    required int hrvMs,
    required double vo2Max,
    required double sleepHrs,
  }) {
    health.weightKg = weightKg;
    health.bodyFatPct = bodyFatPct;
    health.restingHr = restingHr;
    health.hrvMs = hrvMs;
    health.vo2Max = vo2Max;
    goals.sleepHrs = sleepHrs;
    health.logs.insert(
      0,
      HealthLogEntry(
        date: '2026-12-21',
        weightKg: weightKg,
        restingHr: restingHr,
        hrvMs: hrvMs,
        sleepHrs: sleepHrs,
        energy: hrvMs >= 70 ? 'High' : 'Good',
      ),
    );
    notifyListeners();
  }
}
