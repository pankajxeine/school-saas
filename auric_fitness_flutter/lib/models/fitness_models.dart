double _d(Object? v, [double f = 0]) => v is num ? v.toDouble() : (double.tryParse(v?.toString() ?? '') ?? f);
int _i(Object? v, [int f = 0]) => v is int ? v : (v is num ? v.toInt() : (int.tryParse(v?.toString() ?? '') ?? f));
String _s(Object? v, [String f = '']) => v?.toString() ?? f;
List<String> _sl(Object? v) => v is List ? v.map((e) => e.toString()).toList() : const [];

class TrainerProfile {
  const TrainerProfile({
    required this.id,
    required this.name,
    required this.title,
    required this.specialty,
    required this.certifications,
    required this.experienceYears,
    required this.activeTrainees,
    required this.rating,
    required this.availability,
    required this.outcome,
    required this.bio,
    required this.programs,
  });

  final String id;
  final String name;
  final String title;
  final String specialty;
  final List<String> certifications;
  final int experienceYears;
  final int activeTrainees;
  final double rating;
  final String availability;
  final String outcome;
  final String bio;
  final List<String> programs;

  factory TrainerProfile.fromJson(Map<String, dynamic> j) => TrainerProfile(
        id: _s(j['id']),
        name: _s(j['name']),
        title: _s(j['title']),
        specialty: _s(j['specialty']),
        certifications: _sl(j['certifications']),
        experienceYears: _i(j['experienceYears']),
        activeTrainees: _i(j['activeTrainees']),
        rating: _d(j['rating'], 4.9),
        availability: _s(j['availability'], 'Mon–Sat · 06:00–14:00'),
        outcome: _s(j['outcome'], 'Proven athlete progression'),
        bio: _s(j['bio']),
        programs: _sl(j['programs']),
      );
}

class TraineeProfile {
  const TraineeProfile({
    required this.id,
    required this.name,
    required this.goal,
    required this.phase,
    required this.coachId,
    required this.adherencePct,
    required this.weightKg,
    required this.weightDeltaKg,
    required this.bodyFatPct,
    required this.streakDays,
    required this.benchKg,
    required this.squatKg,
    required this.deadliftKg,
    required this.run5k,
    required this.waistCm,
    required this.chestCm,
    required this.hipCm,
    required this.armCm,
    required this.notes,
  });

  final String id;
  final String name;
  final String goal;
  final String phase;
  final String coachId;
  final int adherencePct;
  final double weightKg;
  final double weightDeltaKg;
  final double bodyFatPct;
  final int streakDays;
  final double benchKg;
  final double squatKg;
  final double deadliftKg;
  final String run5k;
  final double waistCm;
  final double chestCm;
  final double hipCm;
  final double armCm;
  final String notes;

  factory TraineeProfile.fromJson(Map<String, dynamic> j) {
    final prs = j['prs'] is Map ? Map<String, dynamic>.from(j['prs'] as Map) : const <String, dynamic>{};
    final ms = j['measurements'] is Map ? Map<String, dynamic>.from(j['measurements'] as Map) : const <String, dynamic>{};
    return TraineeProfile(
      id: _s(j['id']),
      name: _s(j['name']),
      goal: _s(j['goal']),
      phase: _s(j['phase']),
      coachId: _s(j['coachId']),
      adherencePct: _i(j['adherencePct'], 90),
      weightKg: _d(j['weightKg']),
      weightDeltaKg: _d(j['weightDeltaKg']),
      bodyFatPct: _d(j['bodyFatPct']),
      streakDays: _i(j['streakDays']),
      benchKg: _d(prs['benchKg']),
      squatKg: _d(prs['squatKg']),
      deadliftKg: _d(prs['deadliftKg']),
      run5k: _s(prs['run5k'], '24:00'),
      waistCm: _d(ms['waistCm'], 72),
      chestCm: _d(ms['chestCm'], 92),
      hipCm: _d(ms['hipCm'], 96),
      armCm: _d(ms['armCm'], 31),
      notes: _s(j['notes']),
    );
  }
}

class WeeklyVolumeBar {
  const WeeklyVolumeBar({required this.day, required this.minutes, required this.kcal, required this.label});
  final String day;
  final int minutes;
  final int kcal;
  final String label;

  factory WeeklyVolumeBar.fromJson(Map<String, dynamic> j) => WeeklyVolumeBar(
        day: _s(j['day']),
        minutes: _i(j['minutes']),
        kcal: _i(j['kcal']),
        label: _s(j['label']),
      );
}

class TrainingProfileBlueprint {
  const TrainingProfileBlueprint({
    required this.id,
    required this.modality,
    required this.title,
    required this.frequency,
    required this.avgDuration,
    required this.focus,
    required this.equipment,
    required this.targetZone,
  });

  final String id;
  final String modality;
  final String title;
  final String frequency;
  final String avgDuration;
  final String focus;
  final String equipment;
  final String targetZone;

  factory TrainingProfileBlueprint.fromJson(Map<String, dynamic> j) => TrainingProfileBlueprint(
        id: _s(j['id']),
        modality: _s(j['modality']),
        title: _s(j['title']),
        frequency: _s(j['frequency']),
        avgDuration: _s(j['avgDuration']),
        focus: _s(j['focus']),
        equipment: _s(j['equipment']),
        targetZone: _s(j['targetZone']),
      );
}

class WorkoutLog {
  const WorkoutLog({
    required this.id,
    required this.date,
    required this.title,
    required this.modality,
    required this.coachId,
    required this.durationMin,
    required this.calories,
    required this.volumeKg,
    required this.rpe,
    required this.notes,
  });

  final String id;
  final String date;
  final String title;
  final String modality;
  final String coachId;
  final int durationMin;
  final int calories;
  final double volumeKg;
  final double rpe;
  final String notes;

  factory WorkoutLog.fromJson(Map<String, dynamic> j) => WorkoutLog(
        id: _s(j['id']),
        date: _s(j['date']),
        title: _s(j['title']),
        modality: _s(j['modality']),
        coachId: _s(j['coachId']),
        durationMin: _i(j['durationMin']),
        calories: _i(j['calories']),
        volumeKg: _d(j['volumeKg']),
        rpe: _d(j['rpe'], 8.0),
        notes: _s(j['notes']),
      );
}

class ExerciseSet {
  ExerciseSet({required this.setNo, required this.weightKg, required this.reps, required this.done});
  final int setNo;
  double weightKg;
  int reps;
  bool done;

  factory ExerciseSet.fromJson(Map<String, dynamic> j) => ExerciseSet(
        setNo: _i(j['setNo'], 1),
        weightKg: _d(j['weightKg']),
        reps: _i(j['reps']),
        done: j['done'] == true,
      );
}

class TrackExercise {
  TrackExercise({
    required this.id,
    required this.name,
    required this.restSec,
    required this.tempo,
    required this.cue,
    required this.sets,
    this.catalogId = '',
    this.primaryMuscle = 'Chest',
    this.secondaryMuscles = const [],
    this.equipment = 'Barbell',
    this.alternativeIds = const [],
  });

  final String id;
  final String name;
  final int restSec;
  final String tempo;
  final String cue;
  final List<ExerciseSet> sets;
  final String catalogId;
  final String primaryMuscle;
  final List<String> secondaryMuscles;
  final String equipment;
  final List<String> alternativeIds;

  List<String> get allMuscles => [primaryMuscle, ...secondaryMuscles];

  factory TrackExercise.fromJson(Map<String, dynamic> j) => TrackExercise(
        id: _s(j['id']),
        name: _s(j['name']),
        restSec: _i(j['restSec'], 90),
        tempo: _s(j['tempo'], '3-1-1-0'),
        cue: _s(j['cue']),
        catalogId: _s(j['catalogId']),
        primaryMuscle: _s(j['primaryMuscle'], 'Chest'),
        secondaryMuscles: (j['secondaryMuscles'] as List? ?? const []).map((e) => e.toString()).toList(),
        equipment: _s(j['equipment'], 'Barbell'),
        alternativeIds: (j['alternativeIds'] as List? ?? const []).map((e) => e.toString()).toList(),
        sets: (j['sets'] as List? ?? const [])
            .map((e) => ExerciseSet.fromJson(Map<String, dynamic>.from(e as Map)))
            .toList(),
      );
}

class ProgramDay {
  const ProgramDay({
    required this.title,
    required this.modality,
    required this.targetMin,
    required this.targetMuscles,
    required this.exerciseIds,
  });

  final String title;
  final String modality;
  final int targetMin;
  final List<String> targetMuscles;
  final List<String> exerciseIds;
}

class CustomProgram {
  const CustomProgram({
    required this.id,
    required this.name,
    required this.level,
    required this.weeks,
    required this.description,
    required this.days,
  });

  final String id;
  final String name;
  final String level;
  final int weeks;
  final String description;
  final List<ProgramDay> days;
}

class DailyTrackDay {
  DailyTrackDay({
    required this.dayKey,
    required this.dow,
    required this.num,
    required this.tag,
    required this.sessionTitle,
    required this.modality,
    required this.coachId,
    required this.targetMin,
    required this.trainerCue,
    required this.feedback,
    required this.completed,
    required this.exercises,
  });

  final String dayKey;
  final String dow;
  final String num;
  final String tag;
  final String sessionTitle;
  final String modality;
  final String coachId;
  final int targetMin;
  final String trainerCue;
  String feedback;
  bool completed;
  final List<TrackExercise> exercises;

  factory DailyTrackDay.fromJson(Map<String, dynamic> j) => DailyTrackDay(
        dayKey: _s(j['dayKey']),
        dow: _s(j['dow']),
        num: _s(j['num']),
        tag: _s(j['tag']),
        sessionTitle: _s(j['sessionTitle']),
        modality: _s(j['modality']),
        coachId: _s(j['coachId']),
        targetMin: _i(j['targetMin'], 60),
        trainerCue: _s(j['trainerCue']),
        feedback: _s(j['feedback']),
        completed: j['completed'] == true,
        exercises: (j['exercises'] as List? ?? const [])
            .map((e) => TrackExercise.fromJson(Map<String, dynamic>.from(e as Map)))
            .toList(),
      );
}

class DailyGoalsModel {
  DailyGoalsModel({
    required this.stepsCurrent,
    required this.stepsTarget,
    required this.caloriesBurned,
    required this.caloriesTarget,
    required this.waterL,
    required this.waterTargetL,
    required this.proteinG,
    required this.proteinTargetG,
    required this.activeMin,
    required this.activeMinTarget,
    required this.sleepHrs,
    required this.sleepTargetHrs,
    required this.streakDays,
    required this.weeklyConsistency,
  });

  int stepsCurrent;
  int stepsTarget;
  int caloriesBurned;
  int caloriesTarget;
  double waterL;
  double waterTargetL;
  int proteinG;
  int proteinTargetG;
  int activeMin;
  int activeMinTarget;
  double sleepHrs;
  double sleepTargetHrs;
  int streakDays;
  List<int> weeklyConsistency;

  factory DailyGoalsModel.fromJson(Map<String, dynamic> j) => DailyGoalsModel(
        stepsCurrent: _i(j['stepsCurrent']),
        stepsTarget: _i(j['stepsTarget'], 10000),
        caloriesBurned: _i(j['caloriesBurned']),
        caloriesTarget: _i(j['caloriesTarget'], 750),
        waterL: _d(j['waterL']),
        waterTargetL: _d(j['waterTargetL'], 3.2),
        proteinG: _i(j['proteinG']),
        proteinTargetG: _i(j['proteinTargetG'], 155),
        activeMin: _i(j['activeMin']),
        activeMinTarget: _i(j['activeMinTarget'], 60),
        sleepHrs: _d(j['sleepHrs'], 7.4),
        sleepTargetHrs: _d(j['sleepTargetHrs'], 8.0),
        streakDays: _i(j['streakDays'], 12),
        weeklyConsistency: (j['weeklyConsistency'] as List? ?? const []).map((e) => _i(e)).toList(),
      );
}

class MealEntry {
  const MealEntry({
    required this.id,
    required this.slot,
    required this.time,
    required this.name,
    required this.proteinG,
    required this.carbsG,
    required this.fatG,
    required this.fiberG,
    required this.calories,
  });

  final String id;
  final String slot;
  final String time;
  final String name;
  final double proteinG;
  final double carbsG;
  final double fatG;
  final double fiberG;
  final int calories;

  factory MealEntry.fromJson(Map<String, dynamic> j) => MealEntry(
        id: _s(j['id']),
        slot: _s(j['slot']),
        time: _s(j['time']),
        name: _s(j['name']),
        proteinG: _d(j['proteinG']),
        carbsG: _d(j['carbsG']),
        fatG: _d(j['fatG']),
        fiberG: _d(j['fiberG']),
        calories: _i(j['calories']),
      );
}

class SupplementItem {
  SupplementItem({required this.id, required this.name, required this.dose, required this.taken});
  final String id;
  final String name;
  final String dose;
  bool taken;

  factory SupplementItem.fromJson(Map<String, dynamic> j) => SupplementItem(
        id: _s(j['id']),
        name: _s(j['name']),
        dose: _s(j['dose']),
        taken: j['taken'] == true,
      );
}

class HealthLogEntry {
  const HealthLogEntry({
    required this.date,
    required this.weightKg,
    required this.restingHr,
    required this.hrvMs,
    required this.sleepHrs,
    required this.energy,
  });

  final String date;
  final double weightKg;
  final int restingHr;
  final int hrvMs;
  final double sleepHrs;
  final String energy;

  factory HealthLogEntry.fromJson(Map<String, dynamic> j) => HealthLogEntry(
        date: _s(j['date']),
        weightKg: _d(j['weightKg']),
        restingHr: _i(j['restingHr']),
        hrvMs: _i(j['hrvMs']),
        sleepHrs: _d(j['sleepHrs']),
        energy: _s(j['energy'], 'Good'),
      );
}

class HealthProfileData {
  HealthProfileData({
    required this.sex,
    required this.age,
    required this.heightCm,
    required this.weightKg,
    required this.bodyFatPct,
    required this.activityLevel,
    required this.restingHr,
    required this.vo2Max,
    required this.hrvMs,
    required this.bloodPressure,
    required this.readinessScore,
    required this.injuries,
    required this.allergies,
    required this.logs,
  });

  String sex;
  int age;
  double heightCm;
  double weightKg;
  double bodyFatPct;
  String activityLevel;
  int restingHr;
  double vo2Max;
  int hrvMs;
  String bloodPressure;
  int readinessScore;
  String injuries;
  String allergies;
  final List<HealthLogEntry> logs;

  factory HealthProfileData.fromJson(Map<String, dynamic> j) => HealthProfileData(
        sex: _s(j['sex'], 'female'),
        age: _i(j['age'], 28),
        heightCm: _d(j['heightCm'], 168),
        weightKg: _d(j['weightKg'], 62.4),
        bodyFatPct: _d(j['bodyFatPct'], 21.8),
        activityLevel: _s(j['activityLevel'], 'high'),
        restingHr: _i(j['restingHr'], 52),
        vo2Max: _d(j['vo2Max'], 47.2),
        hrvMs: _i(j['hrvMs'], 74),
        bloodPressure: _s(j['bloodPressure'], '112 / 72'),
        readinessScore: _i(j['readinessScore'], 88),
        injuries: _s(j['injuries']),
        allergies: _s(j['allergies']),
        logs: (j['logs'] as List? ?? const [])
            .map((e) => HealthLogEntry.fromJson(Map<String, dynamic>.from(e as Map)))
            .toList(),
      );
}
