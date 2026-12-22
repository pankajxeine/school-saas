import 'package:flutter/material.dart';
import '../theme/auth_theme.dart';

class StatusText extends StatelessWidget {
  const StatusText({super.key, required this.status, this.label, this.compact = false});

  final String status;
  final String? label;
  final bool compact;

  Color _color() {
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
        return AuthPalette.emerald;
      case 'suspended':
      case 'revoked':
      case 'locked':
      case 'blocked':
      case 'deleted':
      case 'denied':
      case 'error':
      case 'retired':
      case 'critical':
        return AuthPalette.rose;
      case 'next':
      case 'retiring':
      case 'decrypt_only':
      case 'pending':
      case 'unverified':
      case 'warn':
      case 'warning':
      case 'optional':
        return AuthPalette.amber;
      case 'tenant':
      case 'web':
      case 'oidc':
        return AuthPalette.sky;
      case 'platform':
      case 'native':
      case 'passkey':
      case 'mfa':
        return AuthPalette.violet;
      case 'api':
      case 'saml':
        return AuthPalette.teal;
      default:
        return AuthPalette.indigo;
    }
  }

  @override
  Widget build(BuildContext context) {
    final c = _color();
    final txt = label ?? status.replaceAll('_', ' ');
    return Container(
      padding: EdgeInsets.symmetric(horizontal: compact ? 7 : 9, vertical: compact ? 3 : 4),
      decoration: BoxDecoration(
        color: c.withValues(alpha: 0.13),
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: c.withValues(alpha: 0.32)),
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
              fontWeight: FontWeight.w700,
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
  const AuthTagPill({super.key, required this.label, required this.color, this.icon});

  final String label;
  final Color color;
  final IconData? icon;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3.5),
      decoration: BoxDecoration(
        color: color.withValues(alpha: 0.12),
        borderRadius: BorderRadius.circular(6),
        border: Border.all(color: color.withValues(alpha: 0.28)),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          if (icon != null) ...[
            Icon(icon, size: 12, color: color),
            const SizedBox(width: 4),
          ],
          Text(
            label,
            style: TextStyle(fontSize: 11, fontWeight: FontWeight.w700, color: color, height: 1.1),
          ),
        ],
      ),
    );
  }
}
