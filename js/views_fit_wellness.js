/* Auric Athletics — Daily Goals, Nutrition Profile & Health Profile views. */
(function (root) {
  'use strict';

  function renderGoals(state) {
    var ui = root.FitUI;
    var rules = root.FitRules;
    var g = state.dailyGoals;
    var mealSum = rules.summarizeMeals(state.nutrition.meals);
    var ev = rules.evaluateDailyGoals(g);
    var days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

    return (
      '<div class="aa-page-head">' +
        '<div>' +
          '<h1 class="aa-page-title">Daily Goals</h1>' +
          '<p class="aa-page-sub">Track steps, active burn, hydration, protein, training minutes, and sleep consistency in one disciplined daily cadence.</p>' +
        '</div>' +
        '<div class="aa-page-actions">' +
          '<button type="button" class="aa-btn aa-btn-gold" data-open-modal="edit-goals">Edit Targets</button>' +
        '</div>' +
      '</div>' +

      '<section class="aa-kpi-strip">' +
        '<div class="aa-kpi-cell"><div class="aa-kpi-label">Daily Completion</div><div class="aa-kpi-value is-gold">' + ev.overallPct + '%</div><div class="aa-kpi-sub">' + ev.metCount + ' of ' + ev.totalCount + ' targets met</div></div>' +
        '<div class="aa-kpi-cell"><div class="aa-kpi-label">Current Streak</div><div class="aa-kpi-value">' + g.streakDays + ' days</div><div class="aa-kpi-sub">Consecutive active days</div></div>' +
        '<div class="aa-kpi-cell"><div class="aa-kpi-label">Hydration</div><div class="aa-kpi-value">' + g.waterL.toFixed(2) + ' L</div><div class="aa-kpi-sub">Target ' + g.waterTargetL + ' L</div></div>' +
        '<div class="aa-kpi-cell"><div class="aa-kpi-label">Protein Today</div><div class="aa-kpi-value">' + mealSum.proteinG + ' g</div><div class="aa-kpi-sub">Target ' + g.proteinTargetG + ' g</div></div>' +
      '</section>' +

      '<section class="aa-surface">' +
        '<div class="aa-surface-head">' +
          '<h2 class="aa-surface-title">Quick Daily Check-In</h2>' +
          '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
            '<button type="button" class="aa-btn aa-btn-sm" data-g-inc="waterL:0.25">+250 ml Water</button>' +
            '<button type="button" class="aa-btn aa-btn-sm" data-g-inc="stepsCurrent:1000">+1,000 Steps</button>' +
            '<button type="button" class="aa-btn aa-btn-sm" data-g-inc="activeMin:15">+15 Active Min</button>' +
            '<button type="button" class="aa-btn aa-btn-sm" data-g-inc="caloriesBurned:150">+150 kcal Burn</button>' +
          '</div>' +
        '</div>' +
        '<div class="aa-surface-body">' +
          '<div class="aa-grid-rings">' +
            ui.progressRing('Steps', g.stepsCurrent.toLocaleString(), rules.clampPct(g.stepsCurrent, g.stepsTarget), g.stepsTarget.toLocaleString()) +
            ui.progressRing('Active kcal', g.caloriesBurned, rules.clampPct(g.caloriesBurned, g.caloriesTarget), g.caloriesTarget) +
            ui.progressRing('Water', g.waterL.toFixed(1) + ' L', rules.clampPct(g.waterL, g.waterTargetL), g.waterTargetL + ' L') +
            ui.progressRing('Protein', mealSum.proteinG + ' g', rules.clampPct(mealSum.proteinG, g.proteinTargetG), g.proteinTargetG + ' g') +
            ui.progressRing('Minutes', g.activeMin + ' m', rules.clampPct(g.activeMin, g.activeMinTarget), g.activeMinTarget + ' m') +
            ui.progressRing('Sleep', g.sleepHrs + ' h', rules.clampPct(g.sleepHrs, g.sleepTargetHrs), g.sleepTargetHrs + ' h') +
          '</div>' +
        '</div>' +
      '</section>' +

      '<section class="aa-surface">' +
        '<div class="aa-surface-head"><h2 class="aa-surface-title">7-Day Goal Consistency</h2><span class="aa-meta-line mono">Weekly avg ' + Math.round(g.weeklyConsistency.reduce(function (a, b) { return a + b; }, 0) / g.weeklyConsistency.length) + '%</span></div>' +
        '<div class="aa-surface-body" style="display:flex;flex-direction:column;gap:12px;">' +
          g.weeklyConsistency.map(function (pct, idx) {
            return '<div style="display:grid;grid-template-columns:46px 1fr 48px;align-items:center;gap:12px;">' +
              '<span class="text-sm secondary">' + days[idx] + '</span>' +
              '<div class="aa-bar-track"><div class="aa-bar-fill' + (pct >= 100 ? ' is-ok' : '') + '" style="width:' + pct + '%;"></div></div>' +
              '<span class="mono text-xs muted" style="text-align:right;">' + pct + '%</span>' +
            '</div>';
          }).join('') +
        '</div>' +
      '</section>'
    );
  }

  function renderNutrition(state) {
    var ui = root.FitUI;
    var rules = root.FitRules;
    var tdee = rules.calculateTdee(state.health);
    var targets = rules.computeMacroTargets(tdee, state.nutrition.preset);
    var sum = rules.summarizeMeals(state.nutrition.meals);
    var remKcal = targets.calories - sum.calories;

    var mealsBody = ui.renderCollection(
      'meals',
      [
        { label: 'Meal' },
        { label: 'Slot' },
        { label: 'Protein', num: true },
        { label: 'Carbs', num: true },
        { label: 'Fat', num: true },
        { label: 'Calories', num: true },
        { label: 'Action' },
      ],
      state.nutrition.meals,
      function (m) {
        return '<tr>' +
          '<td><div class="aa-cell-primary">' + ui.esc(m.name) + '</div><div class="aa-cell-sub mono">' + ui.esc(m.time) + ' · Fiber ' + m.fiberG + ' g</div></td>' +
          '<td class="nowrap">' + ui.statusText('gold', m.slot) + '</td>' +
          '<td class="num-col mono">' + m.proteinG + ' g</td>' +
          '<td class="num-col mono">' + m.carbsG + ' g</td>' +
          '<td class="num-col mono">' + m.fatG + ' g</td>' +
          '<td class="num-col mono">' + m.calories + ' kcal</td>' +
          '<td><button type="button" class="aa-btn aa-btn-sm aa-btn-danger" data-meal-del="' + ui.esc(m.id) + '" aria-label="Remove meal ' + ui.esc(m.name) + '">Remove</button></td>' +
        '</tr>';
      },
      function (m) {
        return '<div class="aa-item-card">' +
          '<div class="aa-item-card-head"><div><div class="aa-cell-primary">' + ui.esc(m.name) + '</div><div class="aa-meta-line">' + ui.esc(m.slot) + ' · ' + ui.esc(m.time) + '</div></div><span class="mono gold-text">' + m.calories + ' kcal</span></div>' +
          '<div class="aa-meta-line mono">P ' + m.proteinG + 'g · C ' + m.carbsG + 'g · F ' + m.fatG + 'g · Fiber ' + m.fiberG + 'g</div>' +
          '<div><button type="button" class="aa-btn aa-btn-sm aa-btn-danger" data-meal-del="' + ui.esc(m.id) + '">Remove</button></div>' +
        '</div>';
      },
      'No meals logged today. Add your first meal to track macros.'
    );

    return (
      '<div class="aa-page-head">' +
        '<div>' +
          '<h1 class="aa-page-title">Nutrition Profile</h1>' +
          '<p class="aa-page-sub">' + ui.esc(state.nutrition.dietStyle) + ' · Macro targets auto-computed from your live TDEE (' + tdee.toLocaleString() + ' kcal).</p>' +
        '</div>' +
        '<div class="aa-page-actions">' +
          '<button type="button" class="aa-btn" data-g-inc="waterL:0.25">+250 ml Water</button>' +
          '<button type="button" class="aa-btn aa-btn-gold" data-open-modal="add-meal">Add Meal</button>' +
        '</div>' +
      '</div>' +

      '<div class="aa-seg" role="tablist" aria-label="Macro goal preset">' +
        Object.keys(rules.MACRO_PRESETS).map(function (k) {
          var p = rules.MACRO_PRESETS[k];
          return '<button type="button" class="aa-seg-btn' + (state.nutrition.preset === k ? ' is-active' : '') + '" data-macro-preset="' + k + '">' + ui.esc(p.label) + '</button>';
        }).join('') +
      '</div>' +

      '<section class="aa-kpi-strip">' +
        '<div class="aa-kpi-cell"><div class="aa-kpi-label">Calories Intake</div><div class="aa-kpi-value is-gold">' + sum.calories.toLocaleString() + '</div><div class="aa-kpi-sub">Target ' + targets.calories.toLocaleString() + ' kcal (' + (remKcal >= 0 ? remKcal + ' left' : Math.abs(remKcal) + ' over') + ')</div></div>' +
        '<div class="aa-kpi-cell"><div class="aa-kpi-label">Protein</div><div class="aa-kpi-value">' + sum.proteinG + ' g</div><div class="aa-kpi-sub">Target ' + targets.proteinG + ' g · ' + rules.clampPct(sum.proteinG, targets.proteinG) + '%</div></div>' +
        '<div class="aa-kpi-cell"><div class="aa-kpi-label">Carbohydrates</div><div class="aa-kpi-value">' + sum.carbsG + ' g</div><div class="aa-kpi-sub">Target ' + targets.carbsG + ' g · Fiber ' + sum.fiberG + ' g</div></div>' +
        '<div class="aa-kpi-cell"><div class="aa-kpi-label">Fats &amp; Hydration</div><div class="aa-kpi-value">' + sum.fatG + ' g</div><div class="aa-kpi-sub">Target ' + targets.fatG + ' g · Water ' + state.dailyGoals.waterL.toFixed(1) + ' L</div></div>' +
      '</section>' +

      '<div class="aa-grid-nutrition">' +
        '<section class="aa-surface">' +
          '<div class="aa-surface-head" style="display:block;">' + ui.viewToolbar('meals', sum.count + ' meals logged today') + '</div>' +
          mealsBody +
        '</section>' +

        '<section class="aa-surface">' +
          '<div class="aa-surface-head"><h2 class="aa-surface-title">Macro Split &amp; Supplements</h2></div>' +
          '<div class="aa-surface-body" style="display:flex;flex-direction:column;gap:14px;">' +
            [
              { label: 'Protein', cur: sum.proteinG, tgt: targets.proteinG },
              { label: 'Carbohydrates', cur: sum.carbsG, tgt: targets.carbsG },
              { label: 'Healthy Fats', cur: sum.fatG, tgt: targets.fatG },
              { label: 'Hydration (L)', cur: state.dailyGoals.waterL, tgt: state.dailyGoals.waterTargetL },
            ].map(function (row) {
              var pct = rules.clampPct(row.cur, row.tgt);
              return '<div style="display:flex;flex-direction:column;gap:5px;">' +
                '<div style="display:flex;justify-content:space-between;font-size:12.5px;"><span>' + ui.esc(row.label) + '</span><span class="mono muted">' + row.cur + ' / ' + row.tgt + ' (' + pct + '%)</span></div>' +
                '<div class="aa-bar-track"><div class="aa-bar-fill' + (pct >= 100 ? ' is-ok' : '') + '" style="width:' + pct + '%;"></div></div>' +
              '</div>';
            }).join('') +
            '<div style="border-top:1px solid var(--border-subtle);padding-top:12px;">' +
              '<div class="aa-label" style="margin-bottom:8px;">Daily Supplements</div>' +
              '<div class="aa-kv-list">' +
                state.nutrition.supplements.map(function (sp) {
                  return '<label class="aa-kv-row" style="cursor:pointer;">' +
                    '<div><div class="aa-cell-primary">' + ui.esc(sp.name) + '</div><div class="aa-cell-sub">' + ui.esc(sp.dose) + '</div></div>' +
                    '<input type="checkbox" class="aa-checkbox" data-supp-id="' + ui.esc(sp.id) + '"' + (sp.taken ? ' checked' : '') + ' />' +
                  '</label>';
                }).join('') +
              '</div>' +
            '</div>' +
          '</div>' +
        '</section>' +
      '</div>'
    );
  }

  function renderHealth(state) {
    var ui = root.FitUI;
    var rules = root.FitRules;
    var h = state.health;
    var bmi = rules.calculateBmi(h.weightKg, h.heightCm);
    var bmr = rules.calculateBmr(h);
    var tdee = rules.calculateTdee(h);

    var logBody = ui.renderCollection(
      'healthlogs',
      [
        { label: 'Date' },
        { label: 'Weight', num: true },
        { label: 'Resting HR', num: true },
        { label: 'HRV', num: true },
        { label: 'Sleep', num: true },
        { label: 'Energy' },
      ],
      h.logs,
      function (row) {
        return '<tr>' +
          '<td class="mono">' + ui.esc(row.date) + '</td>' +
          '<td class="num-col mono">' + row.weightKg + ' kg</td>' +
          '<td class="num-col mono">' + row.restingHr + ' bpm</td>' +
          '<td class="num-col mono">' + row.hrvMs + ' ms</td>' +
          '<td class="num-col mono">' + row.sleepHrs + ' hrs</td>' +
          '<td>' + ui.statusText(row.energy, row.energy) + '</td>' +
        '</tr>';
      },
      function (row) {
        return '<div class="aa-item-card">' +
          '<div class="aa-item-card-head"><span class="mono aa-cell-primary">' + ui.esc(row.date) + '</span>' + ui.statusText(row.energy, row.energy) + '</div>' +
          '<div class="aa-meta-line mono">' + row.weightKg + ' kg · RHR ' + row.restingHr + ' bpm · HRV ' + row.hrvMs + ' ms · ' + row.sleepHrs + ' hrs sleep</div>' +
        '</div>';
      },
      'No biometric check-ins recorded yet.'
    );

    return (
      '<div class="aa-page-head">' +
        '<div>' +
          '<h1 class="aa-page-title">Health Profile &amp; Biometrics</h1>' +
          '<p class="aa-page-sub">Body composition, resting cardiovascular markers, metabolic baselines, recovery readiness, and safety notes.</p>' +
        '</div>' +
        '<div class="aa-page-actions">' +
          '<button type="button" class="aa-btn aa-btn-gold" data-open-modal="edit-health">Update Biometrics</button>' +
        '</div>' +
      '</div>' +

      '<section class="aa-kpi-strip">' +
        '<div class="aa-kpi-cell"><div class="aa-kpi-label">BMI &amp; Body Fat</div><div class="aa-kpi-value is-gold">' + bmi.bmi + '</div><div class="aa-kpi-sub">' + bmi.category + ' · ' + h.bodyFatPct + '% body fat</div></div>' +
        '<div class="aa-kpi-cell"><div class="aa-kpi-label">BMR / TDEE</div><div class="aa-kpi-value">' + tdee.toLocaleString() + '</div><div class="aa-kpi-sub">BMR ' + bmr.toLocaleString() + ' kcal · ' + ui.esc(h.activityLevel) + '</div></div>' +
        '<div class="aa-kpi-cell"><div class="aa-kpi-label">VO2 Max &amp; RHR</div><div class="aa-kpi-value">' + h.vo2Max + '</div><div class="aa-kpi-sub">Resting HR ' + h.restingHr + ' bpm · BP ' + ui.esc(h.bloodPressure) + '</div></div>' +
        '<div class="aa-kpi-cell"><div class="aa-kpi-label">HRV &amp; Readiness</div><div class="aa-kpi-value">' + h.readinessScore + '</div><div class="aa-kpi-sub">HRV ' + h.hrvMs + ' ms · Weight ' + h.weightKg + ' kg</div></div>' +
      '</section>' +

      '<div class="aa-grid-2">' +
        '<section class="aa-surface">' +
          '<div class="aa-surface-head"><h2 class="aa-surface-title">Profile &amp; Clinical Notes</h2></div>' +
          '<div class="aa-surface-body">' +
            '<div class="aa-kv-list">' +
              '<div class="aa-kv-row"><span class="muted">Height / Weight</span><span class="mono">' + h.heightCm + ' cm · ' + h.weightKg + ' kg</span></div>' +
              '<div class="aa-kv-row"><span class="muted">Age / Sex</span><span class="mono">' + h.age + ' yrs · ' + ui.esc(h.sex) + '</span></div>' +
              '<div class="aa-kv-row"><span class="muted">Blood Pressure</span><span class="mono">' + ui.esc(h.bloodPressure) + ' mmHg</span></div>' +
              '<div class="aa-kv-row"><span class="muted">Allergies</span><span>' + ui.esc(h.allergies || 'None listed') + '</span></div>' +
              '<div class="aa-kv-row" style="align-items:flex-start;"><span class="muted">Injury Notes</span><span class="secondary" style="text-align:right;max-width:320px;">' + ui.esc(h.injuries || 'Cleared for full training') + '</span></div>' +
            '</div>' +
          '</div>' +
        '</section>' +

        '<section class="aa-surface">' +
          '<div class="aa-surface-head" style="display:block;">' + ui.viewToolbar('healthlogs', h.logs.length + ' biometric entries') + '</div>' +
          logBody +
        '</section>' +
      '</div>'
    );
  }

  function bindWellnessEvents(container) {
    var ui = root.FitUI;
    var store = root.FitStore;
    var state = store.getState();

    container.querySelectorAll('[data-g-inc]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var parts = btn.getAttribute('data-g-inc').split(':');
        store.incrementGoal(parts[0], Number(parts[1]));
        ui.toast('Daily goal progress updated.');
      });
    });

    container.querySelectorAll('[data-macro-preset]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        store.setMacroPreset(btn.getAttribute('data-macro-preset'));
        ui.toast('Macro targets recalculated from TDEE.');
      });
    });

    container.querySelectorAll('[data-meal-del]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        store.deleteMeal(btn.getAttribute('data-meal-del'));
        ui.toast('Meal removed.');
      });
    });

    container.querySelectorAll('[data-supp-id]').forEach(function (chk) {
      chk.addEventListener('change', function () {
        store.toggleSupplement(chk.getAttribute('data-supp-id'));
      });
    });

    var editGoalsBtn = container.querySelector('[data-open-modal="edit-goals"]');
    if (editGoalsBtn) {
      editGoalsBtn.addEventListener('click', function () {
        var g = state.dailyGoals;
        ui.openModal({
          title: 'Edit Daily Goal Targets',
          body:
            '<div class="aa-form-grid">' +
              '<label class="aa-field"><span class="aa-label">Steps Target</span><input class="aa-input mono" type="number" id="eg-steps" value="' + g.stepsTarget + '" /></label>' +
              '<label class="aa-field"><span class="aa-label">Active Calories (kcal)</span><input class="aa-input mono" type="number" id="eg-kcal" value="' + g.caloriesTarget + '" /></label>' +
              '<label class="aa-field"><span class="aa-label">Hydration (L)</span><input class="aa-input mono" type="number" step="0.1" id="eg-water" value="' + g.waterTargetL + '" /></label>' +
              '<label class="aa-field"><span class="aa-label">Protein Target (g)</span><input class="aa-input mono" type="number" id="eg-prot" value="' + g.proteinTargetG + '" /></label>' +
              '<label class="aa-field"><span class="aa-label">Active Minutes</span><input class="aa-input mono" type="number" id="eg-min" value="' + g.activeMinTarget + '" /></label>' +
              '<label class="aa-field"><span class="aa-label">Sleep Hours</span><input class="aa-input mono" type="number" step="0.5" id="eg-sleep" value="' + g.sleepTargetHrs + '" /></label>' +
            '</div>',
          footer:
            '<button type="button" class="aa-btn" data-modal-close="1">Cancel</button>' +
            '<button type="button" class="aa-btn aa-btn-gold" id="eg-save">Save Targets</button>',
          onOpen: function (m) {
            m.querySelector('#eg-save').addEventListener('click', function () {
              store.updateDailyTargets({
                stepsTarget: m.querySelector('#eg-steps').value,
                caloriesTarget: m.querySelector('#eg-kcal').value,
                waterTargetL: m.querySelector('#eg-water').value,
                proteinTargetG: m.querySelector('#eg-prot').value,
                activeMinTarget: m.querySelector('#eg-min').value,
                sleepTargetHrs: m.querySelector('#eg-sleep').value,
              });
              ui.closeModal();
              ui.toast('Daily goal targets saved.');
            });
          },
        });
      });
    }

    var addMealBtn = container.querySelector('[data-open-modal="add-meal"]');
    if (addMealBtn) {
      addMealBtn.addEventListener('click', function () {
        ui.openModal({
          title: 'Add Meal Entry',
          body:
            '<div id="am-err"></div>' +
            '<div class="aa-form-grid">' +
              '<label class="aa-field full"><span class="aa-label">Meal Name</span><input class="aa-input" id="am-name" placeholder="Whey Shake & Almond Butter Oats" /></label>' +
              '<label class="aa-field"><span class="aa-label">Slot</span><select class="aa-select" id="am-slot"><option>Breakfast</option><option>Lunch</option><option>Dinner</option><option>Pre-Workout</option><option>Post-Workout</option><option>Snack</option></select></label>' +
              '<label class="aa-field"><span class="aa-label">Time</span><input class="aa-input mono" id="am-time" value="15:30" /></label>' +
              '<label class="aa-field"><span class="aa-label">Protein (g)</span><input class="aa-input mono" type="number" id="am-p" value="32" /></label>' +
              '<label class="aa-field"><span class="aa-label">Carbs (g)</span><input class="aa-input mono" type="number" id="am-c" value="44" /></label>' +
              '<label class="aa-field"><span class="aa-label">Fat (g)</span><input class="aa-input mono" type="number" id="am-f" value="10" /></label>' +
              '<label class="aa-field"><span class="aa-label">Fiber (g)</span><input class="aa-input mono" type="number" id="am-fi" value="6" /></label>' +
            '</div>',
          footer:
            '<button type="button" class="aa-btn" data-modal-close="1">Cancel</button>' +
            '<button type="button" class="aa-btn aa-btn-gold" id="am-save">Log Meal</button>',
          onOpen: function (m) {
            m.querySelector('#am-save').addEventListener('click', function () {
              var res = store.addMeal({
                name: m.querySelector('#am-name').value,
                slot: m.querySelector('#am-slot').value,
                time: m.querySelector('#am-time').value,
                proteinG: m.querySelector('#am-p').value,
                carbsG: m.querySelector('#am-c').value,
                fatG: m.querySelector('#am-f').value,
                fiberG: m.querySelector('#am-fi').value,
              });
              if (!res.ok) m.querySelector('#am-err').innerHTML = '<div class="aa-alert aa-alert-danger">' + ui.esc(res.error) + '</div>';
              else { ui.closeModal(); ui.toast('Meal added & macros updated.'); }
            });
          },
        });
      });
    }

    var editHealthBtn = container.querySelector('[data-open-modal="edit-health"]');
    if (editHealthBtn) {
      editHealthBtn.addEventListener('click', function () {
        var h = state.health;
        ui.openModal({
          title: 'Update Health & Biometrics',
          body:
            '<div class="aa-form-grid">' +
              '<label class="aa-field"><span class="aa-label">Weight (kg)</span><input class="aa-input mono" type="number" step="0.1" id="eh-wt" value="' + h.weightKg + '" /></label>' +
              '<label class="aa-field"><span class="aa-label">Height (cm)</span><input class="aa-input mono" type="number" id="eh-ht" value="' + h.heightCm + '" /></label>' +
              '<label class="aa-field"><span class="aa-label">Body Fat (%)</span><input class="aa-input mono" type="number" step="0.1" id="eh-bf" value="' + h.bodyFatPct + '" /></label>' +
              '<label class="aa-field"><span class="aa-label">Activity Level</span><select class="aa-select" id="eh-act"><option value="sedentary">sedentary</option><option value="light">light</option><option value="moderate">moderate</option><option value="high"' + (h.activityLevel === 'high' ? ' selected' : '') + '>high</option><option value="athlete">athlete</option></select></label>' +
              '<label class="aa-field"><span class="aa-label">Resting HR (bpm)</span><input class="aa-input mono" type="number" id="eh-rhr" value="' + h.restingHr + '" /></label>' +
              '<label class="aa-field"><span class="aa-label">HRV (ms)</span><input class="aa-input mono" type="number" id="eh-hrv" value="' + h.hrvMs + '" /></label>' +
              '<label class="aa-field"><span class="aa-label">VO2 Max</span><input class="aa-input mono" type="number" step="0.1" id="eh-vo2" value="' + h.vo2Max + '" /></label>' +
              '<label class="aa-field"><span class="aa-label">Readiness Score</span><input class="aa-input mono" type="number" id="eh-rdy" value="' + h.readinessScore + '" /></label>' +
              '<label class="aa-field full"><span class="aa-label">Allergies</span><input class="aa-input" id="eh-all" value="' + ui.esc(h.allergies) + '" /></label>' +
              '<label class="aa-field full"><span class="aa-label">Injury / Mobility Notes</span><textarea class="aa-textarea" id="eh-inj">' + ui.esc(h.injuries) + '</textarea></label>' +
            '</div>',
          footer:
            '<button type="button" class="aa-btn" data-modal-close="1">Cancel</button>' +
            '<button type="button" class="aa-btn aa-btn-gold" id="eh-save">Save Biometrics</button>',
          onOpen: function (m) {
            m.querySelector('#eh-save').addEventListener('click', function () {
              store.updateHealth({
                weightKg: m.querySelector('#eh-wt').value,
                heightCm: m.querySelector('#eh-ht').value,
                bodyFatPct: m.querySelector('#eh-bf').value,
                activityLevel: m.querySelector('#eh-act').value,
                restingHr: m.querySelector('#eh-rhr').value,
                hrvMs: m.querySelector('#eh-hrv').value,
                vo2Max: m.querySelector('#eh-vo2').value,
                readinessScore: m.querySelector('#eh-rdy').value,
                allergies: m.querySelector('#eh-all').value,
                injuries: m.querySelector('#eh-inj').value,
              });
              ui.closeModal();
              ui.toast('Health profile & metabolic baselines updated.');
            });
          },
        });
      });
    }
  }

  root.FitViewsWellness = {
    renderGoals: renderGoals,
    renderNutrition: renderNutrition,
    renderHealth: renderHealth,
    bind: bindWellnessEvents,
  };
})(typeof window !== 'undefined' ? window : globalThis);
