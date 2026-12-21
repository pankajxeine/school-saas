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
    final phaseDenom = _phase == 'rest' ? (_restSec == 0 ? 1 : _restSec) : _workSec;
    final dialProgress = _phase == 'done' ? 1.0 : (_remaining / phaseDenom).clamp(0.0, 1.0).toDouble();
    final accent = _phase == 'rest' ? AuricColors.info : (_phase == 'done' ? AuricColors.ok : AuricColors.gold);

    return ListView(
      padding: const EdgeInsets.fromLTRB(24, 22, 24, 30),
      children: [
        AuricSectionHeader(
          title: 'Training Profiles',
          subtitle: 'Structured weight training, cardio, HIIT, mobility, and cross-training protocols paired with a live studio chronograph.',
          trailing: FilledButton.icon(
            onPressed: () => AuricDialogs.showLogWorkout(context, ctrl),
            icon: const Icon(Icons.add, size: 17),
            label: const Text('Log Workout'),
          ),
        ),
        const SizedBox(height: 18),
        ClipRRect(
          borderRadius: BorderRadius.circular(16),
          child: Container(
            decoration: BoxDecoration(
              borderRadius: BorderRadius.circular(16),
              border: Border.all(color: AuricColors.goldBorder),
              gradient: AuricGradients.goldTintedCard,
            ),
            child: Stack(
              children: [
                Positioned.fill(
                  child: Image.asset(
                    AuricAssets.trainingHiit,
                    fit: BoxFit.cover,
                    errorBuilder: (_, __, ___) => const SizedBox.shrink(),
                  ),
                ),
                Positioned.fill(
                  child: DecoratedBox(
                    decoration: BoxDecoration(gradient: AuricGradients.heroScrim),
                  ),
                ),
                Padding(
                  padding: const EdgeInsets.all(26),
                  child: Wrap(
                    spacing: 28,
                    runSpacing: 22,
                    alignment: WrapAlignment.spaceBetween,
                    crossAxisAlignment: WrapCrossAlignment.center,
                    children: [
                      Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          AuricHiitDial(
                            clockText: FitRules.formatClock(_remaining),
                            phaseLabel: _phase == 'done' ? 'COMPLETE' : _phase.toUpperCase(),
                            progress: dialProgress,
                            accentColor: accent,
                          ),
                          const SizedBox(width: 24),
                          ConstrainedBox(
                            constraints: const BoxConstraints(maxWidth: 320),
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                const Text(
                                  'Interval Chronograph',
                                  style: TextStyle(fontSize: 22, fontWeight: FontWeight.w700, letterSpacing: -0.4, color: AuricColors.ink),
                                ),
                                const SizedBox(height: 6),
                                Text(
                                  'Round $_round of $_rounds  ·  ${_workSec}s work / ${_restSec}s rest',
                                  style: const TextStyle(fontSize: 13, color: AuricColors.goldInk, fontWeight: FontWeight.w600, fontFeatures: [FontFeature.tabularFigures()]),
                                ),
                                const SizedBox(height: 4),
                                Text(
                                  'Total protocol length ${FitRules.formatClock(totalHiit)}',
                                  style: const TextStyle(fontSize: 12.5, color: AuricColors.inkSecondary, fontFeatures: [FontFeature.tabularFigures()]),
                                ),
                                const SizedBox(height: 16),
                                Wrap(
                                  spacing: 10,
                                  runSpacing: 8,
                                  children: [
                                    FilledButton.icon(
                                      onPressed: _toggleTimer,
                                      icon: Icon(_running ? Icons.pause : Icons.play_arrow, size: 18),
                                      label: Text(_running ? 'Pause' : 'Start Timer'),
                                    ),
                                    OutlinedButton(
                                      onPressed: () => setState(_advancePhase),
                                      child: const Text('Next'),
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
                        ],
                      ),
                      Wrap(
                        spacing: 10,
                        runSpacing: 10,
                        children: [
                          _presetButton('Classic 40/20', 6, 40, 20),
                          _presetButton('Tabata 20/10', 8, 20, 10),
                          _presetButton('EMOM 45/15', 10, 45, 15),
                        ],
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 20),
        AuricUnderlineTabs(
          items: mods,
          selected: _modality,
          onSelected: (m) => setState(() => _modality = m),
        ),
        const SizedBox(height: 18),
        LayoutBuilder(
          builder: (context, c) {
            final cols = c.maxWidth >= 900 ? 3 : (c.maxWidth >= 560 ? 2 : 1);
            final w = (c.maxWidth - (cols - 1) * 16) / cols;
            return Wrap(
              spacing: 16,
              runSpacing: 16,
              children: profiles.map((p) {
                return SizedBox(
                  width: w,
                  child: AuricSurfaceCard(
                    padding: const EdgeInsets.all(20),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: [
                            AuricStatusLabel(label: p.modality, tone: AuricTone.gold),
                            Text(p.frequency, style: const TextStyle(fontSize: 11.5, color: AuricColors.inkMuted)),
                          ],
                        ),
                        const SizedBox(height: 8),
                        Text(p.title, style: const TextStyle(fontSize: 17.5, fontWeight: FontWeight.w700, letterSpacing: -0.2)),
                        const SizedBox(height: 6),
                        Text(p.focus, style: const TextStyle(fontSize: 12.5, color: AuricColors.inkSecondary, height: 1.45)),
                        const SizedBox(height: 14),
                        Container(
                          padding: const EdgeInsets.only(top: 12),
                          decoration: const BoxDecoration(
                            border: Border(top: BorderSide(color: AuricColors.borderSubtle)),
                          ),
                          child: Row(
                            mainAxisAlignment: MainAxisAlignment.spaceBetween,
                            children: [
                              Text('${p.avgDuration} · ${p.targetZone}', style: const TextStyle(fontSize: 11.5, color: AuricColors.inkMuted)),
                              Flexible(
                                child: Text(
                                  p.equipment,
                                  maxLines: 1,
                                  overflow: TextOverflow.ellipsis,
                                  style: const TextStyle(fontSize: 11.5, color: AuricColors.inkSecondary),
                                ),
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                  ),
                );
              }).toList(),
            );
          },
        ),
        const SizedBox(height: 20),
        AuricResponsiveDataView<WorkoutLog>(
          title: 'Logged Workouts',
          items: logs,
          searchHint: 'Search title or modality...',
          searchMatcher: (w, q) => w.title.toLowerCase().contains(q) || w.modality.toLowerCase().contains(q),
          columns: const [
            DataColumn(label: Text('Session')),
            DataColumn(label: Text('Modality')),
            DataColumn(label: Text('Date')),
            DataColumn(label: Text('Duration')),
            DataColumn(label: Text('Calories')),
            DataColumn(label: Text('Volume')),
            DataColumn(label: Text('Action')),
          ],
          rowCells: (w) => [
            DataCell(Text(w.title, style: const TextStyle(fontWeight: FontWeight.w600))),
            DataCell(AuricStatusLabel(label: w.modality, tone: AuricTone.gold)),
            DataCell(Text(w.date, style: const TextStyle(color: AuricColors.inkSecondary))),
            DataCell(Text('${w.durationMin} min', style: const TextStyle(fontFeatures: [FontFeature.tabularFigures()]))),
            DataCell(Text('${w.calories} kcal', style: const TextStyle(fontFeatures: [FontFeature.tabularFigures()]))),
            DataCell(Text('${w.volumeKg.toInt()} kg', style: const TextStyle(fontFeatures: [FontFeature.tabularFigures()]))),
            DataCell(TextButton(
              onPressed: () => ctrl.deleteWorkout(w.id),
              child: const Text('Remove', style: TextStyle(color: AuricColors.danger)),
            )),
          ],
          cardBuilder: (_, w) => Container(
            padding: const EdgeInsets.all(15),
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
                const SizedBox(height: 5),
                Text('${w.date} · ${w.durationMin} min · ${w.calories} kcal · ${w.volumeKg.toInt()} kg', style: const TextStyle(fontSize: 12, color: AuricColors.inkMuted, fontFeatures: [FontFeature.tabularFigures()])),
                if (w.notes.isNotEmpty) ...[
                  const SizedBox(height: 5),
                  Text(w.notes, style: const TextStyle(fontSize: 12.5, color: AuricColors.inkSecondary)),
                ],
                Align(
                  alignment: Alignment.centerRight,
                  child: TextButton(onPressed: () => ctrl.deleteWorkout(w.id), child: const Text('Remove', style: TextStyle(color: AuricColors.danger))),
                ),
              ],
            ),
          ),
        ),
      ],
    );
  }

  Widget _presetButton(String label, int r, int w, int rest) {
    final active = _rounds == r && _workSec == w && _restSec == rest;
    return InkWell(
      borderRadius: BorderRadius.circular(8),
      onTap: () {
        _timer?.cancel();
        setState(() {
          _running = false;
          _rounds = r;
          _workSec = w;
          _restSec = rest;
          _round = 1;
          _phase = 'work';
          _remaining = w;
        });
      },
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
        decoration: BoxDecoration(
          color: active ? AuricColors.goldSoft : const Color(0xCC0C0C10),
          borderRadius: BorderRadius.circular(8),
          border: Border.all(color: active ? AuricColors.gold : AuricColors.border),
        ),
        child: Text(
          label,
          style: TextStyle(
            fontSize: 12,
            fontWeight: FontWeight.w600,
            color: active ? AuricColors.goldBright : AuricColors.inkSecondary,
          ),
        ),
      ),
    );
  }
}
