import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import '../bloc/auth_bloc.dart';
import '../bloc/auth_event.dart';
import '../bloc/auth_state.dart';
import '../models/auth_models.dart';
import '../theme/auth_theme.dart';
import '../widgets/auth_sheets.dart';
import '../widgets/auth_ui.dart';
import '../widgets/status_text.dart';

class ApplicationsScreen extends StatelessWidget {
  const ApplicationsScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return BlocBuilder<AuthBloc, AuthState>(
      builder: (context, st) {
        final bloc = context.read<AuthBloc>();
        final tenantApps = st.applications.where((a) => a.kind == ApplicationKind.tenant).length;
        final platApps = st.applications.where((a) => a.kind == ApplicationKind.platform).length;

        return ListView(
          padding: const EdgeInsets.fromLTRB(20, 18, 20, 32),
          children: [
            AuthPageHeader(
              schemaRef: 'auth_schema.applications',
              title: 'Applications Registry',
              subtitle: 'Top-level application boundaries. Platform apps prohibit tenant creation and restrict access strictly to operator roles.',
              icon: Icons.apps_outlined,
              actions: [
                FilledButton.icon(
                  onPressed: () => AuthSheets.showNewApplication(context),
                  icon: const Icon(Icons.add, size: 17),
                  label: const Text('New Application'),
                ),
              ],
            ),
            const SizedBox(height: 16),
            AuthStatsGrid(
              items: [
                AuthStatItem(label: 'Total Apps', value: '${st.applications.length}', sub: 'Registered issuers', icon: Icons.apps_outlined),
                AuthStatItem(label: 'Tenant Apps', value: '$tenantApps', sub: 'Own customer workspaces', icon: Icons.business_outlined),
                AuthStatItem(label: 'Platform Apps', value: '$platApps', sub: 'Zero tenants allowed', icon: Icons.admin_panel_settings_outlined),
                AuthStatItem(label: 'Active Status', value: '${st.applications.where((a) => a.status == "active").length}', sub: 'Live in token gate', icon: Icons.check_circle_outline, statusColor: AuthPalette.ok),
              ],
            ),
            const SizedBox(height: 16),
            ...st.applications.map((a) {
              final isCurrent = a.id == st.activeAppId;
              final isPlatform = a.kind == ApplicationKind.platform;
              final tCount = st.tenants.where((t) => t.applicationId == a.id).length;
              final clCount = st.clients.where((cl) => cl.applicationId == a.id).length;
              return Padding(
                padding: const EdgeInsets.only(bottom: 12),
                child: AuthSectionCard(
                  title: a.name,
                  subtitle: '${a.code} · ${a.baseDomain ?? "internal-only"}',
                  icon: isPlatform ? Icons.admin_panel_settings_outlined : Icons.apps_outlined,
                  trailing: Wrap(
                    spacing: 8,
                    crossAxisAlignment: WrapCrossAlignment.center,
                    children: [
                      AuthTagPill(label: a.kind.name.toUpperCase()),
                      StatusText(status: a.status, compact: true),
                      if (isCurrent) const AuthTagPill(label: 'ACTIVE CONTEXT', color: AuthPalette.ok, icon: Icons.check),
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
                        spacing: 10,
                        runSpacing: 8,
                        crossAxisAlignment: WrapCrossAlignment.center,
                        children: [
                          AuthTagPill(label: '$tCount tenants', icon: Icons.business_outlined),
                          AuthTagPill(label: '$clCount OAuth clients', icon: Icons.vpn_key_outlined),
                          if (!isCurrent)
                            OutlinedButton.icon(
                              onPressed: () => bloc.add(AuthActiveAppChanged(a.id)),
                              icon: const Icon(Icons.my_location_outlined, size: 15),
                              label: const Text('Set Context'),
                            ),
                          OutlinedButton.icon(
                            onPressed: () => bloc.add(ApplicationStatusChanged(a.id, a.status == 'active' ? 'suspended' : 'active')),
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
      },
    );
  }
}
