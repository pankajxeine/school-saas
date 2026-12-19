import 'package:flutter/material.dart';
import '../state/auth_controller.dart';
import '../widgets/status_text.dart';

class TenantsScreen extends StatelessWidget {
  const TenantsScreen({super.key, required this.controller});
  final AuthController controller;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text('auth_schema.tenant · tenant_security_policy · tg_tenant_application_kind', style: Theme.of(context).textTheme.bodySmall),
        const SizedBox(height: 4),
        Text('Tenant Workspaces', style: Theme.of(context).textTheme.headlineMedium?.copyWith(fontWeight: FontWeight.w700)),
        const SizedBox(height: 4),
        Text('Each tenant belongs to ONE tenant-kind application and receives a default security policy.', style: Theme.of(context).textTheme.bodyMedium),
        const SizedBox(height: 16),
        Card(
          child: Column(
            children: [
              for (final t in controller.tenants)
                ListTile(
                  title: Text('${t.name} (${t.code})'),
                  subtitle: Text('slug: ${t.slug} · v${t.sourceVersion}'),
                  trailing: StatusText(status: t.status),
                ),
            ],
          ),
        ),
      ],
    );
  }
}
