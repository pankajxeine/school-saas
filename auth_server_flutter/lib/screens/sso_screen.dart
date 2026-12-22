import 'package:flutter/material.dart';
import '../state/auth_controller.dart';
import '../theme/auth_theme.dart';
import '../widgets/auth_dialogs.dart';
import '../widgets/auth_ui.dart';
import '../widgets/status_text.dart';

class SsoScreen extends StatelessWidget {
  const SsoScreen({super.key, required this.controller});
  final AuthController controller;

  @override
  Widget build(BuildContext context) {
    final c = controller;
    final oidcCount = c.ssoConnections.where((s) => s.protocol == 'oidc').length;
    final samlCount = c.ssoConnections.where((s) => s.protocol == 'saml').length;

    return ListView(
      padding: const EdgeInsets.fromLTRB(20, 18, 20, 32),
      children: [
        AuthPageHeader(
          schemaRef: 'auth_schema.tenant_sso_connections',
          title: 'Upstream SSO Connections',
          subtitle: 'Route enterprise users automatically by email domain (home-realm discovery) to OIDC or SAML 2.0 identity providers.',
          accent: AuthPalette.violet,
          icon: Icons.hub_rounded,
          actions: [
            FilledButton.icon(
              style: FilledButton.styleFrom(backgroundColor: AuthPalette.violet),
              onPressed: () => AuthDialogs.showNewSso(context, c),
              icon: const Icon(Icons.add, size: 17),
              label: const Text('Add SSO IdP'),
            ),
          ],
        ),
        const SizedBox(height: 16),
        AuthStatsGrid(
          items: [
            AuthStatItem(label: 'Connections', value: '${c.ssoConnections.length}', sub: 'Configured IdPs', icon: Icons.hub_rounded, color: AuthPalette.violet),
            AuthStatItem(label: 'OIDC', value: '$oidcCount', sub: 'OpenID Connect', icon: Icons.link_rounded, color: AuthPalette.sky),
            AuthStatItem(label: 'SAML 2.0', value: '$samlCount', sub: 'Enterprise XML SSO', icon: Icons.shield_rounded, color: AuthPalette.teal),
            AuthStatItem(label: 'Active', value: '${c.ssoConnections.where((s) => s.enabled).length}', sub: 'Accepting logins', icon: Icons.toggle_on_rounded, color: AuthPalette.emerald),
          ],
        ),
        const SizedBox(height: 18),
        ...c.ssoConnections.map((s) {
          final tenant = c.tenants.firstWhere((t) => t.id == s.tenantId, orElse: () => c.tenants.first);
          final color = s.protocol == 'oidc' ? AuthPalette.sky : AuthPalette.teal;
          return Padding(
            padding: const EdgeInsets.only(bottom: 12),
            child: AuthSectionCard(
              title: s.displayName,
              subtitle: '${tenant.name} · Issuer: ${s.issuer}',
              icon: Icons.hub_rounded,
              accent: color,
              trailing: Wrap(
                spacing: 8,
                crossAxisAlignment: WrapCrossAlignment.center,
                children: [
                  AuthTagPill(label: s.protocol.toUpperCase(), color: color),
                  StatusText(status: s.enabled ? 'enabled' : 'suspended', compact: true),
                  Switch(value: s.enabled, onChanged: (_) => c.toggleSso(s.id)),
                ],
              ),
              child: Wrap(
                spacing: 8,
                runSpacing: 6,
                children: [
                  ...s.emailDomains.map((d) => AuthTagPill(label: '@$d', color: AuthPalette.indigo, icon: Icons.alternate_email)),
                  AuthTagPill(label: 'key: ${s.encryptionKeyId}', color: AuthPalette.rose, icon: Icons.key_rounded),
                ],
              ),
            ),
          );
        }),
      ],
    );
  }
}
