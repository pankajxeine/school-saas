import 'package:flutter/material.dart';
import '../state/auth_controller.dart';


class OverviewScreen extends StatelessWidget {
  const OverviewScreen({super.key, required this.controller});
  final AuthController controller;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text('auth_schema v4 · 37 tables · 1 view · 52 functions', style: Theme.of(context).textTheme.bodySmall),
        const SizedBox(height: 4),
        Text('Identity Server Overview', style: Theme.of(context).textTheme.headlineMedium?.copyWith(fontWeight: FontWeight.w700)),
        const SizedBox(height: 4),
        Text('Central OAuth 2.0 / OIDC plane across applications, tenants, clients, and users.', style: Theme.of(context).textTheme.bodyMedium),
        const SizedBox(height: 16),
        Card(
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Wrap(
              spacing: 24,
              runSpacing: 12,
              children: [
                Text('Applications: ${controller.applications.length}'),
                Text('Tenants: ${controller.tenants.length}'),
                Text('OAuth Clients: ${controller.clients.length}'),
                Text('Active Sessions: ${controller.sessions.where((s) => !s.revoked).length}'),
              ],
            ),
          ),
        ),
      ],
    );
  }
}
