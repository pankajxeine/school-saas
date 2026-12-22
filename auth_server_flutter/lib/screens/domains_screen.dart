import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import '../bloc/auth_bloc.dart';
import '../bloc/auth_event.dart';
import '../bloc/auth_state.dart';
import '../theme/auth_theme.dart';
import '../widgets/auth_sheets.dart';
import '../widgets/auth_ui.dart';
import '../widgets/status_text.dart';

class DomainsScreen extends StatelessWidget {
  const DomainsScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return BlocBuilder<AuthBloc, AuthState>(
      builder: (context, st) {
        final bloc = context.read<AuthBloc>();
        final verified = st.domains.where((d) => d.isVerified).length;
        final primaries = st.domains.where((d) => d.isPrimary).length;

        return ListView(
          padding: const EdgeInsets.fromLTRB(20, 18, 20, 32),
          children: [
            AuthPageHeader(
              schemaRef: 'auth_schema.tenant_domains',
              title: 'Domains & DNS Verification',
              subtitle: 'Custom hostnames require DNS TXT verification before promoting to primary tenant issuer domain.',
              icon: Icons.dns_outlined,
              actions: [
                FilledButton.icon(
                  onPressed: () => AuthSheets.showNewDomain(context),
                  icon: const Icon(Icons.add_link_outlined, size: 17),
                  label: const Text('Add Domain'),
                ),
              ],
            ),
            const SizedBox(height: 16),
            AuthStatsGrid(
              items: [
                AuthStatItem(label: 'Hostnames', value: '${st.domains.length}', sub: 'Across all tenants', icon: Icons.dns_outlined),
                AuthStatItem(label: 'Verified', value: '$verified', sub: 'DNS TXT confirmed', icon: Icons.verified_outlined, statusColor: AuthPalette.ok),
                AuthStatItem(label: 'Pending DNS', value: '${st.domains.length - verified}', sub: 'Awaiting TXT record', icon: Icons.hourglass_top_outlined, statusColor: st.domains.length - verified > 0 ? AuthPalette.warn : AuthPalette.ok),
                AuthStatItem(label: 'Primary Domains', value: '$primaries', sub: 'One per tenant', icon: Icons.star_outline),
              ],
            ),
            const SizedBox(height: 16),
            ...st.domains.map((d) {
              final tenant = st.tenants.firstWhere((t) => t.id == d.tenantId, orElse: () => st.tenants.first);
              return Padding(
                padding: const EdgeInsets.only(bottom: 12),
                child: AuthSectionCard(
                  title: d.hostname,
                  subtitle: 'Tenant: ${tenant.name} · TXT: _keyline-verify.${d.hostname}',
                  icon: d.isPrimary ? Icons.star_outline : Icons.language_outlined,
                  trailing: Wrap(
                    spacing: 8,
                    children: [
                      AuthTagPill(label: d.domainType.toUpperCase()),
                      if (d.isPrimary) const AuthTagPill(label: 'PRIMARY', icon: Icons.star_outline),
                      StatusText(status: d.isVerified ? 'verified' : 'pending', compact: true),
                    ],
                  ),
                  child: Wrap(
                    spacing: 10,
                    runSpacing: 8,
                    children: [
                      if (!d.isVerified)
                        FilledButton.icon(
                          onPressed: () => bloc.add(DomainVerified(d.id)),
                          icon: const Icon(Icons.verified_outlined, size: 16),
                          label: const Text('Verify DNS TXT'),
                        ),
                      if (d.isVerified && !d.isPrimary)
                        OutlinedButton.icon(
                          onPressed: () => bloc.add(DomainSetPrimary(d.id)),
                          icon: const Icon(Icons.star_outline, size: 16),
                          label: const Text('Set as Primary'),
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
