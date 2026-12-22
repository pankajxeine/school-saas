import 'dart:async';
import 'package:flutter/material.dart';
import '../theme/auth_theme.dart';

class AuthSplashGate extends StatefulWidget {
  const AuthSplashGate({
    super.key,
    required this.child,
    this.minDuration = const Duration(milliseconds: 1400),
  });

  final Widget child;
  final Duration minDuration;

  @override
  State<AuthSplashGate> createState() => _AuthSplashGateState();
}

class _AuthSplashGateState extends State<AuthSplashGate> with SingleTickerProviderStateMixin {
  late final AnimationController _anim;
  late final Animation<double> _fade;
  late final Animation<double> _scale;
  Timer? _timer;
  bool _showSplash = true;

  @override
  void initState() {
    super.initState();
    _anim = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 780),
    )..forward();
    _fade = CurvedAnimation(parent: _anim, curve: Curves.easeOutCubic);
    _scale = Tween<double>(begin: 0.90, end: 1.0).animate(
      CurvedAnimation(parent: _anim, curve: Curves.easeOutBack),
    );
    _timer = Timer(widget.minDuration, () {
      if (mounted) setState(() => _showSplash = false);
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
    final bg = isDark ? AuthPalette.canvasDark : AuthPalette.canvasLight;
    final surface = isDark ? AuthPalette.surfaceDark : AuthPalette.surfaceLight;
    final border = isDark ? AuthPalette.borderDark : AuthPalette.borderLight;
    final accent = isDark ? AuthPalette.accentDark : AuthPalette.accentLight;
    final ink = isDark ? AuthPalette.inkDark : AuthPalette.inkLight;
    final muted = isDark ? const Color(0xFF94A3B8) : const Color(0xFF64748B);

    return AnimatedSwitcher(
      duration: const Duration(milliseconds: 420),
      switchInCurve: Curves.easeOut,
      switchOutCurve: Curves.easeIn,
      child: _showSplash
          ? Scaffold(
              key: const ValueKey('keyline_splash'),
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
                                  child: Icon(Icons.shield_outlined, size: 34, color: accent),
                                ),
                              ),
                              const SizedBox(height: 22),
                              Text(
                                'KEYLINE AUTH',
                                textAlign: TextAlign.center,
                                style: TextStyle(
                                  fontSize: 20,
                                  fontWeight: FontWeight.w800,
                                  letterSpacing: 3.2,
                                  color: ink,
                                ),
                              ),
                              const SizedBox(height: 8),
                              Text(
                                'Multi-Tenant OAuth 2.0 & OIDC Control Plane',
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
                                'Initializing identity plane...',
                                style: TextStyle(fontSize: 11.5, color: muted, letterSpacing: 0.3),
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
              key: const ValueKey('keyline_app'),
              child: widget.child,
            ),
    );
  }
}
