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
                AuthStatItem(label: 'Live Sessions', value: '$activeSessions', sub: 'Currently valid', icon: Icons.devices_outlined, statusColor: AuthPalette.ok),
                AuthStatItem(label: 'Revoked', value: '${st.sessions.length - activeSessions}', sub: 'Backchannel terminated', icon: Icons.block_outlined),
                AuthStatItem(label: 'Attempts Logged', value: '${st.loginAttempts.length}', sub: 'Audit table count', icon: Icons.fact_check_outlined),
                AuthStatItem(label: 'Success Rate', value: '${st.loginAttempts.isEmpty ? 100 : ((st.loginAttempts.where((l) => l.succeeded).length / st.loginAttempts.length) * 100).round()}%', sub: 'Rolling gate ratio', icon: Icons.speed_outlined),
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
                        '${lastDecision.allowed ? "ALLOWED" : "DENIED"} (${lastDecision.code}) — ${lastDecision.detail}',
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
                                Text('${s.deviceName} · ${s.ipAddress}', style: TextStyle(fontSize: 11.5, color: Theme.of(context).colorScheme.onSurfaceVariant)),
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
