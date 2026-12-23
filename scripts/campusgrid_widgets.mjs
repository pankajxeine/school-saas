/* Reusable CampusGrid Flutter UI widgets & modal dialogs (1:1 web preview parity). */
export function addCampusGridWidgets(add) {
  add('lib/widgets/status_label.dart', 'Widgets', 'dart', 'Zero-pill inline semantic status dot + text widget with shared tone palette', `
import 'package:flutter/material.dart';
import '../theme/campus_theme.dart';

enum StatusTone { ok, warn, danger, info, neutral }

class StatusLabel extends StatelessWidget {
  const StatusLabel({
    super.key,
    required this.label,
    this.tone = StatusTone.neutral,
  });

  final String label;
  final StatusTone tone;

  static StatusTone toneFor(String raw) {
    final s = raw.toLowerCase();
    if (s.contains('paid') && !s.contains('part') ||
        s.contains('approved') ||
        s.contains('active') ||
        s.contains('submitted') ||
        s.contains('graded') ||
        s.contains('published') ||
        s.contains('enrolled') ||
        s.contains('present') ||
        s.contains('returned') ||
        s.contains('cleared') ||
        s.contains('ok') ||
        s.contains('open') ||
        s.contains('issued') && s.contains('cert') ||
        s.contains('booked') ||
        s.contains('in_stock')) {
      return StatusTone.ok;
    }
    if (s.contains('overdue') ||
        s.contains('blocked') ||
        s.contains('anaphylaxis') ||
        s.contains('rejected') ||
        s.contains('watchlist') ||
        s.contains('absent') ||
        s.contains('fail') ||
        s.contains('withheld') ||
        s.contains('out_of_stock') ||
        s.contains('expired') ||
        s.contains('suspended')) {
      return StatusTone.danger;
    }
    if (s.contains('pending') ||
        s.contains('partial') ||
        s.contains('requested') ||
        s.contains('warn') ||
        s.contains('low') ||
        s.contains('waitlist') ||
        s.contains('late') ||
        s.contains('severe') ||
        s.contains('moderate') ||
        s.contains('maintenance') ||
        s.contains('checked_out') ||
        s.contains('review') ||
        s.contains('reorder')) {
      return StatusTone.warn;
    }
    if (s.contains('issued') ||
        s.contains('applied') ||
        s.contains('offered') ||
        s.contains('upcoming') ||
        s.contains('scheduled') ||
        s.contains('available') ||
        s.contains('draft') ||
        s.contains('info')) {
      return StatusTone.info;
    }
    return StatusTone.neutral;
  }

  static Color colorFor(StatusTone tone, Brightness brightness) {
    final dark = brightness == Brightness.dark;
    switch (tone) {
      case StatusTone.ok:
        return dark ? const Color(0xFF4CC38A) : CampusPalette.ok;
      case StatusTone.warn:
        return dark ? const Color(0xFFE0A458) : CampusPalette.warn;
      case StatusTone.danger:
        return dark ? const Color(0xFFF06A72) : CampusPalette.danger;
      case StatusTone.info:
        return dark ? const Color(0xFF7BA3E0) : CampusPalette.info;
      case StatusTone.neutral:
        return dark ? CampusPalette.mutedDark : CampusPalette.mutedLight;
    }
  }

  @override
  Widget build(BuildContext context) {
    final color = colorFor(tone, Theme.of(context).brightness);
    final pretty = label.replaceAll('_', ' ');
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        Container(
          width: 7,
          height: 7,
          decoration: BoxDecoration(color: color, shape: BoxShape.circle),
        ),
        const SizedBox(width: 6),
        Flexible(
          child: Text(
            pretty,
            overflow: TextOverflow.ellipsis,
            style: TextStyle(
              fontSize: 12,
              fontWeight: FontWeight.w600,
              color: color,
              letterSpacing: 0.1,
            ),
          ),
        ),
      ],
    );
  }
}
`);

  add('lib/widgets/kpi_strip.dart', 'Widgets', 'dart', 'Responsive hairline KPI strip (4-up desktop, 2-up mobile) with semantic tones', `
import 'package:flutter/material.dart';
import 'status_label.dart';

class KpiMetric {
  const KpiMetric({
    required this.label,
    required this.value,
    this.note,
    this.tone = StatusTone.neutral,
  });

  final String label;
  final String value;
  final String? note;
  final StatusTone tone;
}

class KpiStrip extends StatelessWidget {
  const KpiStrip({super.key, required this.metrics});

  final List<KpiMetric> metrics;

  @override
  Widget build(BuildContext context) {
    if (metrics.isEmpty) return const SizedBox.shrink();
    final theme = Theme.of(context);
    return LayoutBuilder(
      builder: (context, constraints) {
        final cols = constraints.maxWidth >= 960
            ? metrics.length.clamp(2, 4)
            : (constraints.maxWidth >= 460 ? 2 : 1);
        final itemWidth = (constraints.maxWidth - (cols - 1) * 12) / cols;
        return Wrap(
          spacing: 12,
          runSpacing: 12,
          children: metrics.map((m) {
            final valueColor = m.tone == StatusTone.neutral
                ? theme.colorScheme.onSurface
                : StatusLabel.colorFor(m.tone, theme.brightness);
            return SizedBox(
              width: itemWidth,
              child: Card(
                child: Padding(
                  padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        m.label.toUpperCase(),
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: theme.textTheme.labelSmall?.copyWith(
                          letterSpacing: 0.6,
                          fontWeight: FontWeight.w600,
                          color: theme.colorScheme.onSurface.withValues(alpha: 0.62),
                        ),
                      ),
                      const SizedBox(height: 6),
                      Text(
                        m.value,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: theme.textTheme.headlineSmall?.copyWith(
                          fontWeight: FontWeight.w700,
                          color: valueColor,
                          fontFeatures: const [FontFeature.tabularFigures()],
                        ),
                      ),
                      if (m.note != null && m.note!.isNotEmpty) ...[
                        const SizedBox(height: 4),
                        Text(
                          m.note!,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: theme.textTheme.bodySmall?.copyWith(
                            color: theme.colorScheme.onSurface.withValues(alpha: 0.62),
                          ),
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
`);

  add('lib/widgets/bar_chart_card.dart', 'Widgets', 'dart', 'Horizontal proportional bar chart card for Attendance, Class Averages, and House Standings', `
import 'package:flutter/material.dart';

class BarChartDatum {
  const BarChartDatum({
    required this.label,
    required this.value,
    required this.displayValue,
    this.color,
    this.subtitle,
  });

  final String label;
  final double value;
  final String displayValue;
  final Color? color;
  final String? subtitle;
}

class BarChartCard extends StatelessWidget {
  const BarChartCard({
    super.key,
    required this.title,
    required this.items,
    this.subtitle,
    this.maxValue,
    this.trailing,
  });

  final String title;
  final String? subtitle;
  final List<BarChartDatum> items;
  final double? maxValue;
  final Widget? trailing;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final computedMax = maxValue ??
        items.fold<double>(
          1.0,
          (prev, el) => el.value > prev ? el.value : prev,
        );

    return Card(
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        title,
                        style: theme.textTheme.titleSmall?.copyWith(fontWeight: FontWeight.w700),
                      ),
                      if (subtitle != null) ...[
                        const SizedBox(height: 2),
                        Text(
                          subtitle!,
                          style: theme.textTheme.bodySmall?.copyWith(
                            color: theme.colorScheme.onSurface.withValues(alpha: 0.65),
                          ),
                        ),
                      ],
                    ],
                  ),
                ),
                if (trailing != null) trailing!,
              ],
            ),
            const SizedBox(height: 14),
            if (items.isEmpty)
              Text(
                'No data recorded for this campus yet.',
                style: theme.textTheme.bodySmall?.copyWith(
                  color: theme.colorScheme.onSurface.withValues(alpha: 0.6),
                ),
              )
            else
              ...items.map((item) {
                final pct = computedMax <= 0 ? 0.0 : (item.value / computedMax).clamp(0.0, 1.0);
                final barColor = item.color ?? theme.colorScheme.primary;
                return Padding(
                  padding: const EdgeInsets.only(bottom: 10),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        children: [
                          Expanded(
                            child: Text(
                              item.label,
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: theme.textTheme.bodySmall?.copyWith(fontWeight: FontWeight.w600),
                            ),
                          ),
                          const SizedBox(width: 8),
                          Text(
                            item.displayValue,
                            style: theme.textTheme.bodySmall?.copyWith(
                              fontWeight: FontWeight.w700,
                              fontFeatures: const [FontFeature.tabularFigures()],
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 5),
                      ClipRRect(
                        borderRadius: BorderRadius.circular(4),
                        child: LinearProgressIndicator(
                          value: pct,
                          minHeight: 8,
                          backgroundColor: theme.dividerColor.withValues(alpha: 0.45),
                          valueColor: AlwaysStoppedAnimation<Color>(barColor),
                        ),
                      ),
                      if (item.subtitle != null && item.subtitle!.isNotEmpty) ...[
                        const SizedBox(height: 3),
                        Text(
                          item.subtitle!,
                          style: theme.textTheme.labelSmall?.copyWith(
                            color: theme.colorScheme.onSurface.withValues(alpha: 0.58),
                          ),
                        ),
                      ],
                    ],
                  ),
                );
              }),
          ],
        ),
      ),
    );
  }
}
`);

  add('lib/widgets/donut_chart_card.dart', 'Widgets', 'dart', 'CustomPainter donut ring chart card with center total and legend for Fee Aging & Recovery', `
import 'dart:math' as math;
import 'package:flutter/material.dart';

class DonutSlice {
  const DonutSlice({
    required this.label,
    required this.value,
    required this.color,
    this.displayValue,
  });

  final String label;
  final double value;
  final Color color;
  final String? displayValue;
}

class DonutChartCard extends StatelessWidget {
  const DonutChartCard({
    super.key,
    required this.title,
    required this.slices,
    required this.centerValue,
    required this.centerLabel,
    this.subtitle,
  });

  final String title;
  final String? subtitle;
  final List<DonutSlice> slices;
  final String centerValue;
  final String centerLabel;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final total = slices.fold<double>(0, (a, b) => a + (b.value > 0 ? b.value : 0));

    return Card(
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              title,
              style: theme.textTheme.titleSmall?.copyWith(fontWeight: FontWeight.w700),
            ),
            if (subtitle != null) ...[
              const SizedBox(height: 2),
              Text(
                subtitle!,
                style: theme.textTheme.bodySmall?.copyWith(
                  color: theme.colorScheme.onSurface.withValues(alpha: 0.65),
                ),
              ),
            ],
            const SizedBox(height: 14),
            LayoutBuilder(
              builder: (context, constraints) {
                final narrow = constraints.maxWidth < 340;
                final donut = SizedBox(
                  width: 132,
                  height: 132,
                  child: CustomPaint(
                    painter: _DonutPainter(
                      slices: slices,
                      total: total,
                      trackColor: theme.dividerColor.withValues(alpha: 0.4),
                    ),
                    child: Center(
                      child: Column(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Text(
                            centerValue,
                            style: theme.textTheme.titleMedium?.copyWith(
                              fontWeight: FontWeight.w700,
                              fontFeatures: const [FontFeature.tabularFigures()],
                            ),
                          ),
                          Text(
                            centerLabel,
                            style: theme.textTheme.labelSmall?.copyWith(
                              color: theme.colorScheme.onSurface.withValues(alpha: 0.62),
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                );

                final legend = Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: slices.map((s) {
                    final pct = total > 0 ? ((s.value / total) * 100).round() : 0;
                    return Padding(
                      padding: const EdgeInsets.only(bottom: 8),
                      child: Row(
                        children: [
                          Container(
                            width: 10,
                            height: 10,
                            decoration: BoxDecoration(
                              color: s.color,
                              borderRadius: BorderRadius.circular(2),
                            ),
                          ),
                          const SizedBox(width: 8),
                          Expanded(
                            child: Text(
                              s.label,
                              style: theme.textTheme.bodySmall?.copyWith(fontWeight: FontWeight.w600),
                            ),
                          ),
                          Text(
                            s.displayValue ?? '\$pct%',
                            style: theme.textTheme.bodySmall?.copyWith(
                              fontFeatures: const [FontFeature.tabularFigures()],
                              color: theme.colorScheme.onSurface.withValues(alpha: 0.78),
                            ),
                          ),
                        ],
                      ),
                    );
                  }).toList(),
                );

                if (narrow) {
                  return Column(
                    children: [
                      donut,
                      const SizedBox(height: 14),
                      legend,
                    ],
                  );
                }
                return Row(
                  children: [
                    donut,
                    const SizedBox(width: 20),
                    Expanded(child: legend),
                  ],
                );
              },
            ),
          ],
        ),
      ),
    );
  }
}

class _DonutPainter extends CustomPainter {
  _DonutPainter({
    required this.slices,
    required this.total,
    required this.trackColor,
  });

  final List<DonutSlice> slices;
  final double total;
  final Color trackColor;

  @override
  void paint(Canvas canvas, Size size) {
    final center = Offset(size.width / 2, size.height / 2);
    final radius = (math.min(size.width, size.height) / 2) - 10;
    const stroke = 16.0;

    final trackPaint = Paint()
      ..color = trackColor
      ..style = PaintingStyle.stroke
      ..strokeWidth = stroke;
    canvas.drawCircle(center, radius, trackPaint);

    if (total <= 0) return;

    final rect = Rect.fromCircle(center: center, radius: radius);
    var startAngle = -math.pi / 2;
    for (final s in slices) {
      if (s.value <= 0) continue;
      final sweep = (s.value / total) * (2 * math.pi);
      final paint = Paint()
        ..color = s.color
        ..style = PaintingStyle.stroke
        ..strokeWidth = stroke
        ..strokeCap = StrokeCap.butt;
      canvas.drawArc(rect, startAngle, sweep - 0.025, false, paint);
      startAngle += sweep;
    }
  }

  @override
  bool shouldRepaint(covariant _DonutPainter oldDelegate) {
    return oldDelegate.total != total || oldDelegate.slices != slices;
  }
}
`);

  add('lib/widgets/responsive_data_view.dart', 'Widgets', 'dart', 'Searchable Table/Card adaptive view (Table >=768dp, Cards <768dp) with manual toggle and filter slot', `
import 'package:flutter/material.dart';

enum DataViewMode { table, cards }

class ResponsiveDataView<T> extends StatefulWidget {
  const ResponsiveDataView({
    super.key,
    required this.items,
    required this.columns,
    required this.rowCells,
    required this.cardBuilder,
    this.searchHint = 'Search records...',
    this.searchMatcher,
    this.emptyTitle = 'No matching records',
    this.emptySubtitle = 'Adjust your search query or filters to see records.',
    this.toolbarTrailing,
    this.onRowTap,
    this.showSearch = true,
    this.showToggle = true,
  });

  final List<T> items;
  final List<DataColumn> columns;
  final List<DataCell> Function(T item) rowCells;
  final Widget Function(BuildContext context, T item) cardBuilder;
  final String searchHint;
  final bool Function(T item, String query)? searchMatcher;
  final String emptyTitle;
  final String emptySubtitle;
  final Widget? toolbarTrailing;
  final void Function(T item)? onRowTap;
  final bool showSearch;
  final bool showToggle;

  @override
  State<ResponsiveDataView<T>> createState() => _ResponsiveDataViewState<T>();
}

class _ResponsiveDataViewState<T> extends State<ResponsiveDataView<T>> {
  DataViewMode? _overrideMode;
  String _query = '';
  final TextEditingController _searchCtrl = TextEditingController();

  @override
  void dispose() {
    _searchCtrl.dispose();
    super.dispose();
  }

  List<T> get _filtered {
    final q = _query.trim().toLowerCase();
    if (q.isEmpty || widget.searchMatcher == null) return widget.items;
    return widget.items.where((it) => widget.searchMatcher!(it, q)).toList();
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final filtered = _filtered;

    return LayoutBuilder(
      builder: (context, constraints) {
        final autoMode = constraints.maxWidth >= 768 ? DataViewMode.table : DataViewMode.cards;
        final mode = _overrideMode ?? autoMode;

        return Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            if (widget.showSearch || widget.showToggle || widget.toolbarTrailing != null)
              Padding(
                padding: const EdgeInsets.only(bottom: 12),
                child: Wrap(
                  spacing: 10,
                  runSpacing: 10,
                  crossAxisAlignment: WrapCrossAlignment.center,
                  alignment: WrapAlignment.spaceBetween,
                  children: [
                    if (widget.showSearch && widget.searchMatcher != null)
                      SizedBox(
                        width: constraints.maxWidth >= 520 ? 300 : constraints.maxWidth,
                        child: TextField(
                          controller: _searchCtrl,
                          onChanged: (v) => setState(() => _query = v),
                          decoration: InputDecoration(
                            hintText: widget.searchHint,
                            prefixIcon: const Icon(Icons.search, size: 18),
                            suffixIcon: _query.isEmpty
                                ? null
                                : IconButton(
                                    icon: const Icon(Icons.close, size: 16),
                                    onPressed: () {
                                      _searchCtrl.clear();
                                      setState(() => _query = '');
                                    },
                                  ),
                          ),
                        ),
                      ),
                    Wrap(
                      spacing: 8,
                      runSpacing: 8,
                      crossAxisAlignment: WrapCrossAlignment.center,
                      children: [
                        if (widget.toolbarTrailing != null) widget.toolbarTrailing!,
                        if (widget.showToggle)
                          SegmentedButton<DataViewMode>(
                            showSelectedIcon: false,
                            segments: const [
                              ButtonSegment(
                                value: DataViewMode.table,
                                icon: Icon(Icons.table_rows_outlined, size: 16),
                                label: Text('Table'),
                              ),
                              ButtonSegment(
                                value: DataViewMode.cards,
                                icon: Icon(Icons.grid_view_outlined, size: 16),
                                label: Text('Cards'),
                              ),
                            ],
                            selected: {mode},
                            onSelectionChanged: (sel) {
                              if (sel.isNotEmpty) {
                                setState(() => _overrideMode = sel.first);
                              }
                            },
                          ),
                      ],
                    ),
                  ],
                ),
              ),
            if (filtered.isEmpty)
              Card(
                child: Padding(
                  padding: const EdgeInsets.all(28),
                  child: Column(
                    children: [
                      Icon(
                        Icons.inbox_outlined,
                        size: 32,
                        color: theme.colorScheme.onSurface.withValues(alpha: 0.4),
                      ),
                      const SizedBox(height: 8),
                      Text(
                        widget.emptyTitle,
                        style: theme.textTheme.titleSmall?.copyWith(fontWeight: FontWeight.w600),
                      ),
                      const SizedBox(height: 4),
                      Text(
                        widget.emptySubtitle,
                        textAlign: TextAlign.center,
                        style: theme.textTheme.bodySmall?.copyWith(
                          color: theme.colorScheme.onSurface.withValues(alpha: 0.62),
                        ),
                      ),
                    ],
                  ),
                ),
              )
            else if (mode == DataViewMode.table)
              Card(
                clipBehavior: Clip.antiAlias,
                child: SingleChildScrollView(
                  scrollDirection: Axis.horizontal,
                  child: ConstrainedBox(
                    constraints: BoxConstraints(minWidth: constraints.maxWidth - 2),
                    child: DataTable(
                      headingRowHeight: 42,
                      dataRowMinHeight: 46,
                      dataRowMaxHeight: 62,
                      horizontalMargin: 16,
                      columnSpacing: 20,
                      headingRowColor: WidgetStateProperty.all(
                        theme.colorScheme.onSurface.withValues(alpha: 0.03),
                      ),
                      columns: widget.columns,
                      rows: filtered.map((item) {
                        return DataRow(
                          onSelectChanged: widget.onRowTap == null
                              ? null
                              : (_) => widget.onRowTap!(item),
                          cells: widget.rowCells(item),
                        );
                      }).toList(),
                    ),
                  ),
                ),
              )
            else
              Column(
                children: filtered
                    .map(
                      (item) => Padding(
                        padding: const EdgeInsets.only(bottom: 10),
                        child: widget.cardBuilder(context, item),
                      ),
                    )
                    .toList(),
              ),
          ],
        );
      },
    );
  }
}
`);

  add('lib/widgets/action_dialogs.dart', 'Widgets', 'dart', 'Interactive modal dialogs: Student Profile, New Admission, Grade Submission, Leave Request, Publish Notice, Search & Notifications', `
import 'package:flutter/material.dart';
import '../domain/school_rules.dart';
import '../models/school_models.dart';
import '../state/school_controller.dart';
import 'status_label.dart';

class ActionDialogs {
  const ActionDialogs._();

  static void showStudentProfile(BuildContext context, SchoolController ctrl, StudentRecord stu) {
    final att = SchoolRules.calcAttendancePct(stu.attendanceHistory) ?? 100.0;
    final house = ctrl.houseById(stu.houseId);
    final wallet = ctrl.walletForStudent(stu.id);
    final loans = ctrl.campusLoans.where((l) => l.studentId == stu.id && !l.isReturned).toList();
    final invoices = ctrl.campusInvoices.where((i) => i.studentId == stu.id).toList();

    showDialog<void>(
      context: context,
      builder: (ctx) {
        final theme = Theme.of(ctx);
        return AlertDialog(
          title: Row(
            children: [
              CircleAvatar(
                radius: 20,
                backgroundColor: theme.colorScheme.primary.withValues(alpha: 0.14),
                child: Text(
                  stu.name.isNotEmpty ? stu.name[0] : 'S',
                  style: TextStyle(color: theme.colorScheme.primary, fontWeight: FontWeight.w700),
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(stu.name, style: theme.textTheme.titleMedium?.copyWith(fontWeight: FontWeight.w700)),
                    Text(
                      '\${stu.admissionNo} · \${stu.gradeOrProgram} (\${stu.section})',
                      style: theme.textTheme.bodySmall?.copyWith(
                        color: theme.colorScheme.onSurface.withValues(alpha: 0.65),
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
          content: SizedBox(
            width: 520,
            child: SingleChildScrollView(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                mainAxisSize: MainAxisSize.min,
                children: [
                  if (stu.hasAnaphylaxis)
                    Container(
                      width: double.infinity,
                      margin: const EdgeInsets.only(bottom: 12),
                      padding: const EdgeInsets.all(10),
                      decoration: BoxDecoration(
                        color: StatusLabel.colorFor(StatusTone.danger, theme.brightness).withValues(alpha: 0.12),
                        borderRadius: BorderRadius.circular(6),
                        border: Border.all(
                          color: StatusLabel.colorFor(StatusTone.danger, theme.brightness).withValues(alpha: 0.45),
                        ),
                      ),
                      child: Row(
                        children: [
                          Icon(Icons.warning_amber_rounded,
                              size: 18, color: StatusLabel.colorFor(StatusTone.danger, theme.brightness)),
                          const SizedBox(width: 8),
                          Expanded(
                            child: Text(
                              'ANAPHYLAXIS ALERT: \${stu.allergens.map((a) => "\${a.allergen} (\${a.severity})").join(", ")}',
                              style: TextStyle(
                                fontSize: 12,
                                fontWeight: FontWeight.w700,
                                color: StatusLabel.colorFor(StatusTone.danger, theme.brightness),
                              ),
                            ),
                          ),
                        ],
                      ),
                    )
                  else if (stu.allergens.isNotEmpty)
                    Container(
                      width: double.infinity,
                      margin: const EdgeInsets.only(bottom: 12),
                      padding: const EdgeInsets.all(10),
                      decoration: BoxDecoration(
                        color: StatusLabel.colorFor(StatusTone.warn, theme.brightness).withValues(alpha: 0.12),
                        borderRadius: BorderRadius.circular(6),
                      ),
                      child: Text(
                        'Allergy profile: \${stu.allergens.map((a) => "\${a.allergen} (\${a.severity})").join(", ")}',
                        style: TextStyle(
                          fontSize: 12,
                          fontWeight: FontWeight.w600,
                          color: StatusLabel.colorFor(StatusTone.warn, theme.brightness),
                        ),
                      ),
                    ),
                  Wrap(
                    spacing: 16,
                    runSpacing: 10,
                    children: [
                      _detailChip(ctx, 'Attendance', '\${att.toStringAsFixed(1)}%'),
                      _detailChip(ctx, 'GPA / Score', stu.cgpa > 0 ? '\${stu.cgpa.toStringAsFixed(2)} CGPA' : '\${stu.gpaOrPct.toStringAsFixed(1)}%'),
                      _detailChip(ctx, 'House', house?.name ?? '—'),
                      _detailChip(ctx, 'Merit Points', '\${stu.merits}'),
                      _detailChip(ctx, 'Blood Group', stu.bloodGroup),
                      _detailChip(ctx, 'Wallet Balance', wallet != null ? '\\$\${wallet.balance.toStringAsFixed(2)}' : '—'),
                    ],
                  ),
                  const Divider(height: 24),
                  _kvRow(ctx, 'Guardian', '\${stu.guardianName} (\${stu.guardianPhone})'),
                  _kvRow(ctx, 'Student Email', stu.email),
                  _kvRow(ctx, 'Date of Birth', stu.dob),
                  _kvRow(ctx, 'Transport Route', stu.routeName.isEmpty ? 'Self / Day Scholar' : '\${stu.routeName} · \${stu.busStop}'),
                  _kvRow(ctx, 'Hostel Room', stu.hostelRoom.isEmpty ? 'Day Scholar' : stu.hostelRoom),
                  _kvRow(ctx, 'Active Library Loans', '\${loans.length}'),
                  _kvRow(ctx, 'Campus Invoices', '\${invoices.length}'),
                  _kvRow(ctx, 'Unified Person ID', stu.personId),
                ],
              ),
            ),
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.of(ctx).pop(),
              child: const Text('Close'),
            ),
          ],
        );
      },
    );
  }

  static void showNewAdmissionDialog(BuildContext context, SchoolController ctrl) {
    final nameCtrl = TextEditingController();
    final targetCtrl = TextEditingController(
      text: ctrl.activeCampus.isHigherEd ? 'BSc Computer Science' : 'Grade 6',
    );
    String source = 'Website';

    showDialog<void>(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setState) => AlertDialog(
          title: const Text('New Admission Inquiry'),
          content: SizedBox(
            width: 420,
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                TextField(
                  controller: nameCtrl,
                  decoration: const InputDecoration(labelText: 'Applicant Full Name'),
                ),
                const SizedBox(height: 12),
                TextField(
                  controller: targetCtrl,
                  decoration: const InputDecoration(labelText: 'Target Grade / Program'),
                ),
                const SizedBox(height: 12),
                DropdownButtonFormField<String>(
                  initialValue: source,
                  decoration: const InputDecoration(labelText: 'Inquiry Source'),
                  items: const ['Website', 'Open House', 'Referral', 'Walk-in', 'Partner School']
                      .map((s) => DropdownMenuItem(value: s, child: Text(s)))
                      .toList(),
                  onChanged: (v) {
                    if (v != null) setState(() => source = v);
                  },
                ),
              ],
            ),
          ),
          actions: [
            TextButton(onPressed: () => Navigator.of(ctx).pop(), child: const Text('Cancel')),
            FilledButton(
              onPressed: () {
                if (nameCtrl.text.trim().isEmpty) return;
                ctrl.addAdmissionInquiry(nameCtrl.text.trim(), targetCtrl.text.trim(), source);
                Navigator.of(ctx).pop();
                ScaffoldMessenger.of(context).showSnackBar(
                  SnackBar(content: Text('Admission inquiry added for \${nameCtrl.text.trim()}.')),
                );
              },
              child: const Text('Create Inquiry'),
            ),
          ],
        ),
      ),
    );
  }

  static void showGradeSubmissionDialog(
    BuildContext context,
    SchoolController ctrl,
    SubmissionRecord sub,
  ) {
    final scoreCtrl = TextEditingController(
      text: sub.score != null ? sub.score!.toString() : (sub.maxPoints * 0.85).round().toString(),
    );
    final feedbackCtrl = TextEditingController(text: sub.feedback);

    showDialog<void>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: Text('Grade Submission — \${sub.studentName}'),
        content: SizedBox(
          width: 420,
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              TextField(
                controller: scoreCtrl,
                keyboardType: TextInputType.number,
                decoration: InputDecoration(labelText: 'Score (out of \${sub.maxPoints})'),
              ),
              const SizedBox(height: 12),
              TextField(
                controller: feedbackCtrl,
                maxLines: 3,
                decoration: const InputDecoration(labelText: 'Instructor Feedback'),
              ),
            ],
          ),
        ),
        actions: [
          TextButton(onPressed: () => Navigator.of(ctx).pop(), child: const Text('Cancel')),
          FilledButton(
            onPressed: () {
              final raw = double.tryParse(scoreCtrl.text.trim()) ?? 0;
              final clamped = raw.clamp(0, sub.maxPoints).toDouble();
              ctrl.gradeSubmission(sub.id, clamped, feedbackCtrl.text.trim());
              Navigator.of(ctx).pop();
              ScaffoldMessenger.of(context).showSnackBar(
                SnackBar(content: Text('Graded \${sub.studentName}: \${clamped.toStringAsFixed(0)}/\${sub.maxPoints}.')),
              );
            },
            child: const Text('Save Grade'),
          ),
        ],
      ),
    );
  }

  static void showLeaveRequestDialog(
    BuildContext context,
    SchoolController ctrl,
    StudentRecord student,
  ) {
    final fromCtrl = TextEditingController(text: SchoolController.todayIso);
    final toCtrl = TextEditingController(text: SchoolController.todayIso);
    final reasonCtrl = TextEditingController();

    showDialog<void>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: Text('Request Leave — \${student.name}'),
        content: SizedBox(
          width: 420,
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              TextField(controller: fromCtrl, decoration: const InputDecoration(labelText: 'From Date (YYYY-MM-DD)')),
              const SizedBox(height: 12),
              TextField(controller: toCtrl, decoration: const InputDecoration(labelText: 'To Date (YYYY-MM-DD)')),
              const SizedBox(height: 12),
              TextField(
                controller: reasonCtrl,
                maxLines: 2,
                decoration: const InputDecoration(labelText: 'Reason'),
              ),
            ],
          ),
        ),
        actions: [
          TextButton(onPressed: () => Navigator.of(ctx).pop(), child: const Text('Cancel')),
          FilledButton(
            onPressed: () {
              if (reasonCtrl.text.trim().isEmpty) return;
              ctrl.createStudentLeave(
                student.id,
                fromCtrl.text.trim(),
                toCtrl.text.trim(),
                reasonCtrl.text.trim(),
              );
              Navigator.of(ctx).pop();
              ScaffoldMessenger.of(context).showSnackBar(
                SnackBar(content: Text('Leave request submitted for \${student.name}.')),
              );
            },
            child: const Text('Submit Request'),
          ),
        ],
      ),
    );
  }

  static void showPublishNoticeDialog(BuildContext context, SchoolController ctrl) {
    final titleCtrl = TextEditingController();
    final bodyCtrl = TextEditingController();
    String audience = 'All Families';

    showDialog<void>(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setState) => AlertDialog(
          title: const Text('Publish Campus Notice'),
          content: SizedBox(
            width: 460,
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                TextField(controller: titleCtrl, decoration: const InputDecoration(labelText: 'Notice Title')),
                const SizedBox(height: 12),
                DropdownButtonFormField<String>(
                  initialValue: audience,
                  decoration: const InputDecoration(labelText: 'Target Audience'),
                  items: const ['All Families', 'Faculty & Staff', 'Students Only', 'Grade 7 Families', 'Hostel Residents']
                      .map((s) => DropdownMenuItem(value: s, child: Text(s)))
                      .toList(),
                  onChanged: (v) {
                    if (v != null) setState(() => audience = v);
                  },
                ),
                const SizedBox(height: 12),
                TextField(
                  controller: bodyCtrl,
                  maxLines: 3,
                  decoration: const InputDecoration(labelText: 'Message Body'),
                ),
              ],
            ),
          ),
          actions: [
            TextButton(onPressed: () => Navigator.of(ctx).pop(), child: const Text('Cancel')),
            FilledButton(
              onPressed: () {
                if (titleCtrl.text.trim().isEmpty || bodyCtrl.text.trim().isEmpty) return;
                ctrl.publishNotice(titleCtrl.text.trim(), audience, bodyCtrl.text.trim());
                Navigator.of(ctx).pop();
                ScaffoldMessenger.of(context).showSnackBar(
                  const SnackBar(content: Text('Notice published to campus feed.')),
                );
              },
              child: const Text('Publish'),
            ),
          ],
        ),
      ),
    );
  }

  static void showQuickSearchDialog(
    BuildContext context,
    SchoolController ctrl,
    ValueChanged<String> onNavigate,
  ) {
    final searchCtrl = TextEditingController();
    showDialog<void>(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setState) {
          final q = searchCtrl.text.trim().toLowerCase();
          final matchedStudents = ctrl.campusStudents
              .where((s) => q.isEmpty || s.name.toLowerCase().contains(q) || s.admissionNo.toLowerCase().contains(q))
              .take(4)
              .toList();
          final matchedStaff = ctrl.campusStaff
              .where((s) => q.isEmpty || s.name.toLowerCase().contains(q) || s.department.toLowerCase().contains(q))
              .take(3)
              .toList();
          final matchedSchemas = ctrl.schemas
              .where((s) =>
                  q.isNotEmpty &&
                  (s.name.toLowerCase().contains(q) ||
                      s.title.toLowerCase().contains(q) ||
                      s.tables.any((t) => t.toLowerCase().contains(q))))
              .take(4)
              .toList();

          return AlertDialog(
            title: const Text('Quick Search Across Campus'),
            content: SizedBox(
              width: 520,
              child: SingleChildScrollView(
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    TextField(
                      controller: searchCtrl,
                      autofocus: true,
                      onChanged: (_) => setState(() {}),
                      decoration: const InputDecoration(
                        hintText: 'Search students, staff, or SQL schemas/tables...',
                        prefixIcon: Icon(Icons.search),
                      ),
                    ),
                    const SizedBox(height: 14),
                    Text('STUDENTS', style: Theme.of(ctx).textTheme.labelSmall?.copyWith(fontWeight: FontWeight.w700)),
                    ...matchedStudents.map(
                      (s) => ListTile(
                        dense: true,
                        contentPadding: EdgeInsets.zero,
                        leading: const Icon(Icons.person_outline, size: 18),
                        title: Text(s.name),
                        subtitle: Text('\${s.admissionNo} · \${s.gradeOrProgram}'),
                        onTap: () {
                          Navigator.of(ctx).pop();
                          showStudentProfile(context, ctrl, s);
                        },
                      ),
                    ),
                    const Divider(height: 16),
                    Text('FACULTY & STAFF', style: Theme.of(ctx).textTheme.labelSmall?.copyWith(fontWeight: FontWeight.w700)),
                    ...matchedStaff.map(
                      (s) => ListTile(
                        dense: true,
                        contentPadding: EdgeInsets.zero,
                        leading: const Icon(Icons.badge_outlined, size: 18),
                        title: Text(s.name),
                        subtitle: Text('\${s.designation} · \${s.department}'),
                        onTap: () {
                          Navigator.of(ctx).pop();
                          onNavigate('/hr');
                        },
                      ),
                    ),
                    if (matchedSchemas.isNotEmpty) ...[
                      const Divider(height: 16),
                      Text('DATABASE SCHEMAS', style: Theme.of(ctx).textTheme.labelSmall?.copyWith(fontWeight: FontWeight.w700)),
                      ...matchedSchemas.map(
                        (sc) => ListTile(
                          dense: true,
                          contentPadding: EdgeInsets.zero,
                          leading: const Icon(Icons.storage_outlined, size: 18),
                          title: Text('\${sc.name} — \${sc.title}'),
                          subtitle: Text('\${sc.tables.length} tables · \${sc.group}'),
                          onTap: () {
                            Navigator.of(ctx).pop();
                            onNavigate('/schema');
                          },
                        ),
                      ),
                    ],
                  ],
                ),
              ),
            ),
            actions: [
              TextButton(onPressed: () => Navigator.of(ctx).pop(), child: const Text('Close')),
            ],
          );
        },
      ),
    );
  }

  static void showNotificationsDialog(
    BuildContext context,
    SchoolController ctrl,
    ValueChanged<String> onNavigate,
  ) {
    showDialog<void>(
      context: context,
      builder: (ctx) {
        final items = ctrl.campusNotifications;
        return AlertDialog(
          title: Row(
            children: [
              const Expanded(child: Text('Notifications')),
              if (ctrl.unreadNotificationCount > 0)
                TextButton(
                  onPressed: () {
                    ctrl.markAllNotificationsRead();
                    Navigator.of(ctx).pop();
                  },
                  child: const Text('Mark all read'),
                ),
            ],
          ),
          content: SizedBox(
            width: 460,
            child: items.isEmpty
                ? const Padding(
                    padding: EdgeInsets.all(16),
                    child: Text('All caught up! No notifications for this campus.'),
                  )
                : SingleChildScrollView(
                    child: Column(
                      mainAxisSize: MainAxisSize.min,
                      children: items.map((n) {
                        return ListTile(
                          contentPadding: EdgeInsets.zero,
                          leading: Icon(
                            n.read ? Icons.notifications_none : Icons.notifications_active,
                            color: n.read
                                ? Theme.of(ctx).colorScheme.onSurface.withValues(alpha: 0.45)
                                : Theme.of(ctx).colorScheme.primary,
                          ),
                          title: Text(
                            n.title,
                            style: TextStyle(fontWeight: n.read ? FontWeight.w500 : FontWeight.w700, fontSize: 13),
                          ),
                          subtitle: Text('\${n.body} · \${n.time}', style: const TextStyle(fontSize: 12)),
                          onTap: () {
                            Navigator.of(ctx).pop();
                            onNavigate(n.route);
                          },
                        );
                      }).toList(),
                    ),
                  ),
          ),
          actions: [
            TextButton(onPressed: () => Navigator.of(ctx).pop(), child: const Text('Close')),
          ],
        );
      },
    );
  }

  static Widget _detailChip(BuildContext context, String label, String value) {
    final theme = Theme.of(context);
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
      decoration: BoxDecoration(
        color: theme.colorScheme.onSurface.withValues(alpha: 0.04),
        borderRadius: BorderRadius.circular(6),
        border: Border.all(color: theme.dividerColor),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            label.toUpperCase(),
            style: theme.textTheme.labelSmall?.copyWith(
              fontSize: 10,
              color: theme.colorScheme.onSurface.withValues(alpha: 0.6),
            ),
          ),
          Text(
            value,
            style: theme.textTheme.bodySmall?.copyWith(fontWeight: FontWeight.w700),
          ),
        ],
      ),
    );
  }

  static Widget _kvRow(BuildContext context, String k, String v) {
    final theme = Theme.of(context);
    return Padding(
      padding: const EdgeInsets.only(bottom: 6),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          SizedBox(
            width: 145,
            child: Text(
              k,
              style: theme.textTheme.bodySmall?.copyWith(
                color: theme.colorScheme.onSurface.withValues(alpha: 0.62),
              ),
            ),
          ),
          Expanded(
            child: Text(
              v,
              style: theme.textTheme.bodySmall?.copyWith(fontWeight: FontWeight.w600),
            ),
          ),
        ],
      ),
    );
  }
}
`);

  add('lib/widgets/adaptive_school_shell.dart', 'Widgets', 'dart', 'Multi-channel adaptive shell with grouped role-aware sidebar, rail, bottom nav, search, notifications & switchers', `
import 'package:flutter/material.dart';
import '../models/school_models.dart';
import '../platform/channel_info.dart';
import '../routing/app_router.dart';
import '../state/school_controller.dart';
import 'action_dialogs.dart';

class AdaptiveSchoolShell extends StatelessWidget {
  const AdaptiveSchoolShell({
    super.key,
    required this.controller,
    required this.currentRoute,
    required this.onSelectRoute,
    required this.body,
    this.onSignOut,
  });

  final SchoolController controller;
  final String currentRoute;
  final ValueChanged<String> onSelectRoute;
  final Widget body;
  final VoidCallback? onSignOut;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final width = MediaQuery.sizeOf(context).width;
    final isDesktop = width >= 1040;
    final isTablet = width >= 720 && width < 1040;
    final visibleRoutes = AppRouter.routesForPersona(controller.activePersona.name);
    final current = AppRouter.byPath(currentRoute);

    final topActions = <Widget>[
      IconButton(
        tooltip: 'Quick Search',
        icon: const Icon(Icons.search),
        onPressed: () => ActionDialogs.showQuickSearchDialog(context, controller, onSelectRoute),
      ),
      Stack(
        alignment: Alignment.center,
        children: [
          IconButton(
            tooltip: 'Notifications',
            icon: const Icon(Icons.notifications_outlined),
            onPressed: () => ActionDialogs.showNotificationsDialog(context, controller, onSelectRoute),
          ),
          if (controller.unreadNotificationCount > 0)
            Positioned(
              right: 8,
              top: 8,
              child: Container(
                padding: const EdgeInsets.symmetric(horizontal: 5, vertical: 1),
                decoration: BoxDecoration(
                  color: const Color(0xFFB4232C),
                  borderRadius: BorderRadius.circular(10),
                ),
                child: Text(
                  '\${controller.unreadNotificationCount}',
                  style: const TextStyle(color: Colors.white, fontSize: 10, fontWeight: FontWeight.w700),
                ),
              ),
            ),
        ],
      ),
      if (width >= 600) ...[
        const SizedBox(width: 4),
        _campusDropdown(context, theme),
        const SizedBox(width: 8),
        _personaDropdown(context, theme),
      ],
      IconButton(
        tooltip: 'Toggle Theme',
        icon: Icon(controller.themeMode == ThemeMode.dark ? Icons.light_mode_outlined : Icons.dark_mode_outlined),
        onPressed: controller.toggleTheme,
      ),
      if (onSignOut != null)
        IconButton(
          tooltip: 'Sign Out',
          icon: const Icon(Icons.logout_rounded, size: 19),
          onPressed: onSignOut,
        ),
      const SizedBox(width: 6),
    ];

    if (isDesktop) {
      return Scaffold(
        body: Row(
          children: [
            Container(
              width: 248,
              decoration: BoxDecoration(
                color: theme.colorScheme.surface,
                border: Border(right: BorderSide(color: theme.dividerColor)),
              ),
              child: Column(
                children: [
                  _brandHeader(theme),
                  const Divider(height: 1),
                  Expanded(child: _groupedNavList(context, visibleRoutes)),
                  const Divider(height: 1),
                  _personaFooter(theme),
                ],
              ),
            ),
            Expanded(
              child: Column(
                children: [
                  Container(
                    height: 60,
                    padding: const EdgeInsets.symmetric(horizontal: 20),
                    decoration: BoxDecoration(
                      color: theme.colorScheme.surface,
                      border: Border(bottom: BorderSide(color: theme.dividerColor)),
                    ),
                    child: Row(
                      children: [
                        Expanded(
                          child: Column(
                            mainAxisAlignment: MainAxisAlignment.center,
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                current.title,
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: theme.textTheme.titleMedium?.copyWith(fontWeight: FontWeight.w700),
                              ),
                              Text(
                                '\${controller.activeCampus.name} · \${controller.activeCampus.academicYear} · \${ChannelInfo.label}',
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: theme.textTheme.bodySmall?.copyWith(
                                  fontSize: 11,
                                  color: theme.colorScheme.onSurface.withValues(alpha: 0.6),
                                ),
                              ),
                            ],
                          ),
                        ),
                        ...topActions,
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

    if (isTablet) {
      final railItems = visibleRoutes.take(8).toList();
      final selIdx = railItems.indexWhere((r) => r.path == currentRoute);
      return Scaffold(
        appBar: AppBar(
          title: Text(current.title, style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 16)),
          actions: topActions,
          bottom: PreferredSize(
            preferredSize: const Size.fromHeight(1),
            child: Divider(height: 1, color: theme.dividerColor),
          ),
        ),
        drawer: Drawer(
          child: SafeArea(
            child: Column(
              children: [
                _brandHeader(theme),
                const Divider(height: 1),
                Expanded(child: _groupedNavList(context, visibleRoutes, closeDrawer: true)),
                const Divider(height: 1),
                _personaFooter(theme),
              ],
            ),
          ),
        ),
        body: Row(
          children: [
            NavigationRail(
              selectedIndex: selIdx >= 0 ? selIdx : 0,
              labelType: NavigationRailLabelType.all,
              onDestinationSelected: (idx) => onSelectRoute(railItems[idx].path),
              destinations: railItems
                  .map(
                    (r) => NavigationRailDestination(
                      icon: Icon(r.icon),
                      label: Text(r.shortLabel, style: const TextStyle(fontSize: 11)),
                    ),
                  )
                  .toList(),
            ),
            const VerticalDivider(width: 1),
            Expanded(child: body),
          ],
        ),
      );
    }

    final mobileTabs = <SchoolRouteMeta>[
      AppRouter.byPath('/dashboard'),
      AppRouter.byPath(visibleRoutes.any((r) => r.path == '/students') ? '/students' : '/timetable'),
      AppRouter.byPath('/attendance'),
      AppRouter.byPath(visibleRoutes.any((r) => r.path == '/finance') ? '/finance' : '/exams'),
      AppRouter.byPath('/canteen'),
    ];
    final tabIdx = mobileTabs.indexWhere((r) => r.path == currentRoute);

    return Scaffold(
      appBar: AppBar(
        title: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(current.title, style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 16)),
            Text(
              '\${controller.activeCampus.code} · \${controller.activePersonaLabel}',
              style: theme.textTheme.labelSmall?.copyWith(
                color: theme.colorScheme.onSurface.withValues(alpha: 0.62),
              ),
            ),
          ],
        ),
        actions: topActions,
        bottom: PreferredSize(
          preferredSize: const Size.fromHeight(1),
          child: Divider(height: 1, color: theme.dividerColor),
        ),
      ),
      drawer: Drawer(
        child: SafeArea(
          child: Column(
            children: [
              _brandHeader(theme),
              Padding(
                padding: const EdgeInsets.fromLTRB(14, 8, 14, 10),
                child: Column(
                  children: [
                    _campusDropdown(context, theme, fullWidth: true),
                    const SizedBox(height: 8),
                    _personaDropdown(context, theme, fullWidth: true),
                  ],
                ),
              ),
              const Divider(height: 1),
              Expanded(child: _groupedNavList(context, visibleRoutes, closeDrawer: true)),
              const Divider(height: 1),
              _personaFooter(theme),
            ],
          ),
        ),
      ),
      body: body,
      bottomNavigationBar: NavigationBar(
        selectedIndex: tabIdx >= 0 ? tabIdx : 0,
        onDestinationSelected: (idx) => onSelectRoute(mobileTabs[idx].path),
        destinations: mobileTabs
            .map(
              (r) => NavigationDestination(
                icon: Icon(r.icon),
                label: r.shortLabel,
              ),
            )
            .toList(),
      ),
    );
  }

  Widget _brandHeader(ThemeData theme) {
    return Container(
      height: 60,
      padding: const EdgeInsets.symmetric(horizontal: 16),
      alignment: Alignment.centerLeft,
      child: Row(
        children: [
          Container(
            width: 30,
            height: 30,
            decoration: BoxDecoration(
              color: theme.colorScheme.primary,
              borderRadius: BorderRadius.circular(6),
            ),
            child: const Icon(Icons.school_rounded, color: Colors.white, size: 18),
          ),
          const SizedBox(width: 10),
          Expanded(
            child: Column(
              mainAxisAlignment: MainAxisAlignment.center,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  'CampusGrid',
                  style: theme.textTheme.titleSmall?.copyWith(fontWeight: FontWeight.w800),
                ),
                Text(
                  'School SaaS · \${controller.activeCampus.type.toUpperCase()}',
                  style: theme.textTheme.labelSmall?.copyWith(
                    fontSize: 10,
                    color: theme.colorScheme.onSurface.withValues(alpha: 0.6),
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _groupedNavList(
    BuildContext context,
    List<SchoolRouteMeta> visibleRoutes, {
    bool closeDrawer = false,
  }) {
    final theme = Theme.of(context);
    final groups = AppRouter.groupOrder;

    return ListView(
      padding: const EdgeInsets.symmetric(vertical: 8, horizontal: 10),
      children: [
        for (final grp in groups) ...[
          if (visibleRoutes.any((r) => r.group == grp)) ...[
            Padding(
              padding: const EdgeInsets.fromLTRB(10, 12, 10, 4),
              child: Text(
                grp.toUpperCase(),
                style: theme.textTheme.labelSmall?.copyWith(
                  fontSize: 10,
                  fontWeight: FontWeight.w700,
                  letterSpacing: 0.7,
                  color: theme.colorScheme.onSurface.withValues(alpha: 0.5),
                ),
              ),
            ),
            ...visibleRoutes.where((r) => r.group == grp).map((r) {
              final selected = r.path == currentRoute;
              final badge = r.path == '/schema'
                  ? '\${controller.totalTables}'
                  : (r.badge != null ? r.badge! : null);
              return Padding(
                padding: const EdgeInsets.only(bottom: 2),
                child: ListTile(
                  dense: true,
                  visualDensity: const VisualDensity(vertical: -2),
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(6)),
                  selected: selected,
                  selectedTileColor: theme.colorScheme.primary.withValues(alpha: 0.1),
                  leading: Icon(
                    r.icon,
                    size: 18,
                    color: selected
                        ? theme.colorScheme.primary
                        : theme.colorScheme.onSurface.withValues(alpha: 0.68),
                  ),
                  title: Text(
                    r.title,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: TextStyle(
                      fontSize: 13,
                      fontWeight: selected ? FontWeight.w700 : FontWeight.w500,
                      color: selected ? theme.colorScheme.primary : theme.colorScheme.onSurface,
                    ),
                  ),
                  trailing: badge != null
                      ? Text(
                          badge,
                          style: theme.textTheme.labelSmall?.copyWith(
                            fontFeatures: const [FontFeature.tabularFigures()],
                            color: theme.colorScheme.onSurface.withValues(alpha: 0.55),
                          ),
                        )
                      : null,
                  onTap: () {
                    if (closeDrawer) Navigator.of(context).pop();
                    onSelectRoute(r.path);
                  },
                ),
              );
            }),
          ],
        ],
      ],
    );
  }

  Widget _campusDropdown(BuildContext context, ThemeData theme, {bool fullWidth = false}) {
    return Container(
      width: fullWidth ? double.infinity : null,
      padding: const EdgeInsets.symmetric(horizontal: 10),
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(6),
        border: Border.all(color: theme.dividerColor),
      ),
      child: DropdownButtonHideUnderline(
        child: DropdownButton<String>(
          value: controller.activeCampusId,
          isDense: true,
          isExpanded: fullWidth,
          icon: const Icon(Icons.unfold_more, size: 16),
          style: theme.textTheme.bodySmall?.copyWith(fontWeight: FontWeight.w600),
          items: controller.campuses
              .map(
                (c) => DropdownMenuItem(
                  value: c.id,
                  child: Text('\${c.code} · \${c.name}', overflow: TextOverflow.ellipsis),
                ),
              )
              .toList(),
          onChanged: (v) {
            if (v != null) controller.setCampus(v);
          },
        ),
      ),
    );
  }

  Widget _personaDropdown(BuildContext context, ThemeData theme, {bool fullWidth = false}) {
    return Container(
      width: fullWidth ? double.infinity : null,
      padding: const EdgeInsets.symmetric(horizontal: 10),
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(6),
        border: Border.all(color: theme.dividerColor),
      ),
      child: DropdownButtonHideUnderline(
        child: DropdownButton<CampusPersona>(
          value: controller.activePersona,
          isDense: true,
          isExpanded: fullWidth,
          icon: const Icon(Icons.unfold_more, size: 16),
          style: theme.textTheme.bodySmall?.copyWith(fontWeight: FontWeight.w600),
          items: const [
            DropdownMenuItem(value: CampusPersona.staff, child: Text('Role: Staff / Admin')),
            DropdownMenuItem(value: CampusPersona.teacher, child: Text('Role: Teacher')),
            DropdownMenuItem(value: CampusPersona.parent, child: Text('Role: Parent / Guardian')),
            DropdownMenuItem(value: CampusPersona.student, child: Text('Role: Student')),
          ],
          onChanged: (v) {
            if (v != null) controller.setPersona(v);
          },
        ),
      ),
    );
  }

  Widget _personaFooter(ThemeData theme) {
    final p = controller.currentPersonaProfile;
    return Padding(
      padding: const EdgeInsets.all(12),
      child: Row(
        children: [
          CircleAvatar(
            radius: 16,
            backgroundColor: theme.colorScheme.primary.withValues(alpha: 0.14),
            child: Text(
              p.name.isNotEmpty ? p.name[0] : 'U',
              style: TextStyle(color: theme.colorScheme.primary, fontWeight: FontWeight.w700, fontSize: 13),
            ),
          ),
          const SizedBox(width: 10),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  p.name,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: theme.textTheme.bodySmall?.copyWith(fontWeight: FontWeight.w700),
                ),
                Text(
                  p.title,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: theme.textTheme.labelSmall?.copyWith(
                    fontSize: 11,
                    color: theme.colorScheme.onSurface.withValues(alpha: 0.6),
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}
`);

  add('lib/widgets/splash_screen.dart', 'Widgets', 'dart', 'Animated CampusGrid splash screen respecting light/dark theme and waiting for seed hydration', `
import 'dart:async';
import 'package:flutter/material.dart';
import '../theme/campus_theme.dart';

class CampusSplashGate extends StatefulWidget {
  const CampusSplashGate({
    super.key,
    required this.ready,
    required this.child,
    this.minDuration = const Duration(milliseconds: 1400),
  });

  final bool ready;
  final Widget child;
  final Duration minDuration;

  @override
  State<CampusSplashGate> createState() => _CampusSplashGateState();
}

class _CampusSplashGateState extends State<CampusSplashGate> with SingleTickerProviderStateMixin {
  late final AnimationController _anim;
  late final Animation<double> _fade;
  late final Animation<double> _scale;
  Timer? _timer;
  bool _minElapsed = false;

  @override
  void initState() {
    super.initState();
    _anim = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 760),
    )..forward();
    _fade = CurvedAnimation(parent: _anim, curve: Curves.easeOutCubic);
    _scale = Tween<double>(begin: 0.90, end: 1.0).animate(
      CurvedAnimation(parent: _anim, curve: Curves.easeOutBack),
    );
    _timer = Timer(widget.minDuration, () {
      if (mounted) setState(() => _minElapsed = true);
    });
  }

  @override
  void dispose() {
    _timer?.cancel();
    _anim.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final bg = isDark ? CampusPalette.canvasDark : CampusPalette.canvasLight;
    final surface = isDark ? CampusPalette.surfaceDark : CampusPalette.surfaceLight;
    final border = isDark ? CampusPalette.borderDark : CampusPalette.borderLight;
    final accent = isDark ? CampusPalette.accentDark : CampusPalette.accentLight;
    final ink = isDark ? CampusPalette.inkDark : CampusPalette.inkLight;
    final muted = isDark ? CampusPalette.mutedDark : CampusPalette.mutedLight;
    final showSplash = !(_minElapsed && widget.ready);

    return AnimatedSwitcher(
      duration: const Duration(milliseconds: 420),
      switchInCurve: Curves.easeOut,
      switchOutCurve: Curves.easeIn,
      child: showSplash
          ? Scaffold(
              key: const ValueKey('campusgrid_splash'),
              backgroundColor: bg,
              body: SafeArea(
                child: Center(
                  child: FadeTransition(
                    opacity: _fade,
                    child: ScaleTransition(
                      scale: _scale,
                      child: ConstrainedBox(
                        constraints: const BoxConstraints(maxWidth: 360),
                        child: Padding(
                          padding: const EdgeInsets.symmetric(horizontal: 28),
                          child: Column(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              Container(
                                width: 68,
                                height: 68,
                                decoration: BoxDecoration(
                                  color: surface,
                                  borderRadius: BorderRadius.circular(18),
                                  border: Border.all(color: accent.withValues(alpha: 0.35), width: 1.5),
                                  boxShadow: [
                                    BoxShadow(
                                      color: accent.withValues(alpha: isDark ? 0.18 : 0.10),
                                      blurRadius: 24,
                                      offset: const Offset(0, 10),
                                    ),
                                  ],
                                ),
                                child: Center(
                                  child: Icon(Icons.school_outlined, size: 34, color: accent),
                                ),
                              ),
                              const SizedBox(height: 22),
                              Text(
                                'CampusGrid',
                                textAlign: TextAlign.center,
                                style: TextStyle(
                                  fontSize: 24,
                                  fontWeight: FontWeight.w800,
                                  letterSpacing: 0.4,
                                  color: ink,
                                ),
                              ),
                              const SizedBox(height: 6),
                              Text(
                                'Multi-Campus School Operations & SIS',
                                textAlign: TextAlign.center,
                                style: TextStyle(fontSize: 12.5, color: muted, height: 1.4),
                              ),
                              const SizedBox(height: 28),
                              ClipRRect(
                                borderRadius: BorderRadius.circular(4),
                                child: SizedBox(
                                  width: 168,
                                  height: 3,
                                  child: LinearProgressIndicator(
                                    backgroundColor: border,
                                    valueColor: AlwaysStoppedAnimation<Color>(accent),
                                  ),
                                ),
                              ),
                              const SizedBox(height: 12),
                              Text(
                                widget.ready ? 'Opening campus workspace...' : 'Loading CampusGrid data...',
                                style: TextStyle(fontSize: 11.5, color: muted, letterSpacing: 0.2),
                              ),
                            ],
                          ),
                        ),
                      ),
                    ),
                  ),
                ),
              ),
            )
          : KeyedSubtree(
              key: const ValueKey('campusgrid_app'),
              child: widget.child,
            ),
    );
  }
}
`);
}
