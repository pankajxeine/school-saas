/* Keyline Auth Flutter — Core 8 screens refactored to Steel-Teal monochrome, adaptive sheets & BLoC pattern. */
export function addAuthCoreScreens(add) {
  add('lib/screens/overview_screen.dart', 'Screens (15)', 'dart', 'Steel-Teal overview dashboard backed by AuthBloc with topology pipeline, bar chart, active flows & audit stream', `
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
                '\${st.applications.length} Applications',
                '\${st.tenants.length} Tenants',
                '\${st.clients.length} OAuth Clients',
                '\${st.workflows.where((w) => w.enabled).length} Active Flows',
                '\$activeSessions Live Sessions',
              ],
            ),
            const SizedBox(height: 16),
            AuthStatsGrid(
              items: [
                AuthStatItem(
                  label: 'Applications',
                  value: '\${st.applications.length}',
                  sub: '\$activeApps active · tenant & platform',
                  icon: Icons.apps_outlined,
                  onTap: () => bloc.add(const AuthRouteChanged('/applications')),
                ),
                AuthStatItem(
                  label: 'Tenants & Domains',
                  value: '\${st.tenants.length}',
                  sub: '\$verifiedDomains/\${st.domains.length} DNS verified',
                  icon: Icons.business_outlined,
                  onTap: () => bloc.add(const AuthRouteChanged('/tenants')),
                ),
                AuthStatItem(
                  label: 'OAuth Clients & APIs',
                  value: '\${st.clients.length}',
                  sub: '\${st.apis.length} resource APIs linked',
                  icon: Icons.vpn_key_outlined,
                  onTap: () => bloc.add(const AuthRouteChanged('/clients')),
                ),
                AuthStatItem(
                  label: 'Identities & MFA',
                  value: '\$liveUsers',
                  sub: '\$mfaUsers enrolled · \$activeSessions sessions',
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
                  value: '\${st.ssoConnections.where((s) => s.enabled).length}',
                  sub: 'OIDC & SAML 2.0 upstream IdPs',
                  icon: Icons.hub_outlined,
                  onTap: () => bloc.add(const AuthRouteChanged('/sso')),
                ),
                AuthStatItem(
                  label: 'Encryption Backlog',
                  value: '\$backlogRows',
                  sub: backlogRows == 0 ? 'All rows on active key' : 'Re-encrypt before retiring key',
                  icon: Icons.enhanced_encryption_outlined,
                  statusColor: backlogRows == 0 ? AuthPalette.ok : AuthPalette.warn,
                  onTap: () => bloc.add(const AuthRouteChanged('/keys')),
                ),
                AuthStatItem(
                  label: 'Automation Workflows',
                  value: '\${st.workflows.length}',
                  sub: '\${st.workflowRuns.length} dry-run traces recorded',
                  icon: Icons.account_tree_outlined,
                  onTap: () => bloc.add(const AuthRouteChanged('/workflows')),
                ),
                AuthStatItem(
                  label: 'Pending Outbox Events',
                  value: '\${st.outboxEvents.where((o) => !o.published).length}',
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
                    ('01', 'Application', '\${st.applications.length} registered', 'tenant or platform kind', Icons.apps_outlined, '/applications'),
                    ('02', 'Tenant & Domain', '\${st.tenants.length} workspaces', 'DNS TXT + SSO realm', Icons.business_outlined, '/tenants'),
                    ('03', 'Client & OIDC', '\${st.clients.length} clients', 'PKCE · RS256 / ES256', Icons.vpn_key_outlined, '/oidc'),
                    ('04', 'User & Guard', '\$liveUsers identities', 'MFA + Workflows + Session', Icons.verified_user_outlined, '/signin'),
                  ];
                  return Wrap(
                    spacing: 12,
                    runSpacing: 12,
                    children: steps.map((step) => SizedBox(
                          width: w,
                          child: InkWell(
                            borderRadius: BorderRadius.circular(8),
                            onTap: () => bloc.add(AuthRouteChanged(step.\$6)),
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
                                      Icon(step.\$5, size: 18, color: primary),
                                      const Spacer(),
                                      Text(step.\$1, style: TextStyle(fontSize: 11, fontWeight: FontWeight.w700, color: primary, fontFamily: 'monospace')),
                                    ],
                                  ),
                                  const SizedBox(height: 10),
                                  Text(step.\$2, style: const TextStyle(fontSize: 13.8, fontWeight: FontWeight.w700)),
                                  const SizedBox(height: 2),
                                  Text(step.\$3, style: TextStyle(fontSize: 12, fontWeight: FontWeight.w600, color: primary)),
                                  Text(step.\$4, style: TextStyle(fontSize: 11.2, color: Theme.of(ctx).colorScheme.onSurfaceVariant)),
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
                            Text('\${w.entity} · \${w.event} · \${w.nodes.length} nodes', style: const TextStyle(fontSize: 11, fontFamily: 'monospace')),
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
                  child: Text('\${e.userLabel} — \${e.details}', maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 12.5)),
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
`);

  add('lib/screens/applications_screen.dart', 'Screens (15)', 'dart', 'Applications registry screen using AuthBloc and adaptive right/bottom sheet', `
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
                AuthStatItem(label: 'Total Apps', value: '\${st.applications.length}', sub: 'Registered issuers', icon: Icons.apps_outlined),
                AuthStatItem(label: 'Tenant Apps', value: '\$tenantApps', sub: 'Own customer workspaces', icon: Icons.business_outlined),
                AuthStatItem(label: 'Platform Apps', value: '\$platApps', sub: 'Zero tenants allowed', icon: Icons.admin_panel_settings_outlined),
                AuthStatItem(label: 'Active Status', value: '\${st.applications.where((a) => a.status == "active").length}', sub: 'Live in token gate', icon: Icons.check_circle_outline, statusColor: AuthPalette.ok),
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
                  subtitle: '\${a.code} · \${a.baseDomain ?? "internal-only"}',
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
                          AuthTagPill(label: '\$tCount tenants', icon: Icons.business_outlined),
                          AuthTagPill(label: '\$clCount OAuth clients', icon: Icons.vpn_key_outlined),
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
`);

  add('lib/screens/tenants_screen.dart', 'Screens (15)', 'dart', 'Tenants & security policy screen using AuthBloc and adaptive right/bottom sheets', `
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

class TenantsScreen extends StatelessWidget {
  const TenantsScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return BlocBuilder<AuthBloc, AuthState>(
      builder: (context, st) {
        final bloc = context.read<AuthBloc>();
        final activeApp = st.activeApp;
        final mfaCount = st.tenants.where((t) => st.policyForTenant(t.id).mfaRequired).length;

        return ListView(
          padding: const EdgeInsets.fromLTRB(20, 18, 20, 32),
          children: [
            AuthPageHeader(
              schemaRef: 'auth_schema.tenants · tenant_security_policies',
              title: 'Tenants & Security Policies',
              subtitle: 'Each tenant belongs to exactly one tenant-kind application and carries its own MFA, password, lockout, and session lifetime policy.',
              icon: Icons.business_outlined,
              actions: [
                FilledButton.icon(
                  onPressed: () => AuthSheets.showNewTenant(context),
                  icon: const Icon(Icons.add_business_outlined, size: 17),
                  label: const Text('New Tenant'),
                ),
              ],
            ),
            const SizedBox(height: 16),
            if (activeApp.kind == ApplicationKind.platform)
              Container(
                margin: const EdgeInsets.only(bottom: 14),
                padding: const EdgeInsets.all(13),
                decoration: BoxDecoration(
                  color: AuthPalette.warn.withValues(alpha: 0.09),
                  borderRadius: BorderRadius.circular(8),
                  border: Border.all(color: AuthPalette.warn.withValues(alpha: 0.35)),
                ),
                child: const Row(
                  children: [
                    Icon(Icons.shield_outlined, color: AuthPalette.warn),
                    SizedBox(width: 10),
                    Expanded(
                      child: Text(
                        'Active context is a PLATFORM application. Database trigger trg_tenants_require_tenant_app rejects creating tenants under it.',
                        style: TextStyle(fontSize: 12.5, fontWeight: FontWeight.w600, color: AuthPalette.warn),
                      ),
                    ),
                  ],
                ),
              ),
            AuthStatsGrid(
              items: [
                AuthStatItem(label: 'Total Tenants', value: '\${st.tenants.length}', sub: 'Customer workspaces', icon: Icons.business_outlined),
                AuthStatItem(label: 'Active', value: '\${st.tenants.where((t) => t.status == "active").length}', sub: 'Allowed in sign-in gate', icon: Icons.check_circle_outline, statusColor: AuthPalette.ok),
                AuthStatItem(label: 'MFA Enforced', value: '\$mfaCount', sub: 'Require 2nd factor', icon: Icons.security_outlined),
                AuthStatItem(label: 'Memberships', value: '\${st.memberships.length}', sub: 'Linked global identities', icon: Icons.group_outlined),
              ],
            ),
            const SizedBox(height: 16),
            ...st.tenants.map((t) {
              final p = st.policyForTenant(t.id);
              final app = st.applications.firstWhere((a) => a.id == t.applicationId, orElse: () => st.applications.first);
              final memberCount = st.memberships.where((m) => m.tenantId == t.id && m.status == 'active').length;
              return Padding(
                padding: const EdgeInsets.only(bottom: 12),
                child: AuthSectionCard(
                  title: t.name,
                  subtitle: '\${app.name} · slug: \${t.slug} · CRM: \${t.crmTenantId} (v\${t.sourceVersion})',
                  icon: Icons.apartment_outlined,
                  trailing: StatusText(status: t.status, compact: true),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Wrap(
                        spacing: 8,
                        runSpacing: 6,
                        children: [
                          AuthTagPill(label: p.mfaRequired ? 'MFA Required' : 'MFA Optional', color: p.mfaRequired ? AuthPalette.ok : AuthPalette.warn),
                          AuthTagPill(label: 'Min \${p.passwordMinLength} chars'),
                          AuthTagPill(label: 'Lockout \${p.lockoutThreshold}x/\${p.lockoutMinutes}m'),
                          AuthTagPill(label: 'Idle \${p.sessionIdleMinutes}m · Max \${p.sessionMaxHours}h'),
                          AuthTagPill(label: '\$memberCount active members'),
                        ],
                      ),
                      const SizedBox(height: 12),
                      Wrap(
                        spacing: 10,
                        runSpacing: 8,
                        children: [
                          FilledButton.tonalIcon(
                            onPressed: () => AuthSheets.showEditTenantPolicy(context, t),
                            icon: const Icon(Icons.tune_outlined, size: 16),
                            label: const Text('Edit Security Policy'),
                          ),
                          OutlinedButton.icon(
                            onPressed: () => bloc.add(TenantStatusChanged(t.id, t.status == 'active' ? 'suspended' : 'active')),
                            icon: Icon(t.status == 'active' ? Icons.block : Icons.restore, size: 16),
                            label: Text(t.status == 'active' ? 'Suspend Tenant' : 'Reactivate Tenant'),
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
`);

  add('lib/screens/domains_screen.dart', 'Screens (15)', 'dart', 'Domains & DNS verification screen using AuthBloc and adaptive right/bottom sheet', `
import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import '../bloc/auth_bloc.dart';
import '../bloc/auth_event.dart';
import '../bloc/auth_state.dart';
import '../theme/auth_theme.dart';
import '../widgets/auth_sheets.dart';
import '../widgets/auth_ui.dart';
import '../widgets/status_text.dart';

class DomainsScreen extends StatelessWidget {
  const DomainsScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return BlocBuilder<AuthBloc, AuthState>(
      builder: (context, st) {
        final bloc = context.read<AuthBloc>();
        final verified = st.domains.where((d) => d.isVerified).length;
        final primaries = st.domains.where((d) => d.isPrimary).length;

        return ListView(
          padding: const EdgeInsets.fromLTRB(20, 18, 20, 32),
          children: [
            AuthPageHeader(
              schemaRef: 'auth_schema.tenant_domains',
              title: 'Domains & DNS Verification',
              subtitle: 'Custom hostnames require DNS TXT verification before promoting to primary tenant issuer domain.',
              icon: Icons.dns_outlined,
              actions: [
                FilledButton.icon(
                  onPressed: () => AuthSheets.showNewDomain(context),
                  icon: const Icon(Icons.add_link_outlined, size: 17),
                  label: const Text('Add Domain'),
                ),
              ],
            ),
            const SizedBox(height: 16),
            AuthStatsGrid(
              items: [
                AuthStatItem(label: 'Hostnames', value: '\${st.domains.length}', sub: 'Across all tenants', icon: Icons.dns_outlined),
                AuthStatItem(label: 'Verified', value: '\$verified', sub: 'DNS TXT confirmed', icon: Icons.verified_outlined, statusColor: AuthPalette.ok),
                AuthStatItem(label: 'Pending DNS', value: '\${st.domains.length - verified}', sub: 'Awaiting TXT record', icon: Icons.hourglass_top_outlined, statusColor: st.domains.length - verified > 0 ? AuthPalette.warn : AuthPalette.ok),
                AuthStatItem(label: 'Primary Domains', value: '\$primaries', sub: 'One per tenant', icon: Icons.star_outline),
              ],
            ),
            const SizedBox(height: 16),
            ...st.domains.map((d) {
              final tenant = st.tenants.firstWhere((t) => t.id == d.tenantId, orElse: () => st.tenants.first);
              return Padding(
                padding: const EdgeInsets.only(bottom: 12),
                child: AuthSectionCard(
                  title: d.hostname,
                  subtitle: 'Tenant: \${tenant.name} · TXT: _keyline-verify.\${d.hostname}',
                  icon: d.isPrimary ? Icons.star_outline : Icons.language_outlined,
                  trailing: Wrap(
                    spacing: 8,
                    children: [
                      AuthTagPill(label: d.domainType.toUpperCase()),
                      if (d.isPrimary) const AuthTagPill(label: 'PRIMARY', icon: Icons.star_outline),
                      StatusText(status: d.isVerified ? 'verified' : 'pending', compact: true),
                    ],
                  ),
                  child: Wrap(
                    spacing: 10,
                    runSpacing: 8,
                    children: [
                      if (!d.isVerified)
                        FilledButton.icon(
                          onPressed: () => bloc.add(DomainVerified(d.id)),
                          icon: const Icon(Icons.verified_outlined, size: 16),
                          label: const Text('Verify DNS TXT'),
                        ),
                      if (d.isVerified && !d.isPrimary)
                        OutlinedButton.icon(
                          onPressed: () => bloc.add(DomainSetPrimary(d.id)),
                          icon: const Icon(Icons.star_outline, size: 16),
                          label: const Text('Set as Primary'),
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
`);

  add('lib/screens/sso_screen.dart', 'Screens (15)', 'dart', 'Upstream SSO connections screen using AuthBloc and adaptive right/bottom sheet', `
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
                AuthStatItem(label: 'Connections', value: '\${st.ssoConnections.length}', sub: 'Configured IdPs', icon: Icons.hub_outlined),
                AuthStatItem(label: 'OIDC', value: '\$oidcCount', sub: 'OpenID Connect', icon: Icons.link_outlined),
                AuthStatItem(label: 'SAML 2.0', value: '\$samlCount', sub: 'Enterprise XML SSO', icon: Icons.shield_outlined),
                AuthStatItem(label: 'Active', value: '\${st.ssoConnections.where((s) => s.enabled).length}', sub: 'Accepting logins', icon: Icons.toggle_on_outlined, statusColor: AuthPalette.ok),
              ],
            ),
            const SizedBox(height: 16),
            ...st.ssoConnections.map((s) {
              final tenant = st.tenants.firstWhere((t) => t.id == s.tenantId, orElse: () => st.tenants.first);
              return Padding(
                padding: const EdgeInsets.only(bottom: 12),
                child: AuthSectionCard(
                  title: s.displayName,
                  subtitle: '\${tenant.name} · Issuer: \${s.issuer}',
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
                      ...s.emailDomains.map((d) => AuthTagPill(label: '@\$d', icon: Icons.alternate_email)),
                      AuthTagPill(label: 'key: \${s.encryptionKeyId}', icon: Icons.key_outlined),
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
`);

  add('lib/screens/clients_screen.dart', 'Screens (15)', 'dart', 'OAuth 2.0 client registry using AuthBloc and adaptive right/bottom sheets for create & inspect/link API', `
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

class ClientsScreen extends StatefulWidget {
  const ClientsScreen({super.key});

  @override
  State<ClientsScreen> createState() => _ClientsScreenState();
}

class _ClientsScreenState extends State<ClientsScreen> {
  String _filter = 'All';

  @override
  Widget build(BuildContext context) {
    return BlocBuilder<AuthBloc, AuthState>(
      builder: (context, st) {
        final bloc = context.read<AuthBloc>();
        final filtered = st.clients.where((cl) {
          if (_filter == 'All') return true;
          return cl.profile.name.toUpperCase() == _filter;
        }).toList();

        return ListView(
          padding: const EdgeInsets.fromLTRB(20, 18, 20, 32),
          children: [
            AuthPageHeader(
              schemaRef: 'auth_schema.oauth_clients · fn_valid_redirect_uris',
              title: 'OAuth 2.0 Clients',
              subtitle: 'Manage Web (confidential), Native/Flutter (public + PKCE), and M2M API (zero redirects) clients with secret rotation and API linking.',
              icon: Icons.vpn_key_outlined,
              actions: [
                FilledButton.icon(
                  onPressed: () => AuthSheets.showNewClient(context),
                  icon: const Icon(Icons.add, size: 17),
                  label: const Text('New Client'),
                ),
              ],
            ),
            const SizedBox(height: 16),
            AuthStatsGrid(
              items: [
                AuthStatItem(label: 'All Clients', value: '\${st.clients.length}', sub: 'Registered OAuth apps', icon: Icons.vpn_key_outlined),
                AuthStatItem(label: 'Web', value: '\${st.clients.where((x) => x.profile == ClientProfile.web).length}', sub: 'HTTPS confidential', icon: Icons.web_outlined),
                AuthStatItem(label: 'Native', value: '\${st.clients.where((x) => x.profile == ClientProfile.native).length}', sub: 'Public + PKCE S256', icon: Icons.phone_android_outlined),
                AuthStatItem(label: 'M2M API', value: '\${st.clients.where((x) => x.profile == ClientProfile.api).length}', sub: 'Zero redirect URIs', icon: Icons.api_outlined),
              ],
            ),
            const SizedBox(height: 14),
            AuthFilterBar(
              tabs: const ['All', 'WEB', 'NATIVE', 'API'],
              selected: _filter,
              onSelected: (v) => setState(() => _filter = v),
            ),
            const SizedBox(height: 14),
            ...filtered.map((cl) {
              return Padding(
                padding: const EdgeInsets.only(bottom: 12),
                child: AuthSectionCard(
                  title: cl.name,
                  subtitle: 'client_id: \${cl.clientId} · \${cl.kind.name} · auth: \${cl.authMethod}',
                  icon: cl.profile == ClientProfile.native ? Icons.phone_android_outlined : (cl.profile == ClientProfile.api ? Icons.api_outlined : Icons.web_outlined),
                  trailing: Wrap(
                    spacing: 8,
                    children: [
                      AuthTagPill(label: cl.profile.name.toUpperCase()),
                      if (cl.pkceRequired) const AuthTagPill(label: 'PKCE S256', color: AuthPalette.ok),
                      StatusText(status: cl.status, compact: true),
                    ],
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Wrap(
                        spacing: 8,
                        runSpacing: 6,
                        children: [
                          ...cl.grantTypes.map((g) => AuthTagPill(label: g)),
                          AuthTagPill(label: '\${cl.linkedApiIds.length} linked APIs', icon: Icons.link),
                          if (cl.encryptionKeyId != null) AuthTagPill(label: 'key: \${cl.encryptionKeyId}', icon: Icons.key_outlined),
                        ],
                      ),
                      const SizedBox(height: 12),
                      Wrap(
                        spacing: 10,
                        runSpacing: 8,
                        children: [
                          FilledButton.tonalIcon(
                            onPressed: () => AuthSheets.showInspectClient(context, cl),
                            icon: const Icon(Icons.visibility_outlined, size: 16),
                            label: const Text('Inspect & Link API'),
                          ),
                          if (cl.kind == ClientKind.confidential)
                            OutlinedButton.icon(
                              onPressed: () => bloc.add(ClientSecretRotated(cl.clientId)),
                              icon: const Icon(Icons.refresh_outlined, size: 16),
                              label: const Text('Rotate Secret'),
                            ),
                          OutlinedButton.icon(
                            onPressed: () => bloc.add(ClientStatusChanged(cl.clientId, cl.status == 'active' ? 'revoked' : 'active')),
                            icon: Icon(cl.status == 'active' ? Icons.block : Icons.restore, size: 16),
                            label: Text(cl.status == 'active' ? 'Revoke' : 'Restore'),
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
`);

  add('lib/screens/apis_screen.dart', 'Screens (15)', 'dart', 'Resource API server registry using AuthBloc and adaptive right/bottom sheets', `
import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import '../bloc/auth_bloc.dart';
import '../bloc/auth_state.dart';
import '../widgets/auth_sheets.dart';
import '../widgets/auth_ui.dart';
import '../widgets/status_text.dart';

class ApisScreen extends StatelessWidget {
  const ApisScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return BlocBuilder<AuthBloc, AuthState>(
      builder: (context, st) {
        final totalScopes = st.apis.fold<int>(0, (s, a) => s + a.scopes.length);
        return ListView(
          padding: const EdgeInsets.fromLTRB(20, 18, 20, 32),
          children: [
            AuthPageHeader(
              schemaRef: 'auth_schema.resource_apis · api_scopes',
              title: 'Resource APIs & Scopes',
              subtitle: 'Define downstream audience identifiers, JWT or opaque access token formats, lifetimes, and granular scopes.',
              icon: Icons.cloud_done_outlined,
              actions: [
                FilledButton.icon(
                  onPressed: () => AuthSheets.showNewApi(context),
                  icon: const Icon(Icons.add, size: 17),
                  label: const Text('Register API'),
                ),
              ],
            ),
            const SizedBox(height: 16),
            AuthStatsGrid(
              items: [
                AuthStatItem(label: 'Resource APIs', value: '\${st.apis.length}', sub: 'Registered audiences', icon: Icons.cloud_done_outlined),
                AuthStatItem(label: 'Total Scopes', value: '\$totalScopes', sub: 'Granular permissions', icon: Icons.checklist_outlined),
                AuthStatItem(label: 'JWT APIs', value: '\${st.apis.where((a) => a.tokenFormat == "jwt").length}', sub: 'Self-contained tokens', icon: Icons.token_outlined),
                AuthStatItem(label: 'Opaque APIs', value: '\${st.apis.where((a) => a.tokenFormat == "opaque").length}', sub: 'Introspected at edge', icon: Icons.lock_outline),
              ],
            ),
            const SizedBox(height: 16),
            ...st.apis.map((a) => Padding(
                  padding: const EdgeInsets.only(bottom: 12),
                  child: AuthSectionCard(
                    title: a.name,
                    subtitle: '\${a.identifier} · aud: \${a.audience}',
                    icon: Icons.api_outlined,
                    trailing: Wrap(
                      spacing: 8,
                      children: [
                        AuthTagPill(label: a.tokenFormat.toUpperCase()),
                        AuthTagPill(label: 'TTL \${a.ttlSeconds}s'),
                      ],
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Wrap(
                          spacing: 8,
                          runSpacing: 6,
                          children: a.scopes.map((s) => AuthTagPill(label: s, icon: Icons.check)).toList(),
                        ),
                        const SizedBox(height: 12),
                        OutlinedButton.icon(
                          onPressed: () => AuthSheets.showAddScope(context, a),
                          icon: const Icon(Icons.add, size: 15),
                          label: const Text('Add Scope'),
                        ),
                      ],
                    ),
                  ),
                )),
          ],
        );
      },
    );
  }
}
`);

  add('lib/screens/oidc_config_screen.dart', 'Screens (15)', 'dart', 'OpenID Connect discovery configuration screen backed by AuthBloc', `
import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import '../bloc/auth_bloc.dart';
import '../bloc/auth_event.dart';
import '../bloc/auth_state.dart';
import '../widgets/auth_ui.dart';
import '../widgets/status_text.dart';

class OidcConfigScreen extends StatelessWidget {
  const OidcConfigScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return BlocBuilder<AuthBloc, AuthState>(
      builder: (context, st) {
        final bloc = context.read<AuthBloc>();
        final cfg = st.oidcConfig;
        final discoveryJson = const JsonEncoder.withIndent('  ').convert({
          'issuer': cfg.issuer,
          'authorization_endpoint': cfg.authorizationEndpoint,
          'token_endpoint': cfg.tokenEndpoint,
          'userinfo_endpoint': cfg.userinfoEndpoint,
          'jwks_uri': cfg.jwksUri,
          'grant_types_supported': cfg.supportedGrants,
          'response_types_supported': cfg.supportedResponseTypes,
          'id_token_signing_alg_values_supported': [cfg.signingAlg],
          'code_challenge_methods_supported': cfg.pkceEnforced ? ['S256'] : ['S256', 'plain'],
          'backchannel_logout_supported': cfg.backchannelLogoutEnabled,
        });

        return ListView(
          padding: const EdgeInsets.fromLTRB(20, 18, 20, 32),
          children: [
            AuthPageHeader(
              schemaRef: '/.well-known/openid-configuration',
              title: 'OIDC Configuration & Discovery',
              subtitle: 'Configure issuer endpoints, signing algorithm, PKCE enforcement, token lifetimes, supported grants, and CORS origins.',
              icon: Icons.tune_outlined,
              actions: [
                FilledButton.icon(
                  onPressed: () {
                    Clipboard.setData(ClipboardData(text: discoveryJson));
                    ScaffoldMessenger.of(context).showSnackBar(
                      const SnackBar(content: Text('OpenID discovery document copied to clipboard.')),
                    );
                  },
                  icon: const Icon(Icons.copy_outlined, size: 16),
                  label: const Text('Copy Discovery JSON'),
                ),
              ],
            ),
            const SizedBox(height: 16),
            AuthStatsGrid(
              items: [
                AuthStatItem(label: 'Signing Alg', value: cfg.signingAlg, sub: 'Active JWK key pair', icon: Icons.verified_outlined),
                AuthStatItem(label: 'ID Token TTL', value: '\${(cfg.idTokenTtlSec / 60).round()}m', sub: '\${cfg.idTokenTtlSec} seconds', icon: Icons.timer_outlined),
                AuthStatItem(label: 'Access TTL', value: '\${(cfg.accessTokenTtlSec / 60).round()}m', sub: '\${cfg.accessTokenTtlSec} seconds', icon: Icons.key_outlined),
                AuthStatItem(label: 'Refresh TTL', value: '\${cfg.refreshTokenTtlDays}d', sub: 'Rotating single-use', icon: Icons.autorenew_outlined),
              ],
            ),
            const SizedBox(height: 16),
            AuthSectionCard(
              title: 'Issuer Endpoints & Security Defaults',
              icon: Icons.settings_ethernet_outlined,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  AuthKvRow(label: 'Issuer URL', value: cfg.issuer, mono: true),
                  AuthKvRow(label: 'Authorization', value: cfg.authorizationEndpoint, mono: true),
                  AuthKvRow(label: 'Token Endpoint', value: cfg.tokenEndpoint, mono: true),
                  AuthKvRow(label: 'UserInfo', value: cfg.userinfoEndpoint, mono: true),
                  AuthKvRow(label: 'JWKS URI', value: cfg.jwksUri, mono: true),
                  const SizedBox(height: 12),
                  DropdownButtonFormField<String>(
                    initialValue: cfg.signingAlg,
                    decoration: const InputDecoration(labelText: 'ID Token Signing Algorithm'),
                    items: const [
                      DropdownMenuItem(value: 'RS256', child: Text('RS256 (RSA-SHA256)')),
                      DropdownMenuItem(value: 'ES256', child: Text('ES256 (ECDSA P-256)')),
                      DropdownMenuItem(value: 'EdDSA', child: Text('EdDSA (Ed25519)')),
                    ],
                    onChanged: (v) {
                      if (v != null) bloc.add(OidcConfigUpdated(signingAlg: v));
                    },
                  ),
                  const SizedBox(height: 8),
                  SwitchListTile(
                    contentPadding: EdgeInsets.zero,
                    title: const Text('Enforce PKCE (S256) globally', style: TextStyle(fontWeight: FontWeight.w600, fontSize: 13.5)),
                    subtitle: const Text('Reject plain challenge or missing code_challenge on authorization requests'),
                    value: cfg.pkceEnforced,
                    onChanged: (v) => bloc.add(OidcConfigUpdated(pkceEnforced: v)),
                  ),
                  SwitchListTile(
                    contentPadding: EdgeInsets.zero,
                    title: const Text('Enable Backchannel Logout', style: TextStyle(fontWeight: FontWeight.w600, fontSize: 13.5)),
                    subtitle: const Text('Send logout_token notifications to relying parties when a session is revoked'),
                    value: cfg.backchannelLogoutEnabled,
                    onChanged: (v) => bloc.add(OidcConfigUpdated(backchannelLogoutEnabled: v)),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 14),
            AuthSectionCard(
              title: 'Token Lifetimes & Supported Flows',
              icon: Icons.schedule_outlined,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text('ID Token TTL: \${(cfg.idTokenTtlSec / 60).round()} minutes', style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 12.8)),
                  Slider(
                    min: 300,
                    max: 7200,
                    divisions: 23,
                    value: cfg.idTokenTtlSec.toDouble().clamp(300, 7200).toDouble(),
                    onChanged: (v) => bloc.add(OidcConfigUpdated(idTokenTtlSec: v.round())),
                  ),
                  Text('Access Token TTL: \${(cfg.accessTokenTtlSec / 60).round()} minutes', style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 12.8)),
                  Slider(
                    min: 180,
                    max: 3600,
                    divisions: 19,
                    value: cfg.accessTokenTtlSec.toDouble().clamp(180, 3600).toDouble(),
                    onChanged: (v) => bloc.add(OidcConfigUpdated(accessTokenTtlSec: v.round())),
                  ),
                  Text('Refresh Token TTL: \${cfg.refreshTokenTtlDays} days', style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 12.8)),
                  Slider(
                    min: 1,
                    max: 90,
                    divisions: 89,
                    value: cfg.refreshTokenTtlDays.toDouble().clamp(1, 90).toDouble(),
                    onChanged: (v) => bloc.add(OidcConfigUpdated(refreshTokenTtlDays: v.round())),
                  ),
                  const SizedBox(height: 8),
                  const Text('Supported Grant Types', style: TextStyle(fontWeight: FontWeight.w600, fontSize: 12.5)),
                  const SizedBox(height: 6),
                  Wrap(
                    spacing: 8,
                    runSpacing: 6,
                    children: const ['authorization_code', 'refresh_token', 'client_credentials', 'urn:ietf:params:oauth:grant-type:device_code'].map((g) {
                      final on = cfg.supportedGrants.contains(g);
                      return FilterChip(
                        label: Text(g, style: const TextStyle(fontSize: 11.5)),
                        selected: on,
                        onSelected: (sel) {
                          final next = Set<String>.from(cfg.supportedGrants);
                          if (sel) {
                            next.add(g);
                          } else if (next.length > 1) {
                            next.remove(g);
                          }
                          bloc.add(OidcConfigUpdated(supportedGrants: next.toList()));
                        },
                      );
                    }).toList(),
                  ),
                  const SizedBox(height: 14),
                  const Text('Allowed CORS Origins', style: TextStyle(fontWeight: FontWeight.w600, fontSize: 12.5)),
                  const SizedBox(height: 6),
                  Wrap(
                    spacing: 8,
                    runSpacing: 6,
                    children: cfg.corsOrigins.map((o) => AuthTagPill(label: o, icon: Icons.public)).toList(),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 14),
            AuthSectionCard(
              title: 'Live /.well-known/openid-configuration Preview',
              icon: Icons.code_outlined,
              child: Container(
                width: double.infinity,
                padding: const EdgeInsets.all(14),
                decoration: BoxDecoration(
                  color: Theme.of(context).brightness == Brightness.dark ? const Color(0xFF0A0F14) : const Color(0xFFF3F6F9),
                  borderRadius: BorderRadius.circular(8),
                  border: Border.all(color: Theme.of(context).dividerColor),
                ),
                child: SelectableText(discoveryJson, style: const TextStyle(fontFamily: 'monospace', fontSize: 11.8)),
              ),
            ),
          ],
        );
      },
    );
  }
}
`);
}
