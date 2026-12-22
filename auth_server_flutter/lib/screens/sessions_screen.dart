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
            AuthStatItem(label: 'Live Sessions', value: '$activeSessions', sub: 'Currently valid', icon: Icons.devices_rounded, color: AuthPalette.emerald),
            AuthStatItem(label: 'Revoked', value: '${c.sessions.length - activeSessions}', sub: 'Backchannel terminated', icon: Icons.block_rounded, color: AuthPalette.rose),
            AuthStatItem(label: 'Attempts Logged', value: '${c.loginAttempts.length}', sub: 'Audit table count', icon: Icons.fact_check_rounded, color: AuthPalette.sky),
            AuthStatItem(label: 'Success Rate', value: '${c.loginAttempts.isEmpty ? 100 : ((c.loginAttempts.where((l) => l.succeeded).length / c.loginAttempts.length) * 100).round()}%', sub: 'Rolling gate ratio', icon: Icons.speed_rounded, color: AuthPalette.violet),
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
                    '${_lastDecision!.allowed ? "ALLOWED" : "DENIED"} (${_lastDecision!.code}) — ${_lastDecision!.detail}',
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
                            Text('${s.deviceName} · ${s.ipAddress}', style: TextStyle(fontSize: 11.5, color: Theme.of(context).colorScheme.onSurfaceVariant)),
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
