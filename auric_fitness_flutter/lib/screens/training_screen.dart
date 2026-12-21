import 'dart:async';
import 'package:flutter/material.dart';
import '../domain/fit_rules.dart';
import '../models/fitness_models.dart';
import '../state/fitness_controller.dart';
import '../theme/auric_theme.dart';
import '../widgets/auric_dialogs.dart';
import '../widgets/gold_widgets.dart';

class TrainingScreen extends StatefulWidget {
  const TrainingScreen({super.key, required this.controller});
  final FitnessController controller;

  @override
  State<TrainingScreen> createState() => _TrainingScreenState();
}

class _TrainingScreenState extends State<TrainingScreen> {
  String _modality = 'All';
  int _rounds = 6;
  int _workSec = 40;
  int _restSec = 20;
  int _round = 1;
  String _phase = 'work';
  int _remaining = 40;
  bool _running = false;
  Timer? _timer;

  @override
  void dispose() {
    _timer?.cancel();
    super.dispose();
  }

  void _toggleTimer() {
    if (_running) {
      _timer?.cancel();
      setState(() => _running = false);
      return;
    }
    if (_phase == 'done') {
      _round = 1;
      _phase = 'work';
      _remaining = _workSec;
    }
    setState(() => _running = true);
    _timer = Timer.periodic(const Duration(seconds: 1), (_) {
      if (!mounted) return;
      setState(() {
        if (_remaining > 1) {
          _remaining -= 1;
        } else {
          _advancePhase();
        }
      });
    });
  }

  void _advancePhase() {
    if (_phase == 'work') {
      if (_round >= _rounds) {
        _phase = 'done';
        _remaining = 0;
        _running = false;
        _timer?.cancel();
      } else {
        _phase = 'rest';
        _remaining = _restSec;
      }
    } else if (_phase == 'rest') {
      _round += 1;
      _phase = 'work';
      _remaining = _workSec;
    }
  }

  void _resetTimer() {
    _timer?.cancel();
    setState(() {
      _running = false;
      _round = 1;
      _phase = 'work';
      _remaining = _workSec;
    });
  }

  @override
  Widget build(BuildContext context) {
    final ctrl = widget.controller;
    final mods = ['All', ...FitRules.modalities];
    final profiles = ctrl.trainingProfiles.where((p) => _modality == 'All' || p.modality == _modality).toList();
    final logs = ctrl.workouts.where((w) => _modality == 'All' || w.modality == _modality).toList();
    final totalHiit = FitRules.calculateHiitDurationSec(_rounds, _workSec, _restSec);

    return ListView(
      padding: const EdgeInsets.all(20),
      children: [
        Wrap(
          spacing: 12,
          runSpacing: 12,
          alignment: WrapAlignment.spaceBetween,
          crossAxisAlignment: WrapCrossAlignment.center,
          children: [
            const Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text('Training Profiles & Fitness Track', style: TextStyle(fontSize: 26, fontWeight: FontWeight.w800)),
                SizedBox(height: 4),
                Text('Weight training, cardio, HIIT, mobility & cross-training blueprints with live interval timer.', style: TextStyle(color: AuricColors.inkSecondary, fontSize: 13.5)),
              ],
            ),
            FilledButton.icon(
              onPressed: () => AuricDialogs.showLogWorkout(context, ctrl),
              icon: const Icon(Icons.add, size: 18),
              label: const Text('Log Workout'),
            ),
          ],
        ),
        const SizedBox(height: 16),
        Container(
          padding: const EdgeInsets.all(22),
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(14),
            border: Border.all(color: AuricColors.goldBorder),
            gradient: const LinearGradient(
              colors: [Color(0xFF1D180F), Color(0xFF0C0C0E)],
            ),
          ),
          child: Wrap(
            spacing: 20,
            runSpacing: 16,
            alignment: WrapAlignment.spaceBetween,
            crossAxisAlignment: WrapCrossAlignment.end,
            children: [
              Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    'LIVE HIIT INTERVAL TIMER · ROUND $_round OF $_rounds · ${_phase == "done" ? "COMPLETE" : _phase.toUpperCase()}',
                    style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w700, letterSpacing: 1.0, color: AuricColors.goldInk),
                  ),
                  const SizedBox(height: 6),
                  Text(
                    FitRules.formatClock(_remaining),
                    style: TextStyle(
                      fontSize: 52,
                      height: 1.0,
                      fontWeight: FontWeight.w800,
                      color: _phase == 'rest' ? AuricColors.info : (_phase == 'done' ? AuricColors.ok : AuricColors.gold),
                      fontFeatures: const [FontFeature.tabularFigures()],
                    ),
                  ),
                  const SizedBox(height: 6),
                  Text(
                    '${_workSec}s work / ${_restSec}s rest · Total ${FitRules.formatClock(totalHiit)}',
                    style: const TextStyle(fontSize: 12.5, color: AuricColors.inkSecondary),
                  ),
                ],
              ),
              Wrap(
                spacing: 8,
                runSpacing: 8,
                children: [
                  FilledButton.icon(
                    onPressed: _toggleTimer,
                    icon: Icon(_running ? Icons.pause : Icons.play_arrow, size: 18),
                    label: Text(_running ? 'Pause' : 'Start Timer'),
                  ),
                  OutlinedButton(
                    onPressed: () => setState(_advancePhase),
                    child: const Text('Next Interval'),
                  ),
                  OutlinedButton(
                    onPressed: _resetTimer,
                    child: const Text('Reset'),
                  ),
                ],
              ),
            ],
          ),
        ),
        const SizedBox(height: 16),
        Wrap(
          spacing: 8,
          runSpacing: 8,
          children: mods.map((m) {
            return ChoiceChip(
              label: Text(m),
              selected: _modality == m,
              onSelected: (_) => setState(() => _modality = m),
            );
          }).toList(),
        ),
        const SizedBox(height: 14),
        LayoutBuilder(
          builder: (context, c) {
            final cols = c.maxWidth >= 960 ? 3 : (c.maxWidth >= 600 ? 2 : 1);
            final w = (c.maxWidth - (cols - 1) * 12) / cols;
            return Wrap(
              spacing: 12,
              runSpacing: 12,
              children: profiles.map((p) {
                return SizedBox(
                  width: w,
                  child: Card(
                    child: Padding(
                      padding: const EdgeInsets.all(16),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text('${p.modality} · ${p.frequency}', style: const TextStyle(fontSize: 11.5, fontWeight: FontWeight.w700, color: AuricColors.goldInk)),
                          const SizedBox(height: 6),
                          Text(p.title, style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w800)),
                          const SizedBox(height: 6),
                          Text(p.focus, style: const TextStyle(fontSize: 12.5, color: AuricColors.inkSecondary)),
                          const SizedBox(height: 8),
                          Text('Avg ${p.avgDuration} · ${p.targetZone}', style: const TextStyle(fontSize: 11.5, color: AuricColors.inkMuted)),
                          Text(p.equipment, style: const TextStyle(fontSize: 11.5, color: AuricColors.inkMuted)),
                        ],
                      ),
                    ),
                  ),
                );
              }).toList(),
            );
          },
        ),
        const SizedBox(height: 16),
        AuricResponsiveDataView<WorkoutLog>(
          title: 'Workout History',
          items: logs,
          searchHint: 'Search title, modality, notes...',
          searchMatcher: (w, q) =>
              w.title.toLowerCase().contains(q) ||
              w.modality.toLowerCase().contains(q) ||
              w.notes.toLowerCase().contains(q),
          columns: const [
            DataColumn(label: Text('Workout')),
            DataColumn(label: Text('Modality')),
            DataColumn(label: Text('Coach')),
            DataColumn(label: Text('Duration')),
            DataColumn(label: Text('Calories')),
            DataColumn(label: Text('Volume')),
            DataColumn(label: Text('Action')),
          ],
          rowCells: (w) => [
            DataCell(Column(
              mainAxisAlignment: MainAxisAlignment.center,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(w.title, style: const TextStyle(fontWeight: FontWeight.w700)),
                Text(w.date, style: const TextStyle(fontSize: 11, color: AuricColors.inkMuted)),
              ],
            )),
            DataCell(AuricStatusLabel(label: w.modality, tone: w.modality == 'HIIT' ? AuricTone.gold : (w.modality == 'Mobility' ? AuricTone.ok : AuricTone.info))),
            DataCell(Text(ctrl.coachName(w.coachId))),
            DataCell(Text('${w.durationMin} min')),
            DataCell(Text('${w.calories} kcal')),
            DataCell(Text(w.volumeKg > 0 ? '${w.volumeKg.toStringAsFixed(0)} kg' : '—')),
            DataCell(TextButton(
              onPressed: () => ctrl.deleteWorkout(w.id),
              child: const Text('Delete', style: TextStyle(color: AuricColors.danger)),
            )),
          ],
          cardBuilder: (_, w) => Container(
            padding: const EdgeInsets.all(14),
            decoration: BoxDecoration(
              color: AuricColors.surfaceAlt,
              borderRadius: BorderRadius.circular(10),
              border: Border.all(color: AuricColors.borderSubtle),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    Expanded(child: Text(w.title, style: const TextStyle(fontWeight: FontWeight.w700))),
                    AuricStatusLabel(label: w.modality, tone: AuricTone.gold),
                  ],
                ),
                const SizedBox(height: 4),
                Text('${w.date} · ${ctrl.coachName(w.coachId)} · ${w.durationMin} min · ${w.calories} kcal', style: const TextStyle(fontSize: 12, color: AuricColors.inkMuted)),
                if (w.notes.isNotEmpty) ...[
                  const SizedBox(height: 4),
                  Text(w.notes, style: const TextStyle(fontSize: 12, color: AuricColors.inkSecondary)),
                ],
                Align(
                  alignment: Alignment.centerRight,
                  child: TextButton(
                    onPressed: () => ctrl.deleteWorkout(w.id),
                    child: const Text('Delete', style: TextStyle(color: AuricColors.danger)),
                  ),
                ),
              ],
            ),
          ),
        ),
      ],
    );
  }
}
