import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import '../bloc/auth_bloc.dart';
import '../bloc/auth_event.dart';
import '../bloc/auth_state.dart';
import '../theme/auth_theme.dart';
import '../widgets/auth_sheets.dart';
import '../widgets/auth_ui.dart';
import '../widgets/status_text.dart';

class SsoScreen extends StatelessWidget {
  const SsoScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return BlocBuilder<AuthBloc, AuthState>(
      builder: (context, st) {
        final bloc = context.read<AuthBloc>();
        final oidcCount = st.ssoConnections.where((s) => s.protocol == 'oidc').length;
        final samlCount = st.ssoConnections.where((s) => s.protocol == 'saml').length;

        return ListView(
          padding: const EdgeInsets.fromLTRB(20, 18, 20, 32),
          children: [
            AuthPageHeader(
              schemaRef: 'auth_schema.tenant_sso_connections',
              title: 'Upstream SSO Connections',
              subtitle: 'Route enterprise users automatically by email domain (home-realm discovery) to OIDC or SAML 2.0 identity providers.',
              icon: Icons.hub_outlined,
              actions: [
                FilledButton.icon(
                  onPressed: () => AuthSheets.showNewSso(context),
                  icon: const Icon(Icons.add, size: 17),
                  label: const Text('Add SSO IdP'),
                ),
              ],
            ),
            const SizedBox(height: 16),
            AuthStatsGrid(
              items: [
                AuthStatItem(label: 'Connections', value: '${st.ssoConnections.length}', sub: 'Configured IdPs', icon: Icons.hub_outlined),
                AuthStatItem(label: 'OIDC', value: '$oidcCount', sub: 'OpenID Connect', icon: Icons.link_outlined),
                AuthStatItem(label: 'SAML 2.0', value: '$samlCount', sub: 'Enterprise XML SSO', icon: Icons.shield_outlined),
                AuthStatItem(label: 'Active', value: '${st.ssoConnections.where((s) => s.enabled).length}', sub: 'Accepting logins', icon: Icons.toggle_on_outlined, statusColor: AuthPalette.ok),
              ],
            ),
            const SizedBox(height: 16),
            ...st.ssoConnections.map((s) {
              final tenant = st.tenants.firstWhere((t) => t.id == s.tenantId, orElse: () => st.tenants.first);
              return Padding(
                padding: const EdgeInsets.only(bottom: 12),
                child: AuthSectionCard(
                  title: s.displayName,
                  subtitle: '${tenant.name} · Issuer: ${s.issuer}',
                  icon: Icons.hub_outlined,
                  trailing: Wrap(
                    spacing: 8,
                    crossAxisAlignment: WrapCrossAlignment.center,
                    children: [
                      AuthTagPill(label: s.protocol.toUpperCase()),
                      StatusText(status: s.enabled ? 'enabled' : 'suspended', compact: true),
                      Switch(value: s.enabled, onChanged: (_) => bloc.add(SsoConnectionToggled(s.id))),
                    ],
                  ),
                  child: Wrap(
                    spacing: 8,
                    runSpacing: 6,
                    children: [
                      ...s.emailDomains.map((d) => AuthTagPill(label: '@$d', icon: Icons.alternate_email)),
                      AuthTagPill(label: 'key: ${s.encryptionKeyId}', icon: Icons.key_outlined),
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
