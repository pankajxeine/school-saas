/* Auric Athletics Flutter reusable widgets, custom painters, dialogs & adaptive shell. */
export function addAuricWidgets(add) {
  add('lib/widgets/gold_widgets.dart', 'widgets', 'dart', 'Luxury obsidian & gold KPI strip, progress rings, weekly bar chart, hero & responsive Table/Card view', `
import 'dart:math' as math;
import 'package:flutter/material.dart';
import '../theme/auric_theme.dart';

enum AuricTone { gold, ok, warn, danger, info, muted }

Color auricToneColor(AuricTone tone) => switch (tone) {
      AuricTone.gold => AuricColors.goldInk,
      AuricTone.ok => AuricColors.ok,
      AuricTone.warn => AuricColors.warn,
      AuricTone.danger => AuricColors.danger,
      AuricTone.info => AuricColors.info,
      AuricTone.muted => AuricColors.inkMuted,
    };

class AuricStatusLabel extends StatelessWidget {
  const AuricStatusLabel({super.key, required this.label, this.tone = AuricTone.muted});
  final String label;
  final AuricTone tone;

  @override
  Widget build(BuildContext context) {
    final c = auricToneColor(tone);
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        Container(width: 6, height: 6, decoration: BoxDecoration(color: c, shape: BoxShape.circle)),
        const SizedBox(width: 6),
        Flexible(
          child: Text(
            label,
            overflow: TextOverflow.ellipsis,
            style: TextStyle(fontSize: 12, fontWeight: FontWeight.w600, color: c, letterSpacing: 0.2),
          ),
        ),
      ],
    );
  }
}

class AuricKpiItem {
  const AuricKpiItem({
    required this.label,
    required this.value,
    this.sub = '',
    this.highlightGold = false,
  });
  final String label;
  final String value;
  final String sub;
  final bool highlightGold;
}

class AuricKpiStrip extends StatelessWidget {
  const AuricKpiStrip({super.key, required this.items});
  final List<AuricKpiItem> items;

  @override
  Widget build(BuildContext context) {
    return LayoutBuilder(
      builder: (context, constraints) {
        final cols = constraints.maxWidth >= 900 ? items.length.clamp(2, 4).toInt() : (constraints.maxWidth >= 460 ? 2 : 1);
        final w = (constraints.maxWidth - (cols - 1) * 12) / cols;
        return Wrap(
          spacing: 12,
          runSpacing: 12,
          children: items.map((it) {
            return SizedBox(
              width: w,
              child: Card(
                child: Padding(
                  padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        it.label.toUpperCase(),
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: const TextStyle(
                          fontSize: 10.5,
                          fontWeight: FontWeight.w700,
                          letterSpacing: 0.9,
                          color: AuricColors.inkMuted,
                        ),
                      ),
                      const SizedBox(height: 6),
                      Text(
                        it.value,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: TextStyle(
                          fontSize: 26,
                          fontWeight: FontWeight.w800,
                          letterSpacing: -0.4,
                          color: it.highlightGold ? AuricColors.gold : AuricColors.ink,
                          fontFeatures: const [FontFeature.tabularFigures()],
                        ),
                      ),
                      if (it.sub.isNotEmpty) ...[
                        const SizedBox(height: 4),
                        Text(
                          it.sub,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: const TextStyle(fontSize: 12, color: AuricColors.inkSecondary),
                        ),
                      ],
                    ],
                  ),
                ),
              ),
            );
          }).toList(),
        );
      },
    );
  }
}

class AuricProgressRing extends StatelessWidget {
  const AuricProgressRing({
    super.key,
    required this.label,
    required this.valueText,
    required this.targetText,
    required this.percent,
  });

  final String label;
  final String valueText;
  final String targetText;
  final int percent;

  @override
  Widget build(BuildContext context) {
    final pct = percent.clamp(0, 100).toInt();
    final complete = pct >= 100;
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 14),
      decoration: BoxDecoration(
        color: AuricColors.surfaceAlt,
        borderRadius: BorderRadius.circular(10),
        border: Border.all(color: complete ? AuricColors.goldBorder : AuricColors.borderSubtle),
      ),
      child: Column(
        children: [
          SizedBox(
            width: 78,
            height: 78,
            child: CustomPaint(
              painter: _RingPainter(
                progress: pct / 100.0,
                color: complete ? AuricColors.ok : AuricColors.gold,
              ),
              child: Center(
                child: Text(
                  '\$pct%',
                  style: TextStyle(
                    fontSize: 15,
                    fontWeight: FontWeight.w800,
                    color: complete ? AuricColors.ok : AuricColors.goldInk,
                    fontFeatures: const [FontFeature.tabularFigures()],
                  ),
                ),
              ),
            ),
          ),
          const SizedBox(height: 10),
          Text(label, style: const TextStyle(fontSize: 12.5, fontWeight: FontWeight.w700, color: AuricColors.ink)),
          const SizedBox(height: 2),
          Text(
            '\$valueText / \$targetText',
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: const TextStyle(fontSize: 11, color: AuricColors.inkMuted, fontFeatures: [FontFeature.tabularFigures()]),
          ),
        ],
      ),
    );
  }
}

class _RingPainter extends CustomPainter {
  _RingPainter({required this.progress, required this.color});
  final double progress;
  final Color color;

  @override
  void paint(Canvas canvas, Size size) {
    final center = Offset(size.width / 2, size.height / 2);
    final radius = (math.min(size.width, size.height) / 2) - 6;
    final track = Paint()
      ..color = AuricColors.border
      ..style = PaintingStyle.stroke
      ..strokeWidth = 7;
    canvas.drawCircle(center, radius, track);

    final active = Paint()
      ..color = color
      ..style = PaintingStyle.stroke
      ..strokeWidth = 7
      ..strokeCap = StrokeCap.round;
    canvas.drawArc(
      Rect.fromCircle(center: center, radius: radius),
      -math.pi / 2,
      2 * math.pi * progress.clamp(0.0, 1.0).toDouble(),
      false,
      active,
    );
  }

  @override
  bool shouldRepaint(covariant _RingPainter oldDelegate) =>
      oldDelegate.progress != progress || oldDelegate.color != color;
}

class AuricWeeklyBarItem {
  const AuricWeeklyBarItem({required this.day, required this.minutes, required this.kcal, required this.label});
  final String day;
  final int minutes;
  final int kcal;
  final String label;
}

class AuricWeeklyBarChart extends StatelessWidget {
  const AuricWeeklyBarChart({super.key, required this.bars});
  final List<AuricWeeklyBarItem> bars;

  @override
  Widget build(BuildContext context) {
    final peak = bars.fold<int>(60, (m, b) => b.minutes > m ? b.minutes : m);
    return SizedBox(
      height: 190,
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.end,
        children: bars.map((b) {
          final isPeak = b.minutes == peak;
          final ratio = (b.minutes / peak).clamp(0.08, 1.0).toDouble();
          return Expanded(
            child: Tooltip(
              message: '\${b.day}: \${b.label} — \${b.minutes} min (\${b.kcal} kcal)',
              child: Padding(
                padding: const EdgeInsets.symmetric(horizontal: 5),
                child: Column(
                  mainAxisAlignment: MainAxisAlignment.end,
                  children: [
                    Text(
                      '\${b.minutes}m',
                      style: TextStyle(
                        fontSize: 10.5,
                        color: isPeak ? AuricColors.goldInk : AuricColors.inkMuted,
                        fontWeight: isPeak ? FontWeight.w700 : FontWeight.w500,
                        fontFeatures: const [FontFeature.tabularFigures()],
                      ),
                    ),
                    const SizedBox(height: 6),
                    Flexible(
                      child: FractionallySizedBox(
                        heightFactor: ratio,
                        widthFactor: 1,
                        child: Container(
                          decoration: BoxDecoration(
                            gradient: isPeak
                                ? const LinearGradient(
                                    begin: Alignment.topCenter,
                                    end: Alignment.bottomCenter,
                                    colors: [AuricColors.goldHover, AuricColors.goldDeep],
                                  )
                                : null,
                            color: isPeak ? null : const Color(0xFF2C2A24),
                            borderRadius: BorderRadius.circular(5),
                            border: Border.all(
                              color: isPeak ? AuricColors.goldBorder : AuricColors.borderSubtle,
                            ),
                          ),
                        ),
                      ),
                    ),
                    const SizedBox(height: 8),
                    Text(
                      b.day,
                      style: TextStyle(
                        fontSize: 11.5,
                        fontWeight: isPeak ? FontWeight.w700 : FontWeight.w500,
                        color: isPeak ? AuricColors.ink : AuricColors.inkSecondary,
                      ),
                    ),
                  ],
                ),
              ),
            ),
          );
        }).toList(),
      ),
    );
  }
}

class AuricHeroBanner extends StatelessWidget {
  const AuricHeroBanner({
    super.key,
    required this.kicker,
    required this.title,
    required this.subtitle,
    required this.primaryLabel,
    required this.onPrimary,
    required this.secondaryLabel,
    required this.onSecondary,
  });

  final String kicker;
  final String title;
  final String subtitle;
  final String primaryLabel;
  final VoidCallback onPrimary;
  final String secondaryLabel;
  final VoidCallback onSecondary;

  @override
  Widget build(BuildContext context) {
    return Container(
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: AuricColors.goldBorder),
        gradient: const LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: [Color(0xFF1A1710), Color(0xFF0C0C0E), Color(0xFF080808)],
        ),
      ),
      child: Stack(
        children: [
          Positioned(
            right: -30,
            top: -30,
            child: Container(
              width: 190,
              height: 190,
              decoration: BoxDecoration(
                shape: BoxShape.circle,
                gradient: RadialGradient(
                  colors: [AuricColors.gold.withValues(alpha: 0.22), Colors.transparent],
                ),
              ),
            ),
          ),
          Padding(
            padding: const EdgeInsets.all(24),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  kicker.toUpperCase(),
                  style: const TextStyle(
                    fontSize: 11,
                    fontWeight: FontWeight.w700,
                    letterSpacing: 1.2,
                    color: AuricColors.goldInk,
                  ),
                ),
                const SizedBox(height: 10),
                Text(
                  title,
                  style: const TextStyle(
                    fontSize: 30,
                    height: 1.08,
                    fontWeight: FontWeight.w800,
                    letterSpacing: -0.5,
                    color: AuricColors.ink,
                  ),
                ),
                const SizedBox(height: 10),
                ConstrainedBox(
                  constraints: const BoxConstraints(maxWidth: 620),
                  child: Text(
                    subtitle,
                    style: const TextStyle(fontSize: 14, height: 1.45, color: AuricColors.inkSecondary),
                  ),
                ),
                const SizedBox(height: 18),
                Wrap(
                  spacing: 10,
                  runSpacing: 10,
                  children: [
                    FilledButton(onPressed: onPrimary, child: Text(primaryLabel)),
                    OutlinedButton(onPressed: onSecondary, child: Text(secondaryLabel)),
                  ],
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class AuricAvatarBadge extends StatelessWidget {
  const AuricAvatarBadge({super.key, required this.name, this.size = 54, this.goldBorder = true});
  final String name;
  final double size;
  final bool goldBorder;

  String get _initials {
    final parts = name.trim().split(RegExp(r'\\s+'));
    final take = parts.take(2).where((p) => p.isNotEmpty).map((p) => p[0].toUpperCase()).join();
    return take.isEmpty ? 'AA' : take;
  }

  @override
  Widget build(BuildContext context) {
    return Container(
      width: size,
      height: size,
      alignment: Alignment.center,
      decoration: BoxDecoration(
        gradient: const LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: [Color(0xFF282214), Color(0xFF141417)],
        ),
        borderRadius: BorderRadius.circular(10),
        border: Border.all(color: goldBorder ? AuricColors.goldBorder : AuricColors.border),
      ),
      child: Text(
        _initials,
        style: TextStyle(
          fontSize: size * 0.34,
          fontWeight: FontWeight.w800,
          color: AuricColors.goldInk,
          letterSpacing: 0.6,
        ),
      ),
    );
  }
}

enum AuricViewMode { table, cards }

class AuricResponsiveDataView<T> extends StatefulWidget {
  const AuricResponsiveDataView({
    super.key,
    required this.title,
    required this.items,
    required this.columns,
    required this.rowCells,
    required this.cardBuilder,
    this.searchHint = 'Search...',
    this.searchMatcher,
    this.toolbarExtra,
    this.emptyText = 'No records match the current filter.',
  });

  final String title;
  final List<T> items;
  final List<DataColumn> columns;
  final List<DataCell> Function(T item) rowCells;
  final Widget Function(BuildContext context, T item) cardBuilder;
  final String searchHint;
  final bool Function(T item, String q)? searchMatcher;
  final Widget? toolbarExtra;
  final String emptyText;

  @override
  State<AuricResponsiveDataView<T>> createState() => _AuricResponsiveDataViewState<T>();
}

class _AuricResponsiveDataViewState<T> extends State<AuricResponsiveDataView<T>> {
  AuricViewMode? _override;
  String _query = '';

  @override
  Widget build(BuildContext context) {
    final q = _query.trim().toLowerCase();
    final filtered = (q.isEmpty || widget.searchMatcher == null)
        ? widget.items
        : widget.items.where((it) => widget.searchMatcher!(it, q)).toList();

    return LayoutBuilder(
      builder: (context, constraints) {
        final mode = _override ?? (constraints.maxWidth >= 740 ? AuricViewMode.table : AuricViewMode.cards);
        return Card(
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Wrap(
                  spacing: 12,
                  runSpacing: 10,
                  alignment: WrapAlignment.spaceBetween,
                  crossAxisAlignment: WrapCrossAlignment.center,
                  children: [
                    Text(
                      '\${widget.title} (\${filtered.length})',
                      style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w700, color: AuricColors.ink),
                    ),
                    Wrap(
                      spacing: 8,
                      runSpacing: 8,
                      crossAxisAlignment: WrapCrossAlignment.center,
                      children: [
                        if (widget.searchMatcher != null)
                          SizedBox(
                            width: constraints.maxWidth >= 500 ? 220 : constraints.maxWidth - 36,
                            child: TextField(
                              onChanged: (v) => setState(() => _query = v),
                              decoration: InputDecoration(
                                hintText: widget.searchHint,
                                prefixIcon: const Icon(Icons.search, size: 17),
                              ),
                            ),
                          ),
                        if (widget.toolbarExtra != null) widget.toolbarExtra!,
                        SegmentedButton<AuricViewMode>(
                          showSelectedIcon: false,
                          segments: const [
                            ButtonSegment(value: AuricViewMode.table, icon: Icon(Icons.table_rows_outlined, size: 15), label: Text('Table')),
                            ButtonSegment(value: AuricViewMode.cards, icon: Icon(Icons.grid_view_outlined, size: 15), label: Text('Cards')),
                          ],
                          selected: {mode},
                          onSelectionChanged: (sel) {
                            if (sel.isNotEmpty) setState(() => _override = sel.first);
                          },
                        ),
                      ],
                    ),
                  ],
                ),
                const SizedBox(height: 14),
                if (filtered.isEmpty)
                  Padding(
                    padding: const EdgeInsets.symmetric(vertical: 28),
                    child: Text(
                      widget.emptyText,
                      textAlign: TextAlign.center,
                      style: const TextStyle(color: AuricColors.inkMuted),
                    ),
                  )
                else if (mode == AuricViewMode.table)
                  SingleChildScrollView(
                    scrollDirection: Axis.horizontal,
                    child: ConstrainedBox(
                      constraints: BoxConstraints(minWidth: math.max(0, constraints.maxWidth - 34)),
                      child: DataTable(
                        headingRowHeight: 40,
                        dataRowMinHeight: 46,
                        dataRowMaxHeight: 62,
                        columnSpacing: 20,
                        headingRowColor: WidgetStateProperty.all(AuricColors.surfaceAlt),
                        columns: widget.columns,
                        rows: filtered.map((item) => DataRow(cells: widget.rowCells(item))).toList(),
                      ),
                    ),
                  )
                else
                  Column(
                    children: filtered
                        .map((item) => Padding(
                              padding: const EdgeInsets.only(bottom: 10),
                              child: widget.cardBuilder(context, item),
                            ))
                        .toList(),
                  ),
              ],
            ),
          ),
        );
      },
    );
  }
}
`);

  add('lib/widgets/auric_dialogs.dart', 'widgets', 'dart', 'Modal dialogs for trainers, trainees, workout logs, daily exercises, goals, meals & biometrics', `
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
            AuricAvatarBadge(name: t.name, size: 46),
            const SizedBox(width: 12),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(t.name),
                  Text('\${t.title} · \${t.availability}', style: const TextStyle(fontSize: 12, color: AuricColors.goldInk)),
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
                _kv('Rating', '\${t.rating.toStringAsFixed(1)} / 5.0 · \${t.experienceYears} yrs exp'),
                _kv('Assigned Trainees (\${clients.length})', clients.isEmpty ? 'Accepting new athletes' : clients.join(', ')),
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
            AuricAvatarBadge(name: tr.name, size: 46),
            const SizedBox(width: 12),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(tr.name),
                  Text('\${tr.phase} · Coach \${ctrl.coachName(tr.coachId)}', style: const TextStyle(fontSize: 12, color: AuricColors.goldInk)),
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
              Text('\${tr.goal} — \${tr.notes}', style: const TextStyle(color: AuricColors.inkSecondary, height: 1.45)),
              const Divider(height: 22),
              _kv('Weight / Body Fat', '\${tr.weightKg} kg · \${tr.bodyFatPct}% BF', gold: true),
              _kv('Measurements (cm)', 'Waist \${tr.waistCm} · Chest \${tr.chestCm} · Hip \${tr.hipCm} · Arm \${tr.armCm}'),
              _kv('Strength PRs', 'Bench \${tr.benchKg} kg · Squat \${tr.squatKg} kg · Deadlift \${tr.deadliftKg} kg'),
              _kv('5K Time / Streak', '\${tr.run5k} · \${tr.streakDays} days · \${tr.adherencePct}% adherence'),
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
                    items: ctrl.trainers.map((t) => DropdownMenuItem(value: t.id, child: Text('\${t.name} (\${t.specialty})'))).toList(),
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
    final stepsCtrl = TextEditingController(text: '\${g.stepsTarget}');
    final kcalCtrl = TextEditingController(text: '\${g.caloriesTarget}');
    final waterCtrl = TextEditingController(text: '\${g.waterTargetL}');
    final protCtrl = TextEditingController(text: '\${g.proteinTargetG}');
    final minCtrl = TextEditingController(text: '\${g.activeMinTarget}');
    final sleepCtrl = TextEditingController(text: '\${g.sleepTargetHrs}');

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
    final wtCtrl = TextEditingController(text: '\${h.weightKg}');
    final bfCtrl = TextEditingController(text: '\${h.bodyFatPct}');
    final rhrCtrl = TextEditingController(text: '\${h.restingHr}');
    final hrvCtrl = TextEditingController(text: '\${h.hrvMs}');
    final vo2Ctrl = TextEditingController(text: '\${h.vo2Max}');
    final sleepCtrl = TextEditingController(text: '\${ctrl.goals.sleepHrs}');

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
`);

  add('lib/widgets/adaptive_auric_shell.dart', 'widgets', 'dart', 'Adaptive black & gold shell: grouped sidebar (desktop), rail (tablet), bottom nav (mobile) + Log Workout CTA', `
import 'package:flutter/material.dart';
import '../state/fitness_controller.dart';
import '../theme/auric_theme.dart';
import 'auric_dialogs.dart';

class _NavItem {
  const _NavItem({required this.index, required this.group, required this.label, required this.shortLabel, required this.icon});
  final int index;
  final String group;
  final String label;
  final String shortLabel;
  final IconData icon;
}

class AdaptiveAuricShell extends StatelessWidget {
  const AdaptiveAuricShell({
    super.key,
    required this.controller,
    required this.currentIndex,
    required this.onSelect,
    required this.body,
  });

  final FitnessController controller;
  final int currentIndex;
  final ValueChanged<int> onSelect;
  final Widget body;

  static const _items = [
    _NavItem(index: 0, group: 'Studio', label: 'Overview', shortLabel: 'Home', icon: Icons.dashboard_outlined),
    _NavItem(index: 1, group: 'Studio', label: 'Trainer Portfolio', shortLabel: 'Coaches', icon: Icons.badge_outlined),
    _NavItem(index: 2, group: 'Studio', label: 'Trainee Portfolio', shortLabel: 'Athletes', icon: Icons.groups_outlined),
    _NavItem(index: 3, group: 'Training', label: 'Training Profiles', shortLabel: 'Training', icon: Icons.fitness_center_outlined),
    _NavItem(index: 4, group: 'Training', label: 'Daily Workout Track', shortLabel: 'Track', icon: Icons.calendar_today_outlined),
    _NavItem(index: 5, group: 'Training', label: 'Daily Goals', shortLabel: 'Goals', icon: Icons.track_changes_outlined),
    _NavItem(index: 6, group: 'Body & Recovery', label: 'Nutrition Profile', shortLabel: 'Nutrition', icon: Icons.local_fire_department_outlined),
    _NavItem(index: 7, group: 'Body & Recovery', label: 'Health Profile', shortLabel: 'Health', icon: Icons.favorite_outline),
  ];

  static const _groups = ['Studio', 'Training', 'Body & Recovery'];

  String? _countFor(int idx) => switch (idx) {
        1 => '\${controller.trainers.length}',
        2 => '\${controller.trainees.length}',
        3 => '\${controller.workouts.length}',
        _ => null,
      };

  @override
  Widget build(BuildContext context) {
    final width = MediaQuery.sizeOf(context).width;
    final activeItem = _items[currentIndex.clamp(0, _items.length - 1).toInt()];

    if (width >= 1040) {
      return Scaffold(
        body: Row(
          children: [
            Container(
              width: 252,
              decoration: const BoxDecoration(
                color: AuricColors.sidebar,
                border: Border(right: BorderSide(color: AuricColors.border)),
              ),
              child: Column(
                children: [
                  _brand(),
                  const Divider(height: 1),
                  Expanded(child: _navList(context)),
                  const Divider(height: 1),
                  Padding(
                    padding: const EdgeInsets.all(14),
                    child: OutlinedButton.icon(
                      onPressed: () {
                        controller.resetDemo();
                        ScaffoldMessenger.of(context).showSnackBar(
                          const SnackBar(content: Text('Demo fitness data restored from bundled JSON.')),
                        );
                      },
                      icon: const Icon(Icons.restore, size: 16),
                      label: const Text('Reset Demo Data'),
                    ),
                  ),
                ],
              ),
            ),
            Expanded(
              child: Column(
                children: [
                  Container(
                    height: 60,
                    padding: const EdgeInsets.symmetric(horizontal: 22),
                    decoration: const BoxDecoration(
                      color: AuricColors.sidebar,
                      border: Border(bottom: BorderSide(color: AuricColors.border)),
                    ),
                    child: Row(
                      children: [
                        Expanded(
                          child: Text(
                            'Auric Athletics  /  \${activeItem.label}',
                            overflow: TextOverflow.ellipsis,
                            style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w700, color: AuricColors.ink),
                          ),
                        ),
                        Text(
                          'Active: \${controller.activeTrainee.name}',
                          style: const TextStyle(fontSize: 12, color: AuricColors.inkSecondary),
                        ),
                        const SizedBox(width: 14),
                        FilledButton.icon(
                          onPressed: () => AuricDialogs.showLogWorkout(context, controller),
                          icon: const Icon(Icons.add, size: 17),
                          label: const Text('Log Workout'),
                        ),
                      ],
                    ),
                  ),
                  Expanded(child: body),
                ],
              ),
            ),
          ],
        ),
      );
    }

    if (width >= 720) {
      return Scaffold(
        appBar: AppBar(
          title: Text(activeItem.label, style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w700)),
          actions: [
            Padding(
              padding: const EdgeInsets.only(right: 12),
              child: FilledButton.icon(
                onPressed: () => AuricDialogs.showLogWorkout(context, controller),
                icon: const Icon(Icons.add, size: 16),
                label: const Text('Log Workout'),
              ),
            ),
          ],
          bottom: const PreferredSize(preferredSize: Size.fromHeight(1), child: Divider(height: 1)),
        ),
        body: Row(
          children: [
            NavigationRail(
              backgroundColor: AuricColors.sidebar,
              selectedIndex: currentIndex,
              labelType: NavigationRailLabelType.all,
              onDestinationSelected: onSelect,
              destinations: _items
                  .map((i) => NavigationRailDestination(icon: Icon(i.icon), label: Text(i.shortLabel, style: const TextStyle(fontSize: 11))))
                  .toList(),
            ),
            const VerticalDivider(width: 1),
            Expanded(child: body),
          ],
        ),
      );
    }

    const mobileIndices = [0, 1, 4, 5, 6];
    final mIdx = mobileIndices.indexOf(currentIndex);

    return Scaffold(
      appBar: AppBar(
        title: Text(activeItem.label, style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w700)),
        actions: [
          IconButton(
            tooltip: 'Log Workout',
            onPressed: () => AuricDialogs.showLogWorkout(context, controller),
            icon: const Icon(Icons.add_circle_outline, color: AuricColors.gold),
          ),
        ],
        bottom: const PreferredSize(preferredSize: Size.fromHeight(1), child: Divider(height: 1)),
      ),
      drawer: Drawer(
        backgroundColor: AuricColors.sidebar,
        child: SafeArea(
          child: Column(
            children: [
              _brand(),
              const Divider(height: 1),
              Expanded(child: _navList(context, closeDrawer: true)),
            ],
          ),
        ),
      ),
      body: body,
      bottomNavigationBar: NavigationBar(
        backgroundColor: AuricColors.sidebar,
        indicatorColor: AuricColors.goldSoft,
        selectedIndex: mIdx >= 0 ? mIdx : 0,
        onDestinationSelected: (idx) => onSelect(mobileIndices[idx]),
        destinations: mobileIndices.map((idx) {
          final it = _items[idx];
          return NavigationDestination(icon: Icon(it.icon), label: it.shortLabel);
        }).toList(),
      ),
    );
  }

  Widget _brand() {
    return Container(
      height: 60,
      padding: const EdgeInsets.symmetric(horizontal: 18),
      alignment: Alignment.centerLeft,
      child: Row(
        children: [
          Container(
            width: 30,
            height: 30,
            decoration: BoxDecoration(
              gradient: const LinearGradient(colors: [AuricColors.goldHover, AuricColors.goldDeep]),
              borderRadius: BorderRadius.circular(7),
            ),
            child: const Icon(Icons.bolt_rounded, color: AuricColors.inkInverse, size: 19),
          ),
          const SizedBox(width: 10),
          const Text(
            'AURIC ATHLETICS',
            style: TextStyle(fontSize: 13.5, fontWeight: FontWeight.w800, letterSpacing: 1.4, color: AuricColors.goldInk),
          ),
        ],
      ),
    );
  }

  Widget _navList(BuildContext context, {bool closeDrawer = false}) {
    return ListView(
      padding: const EdgeInsets.symmetric(vertical: 10, horizontal: 10),
      children: [
        for (final g in _groups) ...[
          Padding(
            padding: const EdgeInsets.fromLTRB(12, 12, 12, 6),
            child: Text(
              g.toUpperCase(),
              style: const TextStyle(fontSize: 10, fontWeight: FontWeight.w700, letterSpacing: 1.0, color: AuricColors.inkMuted),
            ),
          ),
          ..._items.where((i) => i.group == g).map((it) {
            final selected = it.index == currentIndex;
            final count = _countFor(it.index);
            return Padding(
              padding: const EdgeInsets.only(bottom: 3),
              child: ListTile(
                dense: true,
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(8)),
                selected: selected,
                selectedTileColor: AuricColors.goldSoft,
                leading: Icon(it.icon, size: 18, color: selected ? AuricColors.gold : AuricColors.inkSecondary),
                title: Text(
                  it.label,
                  style: TextStyle(
                    fontSize: 13,
                    fontWeight: selected ? FontWeight.w700 : FontWeight.w500,
                    color: selected ? AuricColors.goldInk : AuricColors.inkSecondary,
                  ),
                ),
                trailing: count != null
                    ? Text(count, style: const TextStyle(fontSize: 11.5, color: AuricColors.inkMuted, fontFeatures: [FontFeature.tabularFigures()]))
                    : null,
                onTap: () {
                  if (closeDrawer) Navigator.of(context).pop();
                  onSelect(it.index);
                },
              ),
            );
          }),
        ],
      ],
    );
  }
}
`);
}
