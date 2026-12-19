import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:provider/provider.dart';

import '../state/workspace_controller.dart';

class LandingScreen extends StatelessWidget {
  const LandingScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final ctrl = context.watch<WorkspaceController>();
    final scheme = Theme.of(context).colorScheme;
    return Scaffold(
      appBar: AppBar(
        title: const Text('SaaS Admin', style: TextStyle(fontWeight: FontWeight.w700)),
        actions: [
          TextButton(
            onPressed: () => context.go('/settings'),
            child: const Text('Theme'),
          ),
          const SizedBox(width: 8),
          FilledButton(
            onPressed: () => context.go('/overview'),
            child: const Text('Enter Workspace'),
          ),
          const SizedBox(width: 16),
        ],
      ),
      body: Center(
        child: ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 880),
          child: Padding(
            padding: const EdgeInsets.all(24),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  'Welcome to SaaS Admin\nand Workspace.',
                  style: Theme.of(context).textTheme.displaySmall?.copyWith(fontWeight: FontWeight.w800),
                ),
                const SizedBox(height: 16),
                Text(
                  'Single Flutter Material 3 codebase targeting Web, Android, iOS, and Windows with adaptive navigation, multi-tenant switching, RBAC, feature flags, and persistent Light/Dark themes.',
                  style: TextStyle(fontSize: 16, height: 1.5, color: scheme.onSurfaceVariant),
                ),
                const SizedBox(height: 28),
                Wrap(
                  spacing: 12,
                  runSpacing: 12,
                  children: [
                    FilledButton.icon(
                      onPressed: () => context.go('/overview'),
                      icon: const Icon(Icons.arrow_forward_rounded),
                      label: const Text('Enter the Application'),
                    ),
                    OutlinedButton.icon(
                      onPressed: ctrl.toggleTheme,
                      icon: Icon(ctrl.themeMode == ThemeMode.dark ? Icons.light_mode_outlined : Icons.dark_mode_outlined),
                      label: Text(ctrl.themeMode == ThemeMode.dark ? 'Light Theme' : 'Dark Theme'),
                    ),
                  ],
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
