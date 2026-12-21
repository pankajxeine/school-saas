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
                  '$pct%',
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
            '$valueText / $targetText',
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
              message: '${b.day}: ${b.label} — ${b.minutes} min (${b.kcal} kcal)',
              child: Padding(
                padding: const EdgeInsets.symmetric(horizontal: 5),
                child: Column(
                  mainAxisAlignment: MainAxisAlignment.end,
                  children: [
                    Text(
                      '${b.minutes}m',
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
    final parts = name.trim().split(RegExp(r'\s+'));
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
                      '${widget.title} (${filtered.length})',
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
