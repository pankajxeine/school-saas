/* Auric Athletics — Training Profiles (Weight/Cardio/HIIT/Mobility/Cross), HIIT Timer & Daily Trainer Workout Track. */
(function (root) {
  'use strict';

  var modalityFilter = 'All';
  var timer = {
    rounds: 6,
    workSec: 40,
    restSec: 20,
    round: 1,
    phase: 'work', // 'work' | 'rest' | 'done'
    remaining: 40,
    running: false,
    intervalId: null,
  };

  function stopTimer() {
    if (timer.intervalId) {
      clearInterval(timer.intervalId);
      timer.intervalId = null;
    }
    timer.running = false;
  }

  function resetTimer() {
    stopTimer();
    timer.round = 1;
    timer.phase = 'work';
    timer.remaining = timer.workSec;
  }

  function renderTraining(state) {
    var ui = root.FitUI;
    var rules = root.FitRules;
    var modalities = ['All'].concat(rules.TRAINING_MODALITIES);
    var logs = state.workouts.filter(function (w) {
      return modalityFilter === 'All' || w.modality === modalityFilter;
    });
    var profiles = state.trainingProfiles.filter(function (p) {
      return modalityFilter === 'All' || p.modality === modalityFilter;
    });
    var totalHiit = rules.calculateHiitDurationSec(timer.rounds, timer.workSec, timer.restSec, 0);

    var filterBar =
      '<div class="aa-seg" role="tablist" aria-label="Filter training modality">' +
        modalities.map(function (m) {
          return '<button type="button" class="aa-seg-btn' + (modalityFilter === m ? ' is-active' : '') + '" data-mod-filter="' + ui.esc(m) + '">' + ui.esc(m) + '</button>';
        }).join('') +
      '</div>';

    var body = ui.renderCollection(
      'workouts',
      [
        { label: 'Workout' },
        { label: 'Modality' },
        { label: 'Coach' },
        { label: 'Duration', num: true },
        { label: 'Calories', num: true },
        { label: 'Volume', num: true },
        { label: 'Action' },
      ],
      logs,
      function (w) {
        return '<tr>' +
          '<td><div class="aa-cell-primary">' + ui.esc(w.title) + '</div><div class="aa-cell-sub">' + ui.esc(w.date) + (w.notes ? ' · ' + ui.esc(w.notes) : '') + '</div></td>' +
          '<td class="nowrap">' + ui.statusText(w.modality === 'HIIT' ? 'gold' : (w.modality === 'Mobility' ? 'ok' : 'muted'), w.modality) + '</td>' +
          '<td class="nowrap">' + ui.esc(ui.coachName(state, w.coachId)) + '</td>' +
          '<td class="num-col mono">' + w.durationMin + ' min</td>' +
          '<td class="num-col mono">' + w.calories + ' kcal</td>' +
          '<td class="num-col mono">' + (w.volumeKg > 0 ? w.volumeKg.toLocaleString() + ' kg' : '—') + '</td>' +
          '<td><button type="button" class="aa-btn aa-btn-sm aa-btn-danger" data-wk-del="' + ui.esc(w.id) + '" aria-label="Delete workout ' + ui.esc(w.title) + '">Delete</button></td>' +
        '</tr>';
      },
      function (w) {
        return '<div class="aa-item-card">' +
          '<div class="aa-item-card-head"><div><div class="aa-cell-primary">' + ui.esc(w.title) + '</div><div class="aa-meta-line">' + ui.esc(w.date) + ' · ' + ui.esc(ui.coachName(state, w.coachId)) + '</div></div>' + ui.statusText('gold', w.modality) + '</div>' +
          '<div class="aa-meta-line mono">' + w.durationMin + ' min · ' + w.calories + ' kcal' + (w.volumeKg > 0 ? ' · ' + w.volumeKg.toLocaleString() + ' kg' : '') + ' · RPE ' + w.rpe + '</div>' +
          (w.notes ? '<div class="text-sm secondary">' + ui.esc(w.notes) + '</div>' : '') +
          '<div><button type="button" class="aa-btn aa-btn-sm aa-btn-danger" data-wk-del="' + ui.esc(w.id) + '">Delete</button></div>' +
        '</div>';
      },
      'No workouts match this modality yet. Log a session to build your history.'
    );

    return (
      '<div class="aa-page-head">' +
        '<div>' +
          '<h1 class="aa-page-title">Training Profiles &amp; Fitness Track</h1>' +
          '<p class="aa-page-sub">Weight training, cardio, HIIT, mobility, and cross-training blueprints paired with a live interval timer and workout log.</p>' +
        '</div>' +
        '<div class="aa-page-actions">' +
          '<button type="button" class="aa-btn aa-btn-gold" data-open-modal="log-workout">Log Workout</button>' +
        '</div>' +
      '</div>' +

      '<section class="aa-training-banner">' +
        '<img src="' + ui.esc(state.assets.trainingHiit) + '" alt="Matte black kettlebell, battle ropes, and gold knurled collars" referrerpolicy="no-referrer" />' +
        '<div class="aa-training-banner-scrim"></div>' +
        '<div style="position:relative;z-index:2;padding:24px 28px;display:flex;justify-content:space-between;align-items:flex-end;gap:20px;width:100%;flex-wrap:wrap;">' +
          '<div>' +
            '<div class="aa-hero-kicker">Live HIIT Interval Timer · Round ' + timer.round + ' of ' + timer.rounds + ' · ' + (timer.phase === 'done' ? 'Complete' : timer.phase.toUpperCase()) + '</div>' +
            '<div class="aa-timer-clock" id="hiit-clock">' + rules.formatClock(timer.remaining) + '</div>' +
            '<div class="aa-meta-line">' + timer.workSec + 's work / ' + timer.restSec + 's rest · Total ' + rules.formatClock(totalHiit) + '</div>' +
          '</div>' +
          '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
            '<button type="button" class="aa-btn aa-btn-gold" id="hiit-toggle">' + (timer.running ? 'Pause' : 'Start Timer') + '</button>' +
            '<button type="button" class="aa-btn" id="hiit-skip">Next Interval</button>' +
            '<button type="button" class="aa-btn" id="hiit-reset">Reset</button>' +
          '</div>' +
        '</div>' +
      '</section>' +

      '<div class="aa-grid-3">' +
        profiles.map(function (p) {
          return '<article class="aa-surface">' +
            '<div class="aa-surface-body" style="display:flex;flex-direction:column;gap:8px;">' +
              '<div class="aa-meta-line gold-text">' + ui.esc(p.modality) + ' · ' + ui.esc(p.frequency) + '</div>' +
              '<h2 class="aa-surface-title">' + ui.esc(p.title) + '</h2>' +
              '<p class="secondary text-sm">' + ui.esc(p.focus) + '</p>' +
              '<div class="aa-meta-line mono">Avg ' + ui.esc(p.avgDuration) + ' · ' + ui.esc(p.targetZone) + '</div>' +
              '<div class="aa-meta-line">' + ui.esc(p.equipment) + '</div>' +
            '</div>' +
          '</article>';
        }).join('') +
      '</div>' +

      '<section class="aa-surface">' +
        '<div class="aa-surface-head" style="display:block;">' + ui.viewToolbar('workouts', logs.length + ' sessions logged', filterBar) + '</div>' +
        body +
      '</section>'
    );
  }

  function renderDailyTrack(state) {
    var ui = root.FitUI;
    var rules = root.FitRules;
    var dayIdx = state.activeDayIndex;
    var day = state.dailyTracks[dayIdx] || state.dailyTracks[0];
    var sum = rules.summarizeDailyTrack(day.exercises);
    var isTrainer = state.roleView === 'trainer';

    return (
      '<div class="aa-page-head">' +
        '<div>' +
          '<h1 class="aa-page-title">Daily Trainer Workout Track</h1>' +
          '<p class="aa-page-sub">Coach-prescribed weekly schedule with live set logging, tempo cues, volume totals, and completion sign-off.</p>' +
        '</div>' +
        '<div class="aa-page-actions">' +
          '<div class="aa-seg" role="group" aria-label="Switch perspective">' +
            '<button type="button" class="aa-seg-btn' + (!isTrainer ? ' is-active' : '') + '" data-role-switch="trainee">Trainee View</button>' +
            '<button type="button" class="aa-seg-btn' + (isTrainer ? ' is-active' : '') + '" data-role-switch="trainer">Trainer View</button>' +
          '</div>' +
          '<button type="button" class="aa-btn aa-btn-gold" data-open-modal="add-exercise">Add Exercise</button>' +
        '</div>' +
      '</div>' +

      '<div class="aa-day-strip" role="tablist" aria-label="Select day of week">' +
        state.dailyTracks.map(function (d, idx) {
          return '<button type="button" class="aa-day-btn' + (idx === dayIdx ? ' is-active' : '') + '" data-day-idx="' + idx + '">' +
            '<span class="aa-day-dow">' + ui.esc(d.dow) + '</span>' +
            '<span class="aa-day-num">' + ui.esc(d.num) + '</span>' +
            '<span class="aa-day-tag">' + ui.esc(d.completed ? 'Done' : d.tag) + '</span>' +
          '</button>';
        }).join('') +
      '</div>' +

      '<section class="aa-kpi-strip">' +
        '<div class="aa-kpi-cell"><div class="aa-kpi-label">Session Focus</div><div class="aa-kpi-value" style="font-size:22px;">' + ui.esc(day.modality) + '</div><div class="aa-kpi-sub">Coach ' + ui.esc(ui.coachName(state, day.coachId)) + '</div></div>' +
        '<div class="aa-kpi-cell"><div class="aa-kpi-label">Completion</div><div class="aa-kpi-value is-gold">' + sum.completionPct + '%</div><div class="aa-kpi-sub">' + sum.doneSets + ' / ' + sum.totalSets + ' sets checked</div></div>' +
        '<div class="aa-kpi-cell"><div class="aa-kpi-label">Completed Volume</div><div class="aa-kpi-value">' + sum.doneVolumeKg.toLocaleString() + ' kg</div><div class="aa-kpi-sub">Planned ' + sum.totalVolumeKg.toLocaleString() + ' kg</div></div>' +
        '<div class="aa-kpi-cell"><div class="aa-kpi-label">Status</div><div class="aa-kpi-value" style="font-size:24px;">' + (day.completed ? 'Signed Off' : 'In Progress') + '</div><div class="aa-kpi-sub">Target ' + day.targetMin + ' min</div></div>' +
      '</section>' +

      '<section class="aa-surface">' +
        '<div class="aa-surface-head">' +
          '<div>' +
            '<h2 class="aa-surface-title">' + ui.esc(day.sessionTitle) + '</h2>' +
            '<div class="aa-meta-line">' + (isTrainer ? 'Trainer Cue: ' : 'Coach Note: ') + ui.esc(day.trainerCue) + '</div>' +
          '</div>' +
          '<button type="button" class="aa-btn aa-btn-gold aa-btn-sm" data-open-modal="complete-day"' + (day.completed ? ' disabled' : '') + '>' + (day.completed ? 'Completed' : 'Complete &amp; Save') + '</button>' +
        '</div>' +
        '<div class="aa-surface-body" style="display:flex;flex-direction:column;gap:18px;">' +
          day.exercises.map(function (ex) {
            var exVol = rules.calculateExerciseVolume(ex.sets);
            return '<div>' +
              '<div style="display:flex;justify-content:space-between;align-items:baseline;gap:10px;flex-wrap:wrap;">' +
                '<div><strong style="font-size:15px;">' + ui.esc(ex.name) + '</strong><div class="aa-meta-line">' + ui.esc(ex.cue) + ' · Tempo ' + ui.esc(ex.tempo) + ' · Rest ' + ex.restSec + 's</div></div>' +
                '<span class="mono text-xs muted">Volume ' + Math.round(exVol).toLocaleString() + ' kg</span>' +
              '</div>' +
              '<div class="aa-set-list">' +
                ex.sets.map(function (s) {
                  return '<div class="aa-set-row' + (s.done ? ' is-done' : '') + '">' +
                    '<div class="aa-set-controls">' +
                      '<span class="mono text-xs muted" style="min-width:44px;">Set ' + s.setNo + '</span>' +
                      '<label style="display:flex;align-items:center;gap:6px;"><span class="text-xs muted">kg</span><input type="number" step="0.5" class="aa-input aa-input-sm" data-set-wt="' + ui.esc(ex.id) + ':' + s.setNo + '" value="' + s.weightKg + '" aria-label="Weight kg for ' + ui.esc(ex.name) + ' set ' + s.setNo + '" /></label>' +
                      '<label style="display:flex;align-items:center;gap:6px;"><span class="text-xs muted">reps</span><input type="number" class="aa-input aa-input-sm" data-set-reps="' + ui.esc(ex.id) + ':' + s.setNo + '" value="' + s.reps + '" aria-label="Reps for ' + ui.esc(ex.name) + ' set ' + s.setNo + '" /></label>' +
                    '</div>' +
                    '<div class="aa-set-right">' +
                      '<span class="mono text-xs ' + (s.done ? 'gold-text' : 'muted') + '">' + Math.round((Number(s.weightKg) || 0) * (Number(s.reps) || 0)).toLocaleString() + ' kg</span>' +
                      '<input type="checkbox" class="aa-checkbox" data-set-done="' + ui.esc(ex.id) + ':' + s.setNo + '"' + (s.done ? ' checked' : '') + ' aria-label="Mark ' + ui.esc(ex.name) + ' set ' + s.setNo + ' complete" />' +
                    '</div>' +
                  '</div>';
                }).join('') +
              '</div>' +
            '</div>';
          }).join('') +
          (day.feedback ? '<div class="aa-meta-line gold-text">Saved feedback: ' + ui.esc(day.feedback) + '</div>' : '') +
        '</div>' +
      '</section>'
    );
  }

  function advanceTimer() {
    if (timer.phase === 'work') {
      if (timer.round >= timer.rounds) {
        stopTimer();
        timer.phase = 'done';
        timer.remaining = 0;
        root.FitUI.toast('HIIT interval session complete.');
      } else {
        timer.phase = 'rest';
        timer.remaining = timer.restSec;
      }
    } else if (timer.phase === 'rest') {
      timer.round += 1;
      timer.phase = 'work';
      timer.remaining = timer.workSec;
    }
  }

  function bindTrainingEvents(container, rerender) {
    var ui = root.FitUI;
    var store = root.FitStore;
    var state = store.getState();

    container.querySelectorAll('[data-mod-filter]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        modalityFilter = btn.getAttribute('data-mod-filter');
        rerender();
      });
    });

    container.querySelectorAll('[data-wk-del]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        store.deleteWorkout(btn.getAttribute('data-wk-del'));
        ui.toast('Workout removed from history.');
      });
    });

    var hiitToggle = container.querySelector('#hiit-toggle');
    if (hiitToggle) {
      hiitToggle.addEventListener('click', function () {
        if (timer.running) {
          stopTimer();
          rerender();
        } else {
          if (timer.phase === 'done') resetTimer();
          timer.running = true;
          timer.intervalId = setInterval(function () {
            if (timer.remaining > 1) {
              timer.remaining -= 1;
            } else {
              advanceTimer();
            }
            var clockEl = document.getElementById('hiit-clock');
            if (clockEl) clockEl.textContent = root.FitRules.formatClock(timer.remaining);
            else stopTimer();
          }, 1000);
          rerender();
        }
      });
    }

    var hiitSkip = container.querySelector('#hiit-skip');
    if (hiitSkip) hiitSkip.addEventListener('click', function () { advanceTimer(); rerender(); });
    var hiitReset = container.querySelector('#hiit-reset');
    if (hiitReset) hiitReset.addEventListener('click', function () { resetTimer(); rerender(); });

    container.querySelectorAll('[data-role-switch]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        store.setRoleView(btn.getAttribute('data-role-switch'));
      });
    });

    container.querySelectorAll('[data-day-idx]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        store.setActiveDay(Number(btn.getAttribute('data-day-idx')));
      });
    });

    container.querySelectorAll('[data-set-done]').forEach(function (chk) {
      chk.addEventListener('change', function () {
        var parts = chk.getAttribute('data-set-done').split(':');
        store.toggleTrackSet(state.activeDayIndex, parts[0], Number(parts[1]), chk.checked);
      });
    });

    container.querySelectorAll('[data-set-wt]').forEach(function (inp) {
      inp.addEventListener('change', function () {
        var parts = inp.getAttribute('data-set-wt').split(':');
        store.toggleTrackSet(state.activeDayIndex, parts[0], Number(parts[1]), null, Number(inp.value), null);
      });
    });

    container.querySelectorAll('[data-set-reps]').forEach(function (inp) {
      inp.addEventListener('change', function () {
        var parts = inp.getAttribute('data-set-reps').split(':');
        store.toggleTrackSet(state.activeDayIndex, parts[0], Number(parts[1]), null, null, Number(inp.value));
      });
    });

    var logBtn = container.querySelector('[data-open-modal="log-workout"]');
    if (logBtn) {
      logBtn.addEventListener('click', function () {
        var modOpts = root.FitRules.TRAINING_MODALITIES.map(function (m) {
          return '<option value="' + ui.esc(m) + '">' + ui.esc(m) + '</option>';
        }).join('');
        var coachOpts = state.trainers.map(function (t) {
          return '<option value="' + ui.esc(t.id) + '">' + ui.esc(t.name) + '</option>';
        }).join('');
        ui.openModal({
          title: 'Log Training Session',
          body:
            '<div id="lw-err"></div>' +
            '<div class="aa-form-grid">' +
              '<label class="aa-field full"><span class="aa-label">Workout Title</span><input class="aa-input" id="lw-title" placeholder="Heavy Deadlift & Core" /></label>' +
              '<label class="aa-field"><span class="aa-label">Modality</span><select class="aa-select" id="lw-mod">' + modOpts + '</select></label>' +
              '<label class="aa-field"><span class="aa-label">Coach</span><select class="aa-select" id="lw-coach">' + coachOpts + '</select></label>' +
              '<label class="aa-field"><span class="aa-label">Duration (min)</span><input class="aa-input mono" type="number" id="lw-dur" value="50" /></label>' +
              '<label class="aa-field"><span class="aa-label">Calories Burned</span><input class="aa-input mono" type="number" id="lw-kcal" value="440" /></label>' +
              '<label class="aa-field"><span class="aa-label">Total Volume (kg)</span><input class="aa-input mono" type="number" id="lw-vol" value="4200" /></label>' +
              '<label class="aa-field"><span class="aa-label">RPE (1–10)</span><input class="aa-input mono" type="number" step="0.5" id="lw-rpe" value="8" /></label>' +
              '<label class="aa-field full"><span class="aa-label">Session Notes</span><textarea class="aa-textarea" id="lw-notes" placeholder="Bar speed, pacing, HR zone, or recovery notes..."></textarea></label>' +
            '</div>',
          footer:
            '<button type="button" class="aa-btn" data-modal-close="1">Cancel</button>' +
            '<button type="button" class="aa-btn aa-btn-gold" id="lw-save">Save Workout</button>',
          onOpen: function (m) {
            m.querySelector('#lw-save').addEventListener('click', function () {
              var res = store.logWorkout({
                title: m.querySelector('#lw-title').value,
                modality: m.querySelector('#lw-mod').value,
                coachId: m.querySelector('#lw-coach').value,
                durationMin: m.querySelector('#lw-dur').value,
                calories: m.querySelector('#lw-kcal').value,
                volumeKg: m.querySelector('#lw-vol').value,
                rpe: m.querySelector('#lw-rpe').value,
                notes: m.querySelector('#lw-notes').value,
              });
              if (!res.ok) m.querySelector('#lw-err').innerHTML = '<div class="aa-alert aa-alert-danger">' + ui.esc(res.error) + '</div>';
              else { ui.closeModal(); ui.toast('Workout logged & daily stats updated.'); }
            });
          },
        });
      });
    }

    var addExBtn = container.querySelector('[data-open-modal="add-exercise"]');
    if (addExBtn) {
      addExBtn.addEventListener('click', function () {
        ui.openModal({
          title: 'Add Prescribed Exercise',
          body:
            '<div id="ae-err"></div>' +
            '<div class="aa-form-grid">' +
              '<label class="aa-field full"><span class="aa-label">Exercise Name</span><input class="aa-input" id="ae-name" placeholder="Standing Overhead Press" /></label>' +
              '<label class="aa-field"><span class="aa-label">Sets</span><input class="aa-input mono" type="number" id="ae-sets" value="3" /></label>' +
              '<label class="aa-field"><span class="aa-label">Reps</span><input class="aa-input mono" type="number" id="ae-reps" value="10" /></label>' +
              '<label class="aa-field"><span class="aa-label">Load (kg)</span><input class="aa-input mono" type="number" step="0.5" id="ae-wt" value="40" /></label>' +
              '<label class="aa-field"><span class="aa-label">Rest (sec)</span><input class="aa-input mono" type="number" id="ae-rest" value="90" /></label>' +
              '<label class="aa-field full"><span class="aa-label">Coaching Cue</span><input class="aa-input" id="ae-cue" placeholder="Brace core, lock ribs down at top." /></label>' +
            '</div>',
          footer:
            '<button type="button" class="aa-btn" data-modal-close="1">Cancel</button>' +
            '<button type="button" class="aa-btn aa-btn-gold" id="ae-save">Add Exercise</button>',
          onOpen: function (m) {
            m.querySelector('#ae-save').addEventListener('click', function () {
              var res = store.addTrackExercise(state.activeDayIndex, {
                name: m.querySelector('#ae-name').value,
                setCount: m.querySelector('#ae-sets').value,
                reps: m.querySelector('#ae-reps').value,
                weightKg: m.querySelector('#ae-wt').value,
                restSec: m.querySelector('#ae-rest').value,
                cue: m.querySelector('#ae-cue').value,
              });
              if (!res.ok) m.querySelector('#ae-err').innerHTML = '<div class="aa-alert aa-alert-danger">' + ui.esc(res.error) + '</div>';
              else { ui.closeModal(); ui.toast('Exercise added to daily track.'); }
            });
          },
        });
      });
    }

    var compBtn = container.querySelector('[data-open-modal="complete-day"]');
    if (compBtn) {
      compBtn.addEventListener('click', function () {
        ui.openModal({
          title: 'Complete & Sign Off Workout',
          body: '<label class="aa-field"><span class="aa-label">Post-session feedback</span><textarea class="aa-textarea" id="cd-fb" placeholder="Strong energy, ready to add +2.5kg next week..."></textarea></label>',
          footer:
            '<button type="button" class="aa-btn" data-modal-close="1">Cancel</button>' +
            '<button type="button" class="aa-btn aa-btn-gold" id="cd-save">Sign Off Session</button>',
          onOpen: function (m) {
            m.querySelector('#cd-save').addEventListener('click', function () {
              store.completeTrackDay(state.activeDayIndex, m.querySelector('#cd-fb').value);
              ui.closeModal();
              ui.toast('Daily workout signed off & added to history.');
            });
          },
        });
      });
    }
  }

  root.FitViewsTraining = {
    renderTraining: renderTraining,
    renderDailyTrack: renderDailyTrack,
    bind: bindTrainingEvents,
    stopTimer: stopTimer,
  };
})(typeof window !== 'undefined' ? window : globalThis);
