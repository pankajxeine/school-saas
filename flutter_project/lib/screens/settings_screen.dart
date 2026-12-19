import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../state/workspace_controller.dart';

class SettingsScreen extends StatelessWidget {
  const SettingsScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final ctrl = context.watch<WorkspaceController>();
    final tenant = ctrl.activeTenant;
    return ListView(
      padding: const EdgeInsets.all(24),
      children: [
        Card(
          child: SwitchListTile(
            contentPadding: const EdgeInsets.symmetric(horizontal: 20, vertical: 8),
            title: const Text('Dark Theme (Material 3)', style: TextStyle(fontWeight: FontWeight.w700)),
            subtitle: const Text('Persists automatically across Web, Android, iOS, and Windows.'),
            value: ctrl.themeMode == ThemeMode.dark,
            onChanged: (_) => ctrl.toggleTheme(),
          ),
        ),
        const SizedBox(height: 12),
        Card(
          child: ListTile(
            contentPadding: const EdgeInsets.all(20),
            title: Text(tenant.name, style: const TextStyle(fontWeight: FontWeight.w700)),
            subtitle: Text('Domain: ${tenant.domain} · Region: ${tenant.region} · SSO: ${tenant.ssoEnforced ? 'Enforced' : 'Optional'}'),
          ),
        ),
      ],
    );
  }
}
