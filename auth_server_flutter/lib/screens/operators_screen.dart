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
                AuthStatItem(label: 'Role Grants', value: '${st.operatorRoles.length}', sub: 'Active operator bindings', icon: Icons.admin_panel_settings_outlined),
                AuthStatItem(label: 'Super Admins', value: '$supers', sub: 'Guard blocks revoking last', icon: Icons.shield_outlined),
                AuthStatItem(label: 'Permission Codes', value: '${_perms.length}', sub: 'RBAC capability matrix', icon: Icons.grid_view_outlined),
                AuthStatItem(label: 'Platform MFA', value: p.mfaRequired ? 'REQUIRED' : 'OFF', sub: 'Min ${p.passwordMinLength} chars', icon: Icons.lock_outline, statusColor: p.mfaRequired ? AuthPalette.ok : AuthPalette.warn),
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
                              Text('${r.reason} · exp: ${r.expiresAt}', style: TextStyle(fontSize: 11.5, color: Theme.of(context).colorScheme.onSurfaceVariant)),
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
                  Text('Minimum Password Length: ${p.passwordMinLength} chars', style: const TextStyle(fontSize: 12.5, fontWeight: FontWeight.w600)),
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
