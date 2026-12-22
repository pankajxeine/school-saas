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
                AuthStatItem(label: 'Total Tenants', value: '${st.tenants.length}', sub: 'Customer workspaces', icon: Icons.business_outlined),
                AuthStatItem(label: 'Active', value: '${st.tenants.where((t) => t.status == "active").length}', sub: 'Allowed in sign-in gate', icon: Icons.check_circle_outline, statusColor: AuthPalette.ok),
                AuthStatItem(label: 'MFA Enforced', value: '$mfaCount', sub: 'Require 2nd factor', icon: Icons.security_outlined),
                AuthStatItem(label: 'Memberships', value: '${st.memberships.length}', sub: 'Linked global identities', icon: Icons.group_outlined),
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
                  subtitle: '${app.name} · slug: ${t.slug} · CRM: ${t.crmTenantId} (v${t.sourceVersion})',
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
                          AuthTagPill(label: 'Min ${p.passwordMinLength} chars'),
                          AuthTagPill(label: 'Lockout ${p.lockoutThreshold}x/${p.lockoutMinutes}m'),
                          AuthTagPill(label: 'Idle ${p.sessionIdleMinutes}m · Max ${p.sessionMaxHours}h'),
                          AuthTagPill(label: '$memberCount active members'),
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
