/* Auric Athletics Flutter reusable widgets, custom painters, dialogs & adaptive shell. */
export function addAuricWidgets(add) {
  add('lib/widgets/gold_widgets.dart', 'widgets', 'dart', 'Luxury obsidian & champagne-gold bespoke widgets: monogram crest, chronograph rings, HIIT dial, macro donut, trend curve, photo hero & responsive data view', `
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

/// Clean unboxed editorial status text without decorative pulsing dots.
class AuricStatusLabel extends StatelessWidget {
  const AuricStatusLabel({super.key, required this.label, this.tone = AuricTone.muted});
  final String label;
  final AuricTone tone;

  @override
  Widget build(BuildContext context) {
    final c = auricToneColor(tone);
    return Text(
      label,
      maxLines: 1,
      overflow: TextOverflow.ellipsis,
      style: TextStyle(fontSize: 12, fontWeight: FontWeight.w600, color: c, letterSpacing: 0.15),
    );
  }
}

/// Bespoke geometric champagne-gold crest mark replacing generic stock icons.
class AuricMonogramLogo extends StatelessWidget {
  const AuricMonogramLogo({super.key, this.size = 34});
  final double size;

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      width: size,
      height: size,
      child: CustomPaint(painter: _MonogramPainter()),
    );
  }
}

class _MonogramPainter extends CustomPainter {
  @override
  void paint(Canvas canvas, Size size) {
    final w = size.width;
    final h = size.height;
    final rect = Rect.fromLTWH(0, 0, w, h);
    final bgPaint = Paint()
      ..shader = const LinearGradient(
        begin: Alignment.topLeft,
        end: Alignment.bottomRight,
        colors: [Color(0xFF1F1A11), Color(0xFF0B0B0E)],
      ).createShader(rect);
    final rrect = RRect.fromRectAndRadius(rect, Radius.circular(w * 0.24));
    canvas.drawRRect(rrect, bgPaint);

    final rimPaint = Paint()
      ..shader = const LinearGradient(
        begin: Alignment.topLeft,
        end: Alignment.bottomRight,
        colors: [AuricColors.goldBright, AuricColors.goldDeep],
      ).createShader(rect)
      ..style = PaintingStyle.stroke
      ..strokeWidth = 1.4;
    canvas.drawRRect(rrect.deflate(0.8), rimPaint);

    final goldStroke = Paint()
      ..shader = const LinearGradient(
        begin: Alignment.topCenter,
        end: Alignment.bottomCenter,
        colors: [AuricColors.goldBright, AuricColors.gold, AuricColors.goldDeep],
      ).createShader(rect)
      ..style = PaintingStyle.stroke
      ..strokeWidth = w * 0.085
      ..strokeCap = StrokeCap.round
      ..strokeJoin = StrokeJoin.round;

    final apex = Offset(w * 0.5, h * 0.22);
    final leftBase = Offset(w * 0.26, h * 0.78);
    final rightBase = Offset(w * 0.74, h * 0.78);
    final path = Path()
      ..moveTo(leftBase.dx, leftBase.dy)
      ..lineTo(apex.dx, apex.dy)
      ..lineTo(rightBase.dx, rightBase.dy);
    canvas.drawPath(path, goldStroke);

    final barPaint = Paint()
      ..color = AuricColors.goldInk
      ..style = PaintingStyle.stroke
      ..strokeWidth = w * 0.06
      ..strokeCap = StrokeCap.round;
    canvas.drawLine(Offset(w * 0.37, h * 0.60), Offset(w * 0.63, h * 0.60), barPaint);
  }

  @override
  bool shouldRepaint(covariant CustomPainter oldDelegate) => false;
}

/// Editorial single-elevation obsidian container with optional top champagne sheen.
class AuricSurfaceCard extends StatelessWidget {
  const AuricSurfaceCard({
    super.key,
    required this.child,
    this.padding = const EdgeInsets.all(20),
    this.goldAccent = false,
  });

  final Widget child;
  final EdgeInsetsGeometry padding;
  final bool goldAccent;

  @override
  Widget build(BuildContext context) {
    return Container(
      decoration: BoxDecoration(
        gradient: goldAccent ? AuricGradients.goldTintedCard : AuricGradients.obsidianCard,
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: goldAccent ? AuricColors.goldBorder : AuricColors.border),
      ),
      child: Stack(
        children: [
          if (goldAccent)
            Positioned(
              left: 22,
              right: 22,
              top: 0,
              child: Container(
                height: 1.5,
                decoration: const BoxDecoration(gradient: AuricGradients.goldSheen),
              ),
            ),
          Padding(padding: padding, child: child),
        ],
      ),
    );
  }
}

/// Clean editorial section header with trailing action and champagne hairline divider.
class AuricSectionHeader extends StatelessWidget {
  const AuricSectionHeader({
    super.key,
    required this.title,
    this.subtitle = '',
    this.trailing,
  });

  final String title;
  final String subtitle;
  final Widget? trailing;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Wrap(
          spacing: 12,
          runSpacing: 10,
          alignment: WrapAlignment.spaceBetween,
          crossAxisAlignment: WrapCrossAlignment.end,
          children: [
            ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 680),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    title,
                    style: const TextStyle(
                      fontSize: 27,
                      fontWeight: FontWeight.w700,
                      letterSpacing: -0.55,
                      height: 1.12,
                      color: AuricColors.ink,
                    ),
                  ),
                  if (subtitle.isNotEmpty) ...[
                    const SizedBox(height: 5),
                    Text(
                      subtitle,
                      style: const TextStyle(fontSize: 13.5, color: AuricColors.inkSecondary, height: 1.45),
                    ),
                  ],
                ],
              ),
            ),
            if (trailing != null) trailing!,
          ],
        ),
        const SizedBox(height: 14),
        Container(
          height: 1,
          decoration: const BoxDecoration(
            gradient: LinearGradient(
              colors: [AuricColors.goldBorder, AuricColors.borderSubtle, Colors.transparent],
            ),
          ),
        ),
      ],
    );
  }
}

/// Sleek underline filter tabs replacing boxy chip rows.
class AuricUnderlineTabs extends StatelessWidget {
  const AuricUnderlineTabs({
    super.key,
    required this.items,
    required this.selected,
    required this.onSelected,
    this.labelBuilder,
  });

  final List<String> items;
  final String selected;
  final ValueChanged<String> onSelected;
  final String Function(String key)? labelBuilder;

  @override
  Widget build(BuildContext context) {
    return Container(
      decoration: const BoxDecoration(
        border: Border(bottom: BorderSide(color: AuricColors.borderSubtle)),
      ),
      child: SingleChildScrollView(
        scrollDirection: Axis.horizontal,
        child: Row(
          children: items.map((item) {
            final active = item == selected;
            final label = labelBuilder != null ? labelBuilder!(item) : item;
            return InkWell(
              onTap: () => onSelected(item),
              child: AnimatedContainer(
                duration: const Duration(milliseconds: 160),
                padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 11),
                decoration: BoxDecoration(
                  border: Border(
                    bottom: BorderSide(
                      color: active ? AuricColors.gold : Colors.transparent,
                      width: 2,
                    ),
                  ),
                ),
                child: Text(
                  label,
                  style: TextStyle(
                    fontSize: 13,
                    fontWeight: active ? FontWeight.w700 : FontWeight.w500,
                    color: active ? AuricColors.goldInk : AuricColors.inkSecondary,
                    letterSpacing: 0.1,
                  ),
                ),
              ),
            );
          }).toList(),
        ),
      ),
    );
  }
}

class AuricKpiItem {
  const AuricKpiItem({
    required this.label,
    required this.value,
    this.sub = '',
    this.highlightGold = false,
    this.trend = const [],
  });
  final String label;
  final String value;
  final String sub;
  final bool highlightGold;
  final List<double> trend;
}

class AuricKpiStrip extends StatelessWidget {
  const AuricKpiStrip({super.key, required this.items});
  final List<AuricKpiItem> items;

  @override
  Widget build(BuildContext context) {
    return LayoutBuilder(
      builder: (context, constraints) {
        final cols = constraints.maxWidth >= 900 ? items.length.clamp(2, 4).toInt() : (constraints.maxWidth >= 460 ? 2 : 1);
        final w = (constraints.maxWidth - (cols - 1) * 14) / cols;
        return Wrap(
          spacing: 14,
          runSpacing: 14,
          children: items.map((it) {
            return SizedBox(
              width: w,
              child: AuricSurfaceCard(
                goldAccent: it.highlightGold,
                padding: const EdgeInsets.fromLTRB(18, 16, 18, 16),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Flexible(
                          child: Text(
                            it.label,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: TextStyle(
                              fontSize: 12,
                              fontWeight: FontWeight.w600,
                              letterSpacing: 0.2,
                              color: it.highlightGold ? AuricColors.goldInk : AuricColors.inkMuted,
                            ),
                          ),
                        ),
                        if (it.trend.length >= 2)
                          SizedBox(
                            width: 56,
                            height: 22,
                            child: CustomPaint(
                              painter: _SparklinePainter(
                                values: it.trend,
                                color: it.highlightGold ? AuricColors.gold : AuricColors.inkSecondary,
                              ),
                            ),
                          ),
                      ],
                    ),
                    const SizedBox(height: 10),
                    Text(
                      it.value,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: TextStyle(
                        fontSize: 30,
                        fontWeight: FontWeight.w700,
                        letterSpacing: -0.7,
                        height: 1.05,
                        color: it.highlightGold ? AuricColors.goldBright : AuricColors.ink,
                        fontFeatures: const [FontFeature.tabularFigures()],
                      ),
                    ),
                    if (it.sub.isNotEmpty) ...[
                      const SizedBox(height: 6),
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
            );
          }).toList(),
        );
      },
    );
  }
}

class _SparklinePainter extends CustomPainter {
  _SparklinePainter({required this.values, required this.color});
  final List<double> values;
  final Color color;

  @override
  void paint(Canvas canvas, Size size) {
    if (values.length < 2) return;
    double minV = values.first;
    double maxV = values.first;
    for (final v in values) {
      if (v < minV) minV = v;
      if (v > maxV) maxV = v;
    }
    final span = (maxV - minV) == 0 ? 1.0 : (maxV - minV);
    final step = size.width / (values.length - 1);
    final line = Path();
    for (int i = 0; i < values.length; i++) {
      final x = i * step;
      final norm = (values[i] - minV) / span;
      final y = size.height - 2 - (norm * (size.height - 5));
      if (i == 0) {
        line.moveTo(x, y);
      } else {
        final px = (i - 1) * step;
        final pn = (values[i - 1] - minV) / span;
        final py = size.height - 2 - (pn * (size.height - 5));
        final mx = (px + x) / 2;
        line.cubicTo(mx, py, mx, y, x, y);
      }
    }
    final stroke = Paint()
      ..color = color
      ..style = PaintingStyle.stroke
      ..strokeWidth = 1.6
      ..strokeCap = StrokeCap.round;
    canvas.drawPath(line, stroke);

    final lastNorm = (values.last - minV) / span;
    final lastPt = Offset(size.width, size.height - 2 - (lastNorm * (size.height - 5)));
    canvas.drawCircle(lastPt, 2.3, Paint()..color = color);
  }

  @override
  bool shouldRepaint(covariant _SparklinePainter oldDelegate) =>
      oldDelegate.values != values || oldDelegate.color != color;
}

/// Swiss-watchmaker circular gauge ring with tick marks & champagne metallic arc.
class AuricProgressRing extends StatelessWidget {
  const AuricProgressRing({
    super.key,
    required this.label,
    required this.valueText,
    required this.targetText,
    required this.percent,
    this.size = 92,
  });

  final String label;
  final String valueText;
  final String targetText;
  final int percent;
  final double size;

  @override
  Widget build(BuildContext context) {
    final pct = percent.clamp(0, 100).toInt();
    final complete = pct >= 100;
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 14),
      decoration: BoxDecoration(
        color: AuricColors.surfaceAlt.withValues(alpha: 0.65),
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: complete ? AuricColors.goldBorder : AuricColors.borderSubtle),
      ),
      child: Column(
        children: [
          SizedBox(
            width: size,
            height: size,
            child: CustomPaint(
              painter: _RingPainter(
                progress: pct / 100.0,
                complete: complete,
              ),
              child: Center(
                child: Text(
                  '\$pct%',
                  style: TextStyle(
                    fontSize: size * 0.20,
                    fontWeight: FontWeight.w700,
                    letterSpacing: -0.3,
                    color: complete ? AuricColors.ok : AuricColors.goldBright,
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
  _RingPainter({required this.progress, required this.complete});
  final double progress;
  final bool complete;

  @override
  void paint(Canvas canvas, Size size) {
    final center = Offset(size.width / 2, size.height / 2);
    final outer = math.min(size.width, size.height) / 2;
    final radius = outer - 7;

    // Delicate 24-tick watchmaker dial marks
    final tickPaint = Paint()
      ..color = AuricColors.borderStrong.withValues(alpha: 0.7)
      ..strokeWidth = 1.0;
    for (int i = 0; i < 24; i++) {
      final a = (i / 24) * 2 * math.pi - math.pi / 2;
      final isMajor = i % 6 == 0;
      final r1 = outer - 1.5;
      final r2 = outer - (isMajor ? 5.5 : 3.5);
      canvas.drawLine(
        Offset(center.dx + math.cos(a) * r1, center.dy + math.sin(a) * r1),
        Offset(center.dx + math.cos(a) * r2, center.dy + math.sin(a) * r2),
        tickPaint,
      );
    }

    final track = Paint()
      ..color = const Color(0xFF1F1C17)
      ..style = PaintingStyle.stroke
      ..strokeWidth = 6.5;
    canvas.drawCircle(center, radius - 4, track);

    final p = progress.clamp(0.0, 1.0).toDouble();
    if (p <= 0) return;

    final arcRect = Rect.fromCircle(center: center, radius: radius - 4);
    final active = Paint()
      ..shader = SweepGradient(
        startAngle: -math.pi / 2,
        endAngle: 1.5 * math.pi,
        colors: complete
            ? const [Color(0xFF22C55E), AuricColors.ok]
            : const [AuricColors.goldDeep, AuricColors.gold, AuricColors.goldBright],
      ).createShader(arcRect)
      ..style = PaintingStyle.stroke
      ..strokeWidth = 6.5
      ..strokeCap = StrokeCap.round;

    final sweep = 2 * math.pi * p;
    canvas.drawArc(arcRect, -math.pi / 2, sweep, false, active);
  }

  @override
  bool shouldRepaint(covariant _RingPainter oldDelegate) =>
      oldDelegate.progress != progress || oldDelegate.complete != complete;
}

/// Bespoke circular chronograph dial for the live HIIT interval timer.
class AuricHiitDial extends StatelessWidget {
  const AuricHiitDial({
    super.key,
    required this.clockText,
    required this.phaseLabel,
    required this.progress,
    required this.accentColor,
    this.size = 176,
  });

  final String clockText;
  final String phaseLabel;
  final double progress;
  final Color accentColor;
  final double size;

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      width: size,
      height: size,
      child: CustomPaint(
        painter: _HiitDialPainter(progress: progress, accentColor: accentColor),
        child: Center(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Text(
                phaseLabel,
                style: TextStyle(
                  fontSize: 10.5,
                  fontWeight: FontWeight.w700,
                  letterSpacing: 1.6,
                  color: accentColor,
                ),
              ),
              const SizedBox(height: 4),
              Text(
                clockText,
                style: const TextStyle(
                  fontSize: 38,
                  fontWeight: FontWeight.w700,
                  letterSpacing: -1.0,
                  height: 1.0,
                  color: AuricColors.ink,
                  fontFeatures: [FontFeature.tabularFigures()],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _HiitDialPainter extends CustomPainter {
  _HiitDialPainter({required this.progress, required this.accentColor});
  final double progress;
  final Color accentColor;

  @override
  void paint(Canvas canvas, Size size) {
    final center = Offset(size.width / 2, size.height / 2);
    final outer = math.min(size.width, size.height) / 2;

    canvas.drawCircle(center, outer - 4, Paint()..color = const Color(0xAA0A0A0D));

    final tickPaint = Paint()
      ..color = AuricColors.borderStrong
      ..strokeWidth = 1.2;
    for (int i = 0; i < 60; i++) {
      final a = (i / 60) * 2 * math.pi - math.pi / 2;
      final major = i % 5 == 0;
      final r1 = outer - 8;
      final r2 = outer - (major ? 16 : 12);
      canvas.drawLine(
        Offset(center.dx + math.cos(a) * r1, center.dy + math.sin(a) * r1),
        Offset(center.dx + math.cos(a) * r2, center.dy + math.sin(a) * r2),
        tickPaint,
      );
    }

    final trackRadius = outer - 22;
    canvas.drawCircle(
      center,
      trackRadius,
      Paint()
        ..color = AuricColors.border
        ..style = PaintingStyle.stroke
        ..strokeWidth = 5.5,
    );

    final p = progress.clamp(0.0, 1.0).toDouble();
    if (p > 0) {
      final active = Paint()
        ..color = accentColor
        ..style = PaintingStyle.stroke
        ..strokeWidth = 5.5
        ..strokeCap = StrokeCap.round;
      canvas.drawArc(
        Rect.fromCircle(center: center, radius: trackRadius),
        -math.pi / 2,
        2 * math.pi * p,
        false,
        active,
      );
    }
  }

  @override
  bool shouldRepaint(covariant _HiitDialPainter oldDelegate) =>
      oldDelegate.progress != progress || oldDelegate.accentColor != accentColor;
}

/// Bespoke macro caloric split donut chart.
class AuricMacroDonutChart extends StatelessWidget {
  const AuricMacroDonutChart({
    super.key,
    required this.proteinG,
    required this.carbsG,
    required this.fatG,
    required this.calories,
    this.size = 156,
  });

  final double proteinG;
  final double carbsG;
  final double fatG;
  final int calories;
  final double size;

  @override
  Widget build(BuildContext context) {
    final pKcal = proteinG * 4;
    final cKcal = carbsG * 4;
    final fKcal = fatG * 9;
    final total = math.max(1.0, pKcal + cKcal + fKcal);

    return Column(
      mainAxisSize: MainAxisSize.min,
      children: [
        SizedBox(
          width: size,
          height: size,
          child: CustomPaint(
            painter: _MacroDonutPainter(
              pRatio: pKcal / total,
              cRatio: cKcal / total,
              fRatio: fKcal / total,
            ),
            child: Center(
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Text(
                    '\$calories',
                    style: const TextStyle(
                      fontSize: 24,
                      fontWeight: FontWeight.w700,
                      color: AuricColors.goldBright,
                      letterSpacing: -0.5,
                      fontFeatures: [FontFeature.tabularFigures()],
                    ),
                  ),
                  const Text('kcal logged', style: TextStyle(fontSize: 11, color: AuricColors.inkMuted)),
                ],
              ),
            ),
          ),
        ),
        const SizedBox(height: 14),
        Wrap(
          spacing: 14,
          runSpacing: 6,
          alignment: WrapAlignment.center,
          children: [
            _legend('Protein', '\${((pKcal / total) * 100).round()}%', AuricColors.gold),
            _legend('Carbs', '\${((cKcal / total) * 100).round()}%', AuricColors.info),
            _legend('Fat', '\${((fKcal / total) * 100).round()}%', const Color(0xFFA27F26)),
          ],
        ),
      ],
    );
  }

  Widget _legend(String label, String pct, Color color) => Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Container(width: 9, height: 3, decoration: BoxDecoration(color: color, borderRadius: BorderRadius.circular(2))),
          const SizedBox(width: 6),
          Text('\$label \$pct', style: const TextStyle(fontSize: 12, color: AuricColors.inkSecondary, fontFeatures: [FontFeature.tabularFigures()])),
        ],
      );
}

class _MacroDonutPainter extends CustomPainter {
  _MacroDonutPainter({required this.pRatio, required this.cRatio, required this.fRatio});
  final double pRatio;
  final double cRatio;
  final double fRatio;

  @override
  void paint(Canvas canvas, Size size) {
    final center = Offset(size.width / 2, size.height / 2);
    final radius = (math.min(size.width, size.height) / 2) - 10;
    final rect = Rect.fromCircle(center: center, radius: radius);
    const gap = 0.05;

    final track = Paint()
      ..color = AuricColors.border
      ..style = PaintingStyle.stroke
      ..strokeWidth = 13;
    canvas.drawCircle(center, radius, track);

    double start = -math.pi / 2;
    void seg(double ratio, Color c) {
      final sweep = math.max(0.0, (2 * math.pi * ratio) - gap);
      if (sweep <= 0.01) return;
      canvas.drawArc(
        rect,
        start,
        sweep,
        false,
        Paint()
          ..color = c
          ..style = PaintingStyle.stroke
          ..strokeWidth = 13
          ..strokeCap = StrokeCap.butt,
      );
      start += 2 * math.pi * ratio;
    }

    seg(pRatio, AuricColors.gold);
    seg(cRatio, AuricColors.info);
    seg(fRatio, const Color(0xFFA27F26));
  }

  @override
  bool shouldRepaint(covariant _MacroDonutPainter oldDelegate) =>
      oldDelegate.pRatio != pRatio || oldDelegate.cRatio != cRatio || oldDelegate.fRatio != fRatio;
}

/// Smooth Bezier area chart for biometric trends (HRV, weight, sleep).
class AuricTrendAreaChart extends StatelessWidget {
  const AuricTrendAreaChart({
    super.key,
    required this.labels,
    required this.values,
    this.unit = '',
    this.accentColor = AuricColors.gold,
    this.height = 165,
  });

  final List<String> labels;
  final List<double> values;
  final String unit;
  final Color accentColor;
  final double height;

  @override
  Widget build(BuildContext context) {
    if (values.isEmpty) {
      return SizedBox(
        height: height,
        child: const Center(child: Text('No biometric check-ins recorded yet.', style: TextStyle(color: AuricColors.inkMuted))),
      );
    }
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        SizedBox(
          height: height,
          child: CustomPaint(
            painter: _TrendAreaPainter(values: values, accentColor: accentColor),
          ),
        ),
        const SizedBox(height: 8),
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: List.generate(labels.length, (i) {
            return Text(
              '\${labels[i]}\\n\${values[i].toStringAsFixed(values[i] % 1 == 0 ? 0 : 1)}\$unit',
              textAlign: TextAlign.center,
              style: const TextStyle(fontSize: 10.5, color: AuricColors.inkMuted, height: 1.35, fontFeatures: [FontFeature.tabularFigures()]),
            );
          }),
        ),
      ],
    );
  }
}

class _TrendAreaPainter extends CustomPainter {
  _TrendAreaPainter({required this.values, required this.accentColor});
  final List<double> values;
  final Color accentColor;

  @override
  void paint(Canvas canvas, Size size) {
    final gridPaint = Paint()
      ..color = AuricColors.borderSubtle
      ..strokeWidth = 1;
    for (int g = 0; g < 4; g++) {
      final y = (size.height - 20) * (g / 3) + 10;
      canvas.drawLine(Offset(0, y), Offset(size.width, y), gridPaint);
    }

    if (values.length == 1) {
      final pt = Offset(size.width / 2, size.height / 2);
      canvas.drawCircle(pt, 5, Paint()..color = accentColor);
      return;
    }

    double minV = values.first;
    double maxV = values.first;
    for (final v in values) {
      if (v < minV) minV = v;
      if (v > maxV) maxV = v;
    }
    final pad = math.max(0.5, (maxV - minV) * 0.25);
    minV -= pad;
    maxV += pad;
    final span = math.max(0.01, maxV - minV);
    final step = size.width / (values.length - 1);

    final pts = List<Offset>.generate(values.length, (i) {
      final norm = (values[i] - minV) / span;
      return Offset(i * step, size.height - 14 - norm * (size.height - 28));
    });

    final line = Path()..moveTo(pts.first.dx, pts.first.dy);
    final fill = Path()
      ..moveTo(pts.first.dx, size.height - 10)
      ..lineTo(pts.first.dx, pts.first.dy);

    for (int i = 1; i < pts.length; i++) {
      final mx = (pts[i - 1].dx + pts[i].dx) / 2;
      line.cubicTo(mx, pts[i - 1].dy, mx, pts[i].dy, pts[i].dx, pts[i].dy);
      fill.cubicTo(mx, pts[i - 1].dy, mx, pts[i].dy, pts[i].dx, pts[i].dy);
    }
    fill.lineTo(pts.last.dx, size.height - 10);
    fill.close();

    canvas.drawPath(
      fill,
      Paint()
        ..shader = LinearGradient(
          begin: Alignment.topCenter,
          end: Alignment.bottomCenter,
          colors: [accentColor.withValues(alpha: 0.26), accentColor.withValues(alpha: 0.0)],
        ).createShader(Rect.fromLTWH(0, 0, size.width, size.height)),
    );

    canvas.drawPath(
      line,
      Paint()
        ..color = accentColor
        ..style = PaintingStyle.stroke
        ..strokeWidth = 2.2
        ..strokeCap = StrokeCap.round,
    );

    for (final pt in pts) {
      canvas.drawCircle(pt, 5, Paint()..color = AuricColors.surface);
      canvas.drawCircle(
        pt,
        3.6,
        Paint()
          ..color = accentColor
          ..style = PaintingStyle.stroke
          ..strokeWidth = 2,
      );
    }
  }

  @override
  bool shouldRepaint(covariant _TrendAreaPainter oldDelegate) =>
      oldDelegate.values != values || oldDelegate.accentColor != accentColor;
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
      height: 204,
      child: Stack(
        children: [
          Positioned.fill(
            bottom: 26,
            top: 22,
            child: Column(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: List.generate(
                3,
                (_) => Container(height: 1, color: AuricColors.borderSubtle),
              ),
            ),
          ),
          Row(
            crossAxisAlignment: CrossAxisAlignment.end,
            children: bars.map((b) {
              final isPeak = b.minutes == peak;
              final ratio = (b.minutes / peak).clamp(0.08, 1.0).toDouble();
              return Expanded(
                child: Tooltip(
                  message: '\${b.day}: \${b.label} — \${b.minutes} min (\${b.kcal} kcal)',
                  child: Padding(
                    padding: const EdgeInsets.symmetric(horizontal: 6),
                    child: Column(
                      mainAxisAlignment: MainAxisAlignment.end,
                      children: [
                        Text(
                          '\${b.minutes}m',
                          style: TextStyle(
                            fontSize: 10.5,
                            color: isPeak ? AuricColors.goldBright : AuricColors.inkMuted,
                            fontWeight: isPeak ? FontWeight.w700 : FontWeight.w500,
                            fontFeatures: const [FontFeature.tabularFigures()],
                          ),
                        ),
                        const SizedBox(height: 7),
                        Flexible(
                          child: FractionallySizedBox(
                            heightFactor: ratio,
                            widthFactor: 0.78,
                            child: Container(
                              decoration: BoxDecoration(
                                gradient: isPeak
                                    ? const LinearGradient(
                                        begin: Alignment.topCenter,
                                        end: Alignment.bottomCenter,
                                        colors: [AuricColors.goldBright, AuricColors.gold, AuricColors.goldDeep],
                                      )
                                    : const LinearGradient(
                                        begin: Alignment.topCenter,
                                        end: Alignment.bottomCenter,
                                        colors: [Color(0xFF3A3429), Color(0xFF1D1B17)],
                                      ),
                                borderRadius: const BorderRadius.vertical(top: Radius.circular(6), bottom: Radius.circular(3)),
                                border: Border.all(
                                  color: isPeak ? AuricColors.goldBorder : AuricColors.borderSubtle,
                                ),
                              ),
                            ),
                          ),
                        ),
                        const SizedBox(height: 9),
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
        ],
      ),
    );
  }
}

/// Cinematic obsidian-and-gold studio hero banner supporting bundled photography.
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
    this.imageAsset,
    this.footnote = '',
  });

  final String kicker;
  final String title;
  final String subtitle;
  final String primaryLabel;
  final VoidCallback onPrimary;
  final String secondaryLabel;
  final VoidCallback onSecondary;
  final String? imageAsset;
  final String footnote;

  @override
  Widget build(BuildContext context) {
    return ClipRRect(
      borderRadius: BorderRadius.circular(16),
      child: Container(
        decoration: BoxDecoration(
          borderRadius: BorderRadius.circular(16),
          border: Border.all(color: AuricColors.goldBorder),
          gradient: AuricGradients.goldTintedCard,
        ),
        child: Stack(
          children: [
            if (imageAsset != null)
              Positioned.fill(
                child: Image.asset(
                  imageAsset!,
                  fit: BoxFit.cover,
                  alignment: Alignment.centerRight,
                  errorBuilder: (_, __, ___) => const SizedBox.shrink(),
                ),
              ),
            Positioned.fill(
              child: DecoratedBox(
                decoration: BoxDecoration(gradient: AuricGradients.heroScrim),
              ),
            ),
            Positioned(
              left: 36,
              right: 36,
              top: 0,
              child: Container(height: 1.5, decoration: const BoxDecoration(gradient: AuricGradients.goldSheen)),
            ),
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 28, vertical: 30),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Container(width: 24, height: 1, color: AuricColors.gold),
                      const SizedBox(width: 10),
                      Flexible(
                        child: Text(
                          kicker,
                          style: const TextStyle(
                            fontSize: 12,
                            fontWeight: FontWeight.w600,
                            letterSpacing: 0.65,
                            color: AuricColors.goldInk,
                          ),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 14),
                  ConstrainedBox(
                    constraints: const BoxConstraints(maxWidth: 560),
                    child: Text(
                      title,
                      style: const TextStyle(
                        fontSize: 36,
                        height: 1.04,
                        fontWeight: FontWeight.w700,
                        letterSpacing: -0.9,
                        color: AuricColors.ink,
                      ),
                    ),
                  ),
                  const SizedBox(height: 12),
                  ConstrainedBox(
                    constraints: const BoxConstraints(maxWidth: 540),
                    child: Text(
                      subtitle,
                      style: const TextStyle(fontSize: 14.5, height: 1.52, color: AuricColors.inkSecondary),
                    ),
                  ),
                  const SizedBox(height: 22),
                  Wrap(
                    spacing: 12,
                    runSpacing: 10,
                    children: [
                      FilledButton(onPressed: onPrimary, child: Text(primaryLabel)),
                      OutlinedButton(onPressed: onSecondary, child: Text(secondaryLabel)),
                    ],
                  ),
                  if (footnote.isNotEmpty) ...[
                    const SizedBox(height: 18),
                    Text(
                      footnote,
                      style: const TextStyle(fontSize: 12, color: AuricColors.inkMuted, letterSpacing: 0.25),
                    ),
                  ],
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}

/// Studio portrait avatar using bundled photography with champagne rim & monogram fallback.
class AuricAvatarBadge extends StatelessWidget {
  const AuricAvatarBadge({
    super.key,
    required this.name,
    this.size = 54,
    this.goldBorder = true,
    this.photoAsset,
  });

  final String name;
  final double size;
  final bool goldBorder;
  final String? photoAsset;

  String get _initials {
    final parts = name.trim().split(RegExp(r'\\s+'));
    final take = parts.take(2).where((p) => p.isNotEmpty).map((p) => p[0].toUpperCase()).join();
    return take.isEmpty ? 'AA' : take;
  }

  Widget _monogram() => Container(
        width: size,
        height: size,
        alignment: Alignment.center,
        decoration: const BoxDecoration(
          gradient: LinearGradient(
            begin: Alignment.topLeft,
            end: Alignment.bottomRight,
            colors: [Color(0xFF282115), Color(0xFF121216)],
          ),
        ),
        child: Text(
          _initials,
          style: TextStyle(
            fontSize: size * 0.34,
            fontWeight: FontWeight.w700,
            color: AuricColors.goldInk,
            letterSpacing: 0.8,
          ),
        ),
      );

  @override
  Widget build(BuildContext context) {
    return Container(
      width: size,
      height: size,
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(size * 0.22),
        border: Border.all(
          color: goldBorder ? AuricColors.goldBorder : AuricColors.borderStrong,
          width: goldBorder ? 1.3 : 1.0,
        ),
      ),
      child: ClipRRect(
        borderRadius: BorderRadius.circular((size * 0.22) - 1),
        child: photoAsset != null
            ? Image.asset(
                photoAsset!,
                width: size,
                height: size,
                fit: BoxFit.cover,
                errorBuilder: (_, __, ___) => _monogram(),
              )
            : _monogram(),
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
    String primaryMuscle = 'Chest';
    final secondaryMuscles = <String>{};
    const muscles = ['Chest', 'Back', 'Legs', 'Shoulders', 'Biceps', 'Triceps', 'Arms', 'Core', 'Glutes', 'Cardio'];

    showDialog<void>(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setState) => AlertDialog(
          title: const Text('Add Custom Exercise to Track'),
          content: SizedBox(
            width: 460,
            child: SingleChildScrollView(
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  TextField(controller: nameCtrl, decoration: const InputDecoration(labelText: 'Exercise Name')),
                  const SizedBox(height: 12),
                  DropdownButtonFormField<String>(
                    initialValue: primaryMuscle,
                    decoration: const InputDecoration(labelText: 'Primary Muscle Group'),
                    items: muscles.map((m) => DropdownMenuItem(value: m, child: Text(m))).toList(),
                    onChanged: (v) {
                      if (v != null) {
                        setState(() {
                          primaryMuscle = v;
                          secondaryMuscles.remove(v);
                        });
                      }
                    },
                  ),
                  const SizedBox(height: 12),
                  const Text('Secondary Muscles (optional multi-muscle)', style: TextStyle(fontSize: 11.5, color: AuricColors.inkMuted)),
                  const SizedBox(height: 6),
                  Wrap(
                    spacing: 6,
                    runSpacing: 6,
                    children: muscles.where((m) => m != primaryMuscle).map((m) {
                      final on = secondaryMuscles.contains(m);
                      return FilterChip(
                        label: Text(m, style: const TextStyle(fontSize: 11.5)),
                        selected: on,
                        showCheckmark: false,
                        onSelected: (sel) => setState(() {
                          if (sel) {
                            secondaryMuscles.add(m);
                          } else {
                            secondaryMuscles.remove(m);
                          }
                        }),
                      );
                    }).toList(),
                  ),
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
                  primaryMuscle: primaryMuscle,
                  secondaryMuscles: secondaryMuscles.toList(),
                );
                Navigator.of(ctx).pop();
              },
              child: const Text('Add Exercise'),
            ),
          ],
        ),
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
import 'gold_widgets.dart';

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
    this.onSignOut,
  });

  final FitnessController controller;
  final int currentIndex;
  final ValueChanged<int> onSelect;
  final Widget body;
  final VoidCallback? onSignOut;

  static const _items = [
    _NavItem(index: 0, group: 'Studio', label: 'Overview', shortLabel: 'Home', icon: Icons.dashboard_outlined),
    _NavItem(index: 1, group: 'Studio', label: 'Coaching Faculty', shortLabel: 'Coaches', icon: Icons.badge_outlined),
    _NavItem(index: 2, group: 'Studio', label: 'Athlete Roster', shortLabel: 'Athletes', icon: Icons.groups_outlined),
    _NavItem(index: 3, group: 'Training', label: 'Training Profiles', shortLabel: 'Training', icon: Icons.fitness_center_outlined),
    _NavItem(index: 4, group: 'Training', label: 'Daily Workout Track', shortLabel: 'Track', icon: Icons.calendar_today_outlined),
    _NavItem(index: 5, group: 'Training', label: 'Exercise Library', shortLabel: 'Library', icon: Icons.menu_book_outlined),
    _NavItem(index: 6, group: 'Training', label: 'Weekly Programs', shortLabel: 'Programs', icon: Icons.view_week_outlined),
    _NavItem(index: 7, group: 'Training', label: 'PRs & 1RM Lab', shortLabel: '1RM Lab', icon: Icons.emoji_events_outlined),
    _NavItem(index: 8, group: 'Wellness', label: 'Daily Goals', shortLabel: 'Goals', icon: Icons.track_changes_outlined),
    _NavItem(index: 9, group: 'Wellness', label: 'Nutrition Profile', shortLabel: 'Nutrition', icon: Icons.local_fire_department_outlined),
    _NavItem(index: 10, group: 'Wellness', label: 'Health & Biometrics', shortLabel: 'Health', icon: Icons.favorite_outline),
  ];

  static const _groups = ['Studio', 'Training', 'Wellness'];

  String? _countFor(int idx) => switch (idx) {
        1 => '\${controller.trainers.length}',
        2 => '\${controller.trainees.length}',
        3 => '\${controller.workouts.length}',
        6 => '\${controller.programs.length}',
        _ => null,
      };

  @override
  Widget build(BuildContext context) {
    final width = MediaQuery.sizeOf(context).width;
    final activeItem = _items[currentIndex.clamp(0, _items.length - 1).toInt()];

    if (width >= 1040) {
      final active = controller.activeTrainee;
      return Scaffold(
        body: Row(
          children: [
            Container(
              width: 262,
              decoration: const BoxDecoration(
                color: AuricColors.sidebar,
                border: Border(right: BorderSide(color: AuricColors.borderSubtle)),
              ),
              child: Column(
                children: [
                  _brand(),
                  const Divider(height: 1),
                  Expanded(child: _navList(context)),
                  const Divider(height: 1),
                  Padding(
                    padding: const EdgeInsets.fromLTRB(14, 14, 14, 16),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: [
                        Row(
                          children: [
                            AuricAvatarBadge(
                              name: active.name,
                              size: 38,
                              photoAsset: AuricAssets.portraitForTrainee(active.id),
                            ),
                            const SizedBox(width: 10),
                            Expanded(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text(
                                    active.name,
                                    maxLines: 1,
                                    overflow: TextOverflow.ellipsis,
                                    style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w700, color: AuricColors.ink),
                                  ),
                                  Text(
                                    '\${active.streakDays}-day streak · \${active.adherencePct}% adherence',
                                    maxLines: 1,
                                    overflow: TextOverflow.ellipsis,
                                    style: const TextStyle(fontSize: 11, color: AuricColors.inkMuted),
                                  ),
                                ],
                              ),
                            ),
                          ],
                        ),
                        const SizedBox(height: 12),
                        OutlinedButton.icon(
                          onPressed: () {
                            controller.resetDemo();
                            ScaffoldMessenger.of(context).showSnackBar(
                              const SnackBar(content: Text('Studio demo data restored from bundled JSON.')),
                            );
                          },
                          icon: const Icon(Icons.restore, size: 15),
                          label: const Text('Reset Demo Data'),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ),
            Expanded(
              child: Column(
                children: [
                  Container(
                    height: 64,
                    padding: const EdgeInsets.symmetric(horizontal: 26),
                    decoration: const BoxDecoration(
                      color: Color(0xEB0A0A0D),
                      border: Border(bottom: BorderSide(color: AuricColors.borderSubtle)),
                    ),
                    child: Row(
                      children: [
                        Expanded(
                          child: Row(
                            children: [
                              const Text(
                                'Auric Studio',
                                style: TextStyle(fontSize: 13, color: AuricColors.inkMuted, fontWeight: FontWeight.w500),
                              ),
                              const Padding(
                                padding: EdgeInsets.symmetric(horizontal: 9),
                                child: Text('/', style: TextStyle(fontSize: 13, color: AuricColors.borderStrong)),
                              ),
                              Flexible(
                                child: Text(
                                  activeItem.label,
                                  overflow: TextOverflow.ellipsis,
                                  style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w700, color: AuricColors.ink),
                                ),
                              ),
                            ],
                          ),
                        ),
                        FilledButton.icon(
                          onPressed: () => AuricDialogs.showLogWorkout(context, controller),
                          icon: const Icon(Icons.add, size: 17),
                          label: const Text('Log Workout'),
                        ),
                        if (onSignOut != null) ...[
                          const SizedBox(width: 8),
                          IconButton(
                            tooltip: 'Sign Out',
                            onPressed: onSignOut,
                            icon: const Icon(Icons.logout_rounded, size: 19, color: AuricColors.inkSecondary),
                          ),
                        ],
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
              padding: const EdgeInsets.only(right: 8),
              child: FilledButton.icon(
                onPressed: () => AuricDialogs.showLogWorkout(context, controller),
                icon: const Icon(Icons.add, size: 16),
                label: const Text('Log Workout'),
              ),
            ),
            if (onSignOut != null)
              IconButton(
                tooltip: 'Sign Out',
                onPressed: onSignOut,
                icon: const Icon(Icons.logout_rounded, size: 19),
              ),
          ],
          bottom: const PreferredSize(preferredSize: Size.fromHeight(1), child: Divider(height: 1)),
        ),
        body: Row(
          children: [
            NavigationRail(
              backgroundColor: AuricColors.sidebar,
              selectedIndex: currentIndex,
              indicatorColor: AuricColors.goldSoft,
              selectedIconTheme: const IconThemeData(color: AuricColors.gold),
              selectedLabelTextStyle: const TextStyle(color: AuricColors.goldInk, fontSize: 11, fontWeight: FontWeight.w700),
              unselectedLabelTextStyle: const TextStyle(color: AuricColors.inkMuted, fontSize: 11),
              labelType: NavigationRailLabelType.all,
              onDestinationSelected: onSelect,
              destinations: _items
                  .map((i) => NavigationRailDestination(icon: Icon(i.icon), label: Text(i.shortLabel)))
                  .toList(),
            ),
            const VerticalDivider(width: 1),
            Expanded(child: body),
          ],
        ),
      );
    }

    const mobileIndices = [0, 4, 5, 6, 8];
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
          if (onSignOut != null)
            IconButton(
              tooltip: 'Sign Out',
              onPressed: onSignOut,
              icon: const Icon(Icons.logout_rounded, size: 19),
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
      height: 64,
      padding: const EdgeInsets.symmetric(horizontal: 18),
      alignment: Alignment.centerLeft,
      child: const Row(
        children: [
          AuricMonogramLogo(size: 32),
          SizedBox(width: 12),
          Column(
            mainAxisAlignment: MainAxisAlignment.center,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                'AURIC',
                style: TextStyle(fontSize: 15, fontWeight: FontWeight.w800, letterSpacing: 2.8, color: AuricColors.ink, height: 1.0),
              ),
              SizedBox(height: 2),
              Text(
                'ATHLETICS',
                style: TextStyle(fontSize: 9.5, fontWeight: FontWeight.w600, letterSpacing: 2.6, color: AuricColors.goldInk, height: 1.0),
              ),
            ],
          ),
        ],
      ),
    );
  }

  Widget _navList(BuildContext context, {bool closeDrawer = false}) {
    return ListView(
      padding: const EdgeInsets.symmetric(vertical: 12, horizontal: 12),
      children: [
        for (final g in _groups) ...[
          Padding(
            padding: const EdgeInsets.fromLTRB(12, 14, 12, 6),
            child: Text(
              g,
              style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w600, letterSpacing: 0.4, color: AuricColors.inkMuted),
            ),
          ),
          ..._items.where((i) => i.group == g).map((it) {
            final selected = it.index == currentIndex;
            final count = _countFor(it.index);
            return Padding(
              padding: const EdgeInsets.only(bottom: 3),
              child: InkWell(
                borderRadius: BorderRadius.circular(8),
                onTap: () {
                  if (closeDrawer) Navigator.of(context).pop();
                  onSelect(it.index);
                },
                child: AnimatedContainer(
                  duration: const Duration(milliseconds: 160),
                  padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
                  decoration: BoxDecoration(
                    color: selected ? AuricColors.goldSoft : Colors.transparent,
                    borderRadius: BorderRadius.circular(8),
                    border: Border.all(
                      color: selected ? AuricColors.goldBorder.withValues(alpha: 0.55) : Colors.transparent,
                    ),
                  ),
                  child: Row(
                    children: [
                      Icon(
                        it.icon,
                        size: 18,
                        color: selected ? AuricColors.goldBright : AuricColors.inkSecondary,
                      ),
                      const SizedBox(width: 11),
                      Expanded(
                        child: Text(
                          it.label,
                          overflow: TextOverflow.ellipsis,
                          style: TextStyle(
                            fontSize: 13,
                            fontWeight: selected ? FontWeight.w700 : FontWeight.w500,
                            color: selected ? AuricColors.goldInk : AuricColors.inkSecondary,
                          ),
                        ),
                      ),
                      if (count != null)
                        Text(
                          count,
                          style: TextStyle(
                            fontSize: 11.5,
                            color: selected ? AuricColors.goldInk : AuricColors.inkMuted,
                            fontFeatures: const [FontFeature.tabularFigures()],
                          ),
                        ),
                    ],
                  ),
                ),
              ),
            );
          }),
        ],
      ],
    );
  }
}
`);

  add('lib/widgets/splash_screen.dart', 'widgets', 'dart', 'Animated obsidian & champagne-gold splash screen reusing AuricMonogramLogo', `
import 'dart:async';
import 'package:flutter/material.dart';
import '../theme/auric_theme.dart';
import 'gold_widgets.dart';

class AuricSplashGate extends StatefulWidget {
  const AuricSplashGate({
    super.key,
    required this.ready,
    required this.child,
    this.minDuration = const Duration(milliseconds: 1500),
  });

  final bool ready;
  final Widget child;
  final Duration minDuration;

  @override
  State<AuricSplashGate> createState() => _AuricSplashGateState();
}

class _AuricSplashGateState extends State<AuricSplashGate> with SingleTickerProviderStateMixin {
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
      duration: const Duration(milliseconds: 860),
    )..forward();
    _fade = CurvedAnimation(parent: _anim, curve: Curves.easeOutCubic);
    _scale = Tween<double>(begin: 0.88, end: 1.0).animate(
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
    final showSplash = !(_minElapsed && widget.ready);

    return AnimatedSwitcher(
      duration: const Duration(milliseconds: 450),
      switchInCurve: Curves.easeOut,
      switchOutCurve: Curves.easeIn,
      child: showSplash
          ? Scaffold(
              key: const ValueKey('auric_splash'),
              backgroundColor: AuricColors.canvas,
              body: Container(
                decoration: const BoxDecoration(
                  gradient: RadialGradient(
                    center: Alignment(0, -0.18),
                    radius: 0.92,
                    colors: [Color(0xFF1F190E), AuricColors.canvas],
                  ),
                ),
                child: SafeArea(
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
                                  padding: const EdgeInsets.all(14),
                                  decoration: BoxDecoration(
                                    shape: BoxShape.circle,
                                    border: Border.all(color: AuricColors.goldBorder.withValues(alpha: 0.45)),
                                    boxShadow: [
                                      BoxShadow(
                                        color: AuricColors.gold.withValues(alpha: 0.16),
                                        blurRadius: 36,
                                        spreadRadius: 4,
                                      ),
                                    ],
                                  ),
                                  child: const AuricMonogramLogo(size: 46),
                                ),
                                const SizedBox(height: 24),
                                const Text(
                                  'AURIC ATHLETICS',
                                  textAlign: TextAlign.center,
                                  style: TextStyle(
                                    fontSize: 18,
                                    fontWeight: FontWeight.w800,
                                    letterSpacing: 4.4,
                                    color: AuricColors.goldInk,
                                  ),
                                ),
                                const SizedBox(height: 8),
                                const Text(
                                  'Private Performance Studio',
                                  textAlign: TextAlign.center,
                                  style: TextStyle(
                                    fontSize: 12.5,
                                    color: AuricColors.inkMuted,
                                    letterSpacing: 0.8,
                                  ),
                                ),
                                const SizedBox(height: 30),
                                ClipRRect(
                                  borderRadius: BorderRadius.circular(2),
                                  child: const SizedBox(
                                    width: 156,
                                    height: 2.5,
                                    child: LinearProgressIndicator(
                                      backgroundColor: AuricColors.border,
                                      valueColor: AlwaysStoppedAnimation<Color>(AuricColors.gold),
                                    ),
                                  ),
                                ),
                                const SizedBox(height: 12),
                                Text(
                                  widget.ready ? 'Entering studio...' : 'Loading performance telemetry...',
                                  style: const TextStyle(
                                    fontSize: 11.5,
                                    color: AuricColors.inkMuted,
                                    letterSpacing: 0.4,
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ),
                      ),
                    ),
                  ),
                ),
              ),
            )
          : KeyedSubtree(
              key: const ValueKey('auric_app'),
              child: widget.child,
            ),
    );
  }
}
`);
}
