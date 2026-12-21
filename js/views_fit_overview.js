/* Auric Athletics — Overview, Trainer Portfolio & Trainee Portfolio views. */
(function (root) {
  'use strict';

  var trainerFilter = 'All';

  function renderWeeklyBars(volume) {
    var maxMin = Math.max.apply(null, volume.map(function (v) { return v.minutes; }).concat([60]));
    var w = 420;
    var h = 165;
    var padX = 14;
    var gap = 14;
    var barW = (w - padX * 2 - gap * (volume.length - 1)) / volume.length;

    var peak = maxMin;
    var bars = volume.map(function (v, idx) {
      var bh = Math.max(8, Math.round((v.minutes / maxMin) * 114));
      var x = padX + idx * (barW + gap);
      var y = 132 - bh;
      var fill = v.minutes === peak ? '#D4AF37' : '#2C2A24';
      return '<g>' +
        '<title>' + root.FitUI.esc(v.day + ': ' + v.label + ' — ' + v.minutes + ' min (' + v.kcal + ' kcal)') + '</title>' +
        '<rect x="' + x.toFixed(1) + '" y="' + y + '" width="' + barW.toFixed(1) + '" height="' + bh + '" rx="4" fill="' + fill + '"/>' +
        '<text x="' + (x + barW / 2).toFixed(1) + '" y="' + (y - 6) + '" text-anchor="middle" font-size="10" fill="#8F8779" font-family="IBM Plex Mono, monospace">' + v.minutes + 'm</text>' +
        '<text x="' + (x + barW / 2).toFixed(1) + '" y="152" text-anchor="middle" font-size="11" fill="#CAC3B6" font-family="DM Sans, sans-serif">' + root.FitUI.esc(v.day) + '</text>' +
      '</g>';
    }).join('');

    return '<svg viewBox="0 0 ' + w + ' ' + h + '" width="100%" style="display:block;max-height:190px;" role="img" aria-label="Weekly active minutes bar chart">' + bars + '</svg>';
  }

  function renderOverview(state) {
    var ui = root.FitUI;
    var rules = root.FitRules;
    var g = state.dailyGoals;
    var goalEval = rules.evaluateDailyGoals(g);
    var mealSum = rules.summarizeMeals(state.nutrition.meals);
    var today = state.dailyTracks[state.activeDayIndex] || state.dailyTracks[0];
    var trackSum = rules.summarizeDailyTrack(today.exercises);
    var bmiInfo = rules.calculateBmi(state.health.weightKg, state.health.heightCm);

    return (
      '<section class="aa-hero">' +
        '<img class="aa-hero-img" src="' + ui.esc(state.assets.hero) + '" alt="Auric Athletics private obsidian and gold training studio" referrerpolicy="no-referrer" />' +
        '<div class="aa-hero-scrim"></div>' +
        '<div class="aa-hero-content">' +
          '<div class="aa-hero-kicker">Auric Athletics · Obsidian &amp; Gold Performance Studio</div>' +
          '<h1 class="aa-hero-title">Train With Precision Every Day</h1>' +
          '<p class="aa-hero-sub">Unify strength, cardio, HIIT, daily trainer prescriptions, macro nutrition, and recovery biometrics across Web, Android, iOS, and Windows.</p>' +
          '<div class="aa-hero-actions">' +
            '<button type="button" class="aa-btn aa-btn-gold" data-go="/daily-track">Start Today\'s Workout</button>' +
            '<button type="button" class="aa-btn" data-go="/goals">Review Daily Goals</button>' +
          '</div>' +
        '</div>' +
      '</section>' +

      '<section class="aa-kpi-strip" aria-label="Daily performance summary">' +
        '<div class="aa-kpi-cell">' +
          '<div class="aa-kpi-label">Active Calories</div>' +
          '<div class="aa-kpi-value is-gold">' + g.caloriesBurned.toLocaleString() + '</div>' +
          '<div class="aa-kpi-sub">Goal ' + g.caloriesTarget.toLocaleString() + ' kcal · ' + rules.clampPct(g.caloriesBurned, g.caloriesTarget) + '%</div>' +
        '</div>' +
        '<div class="aa-kpi-cell">' +
          '<div class="aa-kpi-label">Active Minutes</div>' +
          '<div class="aa-kpi-value">' + g.activeMin + '</div>' +
          '<div class="aa-kpi-sub">Target ' + g.activeMinTarget + ' min · ' + state.workouts.length + ' logged</div>' +
        '</div>' +
        '<div class="aa-kpi-cell">' +
          '<div class="aa-kpi-label">Steps Today</div>' +
          '<div class="aa-kpi-value">' + g.stepsCurrent.toLocaleString() + '</div>' +
          '<div class="aa-kpi-sub">Target ' + g.stepsTarget.toLocaleString() + ' · ' + g.streakDays + '-day streak</div>' +
        '</div>' +
        '<div class="aa-kpi-cell">' +
          '<div class="aa-kpi-label">Readiness &amp; BMI</div>' +
          '<div class="aa-kpi-value">' + state.health.readinessScore + '</div>' +
          '<div class="aa-kpi-sub">HRV ' + state.health.hrvMs + ' ms · BMI ' + bmiInfo.bmi + ' (' + bmiInfo.category + ')</div>' +
        '</div>' +
      '</section>' +

      '<section class="aa-surface">' +
        '<div class="aa-surface-head">' +
          '<div>' +
            '<h2 class="aa-surface-title">Daily Goal Progress</h2>' +
            '<div class="aa-meta-line">' + goalEval.metCount + ' of ' + goalEval.totalCount + ' targets met · ' + goalEval.overallPct + '% overall daily completion</div>' +
          '</div>' +
          '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
            '<button type="button" class="aa-btn aa-btn-sm" data-quick-goal="waterL:0.25">+250 ml Water</button>' +
            '<button type="button" class="aa-btn aa-btn-sm" data-quick-goal="stepsCurrent:1000">+1,000 Steps</button>' +
            '<button type="button" class="aa-btn aa-btn-sm" data-go="/goals">Edit Goals</button>' +
          '</div>' +
        '</div>' +
        '<div class="aa-surface-body">' +
          '<div class="aa-grid-rings">' +
            ui.progressRing('Steps', g.stepsCurrent.toLocaleString(), rules.clampPct(g.stepsCurrent, g.stepsTarget), g.stepsTarget.toLocaleString()) +
            ui.progressRing('Burn', g.caloriesBurned + ' kcal', rules.clampPct(g.caloriesBurned, g.caloriesTarget), g.caloriesTarget) +
            ui.progressRing('Hydration', g.waterL.toFixed(1) + ' L', rules.clampPct(g.waterL, g.waterTargetL), g.waterTargetL + ' L') +
            ui.progressRing('Protein', mealSum.proteinG + ' g', rules.clampPct(mealSum.proteinG, g.proteinTargetG), g.proteinTargetG + ' g') +
            ui.progressRing('Active', g.activeMin + ' m', rules.clampPct(g.activeMin, g.activeMinTarget), g.activeMinTarget + ' m') +
            ui.progressRing('Sleep', g.sleepHrs + ' h', rules.clampPct(g.sleepHrs, g.sleepTargetHrs), g.sleepTargetHrs + ' h') +
          '</div>' +
        '</div>' +
      '</section>' +

      '<div class="aa-grid-overview">' +
        '<section class="aa-surface">' +
          '<div class="aa-surface-head">' +
            '<h2 class="aa-surface-title">Today\'s Trainer Workout Track</h2>' +
            ui.statusText(today.completed ? 'completed' : 'gold', today.completed ? 'Completed' : trackSum.completionPct + '% done') +
          '</div>' +
          '<div class="aa-surface-body" style="display:flex;flex-direction:column;gap:12px;">' +
            '<div>' +
              '<div class="aa-cell-primary" style="font-size:16px;">' + ui.esc(today.sessionTitle) + '</div>' +
              '<div class="aa-meta-line">' + ui.esc(today.modality) + ' · Coach ' + ui.esc(ui.coachName(state, today.coachId)) + ' · ' + today.targetMin + ' min · ' + trackSum.doneSets + '/' + trackSum.totalSets + ' sets</div>' +
            '</div>' +
            '<div class="aa-bar-track"><div class="aa-bar-fill' + (today.completed ? ' is-ok' : '') + '" style="width:' + trackSum.completionPct + '%;"></div></div>' +
            '<div class="aa-kv-list">' +
              today.exercises.slice(0, 3).map(function (ex) {
                var doneCount = ex.sets.filter(function (s) { return s.done; }).length;
                return '<div class="aa-kv-row">' +
                  '<div><div class="aa-cell-primary">' + ui.esc(ex.name) + '</div><div class="aa-cell-sub">' + ui.esc(ex.tempo) + ' · Rest ' + ex.restSec + 's</div></div>' +
                  '<span class="mono muted">' + doneCount + ' / ' + ex.sets.length + ' sets</span>' +
                '</div>';
              }).join('') +
            '</div>' +
            '<div><button type="button" class="aa-btn aa-btn-gold aa-btn-sm" data-go="/daily-track">Open Full Workout Track</button></div>' +
          '</div>' +
        '</section>' +

        '<section class="aa-surface">' +
          '<div class="aa-surface-head">' +
            '<h2 class="aa-surface-title">Weekly Training Minutes</h2>' +
            '<span class="aa-meta-line mono">' + state.weeklyVolume.reduce(function (s, v) { return s + v.minutes; }, 0) + ' min total</span>' +
          '</div>' +
          '<div class="aa-surface-body">' +
            renderWeeklyBars(state.weeklyVolume) +
            '<div class="aa-meta-line" style="margin-top:10px;">Highlighted gold bar marks peak training volume this week.</div>' +
          '</div>' +
        '</section>' +
      '</div>'
    );
  }

  function renderTrainers(state) {
    var ui = root.FitUI;
    var specs = ['All', 'Weight Training', 'HIIT', 'Nutrition', 'Cardio', 'Mobility'];
    var list = state.trainers.filter(function (t) {
      return trainerFilter === 'All' || t.specialty === trainerFilter;
    });

    return (
      '<div class="aa-page-head">' +
        '<div>' +
          '<h1 class="aa-page-title">Trainer Portfolio</h1>' +
          '<p class="aa-page-sub">Certified performance coaches leading strength, HIIT, aerobic conditioning, mobility, and athletic nutrition tracks.</p>' +
        '</div>' +
        '<div class="aa-page-actions">' +
          '<button type="button" class="aa-btn aa-btn-gold" data-open-modal="add-trainer">Add Trainer</button>' +
        '</div>' +
      '</div>' +

      '<div class="aa-seg" role="tablist" aria-label="Filter trainers by specialty">' +
        specs.map(function (s) {
          return '<button type="button" class="aa-seg-btn' + (trainerFilter === s ? ' is-active' : '') + '" data-trainer-filter="' + ui.esc(s) + '">' + ui.esc(s) + '</button>';
        }).join('') +
      '</div>' +

      (list.length === 0
        ? '<div class="aa-surface"><div class="aa-empty">No trainers listed under ' + ui.esc(trainerFilter) + ' yet. Add a coach or choose another specialty.</div></div>'
        : '<div class="aa-grid-3">' + list.map(function (t) {
            return '<article class="aa-profile-card">' +
              '<div class="aa-profile-media">' + ui.avatarMarkup(t.name, t.image, t.specialty) + '</div>' +
              '<div class="aa-profile-body">' +
                '<div>' +
                  '<div class="aa-meta-line gold-text">' + ui.esc(t.specialty) + ' · ' + t.experienceYears + ' yrs exp</div>' +
                  '<h2 class="aa-profile-name">' + ui.esc(t.name) + '</h2>' +
                  '<div class="aa-meta-line">' + ui.esc(t.title) + '</div>' +
                '</div>' +
                '<p class="secondary text-sm">' + ui.esc(t.bio) + '</p>' +
                '<div class="aa-stat-pair-row">' +
                  '<div><div class="aa-mini-stat-label">Trainees</div><div class="aa-mini-stat-val">' + t.activeTrainees + '</div></div>' +
                  '<div><div class="aa-mini-stat-label">Rating</div><div class="aa-mini-stat-val">' + t.rating.toFixed(1) + ' / 5</div></div>' +
                  '<div><div class="aa-mini-stat-label">Programs</div><div class="aa-mini-stat-val">' + t.programs.length + '</div></div>' +
                '</div>' +
                '<div class="aa-meta-line">' + ui.esc(t.outcome) + '</div>' +
                '<div class="aa-meta-line">' + ui.esc(t.certifications.join(' · ')) + '</div>' +
                '<div style="margin-top:auto;display:flex;gap:8px;padding-top:6px;">' +
                  '<button type="button" class="aa-btn aa-btn-gold aa-btn-sm" data-trainer-detail="' + ui.esc(t.id) + '">View Portfolio</button>' +
                  '<button type="button" class="aa-btn aa-btn-sm" data-go="/daily-track">Daily Track</button>' +
                '</div>' +
              '</div>' +
            '</article>';
          }).join('') + '</div>')
    );
  }

  function renderTrainees(state) {
    var ui = root.FitUI;
    return (
      '<div class="aa-page-head">' +
        '<div>' +
          '<h1 class="aa-page-title">Trainee Portfolio</h1>' +
          '<p class="aa-page-sub">Athlete progress profiles tracking current phase, body composition delta, strength PRs, adherence, and coach assignments.</p>' +
        '</div>' +
        '<div class="aa-page-actions">' +
          '<button type="button" class="aa-btn aa-btn-gold" data-open-modal="add-trainee">Add Trainee</button>' +
        '</div>' +
      '</div>' +

      '<div class="aa-grid-2">' +
        state.trainees.map(function (tr) {
          var isSelected = tr.id === state.activeTraineeId;
          var deltaTxt = (tr.weightDeltaKg > 0 ? '+' : '') + tr.weightDeltaKg.toFixed(1) + ' kg';
          return '<article class="aa-profile-card">' +
            '<div class="aa-profile-body">' +
              '<div style="display:flex;gap:14px;align-items:center;">' +
                '<div class="aa-profile-media" style="width:84px;height:84px;flex:0 0 84px;aspect-ratio:1/1;border-radius:10px;border:1px solid var(--border);">' +
                  ui.avatarMarkup(tr.name, tr.image) +
                '</div>' +
                '<div style="min-width:0;flex:1;">' +
                  '<div class="aa-meta-line">' + ui.esc(tr.phase) + ' · Coach ' + ui.esc(ui.coachName(state, tr.coachId)) + '</div>' +
                  '<h2 class="aa-profile-name">' + ui.esc(tr.name) + '</h2>' +
                  '<div class="secondary text-sm">' + ui.esc(tr.goal) + '</div>' +
                '</div>' +
              '</div>' +
              '<div class="aa-stat-pair-row" style="grid-template-columns:repeat(4,minmax(0,1fr));">' +
                '<div><div class="aa-mini-stat-label">Weight</div><div class="aa-mini-stat-val">' + tr.weightKg + ' kg</div></div>' +
                '<div><div class="aa-mini-stat-label">Delta</div><div class="aa-mini-stat-val gold-text">' + deltaTxt + '</div></div>' +
                '<div><div class="aa-mini-stat-label">Body Fat</div><div class="aa-mini-stat-val">' + tr.bodyFatPct + '%</div></div>' +
                '<div><div class="aa-mini-stat-label">Adherence</div><div class="aa-mini-stat-val">' + tr.adherencePct + '%</div></div>' +
              '</div>' +
              '<div class="aa-meta-line mono">PRs: Bench ' + tr.prs.benchKg + 'kg · Squat ' + tr.prs.squatKg + 'kg · Deadlift ' + tr.prs.deadliftKg + 'kg · 5K ' + ui.esc(tr.prs.run5k) + '</div>' +
              '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:4px;">' +
                '<button type="button" class="aa-btn aa-btn-gold aa-btn-sm" data-trainee-detail="' + ui.esc(tr.id) + '">Inspect Portfolio</button>' +
                '<button type="button" class="aa-btn aa-btn-sm" data-trainee-select="' + ui.esc(tr.id) + '">' + (isSelected ? 'Active Profile' : 'Set Active') + '</button>' +
              '</div>' +
            '</div>' +
          '</article>';
        }).join('') +
      '</div>'
    );
  }

  function bindOverviewEvents(container, rerender) {
    var ui = root.FitUI;
    var store = root.FitStore;
    var state = store.getState();

    container.querySelectorAll('[data-quick-goal]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var parts = btn.getAttribute('data-quick-goal').split(':');
        store.incrementGoal(parts[0], Number(parts[1]));
        ui.toast('Updated daily tracker.');
      });
    });

    container.querySelectorAll('[data-trainer-filter]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        trainerFilter = btn.getAttribute('data-trainer-filter');
        rerender();
      });
    });

    container.querySelectorAll('[data-trainer-detail]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var t = state.trainers.find(function (x) { return x.id === btn.getAttribute('data-trainer-detail'); });
        if (!t) return;
        var clients = state.trainees.filter(function (c) { return c.coachId === t.id; });
        ui.openModal({
          title: t.name,
          body:
            '<div class="aa-meta-line gold-text">' + ui.esc(t.title) + ' · ' + ui.esc(t.availability) + '</div>' +
            '<p class="secondary">' + ui.esc(t.bio) + '</p>' +
            '<div class="aa-kv-list">' +
              '<div class="aa-kv-row"><span class="muted">Verified Outcome</span><span class="gold-text">' + ui.esc(t.outcome) + '</span></div>' +
              '<div class="aa-kv-row"><span class="muted">Certifications</span><span class="mono text-sm">' + ui.esc(t.certifications.join(', ')) + '</span></div>' +
              '<div class="aa-kv-row"><span class="muted">Programs</span><span>' + ui.esc(t.programs.join(' · ')) + '</span></div>' +
              '<div class="aa-kv-row"><span class="muted">Assigned Trainees (' + clients.length + ')</span><span>' + ui.esc(clients.map(function (c) { return c.name; }).join(', ') || 'Accepting new athletes') + '</span></div>' +
            '</div>',
          footer:
            '<button type="button" class="aa-btn" data-modal-close="1">Close</button>' +
            '<button type="button" class="aa-btn aa-btn-gold" id="tr-go-track">Open Daily Track</button>',
          onOpen: function (m) {
            m.querySelector('#tr-go-track').addEventListener('click', function () {
              ui.closeModal();
              location.hash = '#/daily-track';
            });
          },
        });
      });
    });

    container.querySelectorAll('[data-trainee-select]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        store.setActiveTrainee(btn.getAttribute('data-trainee-select'));
        ui.toast('Active trainee profile updated.');
      });
    });

    container.querySelectorAll('[data-trainee-detail]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var tr = state.trainees.find(function (x) { return x.id === btn.getAttribute('data-trainee-detail'); });
        if (!tr) return;
        ui.openModal({
          title: tr.name,
          body:
            '<div class="aa-meta-line gold-text">' + ui.esc(tr.phase) + ' · Coach ' + ui.esc(ui.coachName(state, tr.coachId)) + '</div>' +
            '<p class="secondary">' + ui.esc(tr.goal) + ' — ' + ui.esc(tr.notes) + '</p>' +
            '<div class="aa-kv-list">' +
              '<div class="aa-kv-row"><span class="muted">Weight / Body Fat</span><span class="mono">' + tr.weightKg + ' kg · ' + tr.bodyFatPct + '% BF</span></div>' +
              '<div class="aa-kv-row"><span class="muted">Measurements</span><span class="mono text-sm">Waist ' + tr.measurements.waistCm + ' · Chest ' + tr.measurements.chestCm + ' · Hip ' + tr.measurements.hipCm + ' · Arm ' + tr.measurements.armCm + ' cm</span></div>' +
              '<div class="aa-kv-row"><span class="muted">Bench / Squat / Deadlift</span><span class="mono">' + tr.prs.benchKg + ' / ' + tr.prs.squatKg + ' / ' + tr.prs.deadliftKg + ' kg</span></div>' +
              '<div class="aa-kv-row"><span class="muted">5K Time / Streak</span><span class="mono">' + ui.esc(tr.prs.run5k) + ' · ' + tr.streakDays + ' days</span></div>' +
            '</div>',
          footer: '<button type="button" class="aa-btn aa-btn-gold" data-modal-close="1">Done</button>',
        });
      });
    });

    var addTrainerBtn = container.querySelector('[data-open-modal="add-trainer"]');
    if (addTrainerBtn) {
      addTrainerBtn.addEventListener('click', function () {
        ui.openModal({
          title: 'Add Trainer to Portfolio',
          body:
            '<div id="at-err"></div>' +
            '<div class="aa-form-grid">' +
              '<label class="aa-field"><span class="aa-label">Full Name</span><input class="aa-input" id="at-name" placeholder="Coach Jordan Ellis" /></label>' +
              '<label class="aa-field"><span class="aa-label">Specialty</span><select class="aa-select" id="at-spec"><option>Weight Training</option><option>HIIT</option><option>Cardio</option><option>Mobility</option><option>Nutrition</option></select></label>' +
              '<label class="aa-field full"><span class="aa-label">Title</span><input class="aa-input" id="at-title" placeholder="Olympic Weightlifting Specialist" /></label>' +
              '<label class="aa-field"><span class="aa-label">Certifications</span><input class="aa-input" id="at-certs" placeholder="CSCS, USAW-L1" /></label>' +
              '<label class="aa-field"><span class="aa-label">Years Experience</span><input class="aa-input mono" type="number" id="at-exp" value="6" /></label>' +
              '<label class="aa-field full"><span class="aa-label">Bio &amp; Coaching Focus</span><textarea class="aa-textarea" id="at-bio" placeholder="Short coaching methodology summary..."></textarea></label>' +
            '</div>',
          footer:
            '<button type="button" class="aa-btn" data-modal-close="1">Cancel</button>' +
            '<button type="button" class="aa-btn aa-btn-gold" id="at-save">Save Trainer</button>',
          onOpen: function (m) {
            m.querySelector('#at-save').addEventListener('click', function () {
              var res = store.addTrainer({
                name: m.querySelector('#at-name').value,
                specialty: m.querySelector('#at-spec').value,
                title: m.querySelector('#at-title').value,
                certifications: m.querySelector('#at-certs').value,
                experienceYears: m.querySelector('#at-exp').value,
                bio: m.querySelector('#at-bio').value,
              });
              if (!res.ok) m.querySelector('#at-err').innerHTML = '<div class="aa-alert aa-alert-danger">' + ui.esc(res.error) + '</div>';
              else { ui.closeModal(); ui.toast('Trainer added to portfolio.'); }
            });
          },
        });
      });
    }

    var addTraineeBtn = container.querySelector('[data-open-modal="add-trainee"]');
    if (addTraineeBtn) {
      addTraineeBtn.addEventListener('click', function () {
        var coachOpts = state.trainers.map(function (t) {
          return '<option value="' + ui.esc(t.id) + '">' + ui.esc(t.name) + ' (' + ui.esc(t.specialty) + ')</option>';
        }).join('');
        ui.openModal({
          title: 'Add Trainee Profile',
          body:
            '<div id="atr-err"></div>' +
            '<div class="aa-form-grid">' +
              '<label class="aa-field"><span class="aa-label">Athlete Name</span><input class="aa-input" id="atr-name" placeholder="Aria Patel" /></label>' +
              '<label class="aa-field"><span class="aa-label">Assigned Coach</span><select class="aa-select" id="atr-coach">' + coachOpts + '</select></label>' +
              '<label class="aa-field full"><span class="aa-label">Primary Goal</span><input class="aa-input" id="atr-goal" placeholder="Hypertrophy & 10K endurance" /></label>' +
              '<label class="aa-field"><span class="aa-label">Body Weight (kg)</span><input class="aa-input mono" type="number" step="0.1" id="atr-wt" value="68.0" /></label>' +
              '<label class="aa-field"><span class="aa-label">Body Fat (%)</span><input class="aa-input mono" type="number" step="0.1" id="atr-bf" value="18.5" /></label>' +
              '<label class="aa-field"><span class="aa-label">Bench PR (kg)</span><input class="aa-input mono" type="number" id="atr-bench" value="65" /></label>' +
              '<label class="aa-field"><span class="aa-label">Squat PR (kg)</span><input class="aa-input mono" type="number" id="atr-squat" value="100" /></label>' +
            '</div>',
          footer:
            '<button type="button" class="aa-btn" data-modal-close="1">Cancel</button>' +
            '<button type="button" class="aa-btn aa-btn-gold" id="atr-save">Create Trainee</button>',
          onOpen: function (m) {
            m.querySelector('#atr-save').addEventListener('click', function () {
              var res = store.addTrainee({
                name: m.querySelector('#atr-name').value,
                coachId: m.querySelector('#atr-coach').value,
                goal: m.querySelector('#atr-goal').value,
                weightKg: m.querySelector('#atr-wt').value,
                bodyFatPct: m.querySelector('#atr-bf').value,
                benchKg: m.querySelector('#atr-bench').value,
                squatKg: m.querySelector('#atr-squat').value,
              });
              if (!res.ok) m.querySelector('#atr-err').innerHTML = '<div class="aa-alert aa-alert-danger">' + ui.esc(res.error) + '</div>';
              else { ui.closeModal(); ui.toast('Trainee portfolio created.'); }
            });
          },
        });
      });
    }
  }

  root.FitViewsOverview = {
    renderOverview: renderOverview,
    renderTrainers: renderTrainers,
    renderTrainees: renderTrainees,
    bind: bindOverviewEvents,
  };
})(typeof window !== 'undefined' ? window : globalThis);
