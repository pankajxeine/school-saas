import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import vm from 'node:vm';

interface FitRulesApi {
  TRAINING_MODALITIES: string[];
  calculateBmi: (w: number, h: number) => { bmi: number; category: string };
  calculateBmr: (i: { weightKg: number; heightCm: number; age: number; sex: string }) => number;
  calculateTdee: (i: { weightKg: number; heightCm: number; age: number; sex: string; activityLevel: string }) => number;
  calculateMacroCalories: (p: number, c: number, f: number) => number;
  computeMacroTargets: (tdee: number, preset: string) => { calories: number; proteinG: number; carbsG: number; fatG: number };
  summarizeMeals: (meals: Array<{ proteinG: number; carbsG: number; fatG: number; fiberG?: number; calories?: number }>) => { calories: number; proteinG: number; carbsG: number; fatG: number; fiberG: number; count: number };
  calculateExerciseVolume: (sets: Array<{ reps: number; weightKg: number }>) => number;
  summarizeDailyTrack: (exercises: Array<{ sets: Array<{ reps: number; weightKg: number; done: boolean }> }>) => { totalSets: number; doneSets: number; completionPct: number; totalVolumeKg: number; doneVolumeKg: number };
  calculateHiitDurationSec: (rounds: number, workSec: number, restSec: number, cooldownSec?: number) => number;
  formatClock: (sec: number) => string;
  evaluateDailyGoals: (g: Record<string, number>) => { overallPct: number; metCount: number; totalCount: number };
  validateWorkout: (w: Record<string, unknown>) => { ok: boolean; errors: string[] };
  validateMeal: (m: Record<string, unknown>) => { ok: boolean; errors: string[] };
  estimateOneRepMax: (w: number, r: number) => number;
}

function loadFitRules(): FitRulesApi {
  const sandbox: Record<string, unknown> = {};
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  vm.runInNewContext(readFileSync(resolve('js/fit_rules.js'), 'utf-8'), sandbox);
  return sandbox.FitRules as FitRulesApi;
}

test('calculateBmi classifies weight/height accurately', () => {
  const r = loadFitRules();
  assert.deepEqual({ ...r.calculateBmi(62.4, 168) }, { bmi: 22.1, category: 'Normal' });
  assert.deepEqual({ ...r.calculateBmi(49, 170) }, { bmi: 17, category: 'Underweight' });
  assert.deepEqual({ ...r.calculateBmi(82, 175) }, { bmi: 26.8, category: 'Overweight' });
  assert.deepEqual({ ...r.calculateBmi(105, 175) }, { bmi: 34.3, category: 'Elevated' });
});

test('calculateBmr and calculateTdee compute Mifflin-St Jeor accurately', () => {
  const r = loadFitRules();
  assert.equal(r.calculateBmr({ weightKg: 62.4, heightCm: 168, age: 28, sex: 'female' }), 1373);
  assert.equal(r.calculateBmr({ weightKg: 80, heightCm: 180, age: 30, sex: 'male' }), 1780);
  assert.equal(r.calculateTdee({ weightKg: 80, heightCm: 180, age: 30, sex: 'male', activityLevel: 'moderate' }), 2759);
});

test('macro calorie math and meal summarization use 4/4/9 factors', () => {
  const r = loadFitRules();
  assert.equal(r.calculateMacroCalories(150, 200, 60), 1940);
  const targets = r.computeMacroTargets(2400, 'lean_cut');
  assert.equal(targets.calories, 1950);
  assert.ok(targets.proteinG > 170);

  const sum = r.summarizeMeals([
    { proteinG: 40, carbsG: 30, fatG: 10, fiberG: 6 },
    { proteinG: 35, carbsG: 50, fatG: 12, fiberG: 8 },
  ]);
  assert.equal(sum.calories, 818);
  assert.equal(sum.proteinG, 75);
  assert.equal(sum.carbsG, 80);
  assert.equal(sum.fatG, 22);
  assert.equal(sum.fiberG, 14);
  assert.equal(sum.count, 2);
});

test('training volume, daily track completion, HIIT timer, and 1RM math', () => {
  const r = loadFitRules();
  assert.equal(r.calculateExerciseVolume([{ reps: 8, weightKg: 70 }, { reps: 5, weightKg: 85 }]), 985);
  const track = r.summarizeDailyTrack([
    {
      sets: [
        { reps: 8, weightKg: 70, done: true },
        { reps: 5, weightKg: 85, done: false },
      ],
    },
  ]);
  assert.equal(track.totalSets, 2);
  assert.equal(track.doneSets, 1);
  assert.equal(track.completionPct, 50);
  assert.equal(track.doneVolumeKg, 560);
  assert.equal(track.totalVolumeKg, 985);

  assert.equal(r.calculateHiitDurationSec(6, 40, 20, 0), 340);
  assert.equal(r.formatClock(340), '05:40');
  assert.equal(r.estimateOneRepMax(100, 5), 116.7);
});

test('daily goal evaluation and form validators reject invalid inputs', () => {
  const r = loadFitRules();
  const ev = r.evaluateDailyGoals({
    stepsCurrent: 12000,
    stepsTarget: 12000,
    caloriesBurned: 400,
    caloriesTarget: 800,
    waterL: 3.5,
    waterTargetL: 3.0,
    proteinG: 145,
    proteinTargetG: 145,
    activeMin: 60,
    activeMinTarget: 60,
    sleepHrs: 6,
    sleepTargetHrs: 8,
  });
  assert.equal(ev.metCount, 4);
  assert.equal(ev.totalCount, 6);
  assert.equal(ev.overallPct, 88);

  assert.equal(r.validateWorkout({ title: '', modality: 'HIIT', durationMin: 30, calories: 300 }).ok, false);
  assert.equal(r.validateWorkout({ title: 'Sprints', modality: 'HIIT', durationMin: 30, calories: 350 }).ok, true);
  assert.equal(r.validateMeal({ name: 'Oats', proteinG: -5, carbsG: 20, fatG: 3 }).ok, false);
});
