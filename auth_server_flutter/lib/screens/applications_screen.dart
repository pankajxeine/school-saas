import 'package:flutter/material.dart';
import '../models/auth_models.dart';
import '../state/auth_controller.dart';
import '../theme/auth_theme.dart';
import '../widgets/auth_dialogs.dart';
import '../widgets/auth_ui.dart';
import '../widgets/status_text.dart';

class ApplicationsScreen extends StatelessWidget {
  const ApplicationsScreen({super.key, required this.controller});
  final AuthController controller;

  @override
  Widget build(BuildContext context) {
    final c = controller;
    final tenantApps = c.applications.where((a) => a.kind == ApplicationKind.tenant).length;
    final platApps = c.applications.where((a) => a.kind == ApplicationKind.platform).length;

    return ListView(
      padding: const EdgeInsets.fromLTRB(20, 18, 20, 32),
      children: [
        AuthPageHeader(
          schemaRef: 'auth_schema.applications',
          title: 'Applications Registry',
          subtitle: 'Top-level application boundaries. Platform apps prohibit tenant creation and restrict access strictly to operator roles.',
          accent: AuthPalette.sky,
          icon: Icons.apps_rounded,
          actions: [
            FilledButton.icon(
              style: FilledButton.styleFrom(backgroundColor: AuthPalette.sky),
              onPressed: () => AuthDialogs.showNewApplication(context, c),
              icon: const Icon(Icons.add, size: 17),
              label: const Text('New Application'),
            ),
          ],
        ),
        const SizedBox(height: 16),
        AuthStatsGrid(
          items: [
            AuthStatItem(label: 'Total Apps', value: '${c.applications.length}', sub: 'Registered issuers', icon: Icons.apps_rounded, color: AuthPalette.sky),
            AuthStatItem(label: 'Tenant Apps', value: '$tenantApps', sub: 'Own customer workspaces', icon: Icons.business_rounded, color: AuthPalette.teal),
            AuthStatItem(label: 'Platform Apps', value: '$platApps', sub: 'Zero tenants allowed', icon: Icons.admin_panel_settings_rounded, color: AuthPalette.violet),
            AuthStatItem(label: 'Active Status', value: '${c.applications.where((a) => a.status == "active").length}', sub: 'Live in token gate', icon: Icons.check_circle_rounded, color: AuthPalette.emerald),
          ],
        ),
        const SizedBox(height: 18),
        ...c.applications.map((a) {
          final isCurrent = a.id == c.activeAppId;
          final isPlatform = a.kind == ApplicationKind.platform;
          final tCount = c.tenants.where((t) => t.applicationId == a.id).length;
          final clCount = c.clients.where((cl) => cl.applicationId == a.id).length;
          final color = isPlatform ? AuthPalette.violet : AuthPalette.sky;
          return Padding(
            padding: const EdgeInsets.only(bottom: 12),
            child: AuthSectionCard(
              title: a.name,
              subtitle: '${a.code} · ${a.baseDomain ?? "internal-only"}',
              icon: isPlatform ? Icons.admin_panel_settings_rounded : Icons.apps_rounded,
              accent: color,
              trailing: Wrap(
                spacing: 8,
                crossAxisAlignment: WrapCrossAlignment.center,
                children: [
                  AuthTagPill(label: a.kind.name.toUpperCase(), color: color),
                  StatusText(status: a.status, compact: true),
                  if (isCurrent) const AuthTagPill(label: 'ACTIVE CONTEXT', color: AuthPalette.emerald, icon: Icons.check),
                ],
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  if (a.description.isNotEmpty) ...[
                    Text(a.description, style: TextStyle(fontSize: 13, color: Theme.of(context).colorScheme.onSurfaceVariant)),
                    const SizedBox(height: 12),
                  ],
                  Wrap(
                    spacing: 12,
                    runSpacing: 8,
                    crossAxisAlignment: WrapCrossAlignment.center,
                    children: [
                      AuthTagPill(label: '$tCount tenants', color: AuthPalette.teal, icon: Icons.business),
                      AuthTagPill(label: '$clCount OAuth clients', color: AuthPalette.indigo, icon: Icons.vpn_key),
                      if (!isCurrent)
                        OutlinedButton.icon(
                          onPressed: () => c.setActiveApp(a.id),
                          icon: const Icon(Icons.my_location_rounded, size: 15),
                          label: const Text('Set Context'),
                        ),
                      OutlinedButton.icon(
                        onPressed: () => c.setApplicationStatus(a.id, a.status == 'active' ? 'suspended' : 'active'),
                        icon: Icon(a.status == 'active' ? Icons.pause_circle_outline : Icons.play_circle_outline, size: 16),
                        label: Text(a.status == 'active' ? 'Suspend App' : 'Activate App'),
                      ),
                    ],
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
