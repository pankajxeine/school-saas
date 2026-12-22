/* Keyline Auth Flutter — Security & Ops 6 screens: Users & Memberships, Credentials & MFA, Sign-In & Sessions, Operators & RBAC, Keys & Encryption, Events & Schema. */
export function addAuthSecurityScreens(add) {
  add('lib/screens/users_screen.dart', 'Screens (15)', 'dart', 'Global identity registry, tenant memberships management, effective policy computation, unlock, suspend & GDPR PII erasure', `
import 'package:flutter/material.dart';
import '../domain/auth_rules.dart';
import '../models/auth_models.dart';
import '../state/auth_controller.dart';
import '../theme/auth_theme.dart';
import '../widgets/auth_dialogs.dart';
import '../widgets/auth_ui.dart';
import '../widgets/status_text.dart';

class UsersScreen extends StatefulWidget {
  const UsersScreen({super.key, required this.controller});
  final AuthController controller;

  @override
  State<UsersScreen> createState() => _UsersScreenState();
}

class _UsersScreenState extends State<UsersScreen> {
  String _query = '';

  @override
  Widget build(BuildContext context) {
    final c = widget.controller;
    final live = c.users.where((u) => u.status != 'deleted').toList();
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
          accent: AuthPalette.emerald,
          icon: Icons.group_rounded,
          actions: [
            OutlinedButton.icon(
              onPressed: () => AuthDialogs.showAddMembership(context, c),
              icon: const Icon(Icons.person_add_alt_1_rounded, size: 16),
              label: const Text('Assign Membership'),
            ),
            FilledButton.icon(
              style: FilledButton.styleFrom(backgroundColor: AuthPalette.emerald),
              onPressed: () => AuthDialogs.showNewUser(context, c),
              icon: const Icon(Icons.add, size: 17),
              label: const Text('New User'),
            ),
          ],
        ),
        const SizedBox(height: 16),
        AuthStatsGrid(
          items: [
            AuthStatItem(label: 'Global Users', value: '\${live.length}', sub: 'Active non-erased', icon: Icons.group_rounded, color: AuthPalette.emerald),
            AuthStatItem(label: 'MFA Enrolled', value: '\${live.where((u) => u.mfaEnrolled).length}', sub: 'TOTP / Passkey ready', icon: Icons.verified_user_rounded, color: AuthPalette.violet),
            AuthStatItem(label: 'Locked Out', value: '\${live.where((u) => u.locked).length}', sub: 'Failed attempt guard', icon: Icons.lock_rounded, color: AuthPalette.rose),
            AuthStatItem(label: 'Memberships', value: '\${c.memberships.where((m) => m.status == "active").length}', sub: 'Active tenant links', icon: Icons.badge_rounded, color: AuthPalette.sky),
          ],
        ),
        const SizedBox(height: 16),
        TextField(
          decoration: const InputDecoration(
            prefixIcon: Icon(Icons.search_rounded),
            hintText: 'Search identities by name or normalized email...',
          ),
          onChanged: (v) => setState(() => _query = v),
        ),
        const SizedBox(height: 16),
        ...filtered.map((u) {
          final userMems = c.memberships.where((m) => m.userId == u.id).toList();
          final policies = <SecurityPolicy>[
            if (u.hasPlatformRole) c.platformPolicy,
            ...userMems.where((m) => m.status == 'active').map((m) => c.policyForTenant(m.tenantId)),
          ];
          final eff = AuthRules.computeEffectivePolicy(policies);
          final color = u.locked ? AuthPalette.rose : (u.hasPlatformRole ? AuthPalette.amber : AuthPalette.emerald);

          return Padding(
            padding: const EdgeInsets.only(bottom: 12),
            child: AuthSectionCard(
              title: u.displayName,
              subtitle: '\${u.email ?? "erased@redacted"} · v\${u.version} · failed: \${u.failedCount}',
              icon: u.hasPlatformRole ? Icons.admin_panel_settings_rounded : Icons.person_rounded,
              accent: color,
              trailing: Wrap(
                spacing: 8,
                children: [
                  if (u.hasPlatformRole) const AuthTagPill(label: 'OPERATOR', color: AuthPalette.amber),
                  AuthTagPill(label: u.mfaEnrolled ? 'MFA ON' : 'NO MFA', color: u.mfaEnrolled ? AuthPalette.emerald : AuthPalette.rose),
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
                        final t = c.tenants.firstWhere((x) => x.id == m.tenantId, orElse: () => c.tenants.first);
                        return InputChip(
                          label: Text('\${t.name}\${m.isDefault ? " ★" : ""} (\${m.status})', style: const TextStyle(fontSize: 11.5)),
                          onPressed: () => c.setMembershipStatus(m.id, m.status == 'active' ? 'suspended' : 'active'),
                          avatar: Icon(m.status == 'active' ? Icons.check_circle : Icons.pause_circle, size: 15, color: m.status == 'active' ? AuthPalette.emerald : AuthPalette.amber),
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
                          style: FilledButton.styleFrom(backgroundColor: AuthPalette.emerald),
                          onPressed: () => c.unlockUser(u.id),
                          icon: const Icon(Icons.lock_open_rounded, size: 16),
                          label: const Text('Unlock Account'),
                        ),
                      OutlinedButton.icon(
                        onPressed: () => c.setUserStatus(u.id, u.status == 'active' ? 'suspended' : 'active'),
                        icon: Icon(u.status == 'active' ? Icons.block : Icons.restore, size: 16),
                        label: Text(u.status == 'active' ? 'Suspend' : 'Activate'),
                      ),
                      OutlinedButton.icon(
                        onPressed: () => c.eraseUser(u.id),
                        icon: const Icon(Icons.delete_forever_outlined, size: 16, color: AuthPalette.rose),
                        label: const Text('Erase PII', style: TextStyle(color: AuthPalette.rose)),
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

  add('lib/screens/mfa_credentials_screen.dart', 'Screens (15)', 'dart', 'E2E Credentials & MFA console managing Passkeys/WebAuthn, TOTP authenticators, recovery codes, and password hashes', `
import 'package:flutter/material.dart';
import '../state/auth_controller.dart';
import '../theme/auth_theme.dart';
import '../widgets/auth_dialogs.dart';
import '../widgets/auth_ui.dart';
import '../widgets/status_text.dart';

class MfaCredentialsScreen extends StatefulWidget {
  const MfaCredentialsScreen({super.key, required this.controller});
  final AuthController controller;

  @override
  State<MfaCredentialsScreen> createState() => _MfaCredentialsScreenState();
}

class _MfaCredentialsScreenState extends State<MfaCredentialsScreen> {
  String _tab = 'MFA Factors';

  @override
  Widget build(BuildContext context) {
    final c = widget.controller;
    final activeFactors = c.mfaFactors.where((f) => f.status == 'active').toList();
    final passkeys = c.credentials.where((cr) => cr.type == 'passkey' || cr.type == 'webauthn').length;
    final verifiedFactors = activeFactors.where((f) => f.verified).length;

    return ListView(
      padding: const EdgeInsets.fromLTRB(20, 18, 20, 32),
      children: [
        AuthPageHeader(
          schemaRef: 'auth_schema.user_credentials · user_mfa_factors',
          title: 'Credentials & MFA',
          subtitle: 'End-to-end management of Argon2id password credentials, WebAuthn Passkeys, TOTP authenticators, and single-use recovery codes.',
          accent: AuthPalette.violet,
          icon: Icons.fingerprint_rounded,
          actions: [
            FilledButton.icon(
              style: FilledButton.styleFrom(backgroundColor: AuthPalette.violet),
              onPressed: () => AuthDialogs.showEnrollMfa(context, c),
              icon: const Icon(Icons.add_moderator_rounded, size: 17),
              label: const Text('Enroll MFA Factor'),
            ),
          ],
        ),
        const SizedBox(height: 16),
        AuthStatsGrid(
          items: [
            AuthStatItem(label: 'Active Credentials', value: '\${c.credentials.where((x) => x.status == "active").length}', sub: 'Passwords, Passkeys, OTP', icon: Icons.password_rounded, color: AuthPalette.indigo),
            AuthStatItem(label: 'Passkeys (WebAuthn)', value: '\$passkeys', sub: 'Phishing-resistant FIDO2', icon: Icons.fingerprint_rounded, color: AuthPalette.violet),
            AuthStatItem(label: 'MFA Factors', value: '\${activeFactors.length}', sub: '\$verifiedFactors verified', icon: Icons.security_rounded, color: AuthPalette.emerald),
            AuthStatItem(label: 'Users w/o MFA', value: '\${c.users.where((u) => u.status != "deleted" && !u.mfaEnrolled).length}', sub: 'Follow-up recommended', icon: Icons.warning_amber_rounded, color: AuthPalette.amber),
          ],
        ),
        const SizedBox(height: 16),
        AuthFilterBar(
          tabs: const ['MFA Factors', 'Credentials Vault'],
          selected: _tab,
          accent: AuthPalette.violet,
          onSelected: (v) => setState(() => _tab = v),
        ),
        const SizedBox(height: 16),
        if (_tab == 'MFA Factors')
          ...c.mfaFactors.map((f) {
            final user = c.users.firstWhere((u) => u.id == f.userId, orElse: () => c.users.first);
            final col = f.factorType == 'passkey' ? AuthPalette.violet : (f.factorType == 'totp' ? AuthPalette.sky : AuthPalette.amber);
            return Padding(
              padding: const EdgeInsets.only(bottom: 12),
              child: AuthSectionCard(
                title: f.label,
                subtitle: '\${user.displayName} · \${user.email ?? "redacted"}',
                icon: f.factorType == 'passkey' ? Icons.fingerprint_rounded : (f.factorType == 'totp' ? Icons.phonelink_lock_rounded : Icons.key_rounded),
                accent: col,
                trailing: Wrap(
                  spacing: 8,
                  children: [
                    AuthTagPill(label: f.factorType.toUpperCase(), color: col),
                    if (f.isPrimary) const AuthTagPill(label: 'PRIMARY', color: AuthPalette.indigo),
                    StatusText(status: f.status == 'active' ? (f.verified ? 'verified' : 'pending') : 'revoked', compact: true),
                  ],
                ),
                child: Wrap(
                  spacing: 10,
                  runSpacing: 8,
                  children: [
                    if (f.status == 'active' && !f.verified)
                      FilledButton.icon(
                        style: FilledButton.styleFrom(backgroundColor: AuthPalette.emerald),
                        onPressed: () => c.verifyMfaFactor(f.id),
                        icon: const Icon(Icons.verified_outlined, size: 16),
                        label: const Text('Verify Factor'),
                      ),
                    if (f.status == 'active')
                      OutlinedButton.icon(
                        onPressed: () => c.revokeMfaFactor(f.id),
                        icon: const Icon(Icons.block, size: 16, color: AuthPalette.rose),
                        label: const Text('Revoke Factor', style: TextStyle(color: AuthPalette.rose)),
                      ),
                  ],
                ),
              ),
            );
          })
        else
          ...c.credentials.map((cr) {
            final user = c.users.firstWhere((u) => u.id == cr.userId, orElse: () => c.users.first);
            final col = switch (cr.type) {
              'passkey' => AuthPalette.violet,
              'password' => AuthPalette.indigo,
              'email_otp' => AuthPalette.teal,
              _ => AuthPalette.sky,
            };
            return Padding(
              padding: const EdgeInsets.only(bottom: 12),
              child: AuthSectionCard(
                title: cr.label,
                subtitle: '\${user.displayName} · Created: \${cr.createdAt} · Last used: \${cr.lastUsedAt}',
                icon: cr.type == 'passkey' ? Icons.fingerprint_rounded : Icons.password_rounded,
                accent: col,
                trailing: Wrap(
                  spacing: 8,
                  children: [
                    AuthTagPill(label: cr.type.toUpperCase(), color: col),
                    StatusText(status: cr.status, compact: true),
                  ],
                ),
                child: OutlinedButton.icon(
                  onPressed: () {
                    c.rotateCredential(cr.id);
                    ScaffoldMessenger.of(context).showSnackBar(
                      SnackBar(content: Text('Rotated credential \${cr.label} for \${user.displayName}.')),
                    );
                  },
                  icon: const Icon(Icons.refresh_rounded, size: 16),
                  label: const Text('Rotate / Re-issue Credential'),
                ),
              ),
            );
          }),
      ],
    );
  }
}
`);

  add('lib/screens/sessions_screen.dart', 'Screens (15)', 'dart', 'Sign-In Gate Simulator (fn_user_access) with lockout testing and live session / OIDC artifact revocation', `
import 'package:flutter/material.dart';
import '../domain/auth_rules.dart';
import '../state/auth_controller.dart';
import '../theme/auth_theme.dart';
import '../widgets/auth_ui.dart';
import '../widgets/status_text.dart';

class SessionsScreen extends StatefulWidget {
  const SessionsScreen({super.key, required this.controller});
  final AuthController controller;

  @override
  State<SessionsScreen> createState() => _SessionsScreenState();
}

class _SessionsScreenState extends State<SessionsScreen> {
  String _userId = '';
  String _appId = '';
  String _tenantId = '';
  String _clientId = '';
  String _method = 'password';
  AccessDecision? _lastDecision;

  @override
  void initState() {
    super.initState();
    final c = widget.controller;
    _userId = c.users.firstWhere((u) => u.status != 'deleted').id;
    _appId = c.activeAppId;
    _tenantId = c.tenants.first.id;
    _clientId = c.clients.first.clientId;
  }

  @override
  Widget build(BuildContext context) {
    final c = widget.controller;
    final liveUsers = c.users.where((u) => u.status != 'deleted').toList();
    if (!liveUsers.any((u) => u.id == _userId) && liveUsers.isNotEmpty) _userId = liveUsers.first.id;
    final activeSessions = c.sessions.where((s) => !s.revoked).length;

    return ListView(
      padding: const EdgeInsets.fromLTRB(20, 18, 20, 32),
      children: [
        AuthPageHeader(
          schemaRef: 'fn_user_access · auth_sessions · oidc_artifacts',
          title: 'Sign-In Gate & Active Sessions',
          subtitle: 'Simulate sign-in requests against live user, tenant, application, client, and MFA state. Revoke active sessions and linked OIDC tokens immediately.',
          accent: AuthPalette.emerald,
          icon: Icons.verified_user_rounded,
        ),
        const SizedBox(height: 16),
        AuthStatsGrid(
          items: [
            AuthStatItem(label: 'Live Sessions', value: '\$activeSessions', sub: 'Currently valid', icon: Icons.devices_rounded, color: AuthPalette.emerald),
            AuthStatItem(label: 'Revoked', value: '\${c.sessions.length - activeSessions}', sub: 'Backchannel terminated', icon: Icons.block_rounded, color: AuthPalette.rose),
            AuthStatItem(label: 'Attempts Logged', value: '\${c.loginAttempts.length}', sub: 'Audit table count', icon: Icons.fact_check_rounded, color: AuthPalette.sky),
            AuthStatItem(label: 'Success Rate', value: '\${c.loginAttempts.isEmpty ? 100 : ((c.loginAttempts.where((l) => l.succeeded).length / c.loginAttempts.length) * 100).round()}%', sub: 'Rolling gate ratio', icon: Icons.speed_rounded, color: AuthPalette.violet),
          ],
        ),
        const SizedBox(height: 18),
        AuthSectionCard(
          title: 'Interactive Sign-In Gate Simulator',
          subtitle: 'Evaluates application status, tenant status, membership, lockout, and MFA policy',
          icon: Icons.play_circle_outline_rounded,
          accent: AuthPalette.indigo,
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
                      items: c.applications.map((a) => DropdownMenuItem(value: a.id, child: Text(a.name, overflow: TextOverflow.ellipsis))).toList(),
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
                        ...c.tenants.map((t) => DropdownMenuItem(value: t.id, child: Text(t.name, overflow: TextOverflow.ellipsis))),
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
                      items: c.clients.map((cl) => DropdownMenuItem(value: cl.clientId, child: Text(cl.clientId, overflow: TextOverflow.ellipsis))).toList(),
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
                    style: FilledButton.styleFrom(backgroundColor: AuthPalette.emerald),
                    onPressed: () {
                      final d = c.attemptSignIn(
                        userId: _userId,
                        appId: _appId,
                        tenantId: _tenantId.isEmpty ? null : _tenantId,
                        clientId: _clientId,
                        method: _method,
                        factorValid: true,
                      );
                      setState(() => _lastDecision = d);
                    },
                    icon: const Icon(Icons.login_rounded, size: 17),
                    label: const Text('Attempt Sign-In'),
                  ),
                  OutlinedButton.icon(
                    onPressed: () {
                      final d = c.attemptSignIn(
                        userId: _userId,
                        appId: _appId,
                        tenantId: _tenantId.isEmpty ? null : _tenantId,
                        clientId: _clientId,
                        method: _method,
                        factorValid: false,
                      );
                      setState(() => _lastDecision = d);
                    },
                    icon: const Icon(Icons.error_outline, size: 16, color: AuthPalette.rose),
                    label: const Text('Simulate Wrong Password', style: TextStyle(color: AuthPalette.rose)),
                  ),
                ],
              ),
              if (_lastDecision != null) ...[
                const SizedBox(height: 14),
                Container(
                  width: double.infinity,
                  padding: const EdgeInsets.all(13),
                  decoration: BoxDecoration(
                    color: (_lastDecision!.allowed ? AuthPalette.emerald : AuthPalette.rose).withValues(alpha: 0.12),
                    borderRadius: BorderRadius.circular(10),
                    border: Border.all(color: (_lastDecision!.allowed ? AuthPalette.emerald : AuthPalette.rose).withValues(alpha: 0.45)),
                  ),
                  child: Text(
                    '\${_lastDecision!.allowed ? "ALLOWED" : "DENIED"} (\${_lastDecision!.code}) — \${_lastDecision!.detail}',
                    style: TextStyle(
                      fontSize: 13,
                      fontWeight: FontWeight.w700,
                      color: _lastDecision!.allowed ? AuthPalette.emerald : AuthPalette.rose,
                    ),
                  ),
                ),
              ],
            ],
          ),
        ),
        const SizedBox(height: 18),
        AuthSectionCard(
          title: 'Active & Recent Auth Sessions',
          subtitle: 'Revoking a session also invalidates linked oidc_artifacts rows',
          icon: Icons.devices_rounded,
          accent: AuthPalette.sky,
          child: Column(
            children: c.sessions.map((s) => Container(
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
                      AuthTagPill(label: s.clientId, color: AuthPalette.sky),
                      AuthTagPill(label: s.amr.join('+'), color: AuthPalette.violet),
                      StatusText(status: s.revoked ? 'revoked' : 'active', compact: true),
                      if (!s.revoked)
                        OutlinedButton.icon(
                          onPressed: () => c.revokeSession(s.sessionId),
                          icon: const Icon(Icons.logout_rounded, size: 15, color: AuthPalette.rose),
                          label: const Text('Revoke', style: TextStyle(color: AuthPalette.rose)),
                        ),
                    ],
                  ),
                )).toList(),
          ),
        ),
      ],
    );
  }
}
`);

  add('lib/screens/operators_screen.dart', 'Screens (15)', 'dart', 'Platform operators, singleton platform security policy, last super-admin guard & 11-code RBAC matrix', `
import 'package:flutter/material.dart';
import '../models/auth_models.dart';
import '../state/auth_controller.dart';
import '../theme/auth_theme.dart';
import '../widgets/auth_dialogs.dart';
import '../widgets/auth_ui.dart';
import '../widgets/status_text.dart';

class OperatorsScreen extends StatelessWidget {
  const OperatorsScreen({super.key, required this.controller});
  final AuthController controller;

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
    final c = controller;
    final p = c.platformPolicy;
    final supers = c.operatorRoles.where((r) => r.roleCode == 'platform_super_admin').length;

    return ListView(
      padding: const EdgeInsets.fromLTRB(20, 18, 20, 32),
      children: [
        AuthPageHeader(
          schemaRef: 'auth_schema.platform_user_roles · platform_security_policy',
          title: 'Operators & RBAC Matrix',
          subtitle: 'Guard the last platform_super_admin, tune the singleton platform security policy, and review all 11 platform permissions.',
          accent: AuthPalette.amber,
          icon: Icons.admin_panel_settings_rounded,
          actions: [
            FilledButton.icon(
              style: FilledButton.styleFrom(backgroundColor: AuthPalette.amber),
              onPressed: () => AuthDialogs.showGrantOperator(context, c),
              icon: const Icon(Icons.person_add_rounded, size: 17),
              label: const Text('Grant Role'),
            ),
          ],
        ),
        const SizedBox(height: 16),
        AuthStatsGrid(
          items: [
            AuthStatItem(label: 'Role Grants', value: '\${c.operatorRoles.length}', sub: 'Active operator bindings', icon: Icons.admin_panel_settings_rounded, color: AuthPalette.amber),
            AuthStatItem(label: 'Super Admins', value: '\$supers', sub: 'Guard blocks revoking last', icon: Icons.shield_rounded, color: AuthPalette.rose),
            AuthStatItem(label: 'Permission Codes', value: '\${_perms.length}', sub: 'RBAC capability matrix', icon: Icons.grid_view_rounded, color: AuthPalette.indigo),
            AuthStatItem(label: 'Platform MFA', value: p.mfaRequired ? 'REQUIRED' : 'OFF', sub: 'Min \${p.passwordMinLength} chars', icon: Icons.lock_rounded, color: AuthPalette.emerald),
          ],
        ),
        const SizedBox(height: 18),
        AuthSectionCard(
          title: 'Active Platform Role Assignments',
          icon: Icons.badge_rounded,
          accent: AuthPalette.amber,
          child: Column(
            children: c.operatorRoles.map((r) {
              final u = c.users.firstWhere((x) => x.id == r.userId, orElse: () => c.users.first);
              final isSuper = r.roleCode == 'platform_super_admin';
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
                    AuthTagPill(label: r.roleCode, color: isSuper ? AuthPalette.rose : AuthPalette.amber),
                    OutlinedButton.icon(
                      onPressed: () {
                        final err = c.revokeOperatorRole(r.userId, r.roleCode);
                        if (err != null) {
                          ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(err)));
                        }
                      },
                      icon: const Icon(Icons.remove_circle_outline, size: 15),
                      label: const Text('Revoke'),
                    ),
                  ],
                ),
              );
            }).toList(),
          ),
        ),
        const SizedBox(height: 16),
        AuthSectionCard(
          title: 'Singleton Platform Security Policy',
          subtitle: 'Applies strictly to all users holding any platform role',
          icon: Icons.policy_rounded,
          accent: AuthPalette.indigo,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              SwitchListTile(
                contentPadding: EdgeInsets.zero,
                title: const Text('Require MFA for all platform operators', style: TextStyle(fontWeight: FontWeight.w600)),
                value: p.mfaRequired,
                onChanged: (v) => c.updatePlatformPolicy(
                  SecurityPolicy(
                    mfaRequired: v,
                    passwordMinLength: p.passwordMinLength,
                    passwordHistoryCount: p.passwordHistoryCount,
                    lockoutThreshold: p.lockoutThreshold,
                    lockoutMinutes: p.lockoutMinutes,
                    passwordMaxAgeDays: p.passwordMaxAgeDays,
                    sessionIdleMinutes: p.sessionIdleMinutes,
                    sessionMaxHours: p.sessionMaxHours,
                    allowedLoginMethods: p.allowedLoginMethods,
                  ),
                ),
              ),
              Text('Minimum Password Length: \${p.passwordMinLength} chars', style: const TextStyle(fontSize: 12.5, fontWeight: FontWeight.w600)),
              Slider(
                min: 12,
                max: 32,
                divisions: 20,
                value: p.passwordMinLength.toDouble().clamp(12, 32).toDouble(),
                onChanged: (v) => c.updatePlatformPolicy(
                  SecurityPolicy(
                    mfaRequired: p.mfaRequired,
                    passwordMinLength: v.round(),
                    passwordHistoryCount: p.passwordHistoryCount,
                    lockoutThreshold: p.lockoutThreshold,
                    lockoutMinutes: p.lockoutMinutes,
                    passwordMaxAgeDays: p.passwordMaxAgeDays,
                    sessionIdleMinutes: p.sessionIdleMinutes,
                    sessionMaxHours: p.sessionMaxHours,
                    allowedLoginMethods: p.allowedLoginMethods,
                  ),
                ),
              ),
            ],
          ),
        ),
        const SizedBox(height: 16),
        AuthSectionCard(
          title: '11-Code RBAC Permission Matrix',
          icon: Icons.grid_on_rounded,
          accent: AuthPalette.teal,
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
                    AuthTagPill(label: sup ? 'SUPER ✓' : 'SUPER —', color: sup ? AuthPalette.emerald : AuthPalette.rose),
                    const SizedBox(width: 8),
                    AuthTagPill(label: op ? 'OP ✓' : 'OP —', color: op ? AuthPalette.sky : AuthPalette.amber),
                  ],
                ),
              );
            }).toList(),
          ),
        ),
      ],
    );
  }
}
`);

  add('lib/screens/keys_screen.dart', 'Screens (15)', 'dart', 'AES-256-GCM encryption key rotation, live v_reencryption_backlog, guarded retire & JWKS signing key lifecycle', `
import 'package:flutter/material.dart';
import '../state/auth_controller.dart';
import '../theme/auth_theme.dart';
import '../widgets/auth_dialogs.dart';
import '../widgets/auth_ui.dart';
import '../widgets/status_text.dart';

class KeysScreen extends StatelessWidget {
  const KeysScreen({super.key, required this.controller});
  final AuthController controller;

  @override
  Widget build(BuildContext context) {
    final c = controller;
    final backlog = c.reencryptionBacklog;
    final totalRows = backlog.fold<int>(0, (s, b) => s + b.rowCount);

    return ListView(
      padding: const EdgeInsets.fromLTRB(20, 18, 20, 32),
      children: [
        AuthPageHeader(
          schemaRef: 'auth_schema.encryption_keys · signing_keys · v_reencryption_backlog',
          title: 'Keys & Encryption Lifecycle',
          subtitle: 'Rotate AES-256-GCM envelope keys, drain the live re-encryption backlog before retirement, and manage JWKS signing keys (next → active → retiring → retired).',
          accent: AuthPalette.rose,
          icon: Icons.enhanced_encryption_rounded,
          actions: [
            OutlinedButton.icon(
              onPressed: () {
                final id = 'jwks-\${DateTime.now().millisecondsSinceEpoch % 10000}';
                c.addSigningKey(id, c.oidcConfig.signingAlg);
              },
              icon: const Icon(Icons.key_rounded, size: 16),
              label: const Text('Stage Signing Key'),
            ),
            FilledButton.icon(
              style: FilledButton.styleFrom(backgroundColor: AuthPalette.rose),
              onPressed: () => AuthDialogs.showRotateEncryptionKey(context, c),
              icon: const Icon(Icons.autorenew_rounded, size: 17),
              label: const Text('Rotate Encryption Key'),
            ),
          ],
        ),
        const SizedBox(height: 16),
        AuthStatsGrid(
          items: [
            AuthStatItem(label: 'Encryption Keys', value: '\${c.encryptionKeys.length}', sub: 'AES-256-GCM KMS refs', icon: Icons.enhanced_encryption_rounded, color: AuthPalette.rose),
            AuthStatItem(label: 'Backlog Rows', value: '\$totalRows', sub: totalRows == 0 ? 'Safe to retire old keys' : 'Pending re-encryption', icon: Icons.sync_problem_rounded, color: totalRows == 0 ? AuthPalette.emerald : AuthPalette.amber),
            AuthStatItem(label: 'Signing Keys', value: '\${c.signingKeys.length}', sub: 'Published via JWKS', icon: Icons.verified_rounded, color: AuthPalette.indigo),
            AuthStatItem(label: 'Active Alg', value: c.oidcConfig.signingAlg, sub: 'Default ID token signer', icon: Icons.shield_rounded, color: AuthPalette.violet),
          ],
        ),
        const SizedBox(height: 18),
        AuthSectionCard(
          title: 'Encryption Key Registry (AES-256-GCM)',
          icon: Icons.vpn_key_rounded,
          accent: AuthPalette.rose,
          child: Column(
            children: c.encryptionKeys.map((k) {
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
                          Text(k.keyId, style: const TextStyle(fontFamily: 'monospace', fontWeight: FontWeight.w800)),
                          Text(k.keyRef, style: TextStyle(fontSize: 11, fontFamily: 'monospace', color: Theme.of(context).colorScheme.onSurfaceVariant)),
                        ],
                      ),
                    ),
                    AuthTagPill(label: k.algorithm, color: AuthPalette.indigo),
                    AuthTagPill(label: '\$keyBacklog backlog rows', color: keyBacklog > 0 ? AuthPalette.amber : AuthPalette.emerald),
                    StatusText(status: k.status, compact: true),
                    if (k.status != 'active' && keyBacklog > 0)
                      FilledButton.tonalIcon(
                        onPressed: () {
                          final moved = c.reencryptBacklog(k.keyId);
                          ScaffoldMessenger.of(context).showSnackBar(
                            SnackBar(content: Text('Re-encrypted \$moved rows to active key.')),
                          );
                        },
                        icon: const Icon(Icons.sync_rounded, size: 15),
                        label: const Text('Re-encrypt'),
                      ),
                    if (k.status != 'active' && k.status != 'retired')
                      OutlinedButton.icon(
                        onPressed: () {
                          final err = c.retireEncryptionKey(k.keyId);
                          if (err != null) {
                            ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(err)));
                          }
                        },
                        icon: const Icon(Icons.archive_outlined, size: 15),
                        label: const Text('Retire'),
                      ),
                  ],
                ),
              );
            }).toList(),
          ),
        ),
        const SizedBox(height: 16),
        AuthSectionCard(
          title: 'Live Re-Encryption Backlog (v_reencryption_backlog)',
          icon: Icons.table_chart_rounded,
          accent: AuthPalette.amber,
          child: backlog.isEmpty
              ? const Padding(
                  padding: EdgeInsets.symmetric(vertical: 8),
                  child: Text('Zero rows pending re-encryption. Every encrypted column is on the active key.', style: TextStyle(color: AuthPalette.emerald, fontWeight: FontWeight.w600)),
                )
              : Column(
                  children: backlog.map((b) => AuthKvRow(label: b.tableName, value: '\${b.rowCount} rows on \${b.encryptionKeyId} (\${b.keyStatus})', mono: true, valueColor: AuthPalette.amber)).toList(),
                ),
        ),
        const SizedBox(height: 16),
        AuthSectionCard(
          title: 'JWT Signing Keys (JWKS Lifecycle)',
          subtitle: 'next → active → retiring → retired',
          icon: Icons.draw_rounded,
          accent: AuthPalette.indigo,
          child: Column(
            children: c.signingKeys.map((sk) => Container(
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
                            Text(sk.keyId, style: const TextStyle(fontFamily: 'monospace', fontWeight: FontWeight.w800)),
                            Text(sk.publicJwkPreview, maxLines: 1, overflow: TextOverflow.ellipsis, style: TextStyle(fontSize: 10.5, fontFamily: 'monospace', color: Theme.of(context).colorScheme.onSurfaceVariant)),
                          ],
                        ),
                      ),
                      AuthTagPill(label: sk.alg, color: AuthPalette.violet),
                      StatusText(status: sk.status, compact: true),
                      if (sk.status == 'next')
                        FilledButton.tonal(
                          onPressed: () => c.activateSigningKey(sk.keyId),
                          child: const Text('Promote Active'),
                        ),
                      if (sk.status == 'retiring' || sk.status == 'next')
                        OutlinedButton(
                          onPressed: () => c.retireSigningKey(sk.keyId),
                          child: const Text('Retire'),
                        ),
                    ],
                  ),
                )).toList(),
          ),
        ),
      ],
    );
  }
}
`);

  add('lib/screens/events_schema_screen.dart', 'Screens (15)', 'dart', 'Append-only login attempts, security events, transactional outbox CRM sync relay & 37-table auth_schema v4 explorer', `
import 'package:flutter/material.dart';
import '../state/auth_controller.dart';
import '../theme/auth_theme.dart';
import '../widgets/auth_ui.dart';
import '../widgets/status_text.dart';

class EventsSchemaScreen extends StatefulWidget {
  const EventsSchemaScreen({super.key, required this.controller});
  final AuthController controller;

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
    final c = widget.controller;
    final pendingOutbox = c.outboxEvents.where((o) => !o.published).length;

    return ListView(
      padding: const EdgeInsets.fromLTRB(20, 18, 20, 32),
      children: [
        AuthPageHeader(
          schemaRef: 'auth_schema v4 · 37 tables · 1 view · 52 functions',
          title: 'Events, Outbox & Schema Explorer',
          subtitle: 'Inspect append-only login attempts and security events, relay transactional outbox events to CRM, and explore the full 37-table PostgreSQL schema.',
          accent: AuthPalette.cyan,
          icon: Icons.storage_rounded,
          actions: [
            OutlinedButton.icon(
              onPressed: () {
                final id = 'crm-msg-\${DateTime.now().millisecondsSinceEpoch % 10000}';
                c.simulateCrmSync(
                  messageId: id,
                  appCode: c.applications.first.code,
                  code: 'synced_\${DateTime.now().second}',
                  name: 'CRM Synced Workspace \${DateTime.now().second}',
                  slug: 'crm-ws-\${DateTime.now().second}',
                );
                ScaffoldMessenger.of(context).showSnackBar(
                  const SnackBar(content: Text('Simulated CRM tenant upsert & outbox event.')),
                );
              },
              icon: const Icon(Icons.sync_rounded, size: 16),
              label: const Text('Simulate CRM Sync'),
            ),
            FilledButton.icon(
              style: FilledButton.styleFrom(backgroundColor: AuthPalette.cyan),
              onPressed: () {
                final n = c.publishOutboxAll();
                ScaffoldMessenger.of(context).showSnackBar(
                  SnackBar(content: Text('Relayed \$n pending outbox events.')),
                );
              },
              icon: const Icon(Icons.send_rounded, size: 16),
              label: Text('Relay Pending (\$pendingOutbox)'),
            ),
          ],
        ),
        const SizedBox(height: 16),
        AuthFilterBar(
          tabs: const ['Security Events', 'Login Attempts', 'Outbox & Sync', '37-Table Schema'],
          selected: _tab,
          accent: AuthPalette.cyan,
          onSelected: (v) => setState(() => _tab = v),
        ),
        const SizedBox(height: 16),
        if (_tab == 'Security Events')
          AuthSectionCard(
            title: 'Append-Only Security Event Stream',
            icon: Icons.shield_outlined,
            accent: AuthPalette.indigo,
            child: Column(
              children: c.securityEvents.map((e) => Container(
                    padding: const EdgeInsets.symmetric(vertical: 9),
                    decoration: BoxDecoration(border: Border(bottom: BorderSide(color: Theme.of(context).dividerColor.withValues(alpha: 0.6)))),
                    child: Row(
                      children: [
                        AuthTagPill(
                          label: e.eventType,
                          color: e.eventType.contains('blocked') || e.eventType.contains('revoked') || e.eventType.contains('locked')
                              ? AuthPalette.rose
                              : AuthPalette.sky,
                        ),
                        const SizedBox(width: 10),
                        Expanded(child: Text('\${e.userLabel}: \${e.details}', style: const TextStyle(fontSize: 12.5))),
                        Text(e.occurredAt, style: TextStyle(fontSize: 11, fontFamily: 'monospace', color: Theme.of(context).colorScheme.onSurfaceVariant)),
                      ],
                    ),
                  )).toList(),
            ),
          )
        else if (_tab == 'Login Attempts')
          AuthSectionCard(
            title: 'Login Attempts Audit Log',
            icon: Icons.login_rounded,
            accent: AuthPalette.emerald,
            child: Column(
              children: c.loginAttempts.map((l) => Container(
                    padding: const EdgeInsets.symmetric(vertical: 9),
                    decoration: BoxDecoration(border: Border(bottom: BorderSide(color: Theme.of(context).dividerColor.withValues(alpha: 0.6)))),
                    child: Wrap(
                      spacing: 10,
                      runSpacing: 6,
                      crossAxisAlignment: WrapCrossAlignment.center,
                      children: [
                        StatusText(status: l.succeeded ? 'succeeded' : 'denied', compact: true),
                        Text(l.email, style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 12.5)),
                        AuthTagPill(label: l.method, color: AuthPalette.violet),
                        AuthTagPill(label: l.clientId, color: AuthPalette.sky),
                        if (l.failureReason != null) Text(l.failureReason!, style: const TextStyle(fontSize: 11.5, color: AuthPalette.rose)),
                      ],
                    ),
                  )).toList(),
            ),
          )
        else if (_tab == 'Outbox & Sync')
          AuthSectionCard(
            title: 'Transactional Outbox Events',
            icon: Icons.outbox_rounded,
            accent: AuthPalette.amber,
            child: Column(
              children: c.outboxEvents.map((o) => Container(
                    padding: const EdgeInsets.symmetric(vertical: 10),
                    decoration: BoxDecoration(border: Border(bottom: BorderSide(color: Theme.of(context).dividerColor.withValues(alpha: 0.6)))),
                    child: Wrap(
                      spacing: 10,
                      runSpacing: 6,
                      crossAxisAlignment: WrapCrossAlignment.center,
                      children: [
                        StatusText(status: o.published ? 'published' : 'pending', compact: true),
                        AuthTagPill(label: o.eventType, color: AuthPalette.indigo),
                        Text('\${o.aggregateType} v\${o.version} · \${o.payload}', style: const TextStyle(fontSize: 12, fontFamily: 'monospace')),
                      ],
                    ),
                  )).toList(),
            ),
          )
        else
          AuthSectionCard(
            title: 'auth_schema v4 Domain Catalog (37 Tables)',
            icon: Icons.schema_rounded,
            accent: AuthPalette.teal,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: _schemaGroups.map((g) => Padding(
                    padding: const EdgeInsets.only(bottom: 12),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(g['domain']!, style: const TextStyle(fontSize: 13.5, fontWeight: FontWeight.w800, color: AuthPalette.teal)),
                        const SizedBox(height: 4),
                        Text(g['tables']!, style: const TextStyle(fontFamily: 'monospace', fontSize: 12, height: 1.5)),
                      ],
                    ),
                  )).toList(),
            ),
          ),
      ],
    );
  }
}
`);
}
