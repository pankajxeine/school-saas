import 'package:flutter/material.dart';
import '../theme/auric_theme.dart';
import '../widgets/gold_widgets.dart';

/// Shared responsive authentication frame with side brand panel on desktop/tablet and centered card on mobile.
class AuricAuthFrame extends StatelessWidget {
  const AuricAuthFrame({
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

    final bg = AuricColors.canvas;
    final surface = AuricColors.surface;
    final border = AuricColors.border;
    final accent = AuricColors.gold;
    final onAccent = AuricColors.inkInverse;
    final ink = AuricColors.ink;
    final muted = AuricColors.inkMuted;
    final ok = AuricColors.ok;
    final danger = AuricColors.danger;
    final panelBg = const Color(0xFF14110B);
    final panelInk = AuricColors.goldInk;
    final panelMuted = AuricColors.inkSecondary;

    final formCard = Container(
      constraints: const BoxConstraints(maxWidth: 440),
      padding: EdgeInsets.symmetric(horizontal: wide ? 36 : 24, vertical: wide ? 38 : 28),
      decoration: BoxDecoration(
        color: surface,
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: border),
        boxShadow: [
          BoxShadow(
            color: ink.withValues(alpha: 0.28),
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
                const AuricMonogramLogo(size: 38),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        'Auric Athletics',
                        style: TextStyle(fontSize: 16, fontWeight: FontWeight.w800, color: ink),
                      ),
                      Text(
                        'Private Performance & Coaching Studio',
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
                border: const Border(right: BorderSide(color: AuricColors.goldBorder, width: 0.8)),
              ),
              child: SafeArea(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        const AuricMonogramLogo(size: 40),
                        const SizedBox(width: 14),
                        Expanded(
                          child: Text(
                            'Auric Athletics',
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
                      'Private Performance & Coaching Studio',
                      style: TextStyle(
                        fontSize: 30,
                        fontWeight: FontWeight.w800,
                        height: 1.18,
                        letterSpacing: -0.5,
                        color: panelInk,
                      ),
                    ),
                    const SizedBox(height: 28),
            _featureRow(panelMuted, panelInk, 'Multi-muscle training tracks, workout builders & exercise library.'),
            const SizedBox(height: 12),
            _featureRow(panelMuted, panelInk, 'Coach & athlete inspection pages with 1RM, PRs & adherence.'),
            const SizedBox(height: 12),
            _featureRow(panelMuted, panelInk, 'Daily goals, Atwater macro nutrition & biometric recovery logs.'),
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
class AuricAuthBanner extends StatelessWidget {
  const AuricAuthBanner({
    super.key,
    required this.message,
    required this.isError,
  });

  final String message;
  final bool isError;

  @override
  Widget build(BuildContext context) {

    final bg = AuricColors.canvas;
    final surface = AuricColors.surface;
    final border = AuricColors.border;
    final accent = AuricColors.gold;
    final onAccent = AuricColors.inkInverse;
    final ink = AuricColors.ink;
    final muted = AuricColors.inkMuted;
    final ok = AuricColors.ok;
    final danger = AuricColors.danger;
    final panelBg = const Color(0xFF14110B);
    final panelInk = AuricColors.goldInk;
    final panelMuted = AuricColors.inkSecondary;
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
