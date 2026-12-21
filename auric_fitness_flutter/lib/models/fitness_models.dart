class TrainerProfile {
  const TrainerProfile({
    required this.id,
    required this.name,
    required this.specialty,
    required this.certifications,
    required this.experienceYears,
    required this.activeTrainees,
    required this.outcome,
  });
  final String id;
  final String name;
  final String specialty;
  final String certifications;
  final int experienceYears;
  final int activeTrainees;
  final String outcome;
}

class TraineeProfile {
  const TraineeProfile({
    required this.id,
    required this.name,
    required this.phase,
    required this.goal,
    required this.weightKg,
    required this.bodyFatPct,
    required this.adherencePct,
  });
  final String id;
  final String name;
  final String phase;
  final String goal;
  final double weightKg;
  final double bodyFatPct;
  final int adherencePct;
}

class TrackSet {
  TrackSet({required this.setNo, required this.weightKg, required this.reps, this.done = false});
  final int setNo;
  double weightKg;
  int reps;
  bool done;
}

class PrescribedExercise {
  const PrescribedExercise({
    required this.name,
    required this.tempo,
    required this.restSec,
    required this.sets,
  });
  final String name;
  final String tempo;
  final int restSec;
  final List<TrackSet> sets;
}

class MealItem {
  const MealItem({
    required this.name,
    required this.slot,
    required this.proteinG,
    required this.carbsG,
    required this.fatG,
  });
  final String name;
  final String slot;
  final int proteinG;
  final int carbsG;
  final int fatG;

  int get calories => (proteinG * 4) + (carbsG * 4) + (fatG * 9);
}
