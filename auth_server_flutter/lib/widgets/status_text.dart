import 'package:flutter/material.dart';
import '../theme/auth_theme.dart';

class StatusText extends StatelessWidget {
  const StatusText({super.key, required this.status, this.label, this.compact = false});

  final String status;
  final String? label;
  final bool compact;

  Color _color(BuildContext context) {
    switch (status.toLowerCase()) {
      case 'active':
      case 'verified':
      case 'allowed':
      case 'succeeded':
      case 'enabled':
      case 'published':
      case 'enrolled':
      case 'clear':
      case 'ok':
        return AuthPalette.ok;
      case 'suspended':
      case 'revoked':
      case 'locked':
      case 'blocked':
      case 'deleted':
      case 'denied':
      case 'error':
      case 'retired':
      case 'critical':
        return AuthPalette.danger;
      case 'next':
      case 'retiring':
      case 'decrypt_only':
      case 'pending':
      case 'unverified':
      case 'warn':
      case 'warning':
      case 'optional':
        return AuthPalette.warn;
      default:
        return Theme.of(context).colorScheme.primary;
    }
  }

  @override
  Widget build(BuildContext context) {
    final c = _color(context);
    final txt = label ?? status.replaceAll('_', ' ');
    return Container(
      padding: EdgeInsets.symmetric(horizontal: compact ? 7 : 9, vertical: compact ? 3 : 4),
      decoration: BoxDecoration(
        color: c.withValues(alpha: 0.10),
        borderRadius: BorderRadius.circular(6),
        border: Border.all(color: c.withValues(alpha: 0.28)),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Container(
            width: 6,
            height: 6,
            decoration: BoxDecoration(color: c, shape: BoxShape.circle),
          ),
          const SizedBox(width: 5),
          Text(
            txt,
            style: TextStyle(
              fontSize: compact ? 10.5 : 11.5,
              fontWeight: FontWeight.w600,
              color: c,
              height: 1.1,
            ),
          ),
        ],
      ),
    );
  }
}

class AuthTagPill extends StatelessWidget {
  const AuthTagPill({super.key, required this.label, this.color, this.icon});

  final String label;
  final Color? color;
  final IconData? icon;

  @override
  Widget build(BuildContext context) {
    final c = color ?? Theme.of(context).colorScheme.onSurfaceVariant;
    final bg = color != null
        ? c.withValues(alpha: 0.09)
        : Theme.of(context).colorScheme.surfaceContainerHighest.withValues(alpha: 0.55);
    final border = color != null
        ? c.withValues(alpha: 0.25)
        : Theme.of(context).dividerColor;
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3.5),
      decoration: BoxDecoration(
        color: bg,
        borderRadius: BorderRadius.circular(5),
        border: Border.all(color: border),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          if (icon != null) ...[
            Icon(icon, size: 12, color: c),
            const SizedBox(width: 4),
          ],
          Text(
            label,
            style: TextStyle(fontSize: 11, fontWeight: FontWeight.w600, color: c, height: 1.1),
          ),
        ],
      ),
    );
  }
}
