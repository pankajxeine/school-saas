import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import '../bloc/auth_bloc.dart';
import '../bloc/auth_event.dart';
import '../bloc/auth_state.dart';
import '../theme/auth_theme.dart';
import '../widgets/auth_sheets.dart';
import '../widgets/auth_ui.dart';
import '../widgets/status_text.dart';

class OverviewScreen extends StatelessWidget {
  const OverviewScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return BlocBuilder<AuthBloc, AuthState>(
      builder: (context, st) {
        final bloc = context.read<AuthBloc>();
        final primary = Theme.of(context).colorScheme.primary;
        final activeApps = st.applications.where((a) => a.status == 'active').length;
        final verifiedDomains = st.domains.where((d) => d.isVerified).length;
        final activeSessions = st.sessions.where((s) => !s.revoked).length;
        final backlogRows = st.reencryptionBacklog.fold<int>(0, (s, b) => s + b.rowCount);
        final allowedLogins = st.loginAttempts.where((l) => l.succeeded).length;
        final deniedLogins = st.loginAttempts.length - allowedLogins;
        final mfaUsers = st.users.where((u) => u.status != 'deleted' && u.mfaEnrolled).length;
        final liveUsers = st.users.where((u) => u.status != 'deleted').length;
        final wide = MediaQuery.sizeOf(context).width >= 980;

        return ListView(
          padding: const EdgeInsets.fromLTRB(20, 18, 20, 32),
          children: [
            AuthHeroCard(
              kicker: 'KEYLINE AUTH · AUTH_SCHEMA V4 · MULTI-TENANT OIDC / OAUTH 2.0',
              title: 'Identity & Policy Control Plane',
              subtitle: 'Manage applications, tenant workspaces, OAuth clients, OIDC discovery, MFA credentials, AES-256-GCM encryption keys, and visual automation workflows with BLoC state architecture.',
              primaryLabel: 'Open Workflows Builder',
              onPrimary: () => bloc.add(const AuthRouteChanged('/workflows')),
              secondaryLabel: 'Simulate Sign-In',
              onSecondary: () => bloc.add(const AuthRouteChanged('/signin')),
              tertiaryLabel: 'OIDC Discovery',
              onTertiary: () => bloc.add(const AuthRouteChanged('/oidc')),
              badges: [
                '${st.applications.length} Applications',
                '${st.tenants.length} Tenants',
                '${st.clients.length} OAuth Clients',
                '${st.workflows.where((w) => w.enabled).length} Active Flows',
                '$activeSessions Live Sessions',
              ],
            ),
            const SizedBox(height: 16),
            AuthStatsGrid(
              items: [
                AuthStatItem(
                  label: 'Applications',
                  value: '${st.applications.length}',
                  sub: '$activeApps active · tenant & platform',
                  icon: Icons.apps_outlined,
                  onTap: () => bloc.add(const AuthRouteChanged('/applications')),
                ),
                AuthStatItem(
                  label: 'Tenants & Domains',
                  value: '${st.tenants.length}',
                  sub: '$verifiedDomains/${st.domains.length} DNS verified',
                  icon: Icons.business_outlined,
                  onTap: () => bloc.add(const AuthRouteChanged('/tenants')),
                ),
                AuthStatItem(
                  label: 'OAuth Clients & APIs',
                  value: '${st.clients.length}',
                  sub: '${st.apis.length} resource APIs linked',
                  icon: Icons.vpn_key_outlined,
                  onTap: () => bloc.add(const AuthRouteChanged('/clients')),
                ),
                AuthStatItem(
                  label: 'Identities & MFA',
                  value: '$liveUsers',
                  sub: '$mfaUsers enrolled · $activeSessions sessions',
                  icon: Icons.fingerprint_outlined,
                  onTap: () => bloc.add(const AuthRouteChanged('/mfa')),
                ),
              ],
            ),
            const SizedBox(height: 12),
            AuthStatsGrid(
              items: [
                AuthStatItem(
                  label: 'SSO Connections',
                  value: '${st.ssoConnections.where((s) => s.enabled).length}',
                  sub: 'OIDC & SAML 2.0 upstream IdPs',
                  icon: Icons.hub_outlined,
                  onTap: () => bloc.add(const AuthRouteChanged('/sso')),
                ),
                AuthStatItem(
                  label: 'Encryption Backlog',
                  value: '$backlogRows',
                  sub: backlogRows == 0 ? 'All rows on active key' : 'Re-encrypt before retiring key',
                  icon: Icons.enhanced_encryption_outlined,
                  statusColor: backlogRows == 0 ? AuthPalette.ok : AuthPalette.warn,
                  onTap: () => bloc.add(const AuthRouteChanged('/keys')),
                ),
                AuthStatItem(
                  label: 'Automation Workflows',
                  value: '${st.workflows.length}',
                  sub: '${st.workflowRuns.length} dry-run traces recorded',
                  icon: Icons.account_tree_outlined,
                  onTap: () => bloc.add(const AuthRouteChanged('/workflows')),
                ),
                AuthStatItem(
                  label: 'Pending Outbox Events',
                  value: '${st.outboxEvents.where((o) => !o.published).length}',
                  sub: 'Transactional CRM sync relay',
                  icon: Icons.sync_outlined,
                  onTap: () => bloc.add(const AuthRouteChanged('/events')),
                ),
              ],
            ),
            const SizedBox(height: 16),
            AuthSectionCard(
              title: 'Identity Resolution Topology',
              subtitle: 'Every sign-in walks the strict 4-stage auth_schema v4 chain before issuing tokens',
              icon: Icons.route_outlined,
              trailing: Wrap(
                spacing: 8,
                children: [
                  OutlinedButton.icon(
                    onPressed: () => AuthSheets.showNewApplication(context),
                    icon: const Icon(Icons.add, size: 15),
                    label: const Text('New App'),
                  ),
                  FilledButton.icon(
                    onPressed: () => AuthSheets.showNewClient(context),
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
                    ('01', 'Application', '${st.applications.length} registered', 'tenant or platform kind', Icons.apps_outlined, '/applications'),
                    ('02', 'Tenant & Domain', '${st.tenants.length} workspaces', 'DNS TXT + SSO realm', Icons.business_outlined, '/tenants'),
                    ('03', 'Client & OIDC', '${st.clients.length} clients', 'PKCE · RS256 / ES256', Icons.vpn_key_outlined, '/oidc'),
                    ('04', 'User & Guard', '$liveUsers identities', 'MFA + Workflows + Session', Icons.verified_user_outlined, '/signin'),
                  ];
                  return Wrap(
                    spacing: 12,
                    runSpacing: 12,
                    children: steps.map((step) => SizedBox(
                          width: w,
                          child: InkWell(
                            borderRadius: BorderRadius.circular(8),
                            onTap: () => bloc.add(AuthRouteChanged(step.$6)),
                            child: Container(
                              padding: const EdgeInsets.all(14),
                              decoration: BoxDecoration(
                                color: primary.withValues(alpha: 0.04),
                                borderRadius: BorderRadius.circular(8),
                                border: Border.all(color: Theme.of(ctx).dividerColor),
                              ),
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Row(
                                    children: [
                                      Icon(step.$5, size: 18, color: primary),
                                      const Spacer(),
                                      Text(step.$1, style: TextStyle(fontSize: 11, fontWeight: FontWeight.w700, color: primary, fontFamily: 'monospace')),
                                    ],
                                  ),
                                  const SizedBox(height: 10),
                                  Text(step.$2, style: const TextStyle(fontSize: 13.8, fontWeight: FontWeight.w700)),
                                  const SizedBox(height: 2),
                                  Text(step.$3, style: TextStyle(fontSize: 12, fontWeight: FontWeight.w600, color: primary)),
                                  Text(step.$4, style: TextStyle(fontSize: 11.2, color: Theme.of(ctx).colorScheme.onSurfaceVariant)),
                                ],
                              ),
                            ),
                          ),
                        )).toList(),
                  );
                },
              ),
            ),
            const SizedBox(height: 16),
            if (wide)
              Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Expanded(child: _distributionCard(st, allowedLogins, deniedLogins, activeSessions)),
                  const SizedBox(width: 14),
                  Expanded(child: _workflowsLauncherCard(context, st)),
                ],
              )
            else ...[
              _distributionCard(st, allowedLogins, deniedLogins, activeSessions),
              const SizedBox(height: 14),
              _workflowsLauncherCard(context, st),
            ],
            const SizedBox(height: 16),
            _recentEventsCard(context, st),
          ],
        );
      },
    );
  }

  Widget _distributionCard(AuthState st, int allowed, int denied, int activeSessions) {
    return AuthSectionCard(
      title: 'Auth Plane Telemetry',
      subtitle: 'Live counts across identities, clients, and sign-in outcomes',
      icon: Icons.bar_chart_outlined,
      child: AuthMiniBarChart(
        labels: const ['Apps', 'Tenants', 'Clients', 'APIs', 'Users', 'Allow', 'Deny', 'Sess'],
        values: [
          st.applications.length,
          st.tenants.length,
          st.clients.length,
          st.apis.length,
          st.users.where((u) => u.status != 'deleted').length,
          allowed,
          denied,
          activeSessions,
        ],
      ),
    );
  }

  Widget _workflowsLauncherCard(BuildContext context, AuthState st) {
    final bloc = context.read<AuthBloc>();
    final primary = Theme.of(context).colorScheme.primary;
    return AuthSectionCard(
      title: 'Active Policy Workflows',
      subtitle: 'Automated CRUD guards running inside auth_schema hooks',
      icon: Icons.account_tree_outlined,
      trailing: TextButton(onPressed: () => bloc.add(const AuthRouteChanged('/workflows')), child: const Text('Open Builder')),
      child: Column(
        children: st.workflows.take(4).map((w) => Padding(
              padding: const EdgeInsets.only(bottom: 8),
              child: InkWell(
                borderRadius: BorderRadius.circular(7),
                onTap: () => bloc.add(const AuthRouteChanged('/workflows')),
                child: Container(
                  padding: const EdgeInsets.all(11),
                  decoration: BoxDecoration(
                    borderRadius: BorderRadius.circular(7),
                    border: Border.all(color: Theme.of(context).dividerColor),
                  ),
                  child: Row(
                    children: [
                      Icon(Icons.bolt_outlined, size: 17, color: primary),
                      const SizedBox(width: 10),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(w.name, maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w600)),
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

  Widget _recentEventsCard(BuildContext context, AuthState st) {
    final bloc = context.read<AuthBloc>();
    return AuthSectionCard(
      title: 'Recent Security Events & Sign-In Gate',
      subtitle: 'Append-only audit trail across tenants, keys, MFA, and OAuth clients',
      icon: Icons.history_outlined,
      trailing: TextButton(onPressed: () => bloc.add(const AuthRouteChanged('/events')), child: const Text('View Full Log')),
      child: Column(
        children: st.securityEvents.take(6).map((e) {
          final isAlert = e.eventType.contains('blocked') || e.eventType.contains('revoked') || e.eventType.contains('locked');
          return Container(
            padding: const EdgeInsets.symmetric(vertical: 9),
            decoration: BoxDecoration(border: Border(bottom: BorderSide(color: Theme.of(context).dividerColor.withValues(alpha: 0.6)))),
            child: Row(
              children: [
                AuthTagPill(
                  label: e.eventType,
                  color: isAlert ? AuthPalette.danger : null,
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Text('${e.userLabel} — ${e.details}', maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 12.5)),
                ),
                Text(e.occurredAt, style: TextStyle(fontSize: 11, fontFamily: 'monospace', color: Theme.of(context).colorScheme.onSurfaceVariant)),
              ],
            ),
          );
        }).toList(),
      ),
    );
  }
}
