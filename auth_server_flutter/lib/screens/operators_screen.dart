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
            AuthStatItem(label: 'Role Grants', value: '${c.operatorRoles.length}', sub: 'Active operator bindings', icon: Icons.admin_panel_settings_rounded, color: AuthPalette.amber),
            AuthStatItem(label: 'Super Admins', value: '$supers', sub: 'Guard blocks revoking last', icon: Icons.shield_rounded, color: AuthPalette.rose),
            AuthStatItem(label: 'Permission Codes', value: '${_perms.length}', sub: 'RBAC capability matrix', icon: Icons.grid_view_rounded, color: AuthPalette.indigo),
            AuthStatItem(label: 'Platform MFA', value: p.mfaRequired ? 'REQUIRED' : 'OFF', sub: 'Min ${p.passwordMinLength} chars', icon: Icons.lock_rounded, color: AuthPalette.emerald),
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
                          Text('${r.reason} · exp: ${r.expiresAt}', style: TextStyle(fontSize: 11.5, color: Theme.of(context).colorScheme.onSurfaceVariant)),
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
              Text('Minimum Password Length: ${p.passwordMinLength} chars', style: const TextStyle(fontSize: 12.5, fontWeight: FontWeight.w600)),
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
