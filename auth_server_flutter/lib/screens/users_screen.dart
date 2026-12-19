import 'package:flutter/material.dart';
import '../state/auth_controller.dart';
import '../widgets/status_text.dart';

class UsersScreen extends StatelessWidget {
  const UsersScreen({super.key, required this.controller});
  final AuthController controller;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text('auth_schema.users · tenant_membership · fn_effective_policy', style: Theme.of(context).textTheme.bodySmall),
        const SizedBox(height: 4),
        Text('Users & Memberships', style: Theme.of(context).textTheme.headlineMedium?.copyWith(fontWeight: FontWeight.w700)),
        const SizedBox(height: 4),
        Text('Global identity rows (one per email) with strictest effective credential policy across tenants.', style: Theme.of(context).textTheme.bodyMedium),
        const SizedBox(height: 16),
        Card(
          child: Column(
            children: [
              for (final u in controller.users)
                ListTile(
                  title: Text(u.displayName),
                  subtitle: Text('${u.email ?? "erased"} · MFA: ${u.mfaEnrolled}'),
                  trailing: StatusText(status: u.locked ? 'locked' : u.status),
                ),
            ],
          ),
        ),
      ],
    );
  }
}
