import 'package:flutter/material.dart';

/// Shared responsive authentication frame with side brand panel on desktop/tablet and centered card on mobile.
class WorkspaceAuthFrame extends StatelessWidget {
  const WorkspaceAuthFrame({
    super.key,
    required this.title,
    required this.subtitle,
    required this.child,
  });

  final String title;
  final String subtitle;
  final Widget child;

  @override
  Widget build(BuildContext context) {
    final width = MediaQuery.sizeOf(context).width;
    final wide = width >= 900;

    final scheme = Theme.of(context).colorScheme;
    final isDark = scheme.brightness == Brightness.dark;
    final bg = scheme.surface;
    final surface = scheme.surfaceContainerLowest;
    final border = scheme.outlineVariant;
    final accent = scheme.primary;
    final onAccent = scheme.onPrimary;
    final ink = scheme.onSurface;
    final muted = scheme.onSurfaceVariant;
    final ok = isDark ? const Color(0xFF6DD58C) : const Color(0xFF146C2E);
    final danger = scheme.error;
    final panelBg = isDark ? const Color(0xFF0B254E) : const Color(0xFF0B57D0);
    final panelInk = Colors.white;
    final panelMuted = const Color(0xFFD6E4FF);

    final formCard = Container(
      constraints: const BoxConstraints(maxWidth: 440),
      padding: EdgeInsets.symmetric(horizontal: wide ? 36 : 24, vertical: wide ? 38 : 28),
      decoration: BoxDecoration(
        color: surface,
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: border),
        boxShadow: [
          BoxShadow(
            color: ink.withAlpha(13),
            blurRadius: 28,
            offset: const Offset(0, 12),
          ),
        ],
      ),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          if (!wide) ...[
            Row(
              children: [
                Container(
        width: 46,
        height: 46,
        decoration: BoxDecoration(
          color: accent.withAlpha(31),
          borderRadius: BorderRadius.circular(13),
          border: Border.all(color: accent.withAlpha(77)),
        ),
        child: Icon(Icons.layers_outlined, color: accent, size: 24),
      ),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        'SaaS Admin & Workspace',
                        style: TextStyle(fontSize: 16, fontWeight: FontWeight.w800, color: ink),
                      ),
                      Text(
                        'Multi-Tenant Control Plane & Operations',
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: TextStyle(fontSize: 11.5, color: muted),
                      ),
                    ],
                  ),
                ),
              ],
            ),
            const SizedBox(height: 24),
          ],
          Text(
            title,
            style: TextStyle(fontSize: 22, fontWeight: FontWeight.w800, letterSpacing: -0.3, color: ink),
          ),
          const SizedBox(height: 6),
          Text(
            subtitle,
            style: TextStyle(fontSize: 13, color: muted, height: 1.45),
          ),
          const SizedBox(height: 24),
          child,
        ],
      ),
    );

    if (!wide) {
      return Scaffold(
        backgroundColor: bg,
        body: SafeArea(
          child: Center(
            child: SingleChildScrollView(
              padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 24),
              child: formCard,
            ),
          ),
        ),
      );
    }

    return Scaffold(
      backgroundColor: bg,
      body: Row(
        children: [
          Expanded(
            flex: 5,
            child: Container(
              height: double.infinity,
              padding: const EdgeInsets.all(48),
              decoration: BoxDecoration(
                color: panelBg,
                
              ),
              child: SafeArea(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        Container(
        width: 48,
        height: 48,
        decoration: BoxDecoration(
          color: panelInk.withAlpha(36),
          borderRadius: BorderRadius.circular(14),
          border: Border.all(color: panelInk.withAlpha(71)),
        ),
        child: const Icon(Icons.layers_outlined, color: Colors.white, size: 26),
      ),
                        const SizedBox(width: 14),
                        Expanded(
                          child: Text(
                            'SaaS Admin & Workspace',
                            style: TextStyle(
                              fontSize: 19,
                              fontWeight: FontWeight.w800,
                              letterSpacing: 0.4,
                              color: panelInk,
                            ),
                          ),
                        ),
                      ],
                    ),
                    const Spacer(),
                    Text(
                      'Multi-Tenant Control Plane & Operations',
                      style: TextStyle(
                        fontSize: 30,
                        fontWeight: FontWeight.w800,
                        height: 1.18,
                        letterSpacing: -0.5,
                        color: panelInk,
                      ),
                    ),
                    const SizedBox(height: 28),
            _featureRow(panelMuted, panelInk, 'Manage organizations, applications, global users & RBAC roles.'),
            const SizedBox(height: 12),
            _featureRow(panelMuted, panelInk, 'Track billing, feature flags, API webhooks & integrations.'),
            const SizedBox(height: 12),
            _featureRow(panelMuted, panelInk, 'Audit logs, alerts & workspace settings across all channels.'),
                    const Spacer(),
                    Text(
                      'Demo Authentication Mode · Simulated API Request',
                      style: TextStyle(
                        fontSize: 11.5,
                        color: panelMuted.withAlpha(217),
                        letterSpacing: 0.3,
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ),
          Expanded(
            flex: 6,
            child: SafeArea(
              child: Center(
                child: SingleChildScrollView(
                  padding: const EdgeInsets.all(32),
                  child: formCard,
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }

  static Widget _featureRow(Color muted, Color ink, String text) {
    return Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Padding(
          padding: const EdgeInsets.only(top: 2),
          child: Icon(Icons.check_circle_outline, size: 18, color: ink),
        ),
        const SizedBox(width: 10),
        Expanded(
          child: Text(
            text,
            style: TextStyle(fontSize: 13.5, color: muted, height: 1.45),
          ),
        ),
      ],
    );
  }
}

/// Inline feedback banner for authentication errors and success confirmations.
class WorkspaceAuthBanner extends StatelessWidget {
  const WorkspaceAuthBanner({
    super.key,
    required this.message,
    required this.isError,
  });

  final String message;
  final bool isError;

  @override
  Widget build(BuildContext context) {

    final scheme = Theme.of(context).colorScheme;
    final isDark = scheme.brightness == Brightness.dark;
    final bg = scheme.surface;
    final surface = scheme.surfaceContainerLowest;
    final border = scheme.outlineVariant;
    final accent = scheme.primary;
    final onAccent = scheme.onPrimary;
    final ink = scheme.onSurface;
    final muted = scheme.onSurfaceVariant;
    final ok = isDark ? const Color(0xFF6DD58C) : const Color(0xFF146C2E);
    final danger = scheme.error;
    final panelBg = isDark ? const Color(0xFF0B254E) : const Color(0xFF0B57D0);
    final panelInk = Colors.white;
    final panelMuted = const Color(0xFFD6E4FF);
    final tone = isError ? danger : ok;
    return Container(
      margin: const EdgeInsets.only(bottom: 16),
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: tone.withAlpha(26),
        borderRadius: BorderRadius.circular(8),
        border: Border.all(color: tone.withAlpha(97)),
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Icon(isError ? Icons.error_outline : Icons.check_circle_outline, size: 18, color: tone),
          const SizedBox(width: 10),
          Expanded(
            child: Text(
              message,
              style: TextStyle(fontSize: 12.5, fontWeight: FontWeight.w500, color: ink, height: 1.38),
            ),
          ),
        ],
      ),
    );
  }
}
