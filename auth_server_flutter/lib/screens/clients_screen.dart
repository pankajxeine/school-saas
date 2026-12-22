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

class ClientsScreen extends StatefulWidget {
  const ClientsScreen({super.key});

  @override
  State<ClientsScreen> createState() => _ClientsScreenState();
}

class _ClientsScreenState extends State<ClientsScreen> {
  String _filter = 'All';

  @override
  Widget build(BuildContext context) {
    return BlocBuilder<AuthBloc, AuthState>(
      builder: (context, st) {
        final bloc = context.read<AuthBloc>();
        final filtered = st.clients.where((cl) {
          if (_filter == 'All') return true;
          return cl.profile.name.toUpperCase() == _filter;
        }).toList();

        return ListView(
          padding: const EdgeInsets.fromLTRB(20, 18, 20, 32),
          children: [
            AuthPageHeader(
              schemaRef: 'auth_schema.oauth_clients · fn_valid_redirect_uris',
              title: 'OAuth 2.0 Clients',
              subtitle: 'Manage Web (confidential), Native/Flutter (public + PKCE), and M2M API (zero redirects) clients with secret rotation and API linking.',
              icon: Icons.vpn_key_outlined,
              actions: [
                FilledButton.icon(
                  onPressed: () => AuthSheets.showNewClient(context),
                  icon: const Icon(Icons.add, size: 17),
                  label: const Text('New Client'),
                ),
              ],
            ),
            const SizedBox(height: 16),
            AuthStatsGrid(
              items: [
                AuthStatItem(label: 'All Clients', value: '${st.clients.length}', sub: 'Registered OAuth apps', icon: Icons.vpn_key_outlined),
                AuthStatItem(label: 'Web', value: '${st.clients.where((x) => x.profile == ClientProfile.web).length}', sub: 'HTTPS confidential', icon: Icons.web_outlined),
                AuthStatItem(label: 'Native', value: '${st.clients.where((x) => x.profile == ClientProfile.native).length}', sub: 'Public + PKCE S256', icon: Icons.phone_android_outlined),
                AuthStatItem(label: 'M2M API', value: '${st.clients.where((x) => x.profile == ClientProfile.api).length}', sub: 'Zero redirect URIs', icon: Icons.api_outlined),
              ],
            ),
            const SizedBox(height: 14),
            AuthFilterBar(
              tabs: const ['All', 'WEB', 'NATIVE', 'API'],
              selected: _filter,
              onSelected: (v) => setState(() => _filter = v),
            ),
            const SizedBox(height: 14),
            ...filtered.map((cl) {
              return Padding(
                padding: const EdgeInsets.only(bottom: 12),
                child: AuthSectionCard(
                  title: cl.name,
                  subtitle: 'client_id: ${cl.clientId} · ${cl.kind.name} · auth: ${cl.authMethod}',
                  icon: cl.profile == ClientProfile.native ? Icons.phone_android_outlined : (cl.profile == ClientProfile.api ? Icons.api_outlined : Icons.web_outlined),
                  trailing: Wrap(
                    spacing: 8,
                    children: [
                      AuthTagPill(label: cl.profile.name.toUpperCase()),
                      if (cl.pkceRequired) const AuthTagPill(label: 'PKCE S256', color: AuthPalette.ok),
                      StatusText(status: cl.status, compact: true),
                    ],
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Wrap(
                        spacing: 8,
                        runSpacing: 6,
                        children: [
                          ...cl.grantTypes.map((g) => AuthTagPill(label: g)),
                          AuthTagPill(label: '${cl.linkedApiIds.length} linked APIs', icon: Icons.link),
                          if (cl.encryptionKeyId != null) AuthTagPill(label: 'key: ${cl.encryptionKeyId}', icon: Icons.key_outlined),
                        ],
                      ),
                      const SizedBox(height: 12),
                      Wrap(
                        spacing: 10,
                        runSpacing: 8,
                        children: [
                          FilledButton.tonalIcon(
                            onPressed: () => AuthSheets.showInspectClient(context, cl),
                            icon: const Icon(Icons.visibility_outlined, size: 16),
                            label: const Text('Inspect & Link API'),
                          ),
                          if (cl.kind == ClientKind.confidential)
                            OutlinedButton.icon(
                              onPressed: () => bloc.add(ClientSecretRotated(cl.clientId)),
                              icon: const Icon(Icons.refresh_outlined, size: 16),
                              label: const Text('Rotate Secret'),
                            ),
                          OutlinedButton.icon(
                            onPressed: () => bloc.add(ClientStatusChanged(cl.clientId, cl.status == 'active' ? 'revoked' : 'active')),
                            icon: Icon(cl.status == 'active' ? Icons.block : Icons.restore, size: 16),
                            label: Text(cl.status == 'active' ? 'Revoke' : 'Restore'),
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
