/* Auric Athletics — localStorage-persisted state store & rich deterministic seed data. */
(function (root) {
  'use strict';

  var STORAGE_KEY = 'auric.fitness.v1.state';

  var ASSETS = {
    hero: './src/assets/images/auric_hero_studio_1797870309647.jpg',
    trainingHiit: './src/assets/images/auric_training_hiit_1797870314100.jpg',
    marcus: './src/assets/images/auric_trainer_marcus_1797870311752.jpg',
    elena: './src/assets/images/auric_trainer_elena_1797870311944.jpg',
    priya: './src/assets/images/auric_trainee_priya_1797870313812.jpg',
  };

  function seedState() {
    return {
      roleView: 'trainee', // 'trainee' | 'trainer'
      activeTraineeId: 'tr-priya',
      activeDayIndex: 0, // 0..6 (Mon..Sun)
      assets: ASSETS,
      trainers: [
        {
          id: 'co-marcus',
          name: 'Marcus Vance',
          title: 'Head Strength & Performance Coach',
          specialty: 'Weight Training',
          certifications: ['CSCS', 'USAW-L2', 'Precision Nutrition L1'],
          experienceYears: 11,
          activeTrainees: 18,
          rating: 4.9,
          availability: 'Mon–Sat · 06:00–14:00',
          outcome: '+28% average compound lift total over 16 weeks',
          bio: 'Builds periodized barbell hypertrophy and powerlifting blocks calibrated around weekly readiness, bar speed, and sustainable joint longevity.',
          image: ASSETS.marcus,
          programs: ['Obsidian Strength 12-Wk', 'Upper/Lower Hypertrophy', 'Powerbuilding Peak'],
        },
        {
          id: 'co-elena',
          name: 'Elena Brooks',
          title: 'HIIT, Metabolic & Mobility Specialist',
          specialty: 'HIIT',
          certifications: ['ACSM-EP', 'FRCms', 'CrossFit L2'],
          experienceYears: 8,
          activeTrainees: 22,
          rating: 4.9,
          availability: 'Tue–Sun · 07:00–18:00',
          outcome: '-4.2 min median 5K pace drop in 10 weeks',
          bio: 'Designs high-output anaerobic intervals, Zone 2 aerobic engines, and thoracic/hip mobility sequences that restore range without burnout.',
          image: ASSETS.elena,
          programs: ['Apex HIIT Engine', 'Zone 2 Base Builder', 'Daily Joint Restoration'],
        },
        {
          id: 'co-devon',
          name: 'Devon Hart',
          title: 'Sports Nutrition & Recomp Director',
          specialty: 'Nutrition',
          certifications: ['RD', 'CSSD', 'ISSN'],
          experienceYears: 9,
          activeTrainees: 15,
          rating: 4.8,
          availability: 'Mon–Fri · 09:00–17:00',
          outcome: '-5.8 kg fat mass while preserving lean tissue (12 wks)',
          bio: 'Pairs carb-periodized fueling around heavy strength days with electrolyte planning, recovery sleep hygiene, and sustainable meal templates.',
          image: '',
          programs: ['Athletic Recomp Macro Plan', 'Lean Cut Protocol', 'Race-Week Fueling'],
        },
      ],
      trainees: [
        {
          id: 'tr-priya',
          name: 'Priya Nair',
          goal: 'Body Recomposition & Half-Marathon Base',
          phase: 'Recomp · Week 7 of 12',
          coachId: 'co-marcus',
          adherencePct: 94,
          weightKg: 62.4,
          weightDeltaKg: -2.1,
          bodyFatPct: 21.8,
          streakDays: 14,
          image: ASSETS.priya,
          prs: { benchKg: 57.5, squatKg: 95, deadliftKg: 117.5, run5k: '23:18' },
          measurements: { waistCm: 70, chestCm: 89, hipCm: 95, armCm: 29.5 },
          notes: 'Prioritizing squat depth pause work and Thursday Zone 2 run volume.',
        },
        {
          id: 'tr-daniel',
          name: 'Daniel Kim',
          goal: 'Lean Strength & Lower Back Resilience',
          phase: 'Hypertrophy · Week 4 of 12',
          coachId: 'co-marcus',
          adherencePct: 88,
          weightKg: 79.2,
          weightDeltaKg: 1.4,
          bodyFatPct: 14.6,
          streakDays: 9,
          image: '',
          prs: { benchKg: 102.5, squatKg: 142.5, deadliftKg: 175, run5k: '24:45' },
          measurements: { waistCm: 81, chestCm: 103, hipCm: 98, armCm: 37.2 },
          notes: 'Swap conventional pulls for trap-bar RDLs during high-fatigue microcycles.',
        },
        {
          id: 'tr-maya',
          name: 'Maya Rodriguez',
          goal: 'HIIT Conditioning & Fat Loss',
          phase: 'Metabolic Cut · Week 9 of 12',
          coachId: 'co-elena',
          adherencePct: 92,
          weightKg: 66.8,
          weightDeltaKg: -4.4,
          bodyFatPct: 23.4,
          streakDays: 18,
          image: '',
          prs: { benchKg: 47.5, squatKg: 82.5, deadliftKg: 105, run5k: '22:09' },
          measurements: { waistCm: 74, chestCm: 92, hipCm: 99, armCm: 30.8 },
          notes: 'Responding well to 40/20 assault bike intervals and daily step floor.',
        },
        {
          id: 'tr-ethan',
          name: 'Ethan Brooks',
          goal: 'Athletic Speed & Endurance',
          phase: 'Endurance Build · Week 5 of 16',
          coachId: 'co-elena',
          adherencePct: 85,
          weightKg: 74.0,
          weightDeltaKg: -0.9,
          bodyFatPct: 12.9,
          streakDays: 6,
          image: '',
          prs: { benchKg: 90, squatKg: 125, deadliftKg: 155, run5k: '19:54' },
          measurements: { waistCm: 78, chestCm: 99, hipCm: 95, armCm: 35.1 },
          notes: 'Added ankle mobility warmup before Tuesday track threshold blocks.',
        },
      ],
      dailyGoals: {
        stepsCurrent: 9240,
        stepsTarget: 12000,
        caloriesBurned: 640,
        caloriesTarget: 800,
        waterL: 2.5,
        waterTargetL: 3.2,
        proteinG: 124,
        proteinTargetG: 145,
        activeMin: 58,
        activeMinTarget: 75,
        sleepHrs: 7.4,
        sleepTargetHrs: 8.0,
        streakDays: 14,
        weeklyConsistency: [92, 100, 86, 95, 78, 88, 81],
      },
      weeklyVolume: [
        { day: 'Mon', minutes: 62, kcal: 540, label: 'Upper Push' },
        { day: 'Tue', minutes: 48, kcal: 460, label: 'Zone 2 Run' },
        { day: 'Wed', minutes: 70, kcal: 640, label: 'Lower Power' },
        { day: 'Thu', minutes: 35, kcal: 410, label: 'HIIT Sprints' },
        { day: 'Fri', minutes: 58, kcal: 510, label: 'Pull + Core' },
        { day: 'Sat', minutes: 80, kcal: 720, label: 'Cross-Train' },
        { day: 'Sun', minutes: 30, kcal: 190, label: 'Mobility' },
      ],
      trainingProfiles: [
        {
          id: 'tp-weight',
          modality: 'Weight Training',
          title: 'Progressive Hypertrophy & Strength',
          frequency: '4 days / week',
          avgDuration: '60 min',
          focus: 'Compound barbell lifts, controlled eccentrics, RPE 7–9',
          equipment: 'Power rack, Olympic barbell, dumbbells, cables',
          targetZone: '70–85% 1RM load band',
        },
        {
          id: 'tp-cardio',
          modality: 'Cardio',
          title: 'Zone 2 Aerobic Base & Tempo',
          frequency: '2–3 days / week',
          avgDuration: '45 min',
          focus: 'Conversational pacing, cadence efficiency, lactate threshold',
          equipment: 'Treadmill, road run, Concept2 rower, bike',
          targetZone: '65–75% max HR (128–144 bpm)',
        },
        {
          id: 'tp-hiit',
          modality: 'HIIT',
          title: 'Anaerobic Power & Metabolic Intervals',
          frequency: '2 days / week',
          avgDuration: '28 min',
          focus: 'Tabata, EMOM, 40/20 work-rest ratios, VO2 max spikes',
          equipment: 'Kettlebells, battle ropes, air bike, sled',
          targetZone: '85–95% max HR peaks',
        },
        {
          id: 'tp-mobility',
          modality: 'Mobility',
          title: 'Joint Range, Spine & Recovery Flow',
          frequency: 'Daily micro-session',
          avgDuration: '20 min',
          focus: 'PAILs/RAILs, thoracic rotation, hip capsule decompression',
          equipment: 'Mat, dowel, resistance bands, foam roller',
          targetZone: 'RPE 2–3 restorative',
        },
        {
          id: 'tp-cross',
          modality: 'Cross-Training',
          title: 'Athletic Conditioning Complexes',
          frequency: '1 day / week',
          avgDuration: '50 min',
          focus: 'Loaded carries, sled pushes, rotational power, agility',
          equipment: 'Turf lane, prowler sled, sandbags, med balls',
          targetZone: 'Mixed aerobic / anaerobic',
        },
      ],
      workouts: [
        {
          id: 'wk-101',
          date: '2026-12-21',
          title: 'Lower Body Power & Pause Squats',
          modality: 'Weight Training',
          coachId: 'co-marcus',
          durationMin: 64,
          calories: 560,
          volumeKg: 6420,
          rpe: 8.5,
          notes: 'Hit 3s pause depth cleanly on working sets.',
        },
        {
          id: 'wk-102',
          date: '2026-12-20',
          title: 'Battle Rope & Kettlebell EMOM',
          modality: 'HIIT',
          coachId: 'co-elena',
          durationMin: 28,
          calories: 410,
          volumeKg: 1920,
          rpe: 9.0,
          notes: '6 rounds of 40s work / 20s rest; peak HR 181 bpm.',
        },
        {
          id: 'wk-103',
          date: '2026-12-19',
          title: 'Zone 2 Tempo Progression Run',
          modality: 'Cardio',
          coachId: 'co-elena',
          durationMin: 46,
          calories: 485,
          volumeKg: 0,
          rpe: 6.5,
          notes: '7.4 km steady negative split, avg HR 142 bpm.',
        },
        {
          id: 'wk-104',
          date: '2026-12-18',
          title: 'Thoracic & Hip Mobility Reset',
          modality: 'Mobility',
          coachId: 'co-elena',
          durationMin: 22,
          calories: 115,
          volumeKg: 0,
          rpe: 3.0,
          notes: '90/90 switches, couch stretch, box breathing cooldown.',
        },
        {
          id: 'wk-105',
          date: '2026-12-17',
          title: 'Upper Body Push / Pull Hypertrophy',
          modality: 'Weight Training',
          coachId: 'co-marcus',
          durationMin: 58,
          calories: 490,
          volumeKg: 5180,
          rpe: 8.0,
          notes: 'Clean lockouts on weighted dips and incline DB press.',
        },
        {
          id: 'wk-106',
          date: '2026-12-16',
          title: 'Turf Sled & Carry Complex',
          modality: 'Cross-Training',
          coachId: 'co-elena',
          durationMin: 45,
          calories: 530,
          volumeKg: 2800,
          rpe: 8.5,
          notes: 'Farmers carry 32kg/hand paired with heavy prowler push.',
        },
      ],
      dailyTracks: [
        {
          dayKey: 'mon',
          dow: 'Mon',
          num: '21',
          tag: 'Strength',
          sessionTitle: 'Lower Strength & Posterior Chain',
          modality: 'Weight Training',
          coachId: 'co-marcus',
          targetMin: 60,
          trainerCue: 'Drive knees out on the ascent and keep 2 reps in reserve on the top set.',
          feedback: '',
          completed: false,
          exercises: [
            {
              id: 'ex-1',
              name: 'Barbell Back Squat',
              restSec: 150,
              tempo: '3-1-1-0',
              cue: 'Pause 1 second at parallel before explosive drive.',
              sets: [
                { setNo: 1, weightKg: 70, reps: 8, done: true },
                { setNo: 2, weightKg: 80, reps: 6, done: true },
                { setNo: 3, weightKg: 85, reps: 5, done: false },
                { setNo: 4, weightKg: 85, reps: 5, done: false },
              ],
            },
            {
              id: 'ex-2',
              name: 'Romanian Deadlift',
              restSec: 120,
              tempo: '3-0-1-1',
              cue: 'Hinge hips straight back; keep bar close to shins.',
              sets: [
                { setNo: 1, weightKg: 75, reps: 10, done: true },
                { setNo: 2, weightKg: 80, reps: 8, done: false },
                { setNo: 3, weightKg: 80, reps: 8, done: false },
              ],
            },
            {
              id: 'ex-3',
              name: 'Bulgarian Split Squat',
              restSec: 90,
              tempo: '2-1-1-0',
              cue: 'Control the drop; slight forward torso lean.',
              sets: [
                { setNo: 1, weightKg: 24, reps: 10, done: false },
                { setNo: 2, weightKg: 24, reps: 10, done: false },
                { setNo: 3, weightKg: 24, reps: 10, done: false },
              ],
            },
          ],
        },
        {
          dayKey: 'tue',
          dow: 'Tue',
          num: '22',
          tag: 'HIIT',
          sessionTitle: 'Metabolic Kettlebell & Sled HIIT',
          modality: 'HIIT',
          coachId: 'co-elena',
          targetMin: 35,
          trainerCue: 'Push hard for 40 seconds, nasal breathe during the 20s reset.',
          feedback: '',
          completed: false,
          exercises: [
            {
              id: 'ex-t1',
              name: 'Kettlebell Swings',
              restSec: 20,
              tempo: 'Explosive',
              cue: 'Snap hips hard; arms stay relaxed.',
              sets: [
                { setNo: 1, weightKg: 24, reps: 20, done: false },
                { setNo: 2, weightKg: 24, reps: 20, done: false },
                { setNo: 3, weightKg: 24, reps: 20, done: false },
                { setNo: 4, weightKg: 24, reps: 20, done: false },
              ],
            },
            {
              id: 'ex-t2',
              name: 'Battle Rope Alternating Waves',
              restSec: 40,
              tempo: 'Max Output',
              cue: 'Athletic quarter-squat stance, quiet shoulders.',
              sets: [
                { setNo: 1, weightKg: 14, reps: 40, done: false },
                { setNo: 2, weightKg: 14, reps: 40, done: false },
                { setNo: 3, weightKg: 14, reps: 40, done: false },
              ],
            },
          ],
        },
        {
          dayKey: 'wed',
          dow: 'Wed',
          num: '23',
          tag: 'Cardio',
          sessionTitle: 'Zone 2 Aerobic Base Run',
          modality: 'Cardio',
          coachId: 'co-elena',
          targetMin: 45,
          trainerCue: 'Hold 136–144 bpm HR ceiling; cadence near 174 spm.',
          feedback: '',
          completed: false,
          exercises: [
            {
              id: 'ex-w1',
              name: 'Easy Aerobic Run (km)',
              restSec: 0,
              tempo: 'Steady Zone 2',
              cue: 'Conversational pace throughout.',
              sets: [{ setNo: 1, weightKg: 1, reps: 7, done: false }],
            },
          ],
        },
        {
          dayKey: 'thu',
          dow: 'Thu',
          num: '24',
          tag: 'Upper',
          sessionTitle: 'Upper Push & Pull Precision',
          modality: 'Weight Training',
          coachId: 'co-marcus',
          targetMin: 58,
          trainerCue: 'Squeeze lats down before initiating each press or pull.',
          feedback: '',
          completed: false,
          exercises: [
            {
              id: 'ex-th1',
              name: 'Incline Dumbbell Press',
              restSec: 120,
              tempo: '3-1-1-0',
              cue: '45° elbow tuck, full stretch at bottom.',
              sets: [
                { setNo: 1, weightKg: 26, reps: 10, done: false },
                { setNo: 2, weightKg: 28, reps: 8, done: false },
                { setNo: 3, weightKg: 28, reps: 8, done: false },
              ],
            },
            {
              id: 'ex-th2',
              name: 'Weighted Pull-Up',
              restSec: 120,
              tempo: '2-0-1-1',
              cue: 'Chest to bar, pause briefly at top.',
              sets: [
                { setNo: 1, weightKg: 10, reps: 6, done: false },
                { setNo: 2, weightKg: 10, reps: 6, done: false },
                { setNo: 3, weightKg: 10, reps: 6, done: false },
              ],
            },
          ],
        },
        {
          dayKey: 'fri',
          dow: 'Fri',
          num: '25',
          tag: 'Cross',
          sessionTitle: 'Full-Body Athletic Complex',
          modality: 'Cross-Training',
          coachId: 'co-elena',
          targetMin: 50,
          trainerCue: 'Move briskly between carries and core anti-rotation work.',
          feedback: '',
          completed: false,
          exercises: [
            {
              id: 'ex-f1',
              name: 'Farmers Carry (m)',
              restSec: 90,
              tempo: 'Tall Posture',
              cue: 'Packed shoulders, brisk heel-toe stride.',
              sets: [
                { setNo: 1, weightKg: 32, reps: 40, done: false },
                { setNo: 2, weightKg: 32, reps: 40, done: false },
                { setNo: 3, weightKg: 32, reps: 40, done: false },
              ],
            },
          ],
        },
        {
          dayKey: 'sat',
          dow: 'Sat',
          num: '26',
          tag: 'Cardio',
          sessionTitle: 'Long Endurance Row + Walk',
          modality: 'Cardio',
          coachId: 'co-elena',
          targetMin: 60,
          trainerCue: 'Focus on leg drive before hip swing on the erg.',
          feedback: '',
          completed: false,
          exercises: [
            {
              id: 'ex-sa1',
              name: 'Concept2 Row (500m splits)',
              restSec: 60,
              tempo: '22 spm',
              cue: 'Consistent split pacing across intervals.',
              sets: [
                { setNo: 1, weightKg: 1, reps: 5, done: false },
                { setNo: 2, weightKg: 1, reps: 5, done: false },
              ],
            },
          ],
        },
        {
          dayKey: 'sun',
          dow: 'Sun',
          num: '27',
          tag: 'Mobility',
          sessionTitle: 'Sunday Recovery & Mobility Flow',
          modality: 'Mobility',
          coachId: 'co-elena',
          targetMin: 25,
          trainerCue: 'Slow diaphragmatic exhales during end-range holds.',
          feedback: '',
          completed: false,
          exercises: [
            {
              id: 'ex-su1',
              name: '90/90 Hip Switches & Thoracic Openers',
              restSec: 30,
              tempo: 'Slow Flow',
              cue: 'Move pain-free within controlled end ranges.',
              sets: [
                { setNo: 1, weightKg: 0, reps: 10, done: false },
                { setNo: 2, weightKg: 0, reps: 10, done: false },
              ],
            },
          ],
        },
      ],
      nutrition: {
        preset: 'recomp',
        dietStyle: 'High-Protein Mediterranean',
        meals: [
          {
            id: 'ml-1',
            slot: 'Breakfast',
            time: '07:45',
            name: 'Skyr Bowl, Whey Isolate & Berries',
            proteinG: 42,
            carbsG: 38,
            fatG: 9,
            fiberG: 7,
            calories: 401,
          },
          {
            id: 'ml-2',
            slot: 'Lunch',
            time: '12:30',
            name: 'Grilled Salmon, Quinoa & Charred Greens',
            proteinG: 44,
            carbsG: 52,
            fatG: 18,
            fiberG: 9,
            calories: 546,
          },
          {
            id: 'ml-3',
            slot: 'Pre-Workout',
            time: '16:15',
            name: 'Sourdough Toast, Banana & Sea Salt Honey',
            proteinG: 8,
            carbsG: 46,
            fatG: 2,
            fiberG: 3,
            calories: 234,
          },
          {
            id: 'ml-4',
            slot: 'Dinner',
            time: '19:45',
            name: 'Herb Chicken Breast, Sweet Potato & Avocado',
            proteinG: 48,
            carbsG: 48,
            fatG: 16,
            fiberG: 8,
            calories: 528,
          },
        ],
        supplements: [
          { id: 'sp-1', name: 'Creatine Monohydrate', dose: '5 g · Daily', taken: true },
          { id: 'sp-2', name: 'Electrolytes (Sodium/Potassium)', dose: '1 packet · Training', taken: true },
          { id: 'sp-3', name: 'Omega-3 EPA/DHA', dose: '2 g · With lunch', taken: false },
          { id: 'sp-4', name: 'Vitamin D3 + K2', dose: '2000 IU · Morning', taken: true },
          { id: 'sp-5', name: 'Magnesium Glycinate', dose: '300 mg · Before bed', taken: false },
        ],
      },
      health: {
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
        injuries: 'Mild left ankle stiffness on cold mornings (managed with band drills).',
        allergies: 'Shellfish',
        logs: [
          { date: '2026-12-21', weightKg: 62.4, restingHr: 52, hrvMs: 74, sleepHrs: 7.4, energy: 'High' },
          { date: '2026-12-18', weightKg: 62.7, restingHr: 53, hrvMs: 70, sleepHrs: 7.1, energy: 'Good' },
          { date: '2026-12-14', weightKg: 63.1, restingHr: 55, hrvMs: 65, sleepHrs: 6.6, energy: 'Moderate' },
          { date: '2026-12-10', weightKg: 63.5, restingHr: 54, hrvMs: 69, sleepHrs: 7.6, energy: 'High' },
        ],
      },
    };
  }

  var listeners = [];
  var state = load();

  function load() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return seedState();
      var parsed = JSON.parse(raw);
      if (!parsed || !parsed.trainers || !parsed.dailyTracks) return seedState();
      parsed.assets = ASSETS;
      return parsed;
    } catch (e) {
      return seedState();
    }
  }

  function persist() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      /* ignore quota errors */
    }
    listeners.forEach(function (fn) { fn(state); });
  }

  function nextId(prefix) {
    return prefix + '-' + Math.random().toString(36).slice(2, 8);
  }

  function todayIso() {
    return new Date().toISOString().slice(0, 10);
  }

  var store = {
    ASSETS: ASSETS,
    getState: function () { return state; },
    subscribe: function (fn) { listeners.push(fn); },
    resetDemo: function () {
      state = seedState();
      persist();
    },
    setRoleView: function (role) {
      state.roleView = role === 'trainer' ? 'trainer' : 'trainee';
      persist();
    },
    setActiveDay: function (idx) {
      state.activeDayIndex = Math.max(0, Math.min(state.dailyTracks.length - 1, Number(idx) || 0));
      persist();
    },
    setActiveTrainee: function (id) {
      state.activeTraineeId = id;
      persist();
    },
    addTrainer: function (payload) {
      if (!String(payload.name || '').trim()) return { ok: false, error: 'Trainer name is required.' };
      state.trainers.unshift({
        id: nextId('co'),
        name: String(payload.name).trim(),
        title: String(payload.title || 'Performance Coach').trim(),
        specialty: String(payload.specialty || 'Weight Training'),
        certifications: String(payload.certifications || 'CSCS').split(',').map(function (s) { return s.trim(); }).filter(Boolean),
        experienceYears: Number(payload.experienceYears) || 5,
        activeTrainees: Number(payload.activeTrainees) || 0,
        rating: 5.0,
        availability: String(payload.availability || 'Mon–Fri · 07:00–15:00').trim(),
        outcome: String(payload.outcome || 'Custom periodized athlete coaching').trim(),
        bio: String(payload.bio || 'Dedicated performance specialist crafting measurable training progressions.').trim(),
        image: '',
        programs: [String(payload.program || 'Foundations Block').trim()],
      });
      persist();
      return { ok: true };
    },
    addTrainee: function (payload) {
      if (!String(payload.name || '').trim()) return { ok: false, error: 'Trainee name is required.' };
      state.trainees.unshift({
        id: nextId('tr'),
        name: String(payload.name).trim(),
        goal: String(payload.goal || 'General Strength & Conditioning').trim(),
        phase: String(payload.phase || 'Foundation · Week 1 of 12').trim(),
        coachId: payload.coachId || (state.trainers[0] && state.trainers[0].id) || '',
        adherencePct: 100,
        weightKg: Number(payload.weightKg) || 70,
        weightDeltaKg: 0,
        bodyFatPct: Number(payload.bodyFatPct) || 18,
        streakDays: 1,
        image: '',
        prs: {
          benchKg: Number(payload.benchKg) || 0,
          squatKg: Number(payload.squatKg) || 0,
          deadliftKg: Number(payload.deadliftKg) || 0,
          run5k: String(payload.run5k || '—'),
        },
        measurements: { waistCm: 78, chestCm: 96, hipCm: 96, armCm: 32 },
        notes: String(payload.notes || 'Onboarded into Auric daily tracking plan.').trim(),
      });
      persist();
      return { ok: true };
    },
    logWorkout: function (payload) {
      var v = root.FitRules.validateWorkout(payload);
      if (!v.ok) return { ok: false, error: v.errors[0] };
      var w = {
        id: nextId('wk'),
        date: payload.date || todayIso(),
        title: String(payload.title).trim(),
        modality: payload.modality,
        coachId: payload.coachId || 'co-marcus',
        durationMin: Math.round(Number(payload.durationMin)),
        calories: Math.round(Number(payload.calories)),
        volumeKg: Math.max(0, Math.round(Number(payload.volumeKg) || 0)),
        rpe: Number(payload.rpe) || 7.5,
        notes: String(payload.notes || '').trim(),
      };
      state.workouts.unshift(w);
      state.dailyGoals.caloriesBurned += w.calories;
      state.dailyGoals.activeMin += w.durationMin;
      var lastDay = state.weeklyVolume[state.weeklyVolume.length - 1];
      if (lastDay) {
        lastDay.minutes += w.durationMin;
        lastDay.kcal += w.calories;
      }
      persist();
      return { ok: true, workout: w };
    },
    deleteWorkout: function (id) {
      state.workouts = state.workouts.filter(function (w) { return w.id !== id; });
      persist();
    },
    toggleTrackSet: function (dayIndex, exId, setNo, done, weightKg, reps) {
      var day = state.dailyTracks[dayIndex];
      if (!day) return;
      var ex = day.exercises.find(function (e) { return e.id === exId; });
      if (!ex) return;
      var s = ex.sets.find(function (x) { return x.setNo === setNo; });
      if (!s) return;
      if (done != null) s.done = !!done;
      if (weightKg != null && !Number.isNaN(Number(weightKg))) s.weightKg = Math.max(0, Number(weightKg));
      if (reps != null && !Number.isNaN(Number(reps))) s.reps = Math.max(0, Math.round(Number(reps)));
      persist();
    },
    addTrackExercise: function (dayIndex, payload) {
      var day = state.dailyTracks[dayIndex];
      if (!day) return { ok: false, error: 'Invalid training day.' };
      if (!String(payload.name || '').trim()) return { ok: false, error: 'Exercise name is required.' };
      var count = Math.max(1, Math.min(8, Math.round(Number(payload.setCount) || 3)));
      var weight = Math.max(0, Number(payload.weightKg) || 0);
      var reps = Math.max(1, Math.round(Number(payload.reps) || 10));
      var sets = [];
      for (var i = 1; i <= count; i++) {
        sets.push({ setNo: i, weightKg: weight, reps: reps, done: false });
      }
      day.exercises.push({
        id: nextId('ex'),
        name: String(payload.name).trim(),
        restSec: Math.max(0, Math.round(Number(payload.restSec) || 90)),
        tempo: String(payload.tempo || 'Controlled').trim(),
        cue: String(payload.cue || 'Full range of motion with steady tempo.').trim(),
        sets: sets,
      });
      persist();
      return { ok: true };
    },
    completeTrackDay: function (dayIndex, feedback) {
      var day = state.dailyTracks[dayIndex];
      if (!day) return { ok: false };
      day.completed = true;
      if (feedback != null) day.feedback = String(feedback).trim();
      var summary = root.FitRules.summarizeDailyTrack(day.exercises);
      state.workouts.unshift({
        id: nextId('wk'),
        date: todayIso(),
        title: day.sessionTitle,
        modality: day.modality,
        coachId: day.coachId,
        durationMin: day.targetMin,
        calories: Math.round(day.targetMin * 8.2),
        volumeKg: summary.doneVolumeKg || summary.totalVolumeKg,
        rpe: 8.0,
        notes: day.feedback || 'Completed from Daily Trainer Track.',
      });
      state.dailyGoals.activeMin += day.targetMin;
      state.dailyGoals.caloriesBurned += Math.round(day.targetMin * 8.2);
      persist();
      return { ok: true };
    },
    incrementGoal: function (field, delta) {
      if (field === 'waterL') {
        state.dailyGoals.waterL = Math.max(0, Math.round((state.dailyGoals.waterL + delta) * 100) / 100);
      } else if (field === 'stepsCurrent') {
        state.dailyGoals.stepsCurrent = Math.max(0, Math.round(state.dailyGoals.stepsCurrent + delta));
      } else if (field === 'activeMin') {
        state.dailyGoals.activeMin = Math.max(0, Math.round(state.dailyGoals.activeMin + delta));
      } else if (field === 'caloriesBurned') {
        state.dailyGoals.caloriesBurned = Math.max(0, Math.round(state.dailyGoals.caloriesBurned + delta));
      }
      persist();
    },
    updateDailyTargets: function (payload) {
      ['stepsTarget', 'caloriesTarget', 'waterTargetL', 'proteinTargetG', 'activeMinTarget', 'sleepTargetHrs'].forEach(function (k) {
        if (payload[k] != null && Number(payload[k]) > 0) state.dailyGoals[k] = Number(payload[k]);
      });
      persist();
      return { ok: true };
    },
    setMacroPreset: function (presetKey) {
      state.nutrition.preset = presetKey;
      var tdee = root.FitRules.calculateTdee(state.health);
      var targets = root.FitRules.computeMacroTargets(tdee, presetKey);
      state.dailyGoals.proteinTargetG = targets.proteinG;
      persist();
    },
    addMeal: function (payload) {
      var v = root.FitRules.validateMeal(payload);
      if (!v.ok) return { ok: false, error: v.errors[0] };
      var p = Math.max(0, Math.round(Number(payload.proteinG) || 0));
      var c = Math.max(0, Math.round(Number(payload.carbsG) || 0));
      var f = Math.max(0, Math.round(Number(payload.fatG) || 0));
      var fi = Math.max(0, Math.round(Number(payload.fiberG) || 0));
      var kcal = root.FitRules.calculateMacroCalories(p, c, f);
      state.nutrition.meals.push({
        id: nextId('ml'),
        slot: payload.slot || 'Snack',
        time: payload.time || '15:00',
        name: String(payload.name).trim(),
        proteinG: p,
        carbsG: c,
        fatG: f,
        fiberG: fi,
        calories: kcal,
      });
      state.dailyGoals.proteinG = root.FitRules.summarizeMeals(state.nutrition.meals).proteinG;
      persist();
      return { ok: true };
    },
    deleteMeal: function (id) {
      state.nutrition.meals = state.nutrition.meals.filter(function (m) { return m.id !== id; });
      state.dailyGoals.proteinG = root.FitRules.summarizeMeals(state.nutrition.meals).proteinG;
      persist();
    },
    toggleSupplement: function (id) {
      var s = state.nutrition.supplements.find(function (x) { return x.id === id; });
      if (s) { s.taken = !s.taken; persist(); }
    },
    updateHealth: function (payload) {
      ['heightCm', 'weightKg', 'bodyFatPct', 'age', 'restingHr', 'vo2Max', 'hrvMs', 'readinessScore'].forEach(function (k) {
        if (payload[k] != null && !Number.isNaN(Number(payload[k])) && Number(payload[k]) > 0) {
          state.health[k] = Number(payload[k]);
        }
      });
      if (payload.sex) state.health.sex = payload.sex === 'male' ? 'male' : 'female';
      if (payload.activityLevel) state.health.activityLevel = payload.activityLevel;
      if (payload.bloodPressure != null) state.health.bloodPressure = String(payload.bloodPressure).trim();
      if (payload.injuries != null) state.health.injuries = String(payload.injuries).trim();
      if (payload.allergies != null) state.health.allergies = String(payload.allergies).trim();
      state.health.logs.unshift({
        date: todayIso(),
        weightKg: state.health.weightKg,
        restingHr: state.health.restingHr,
        hrvMs: state.health.hrvMs,
        sleepHrs: state.dailyGoals.sleepHrs,
        energy: state.health.readinessScore >= 85 ? 'High' : (state.health.readinessScore >= 70 ? 'Good' : 'Moderate'),
      });
      persist();
      return { ok: true };
    },
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = store;
  if (root) root.FitStore = store;
})(typeof window !== 'undefined' ? window : globalThis);
