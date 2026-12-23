import 'package:flutter/material.dart';
import '../theme/meta_theme.dart';

/// Shared responsive authentication frame with side brand panel on desktop/tablet and centered card on mobile.
class MetaAuthFrame extends StatelessWidget {
  const MetaAuthFrame({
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

    final bg = MetaColors.canvas;
    final surface = MetaColors.surface;
    final border = MetaColors.border;
    final accent = MetaColors.accent;
    final onAccent = Colors.white;
    final ink = MetaColors.ink;
    final muted = MetaColors.inkMuted;
    final ok = MetaColors.ok;
    final danger = MetaColors.danger;
    final panelBg = const Color(0xFF0F172A);
    final panelInk = Colors.white;
    final panelMuted = const Color(0xFFCBD5E1);

    final formCard = Container(
      constraints: const BoxConstraints(maxWidth: 440),
      padding: EdgeInsets.symmetric(horizontal: wide ? 36 : 24, vertical: wide ? 38 : 28),
      decoration: BoxDecoration(
        color: surface,
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: border),
        boxShadow: [
          BoxShadow(
            color: ink.withValues(alpha: 0.05),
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
          color: accent.withValues(alpha: 0.12),
          borderRadius: BorderRadius.circular(13),
          border: Border.all(color: accent.withValues(alpha: 0.3)),
        ),
        child: Icon(Icons.schema_outlined, color: accent, size: 24),
      ),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        'MetaStudio',
                        style: TextStyle(fontSize: 16, fontWeight: FontWeight.w800, color: ink),
                      ),
                      Text(
                        'Metadata-Driven CRUD & Schema Engine',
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
          color: panelInk.withValues(alpha: 0.14),
          borderRadius: BorderRadius.circular(14),
          border: Border.all(color: panelInk.withValues(alpha: 0.28)),
        ),
        child: const Icon(Icons.schema_outlined, color: Colors.white, size: 26),
      ),
                        const SizedBox(width: 14),
                        Expanded(
                          child: Text(
                            'MetaStudio',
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
                      'Metadata-Driven CRUD & Schema Engine',
                      style: TextStyle(
                        fontSize: 30,
                        fontWeight: FontWeight.w800,
                        height: 1.18,
                        letterSpacing: -0.5,
                        color: panelInk,
                      ),
                    ),
                    const SizedBox(height: 28),
            _featureRow(panelMuted, panelInk, 'Dynamic forms, tables, masking & conditional views from JSON.'),
            const SizedBox(height: 12),
            _featureRow(panelMuted, panelInk, 'Live metadata editor with rule validation & field transforms.'),
            const SizedBox(height: 12),
            _featureRow(panelMuted, panelInk, 'Integrated REST API inspector, request logs & permission flags.'),
                    const Spacer(),
                    Text(
                      'Demo Authentication Mode · Simulated API Request',
                      style: TextStyle(
                        fontSize: 11.5,
                        color: panelMuted.withValues(alpha: 0.85),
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
class MetaAuthBanner extends StatelessWidget {
  const MetaAuthBanner({
    super.key,
    required this.message,
    required this.isError,
  });

  final String message;
  final bool isError;

  @override
  Widget build(BuildContext context) {

    final bg = MetaColors.canvas;
    final surface = MetaColors.surface;
    final border = MetaColors.border;
    final accent = MetaColors.accent;
    final onAccent = Colors.white;
    final ink = MetaColors.ink;
    final muted = MetaColors.inkMuted;
    final ok = MetaColors.ok;
    final danger = MetaColors.danger;
    final panelBg = const Color(0xFF0F172A);
    final panelInk = Colors.white;
    final panelMuted = const Color(0xFFCBD5E1);
    final tone = isError ? danger : ok;
    return Container(
      margin: const EdgeInsets.only(bottom: 16),
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: tone.withValues(alpha: 0.1),
        borderRadius: BorderRadius.circular(8),
        border: Border.all(color: tone.withValues(alpha: 0.38)),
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
