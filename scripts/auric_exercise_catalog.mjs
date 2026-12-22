/* Auric Athletics Flutter — Comprehensive multi-muscle Exercise Catalog, alternatives & split combos. */
export function addAuricExerciseCatalog(add) {
  add('lib/data/exercise_catalog.dart', 'data', 'dart', '40+ categorized exercises across 10 muscle groups with alternatives, secondary muscles & multi-muscle split combos', `
class ExerciseCatalogItem {
  const ExerciseCatalogItem({
    required this.id,
    required this.name,
    required this.primaryMuscle,
    required this.secondaryMuscles,
    required this.equipment,
    required this.difficulty,
    required this.mechanics,
    required this.defaultSets,
    required this.defaultReps,
    required this.defaultWeightKg,
    required this.restSec,
    required this.tempo,
    required this.cue,
    required this.alternativeIds,
  });

  final String id;
  final String name;
  final String primaryMuscle;
  final List<String> secondaryMuscles;
  final String equipment;
  final String difficulty;
  final String mechanics;
  final int defaultSets;
  final int defaultReps;
  final double defaultWeightKg;
  final int restSec;
  final String tempo;
  final String cue;
  final List<String> alternativeIds;

  List<String> get allMuscles => [primaryMuscle, ...secondaryMuscles];
}

class SplitComboPreset {
  const SplitComboPreset({
    required this.id,
    required this.name,
    required this.subtitle,
    required this.targetMuscles,
    required this.modality,
    required this.targetMin,
    required this.exerciseIds,
  });

  final String id;
  final String name;
  final String subtitle;
  final List<String> targetMuscles;
  final String modality;
  final int targetMin;
  final List<String> exerciseIds;
}

class ExerciseCatalog {
  const ExerciseCatalog._();

  static const List<String> muscleGroups = [
    'Chest',
    'Back',
    'Legs',
    'Shoulders',
    'Biceps',
    'Triceps',
    'Arms',
    'Core',
    'Glutes',
    'Cardio',
  ];

  static const List<String> equipmentTypes = [
    'All',
    'Barbell',
    'Dumbbell',
    'Cable',
    'Machine',
    'Bodyweight',
    'Kettlebell',
  ];

  static const List<ExerciseCatalogItem> exercises = [
    /* ---------- CHEST (5) ---------- */
    ExerciseCatalogItem(
      id: 'ch-bench',
      name: 'Barbell Flat Bench Press',
      primaryMuscle: 'Chest',
      secondaryMuscles: ['Triceps', 'Shoulders'],
      equipment: 'Barbell',
      difficulty: 'Intermediate',
      mechanics: 'Compound',
      defaultSets: 4,
      defaultReps: 6,
      defaultWeightKg: 80,
      restSec: 120,
      tempo: '3-1-1-0',
      cue: 'Retract scapulae, plant heels firmly, drive bar slightly back toward shoulders.',
      alternativeIds: ['ch-db-bench', 'ch-machine-press', 'ch-pushup'],
    ),
    ExerciseCatalogItem(
      id: 'ch-incline-db',
      name: 'Incline Dumbbell Press',
      primaryMuscle: 'Chest',
      secondaryMuscles: ['Shoulders', 'Triceps'],
      equipment: 'Dumbbell',
      difficulty: 'Intermediate',
      mechanics: 'Compound',
      defaultSets: 4,
      defaultReps: 10,
      defaultWeightKg: 28,
      restSec: 90,
      tempo: '3-1-1-0',
      cue: 'Set bench to 30 degrees; lower dumbbells to upper chest with controlled elbows.',
      alternativeIds: ['ch-bench', 'ch-machine-press', 'ch-cable-fly'],
    ),
    ExerciseCatalogItem(
      id: 'ch-db-bench',
      name: 'Dumbbell Flat Press',
      primaryMuscle: 'Chest',
      secondaryMuscles: ['Triceps', 'Shoulders'],
      equipment: 'Dumbbell',
      difficulty: 'Beginner',
      mechanics: 'Compound',
      defaultSets: 3,
      defaultReps: 10,
      defaultWeightKg: 26,
      restSec: 90,
      tempo: '3-0-1-0',
      cue: 'Press smoothly without clanking bells; keep wrists neutral over elbows.',
      alternativeIds: ['ch-bench', 'ch-pushup', 'ch-machine-press'],
    ),
    ExerciseCatalogItem(
      id: 'ch-cable-fly',
      name: 'High-to-Low Cable Fly',
      primaryMuscle: 'Chest',
      secondaryMuscles: ['Shoulders'],
      equipment: 'Cable',
      difficulty: 'Beginner',
      mechanics: 'Isolation',
      defaultSets: 3,
      defaultReps: 14,
      defaultWeightKg: 15,
      restSec: 60,
      tempo: '2-1-2-1',
      cue: 'Keep a soft bend in elbows and squeeze forearms together at lower midline.',
      alternativeIds: ['ch-incline-db', 'ch-pushup', 'ch-db-bench'],
    ),
    ExerciseCatalogItem(
      id: 'ch-machine-press',
      name: 'Converging Chest Press Machine',
      primaryMuscle: 'Chest',
      secondaryMuscles: ['Triceps', 'Shoulders'],
      equipment: 'Machine',
      difficulty: 'Beginner',
      mechanics: 'Compound',
      defaultSets: 3,
      defaultReps: 12,
      defaultWeightKg: 55,
      restSec: 75,
      tempo: '3-0-1-1',
      cue: 'Align handles with mid-chest; lock shoulders down against the pad.',
      alternativeIds: ['ch-bench', 'ch-db-bench', 'ch-incline-db'],
    ),
    ExerciseCatalogItem(
      id: 'ch-pushup',
      name: 'Weighted Deficit Push-Up',
      primaryMuscle: 'Chest',
      secondaryMuscles: ['Triceps', 'Core', 'Shoulders'],
      equipment: 'Bodyweight',
      difficulty: 'Intermediate',
      mechanics: 'Compound',
      defaultSets: 3,
      defaultReps: 12,
      defaultWeightKg: 10,
      restSec: 60,
      tempo: '3-1-1-0',
      cue: 'Maintain rigid plank line and pause briefly below hand height.',
      alternativeIds: ['ch-db-bench', 'ch-bench', 'ch-cable-fly'],
    ),

    /* ---------- BACK (5) ---------- */
    ExerciseCatalogItem(
      id: 'bk-pullup',
      name: 'Weighted Pull-Up',
      primaryMuscle: 'Back',
      secondaryMuscles: ['Biceps', 'Arms', 'Core'],
      equipment: 'Bodyweight',
      difficulty: 'Advanced',
      mechanics: 'Compound',
      defaultSets: 4,
      defaultReps: 6,
      defaultWeightKg: 15,
      restSec: 120,
      tempo: '2-1-1-1',
      cue: 'Initiate by depressing lats; pull collarbones toward the bar without kipping.',
      alternativeIds: ['bk-lat-pull', 'bk-bb-row', 'bk-cable-row'],
    ),
    ExerciseCatalogItem(
      id: 'bk-bb-row',
      name: 'Bent-Over Barbell Row',
      primaryMuscle: 'Back',
      secondaryMuscles: ['Biceps', 'Arms', 'Glutes', 'Core'],
      equipment: 'Barbell',
      difficulty: 'Intermediate',
      mechanics: 'Compound',
      defaultSets: 4,
      defaultReps: 8,
      defaultWeightKg: 70,
      restSec: 105,
      tempo: '2-1-1-0',
      cue: 'Hinge to 45 degrees with flat spine; row bar cleanly to lower sternum.',
      alternativeIds: ['bk-db-row', 'bk-cable-row', 'bk-lat-pull'],
    ),
    ExerciseCatalogItem(
      id: 'bk-lat-pull',
      name: 'Wide-Grip Lat Pulldown',
      primaryMuscle: 'Back',
      secondaryMuscles: ['Biceps', 'Arms'],
      equipment: 'Cable',
      difficulty: 'Beginner',
      mechanics: 'Compound',
      defaultSets: 3,
      defaultReps: 12,
      defaultWeightKg: 52.5,
      restSec: 75,
      tempo: '3-1-1-0',
      cue: 'Drive elbows straight down toward pockets and pause briefly at collarbone.',
      alternativeIds: ['bk-pullup', 'bk-cable-row', 'bk-db-row'],
    ),
    ExerciseCatalogItem(
      id: 'bk-db-row',
      name: 'Single-Arm Dumbbell Row',
      primaryMuscle: 'Back',
      secondaryMuscles: ['Biceps', 'Arms', 'Core'],
      equipment: 'Dumbbell',
      difficulty: 'Beginner',
      mechanics: 'Compound',
      defaultSets: 3,
      defaultReps: 10,
      defaultWeightKg: 30,
      restSec: 75,
      tempo: '2-1-1-1',
      cue: 'Arc dumbbell toward hip crease while resisting torso rotation.',
      alternativeIds: ['bk-bb-row', 'bk-cable-row', 'bk-lat-pull'],
    ),
    ExerciseCatalogItem(
      id: 'bk-cable-row',
      name: 'Seated Neutral-Grip Cable Row',
      primaryMuscle: 'Back',
      secondaryMuscles: ['Biceps', 'Shoulders'],
      equipment: 'Cable',
      difficulty: 'Beginner',
      mechanics: 'Compound',
      defaultSets: 3,
      defaultReps: 12,
      defaultWeightKg: 55,
      restSec: 75,
      tempo: '2-1-2-1',
      cue: 'Allow slight scapular stretch forward, then pinch shoulder blades firmly.',
      alternativeIds: ['bk-bb-row', 'bk-db-row', 'bk-lat-pull'],
    ),

    /* ---------- LEGS (5) ---------- */
    ExerciseCatalogItem(
      id: 'lg-squat',
      name: 'Barbell Back Squat',
      primaryMuscle: 'Legs',
      secondaryMuscles: ['Glutes', 'Core'],
      equipment: 'Barbell',
      difficulty: 'Intermediate',
      mechanics: 'Compound',
      defaultSets: 4,
      defaultReps: 5,
      defaultWeightKg: 100,
      restSec: 150,
      tempo: '3-1-1-0',
      cue: 'Brace 360 degrees into belt; track knees smoothly over mid-foot below parallel.',
      alternativeIds: ['lg-front-squat', 'lg-leg-press', 'lg-bulgarian'],
    ),
    ExerciseCatalogItem(
      id: 'lg-front-squat',
      name: 'Goblet / Front Squat',
      primaryMuscle: 'Legs',
      secondaryMuscles: ['Glutes', 'Core'],
      equipment: 'Dumbbell',
      difficulty: 'Beginner',
      mechanics: 'Compound',
      defaultSets: 3,
      defaultReps: 10,
      defaultWeightKg: 32,
      restSec: 90,
      tempo: '3-1-1-0',
      cue: 'Keep torso tall and elbows tucked between thighs at bottom depth.',
      alternativeIds: ['lg-squat', 'lg-leg-press', 'lg-bulgarian'],
    ),
    ExerciseCatalogItem(
      id: 'lg-leg-press',
      name: '45° Leg Press',
      primaryMuscle: 'Legs',
      secondaryMuscles: ['Glutes'],
      equipment: 'Machine',
      difficulty: 'Beginner',
      mechanics: 'Compound',
      defaultSets: 4,
      defaultReps: 12,
      defaultWeightKg: 160,
      restSec: 90,
      tempo: '3-0-1-0',
      cue: 'Control descent without pelvis peeling off pad; stop just short of knee lockout.',
      alternativeIds: ['lg-squat', 'lg-front-squat', 'lg-leg-ext'],
    ),
    ExerciseCatalogItem(
      id: 'lg-leg-ext',
      name: 'Seated Leg Extension',
      primaryMuscle: 'Legs',
      secondaryMuscles: [],
      equipment: 'Machine',
      difficulty: 'Beginner',
      mechanics: 'Isolation',
      defaultSets: 3,
      defaultReps: 15,
      defaultWeightKg: 45,
      restSec: 60,
      tempo: '2-1-2-1',
      cue: 'Hold peak contraction for one full second at the top of each rep.',
      alternativeIds: ['lg-bulgarian', 'lg-leg-press', 'lg-ham-curl'],
    ),
    ExerciseCatalogItem(
      id: 'lg-ham-curl',
      name: 'Lying Hamstring Curl',
      primaryMuscle: 'Legs',
      secondaryMuscles: ['Glutes'],
      equipment: 'Machine',
      difficulty: 'Beginner',
      mechanics: 'Isolation',
      defaultSets: 3,
      defaultReps: 12,
      defaultWeightKg: 35,
      restSec: 60,
      tempo: '2-1-2-0',
      cue: 'Press hips gently down into bench throughout the curl to isolate hamstrings.',
      alternativeIds: ['gl-rdl', 'lg-bulgarian', 'lg-leg-ext'],
    ),

    /* ---------- GLUTES (4) ---------- */
    ExerciseCatalogItem(
      id: 'gl-rdl',
      name: 'Barbell Romanian Deadlift',
      primaryMuscle: 'Glutes',
      secondaryMuscles: ['Legs', 'Back', 'Core'],
      equipment: 'Barbell',
      difficulty: 'Intermediate',
      mechanics: 'Compound',
      defaultSets: 4,
      defaultReps: 8,
      defaultWeightKg: 85,
      restSec: 120,
      tempo: '3-1-1-0',
      cue: 'Push hips straight back keeping bar shaved against thighs until hamstrings peak.',
      alternativeIds: ['gl-hip-thrust', 'lg-ham-curl', 'lg-bulgarian'],
    ),
    ExerciseCatalogItem(
      id: 'gl-hip-thrust',
      name: 'Barbell Hip Thrust',
      primaryMuscle: 'Glutes',
      secondaryMuscles: ['Legs', 'Core'],
      equipment: 'Barbell',
      difficulty: 'Intermediate',
      mechanics: 'Compound',
      defaultSets: 4,
      defaultReps: 10,
      defaultWeightKg: 95,
      restSec: 90,
      tempo: '2-2-1-0',
      cue: 'Tuck chin and posterior-tilt pelvis at lockout; squeeze glutes for two seconds.',
      alternativeIds: ['gl-rdl', 'gl-kickback', 'lg-bulgarian'],
    ),
    ExerciseCatalogItem(
      id: 'lg-bulgarian',
      name: 'Bulgarian Split Squat',
      primaryMuscle: 'Glutes',
      secondaryMuscles: ['Legs', 'Core'],
      equipment: 'Dumbbell',
      difficulty: 'Intermediate',
      mechanics: 'Compound',
      defaultSets: 3,
      defaultReps: 10,
      defaultWeightKg: 20,
      restSec: 75,
      tempo: '3-1-1-0',
      cue: 'Lean torso slightly forward to load front glute; keep knee aligned over toe.',
      alternativeIds: ['lg-front-squat', 'gl-hip-thrust', 'lg-squat'],
    ),
    ExerciseCatalogItem(
      id: 'gl-kickback',
      name: 'Cable Glute Kickback',
      primaryMuscle: 'Glutes',
      secondaryMuscles: ['Core'],
      equipment: 'Cable',
      difficulty: 'Beginner',
      mechanics: 'Isolation',
      defaultSets: 3,
      defaultReps: 15,
      defaultWeightKg: 12.5,
      restSec: 45,
      tempo: '2-1-2-1',
      cue: 'Extend leg back and slightly out without arching the lumbar spine.',
      alternativeIds: ['gl-hip-thrust', 'gl-rdl', 'lg-bulgarian'],
    ),

    /* ---------- SHOULDERS (4) ---------- */
    ExerciseCatalogItem(
      id: 'sh-ohp',
      name: 'Standing Overhead Barbell Press',
      primaryMuscle: 'Shoulders',
      secondaryMuscles: ['Triceps', 'Core'],
      equipment: 'Barbell',
      difficulty: 'Intermediate',
      mechanics: 'Compound',
      defaultSets: 4,
      defaultReps: 6,
      defaultWeightKg: 50,
      restSec: 120,
      tempo: '2-1-1-0',
      cue: 'Squeeze glutes and quads; press vertically past face and lock biceps by ears.',
      alternativeIds: ['sh-db-press', 'sh-arnold', 'sh-lateral'],
    ),
    ExerciseCatalogItem(
      id: 'sh-db-press',
      name: 'Seated Dumbbell Shoulder Press',
      primaryMuscle: 'Shoulders',
      secondaryMuscles: ['Triceps'],
      equipment: 'Dumbbell',
      difficulty: 'Beginner',
      mechanics: 'Compound',
      defaultSets: 3,
      defaultReps: 10,
      defaultWeightKg: 20,
      restSec: 90,
      tempo: '3-0-1-0',
      cue: 'Press in scapular plane (slightly angled forward) to protect shoulder joint.',
      alternativeIds: ['sh-ohp', 'sh-arnold', 'sh-lateral'],
    ),
    ExerciseCatalogItem(
      id: 'sh-lateral',
      name: 'Cable Lateral Raise',
      primaryMuscle: 'Shoulders',
      secondaryMuscles: [],
      equipment: 'Cable',
      difficulty: 'Beginner',
      mechanics: 'Isolation',
      defaultSets: 4,
      defaultReps: 15,
      defaultWeightKg: 7.5,
      restSec: 45,
      tempo: '2-1-2-1',
      cue: 'Lead softly with elbows up to shoulder height; avoid shrugging traps.',
      alternativeIds: ['sh-arnold', 'sh-face-pull', 'sh-db-press'],
    ),
    ExerciseCatalogItem(
      id: 'sh-face-pull',
      name: 'Rope Face Pull',
      primaryMuscle: 'Shoulders',
      secondaryMuscles: ['Back'],
      equipment: 'Cable',
      difficulty: 'Beginner',
      mechanics: 'Isolation',
      defaultSets: 3,
      defaultReps: 16,
      defaultWeightKg: 17.5,
      restSec: 60,
      tempo: '2-2-2-0',
      cue: 'Pull rope toward forehead and externally rotate thumbs behind ears.',
      alternativeIds: ['sh-lateral', 'bk-cable-row', 'sh-arnold'],
    ),
    ExerciseCatalogItem(
      id: 'sh-arnold',
      name: 'Arnold Dumbbell Press',
      primaryMuscle: 'Shoulders',
      secondaryMuscles: ['Triceps'],
      equipment: 'Dumbbell',
      difficulty: 'Intermediate',
      mechanics: 'Compound',
      defaultSets: 3,
      defaultReps: 10,
      defaultWeightKg: 16,
      restSec: 75,
      tempo: '3-0-1-0',
      cue: 'Rotate palms smoothly from facing body to forward across the top arc.',
      alternativeIds: ['sh-db-press', 'sh-ohp', 'sh-lateral'],
    ),

    /* ---------- BICEPS (4) ---------- */
    ExerciseCatalogItem(
      id: 'bi-bb-curl',
      name: 'EZ-Bar Strict Curl',
      primaryMuscle: 'Biceps',
      secondaryMuscles: ['Arms'],
      equipment: 'Barbell',
      difficulty: 'Beginner',
      mechanics: 'Isolation',
      defaultSets: 3,
      defaultReps: 10,
      defaultWeightKg: 32.5,
      restSec: 60,
      tempo: '2-1-2-0',
      cue: 'Pin elbows gently beside ribs; lower all the way into full extension.',
      alternativeIds: ['bi-incline-curl', 'bi-hammer-curl', 'bi-cable-curl'],
    ),
    ExerciseCatalogItem(
      id: 'bi-incline-curl',
      name: 'Incline Dumbbell Curl',
      primaryMuscle: 'Biceps',
      secondaryMuscles: ['Arms'],
      equipment: 'Dumbbell',
      difficulty: 'Intermediate',
      mechanics: 'Isolation',
      defaultSets: 3,
      defaultReps: 12,
      defaultWeightKg: 12.5,
      restSec: 60,
      tempo: '3-1-1-0',
      cue: 'Keep shoulder pinned back against 45° bench to stretch the long head.',
      alternativeIds: ['bi-bb-curl', 'bi-hammer-curl', 'bi-cable-curl'],
    ),
    ExerciseCatalogItem(
      id: 'bi-hammer-curl',
      name: 'Dumbbell Hammer Curl',
      primaryMuscle: 'Biceps',
      secondaryMuscles: ['Arms'],
      equipment: 'Dumbbell',
      difficulty: 'Beginner',
      mechanics: 'Isolation',
      defaultSets: 3,
      defaultReps: 12,
      defaultWeightKg: 15,
      restSec: 60,
      tempo: '2-1-2-0',
      cue: 'Maintain neutral thumbs-up grip to target brachialis and forearms.',
      alternativeIds: ['bi-cable-curl', 'bi-bb-curl', 'bi-incline-curl'],
    ),
    ExerciseCatalogItem(
      id: 'bi-cable-curl',
      name: 'Low-Pulley Bayesian Cable Curl',
      primaryMuscle: 'Biceps',
      secondaryMuscles: ['Arms'],
      equipment: 'Cable',
      difficulty: 'Intermediate',
      mechanics: 'Isolation',
      defaultSets: 3,
      defaultReps: 14,
      defaultWeightKg: 15,
      restSec: 60,
      tempo: '2-1-2-1',
      cue: 'Step forward of pulley so tension stays highest in the stretched position.',
      alternativeIds: ['bi-incline-curl', 'bi-bb-curl', 'bi-hammer-curl'],
    ),

    /* ---------- TRICEPS (4) ---------- */
    ExerciseCatalogItem(
      id: 'tr-pushdown',
      name: 'Rope Triceps Pushdown',
      primaryMuscle: 'Triceps',
      secondaryMuscles: ['Arms'],
      equipment: 'Cable',
      difficulty: 'Beginner',
      mechanics: 'Isolation',
      defaultSets: 3,
      defaultReps: 14,
      defaultWeightKg: 25,
      restSec: 60,
      tempo: '2-1-2-0',
      cue: 'Flare rope ends outward at bottom lockout without drifting elbows forward.',
      alternativeIds: ['tr-overhead', 'tr-skull', 'tr-dips'],
    ),
    ExerciseCatalogItem(
      id: 'tr-overhead',
      name: 'Overhead Cable Triceps Extension',
      primaryMuscle: 'Triceps',
      secondaryMuscles: ['Arms'],
      equipment: 'Cable',
      difficulty: 'Intermediate',
      mechanics: 'Isolation',
      defaultSets: 3,
      defaultReps: 12,
      defaultWeightKg: 22.5,
      restSec: 60,
      tempo: '3-1-1-0',
      cue: 'Stagger stance, lock ribs down, and stretch long head deeply behind neck.',
      alternativeIds: ['tr-skull', 'tr-pushdown', 'tr-dips'],
    ),
    ExerciseCatalogItem(
      id: 'tr-skull',
      name: 'EZ-Bar Skull Crusher',
      primaryMuscle: 'Triceps',
      secondaryMuscles: ['Arms', 'Chest'],
      equipment: 'Barbell',
      difficulty: 'Intermediate',
      mechanics: 'Isolation',
      defaultSets: 3,
      defaultReps: 10,
      defaultWeightKg: 30,
      restSec: 75,
      tempo: '3-1-1-0',
      cue: 'Lower bar smoothly behind crown of head for continuous triceps tension.',
      alternativeIds: ['tr-overhead', 'tr-pushdown', 'tr-dips'],
    ),
    ExerciseCatalogItem(
      id: 'tr-dips',
      name: 'Parallel Bar Weighted Dip',
      primaryMuscle: 'Triceps',
      secondaryMuscles: ['Chest', 'Shoulders', 'Arms'],
      equipment: 'Bodyweight',
      difficulty: 'Advanced',
      mechanics: 'Compound',
      defaultSets: 3,
      defaultReps: 8,
      defaultWeightKg: 12.5,
      restSec: 90,
      tempo: '2-1-1-0',
      cue: 'Stay relatively upright to emphasize triceps; descend to 90° elbow bend.',
      alternativeIds: ['tr-pushdown', 'tr-skull', 'tr-overhead'],
    ),

    /* ---------- ARMS (COMBO) (3) ---------- */
    ExerciseCatalogItem(
      id: 'ar-chinup',
      name: 'Supinated Close-Grip Chin-Up',
      primaryMuscle: 'Arms',
      secondaryMuscles: ['Biceps', 'Back', 'Core'],
      equipment: 'Bodyweight',
      difficulty: 'Intermediate',
      mechanics: 'Compound',
      defaultSets: 3,
      defaultReps: 8,
      defaultWeightKg: 0,
      restSec: 90,
      tempo: '2-1-2-0',
      cue: 'Drive pinkies toward chest and control the three-second negative.',
      alternativeIds: ['bi-bb-curl', 'bk-lat-pull', 'bi-hammer-curl'],
    ),
    ExerciseCatalogItem(
      id: 'ar-close-bench',
      name: 'Close-Grip Bench Press',
      primaryMuscle: 'Arms',
      secondaryMuscles: ['Triceps', 'Chest', 'Shoulders'],
      equipment: 'Barbell',
      difficulty: 'Intermediate',
      mechanics: 'Compound',
      defaultSets: 3,
      defaultReps: 8,
      defaultWeightKg: 65,
      restSec: 90,
      tempo: '3-1-1-0',
      cue: 'Grip shoulder-width apart and graze elbows along torso during descent.',
      alternativeIds: ['tr-dips', 'ch-bench', 'tr-skull'],
    ),
    ExerciseCatalogItem(
      id: 'ar-reverse-curl',
      name: 'Cable Reverse Wrist & Brachioradialis Curl',
      primaryMuscle: 'Arms',
      secondaryMuscles: ['Biceps'],
      equipment: 'Cable',
      difficulty: 'Beginner',
      mechanics: 'Isolation',
      defaultSets: 3,
      defaultReps: 14,
      defaultWeightKg: 17.5,
      restSec: 45,
      tempo: '2-1-2-0',
      cue: 'Overhand grip with flat wrists; squeeze forearms cleanly at peak flex.',
      alternativeIds: ['bi-hammer-curl', 'bi-cable-curl', 'bi-bb-curl'],
    ),

    /* ---------- CORE (3) ---------- */
    ExerciseCatalogItem(
      id: 'co-hanging-raise',
      name: 'Hanging Leg Raise',
      primaryMuscle: 'Core',
      secondaryMuscles: ['Arms'],
      equipment: 'Bodyweight',
      difficulty: 'Intermediate',
      mechanics: 'Isolation',
      defaultSets: 3,
      defaultReps: 12,
      defaultWeightKg: 0,
      restSec: 60,
      tempo: '2-1-2-0',
      cue: 'Curl pelvis up toward ribs rather than just swinging hip flexors.',
      alternativeIds: ['co-cable-crunch', 'co-pallof', 'co-kb-swing'],
    ),
    ExerciseCatalogItem(
      id: 'co-cable-crunch',
      name: 'Kneeling Cable Rope Crunch',
      primaryMuscle: 'Core',
      secondaryMuscles: [],
      equipment: 'Cable',
      difficulty: 'Beginner',
      mechanics: 'Isolation',
      defaultSets: 3,
      defaultReps: 15,
      defaultWeightKg: 35,
      restSec: 60,
      tempo: '2-1-2-1',
      cue: 'Keep hips stationary over knees and flex spine smoothly downward.',
      alternativeIds: ['co-hanging-raise', 'co-pallof'],
    ),
    ExerciseCatalogItem(
      id: 'co-pallof',
      name: 'Half-Kneeling Pallof Press',
      primaryMuscle: 'Core',
      secondaryMuscles: ['Shoulders', 'Glutes'],
      equipment: 'Cable',
      difficulty: 'Beginner',
      mechanics: 'Isolation',
      defaultSets: 3,
      defaultReps: 12,
      defaultWeightKg: 12.5,
      restSec: 45,
      tempo: '2-2-2-0',
      cue: 'Resist lateral rotation with stacked ribcage and steady diaphragmatic exhale.',
      alternativeIds: ['co-cable-crunch', 'co-hanging-raise'],
    ),

    /* ---------- CARDIO / CONDITIONING (3) ---------- */
    ExerciseCatalogItem(
      id: 'co-kb-swing',
      name: 'Russian Kettlebell Swing',
      primaryMuscle: 'Cardio',
      secondaryMuscles: ['Glutes', 'Legs', 'Core', 'Back'],
      equipment: 'Kettlebell',
      difficulty: 'Intermediate',
      mechanics: 'Compound',
      defaultSets: 4,
      defaultReps: 20,
      defaultWeightKg: 24,
      restSec: 60,
      tempo: 'X-0-1-0',
      cue: 'Explosive hip snap drives bell to chest height; keep arms relaxed.',
      alternativeIds: ['cd-rower', 'cd-sled', 'gl-rdl'],
    ),
    ExerciseCatalogItem(
      id: 'cd-rower',
      name: 'Concept2 Erg Sprint Intervals',
      primaryMuscle: 'Cardio',
      secondaryMuscles: ['Back', 'Legs', 'Arms', 'Core'],
      equipment: 'Machine',
      difficulty: 'Intermediate',
      mechanics: 'Compound',
      defaultSets: 4,
      defaultReps: 1,
      defaultWeightKg: 0,
      restSec: 90,
      tempo: '500m',
      cue: 'Leg drive first, hip swing second, arm pull finish; return cleanly.',
      alternativeIds: ['co-kb-swing', 'cd-sled'],
    ),
    ExerciseCatalogItem(
      id: 'cd-sled',
      name: 'Prowler Turf Sled Push',
      primaryMuscle: 'Cardio',
      secondaryMuscles: ['Legs', 'Glutes', 'Core'],
      equipment: 'Machine',
      difficulty: 'Intermediate',
      mechanics: 'Compound',
      defaultSets: 4,
      defaultReps: 1,
      defaultWeightKg: 80,
      restSec: 75,
      tempo: '25m',
      cue: 'Low shin angle, straight locked arms, drive fast piston steps down turf.',
      alternativeIds: ['cd-rower', 'co-kb-swing'],
    ),
  ];

  static const List<SplitComboPreset> splitCombos = [
    SplitComboPreset(
      id: 'combo-arms-power',
      name: 'Arms Power (Biceps + Triceps)',
      subtitle: 'Balanced hypertrophy pairing with heavy compounds and deep-stretch isolations',
      targetMuscles: ['Arms', 'Biceps', 'Triceps'],
      modality: 'Weight Training',
      targetMin: 55,
      exerciseIds: ['ar-close-bench', 'bi-bb-curl', 'tr-overhead', 'bi-incline-curl', 'tr-pushdown', 'bi-hammer-curl'],
    ),
    SplitComboPreset(
      id: 'combo-push',
      name: 'Push Day (Chest + Shoulders + Triceps)',
      subtitle: 'Pressing foundation with overhead stability and cable isolation finishers',
      targetMuscles: ['Chest', 'Shoulders', 'Triceps'],
      modality: 'Weight Training',
      targetMin: 65,
      exerciseIds: ['ch-bench', 'ch-incline-db', 'sh-db-press', 'sh-lateral', 'tr-overhead', 'tr-pushdown'],
    ),
    SplitComboPreset(
      id: 'combo-pull',
      name: 'Pull Day (Back + Rear Delts + Biceps)',
      subtitle: 'Vertical & horizontal rowing paired with strict biceps volume',
      targetMuscles: ['Back', 'Biceps', 'Shoulders'],
      modality: 'Weight Training',
      targetMin: 60,
      exerciseIds: ['bk-pullup', 'bk-bb-row', 'bk-cable-row', 'sh-face-pull', 'bi-incline-curl', 'bi-hammer-curl'],
    ),
    SplitComboPreset(
      id: 'combo-legs-glutes',
      name: 'Legs & Glutes Sculpt',
      subtitle: 'Heavy squat & hinge patterns with unilateral stability and isolation work',
      targetMuscles: ['Legs', 'Glutes', 'Core'],
      modality: 'Weight Training',
      targetMin: 70,
      exerciseIds: ['lg-squat', 'gl-rdl', 'gl-hip-thrust', 'lg-bulgarian', 'lg-leg-ext', 'lg-ham-curl'],
    ),
    SplitComboPreset(
      id: 'combo-upper',
      name: 'Upper Body Complete',
      subtitle: 'Antagonist supersets across chest, back, shoulders, biceps, and triceps',
      targetMuscles: ['Chest', 'Back', 'Shoulders', 'Biceps', 'Triceps'],
      modality: 'Cross-Training',
      targetMin: 65,
      exerciseIds: ['ch-incline-db', 'bk-db-row', 'sh-arnold', 'bk-lat-pull', 'bi-cable-curl', 'tr-skull'],
    ),
    SplitComboPreset(
      id: 'combo-fullbody',
      name: 'Full Body Athletic',
      subtitle: 'Efficiency session blending strength, posterior chain, arms, and conditioning',
      targetMuscles: ['Legs', 'Chest', 'Back', 'Glutes', 'Arms', 'Cardio'],
      modality: 'Cross-Training',
      targetMin: 60,
      exerciseIds: ['lg-squat', 'ch-db-bench', 'bk-cable-row', 'gl-hip-thrust', 'bi-hammer-curl', 'co-kb-swing'],
    ),
    SplitComboPreset(
      id: 'combo-core-hiit',
      name: 'Core & Conditioning',
      subtitle: 'Metabolic turf conditioning layered with anti-rotation core control',
      targetMuscles: ['Core', 'Cardio', 'Glutes'],
      modality: 'HIIT',
      targetMin: 40,
      exerciseIds: ['co-kb-swing', 'cd-sled', 'cd-rower', 'co-hanging-raise', 'co-cable-crunch', 'co-pallof'],
    ),
  ];

  static ExerciseCatalogItem? byId(String id) {
    for (final e in exercises) {
      if (e.id == id) return e;
    }
    return null;
  }

  static List<ExerciseCatalogItem> alternativesForIds(List<String> ids, {String? fallbackMuscle, String? excludeName}) {
    final out = <ExerciseCatalogItem>[];
    final seen = <String>{};
    for (final id in ids) {
      final found = byId(id);
      if (found != null && found.name.toLowerCase() != (excludeName ?? '').toLowerCase() && seen.add(found.id)) {
        out.add(found);
      }
    }
    if (out.isEmpty && fallbackMuscle != null && fallbackMuscle.isNotEmpty) {
      for (final e in exercises) {
        if (e.primaryMuscle == fallbackMuscle &&
            e.name.toLowerCase() != (excludeName ?? '').toLowerCase() &&
            seen.add(e.id)) {
          out.add(e);
        }
      }
    }
    return out;
  }

  static ExerciseCatalogItem? inferFromName(String rawName) {
    final n = rawName.toLowerCase();
    for (final item in exercises) {
      if (item.name.toLowerCase() == n) return item;
    }
    if (n.contains('incline') && n.contains('press')) return byId('ch-incline-db');
    if (n.contains('bench')) return byId('ch-bench');
    if (n.contains('chest') || n.contains('fly')) return byId('ch-cable-fly');
    if (n.contains('push-up') || n.contains('pushup')) return byId('ch-pushup');
    if (n.contains('pull-up') || n.contains('pullup')) return byId('bk-pullup');
    if (n.contains('chin-up') || n.contains('chinup')) return byId('ar-chinup');
    if (n.contains('pulldown') || n.contains('lat')) return byId('bk-lat-pull');
    if (n.contains('row')) return byId('bk-bb-row');
    if (n.contains('rdl') || n.contains('romanian') || n.contains('deadlift')) return byId('gl-rdl');
    if (n.contains('hip thrust') || n.contains('glute')) return byId('gl-hip-thrust');
    if (n.contains('bulgarian') || n.contains('split squat') || n.contains('lunge')) return byId('lg-bulgarian');
    if (n.contains('squat')) return byId('lg-squat');
    if (n.contains('leg press')) return byId('lg-leg-press');
    if (n.contains('leg ext')) return byId('lg-leg-ext');
    if (n.contains('hamstring') || n.contains('leg curl')) return byId('lg-ham-curl');
    if (n.contains('overhead') || n.contains('shoulder press')) return byId('sh-ohp');
    if (n.contains('lateral')) return byId('sh-lateral');
    if (n.contains('face pull')) return byId('sh-face-pull');
    if (n.contains('arnold')) return byId('sh-arnold');
    if (n.contains('hammer')) return byId('bi-hammer-curl');
    if (n.contains('bicep') || n.contains('curl')) return byId('bi-bb-curl');
    if (n.contains('skull')) return byId('tr-skull');
    if (n.contains('dip')) return byId('tr-dips');
    if (n.contains('tricep') || n.contains('pushdown')) return byId('tr-pushdown');
    if (n.contains('plank') || n.contains('pallof')) return byId('co-pallof');
    if (n.contains('crunch')) return byId('co-cable-crunch');
    if (n.contains('hanging') || n.contains('core') || n.contains('ab')) return byId('co-hanging-raise');
    if (n.contains('swing') || n.contains('kettlebell')) return byId('co-kb-swing');
    if (n.contains('sled') || n.contains('turf')) return byId('cd-sled');
    if (n.contains('row') || n.contains('erg') || n.contains('sprint') || n.contains('bike') || n.contains('run')) {
      return byId('cd-rower');
    }
    return null;
  }

  static String muscleColorHex(String muscle) => switch (muscle) {
        'Chest' => 'D8B652',
        'Back' => '7AB0E0',
        'Legs' => '54C58D',
        'Glutes' => 'E8A94B',
        'Shoulders' => 'F3DFA0',
        'Biceps' => '9F8CF0',
        'Triceps' => 'E6887D',
        'Arms' => 'D8B652',
        'Core' => '5ED4C8',
        'Cardio' => 'E57373',
        _ => 'D8B652',
      };
}
`);
}
