/* Keyline Auth Flutter — Core 8 screens: Overview, Applications, Tenants, Domains, SSO, Clients, APIs & OIDC Configuration. */
export function addAuthCoreScreens(add) {
  add('lib/screens/overview_screen.dart', 'Screens (15)', 'dart', 'Multi-color command center with hero banner, KPI grid, auth topology pipeline, outcome chart, active workflows & live feed', `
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
            '\${c.applications.length} Applications',
            '\${c.tenants.length} Tenants',
            '\${c.clients.length} OAuth Clients',
            '\${c.workflows.where((w) => w.enabled).length} Active Flows',
            '\$activeSessions Live Sessions',
          ],
        ),
        const SizedBox(height: 18),
        AuthStatsGrid(
          items: [
            AuthStatItem(
              label: 'Applications',
              value: '\${c.applications.length}',
              sub: '\$activeApps active · tenant & platform',
              icon: Icons.apps_rounded,
              color: AuthPalette.sky,
              onTap: () => c.setRoute('/applications'),
            ),
            AuthStatItem(
              label: 'Tenants & Domains',
              value: '\${c.tenants.length}',
              sub: '\$verifiedDomains/\${c.domains.length} DNS verified',
              icon: Icons.business_rounded,
              color: AuthPalette.teal,
              onTap: () => c.setRoute('/tenants'),
            ),
            AuthStatItem(
              label: 'OAuth Clients & APIs',
              value: '\${c.clients.length}',
              sub: '\${c.apis.length} resource APIs linked',
              icon: Icons.vpn_key_rounded,
              color: AuthPalette.indigo,
              onTap: () => c.setRoute('/clients'),
            ),
            AuthStatItem(
              label: 'Identities & MFA',
              value: '\$liveUsers',
              sub: '\$mfaUsers enrolled · \$activeSessions sessions',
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
              value: '\${c.ssoConnections.where((s) => s.enabled).length}',
              sub: 'OIDC & SAML 2.0 upstream IdPs',
              icon: Icons.hub_rounded,
              color: AuthPalette.violet,
              onTap: () => c.setRoute('/sso'),
            ),
            AuthStatItem(
              label: 'Encryption Backlog',
              value: '\$backlogRows',
              sub: backlogRows == 0 ? 'All rows on active key' : 'Re-encrypt before retiring key',
              icon: Icons.enhanced_encryption_rounded,
              color: backlogRows == 0 ? AuthPalette.emerald : AuthPalette.rose,
              onTap: () => c.setRoute('/keys'),
            ),
            AuthStatItem(
              label: 'Automation Workflows',
              value: '\${c.workflows.length}',
              sub: '\${c.workflowRuns.length} dry-run traces recorded',
              icon: Icons.account_tree_rounded,
              color: AuthPalette.amber,
              onTap: () => c.setRoute('/workflows'),
            ),
            AuthStatItem(
              label: 'Pending Outbox Events',
              value: '\${c.outboxEvents.where((o) => !o.published).length}',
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
                ('01', 'Application', '\${c.applications.length} registered', 'tenant or platform kind', Icons.apps_rounded, AuthPalette.sky, '/applications'),
                ('02', 'Tenant & Domain', '\${c.tenants.length} workspaces', 'DNS TXT + SSO realm', Icons.business_rounded, AuthPalette.teal, '/tenants'),
                ('03', 'Client & OIDC', '\${c.clients.length} clients', 'PKCE · RS256 / ES256', Icons.vpn_key_rounded, AuthPalette.indigo, '/oidc'),
                ('04', 'User & Guard', '\$liveUsers identities', 'MFA + Workflows + Session', Icons.verified_user_rounded, AuthPalette.violet, '/signin'),
              ];
              return Wrap(
                spacing: 12,
                runSpacing: 12,
                children: steps.map((st) => SizedBox(
                      width: w,
                      child: InkWell(
                        borderRadius: BorderRadius.circular(12),
                        onTap: () => c.setRoute(st.\$7),
                        child: Container(
                          padding: const EdgeInsets.all(14),
                          decoration: BoxDecoration(
                            color: st.\$6.withValues(alpha: 0.08),
                            borderRadius: BorderRadius.circular(12),
                            border: Border.all(color: st.\$6.withValues(alpha: 0.28)),
                          ),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Row(
                                children: [
                                  Icon(st.\$5, size: 19, color: st.\$6),
                                  const Spacer(),
                                  Text(st.\$1, style: TextStyle(fontSize: 11, fontWeight: FontWeight.w800, color: st.\$6, fontFamily: 'monospace')),
                                ],
                              ),
                              const SizedBox(height: 10),
                              Text(st.\$2, style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w800)),
                              const SizedBox(height: 2),
                              Text(st.\$3, style: TextStyle(fontSize: 12, fontWeight: FontWeight.w700, color: st.\$6)),
                              Text(st.\$4, style: TextStyle(fontSize: 11.2, color: Theme.of(ctx).colorScheme.onSurfaceVariant)),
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
                    child: Text('\${e.userLabel} — \${e.details}', maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 12.5)),
                  ),
                  Text(e.occurredAt, style: TextStyle(fontSize: 11, fontFamily: 'monospace', color: Theme.of(context).colorScheme.onSurfaceVariant)),
                ],
              ),
            )).toList(),
      ),
    );
  }
}
`);

  add('lib/screens/applications_screen.dart', 'Screens (15)', 'dart', 'Tenant vs Platform application registry with status lifecycle and active workspace switching', `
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
            AuthStatItem(label: 'Total Apps', value: '\${c.applications.length}', sub: 'Registered issuers', icon: Icons.apps_rounded, color: AuthPalette.sky),
            AuthStatItem(label: 'Tenant Apps', value: '\$tenantApps', sub: 'Own customer workspaces', icon: Icons.business_rounded, color: AuthPalette.teal),
            AuthStatItem(label: 'Platform Apps', value: '\$platApps', sub: 'Zero tenants allowed', icon: Icons.admin_panel_settings_rounded, color: AuthPalette.violet),
            AuthStatItem(label: 'Active Status', value: '\${c.applications.where((a) => a.status == "active").length}', sub: 'Live in token gate', icon: Icons.check_circle_rounded, color: AuthPalette.emerald),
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
              subtitle: '\${a.code} · \${a.baseDomain ?? "internal-only"}',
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
                      AuthTagPill(label: '\$tCount tenants', color: AuthPalette.teal, icon: Icons.business),
                      AuthTagPill(label: '\$clCount OAuth clients', color: AuthPalette.indigo, icon: Icons.vpn_key),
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
`);

  add('lib/screens/tenants_screen.dart', 'Screens (15)', 'dart', 'Tenant workspace registry, security policy editor, CRM sync version & platform-app guard', `
import 'package:flutter/material.dart';
import '../models/auth_models.dart';
import '../state/auth_controller.dart';
import '../theme/auth_theme.dart';
import '../widgets/auth_dialogs.dart';
import '../widgets/auth_ui.dart';
import '../widgets/status_text.dart';

class TenantsScreen extends StatelessWidget {
  const TenantsScreen({super.key, required this.controller});
  final AuthController controller;

  @override
  Widget build(BuildContext context) {
    final c = controller;
    final activeApp = c.activeApp;
    final mfaCount = c.tenants.where((t) => c.policyForTenant(t.id).mfaRequired).length;

    return ListView(
      padding: const EdgeInsets.fromLTRB(20, 18, 20, 32),
      children: [
        AuthPageHeader(
          schemaRef: 'auth_schema.tenants · tenant_security_policies',
          title: 'Tenants & Security Policies',
          subtitle: 'Each tenant belongs to exactly one tenant-kind application and carries its own MFA, password, lockout, and session lifetime policy.',
          accent: AuthPalette.teal,
          icon: Icons.business_rounded,
          actions: [
            FilledButton.icon(
              style: FilledButton.styleFrom(backgroundColor: AuthPalette.teal),
              onPressed: () => AuthDialogs.showNewTenant(context, c),
              icon: const Icon(Icons.add_business_rounded, size: 17),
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
              color: AuthPalette.violet.withValues(alpha: 0.12),
              borderRadius: BorderRadius.circular(12),
              border: Border.all(color: AuthPalette.violet.withValues(alpha: 0.35)),
            ),
            child: const Row(
              children: [
                Icon(Icons.shield_outlined, color: AuthPalette.violet),
                SizedBox(width: 10),
                Expanded(
                  child: Text(
                    'Active context is a PLATFORM application. Database trigger trg_tenants_require_tenant_app rejects creating tenants under it.',
                    style: TextStyle(fontSize: 12.5, fontWeight: FontWeight.w600, color: AuthPalette.violet),
                  ),
                ),
              ],
            ),
          ),
        AuthStatsGrid(
          items: [
            AuthStatItem(label: 'Total Tenants', value: '\${c.tenants.length}', sub: 'Customer workspaces', icon: Icons.business_rounded, color: AuthPalette.teal),
            AuthStatItem(label: 'Active', value: '\${c.tenants.where((t) => t.status == "active").length}', sub: 'Allowed in sign-in gate', icon: Icons.check_circle_rounded, color: AuthPalette.emerald),
            AuthStatItem(label: 'MFA Enforced', value: '\$mfaCount', sub: 'Require 2nd factor', icon: Icons.security_rounded, color: AuthPalette.violet),
            AuthStatItem(label: 'Memberships', value: '\${c.memberships.length}', sub: 'Linked global identities', icon: Icons.group_rounded, color: AuthPalette.sky),
          ],
        ),
        const SizedBox(height: 18),
        ...c.tenants.map((t) {
          final p = c.policyForTenant(t.id);
          final app = c.applications.firstWhere((a) => a.id == t.applicationId, orElse: () => c.applications.first);
          final memberCount = c.memberships.where((m) => m.tenantId == t.id && m.status == 'active').length;
          return Padding(
            padding: const EdgeInsets.only(bottom: 12),
            child: AuthSectionCard(
              title: t.name,
              subtitle: '\${app.name} · slug: \${t.slug} · CRM: \${t.crmTenantId} (v\${t.sourceVersion})',
              icon: Icons.apartment_rounded,
              accent: t.status == 'active' ? AuthPalette.teal : AuthPalette.rose,
              trailing: StatusText(status: t.status, compact: true),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Wrap(
                    spacing: 8,
                    runSpacing: 6,
                    children: [
                      AuthTagPill(label: p.mfaRequired ? 'MFA Required' : 'MFA Optional', color: p.mfaRequired ? AuthPalette.emerald : AuthPalette.amber),
                      AuthTagPill(label: 'Min \${p.passwordMinLength} chars', color: AuthPalette.indigo),
                      AuthTagPill(label: 'Lockout \${p.lockoutThreshold}x/\${p.lockoutMinutes}m', color: AuthPalette.rose),
                      AuthTagPill(label: 'Idle \${p.sessionIdleMinutes}m · Max \${p.sessionMaxHours}h', color: AuthPalette.sky),
                      AuthTagPill(label: '\$memberCount active members', color: AuthPalette.violet),
                    ],
                  ),
                  const SizedBox(height: 12),
                  Wrap(
                    spacing: 10,
                    runSpacing: 8,
                    children: [
                      FilledButton.tonalIcon(
                        onPressed: () => AuthDialogs.showEditTenantPolicy(context, c, t),
                        icon: const Icon(Icons.tune_rounded, size: 16),
                        label: const Text('Edit Security Policy'),
                      ),
                      OutlinedButton.icon(
                        onPressed: () => c.setTenantStatus(t.id, t.status == 'active' ? 'suspended' : 'active'),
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
  }
}
`);

  add('lib/screens/domains_screen.dart', 'Screens (15)', 'dart', 'Tenant hostname registry with DNS TXT verification and single primary hostname rule', `
import 'package:flutter/material.dart';
import '../state/auth_controller.dart';
import '../theme/auth_theme.dart';
import '../widgets/auth_dialogs.dart';
import '../widgets/auth_ui.dart';
import '../widgets/status_text.dart';

class DomainsScreen extends StatelessWidget {
  const DomainsScreen({super.key, required this.controller});
  final AuthController controller;

  @override
  Widget build(BuildContext context) {
    final c = controller;
    final verified = c.domains.where((d) => d.isVerified).length;
    final primaries = c.domains.where((d) => d.isPrimary).length;

    return ListView(
      padding: const EdgeInsets.fromLTRB(20, 18, 20, 32),
      children: [
        AuthPageHeader(
          schemaRef: 'auth_schema.tenant_domains',
          title: 'Domains & DNS Verification',
          subtitle: 'Custom hostnames require DNS TXT verification before promoting to primary tenant issuer domain.',
          accent: AuthPalette.cyan,
          icon: Icons.dns_rounded,
          actions: [
            FilledButton.icon(
              style: FilledButton.styleFrom(backgroundColor: AuthPalette.cyan),
              onPressed: () => AuthDialogs.showNewDomain(context, c),
              icon: const Icon(Icons.add_link_rounded, size: 17),
              label: const Text('Add Domain'),
            ),
          ],
        ),
        const SizedBox(height: 16),
        AuthStatsGrid(
          items: [
            AuthStatItem(label: 'Hostnames', value: '\${c.domains.length}', sub: 'Across all tenants', icon: Icons.dns_rounded, color: AuthPalette.cyan),
            AuthStatItem(label: 'Verified', value: '\$verified', sub: 'DNS TXT confirmed', icon: Icons.verified_rounded, color: AuthPalette.emerald),
            AuthStatItem(label: 'Pending DNS', value: '\${c.domains.length - verified}', sub: 'Awaiting TXT record', icon: Icons.hourglass_top_rounded, color: AuthPalette.amber),
            AuthStatItem(label: 'Primary Domains', value: '\$primaries', sub: 'One per tenant', icon: Icons.star_rounded, color: AuthPalette.indigo),
          ],
        ),
        const SizedBox(height: 18),
        ...c.domains.map((d) {
          final tenant = c.tenants.firstWhere((t) => t.id == d.tenantId, orElse: () => c.tenants.first);
          return Padding(
            padding: const EdgeInsets.only(bottom: 12),
            child: AuthSectionCard(
              title: d.hostname,
              subtitle: 'Tenant: \${tenant.name} · TXT: _keyline-verify.\${d.hostname}',
              icon: d.isPrimary ? Icons.star_rounded : Icons.language_rounded,
              accent: d.isVerified ? AuthPalette.emerald : AuthPalette.amber,
              trailing: Wrap(
                spacing: 8,
                children: [
                  AuthTagPill(label: d.domainType.toUpperCase(), color: AuthPalette.sky),
                  if (d.isPrimary) const AuthTagPill(label: 'PRIMARY', color: AuthPalette.indigo, icon: Icons.star),
                  StatusText(status: d.isVerified ? 'verified' : 'pending', compact: true),
                ],
              ),
              child: Wrap(
                spacing: 10,
                runSpacing: 8,
                children: [
                  if (!d.isVerified)
                    FilledButton.icon(
                      style: FilledButton.styleFrom(backgroundColor: AuthPalette.emerald),
                      onPressed: () => c.verifyDomain(d.id),
                      icon: const Icon(Icons.verified_outlined, size: 16),
                      label: const Text('Verify DNS TXT'),
                    ),
                  if (d.isVerified && !d.isPrimary)
                    OutlinedButton.icon(
                      onPressed: () => c.setPrimaryDomain(d.id),
                      icon: const Icon(Icons.star_outline_rounded, size: 16),
                      label: const Text('Set as Primary'),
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
`);

  add('lib/screens/sso_screen.dart', 'Screens (15)', 'dart', 'Upstream OIDC and SAML 2.0 enterprise SSO connections with home-realm discovery domains', `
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
            AuthStatItem(label: 'Connections', value: '\${c.ssoConnections.length}', sub: 'Configured IdPs', icon: Icons.hub_rounded, color: AuthPalette.violet),
            AuthStatItem(label: 'OIDC', value: '\$oidcCount', sub: 'OpenID Connect', icon: Icons.link_rounded, color: AuthPalette.sky),
            AuthStatItem(label: 'SAML 2.0', value: '\$samlCount', sub: 'Enterprise XML SSO', icon: Icons.shield_rounded, color: AuthPalette.teal),
            AuthStatItem(label: 'Active', value: '\${c.ssoConnections.where((s) => s.enabled).length}', sub: 'Accepting logins', icon: Icons.toggle_on_rounded, color: AuthPalette.emerald),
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
              subtitle: '\${tenant.name} · Issuer: \${s.issuer}',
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
                  ...s.emailDomains.map((d) => AuthTagPill(label: '@\$d', color: AuthPalette.indigo, icon: Icons.alternate_email)),
                  AuthTagPill(label: 'key: \${s.encryptionKeyId}', color: AuthPalette.rose, icon: Icons.key_rounded),
                ],
              ),
            ),
          );
        }),
      ],
    );
  }
}
`);

  add('lib/screens/clients_screen.dart', 'Screens (15)', 'dart', 'OAuth 2.0 client registry for web, native PKCE, and API M2M profiles with inspect/link API and secret rotation', `
import 'package:flutter/material.dart';
import '../models/auth_models.dart';
import '../state/auth_controller.dart';
import '../theme/auth_theme.dart';
import '../widgets/auth_dialogs.dart';
import '../widgets/auth_ui.dart';
import '../widgets/status_text.dart';

class ClientsScreen extends StatefulWidget {
  const ClientsScreen({super.key, required this.controller});
  final AuthController controller;

  @override
  State<ClientsScreen> createState() => _ClientsScreenState();
}

class _ClientsScreenState extends State<ClientsScreen> {
  String _filter = 'All';

  @override
  Widget build(BuildContext context) {
    final c = widget.controller;
    final filtered = c.clients.where((cl) {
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
          accent: AuthPalette.sky,
          icon: Icons.vpn_key_rounded,
          actions: [
            FilledButton.icon(
              style: FilledButton.styleFrom(backgroundColor: AuthPalette.sky),
              onPressed: () => AuthDialogs.showNewClient(context, c),
              icon: const Icon(Icons.add, size: 17),
              label: const Text('New Client'),
            ),
          ],
        ),
        const SizedBox(height: 16),
        AuthStatsGrid(
          items: [
            AuthStatItem(label: 'All Clients', value: '\${c.clients.length}', sub: 'Registered OAuth apps', icon: Icons.vpn_key_rounded, color: AuthPalette.indigo),
            AuthStatItem(label: 'Web', value: '\${c.clients.where((x) => x.profile == ClientProfile.web).length}', sub: 'HTTPS confidential', icon: Icons.web_rounded, color: AuthPalette.sky),
            AuthStatItem(label: 'Native', value: '\${c.clients.where((x) => x.profile == ClientProfile.native).length}', sub: 'Public + PKCE S256', icon: Icons.phone_android_rounded, color: AuthPalette.violet),
            AuthStatItem(label: 'M2M API', value: '\${c.clients.where((x) => x.profile == ClientProfile.api).length}', sub: 'Zero redirect URIs', icon: Icons.api_rounded, color: AuthPalette.teal),
          ],
        ),
        const SizedBox(height: 16),
        AuthFilterBar(
          tabs: const ['All', 'WEB', 'NATIVE', 'API'],
          selected: _filter,
          accent: AuthPalette.sky,
          onSelected: (v) => setState(() => _filter = v),
        ),
        const SizedBox(height: 16),
        ...filtered.map((cl) {
          final col = switch (cl.profile) {
            ClientProfile.web => AuthPalette.sky,
            ClientProfile.native => AuthPalette.violet,
            ClientProfile.api => AuthPalette.teal,
          };
          return Padding(
            padding: const EdgeInsets.only(bottom: 12),
            child: AuthSectionCard(
              title: cl.name,
              subtitle: 'client_id: \${cl.clientId} · \${cl.kind.name} · auth: \${cl.authMethod}',
              icon: cl.profile == ClientProfile.native ? Icons.phone_android_rounded : (cl.profile == ClientProfile.api ? Icons.api_rounded : Icons.web_rounded),
              accent: col,
              trailing: Wrap(
                spacing: 8,
                children: [
                  AuthTagPill(label: cl.profile.name.toUpperCase(), color: col),
                  if (cl.pkceRequired) const AuthTagPill(label: 'PKCE S256', color: AuthPalette.emerald),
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
                      ...cl.grantTypes.map((g) => AuthTagPill(label: g, color: AuthPalette.indigo)),
                      AuthTagPill(label: '\${cl.linkedApiIds.length} linked APIs', color: AuthPalette.teal, icon: Icons.link),
                      if (cl.encryptionKeyId != null) AuthTagPill(label: 'key: \${cl.encryptionKeyId}', color: AuthPalette.rose, icon: Icons.key_rounded),
                    ],
                  ),
                  const SizedBox(height: 12),
                  Wrap(
                    spacing: 10,
                    runSpacing: 8,
                    children: [
                      FilledButton.tonalIcon(
                        onPressed: () => AuthDialogs.showInspectClient(context, c, cl),
                        icon: const Icon(Icons.visibility_outlined, size: 16),
                        label: const Text('Inspect & Link API'),
                      ),
                      if (cl.kind == ClientKind.confidential)
                        OutlinedButton.icon(
                          onPressed: () {
                            final preview = c.rotateClientSecret(cl.clientId);
                            ScaffoldMessenger.of(context).showSnackBar(
                              SnackBar(content: Text('Rotated secret for \${cl.clientId}: \$preview (shown once)')),
                            );
                          },
                          icon: const Icon(Icons.refresh_rounded, size: 16),
                          label: const Text('Rotate Secret'),
                        ),
                      OutlinedButton.icon(
                        onPressed: () => c.setClientStatus(cl.clientId, cl.status == 'active' ? 'revoked' : 'active'),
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
  }
}
`);

  add('lib/screens/apis_screen.dart', 'Screens (15)', 'dart', 'Resource API server registry with JWT/opaque format, TTL, audience, and scope management', `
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
        title: Text('Add Scope · \${api.name}'),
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
            AuthStatItem(label: 'Resource APIs', value: '\${c.apis.length}', sub: 'Registered audiences', icon: Icons.cloud_done_rounded, color: AuthPalette.teal),
            AuthStatItem(label: 'Total Scopes', value: '\$totalScopes', sub: 'Granular permissions', icon: Icons.checklist_rounded, color: AuthPalette.indigo),
            AuthStatItem(label: 'JWT APIs', value: '\${c.apis.where((a) => a.tokenFormat == "jwt").length}', sub: 'Self-contained tokens', icon: Icons.token_rounded, color: AuthPalette.sky),
            AuthStatItem(label: 'Opaque APIs', value: '\${c.apis.where((a) => a.tokenFormat == "opaque").length}', sub: 'Introspected at edge', icon: Icons.lock_outline_rounded, color: AuthPalette.violet),
          ],
        ),
        const SizedBox(height: 18),
        ...c.apis.map((a) {
          final col = a.tokenFormat == 'jwt' ? AuthPalette.sky : AuthPalette.violet;
          return Padding(
            padding: const EdgeInsets.only(bottom: 12),
            child: AuthSectionCard(
              title: a.name,
              subtitle: '\${a.identifier} · aud: \${a.audience}',
              icon: Icons.api_rounded,
              accent: col,
              trailing: Wrap(
                spacing: 8,
                children: [
                  AuthTagPill(label: a.tokenFormat.toUpperCase(), color: col),
                  AuthTagPill(label: 'TTL \${a.ttlSeconds}s', color: AuthPalette.amber),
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
`);

  add('lib/screens/oidc_config_screen.dart', 'Screens (15)', 'dart', 'E2E OpenID Connect discovery configuration, token TTL sliders, PKCE/logout policies, signing alg & live well-known JSON viewer', `
import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import '../state/auth_controller.dart';
import '../theme/auth_theme.dart';
import '../widgets/auth_ui.dart';
import '../widgets/status_text.dart';

class OidcConfigScreen extends StatelessWidget {
  const OidcConfigScreen({super.key, required this.controller});
  final AuthController controller;

  @override
  Widget build(BuildContext context) {
    final c = controller;
    final cfg = c.oidcConfig;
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
          accent: AuthPalette.indigo,
          icon: Icons.tune_rounded,
          actions: [
            FilledButton.icon(
              onPressed: () {
                Clipboard.setData(ClipboardData(text: discoveryJson));
                ScaffoldMessenger.of(context).showSnackBar(
                  const SnackBar(content: Text('OpenID discovery document copied to clipboard.')),
                );
              },
              icon: const Icon(Icons.copy_rounded, size: 16),
              label: const Text('Copy Discovery JSON'),
            ),
          ],
        ),
        const SizedBox(height: 16),
        AuthStatsGrid(
          items: [
            AuthStatItem(label: 'Signing Alg', value: cfg.signingAlg, sub: 'Active JWK key pair', icon: Icons.verified_rounded, color: AuthPalette.indigo),
            AuthStatItem(label: 'ID Token TTL', value: '\${(cfg.idTokenTtlSec / 60).round()}m', sub: '\${cfg.idTokenTtlSec} seconds', icon: Icons.timer_rounded, color: AuthPalette.sky),
            AuthStatItem(label: 'Access TTL', value: '\${(cfg.accessTokenTtlSec / 60).round()}m', sub: '\${cfg.accessTokenTtlSec} seconds', icon: Icons.key_rounded, color: AuthPalette.teal),
            AuthStatItem(label: 'Refresh TTL', value: '\${cfg.refreshTokenTtlDays}d', sub: 'Rotating single-use', icon: Icons.autorenew_rounded, color: AuthPalette.violet),
          ],
        ),
        const SizedBox(height: 18),
        AuthSectionCard(
          title: 'Issuer Endpoints & Security Defaults',
          icon: Icons.settings_ethernet_rounded,
          accent: AuthPalette.indigo,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              AuthKvRow(label: 'Issuer URL', value: cfg.issuer, mono: true),
              AuthKvRow(label: 'Authorization', value: cfg.authorizationEndpoint, mono: true),
              AuthKvRow(label: 'Token Endpoint', value: cfg.tokenEndpoint, mono: true),
              AuthKvRow(label: 'UserInfo', value: cfg.userinfoEndpoint, mono: true),
              AuthKvRow(label: 'JWKS URI', value: cfg.jwksUri, mono: true),
              const SizedBox(height: 12),
              Row(
                children: [
                  Expanded(
                    child: DropdownButtonFormField<String>(
                      initialValue: cfg.signingAlg,
                      decoration: const InputDecoration(labelText: 'ID Token Signing Algorithm'),
                      items: const [
                        DropdownMenuItem(value: 'RS256', child: Text('RS256 (RSA-SHA256)')),
                        DropdownMenuItem(value: 'ES256', child: Text('ES256 (ECDSA P-256)')),
                        DropdownMenuItem(value: 'EdDSA', child: Text('EdDSA (Ed25519)')),
                      ],
                      onChanged: (v) {
                        if (v != null) c.updateOidcConfig(signingAlg: v);
                      },
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 10),
              SwitchListTile(
                contentPadding: EdgeInsets.zero,
                title: const Text('Enforce PKCE (S256) globally', style: TextStyle(fontWeight: FontWeight.w600, fontSize: 13.5)),
                subtitle: const Text('Reject plain challenge or missing code_challenge on authorization requests'),
                value: cfg.pkceEnforced,
                onChanged: (v) => c.updateOidcConfig(pkceEnforced: v),
              ),
              SwitchListTile(
                contentPadding: EdgeInsets.zero,
                title: const Text('Enable Backchannel Logout', style: TextStyle(fontWeight: FontWeight.w600, fontSize: 13.5)),
                subtitle: const Text('Send logout_token notifications to relying parties when a session is revoked'),
                value: cfg.backchannelLogoutEnabled,
                onChanged: (v) => c.updateOidcConfig(backchannelLogoutEnabled: v),
              ),
            ],
          ),
        ),
        const SizedBox(height: 16),
        AuthSectionCard(
          title: 'Token Lifetimes & Supported Flows',
          icon: Icons.schedule_rounded,
          accent: AuthPalette.teal,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text('ID Token TTL: \${(cfg.idTokenTtlSec / 60).round()} minutes', style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 12.8)),
              Slider(
                min: 300,
                max: 7200,
                divisions: 23,
                value: cfg.idTokenTtlSec.toDouble().clamp(300, 7200).toDouble(),
                onChanged: (v) => c.updateOidcConfig(idTokenTtlSec: v.round()),
              ),
              Text('Access Token TTL: \${(cfg.accessTokenTtlSec / 60).round()} minutes', style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 12.8)),
              Slider(
                min: 180,
                max: 3600,
                divisions: 19,
                value: cfg.accessTokenTtlSec.toDouble().clamp(180, 3600).toDouble(),
                onChanged: (v) => c.updateOidcConfig(accessTokenTtlSec: v.round()),
              ),
              Text('Refresh Token TTL: \${cfg.refreshTokenTtlDays} days', style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 12.8)),
              Slider(
                min: 1,
                max: 90,
                divisions: 89,
                value: cfg.refreshTokenTtlDays.toDouble().clamp(1, 90).toDouble(),
                onChanged: (v) => c.updateOidcConfig(refreshTokenTtlDays: v.round()),
              ),
              const SizedBox(height: 10),
              const Text('Supported Grant Types', style: TextStyle(fontWeight: FontWeight.w700, fontSize: 12.5)),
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
                      c.updateOidcConfig(supportedGrants: next.toList());
                    },
                  );
                }).toList(),
              ),
              const SizedBox(height: 14),
              const Text('Allowed CORS Origins', style: TextStyle(fontWeight: FontWeight.w700, fontSize: 12.5)),
              const SizedBox(height: 6),
              Wrap(
                spacing: 8,
                runSpacing: 6,
                children: cfg.corsOrigins.map((o) => AuthTagPill(label: o, color: AuthPalette.sky, icon: Icons.public)).toList(),
              ),
            ],
          ),
        ),
        const SizedBox(height: 16),
        AuthSectionCard(
          title: 'Live /.well-known/openid-configuration Preview',
          icon: Icons.code_rounded,
          accent: AuthPalette.cyan,
          child: Container(
            width: double.infinity,
            padding: const EdgeInsets.all(14),
            decoration: BoxDecoration(
              color: Theme.of(context).brightness == Brightness.dark ? const Color(0xFF0A0F1A) : const Color(0xFFF3F6FC),
              borderRadius: BorderRadius.circular(10),
              border: Border.all(color: Theme.of(context).dividerColor),
            ),
            child: SelectableText(discoveryJson, style: const TextStyle(fontFamily: 'monospace', fontSize: 11.8)),
          ),
        ),
      ],
    );
  }
}
`);
}
