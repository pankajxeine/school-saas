/* Keyline Auth Flutter — Security & Ops 6 screens refactored to Steel-Teal monochrome, adaptive sheets & BLoC pattern. */
export function addAuthSecurityScreens(add) {
  add('lib/screens/users_screen.dart', 'Screens (15)', 'dart', 'Users & tenant memberships screen using AuthBloc and adaptive right/bottom sheets', `
import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import '../bloc/auth_bloc.dart';
import '../bloc/auth_event.dart';
import '../bloc/auth_state.dart';
import '../domain/auth_rules.dart';
import '../models/auth_models.dart';
import '../theme/auth_theme.dart';
import '../widgets/auth_sheets.dart';
import '../widgets/auth_ui.dart';
import '../widgets/status_text.dart';

class UsersScreen extends StatefulWidget {
  const UsersScreen({super.key});

  @override
  State<UsersScreen> createState() => _UsersScreenState();
}

class _UsersScreenState extends State<UsersScreen> {
  String _query = '';

  @override
  Widget build(BuildContext context) {
    return BlocBuilder<AuthBloc, AuthState>(
      builder: (context, st) {
        final bloc = context.read<AuthBloc>();
        final live = st.users.where((u) => u.status != 'deleted').toList();
        final filtered = live.where((u) {
          if (_query.trim().isEmpty) return true;
          final q = _query.trim().toLowerCase();
          return u.displayName.toLowerCase().contains(q) || (u.email ?? '').toLowerCase().contains(q);
        }).toList();

        return ListView(
          padding: const EdgeInsets.fromLTRB(20, 18, 20, 32),
          children: [
            AuthPageHeader(
              schemaRef: 'auth_schema.users · tenant_memberships',
              title: 'Users & Tenant Memberships',
              subtitle: 'Global user identities span across tenants. Effective password & MFA policies take the strictest rule across every active membership and platform role.',
              icon: Icons.group_outlined,
              actions: [
                OutlinedButton.icon(
                  onPressed: () => AuthSheets.showAddMembership(context),
                  icon: const Icon(Icons.person_add_alt_1_outlined, size: 16),
                  label: const Text('Assign Membership'),
                ),
                FilledButton.icon(
                  onPressed: () => AuthSheets.showNewUser(context),
                  icon: const Icon(Icons.add, size: 17),
                  label: const Text('New User'),
                ),
              ],
            ),
            const SizedBox(height: 16),
            AuthStatsGrid(
              items: [
                AuthStatItem(label: 'Global Users', value: '\${live.length}', sub: 'Active non-erased', icon: Icons.group_outlined),
                AuthStatItem(label: 'MFA Enrolled', value: '\${live.where((u) => u.mfaEnrolled).length}', sub: 'TOTP / Passkey ready', icon: Icons.verified_user_outlined, statusColor: AuthPalette.ok),
                AuthStatItem(label: 'Locked Out', value: '\${live.where((u) => u.locked).length}', sub: 'Failed attempt guard', icon: Icons.lock_outline, statusColor: live.any((u) => u.locked) ? AuthPalette.danger : AuthPalette.ok),
                AuthStatItem(label: 'Memberships', value: '\${st.memberships.where((m) => m.status == "active").length}', sub: 'Active tenant links', icon: Icons.badge_outlined),
              ],
            ),
            const SizedBox(height: 14),
            TextField(
              decoration: const InputDecoration(
                prefixIcon: Icon(Icons.search_outlined),
                hintText: 'Search identities by name or normalized email...',
              ),
              onChanged: (v) => setState(() => _query = v),
            ),
            const SizedBox(height: 14),
            ...filtered.map((u) {
              final userMems = st.memberships.where((m) => m.userId == u.id).toList();
              final policies = <SecurityPolicy>[
                if (u.hasPlatformRole) st.platformPolicy,
                ...userMems.where((m) => m.status == 'active').map((m) => st.policyForTenant(m.tenantId)),
              ];
              final eff = AuthRules.computeEffectivePolicy(policies);

              return Padding(
                padding: const EdgeInsets.only(bottom: 12),
                child: AuthSectionCard(
                  title: u.displayName,
                  subtitle: '\${u.email ?? "erased@redacted"} · v\${u.version} · failed: \${u.failedCount}',
                  icon: u.hasPlatformRole ? Icons.admin_panel_settings_outlined : Icons.person_outline,
                  trailing: Wrap(
                    spacing: 8,
                    children: [
                      if (u.hasPlatformRole) const AuthTagPill(label: 'OPERATOR'),
                      AuthTagPill(label: u.mfaEnrolled ? 'MFA ON' : 'NO MFA', color: u.mfaEnrolled ? AuthPalette.ok : AuthPalette.danger),
                      StatusText(status: u.locked ? 'locked' : u.status, compact: true),
                    ],
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        'Effective Policy: MFA \${eff.mfaRequired ? "REQUIRED" : "optional"} · Min \${eff.passwordMinLength} chars · Lockout \${eff.lockoutThreshold}x/\${eff.lockoutMinutes}m',
                        style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w600),
                      ),
                      const SizedBox(height: 8),
                      if (userMems.isEmpty)
                        Text('No tenant memberships assigned yet.', style: TextStyle(fontSize: 12, color: Theme.of(context).colorScheme.onSurfaceVariant))
                      else
                        Wrap(
                          spacing: 8,
                          runSpacing: 6,
                          children: userMems.map((m) {
                            final t = st.tenants.firstWhere((x) => x.id == m.tenantId, orElse: () => st.tenants.first);
                            return InputChip(
                              label: Text('\${t.name}\${m.isDefault ? " ★" : ""} (\${m.status})', style: const TextStyle(fontSize: 11.5)),
                              onPressed: () => bloc.add(MembershipStatusChanged(m.id, m.status == 'active' ? 'suspended' : 'active')),
                              avatar: Icon(m.status == 'active' ? Icons.check_circle_outline : Icons.pause_circle_outline, size: 15, color: m.status == 'active' ? AuthPalette.ok : AuthPalette.warn),
                            );
                          }).toList(),
                        ),
                      const SizedBox(height: 12),
                      Wrap(
                        spacing: 10,
                        runSpacing: 8,
                        children: [
                          if (u.locked)
                            FilledButton.icon(
                              onPressed: () => bloc.add(UserUnlocked(u.id)),
                              icon: const Icon(Icons.lock_open_outlined, size: 16),
                              label: const Text('Unlock Account'),
                            ),
                          OutlinedButton.icon(
                            onPressed: () => bloc.add(UserStatusChanged(u.id, u.status == 'active' ? 'suspended' : 'active')),
                            icon: Icon(u.status == 'active' ? Icons.block : Icons.restore, size: 16),
                            label: Text(u.status == 'active' ? 'Suspend' : 'Activate'),
                          ),
                          OutlinedButton.icon(
                            onPressed: () => bloc.add(UserErased(u.id)),
                            icon: const Icon(Icons.delete_forever_outlined, size: 16, color: AuthPalette.danger),
                            label: const Text('Erase PII', style: TextStyle(color: AuthPalette.danger)),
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

  add('lib/screens/mfa_credentials_screen.dart', 'Screens (15)', 'dart', 'Credentials & MFA console backed by AuthBloc and adaptive right/bottom sheet', `
import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import '../bloc/auth_bloc.dart';
import '../bloc/auth_event.dart';
import '../bloc/auth_state.dart';
import '../theme/auth_theme.dart';
import '../widgets/auth_sheets.dart';
import '../widgets/auth_ui.dart';
import '../widgets/status_text.dart';

class MfaCredentialsScreen extends StatefulWidget {
  const MfaCredentialsScreen({super.key});

  @override
  State<MfaCredentialsScreen> createState() => _MfaCredentialsScreenState();
}

class _MfaCredentialsScreenState extends State<MfaCredentialsScreen> {
  String _tab = 'MFA Factors';

  @override
  Widget build(BuildContext context) {
    return BlocBuilder<AuthBloc, AuthState>(
      builder: (context, st) {
        final bloc = context.read<AuthBloc>();
        final activeFactors = st.mfaFactors.where((f) => f.status == 'active').toList();
        final passkeys = st.credentials.where((cr) => cr.type == 'passkey' || cr.type == 'webauthn').length;
        final verifiedFactors = activeFactors.where((f) => f.verified).length;
        final noMfa = st.users.where((u) => u.status != 'deleted' && !u.mfaEnrolled).length;

        return ListView(
          padding: const EdgeInsets.fromLTRB(20, 18, 20, 32),
          children: [
            AuthPageHeader(
              schemaRef: 'auth_schema.user_credentials · user_mfa_factors',
              title: 'Credentials & MFA',
              subtitle: 'End-to-end management of Argon2id password credentials, WebAuthn Passkeys, TOTP authenticators, and single-use recovery codes.',
              icon: Icons.fingerprint_outlined,
              actions: [
                FilledButton.icon(
                  onPressed: () => AuthSheets.showEnrollMfa(context),
                  icon: const Icon(Icons.add_moderator_outlined, size: 17),
                  label: const Text('Enroll MFA Factor'),
                ),
              ],
            ),
            const SizedBox(height: 16),
            AuthStatsGrid(
              items: [
                AuthStatItem(label: 'Active Credentials', value: '\${st.credentials.where((x) => x.status == "active").length}', sub: 'Passwords, Passkeys, OTP', icon: Icons.password_outlined),
                AuthStatItem(label: 'Passkeys (WebAuthn)', value: '\$passkeys', sub: 'Phishing-resistant FIDO2', icon: Icons.fingerprint_outlined),
                AuthStatItem(label: 'MFA Factors', value: '\${activeFactors.length}', sub: '\$verifiedFactors verified', icon: Icons.security_outlined, statusColor: AuthPalette.ok),
                AuthStatItem(label: 'Users w/o MFA', value: '\$noMfa', sub: 'Follow-up recommended', icon: Icons.warning_amber_outlined, statusColor: noMfa > 0 ? AuthPalette.warn : AuthPalette.ok),
              ],
            ),
            const SizedBox(height: 14),
            AuthFilterBar(
              tabs: const ['MFA Factors', 'Credentials Vault'],
              selected: _tab,
              onSelected: (v) => setState(() => _tab = v),
            ),
            const SizedBox(height: 14),
            if (_tab == 'MFA Factors')
              ...st.mfaFactors.map((f) {
                final user = st.users.firstWhere((u) => u.id == f.userId, orElse: () => st.users.first);
                return Padding(
                  padding: const EdgeInsets.only(bottom: 12),
                  child: AuthSectionCard(
                    title: f.label,
                    subtitle: '\${user.displayName} · \${user.email ?? "redacted"}',
                    icon: f.factorType == 'passkey' ? Icons.fingerprint_outlined : (f.factorType == 'totp' ? Icons.phonelink_lock_outlined : Icons.key_outlined),
                    trailing: Wrap(
                      spacing: 8,
                      children: [
                        AuthTagPill(label: f.factorType.toUpperCase()),
                        if (f.isPrimary) const AuthTagPill(label: 'PRIMARY'),
                        StatusText(status: f.status == 'active' ? (f.verified ? 'verified' : 'pending') : 'revoked', compact: true),
                      ],
                    ),
                    child: Wrap(
                      spacing: 10,
                      runSpacing: 8,
                      children: [
                        if (f.status == 'active' && !f.verified)
                          FilledButton.icon(
                            onPressed: () => bloc.add(MfaFactorVerified(f.id)),
                            icon: const Icon(Icons.verified_outlined, size: 16),
                            label: const Text('Verify Factor'),
                          ),
                        if (f.status == 'active')
                          OutlinedButton.icon(
                            onPressed: () => bloc.add(MfaFactorRevoked(f.id)),
                            icon: const Icon(Icons.block, size: 16, color: AuthPalette.danger),
                            label: const Text('Revoke Factor', style: TextStyle(color: AuthPalette.danger)),
                          ),
                      ],
                    ),
                  ),
                );
              })
            else
              ...st.credentials.map((cr) {
                final user = st.users.firstWhere((u) => u.id == cr.userId, orElse: () => st.users.first);
                return Padding(
                  padding: const EdgeInsets.only(bottom: 12),
                  child: AuthSectionCard(
                    title: cr.label,
                    subtitle: '\${user.displayName} · Created: \${cr.createdAt} · Last used: \${cr.lastUsedAt}',
                    icon: cr.type == 'passkey' ? Icons.fingerprint_outlined : Icons.password_outlined,
                    trailing: Wrap(
                      spacing: 8,
                      children: [
                        AuthTagPill(label: cr.type.toUpperCase()),
                        StatusText(status: cr.status, compact: true),
                      ],
                    ),
                    child: OutlinedButton.icon(
                      onPressed: () => bloc.add(CredentialRotated(cr.id)),
                      icon: const Icon(Icons.refresh_outlined, size: 16),
                      label: const Text('Rotate / Re-issue Credential'),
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

  add('lib/screens/sessions_screen.dart', 'Screens (15)', 'dart', 'Sign-In Gate Simulator & active sessions screen backed by AuthBloc', `
import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import '../bloc/auth_bloc.dart';
import '../bloc/auth_event.dart';
import '../bloc/auth_state.dart';
import '../theme/auth_theme.dart';
import '../widgets/auth_ui.dart';
import '../widgets/status_text.dart';

class SessionsScreen extends StatefulWidget {
  const SessionsScreen({super.key});

  @override
  State<SessionsScreen> createState() => _SessionsScreenState();
}

class _SessionsScreenState extends State<SessionsScreen> {
  String _userId = '';
  String _appId = '';
  String _tenantId = '';
  String _clientId = '';
  String _method = 'password';

  @override
  Widget build(BuildContext context) {
    return BlocBuilder<AuthBloc, AuthState>(
      builder: (context, st) {
        final bloc = context.read<AuthBloc>();
        final liveUsers = st.users.where((u) => u.status != 'deleted').toList();
        if (_userId.isEmpty || !liveUsers.any((u) => u.id == _userId)) {
          _userId = liveUsers.first.id;
        }
        if (_appId.isEmpty) _appId = st.activeAppId;
        if (_tenantId.isEmpty && st.tenants.isNotEmpty) _tenantId = st.tenants.first.id;
        if (_clientId.isEmpty && st.clients.isNotEmpty) _clientId = st.clients.first.clientId;
        final activeSessions = st.sessions.where((s) => !s.revoked).length;
        final lastDecision = st.lastAccessDecision;

        return ListView(
          padding: const EdgeInsets.fromLTRB(20, 18, 20, 32),
          children: [
            const AuthPageHeader(
              schemaRef: 'fn_user_access · auth_sessions · oidc_artifacts',
              title: 'Sign-In Gate & Active Sessions',
              subtitle: 'Simulate sign-in requests against live user, tenant, application, client, and MFA state. Revoke active sessions and linked OIDC tokens immediately.',
              icon: Icons.verified_user_outlined,
            ),
            const SizedBox(height: 16),
            AuthStatsGrid(
              items: [
                AuthStatItem(label: 'Live Sessions', value: '\$activeSessions', sub: 'Currently valid', icon: Icons.devices_outlined, statusColor: AuthPalette.ok),
                AuthStatItem(label: 'Revoked', value: '\${st.sessions.length - activeSessions}', sub: 'Backchannel terminated', icon: Icons.block_outlined),
                AuthStatItem(label: 'Attempts Logged', value: '\${st.loginAttempts.length}', sub: 'Audit table count', icon: Icons.fact_check_outlined),
                AuthStatItem(label: 'Success Rate', value: '\${st.loginAttempts.isEmpty ? 100 : ((st.loginAttempts.where((l) => l.succeeded).length / st.loginAttempts.length) * 100).round()}%', sub: 'Rolling gate ratio', icon: Icons.speed_outlined),
              ],
            ),
            const SizedBox(height: 16),
            AuthSectionCard(
              title: 'Interactive Sign-In Gate Simulator',
              subtitle: 'Evaluates application status, tenant status, membership, lockout, and MFA policy',
              icon: Icons.play_circle_outline,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Wrap(
                    spacing: 12,
                    runSpacing: 12,
                    children: [
                      SizedBox(
                        width: 240,
                        child: DropdownButtonFormField<String>(
                          initialValue: _userId,
                          decoration: const InputDecoration(labelText: 'Identity'),
                          items: liveUsers.map((u) => DropdownMenuItem(value: u.id, child: Text(u.displayName, overflow: TextOverflow.ellipsis))).toList(),
                          onChanged: (v) {
                            if (v != null) setState(() => _userId = v);
                          },
                        ),
                      ),
                      SizedBox(
                        width: 230,
                        child: DropdownButtonFormField<String>(
                          initialValue: _appId,
                          decoration: const InputDecoration(labelText: 'Application'),
                          items: st.applications.map((a) => DropdownMenuItem(value: a.id, child: Text(a.name, overflow: TextOverflow.ellipsis))).toList(),
                          onChanged: (v) {
                            if (v != null) setState(() => _appId = v);
                          },
                        ),
                      ),
                      SizedBox(
                        width: 230,
                        child: DropdownButtonFormField<String>(
                          initialValue: _tenantId,
                          decoration: const InputDecoration(labelText: 'Tenant Scope'),
                          items: [
                            const DropdownMenuItem(value: '', child: Text('None (platform flow)')),
                            ...st.tenants.map((t) => DropdownMenuItem(value: t.id, child: Text(t.name, overflow: TextOverflow.ellipsis))),
                          ],
                          onChanged: (v) {
                            if (v != null) setState(() => _tenantId = v);
                          },
                        ),
                      ),
                      SizedBox(
                        width: 220,
                        child: DropdownButtonFormField<String>(
                          initialValue: _clientId,
                          decoration: const InputDecoration(labelText: 'OAuth Client'),
                          items: st.clients.map((cl) => DropdownMenuItem(value: cl.clientId, child: Text(cl.clientId, overflow: TextOverflow.ellipsis))).toList(),
                          onChanged: (v) {
                            if (v != null) setState(() => _clientId = v);
                          },
                        ),
                      ),
                      SizedBox(
                        width: 180,
                        child: DropdownButtonFormField<String>(
                          initialValue: _method,
                          decoration: const InputDecoration(labelText: 'Auth Method'),
                          items: const ['password', 'passkey', 'sso', 'email_otp'].map((m) => DropdownMenuItem(value: m, child: Text(m))).toList(),
                          onChanged: (v) {
                            if (v != null) setState(() => _method = v);
                          },
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 14),
                  Wrap(
                    spacing: 10,
                    runSpacing: 8,
                    children: [
                      FilledButton.icon(
                        onPressed: () => bloc.add(SignInAttempted(
                          userId: _userId,
                          appId: _appId,
                          tenantId: _tenantId.isEmpty ? null : _tenantId,
                          clientId: _clientId,
                          method: _method,
                          factorValid: true,
                        )),
                        icon: const Icon(Icons.login_outlined, size: 17),
                        label: const Text('Attempt Sign-In'),
                      ),
                      OutlinedButton.icon(
                        onPressed: () => bloc.add(SignInAttempted(
                          userId: _userId,
                          appId: _appId,
                          tenantId: _tenantId.isEmpty ? null : _tenantId,
                          clientId: _clientId,
                          method: _method,
                          factorValid: false,
                        )),
                        icon: const Icon(Icons.error_outline, size: 16, color: AuthPalette.danger),
                        label: const Text('Simulate Wrong Password', style: TextStyle(color: AuthPalette.danger)),
                      ),
                    ],
                  ),
                  if (lastDecision != null) ...[
                    const SizedBox(height: 14),
                    Container(
                      width: double.infinity,
                      padding: const EdgeInsets.all(13),
                      decoration: BoxDecoration(
                        color: (lastDecision.allowed ? AuthPalette.ok : AuthPalette.danger).withValues(alpha: 0.09),
                        borderRadius: BorderRadius.circular(8),
                        border: Border.all(color: (lastDecision.allowed ? AuthPalette.ok : AuthPalette.danger).withValues(alpha: 0.35)),
                      ),
                      child: Text(
                        '\${lastDecision.allowed ? "ALLOWED" : "DENIED"} (\${lastDecision.code}) — \${lastDecision.detail}',
                        style: TextStyle(
                          fontSize: 12.8,
                          fontWeight: FontWeight.w700,
                          color: lastDecision.allowed ? AuthPalette.ok : AuthPalette.danger,
                        ),
                      ),
                    ),
                  ],
                ],
              ),
            ),
            const SizedBox(height: 16),
            AuthSectionCard(
              title: 'Active & Recent Auth Sessions',
              subtitle: 'Revoking a session also invalidates linked oidc_artifacts rows',
              icon: Icons.devices_outlined,
              child: Column(
                children: st.sessions.map((s) => Container(
                      padding: const EdgeInsets.symmetric(vertical: 11),
                      decoration: BoxDecoration(border: Border(bottom: BorderSide(color: Theme.of(context).dividerColor.withValues(alpha: 0.6)))),
                      child: Wrap(
                        spacing: 12,
                        runSpacing: 8,
                        crossAxisAlignment: WrapCrossAlignment.center,
                        children: [
                          SizedBox(
                            width: 240,
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(s.userName, style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 13.5)),
                                Text('\${s.deviceName} · \${s.ipAddress}', style: TextStyle(fontSize: 11.5, color: Theme.of(context).colorScheme.onSurfaceVariant)),
                              ],
                            ),
                          ),
                          AuthTagPill(label: s.clientId),
                          AuthTagPill(label: s.amr.join('+')),
                          StatusText(status: s.revoked ? 'revoked' : 'active', compact: true),
                          if (!s.revoked)
                            OutlinedButton.icon(
                              onPressed: () => bloc.add(SessionRevoked(s.sessionId)),
                              icon: const Icon(Icons.logout_outlined, size: 15, color: AuthPalette.danger),
                              label: const Text('Revoke', style: TextStyle(color: AuthPalette.danger)),
                            ),
                        ],
                      ),
                    )).toList(),
              ),
            ),
          ],
        );
      },
    );
  }
}
`);

  add('lib/screens/operators_screen.dart', 'Screens (15)', 'dart', 'Operators & RBAC matrix screen using AuthBloc and adaptive right/bottom sheet', `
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

class OperatorsScreen extends StatelessWidget {
  const OperatorsScreen({super.key});

  static const List<Map<String, Object>> _perms = [
    {'code': 'platform:applications:write', 'super': true, 'op': false},
    {'code': 'platform:keys:rotate', 'super': true, 'op': false},
    {'code': 'platform:operators:grant', 'super': true, 'op': false},
    {'code': 'platform:policy:write', 'super': true, 'op': false},
    {'code': 'platform:audit:read', 'super': true, 'op': true},
    {'code': 'tenant:create', 'super': true, 'op': true},
    {'code': 'tenant:suspend', 'super': true, 'op': true},
    {'code': 'tenant:domains:verify', 'super': true, 'op': true},
    {'code': 'tenant:sso:manage', 'super': true, 'op': true},
    {'code': 'oauth:clients:manage', 'super': true, 'op': true},
    {'code': 'user:unlock', 'super': true, 'op': true},
  ];

  @override
  Widget build(BuildContext context) {
    return BlocBuilder<AuthBloc, AuthState>(
      builder: (context, st) {
        final bloc = context.read<AuthBloc>();
        final p = st.platformPolicy;
        final supers = st.operatorRoles.where((r) => r.roleCode == 'platform_super_admin').length;

        return ListView(
          padding: const EdgeInsets.fromLTRB(20, 18, 20, 32),
          children: [
            AuthPageHeader(
              schemaRef: 'auth_schema.platform_user_roles · platform_security_policy',
              title: 'Operators & RBAC Matrix',
              subtitle: 'Guard the last platform_super_admin, tune the singleton platform security policy, and review all 11 platform permissions.',
              icon: Icons.admin_panel_settings_outlined,
              actions: [
                FilledButton.icon(
                  onPressed: () => AuthSheets.showGrantOperator(context),
                  icon: const Icon(Icons.person_add_outlined, size: 17),
                  label: const Text('Grant Role'),
                ),
              ],
            ),
            const SizedBox(height: 16),
            AuthStatsGrid(
              items: [
                AuthStatItem(label: 'Role Grants', value: '\${st.operatorRoles.length}', sub: 'Active operator bindings', icon: Icons.admin_panel_settings_outlined),
                AuthStatItem(label: 'Super Admins', value: '\$supers', sub: 'Guard blocks revoking last', icon: Icons.shield_outlined),
                AuthStatItem(label: 'Permission Codes', value: '\${_perms.length}', sub: 'RBAC capability matrix', icon: Icons.grid_view_outlined),
                AuthStatItem(label: 'Platform MFA', value: p.mfaRequired ? 'REQUIRED' : 'OFF', sub: 'Min \${p.passwordMinLength} chars', icon: Icons.lock_outline, statusColor: p.mfaRequired ? AuthPalette.ok : AuthPalette.warn),
              ],
            ),
            const SizedBox(height: 16),
            AuthSectionCard(
              title: 'Active Platform Role Assignments',
              icon: Icons.badge_outlined,
              child: Column(
                children: st.operatorRoles.map((r) {
                  final u = st.users.firstWhere((x) => x.id == r.userId, orElse: () => st.users.first);
                  return Container(
                    padding: const EdgeInsets.symmetric(vertical: 11),
                    decoration: BoxDecoration(border: Border(bottom: BorderSide(color: Theme.of(context).dividerColor.withValues(alpha: 0.6)))),
                    child: Wrap(
                      spacing: 12,
                      runSpacing: 8,
                      crossAxisAlignment: WrapCrossAlignment.center,
                      children: [
                        SizedBox(
                          width: 240,
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(u.displayName, style: const TextStyle(fontWeight: FontWeight.w700)),
                              Text('\${r.reason} · exp: \${r.expiresAt}', style: TextStyle(fontSize: 11.5, color: Theme.of(context).colorScheme.onSurfaceVariant)),
                            ],
                          ),
                        ),
                        AuthTagPill(label: r.roleCode),
                        OutlinedButton.icon(
                          onPressed: () => bloc.add(OperatorRoleRevoked(r.userId, r.roleCode)),
                          icon: const Icon(Icons.remove_circle_outline, size: 15),
                          label: const Text('Revoke'),
                        ),
                      ],
                    ),
                  );
                }).toList(),
              ),
            ),
            const SizedBox(height: 14),
            AuthSectionCard(
              title: 'Singleton Platform Security Policy',
              subtitle: 'Applies strictly to all users holding any platform role',
              icon: Icons.policy_outlined,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  SwitchListTile(
                    contentPadding: EdgeInsets.zero,
                    title: const Text('Require MFA for all platform operators', style: TextStyle(fontWeight: FontWeight.w600)),
                    value: p.mfaRequired,
                    onChanged: (v) => bloc.add(PlatformPolicyUpdated(SecurityPolicy(
                      mfaRequired: v,
                      passwordMinLength: p.passwordMinLength,
                      passwordHistoryCount: p.passwordHistoryCount,
                      lockoutThreshold: p.lockoutThreshold,
                      lockoutMinutes: p.lockoutMinutes,
                      passwordMaxAgeDays: p.passwordMaxAgeDays,
                      sessionIdleMinutes: p.sessionIdleMinutes,
                      sessionMaxHours: p.sessionMaxHours,
                      allowedLoginMethods: p.allowedLoginMethods,
                    ))),
                  ),
                  Text('Minimum Password Length: \${p.passwordMinLength} chars', style: const TextStyle(fontSize: 12.5, fontWeight: FontWeight.w600)),
                  Slider(
                    min: 12,
                    max: 32,
                    divisions: 20,
                    value: p.passwordMinLength.toDouble().clamp(12, 32).toDouble(),
                    onChanged: (v) => bloc.add(PlatformPolicyUpdated(SecurityPolicy(
                      mfaRequired: p.mfaRequired,
                      passwordMinLength: v.round(),
                      passwordHistoryCount: p.passwordHistoryCount,
                      lockoutThreshold: p.lockoutThreshold,
                      lockoutMinutes: p.lockoutMinutes,
                      passwordMaxAgeDays: p.passwordMaxAgeDays,
                      sessionIdleMinutes: p.sessionIdleMinutes,
                      sessionMaxHours: p.sessionMaxHours,
                      allowedLoginMethods: p.allowedLoginMethods,
                    ))),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 14),
            AuthSectionCard(
              title: '11-Code RBAC Permission Matrix',
              icon: Icons.grid_on_outlined,
              child: Column(
                children: _perms.map((row) {
                  final code = row['code'] as String;
                  final sup = row['super'] as bool;
                  final op = row['op'] as bool;
                  return Container(
                    padding: const EdgeInsets.symmetric(vertical: 8),
                    decoration: BoxDecoration(border: Border(bottom: BorderSide(color: Theme.of(context).dividerColor.withValues(alpha: 0.6)))),
                    child: Row(
                      children: [
                        Expanded(child: Text(code, style: const TextStyle(fontFamily: 'monospace', fontSize: 12))),
                        AuthTagPill(label: sup ? 'SUPER ✓' : 'SUPER —', color: sup ? AuthPalette.ok : null),
                        const SizedBox(width: 8),
                        AuthTagPill(label: op ? 'OP ✓' : 'OP —', color: op ? AuthPalette.ok : null),
                      ],
                    ),
                  );
                }).toList(),
              ),
            ),
          ],
        );
      },
    );
  }
}
`);

  add('lib/screens/keys_screen.dart', 'Screens (15)', 'dart', 'Encryption keys, re-encryption backlog & JWKS signing keys screen using AuthBloc and adaptive sheet', `
import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import '../bloc/auth_bloc.dart';
import '../bloc/auth_event.dart';
import '../bloc/auth_state.dart';
import '../theme/auth_theme.dart';
import '../widgets/auth_sheets.dart';
import '../widgets/auth_ui.dart';
import '../widgets/status_text.dart';

class KeysScreen extends StatelessWidget {
  const KeysScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return BlocBuilder<AuthBloc, AuthState>(
      builder: (context, st) {
        final bloc = context.read<AuthBloc>();
        final backlog = st.reencryptionBacklog;
        final totalRows = backlog.fold<int>(0, (s, b) => s + b.rowCount);

        return ListView(
          padding: const EdgeInsets.fromLTRB(20, 18, 20, 32),
          children: [
            AuthPageHeader(
              schemaRef: 'auth_schema.encryption_keys · signing_keys · v_reencryption_backlog',
              title: 'Keys & Encryption Lifecycle',
              subtitle: 'Rotate AES-256-GCM envelope keys, drain the live re-encryption backlog before retirement, and manage JWKS signing keys (next → active → retiring → retired).',
              icon: Icons.enhanced_encryption_outlined,
              actions: [
                OutlinedButton.icon(
                  onPressed: () {
                    final id = 'jwks-\${DateTime.now().millisecondsSinceEpoch % 10000}';
                    bloc.add(SigningKeyAdded(id, st.oidcConfig.signingAlg));
                  },
                  icon: const Icon(Icons.key_outlined, size: 16),
                  label: const Text('Stage Signing Key'),
                ),
                FilledButton.icon(
                  onPressed: () => AuthSheets.showRotateEncryptionKey(context),
                  icon: const Icon(Icons.autorenew_outlined, size: 17),
                  label: const Text('Rotate Encryption Key'),
                ),
              ],
            ),
            const SizedBox(height: 16),
            AuthStatsGrid(
              items: [
                AuthStatItem(label: 'Encryption Keys', value: '\${st.encryptionKeys.length}', sub: 'AES-256-GCM KMS refs', icon: Icons.enhanced_encryption_outlined),
                AuthStatItem(label: 'Backlog Rows', value: '\$totalRows', sub: totalRows == 0 ? 'Safe to retire old keys' : 'Pending re-encryption', icon: Icons.sync_problem_outlined, statusColor: totalRows == 0 ? AuthPalette.ok : AuthPalette.warn),
                AuthStatItem(label: 'Signing Keys', value: '\${st.signingKeys.length}', sub: 'Published via JWKS', icon: Icons.verified_outlined),
                AuthStatItem(label: 'Active Alg', value: st.oidcConfig.signingAlg, sub: 'Default ID token signer', icon: Icons.shield_outlined),
              ],
            ),
            const SizedBox(height: 16),
            AuthSectionCard(
              title: 'Encryption Key Registry (AES-256-GCM)',
              icon: Icons.vpn_key_outlined,
              child: Column(
                children: st.encryptionKeys.map((k) {
                  final keyBacklog = backlog.where((b) => b.encryptionKeyId == k.keyId).fold<int>(0, (s, b) => s + b.rowCount);
                  return Container(
                    padding: const EdgeInsets.symmetric(vertical: 11),
                    decoration: BoxDecoration(border: Border(bottom: BorderSide(color: Theme.of(context).dividerColor.withValues(alpha: 0.6)))),
                    child: Wrap(
                      spacing: 12,
                      runSpacing: 8,
                      crossAxisAlignment: WrapCrossAlignment.center,
                      children: [
                        SizedBox(
                          width: 260,
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(k.keyId, style: const TextStyle(fontFamily: 'monospace', fontWeight: FontWeight.w700)),
                              Text(k.keyRef, style: TextStyle(fontSize: 11, fontFamily: 'monospace', color: Theme.of(context).colorScheme.onSurfaceVariant)),
                            ],
                          ),
                        ),
                        AuthTagPill(label: k.algorithm),
                        AuthTagPill(label: '\$keyBacklog backlog rows', color: keyBacklog > 0 ? AuthPalette.warn : AuthPalette.ok),
                        StatusText(status: k.status, compact: true),
                        if (k.status != 'active' && keyBacklog > 0)
                          FilledButton.tonalIcon(
                            onPressed: () => bloc.add(BacklogReencrypted(k.keyId)),
                            icon: const Icon(Icons.sync_outlined, size: 15),
                            label: const Text('Re-encrypt'),
                          ),
                        if (k.status != 'active' && k.status != 'retired')
                          OutlinedButton.icon(
                            onPressed: () => bloc.add(EncryptionKeyRetired(k.keyId)),
                            icon: const Icon(Icons.archive_outlined, size: 15),
                            label: const Text('Retire'),
                          ),
                      ],
                    ),
                  );
                }).toList(),
              ),
            ),
            const SizedBox(height: 14),
            AuthSectionCard(
              title: 'Live Re-Encryption Backlog (v_reencryption_backlog)',
              icon: Icons.table_chart_outlined,
              child: backlog.isEmpty
                  ? const Padding(
                      padding: EdgeInsets.symmetric(vertical: 8),
                      child: Text('Zero rows pending re-encryption. Every encrypted column is on the active key.', style: TextStyle(color: AuthPalette.ok, fontWeight: FontWeight.w600)),
                    )
                  : Column(
                      children: backlog.map((b) => AuthKvRow(label: b.tableName, value: '\${b.rowCount} rows on \${b.encryptionKeyId} (\${b.keyStatus})', mono: true, valueColor: AuthPalette.warn)).toList(),
                    ),
            ),
            const SizedBox(height: 14),
            AuthSectionCard(
              title: 'JWT Signing Keys (JWKS Lifecycle)',
              subtitle: 'next → active → retiring → retired',
              icon: Icons.draw_outlined,
              child: Column(
                children: st.signingKeys.map((sk) => Container(
                      padding: const EdgeInsets.symmetric(vertical: 11),
                      decoration: BoxDecoration(border: Border(bottom: BorderSide(color: Theme.of(context).dividerColor.withValues(alpha: 0.6)))),
                      child: Wrap(
                        spacing: 12,
                        runSpacing: 8,
                        crossAxisAlignment: WrapCrossAlignment.center,
                        children: [
                          SizedBox(
                            width: 240,
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(sk.keyId, style: const TextStyle(fontFamily: 'monospace', fontWeight: FontWeight.w700)),
                                Text(sk.publicJwkPreview, maxLines: 1, overflow: TextOverflow.ellipsis, style: TextStyle(fontSize: 10.5, fontFamily: 'monospace', color: Theme.of(context).colorScheme.onSurfaceVariant)),
                              ],
                            ),
                          ),
                          AuthTagPill(label: sk.alg),
                          StatusText(status: sk.status, compact: true),
                          if (sk.status == 'next')
                            FilledButton.tonal(
                              onPressed: () => bloc.add(SigningKeyActivated(sk.keyId)),
                              child: const Text('Promote Active'),
                            ),
                          if (sk.status == 'retiring' || sk.status == 'next')
                            OutlinedButton(
                              onPressed: () => bloc.add(SigningKeyRetired(sk.keyId)),
                              child: const Text('Retire'),
                            ),
                        ],
                      ),
                    )).toList(),
              ),
            ),
          ],
        );
      },
    );
  }
}
`);

  add('lib/screens/events_schema_screen.dart', 'Screens (15)', 'dart', 'Audit events, outbox relay & 37-table auth_schema v4 explorer using AuthBloc', `
import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import '../bloc/auth_bloc.dart';
import '../bloc/auth_event.dart';
import '../bloc/auth_state.dart';
import '../theme/auth_theme.dart';
import '../widgets/auth_ui.dart';
import '../widgets/status_text.dart';

class EventsSchemaScreen extends StatefulWidget {
  const EventsSchemaScreen({super.key});

  @override
  State<EventsSchemaScreen> createState() => _EventsSchemaScreenState();
}

class _EventsSchemaScreenState extends State<EventsSchemaScreen> {
  String _tab = 'Security Events';

  static const List<Map<String, String>> _schemaGroups = [
    {'domain': 'Applications & Tenancy (6)', 'tables': 'applications, tenants, tenant_domains, tenant_sso_connections, tenant_security_policies, tenant_settings'},
    {'domain': 'OAuth 2.0 & OIDC Core (8)', 'tables': 'oauth_clients, oauth_client_secrets, oauth_client_redirect_uris, oauth_client_api_links, resource_apis, api_scopes, oidc_artifacts, authorization_codes'},
    {'domain': 'Users & Credentials (7)', 'tables': 'users, user_credentials, user_mfa_factors, user_recovery_codes, tenant_memberships, password_history, email_verifications'},
    {'domain': 'Sessions & Security Gate (5)', 'tables': 'auth_sessions, login_attempts, account_lockouts, security_events, risk_evaluations'},
    {'domain': 'Operators & RBAC (4)', 'tables': 'platform_roles, platform_permissions, platform_role_permissions, platform_user_roles, platform_security_policy'},
    {'domain': 'Keys, Outbox & Automation (7)', 'tables': 'encryption_keys, signing_keys, outbox_events, crm_sync_inbox, workflows, workflow_runs, webhook_deliveries'},
  ];

  @override
  Widget build(BuildContext context) {
    return BlocBuilder<AuthBloc, AuthState>(
      builder: (context, st) {
        final bloc = context.read<AuthBloc>();
        final pendingOutbox = st.outboxEvents.where((o) => !o.published).length;

        return ListView(
          padding: const EdgeInsets.fromLTRB(20, 18, 20, 32),
          children: [
            AuthPageHeader(
              schemaRef: 'auth_schema v4 · 37 tables · 1 view · 52 functions',
              title: 'Events, Outbox & Schema Explorer',
              subtitle: 'Inspect append-only login attempts and security events, relay transactional outbox events to CRM, and explore the full 37-table PostgreSQL schema.',
              icon: Icons.storage_outlined,
              actions: [
                OutlinedButton.icon(
                  onPressed: () {
                    final now = DateTime.now();
                    final id = 'crm-msg-\${now.millisecondsSinceEpoch % 10000}';
                    bloc.add(CrmSyncSimulated(
                      messageId: id,
                      appCode: st.applications.first.code,
                      code: 'synced_\${now.second}',
                      name: 'CRM Synced Workspace \${now.second}',
                      slug: 'crm-ws-\${now.second}',
                    ));
                  },
                  icon: const Icon(Icons.sync_outlined, size: 16),
                  label: const Text('Simulate CRM Sync'),
                ),
                FilledButton.icon(
                  onPressed: () => bloc.add(const OutboxRelayRequested()),
                  icon: const Icon(Icons.send_outlined, size: 16),
                  label: Text('Relay Pending (\$pendingOutbox)'),
                ),
              ],
            ),
            const SizedBox(height: 16),
            AuthFilterBar(
              tabs: const ['Security Events', 'Login Attempts', 'Outbox & Sync', '37-Table Schema'],
              selected: _tab,
              onSelected: (v) => setState(() => _tab = v),
            ),
            const SizedBox(height: 16),
            if (_tab == 'Security Events')
              AuthSectionCard(
                title: 'Append-Only Security Event Stream',
                icon: Icons.shield_outlined,
                child: Column(
                  children: st.securityEvents.map((e) {
                    final isAlert = e.eventType.contains('blocked') || e.eventType.contains('revoked') || e.eventType.contains('locked');
                    return Container(
                      padding: const EdgeInsets.symmetric(vertical: 9),
                      decoration: BoxDecoration(border: Border(bottom: BorderSide(color: Theme.of(context).dividerColor.withValues(alpha: 0.6)))),
                      child: Row(
                        children: [
                          AuthTagPill(label: e.eventType, color: isAlert ? AuthPalette.danger : null),
                          const SizedBox(width: 10),
                          Expanded(child: Text('\${e.userLabel}: \${e.details}', style: const TextStyle(fontSize: 12.5))),
                          Text(e.occurredAt, style: TextStyle(fontSize: 11, fontFamily: 'monospace', color: Theme.of(context).colorScheme.onSurfaceVariant)),
                        ],
                      ),
                    );
                  }).toList(),
                ),
              )
            else if (_tab == 'Login Attempts')
              AuthSectionCard(
                title: 'Login Attempts Audit Log',
                icon: Icons.login_outlined,
                child: Column(
                  children: st.loginAttempts.map((l) => Container(
                        padding: const EdgeInsets.symmetric(vertical: 9),
                        decoration: BoxDecoration(border: Border(bottom: BorderSide(color: Theme.of(context).dividerColor.withValues(alpha: 0.6)))),
                        child: Wrap(
                          spacing: 10,
                          runSpacing: 6,
                          crossAxisAlignment: WrapCrossAlignment.center,
                          children: [
                            StatusText(status: l.succeeded ? 'succeeded' : 'denied', compact: true),
                            Text(l.email, style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 12.5)),
                            AuthTagPill(label: l.method),
                            AuthTagPill(label: l.clientId),
                            if (l.failureReason != null) Text(l.failureReason!, style: const TextStyle(fontSize: 11.5, color: AuthPalette.danger)),
                          ],
                        ),
                      )).toList(),
                ),
              )
            else if (_tab == 'Outbox & Sync')
              AuthSectionCard(
                title: 'Transactional Outbox Events',
                icon: Icons.outbox_outlined,
                child: Column(
                  children: st.outboxEvents.map((o) => Container(
                        padding: const EdgeInsets.symmetric(vertical: 10),
                        decoration: BoxDecoration(border: Border(bottom: BorderSide(color: Theme.of(context).dividerColor.withValues(alpha: 0.6)))),
                        child: Wrap(
                          spacing: 10,
                          runSpacing: 6,
                          crossAxisAlignment: WrapCrossAlignment.center,
                          children: [
                            StatusText(status: o.published ? 'published' : 'pending', compact: true),
                            AuthTagPill(label: o.eventType),
                            Text('\${o.aggregateType} v\${o.version} · \${o.payload}', style: const TextStyle(fontSize: 12, fontFamily: 'monospace')),
                          ],
                        ),
                      )).toList(),
                ),
              )
            else
              AuthSectionCard(
                title: 'auth_schema v4 Domain Catalog (37 Tables)',
                icon: Icons.schema_outlined,
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: _schemaGroups.map((g) => Padding(
                        padding: const EdgeInsets.only(bottom: 12),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(g['domain']!, style: TextStyle(fontSize: 13.5, fontWeight: FontWeight.w700, color: Theme.of(context).colorScheme.primary)),
                            const SizedBox(height: 4),
                            Text(g['tables']!, style: const TextStyle(fontFamily: 'monospace', fontSize: 12, height: 1.5)),
                          ],
                        ),
                      )).toList(),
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
