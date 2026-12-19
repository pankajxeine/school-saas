import 'package:flutter/material.dart';
import '../theme/auth_theme.dart';

class StatusText extends StatelessWidget {
  const StatusText({super.key, required this.status, this.label});

  final String status;
  final String? label;

  Color _color() {
    switch (status.toLowerCase()) {
      case 'active':
      case 'verified':
      case 'allowed':
        return AuthPalette.ok;
      case 'suspended':
      case 'revoked':
      case 'locked':
        return AuthPalette.danger;
      case 'next':
      case 'retiring':
      case 'decrypt_only':
      case 'pending':
        return AuthPalette.warn;
      default:
        return AuthPalette.info;
    }
  }

  @override
  Widget build(BuildContext context) {
    return Text(
      label ?? status.replaceAll('_', ' '),
      style: TextStyle(fontSize: 12.5, fontWeight: FontWeight.w600, color: _color()),
    );
  }
}
