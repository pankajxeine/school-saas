import 'package:flutter/material.dart';
import '../state/auth_controller.dart';
import '../theme/auth_theme.dart';
import '../widgets/auth_dialogs.dart';
import '../widgets/auth_ui.dart';
import '../widgets/status_text.dart';

class DomainsScreen extends StatelessWidget {
  const DomainsScreen({super.key, required this.controller});
  final AuthController controller;

  @override
  Widget build(BuildContext context) {
    final c = controller;
    final verified = c.domains.where((d) => d.isVerified).length;
    final primaries = c.domains.where((d) => d.isPrimary).length;

    return ListView(
      padding: const EdgeInsets.fromLTRB(20, 18, 20, 32),
      children: [
        AuthPageHeader(
          schemaRef: 'auth_schema.tenant_domains',
          title: 'Domains & DNS Verification',
          subtitle: 'Custom hostnames require DNS TXT verification before promoting to primary tenant issuer domain.',
          accent: AuthPalette.cyan,
          icon: Icons.dns_rounded,
          actions: [
            FilledButton.icon(
              style: FilledButton.styleFrom(backgroundColor: AuthPalette.cyan),
              onPressed: () => AuthDialogs.showNewDomain(context, c),
              icon: const Icon(Icons.add_link_rounded, size: 17),
              label: const Text('Add Domain'),
            ),
          ],
        ),
        const SizedBox(height: 16),
        AuthStatsGrid(
          items: [
            AuthStatItem(label: 'Hostnames', value: '${c.domains.length}', sub: 'Across all tenants', icon: Icons.dns_rounded, color: AuthPalette.cyan),
            AuthStatItem(label: 'Verified', value: '$verified', sub: 'DNS TXT confirmed', icon: Icons.verified_rounded, color: AuthPalette.emerald),
            AuthStatItem(label: 'Pending DNS', value: '${c.domains.length - verified}', sub: 'Awaiting TXT record', icon: Icons.hourglass_top_rounded, color: AuthPalette.amber),
            AuthStatItem(label: 'Primary Domains', value: '$primaries', sub: 'One per tenant', icon: Icons.star_rounded, color: AuthPalette.indigo),
          ],
        ),
        const SizedBox(height: 18),
        ...c.domains.map((d) {
          final tenant = c.tenants.firstWhere((t) => t.id == d.tenantId, orElse: () => c.tenants.first);
          return Padding(
            padding: const EdgeInsets.only(bottom: 12),
            child: AuthSectionCard(
              title: d.hostname,
              subtitle: 'Tenant: ${tenant.name} · TXT: _keyline-verify.${d.hostname}',
              icon: d.isPrimary ? Icons.star_rounded : Icons.language_rounded,
              accent: d.isVerified ? AuthPalette.emerald : AuthPalette.amber,
              trailing: Wrap(
                spacing: 8,
                children: [
                  AuthTagPill(label: d.domainType.toUpperCase(), color: AuthPalette.sky),
                  if (d.isPrimary) const AuthTagPill(label: 'PRIMARY', color: AuthPalette.indigo, icon: Icons.star),
                  StatusText(status: d.isVerified ? 'verified' : 'pending', compact: true),
                ],
              ),
              child: Wrap(
                spacing: 10,
                runSpacing: 8,
                children: [
                  if (!d.isVerified)
                    FilledButton.icon(
                      style: FilledButton.styleFrom(backgroundColor: AuthPalette.emerald),
                      onPressed: () => c.verifyDomain(d.id),
                      icon: const Icon(Icons.verified_outlined, size: 16),
                      label: const Text('Verify DNS TXT'),
                    ),
                  if (d.isVerified && !d.isPrimary)
                    OutlinedButton.icon(
                      onPressed: () => c.setPrimaryDomain(d.id),
                      icon: const Icon(Icons.star_outline_rounded, size: 16),
                      label: const Text('Set as Primary'),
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
