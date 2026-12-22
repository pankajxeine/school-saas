import 'package:flutter/foundation.dart';
import '../data/exercise_catalog.dart';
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
  final Set<String> trackMuscleFilters = {};
  List<CustomProgram> programs = [];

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
        .map(_enrichDay)
        .toList();
    programs = _seedPrograms();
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

  DailyTrackDay _enrichDay(DailyTrackDay d) {
    final enriched = d.exercises.map((ex) {
      final meta = ExerciseCatalog.inferFromName(ex.name);
      if (meta == null) return ex;
      return TrackExercise(
        id: ex.id,
        name: ex.name,
        restSec: ex.restSec,
        tempo: ex.tempo,
        cue: ex.cue.isEmpty ? meta.cue : ex.cue,
        sets: ex.sets,
        catalogId: ex.catalogId.isEmpty ? meta.id : ex.catalogId,
        primaryMuscle: meta.primaryMuscle,
        secondaryMuscles: meta.secondaryMuscles,
        equipment: meta.equipment,
        alternativeIds: meta.alternativeIds,
      );
    }).toList();
    return DailyTrackDay(
      dayKey: d.dayKey,
      dow: d.dow,
      num: d.num,
      tag: d.tag,
      sessionTitle: d.sessionTitle,
      modality: d.modality,
      coachId: d.coachId,
      targetMin: d.targetMin,
      trainerCue: d.trainerCue,
      feedback: d.feedback,
      completed: d.completed,
      exercises: enriched,
    );
  }

  List<CustomProgram> _seedPrograms() => const [
        CustomProgram(
          id: 'prog-ppl',
          name: 'Auric Push / Pull / Legs',
          level: 'Intermediate · Hypertrophy',
          weeks: 8,
          description: 'Classic high-frequency 6-day or rotating split balancing chest, back, shoulders, legs, glutes, biceps, and triceps.',
          days: [
            ProgramDay(title: 'Push Power', modality: 'Weight Training', targetMin: 65, targetMuscles: ['Chest', 'Shoulders', 'Triceps'], exerciseIds: ['ch-bench', 'ch-incline-db', 'sh-db-press', 'sh-lateral', 'tr-overhead', 'tr-pushdown']),
            ProgramDay(title: 'Pull Strength', modality: 'Weight Training', targetMin: 60, targetMuscles: ['Back', 'Biceps', 'Shoulders'], exerciseIds: ['bk-pullup', 'bk-bb-row', 'bk-cable-row', 'sh-face-pull', 'bi-bb-curl', 'bi-hammer-curl']),
            ProgramDay(title: 'Legs & Glutes', modality: 'Weight Training', targetMin: 70, targetMuscles: ['Legs', 'Glutes', 'Core'], exerciseIds: ['lg-squat', 'gl-rdl', 'gl-hip-thrust', 'lg-bulgarian', 'lg-leg-ext', 'co-hanging-raise']),
            ProgramDay(title: 'Arms & Conditioning', modality: 'Cross-Training', targetMin: 55, targetMuscles: ['Arms', 'Biceps', 'Triceps', 'Cardio'], exerciseIds: ['ar-close-bench', 'bi-incline-curl', 'tr-skull', 'bi-cable-curl', 'tr-dips', 'co-kb-swing']),
          ],
        ),
        CustomProgram(
          id: 'prog-arnold',
          name: 'Sculpt & Arms (Chest/Back + Shoulders/Arms)',
          level: 'Intermediate–Advanced',
          weeks: 6,
          description: 'Antagonist pairing maximizing arm hypertrophy with dedicated Biceps + Triceps supersets alongside Chest/Back and Lower.',
          days: [
            ProgramDay(title: 'Chest & Back Antagonist', modality: 'Weight Training', targetMin: 65, targetMuscles: ['Chest', 'Back'], exerciseIds: ['ch-incline-db', 'bk-pullup', 'ch-cable-fly', 'bk-db-row', 'ch-machine-press', 'bk-lat-pull']),
            ProgramDay(title: 'Shoulders, Biceps & Triceps', modality: 'Weight Training', targetMin: 60, targetMuscles: ['Shoulders', 'Biceps', 'Triceps', 'Arms'], exerciseIds: ['sh-ohp', 'sh-lateral', 'ar-close-bench', 'bi-bb-curl', 'tr-overhead', 'bi-hammer-curl', 'tr-pushdown']),
            ProgramDay(title: 'Lower Sculpt', modality: 'Weight Training', targetMin: 65, targetMuscles: ['Legs', 'Glutes', 'Core'], exerciseIds: ['lg-front-squat', 'gl-hip-thrust', 'gl-rdl', 'lg-ham-curl', 'co-cable-crunch']),
          ],
        ),
        CustomProgram(
          id: 'prog-upper-lower',
          name: 'Upper / Lower Athletic',
          level: 'All Levels · 4 Days/Wk',
          weeks: 12,
          description: 'Sustainable four-day block delivering balanced strength progression, joint-friendly alternatives, and core stability.',
          days: [
            ProgramDay(title: 'Upper A (Strength)', modality: 'Weight Training', targetMin: 60, targetMuscles: ['Chest', 'Back', 'Shoulders', 'Arms'], exerciseIds: ['ch-bench', 'bk-bb-row', 'sh-db-press', 'bi-bb-curl', 'tr-pushdown']),
            ProgramDay(title: 'Lower A (Quad & Glute)', modality: 'Weight Training', targetMin: 60, targetMuscles: ['Legs', 'Glutes', 'Core'], exerciseIds: ['lg-squat', 'gl-rdl', 'lg-leg-press', 'lg-leg-ext', 'co-pallof']),
            ProgramDay(title: 'Upper B (Hypertrophy)', modality: 'Cross-Training', targetMin: 55, targetMuscles: ['Chest', 'Back', 'Biceps', 'Triceps'], exerciseIds: ['ch-incline-db', 'bk-lat-pull', 'sh-face-pull', 'bi-incline-curl', 'tr-overhead']),
            ProgramDay(title: 'Lower B & Conditioning', modality: 'HIIT', targetMin: 50, targetMuscles: ['Glutes', 'Legs', 'Cardio', 'Core'], exerciseIds: ['gl-hip-thrust', 'lg-bulgarian', 'co-kb-swing', 'cd-sled', 'co-hanging-raise']),
          ],
        ),
      ];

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

  void toggleTrackMuscleFilter(String muscle) {
    if (trackMuscleFilters.contains(muscle)) {
      trackMuscleFilters.remove(muscle);
    } else {
      trackMuscleFilters.add(muscle);
    }
    notifyListeners();
  }

  void clearTrackMuscleFilter() {
    trackMuscleFilters.clear();
    notifyListeners();
  }

  void addExerciseToActiveDay({
    required String name,
    required String tempo,
    required int restSec,
    required int setsCount,
    required int reps,
    required double weightKg,
    String primaryMuscle = 'Chest',
    List<String> secondaryMuscles = const [],
    String equipment = 'Custom',
  }) {
    final sets = List.generate(
      setsCount.clamp(1, 10).toInt(),
      (i) => ExerciseSet(setNo: i + 1, weightKg: weightKg, reps: reps, done: false),
    );
    final meta = ExerciseCatalog.inferFromName(name);
    activeDay.exercises.add(
      TrackExercise(
        id: 'ex-${DateTime.now().microsecondsSinceEpoch}',
        name: name,
        restSec: restSec,
        tempo: tempo,
        cue: meta?.cue ?? 'Maintain controlled tempo and full range of motion.',
        catalogId: meta?.id ?? '',
        primaryMuscle: primaryMuscle == 'Chest' && meta != null ? meta.primaryMuscle : primaryMuscle,
        secondaryMuscles: secondaryMuscles.isEmpty && meta != null ? meta.secondaryMuscles : secondaryMuscles,
        equipment: equipment == 'Custom' && meta != null ? meta.equipment : equipment,
        alternativeIds: meta?.alternativeIds ?? const [],
        sets: sets,
      ),
    );
    notifyListeners();
  }

  void addExerciseFromCatalog(ExerciseCatalogItem item) {
    final sets = List.generate(
      item.defaultSets.clamp(1, 8).toInt(),
      (i) => ExerciseSet(setNo: i + 1, weightKg: item.defaultWeightKg, reps: item.defaultReps, done: false),
    );
    activeDay.exercises.add(
      TrackExercise(
        id: 'ex-${DateTime.now().microsecondsSinceEpoch}-${item.id}',
        name: item.name,
        restSec: item.restSec,
        tempo: item.tempo,
        cue: item.cue,
        catalogId: item.id,
        primaryMuscle: item.primaryMuscle,
        secondaryMuscles: item.secondaryMuscles,
        equipment: item.equipment,
        alternativeIds: item.alternativeIds,
        sets: sets,
      ),
    );
    notifyListeners();
  }

  void swapExerciseAlternative(String exId, ExerciseCatalogItem alt) {
    final idx = activeDay.exercises.indexWhere((e) => e.id == exId);
    if (idx < 0) return;
    final old = activeDay.exercises[idx];
    final nextSets = old.sets.isNotEmpty
        ? old.sets
            .map((s) => ExerciseSet(setNo: s.setNo, weightKg: alt.defaultWeightKg, reps: s.reps, done: s.done))
            .toList()
        : List.generate(
            alt.defaultSets,
            (i) => ExerciseSet(setNo: i + 1, weightKg: alt.defaultWeightKg, reps: alt.defaultReps, done: false),
          );
    activeDay.exercises[idx] = TrackExercise(
      id: old.id,
      name: alt.name,
      restSec: alt.restSec,
      tempo: alt.tempo,
      cue: alt.cue,
      catalogId: alt.id,
      primaryMuscle: alt.primaryMuscle,
      secondaryMuscles: alt.secondaryMuscles,
      equipment: alt.equipment,
      alternativeIds: alt.alternativeIds,
      sets: nextSets,
    );
    notifyListeners();
  }

  void removeExercise(String exId) {
    activeDay.exercises.removeWhere((e) => e.id == exId);
    notifyListeners();
  }

  void moveExercise(String exId, int delta) {
    final idx = activeDay.exercises.indexWhere((e) => e.id == exId);
    if (idx < 0) return;
    final next = (idx + delta).clamp(0, activeDay.exercises.length - 1).toInt();
    if (next == idx) return;
    final item = activeDay.exercises.removeAt(idx);
    activeDay.exercises.insert(next, item);
    notifyListeners();
  }

  void addSetToExercise(String exId) {
    final ex = activeDay.exercises.firstWhere((e) => e.id == exId);
    final last = ex.sets.isNotEmpty ? ex.sets.last : ExerciseSet(setNo: 0, weightKg: 20, reps: 10, done: false);
    ex.sets.add(ExerciseSet(setNo: ex.sets.length + 1, weightKg: last.weightKg, reps: last.reps, done: false));
    notifyListeners();
  }

  void removeSetFromExercise(String exId) {
    final ex = activeDay.exercises.firstWhere((e) => e.id == exId);
    if (ex.sets.length > 1) {
      ex.sets.removeLast();
      notifyListeners();
    }
  }

  void applySplitCombo(SplitComboPreset combo, {bool replaceDay = true}) {
    final idx = activeDayIndex.clamp(0, dailyTracks.length - 1).toInt();
    final old = dailyTracks[idx];
    final built = <TrackExercise>[];
    var seq = 0;
    for (final id in combo.exerciseIds) {
      final item = ExerciseCatalog.byId(id);
      if (item == null) continue;
      seq += 1;
      built.add(
        TrackExercise(
          id: 'ex-${DateTime.now().microsecondsSinceEpoch}-$seq',
          name: item.name,
          restSec: item.restSec,
          tempo: item.tempo,
          cue: item.cue,
          catalogId: item.id,
          primaryMuscle: item.primaryMuscle,
          secondaryMuscles: item.secondaryMuscles,
          equipment: item.equipment,
          alternativeIds: item.alternativeIds,
          sets: List.generate(
            item.defaultSets,
            (i) => ExerciseSet(setNo: i + 1, weightKg: item.defaultWeightKg, reps: item.defaultReps, done: false),
          ),
        ),
      );
    }
    if (replaceDay) {
      dailyTracks[idx] = DailyTrackDay(
        dayKey: old.dayKey,
        dow: old.dow,
        num: old.num,
        tag: combo.targetMuscles.take(2).join('/'),
        sessionTitle: combo.name,
        modality: combo.modality,
        coachId: old.coachId,
        targetMin: combo.targetMin,
        trainerCue: combo.subtitle,
        feedback: '',
        completed: false,
        exercises: built,
      );
      trackMuscleFilters.clear();
    } else {
      old.exercises.addAll(built);
    }
    notifyListeners();
  }

  void applyProgramDayToTrack(ProgramDay day) {
    applySplitCombo(
      SplitComboPreset(
        id: 'prog-${DateTime.now().microsecondsSinceEpoch}',
        name: day.title,
        subtitle: 'Deployed from Weekly Programs · ${day.targetMuscles.join(" + ")}',
        targetMuscles: day.targetMuscles,
        modality: day.modality,
        targetMin: day.targetMin,
        exerciseIds: day.exerciseIds,
      ),
      replaceDay: true,
    );
  }

  void createCustomProgram({
    required String name,
    required String description,
    required int weeks,
    required List<String> focusMuscles,
  }) {
    final matching = ExerciseCatalog.exercises
        .where((e) => focusMuscles.contains(e.primaryMuscle) || e.secondaryMuscles.any(focusMuscles.contains))
        .take(6)
        .map((e) => e.id)
        .toList();
    programs.insert(
      0,
      CustomProgram(
        id: 'prog-${DateTime.now().microsecondsSinceEpoch}',
        name: name,
        level: 'Custom Studio Split',
        weeks: weeks,
        description: description,
        days: [
          ProgramDay(
            title: '${focusMuscles.join(" + ")} Session',
            modality: 'Weight Training',
            targetMin: 60,
            targetMuscles: focusMuscles,
            exerciseIds: matching.isEmpty ? ['ch-bench', 'bk-bb-row', 'bi-bb-curl', 'tr-pushdown'] : matching,
          ),
        ],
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
