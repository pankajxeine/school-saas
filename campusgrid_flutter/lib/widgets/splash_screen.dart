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
