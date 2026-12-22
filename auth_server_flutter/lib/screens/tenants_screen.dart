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
            AuthStatItem(label: 'Total Tenants', value: '${c.tenants.length}', sub: 'Customer workspaces', icon: Icons.business_rounded, color: AuthPalette.teal),
            AuthStatItem(label: 'Active', value: '${c.tenants.where((t) => t.status == "active").length}', sub: 'Allowed in sign-in gate', icon: Icons.check_circle_rounded, color: AuthPalette.emerald),
            AuthStatItem(label: 'MFA Enforced', value: '$mfaCount', sub: 'Require 2nd factor', icon: Icons.security_rounded, color: AuthPalette.violet),
            AuthStatItem(label: 'Memberships', value: '${c.memberships.length}', sub: 'Linked global identities', icon: Icons.group_rounded, color: AuthPalette.sky),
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
              subtitle: '${app.name} · slug: ${t.slug} · CRM: ${t.crmTenantId} (v${t.sourceVersion})',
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
                      AuthTagPill(label: 'Min ${p.passwordMinLength} chars', color: AuthPalette.indigo),
                      AuthTagPill(label: 'Lockout ${p.lockoutThreshold}x/${p.lockoutMinutes}m', color: AuthPalette.rose),
                      AuthTagPill(label: 'Idle ${p.sessionIdleMinutes}m · Max ${p.sessionMaxHours}h', color: AuthPalette.sky),
                      AuthTagPill(label: '$memberCount active members', color: AuthPalette.violet),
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
