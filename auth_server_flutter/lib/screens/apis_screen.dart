import 'package:flutter/material.dart';
import '../models/auth_models.dart';
import '../state/auth_controller.dart';
import '../theme/auth_theme.dart';
import '../widgets/auth_dialogs.dart';
import '../widgets/auth_ui.dart';
import '../widgets/status_text.dart';

class ApisScreen extends StatelessWidget {
  const ApisScreen({super.key, required this.controller});
  final AuthController controller;

  void _promptAddScope(BuildContext context, ResourceApi api) {
    final ctrl = TextEditingController();
    showDialog<void>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: Text('Add Scope · ${api.name}'),
        content: TextField(controller: ctrl, decoration: const InputDecoration(labelText: 'Scope Code', hintText: 'invoices:write')),
        actions: [
          TextButton(onPressed: () => Navigator.of(ctx).pop(), child: const Text('Cancel')),
          FilledButton(
            onPressed: () {
              final s = ctrl.text.trim();
              if (s.isNotEmpty) controller.addApiScope(api.id, s);
              Navigator.of(ctx).pop();
            },
            child: const Text('Add Scope'),
          ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final c = controller;
    final totalScopes = c.apis.fold<int>(0, (s, a) => s + a.scopes.length);
    return ListView(
      padding: const EdgeInsets.fromLTRB(20, 18, 20, 32),
      children: [
        AuthPageHeader(
          schemaRef: 'auth_schema.resource_apis · api_scopes',
          title: 'Resource APIs & Scopes',
          subtitle: 'Define downstream audience identifiers, JWT or opaque access token formats, lifetimes, and granular scopes.',
          accent: AuthPalette.teal,
          icon: Icons.cloud_done_rounded,
          actions: [
            FilledButton.icon(
              style: FilledButton.styleFrom(backgroundColor: AuthPalette.teal),
              onPressed: () => AuthDialogs.showNewApi(context, c),
              icon: const Icon(Icons.add, size: 17),
              label: const Text('Register API'),
            ),
          ],
        ),
        const SizedBox(height: 16),
        AuthStatsGrid(
          items: [
            AuthStatItem(label: 'Resource APIs', value: '${c.apis.length}', sub: 'Registered audiences', icon: Icons.cloud_done_rounded, color: AuthPalette.teal),
            AuthStatItem(label: 'Total Scopes', value: '$totalScopes', sub: 'Granular permissions', icon: Icons.checklist_rounded, color: AuthPalette.indigo),
            AuthStatItem(label: 'JWT APIs', value: '${c.apis.where((a) => a.tokenFormat == "jwt").length}', sub: 'Self-contained tokens', icon: Icons.token_rounded, color: AuthPalette.sky),
            AuthStatItem(label: 'Opaque APIs', value: '${c.apis.where((a) => a.tokenFormat == "opaque").length}', sub: 'Introspected at edge', icon: Icons.lock_outline_rounded, color: AuthPalette.violet),
          ],
        ),
        const SizedBox(height: 18),
        ...c.apis.map((a) {
          final col = a.tokenFormat == 'jwt' ? AuthPalette.sky : AuthPalette.violet;
          return Padding(
            padding: const EdgeInsets.only(bottom: 12),
            child: AuthSectionCard(
              title: a.name,
              subtitle: '${a.identifier} · aud: ${a.audience}',
              icon: Icons.api_rounded,
              accent: col,
              trailing: Wrap(
                spacing: 8,
                children: [
                  AuthTagPill(label: a.tokenFormat.toUpperCase(), color: col),
                  AuthTagPill(label: 'TTL ${a.ttlSeconds}s', color: AuthPalette.amber),
                ],
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Wrap(
                    spacing: 8,
                    runSpacing: 6,
                    children: a.scopes.map((s) => AuthTagPill(label: s, color: AuthPalette.teal, icon: Icons.check)).toList(),
                  ),
                  const SizedBox(height: 12),
                  OutlinedButton.icon(
                    onPressed: () => _promptAddScope(context, a),
                    icon: const Icon(Icons.add, size: 15),
                    label: const Text('Add Scope'),
                  ),
                ],
              ),
            ),
          );
        }),
      ],
    );
  }
}
