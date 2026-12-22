import 'dart:async';
import 'package:flutter/material.dart';

/// Material 3 animated splash gate rendered over GoRouter without disrupting deep links.
class WorkspaceSplashGate extends StatefulWidget {
  const WorkspaceSplashGate({
    super.key,
    required this.child,
    this.minDuration = const Duration(milliseconds: 1400),
  });

  final Widget child;
  final Duration minDuration;

  @override
  State<WorkspaceSplashGate> createState() => _WorkspaceSplashGateState();
}

class _WorkspaceSplashGateState extends State<WorkspaceSplashGate> with SingleTickerProviderStateMixin {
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
      duration: const Duration(milliseconds: 760),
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
    final scheme = Theme.of(context).colorScheme;
    final isDark = scheme.brightness == Brightness.dark;

    return AnimatedSwitcher(
      duration: const Duration(milliseconds: 420),
      switchInCurve: Curves.easeOut,
      switchOutCurve: Curves.easeIn,
      child: _showSplash
          ? Scaffold(
              key: const ValueKey('workspace_splash'),
              backgroundColor: scheme.surface,
              body: SafeArea(
                child: Center(
                  child: FadeTransition(
                    opacity: _fade,
                    child: ScaleTransition(
                      scale: _scale,
                      child: ConstrainedBox(
                        constraints: const BoxConstraints(maxWidth: 380),
                        child: Padding(
                          padding: const EdgeInsets.symmetric(horizontal: 28),
                          child: Column(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              Container(
                                width: 68,
                                height: 68,
                                decoration: BoxDecoration(
                                  color: scheme.surfaceContainerLowest,
                                  borderRadius: BorderRadius.circular(18),
                                  border: Border.all(
                                    color: scheme.primary.withAlpha(isDark ? 95 : 85),
                                    width: 1.5,
                                  ),
                                  boxShadow: [
                                    BoxShadow(
                                      color: scheme.primary.withAlpha(isDark ? 45 : 28),
                                      blurRadius: 24,
                                      offset: const Offset(0, 10),
                                    ),
                                  ],
                                ),
                                child: Center(
                                  child: Icon(Icons.layers_outlined, size: 34, color: scheme.primary),
                                ),
                              ),
                              const SizedBox(height: 22),
                              Text(
                                'SaaS Admin & Workspace',
                                textAlign: TextAlign.center,
                                style: TextStyle(
                                  fontSize: 22,
                                  fontWeight: FontWeight.w800,
                                  letterSpacing: -0.2,
                                  color: scheme.onSurface,
                                ),
                              ),
                              const SizedBox(height: 6),
                              Text(
                                'Multi-Tenant Control Plane & Operations',
                                textAlign: TextAlign.center,
                                style: TextStyle(
                                  fontSize: 12.5,
                                  color: scheme.onSurfaceVariant,
                                  height: 1.4,
                                ),
                              ),
                              const SizedBox(height: 28),
                              ClipRRect(
                                borderRadius: BorderRadius.circular(4),
                                child: SizedBox(
                                  width: 168,
                                  height: 3,
                                  child: LinearProgressIndicator(
                                    backgroundColor: scheme.outlineVariant,
                                    valueColor: AlwaysStoppedAnimation<Color>(scheme.primary),
                                  ),
                                ),
                              ),
                              const SizedBox(height: 12),
                              Text(
                                'Preparing workspace...',
                                style: TextStyle(
                                  fontSize: 11.5,
                                  color: scheme.onSurfaceVariant,
                                  letterSpacing: 0.2,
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
            )
          : KeyedSubtree(
              key: const ValueKey('workspace_app'),
              child: widget.child,
            ),
    );
  }
}
