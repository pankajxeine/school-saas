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
