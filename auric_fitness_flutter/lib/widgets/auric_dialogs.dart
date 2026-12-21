import 'package:flutter/material.dart';
import '../domain/fit_rules.dart';
import '../models/fitness_models.dart';
import '../state/fitness_controller.dart';
import '../theme/auric_theme.dart';
import 'gold_widgets.dart';

class AuricDialogs {
  const AuricDialogs._();

  static void showTrainerDetail(BuildContext context, FitnessController ctrl, TrainerProfile t, VoidCallback onOpenTrack) {
    final clients = ctrl.trainees.where((c) => c.coachId == t.id).map((c) => c.name).toList();
    showDialog<void>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: Row(
          children: [
            AuricAvatarBadge(name: t.name, size: 48, photoAsset: AuricAssets.portraitForTrainer(t.id)),
            const SizedBox(width: 12),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(t.name),
                  Text('${t.title} · ${t.availability}', style: const TextStyle(fontSize: 12, color: AuricColors.goldInk)),
                ],
              ),
            ),
          ],
        ),
        content: SizedBox(
          width: 480,
          child: SingleChildScrollView(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(t.bio, style: const TextStyle(color: AuricColors.inkSecondary, height: 1.45)),
                const Divider(height: 22),
                _kv('Verified Outcome', t.outcome, gold: true),
                _kv('Certifications', t.certifications.join(', ')),
                _kv('Programs', t.programs.join(' · ')),
                _kv('Rating', '${t.rating.toStringAsFixed(1)} / 5.0 · ${t.experienceYears} yrs exp'),
                _kv('Assigned Trainees (${clients.length})', clients.isEmpty ? 'Accepting new athletes' : clients.join(', ')),
              ],
            ),
          ),
        ),
        actions: [
          TextButton(onPressed: () => Navigator.of(ctx).pop(), child: const Text('Close')),
          FilledButton(
            onPressed: () {
              Navigator.of(ctx).pop();
              onOpenTrack();
            },
            child: const Text('Open Daily Track'),
          ),
        ],
      ),
    );
  }

  static void showAddTrainer(BuildContext context, FitnessController ctrl) {
    final nameCtrl = TextEditingController();
    final titleCtrl = TextEditingController(text: 'Strength & Performance Coach');
    final certsCtrl = TextEditingController(text: 'CSCS, USAW-L1');
    final expCtrl = TextEditingController(text: '6');
    final bioCtrl = TextEditingController();
    String specialty = 'Weight Training';

    showDialog<void>(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setState) => AlertDialog(
          title: const Text('Add Trainer to Portfolio'),
          content: SizedBox(
            width: 440,
            child: SingleChildScrollView(
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  TextField(controller: nameCtrl, decoration: const InputDecoration(labelText: 'Full Name')),
                  const SizedBox(height: 12),
                  DropdownButtonFormField<String>(
                    initialValue: specialty,
                    decoration: const InputDecoration(labelText: 'Specialty'),
                    items: const ['Weight Training', 'HIIT', 'Cardio', 'Mobility', 'Nutrition']
                        .map((s) => DropdownMenuItem(value: s, child: Text(s)))
                        .toList(),
                    onChanged: (v) {
                      if (v != null) setState(() => specialty = v);
                    },
                  ),
                  const SizedBox(height: 12),
                  TextField(controller: titleCtrl, decoration: const InputDecoration(labelText: 'Title')),
                  const SizedBox(height: 12),
                  TextField(controller: certsCtrl, decoration: const InputDecoration(labelText: 'Certifications (comma-separated)')),
                  const SizedBox(height: 12),
                  TextField(controller: expCtrl, keyboardType: TextInputType.number, decoration: const InputDecoration(labelText: 'Years Experience')),
                  const SizedBox(height: 12),
                  TextField(controller: bioCtrl, maxLines: 2, decoration: const InputDecoration(labelText: 'Coaching Focus Bio')),
                ],
              ),
            ),
          ),
          actions: [
            TextButton(onPressed: () => Navigator.of(ctx).pop(), child: const Text('Cancel')),
            FilledButton(
              onPressed: () {
                if (nameCtrl.text.trim().isEmpty) return;
                ctrl.addTrainer(
                  name: nameCtrl.text.trim(),
                  specialty: specialty,
                  title: titleCtrl.text.trim(),
                  certifications: certsCtrl.text.split(',').map((e) => e.trim()).where((e) => e.isNotEmpty).toList(),
                  experienceYears: int.tryParse(expCtrl.text.trim()) ?? 5,
                  bio: bioCtrl.text.trim().isEmpty ? 'Periodized athletic coaching and progressive overload programming.' : bioCtrl.text.trim(),
                );
                Navigator.of(ctx).pop();
              },
              child: const Text('Save Trainer'),
            ),
          ],
        ),
      ),
    );
  }

  static void showTraineeDetail(BuildContext context, FitnessController ctrl, TraineeProfile tr) {
    showDialog<void>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: Row(
          children: [
            AuricAvatarBadge(name: tr.name, size: 48, photoAsset: AuricAssets.portraitForTrainee(tr.id)),
            const SizedBox(width: 12),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(tr.name),
                  Text('${tr.phase} · Coach ${ctrl.coachName(tr.coachId)}', style: const TextStyle(fontSize: 12, color: AuricColors.goldInk)),
                ],
              ),
            ),
          ],
        ),
        content: SizedBox(
          width: 480,
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text('${tr.goal} — ${tr.notes}', style: const TextStyle(color: AuricColors.inkSecondary, height: 1.45)),
              const Divider(height: 22),
              _kv('Weight / Body Fat', '${tr.weightKg} kg · ${tr.bodyFatPct}% BF', gold: true),
              _kv('Measurements (cm)', 'Waist ${tr.waistCm} · Chest ${tr.chestCm} · Hip ${tr.hipCm} · Arm ${tr.armCm}'),
              _kv('Strength PRs', 'Bench ${tr.benchKg} kg · Squat ${tr.squatKg} kg · Deadlift ${tr.deadliftKg} kg'),
              _kv('5K Time / Streak', '${tr.run5k} · ${tr.streakDays} days · ${tr.adherencePct}% adherence'),
            ],
          ),
        ),
        actions: [
          FilledButton(onPressed: () => Navigator.of(ctx).pop(), child: const Text('Done')),
        ],
      ),
    );
  }

  static void showAddTrainee(BuildContext context, FitnessController ctrl) {
    final nameCtrl = TextEditingController();
    final goalCtrl = TextEditingController(text: 'Body Recomposition & Strength');
    final wtCtrl = TextEditingController(text: '68.0');
    final bfCtrl = TextEditingController(text: '18.5');
    final benchCtrl = TextEditingController(text: '65');
    final squatCtrl = TextEditingController(text: '100');
    String coachId = ctrl.trainers.isNotEmpty ? ctrl.trainers.first.id : '';

    showDialog<void>(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setState) => AlertDialog(
          title: const Text('Add Trainee Profile'),
          content: SizedBox(
            width: 440,
            child: SingleChildScrollView(
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  TextField(controller: nameCtrl, decoration: const InputDecoration(labelText: 'Athlete Name')),
                  const SizedBox(height: 12),
                  DropdownButtonFormField<String>(
                    initialValue: coachId,
                    decoration: const InputDecoration(labelText: 'Assigned Coach'),
                    items: ctrl.trainers.map((t) => DropdownMenuItem(value: t.id, child: Text('${t.name} (${t.specialty})'))).toList(),
                    onChanged: (v) {
                      if (v != null) setState(() => coachId = v);
                    },
                  ),
                  const SizedBox(height: 12),
                  TextField(controller: goalCtrl, decoration: const InputDecoration(labelText: 'Primary Goal')),
                  const SizedBox(height: 12),
                  Row(children: [
                    Expanded(child: TextField(controller: wtCtrl, keyboardType: TextInputType.number, decoration: const InputDecoration(labelText: 'Weight (kg)'))),
                    const SizedBox(width: 10),
                    Expanded(child: TextField(controller: bfCtrl, keyboardType: TextInputType.number, decoration: const InputDecoration(labelText: 'Body Fat (%)'))),
                  ]),
                  const SizedBox(height: 12),
                  Row(children: [
                    Expanded(child: TextField(controller: benchCtrl, keyboardType: TextInputType.number, decoration: const InputDecoration(labelText: 'Bench PR (kg)'))),
                    const SizedBox(width: 10),
                    Expanded(child: TextField(controller: squatCtrl, keyboardType: TextInputType.number, decoration: const InputDecoration(labelText: 'Squat PR (kg)'))),
                  ]),
                ],
              ),
            ),
          ),
          actions: [
            TextButton(onPressed: () => Navigator.of(ctx).pop(), child: const Text('Cancel')),
            FilledButton(
              onPressed: () {
                if (nameCtrl.text.trim().isEmpty) return;
                ctrl.addTrainee(
                  name: nameCtrl.text.trim(),
                  coachId: coachId,
                  goal: goalCtrl.text.trim(),
                  weightKg: double.tryParse(wtCtrl.text) ?? 68,
                  bodyFatPct: double.tryParse(bfCtrl.text) ?? 18,
                  benchKg: double.tryParse(benchCtrl.text) ?? 65,
                  squatKg: double.tryParse(squatCtrl.text) ?? 100,
                );
                Navigator.of(ctx).pop();
              },
              child: const Text('Create Trainee'),
            ),
          ],
        ),
      ),
    );
  }

  static void showLogWorkout(BuildContext context, FitnessController ctrl) {
    final titleCtrl = TextEditingController();
    final durCtrl = TextEditingController(text: '45');
    final kcalCtrl = TextEditingController(text: '420');
    final volCtrl = TextEditingController(text: '0');
    final notesCtrl = TextEditingController();
    String modality = 'Weight Training';
    String coachId = ctrl.trainers.isNotEmpty ? ctrl.trainers.first.id : '';

    showDialog<void>(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setState) => AlertDialog(
          title: const Text('Log Workout Session'),
          content: SizedBox(
            width: 440,
            child: SingleChildScrollView(
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  TextField(controller: titleCtrl, decoration: const InputDecoration(labelText: 'Session Title')),
                  const SizedBox(height: 12),
                  DropdownButtonFormField<String>(
                    initialValue: modality,
                    decoration: const InputDecoration(labelText: 'Training Modality'),
                    items: FitRules.modalities.map((m) => DropdownMenuItem(value: m, child: Text(m))).toList(),
                    onChanged: (v) {
                      if (v != null) setState(() => modality = v);
                    },
                  ),
                  const SizedBox(height: 12),
                  DropdownButtonFormField<String>(
                    initialValue: coachId,
                    decoration: const InputDecoration(labelText: 'Coach'),
                    items: ctrl.trainers.map((t) => DropdownMenuItem(value: t.id, child: Text(t.name))).toList(),
                    onChanged: (v) {
                      if (v != null) setState(() => coachId = v);
                    },
                  ),
                  const SizedBox(height: 12),
                  Row(children: [
                    Expanded(child: TextField(controller: durCtrl, keyboardType: TextInputType.number, decoration: const InputDecoration(labelText: 'Duration (min)'))),
                    const SizedBox(width: 10),
                    Expanded(child: TextField(controller: kcalCtrl, keyboardType: TextInputType.number, decoration: const InputDecoration(labelText: 'Calories'))),
                    const SizedBox(width: 10),
                    Expanded(child: TextField(controller: volCtrl, keyboardType: TextInputType.number, decoration: const InputDecoration(labelText: 'Volume (kg)'))),
                  ]),
                  const SizedBox(height: 12),
                  TextField(controller: notesCtrl, maxLines: 2, decoration: const InputDecoration(labelText: 'Session Notes')),
                ],
              ),
            ),
          ),
          actions: [
            TextButton(onPressed: () => Navigator.of(ctx).pop(), child: const Text('Cancel')),
            FilledButton(
              onPressed: () {
                if (titleCtrl.text.trim().isEmpty) return;
                ctrl.addWorkout(
                  title: titleCtrl.text.trim(),
                  modality: modality,
                  coachId: coachId,
                  durationMin: int.tryParse(durCtrl.text) ?? 45,
                  calories: int.tryParse(kcalCtrl.text) ?? 400,
                  volumeKg: double.tryParse(volCtrl.text) ?? 0,
                  notes: notesCtrl.text.trim(),
                );
                Navigator.of(ctx).pop();
              },
              child: const Text('Save Workout'),
            ),
          ],
        ),
      ),
    );
  }

  static void showAddExercise(BuildContext context, FitnessController ctrl) {
    final nameCtrl = TextEditingController();
    final tempoCtrl = TextEditingController(text: '3-1-1-0');
    final restCtrl = TextEditingController(text: '90');
    final setsCtrl = TextEditingController(text: '3');
    final repsCtrl = TextEditingController(text: '10');
    final weightCtrl = TextEditingController(text: '40');

    showDialog<void>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Add Exercise to Daily Track'),
        content: SizedBox(
          width: 420,
          child: SingleChildScrollView(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                TextField(controller: nameCtrl, decoration: const InputDecoration(labelText: 'Exercise Name')),
                const SizedBox(height: 12),
                Row(children: [
                  Expanded(child: TextField(controller: tempoCtrl, decoration: const InputDecoration(labelText: 'Tempo'))),
                  const SizedBox(width: 10),
                  Expanded(child: TextField(controller: restCtrl, keyboardType: TextInputType.number, decoration: const InputDecoration(labelText: 'Rest (sec)'))),
                ]),
                const SizedBox(height: 12),
                Row(children: [
                  Expanded(child: TextField(controller: setsCtrl, keyboardType: TextInputType.number, decoration: const InputDecoration(labelText: 'Sets'))),
                  const SizedBox(width: 10),
                  Expanded(child: TextField(controller: repsCtrl, keyboardType: TextInputType.number, decoration: const InputDecoration(labelText: 'Reps'))),
                  const SizedBox(width: 10),
                  Expanded(child: TextField(controller: weightCtrl, keyboardType: TextInputType.number, decoration: const InputDecoration(labelText: 'Weight (kg)'))),
                ]),
              ],
            ),
          ),
        ),
        actions: [
          TextButton(onPressed: () => Navigator.of(ctx).pop(), child: const Text('Cancel')),
          FilledButton(
            onPressed: () {
              if (nameCtrl.text.trim().isEmpty) return;
              ctrl.addExerciseToActiveDay(
                name: nameCtrl.text.trim(),
                tempo: tempoCtrl.text.trim(),
                restSec: int.tryParse(restCtrl.text) ?? 90,
                setsCount: int.tryParse(setsCtrl.text) ?? 3,
                reps: int.tryParse(repsCtrl.text) ?? 10,
                weightKg: double.tryParse(weightCtrl.text) ?? 20,
              );
              Navigator.of(ctx).pop();
            },
            child: const Text('Add Exercise'),
          ),
        ],
      ),
    );
  }

  static void showCompleteDay(BuildContext context, FitnessController ctrl) {
    final noteCtrl = TextEditingController();
    showDialog<void>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Complete & Sign Off Workout'),
        content: SizedBox(
          width: 400,
          child: TextField(
            controller: noteCtrl,
            maxLines: 3,
            decoration: const InputDecoration(labelText: 'Coach / Athlete Feedback Notes'),
          ),
        ),
        actions: [
          TextButton(onPressed: () => Navigator.of(ctx).pop(), child: const Text('Cancel')),
          FilledButton(
            onPressed: () {
              ctrl.completeActiveDay(noteCtrl.text.trim());
              Navigator.of(ctx).pop();
            },
            child: const Text('Sign Off'),
          ),
        ],
      ),
    );
  }

  static void showEditGoals(BuildContext context, FitnessController ctrl) {
    final g = ctrl.goals;
    final stepsCtrl = TextEditingController(text: '${g.stepsTarget}');
    final kcalCtrl = TextEditingController(text: '${g.caloriesTarget}');
    final waterCtrl = TextEditingController(text: '${g.waterTargetL}');
    final protCtrl = TextEditingController(text: '${g.proteinTargetG}');
    final minCtrl = TextEditingController(text: '${g.activeMinTarget}');
    final sleepCtrl = TextEditingController(text: '${g.sleepTargetHrs}');

    showDialog<void>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Edit Daily Goal Targets'),
        content: SizedBox(
          width: 420,
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Row(children: [
                Expanded(child: TextField(controller: stepsCtrl, keyboardType: TextInputType.number, decoration: const InputDecoration(labelText: 'Steps Target'))),
                const SizedBox(width: 10),
                Expanded(child: TextField(controller: kcalCtrl, keyboardType: TextInputType.number, decoration: const InputDecoration(labelText: 'Active kcal'))),
              ]),
              const SizedBox(height: 12),
              Row(children: [
                Expanded(child: TextField(controller: waterCtrl, keyboardType: TextInputType.number, decoration: const InputDecoration(labelText: 'Water (L)'))),
                const SizedBox(width: 10),
                Expanded(child: TextField(controller: protCtrl, keyboardType: TextInputType.number, decoration: const InputDecoration(labelText: 'Protein (g)'))),
              ]),
              const SizedBox(height: 12),
              Row(children: [
                Expanded(child: TextField(controller: minCtrl, keyboardType: TextInputType.number, decoration: const InputDecoration(labelText: 'Active Min'))),
                const SizedBox(width: 10),
                Expanded(child: TextField(controller: sleepCtrl, keyboardType: TextInputType.number, decoration: const InputDecoration(labelText: 'Sleep (hrs)'))),
              ]),
            ],
          ),
        ),
        actions: [
          TextButton(onPressed: () => Navigator.of(ctx).pop(), child: const Text('Cancel')),
          FilledButton(
            onPressed: () {
              ctrl.updateGoalTargets(
                stepsTarget: int.tryParse(stepsCtrl.text) ?? g.stepsTarget,
                caloriesTarget: int.tryParse(kcalCtrl.text) ?? g.caloriesTarget,
                waterTargetL: double.tryParse(waterCtrl.text) ?? g.waterTargetL,
                proteinTargetG: int.tryParse(protCtrl.text) ?? g.proteinTargetG,
                activeMinTarget: int.tryParse(minCtrl.text) ?? g.activeMinTarget,
                sleepTargetHrs: double.tryParse(sleepCtrl.text) ?? g.sleepTargetHrs,
              );
              Navigator.of(ctx).pop();
            },
            child: const Text('Save Targets'),
          ),
        ],
      ),
    );
  }

  static void showAddMeal(BuildContext context, FitnessController ctrl) {
    final nameCtrl = TextEditingController();
    final pCtrl = TextEditingController(text: '35');
    final cCtrl = TextEditingController(text: '40');
    final fCtrl = TextEditingController(text: '10');
    final fiCtrl = TextEditingController(text: '6');
    String slot = 'Lunch';

    showDialog<void>(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setState) => AlertDialog(
          title: const Text('Add Meal Entry'),
          content: SizedBox(
            width: 420,
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                TextField(controller: nameCtrl, decoration: const InputDecoration(labelText: 'Meal Name')),
                const SizedBox(height: 12),
                DropdownButtonFormField<String>(
                  initialValue: slot,
                  decoration: const InputDecoration(labelText: 'Meal Slot'),
                  items: const ['Breakfast', 'Lunch', 'Pre-Workout', 'Post-Workout', 'Dinner', 'Snack']
                      .map((s) => DropdownMenuItem(value: s, child: Text(s)))
                      .toList(),
                  onChanged: (v) {
                    if (v != null) setState(() => slot = v);
                  },
                ),
                const SizedBox(height: 12),
                Row(children: [
                  Expanded(child: TextField(controller: pCtrl, keyboardType: TextInputType.number, decoration: const InputDecoration(labelText: 'Protein (g)'))),
                  const SizedBox(width: 8),
                  Expanded(child: TextField(controller: cCtrl, keyboardType: TextInputType.number, decoration: const InputDecoration(labelText: 'Carbs (g)'))),
                  const SizedBox(width: 8),
                  Expanded(child: TextField(controller: fCtrl, keyboardType: TextInputType.number, decoration: const InputDecoration(labelText: 'Fat (g)'))),
                  const SizedBox(width: 8),
                  Expanded(child: TextField(controller: fiCtrl, keyboardType: TextInputType.number, decoration: const InputDecoration(labelText: 'Fiber (g)'))),
                ]),
              ],
            ),
          ),
          actions: [
            TextButton(onPressed: () => Navigator.of(ctx).pop(), child: const Text('Cancel')),
            FilledButton(
              onPressed: () {
                if (nameCtrl.text.trim().isEmpty) return;
                ctrl.addMeal(
                  name: nameCtrl.text.trim(),
                  slot: slot,
                  proteinG: double.tryParse(pCtrl.text) ?? 0,
                  carbsG: double.tryParse(cCtrl.text) ?? 0,
                  fatG: double.tryParse(fCtrl.text) ?? 0,
                  fiberG: double.tryParse(fiCtrl.text) ?? 0,
                );
                Navigator.of(ctx).pop();
              },
              child: const Text('Add Meal'),
            ),
          ],
        ),
      ),
    );
  }

  static void showEditHealth(BuildContext context, FitnessController ctrl) {
    final h = ctrl.health;
    final wtCtrl = TextEditingController(text: '${h.weightKg}');
    final bfCtrl = TextEditingController(text: '${h.bodyFatPct}');
    final rhrCtrl = TextEditingController(text: '${h.restingHr}');
    final hrvCtrl = TextEditingController(text: '${h.hrvMs}');
    final vo2Ctrl = TextEditingController(text: '${h.vo2Max}');
    final sleepCtrl = TextEditingController(text: '${ctrl.goals.sleepHrs}');

    showDialog<void>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Update Biometrics Check-In'),
        content: SizedBox(
          width: 420,
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Row(children: [
                Expanded(child: TextField(controller: wtCtrl, keyboardType: TextInputType.number, decoration: const InputDecoration(labelText: 'Weight (kg)'))),
                const SizedBox(width: 10),
                Expanded(child: TextField(controller: bfCtrl, keyboardType: TextInputType.number, decoration: const InputDecoration(labelText: 'Body Fat (%)'))),
              ]),
              const SizedBox(height: 12),
              Row(children: [
                Expanded(child: TextField(controller: rhrCtrl, keyboardType: TextInputType.number, decoration: const InputDecoration(labelText: 'Resting HR'))),
                const SizedBox(width: 10),
                Expanded(child: TextField(controller: hrvCtrl, keyboardType: TextInputType.number, decoration: const InputDecoration(labelText: 'HRV (ms)'))),
              ]),
              const SizedBox(height: 12),
              Row(children: [
                Expanded(child: TextField(controller: vo2Ctrl, keyboardType: TextInputType.number, decoration: const InputDecoration(labelText: 'VO2 Max'))),
                const SizedBox(width: 10),
                Expanded(child: TextField(controller: sleepCtrl, keyboardType: TextInputType.number, decoration: const InputDecoration(labelText: 'Sleep (hrs)'))),
              ]),
            ],
          ),
        ),
        actions: [
          TextButton(onPressed: () => Navigator.of(ctx).pop(), child: const Text('Cancel')),
          FilledButton(
            onPressed: () {
              ctrl.updateBiometrics(
                weightKg: double.tryParse(wtCtrl.text) ?? h.weightKg,
                bodyFatPct: double.tryParse(bfCtrl.text) ?? h.bodyFatPct,
                restingHr: int.tryParse(rhrCtrl.text) ?? h.restingHr,
                hrvMs: int.tryParse(hrvCtrl.text) ?? h.hrvMs,
                vo2Max: double.tryParse(vo2Ctrl.text) ?? h.vo2Max,
                sleepHrs: double.tryParse(sleepCtrl.text) ?? ctrl.goals.sleepHrs,
              );
              Navigator.of(ctx).pop();
            },
            child: const Text('Save Check-In'),
          ),
        ],
      ),
    );
  }

  static Widget _kv(String k, String v, {bool gold = false}) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 8),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          SizedBox(width: 150, child: Text(k, style: const TextStyle(fontSize: 12.5, color: AuricColors.inkMuted))),
          Expanded(
            child: Text(
              v,
              style: TextStyle(fontSize: 12.5, fontWeight: FontWeight.w600, color: gold ? AuricColors.goldInk : AuricColors.ink),
            ),
          ),
        ],
      ),
    );
  }
}
