import 'package:flutter/material.dart';
import '../state/auth_controller.dart';
import '../theme/auth_theme.dart';
import '../widgets/auth_dialogs.dart';
import '../widgets/auth_ui.dart';
import '../widgets/status_text.dart';

class OverviewScreen extends StatelessWidget {
  const OverviewScreen({super.key, required this.controller});
  final AuthController controller;

  @override
  Widget build(BuildContext context) {
    final c = controller;
    final activeApps = c.applications.where((a) => a.status == 'active').length;
    final verifiedDomains = c.domains.where((d) => d.isVerified).length;
    final activeSessions = c.sessions.where((s) => !s.revoked).length;
    final backlogRows = c.reencryptionBacklog.fold<int>(0, (s, b) => s + b.rowCount);
    final allowedLogins = c.loginAttempts.where((l) => l.succeeded).length;
    final deniedLogins = c.loginAttempts.length - allowedLogins;
    final mfaUsers = c.users.where((u) => u.status != 'deleted' && u.mfaEnrolled).length;
    final liveUsers = c.users.where((u) => u.status != 'deleted').length;
    final width = MediaQuery.sizeOf(context).width;
    final wide = width >= 980;

    return ListView(
      padding: const EdgeInsets.fromLTRB(20, 18, 20, 32),
      children: [
        AuthHeroCard(
          kicker: 'KEYLINE AUTH · AUTH_SCHEMA V4 · MULTI-TENANT OIDC / OAUTH 2.0',
          title: 'Identity & Policy Control Plane',
          subtitle: 'Manage applications, tenant workspaces, OAuth clients, OIDC discovery, MFA credentials, AES-256-GCM encryption keys, and visual automation workflows from one responsive console.',
          primaryLabel: 'Open Workflows Builder',
          onPrimary: () => c.setRoute('/workflows'),
          secondaryLabel: 'Simulate Sign-In',
          onSecondary: () => c.setRoute('/signin'),
          tertiaryLabel: 'OIDC Discovery',
          onTertiary: () => c.setRoute('/oidc'),
          badges: [
            '${c.applications.length} Applications',
            '${c.tenants.length} Tenants',
            '${c.clients.length} OAuth Clients',
            '${c.workflows.where((w) => w.enabled).length} Active Flows',
            '$activeSessions Live Sessions',
          ],
        ),
        const SizedBox(height: 18),
        AuthStatsGrid(
          items: [
            AuthStatItem(
              label: 'Applications',
              value: '${c.applications.length}',
              sub: '$activeApps active · tenant & platform',
              icon: Icons.apps_rounded,
              color: AuthPalette.sky,
              onTap: () => c.setRoute('/applications'),
            ),
            AuthStatItem(
              label: 'Tenants & Domains',
              value: '${c.tenants.length}',
              sub: '$verifiedDomains/${c.domains.length} DNS verified',
              icon: Icons.business_rounded,
              color: AuthPalette.teal,
              onTap: () => c.setRoute('/tenants'),
            ),
            AuthStatItem(
              label: 'OAuth Clients & APIs',
              value: '${c.clients.length}',
              sub: '${c.apis.length} resource APIs linked',
              icon: Icons.vpn_key_rounded,
              color: AuthPalette.indigo,
              onTap: () => c.setRoute('/clients'),
            ),
            AuthStatItem(
              label: 'Identities & MFA',
              value: '$liveUsers',
              sub: '$mfaUsers enrolled · $activeSessions sessions',
              icon: Icons.fingerprint_rounded,
              color: AuthPalette.emerald,
              onTap: () => c.setRoute('/mfa'),
            ),
          ],
        ),
        const SizedBox(height: 16),
        AuthStatsGrid(
          items: [
            AuthStatItem(
              label: 'SSO Connections',
              value: '${c.ssoConnections.where((s) => s.enabled).length}',
              sub: 'OIDC & SAML 2.0 upstream IdPs',
              icon: Icons.hub_rounded,
              color: AuthPalette.violet,
              onTap: () => c.setRoute('/sso'),
            ),
            AuthStatItem(
              label: 'Encryption Backlog',
              value: '$backlogRows',
              sub: backlogRows == 0 ? 'All rows on active key' : 'Re-encrypt before retiring key',
              icon: Icons.enhanced_encryption_rounded,
              color: backlogRows == 0 ? AuthPalette.emerald : AuthPalette.rose,
              onTap: () => c.setRoute('/keys'),
            ),
            AuthStatItem(
              label: 'Automation Workflows',
              value: '${c.workflows.length}',
              sub: '${c.workflowRuns.length} dry-run traces recorded',
              icon: Icons.account_tree_rounded,
              color: AuthPalette.amber,
              onTap: () => c.setRoute('/workflows'),
            ),
            AuthStatItem(
              label: 'Pending Outbox Events',
              value: '${c.outboxEvents.where((o) => !o.published).length}',
              sub: 'Transactional CRM sync relay',
              icon: Icons.sync_rounded,
              color: AuthPalette.cyan,
              onTap: () => c.setRoute('/events'),
            ),
          ],
        ),
        const SizedBox(height: 18),
        /* 4-Step Identity Plane Topology */
        AuthSectionCard(
          title: 'Identity Resolution Topology',
          subtitle: 'Every sign-in walks the strict 4-stage auth_schema v4 chain before issuing tokens',
          icon: Icons.route_rounded,
          accent: AuthPalette.indigo,
          trailing: Wrap(
            spacing: 8,
            children: [
              OutlinedButton.icon(
                onPressed: () => AuthDialogs.showNewApplication(context, c),
                icon: const Icon(Icons.add, size: 15),
                label: const Text('New App'),
              ),
              FilledButton.icon(
                onPressed: () => AuthDialogs.showNewClient(context, c),
                icon: const Icon(Icons.vpn_key_outlined, size: 15),
                label: const Text('New Client'),
              ),
            ],
          ),
          child: LayoutBuilder(
            builder: (ctx, box) {
              final cols = box.maxWidth >= 820 ? 4 : (box.maxWidth >= 460 ? 2 : 1);
              final w = (box.maxWidth - (cols - 1) * 12) / cols;
              final steps = [
                ('01', 'Application', '${c.applications.length} registered', 'tenant or platform kind', Icons.apps_rounded, AuthPalette.sky, '/applications'),
                ('02', 'Tenant & Domain', '${c.tenants.length} workspaces', 'DNS TXT + SSO realm', Icons.business_rounded, AuthPalette.teal, '/tenants'),
                ('03', 'Client & OIDC', '${c.clients.length} clients', 'PKCE · RS256 / ES256', Icons.vpn_key_rounded, AuthPalette.indigo, '/oidc'),
                ('04', 'User & Guard', '$liveUsers identities', 'MFA + Workflows + Session', Icons.verified_user_rounded, AuthPalette.violet, '/signin'),
              ];
              return Wrap(
                spacing: 12,
                runSpacing: 12,
                children: steps.map((st) => SizedBox(
                      width: w,
                      child: InkWell(
                        borderRadius: BorderRadius.circular(12),
                        onTap: () => c.setRoute(st.$7),
                        child: Container(
                          padding: const EdgeInsets.all(14),
                          decoration: BoxDecoration(
                            color: st.$6.withValues(alpha: 0.08),
                            borderRadius: BorderRadius.circular(12),
                            border: Border.all(color: st.$6.withValues(alpha: 0.28)),
                          ),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Row(
                                children: [
                                  Icon(st.$5, size: 19, color: st.$6),
                                  const Spacer(),
                                  Text(st.$1, style: TextStyle(fontSize: 11, fontWeight: FontWeight.w800, color: st.$6, fontFamily: 'monospace')),
                                ],
                              ),
                              const SizedBox(height: 10),
                              Text(st.$2, style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w800)),
                              const SizedBox(height: 2),
                              Text(st.$3, style: TextStyle(fontSize: 12, fontWeight: FontWeight.w700, color: st.$6)),
                              Text(st.$4, style: TextStyle(fontSize: 11.2, color: Theme.of(ctx).colorScheme.onSurfaceVariant)),
                            ],
                          ),
                        ),
                      ),
                    )).toList(),
              );
            },
          ),
        ),
        const SizedBox(height: 18),
        if (wide)
          Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Expanded(child: _distributionCard(c, allowedLogins, deniedLogins, activeSessions)),
              const SizedBox(width: 14),
              Expanded(child: _workflowsLauncherCard(c)),
            ],
          )
        else ...[
          _distributionCard(c, allowedLogins, deniedLogins, activeSessions),
          const SizedBox(height: 14),
          _workflowsLauncherCard(c),
        ],
        const SizedBox(height: 18),
        _recentEventsCard(context, c),
      ],
    );
  }

  Widget _distributionCard(AuthController c, int allowed, int denied, int activeSessions) {
    return AuthSectionCard(
      title: 'Auth Plane Telemetry',
      subtitle: 'Live counts across identities, tokens, clients, and sign-in gate outcomes',
      icon: Icons.bar_chart_rounded,
      accent: AuthPalette.teal,
      child: AuthMiniBarChart(
        labels: const ['Apps', 'Tenants', 'Clients', 'APIs', 'Users', 'Allow', 'Deny', 'Sess'],
        values: [
          c.applications.length,
          c.tenants.length,
          c.clients.length,
          c.apis.length,
          c.users.where((u) => u.status != 'deleted').length,
          allowed,
          denied,
          activeSessions,
        ],
        colors: const [
          AuthPalette.sky,
          AuthPalette.teal,
          AuthPalette.indigo,
          AuthPalette.cyan,
          AuthPalette.violet,
          AuthPalette.emerald,
          AuthPalette.rose,
          AuthPalette.amber,
        ],
      ),
    );
  }

  Widget _workflowsLauncherCard(AuthController c) {
    return AuthSectionCard(
      title: 'Active Policy Workflows',
      subtitle: 'Automated CRUD guards running inside auth_schema hooks',
      icon: Icons.account_tree_rounded,
      accent: AuthPalette.violet,
      trailing: TextButton(onPressed: () => c.setRoute('/workflows'), child: const Text('Open Builder')),
      child: Column(
        children: c.workflows.take(4).map((w) => Padding(
              padding: const EdgeInsets.only(bottom: 10),
              child: InkWell(
                borderRadius: BorderRadius.circular(10),
                onTap: () => c.setRoute('/workflows'),
                child: Container(
                  padding: const EdgeInsets.all(11),
                  decoration: BoxDecoration(
                    borderRadius: BorderRadius.circular(10),
                    border: Border.all(color: AuthPalette.violet.withValues(alpha: 0.25)),
                    color: AuthPalette.violet.withValues(alpha: 0.05),
                  ),
                  child: Row(
                    children: [
                      const Icon(Icons.bolt_rounded, size: 18, color: AuthPalette.violet),
                      const SizedBox(width: 10),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(w.name, maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w700)),
                            Text('${w.entity} · ${w.event} · ${w.nodes.length} nodes', style: const TextStyle(fontSize: 11, fontFamily: 'monospace')),
                          ],
                        ),
                      ),
                      StatusText(status: w.enabled ? 'active' : 'suspended', label: w.enabled ? 'On' : 'Off', compact: true),
                    ],
                  ),
                ),
              ),
            )).toList(),
      ),
    );
  }

  Widget _recentEventsCard(BuildContext context, AuthController c) {
    return AuthSectionCard(
      title: 'Recent Security Events & Sign-In Gate',
      subtitle: 'Append-only audit trail across tenants, keys, MFA, and OAuth clients',
      icon: Icons.history_rounded,
      accent: AuthPalette.cyan,
      trailing: TextButton(onPressed: () => c.setRoute('/events'), child: const Text('View Full Log')),
      child: Column(
        children: c.securityEvents.take(6).map((e) => Container(
              padding: const EdgeInsets.symmetric(vertical: 9),
              decoration: BoxDecoration(border: Border(bottom: BorderSide(color: Theme.of(context).dividerColor.withValues(alpha: 0.6)))),
              child: Row(
                children: [
                  AuthTagPill(
                    label: e.eventType,
                    color: e.eventType.contains('blocked') || e.eventType.contains('revoked') || e.eventType.contains('locked')
                        ? AuthPalette.rose
                        : (e.eventType.contains('key') || e.eventType.contains('mfa') ? AuthPalette.violet : AuthPalette.sky),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Text('${e.userLabel} — ${e.details}', maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 12.5)),
                  ),
                  Text(e.occurredAt, style: TextStyle(fontSize: 11, fontFamily: 'monospace', color: Theme.of(context).colorScheme.onSurfaceVariant)),
                ],
              ),
            )).toList(),
      ),
    );
  }
}
