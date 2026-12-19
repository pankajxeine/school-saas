import 'package:flutter/material.dart';
import '../state/auth_controller.dart';


class OperatorsScreen extends StatelessWidget {
  const OperatorsScreen({super.key, required this.controller});
  final AuthController controller;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text('auth_schema.platform_user_role · platform_security_policy', style: Theme.of(context).textTheme.bodySmall),
        const SizedBox(height: 4),
        Text('Platform Operators', style: Theme.of(context).textTheme.headlineMedium?.copyWith(fontWeight: FontWeight.w700)),
        const SizedBox(height: 4),
        Text('Controls access to platform-kind applications. The last active platform_super_admin cannot be removed.', style: Theme.of(context).textTheme.bodyMedium),
        const SizedBox(height: 16),
        const Card(
          child: Padding(
            padding: EdgeInsets.all(16),
            child: Text('Includes platform_super_admin (11 permissions) and platform_tenant_operator (6 permissions).'),
          ),
        ),
      ],
    );
  }
}
