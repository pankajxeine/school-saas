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
            AuthStatItem(label: 'Global Users', value: '${live.length}', sub: 'Active non-erased', icon: Icons.group_rounded, color: AuthPalette.emerald),
            AuthStatItem(label: 'MFA Enrolled', value: '${live.where((u) => u.mfaEnrolled).length}', sub: 'TOTP / Passkey ready', icon: Icons.verified_user_rounded, color: AuthPalette.violet),
            AuthStatItem(label: 'Locked Out', value: '${live.where((u) => u.locked).length}', sub: 'Failed attempt guard', icon: Icons.lock_rounded, color: AuthPalette.rose),
            AuthStatItem(label: 'Memberships', value: '${c.memberships.where((m) => m.status == "active").length}', sub: 'Active tenant links', icon: Icons.badge_rounded, color: AuthPalette.sky),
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
              subtitle: '${u.email ?? "erased@redacted"} · v${u.version} · failed: ${u.failedCount}',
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
                    'Effective Policy: MFA ${eff.mfaRequired ? "REQUIRED" : "optional"} · Min ${eff.passwordMinLength} chars · Lockout ${eff.lockoutThreshold}x/${eff.lockoutMinutes}m',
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
                          label: Text('${t.name}${m.isDefault ? " ★" : ""} (${m.status})', style: const TextStyle(fontSize: 11.5)),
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
