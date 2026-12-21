/* Pure domain rules & calculations for Auric Athletics (Web + Node tests). */
(function (root) {
  'use strict';

  var TRAINING_MODALITIES = [
    'Weight Training',
    'Cardio',
    'HIIT',
    'Mobility',
    'Cross-Training',
  ];

  var ACTIVITY_MULTIPLIERS = {
    sedentary: 1.2,
    light: 1.375,
    moderate: 1.55,
    high: 1.725,
    athlete: 1.9,
  };

  var MACRO_PRESETS = {
    lean_cut: { label: 'Lean Cut', proteinRatio: 0.38, carbRatio: 0.34, fatRatio: 0.28, kcalOffset: -450 },
    recomp: { label: 'Body Recomp', proteinRatio: 0.35, carbRatio: 0.40, fatRatio: 0.25, kcalOffset: 0 },
    lean_bulk: { label: 'Lean Bulk', proteinRatio: 0.28, carbRatio: 0.47, fatRatio: 0.25, kcalOffset: 300 },
    endurance: { label: 'Endurance', proteinRatio: 0.24, carbRatio: 0.54, fatRatio: 0.22, kcalOffset: 250 },
  };

  function round1(val) {
    return Math.round(Number(val) * 10) / 10;
  }

  function clampPct(current, target) {
    var cur = Number(current) || 0;
    var tgt = Number(target) || 0;
    if (tgt <= 0) return 0;
    return Math.max(0, Math.min(100, Math.round((cur / tgt) * 100)));
  }

  /** BMI = weightKg / (heightM^2) with plain-language classification. */
  function calculateBmi(weightKg, heightCm) {
    var w = Number(weightKg);
    var h = Number(heightCm);
    if (!(w > 0) || !(h > 0)) return { bmi: 0, category: 'Invalid' };
    var meters = h / 100;
    var bmi = round1(w / (meters * meters));
    var category = 'Normal';
    if (bmi < 18.5) category = 'Underweight';
    else if (bmi < 25) category = 'Normal';
    else if (bmi < 30) category = 'Overweight';
    else category = 'Elevated';
    return { bmi: bmi, category: category };
  }

  /** Mifflin-St Jeor BMR calculation. */
  function calculateBmr(input) {
    var w = Number(input && input.weightKg);
    var h = Number(input && input.heightCm);
    var a = Number(input && input.age);
    var sex = (input && input.sex) === 'female' ? 'female' : 'male';
    if (!(w > 0) || !(h > 0) || !(a > 0)) return 0;
    var base = (10 * w) + (6.25 * h) - (5 * a);
    return Math.round(sex === 'female' ? base - 161 : base + 5);
  }

  /** Total Daily Energy Expenditure. */
  function calculateTdee(input) {
    var bmr = calculateBmr(input);
    var level = (input && input.activityLevel) || 'moderate';
    var mult = ACTIVITY_MULTIPLIERS[level] || 1.55;
    return Math.round(bmr * mult);
  }

  /** Calorie sum from grams using Atwater factors (4/4/9). */
  function calculateMacroCalories(proteinG, carbsG, fatG) {
    var p = Math.max(0, Number(proteinG) || 0);
    var c = Math.max(0, Number(carbsG) || 0);
    var f = Math.max(0, Number(fatG) || 0);
    return Math.round((p * 4) + (c * 4) + (f * 9));
  }

  /** Derive daily macro targets (g) from TDEE and goal preset. */
  function computeMacroTargets(tdee, presetKey) {
    var preset = MACRO_PRESETS[presetKey] || MACRO_PRESETS.recomp;
    var targetKcal = Math.max(1200, Math.round((Number(tdee) || 2000) + preset.kcalOffset));
    return {
      preset: presetKey in MACRO_PRESETS ? presetKey : 'recomp',
      label: preset.label,
      calories: targetKcal,
      proteinG: Math.round((targetKcal * preset.proteinRatio) / 4),
      carbsG: Math.round((targetKcal * preset.carbRatio) / 4),
      fatG: Math.round((targetKcal * preset.fatRatio) / 9),
    };
  }

  /** Sum daily nutrition totals from meal entries. */
  function summarizeMeals(meals) {
    return (meals || []).reduce(function (acc, m) {
      var p = Math.max(0, Number(m.proteinG) || 0);
      var c = Math.max(0, Number(m.carbsG) || 0);
      var f = Math.max(0, Number(m.fatG) || 0);
      var fi = Math.max(0, Number(m.fiberG) || 0);
      var kcal = m.calories != null && Number(m.calories) > 0
        ? Math.round(Number(m.calories))
        : calculateMacroCalories(p, c, f);
      return {
        calories: acc.calories + kcal,
        proteinG: Math.round(acc.proteinG + p),
        carbsG: Math.round(acc.carbsG + c),
        fatG: Math.round(acc.fatG + f),
        fiberG: Math.round(acc.fiberG + fi),
        count: acc.count + 1,
      };
    }, { calories: 0, proteinG: 0, carbsG: 0, fatG: 0, fiberG: 0, count: 0 });
  }

  /** Volume load (sets x reps x weightKg) for one exercise or an array of sets. */
  function calculateExerciseVolume(sets) {
    return (sets || []).reduce(function (sum, s) {
      var reps = Math.max(0, Number(s.reps) || 0);
      var w = Math.max(0, Number(s.weightKg) || 0);
      return sum + (reps * w);
    }, 0);
  }

  /** Completion % and completed volume across a daily trainer workout track. */
  function summarizeDailyTrack(exercises) {
    var totalSets = 0;
    var doneSets = 0;
    var totalVolume = 0;
    var doneVolume = 0;
    (exercises || []).forEach(function (ex) {
      (ex.sets || []).forEach(function (s) {
        totalSets += 1;
        var vol = (Math.max(0, Number(s.reps) || 0)) * (Math.max(0, Number(s.weightKg) || 0));
        totalVolume += vol;
        if (s.done) {
          doneSets += 1;
          doneVolume += vol;
        }
      });
    });
    return {
      totalSets: totalSets,
      doneSets: doneSets,
      completionPct: totalSets > 0 ? Math.round((doneSets / totalSets) * 100) : 0,
      totalVolumeKg: Math.round(totalVolume),
      doneVolumeKg: Math.round(doneVolume),
    };
  }

  /** Total HIIT duration (seconds) across rounds with work + rest per round. */
  function calculateHiitDurationSec(rounds, workSec, restSec, cooldownSec) {
    var r = Math.max(1, Math.round(Number(rounds) || 1));
    var w = Math.max(5, Math.round(Number(workSec) || 20));
    var rest = Math.max(0, Math.round(Number(restSec) || 0));
    var cd = Math.max(0, Math.round(Number(cooldownSec) || 0));
    return (r * w) + (Math.max(0, r - 1) * rest) + cd;
  }

  /** Format seconds as MM:SS. */
  function formatClock(sec) {
    var total = Math.max(0, Math.round(Number(sec) || 0));
    var m = Math.floor(total / 60);
    var s = total % 60;
    return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
  }

  /** Aggregate daily goals progress. */
  function evaluateDailyGoals(goals) {
    var list = [
      { key: 'steps', label: 'Steps', pct: clampPct(goals.stepsCurrent, goals.stepsTarget) },
      { key: 'calories', label: 'Active Calories', pct: clampPct(goals.caloriesBurned, goals.caloriesTarget) },
      { key: 'water', label: 'Hydration', pct: clampPct(goals.waterL, goals.waterTargetL) },
      { key: 'protein', label: 'Protein', pct: clampPct(goals.proteinG, goals.proteinTargetG) },
      { key: 'activeMin', label: 'Active Minutes', pct: clampPct(goals.activeMin, goals.activeMinTarget) },
      { key: 'sleep', label: 'Sleep', pct: clampPct(goals.sleepHrs, goals.sleepTargetHrs) },
    ];
    var overallPct = Math.round(list.reduce(function (s, i) { return s + i.pct; }, 0) / list.length);
    var metCount = list.filter(function (i) { return i.pct >= 100; }).length;
    return { items: list, overallPct: overallPct, metCount: metCount, totalCount: list.length };
  }

  /** Validate workout entry before saving. */
  function validateWorkout(entry) {
    var errors = [];
    if (!entry || !String(entry.title || '').trim()) errors.push('Workout title is required.');
    if (!entry || TRAINING_MODALITIES.indexOf(entry.modality) === -1) errors.push('Select a valid training modality.');
    var dur = Number(entry && entry.durationMin);
    if (Number.isNaN(dur) || dur < 1 || dur > 480) errors.push('Duration must be between 1 and 480 minutes.');
    var kcal = Number(entry && entry.calories);
    if (Number.isNaN(kcal) || kcal < 0 || kcal > 5000) errors.push('Calories must be between 0 and 5,000 kcal.');
    return { ok: errors.length === 0, errors: errors };
  }

  /** Validate meal entry before saving. */
  function validateMeal(entry) {
    var errors = [];
    if (!entry || !String(entry.name || '').trim()) errors.push('Meal name is required.');
    if (Number(entry && entry.proteinG) < 0 || Number(entry && entry.carbsG) < 0 || Number(entry && entry.fatG) < 0) {
      errors.push('Macro grams cannot be negative.');
    }
    return { ok: errors.length === 0, errors: errors };
  }

  /** Return initials for clean fallback avatar emblems. */
  function initials(name) {
    return String(name || 'AA')
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map(function (w) { return w[0] ? w[0].toUpperCase() : ''; })
      .join('') || 'AA';
  }

  /** Epley estimated 1RM. */
  function estimateOneRepMax(weightKg, reps) {
    var w = Number(weightKg) || 0;
    var r = Number(reps) || 0;
    if (w <= 0 || r <= 0) return 0;
    if (r === 1) return Math.round(w);
    return round1(w * (1 + r / 30));
  }

  var api = {
    TRAINING_MODALITIES: TRAINING_MODALITIES,
    ACTIVITY_MULTIPLIERS: ACTIVITY_MULTIPLIERS,
    MACRO_PRESETS: MACRO_PRESETS,
    clampPct: clampPct,
    calculateBmi: calculateBmi,
    calculateBmr: calculateBmr,
    calculateTdee: calculateTdee,
    calculateMacroCalories: calculateMacroCalories,
    computeMacroTargets: computeMacroTargets,
    summarizeMeals: summarizeMeals,
    calculateExerciseVolume: calculateExerciseVolume,
    summarizeDailyTrack: summarizeDailyTrack,
    calculateHiitDurationSec: calculateHiitDurationSec,
    formatClock: formatClock,
    evaluateDailyGoals: evaluateDailyGoals,
    validateWorkout: validateWorkout,
    validateMeal: validateMeal,
    initials: initials,
    estimateOneRepMax: estimateOneRepMax,
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.FitRules = api;
})(typeof window !== 'undefined' ? window : globalThis);
