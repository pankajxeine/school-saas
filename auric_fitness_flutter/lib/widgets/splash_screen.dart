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
