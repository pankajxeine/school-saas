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
                  '$pct%',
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
                    '$calories',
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
            _legend('Protein', '${((pKcal / total) * 100).round()}%', AuricColors.gold),
            _legend('Carbs', '${((cKcal / total) * 100).round()}%', AuricColors.info),
            _legend('Fat', '${((fKcal / total) * 100).round()}%', const Color(0xFFA27F26)),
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
          Text('$label $pct', style: const TextStyle(fontSize: 12, color: AuricColors.inkSecondary, fontFeatures: [FontFeature.tabularFigures()])),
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
              '${labels[i]}\n${values[i].toStringAsFixed(values[i] % 1 == 0 ? 0 : 1)}$unit',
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
                  message: '${b.day}: ${b.label} — ${b.minutes} min (${b.kcal} kcal)',
                  child: Padding(
                    padding: const EdgeInsets.symmetric(horizontal: 6),
                    child: Column(
                      mainAxisAlignment: MainAxisAlignment.end,
                      children: [
                        Text(
                          '${b.minutes}m',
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
    final parts = name.trim().split(RegExp(r'\s+'));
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
