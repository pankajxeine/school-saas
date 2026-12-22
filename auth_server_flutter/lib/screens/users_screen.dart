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
                AuthStatItem(label: 'Global Users', value: '${live.length}', sub: 'Active non-erased', icon: Icons.group_outlined),
                AuthStatItem(label: 'MFA Enrolled', value: '${live.where((u) => u.mfaEnrolled).length}', sub: 'TOTP / Passkey ready', icon: Icons.verified_user_outlined, statusColor: AuthPalette.ok),
                AuthStatItem(label: 'Locked Out', value: '${live.where((u) => u.locked).length}', sub: 'Failed attempt guard', icon: Icons.lock_outline, statusColor: live.any((u) => u.locked) ? AuthPalette.danger : AuthPalette.ok),
                AuthStatItem(label: 'Memberships', value: '${st.memberships.where((m) => m.status == "active").length}', sub: 'Active tenant links', icon: Icons.badge_outlined),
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
                  subtitle: '${u.email ?? "erased@redacted"} · v${u.version} · failed: ${u.failedCount}',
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
                            final t = st.tenants.firstWhere((x) => x.id == m.tenantId, orElse: () => st.tenants.first);
                            return InputChip(
                              label: Text('${t.name}${m.isDefault ? " ★" : ""} (${m.status})', style: const TextStyle(fontSize: 11.5)),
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
