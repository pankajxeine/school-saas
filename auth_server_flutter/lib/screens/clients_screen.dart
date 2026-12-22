import 'package:flutter/material.dart';
import '../models/auth_models.dart';
import '../state/auth_controller.dart';
import '../theme/auth_theme.dart';
import '../widgets/auth_dialogs.dart';
import '../widgets/auth_ui.dart';
import '../widgets/status_text.dart';

class ClientsScreen extends StatefulWidget {
  const ClientsScreen({super.key, required this.controller});
  final AuthController controller;

  @override
  State<ClientsScreen> createState() => _ClientsScreenState();
}

class _ClientsScreenState extends State<ClientsScreen> {
  String _filter = 'All';

  @override
  Widget build(BuildContext context) {
    final c = widget.controller;
    final filtered = c.clients.where((cl) {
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
          accent: AuthPalette.sky,
          icon: Icons.vpn_key_rounded,
          actions: [
            FilledButton.icon(
              style: FilledButton.styleFrom(backgroundColor: AuthPalette.sky),
              onPressed: () => AuthDialogs.showNewClient(context, c),
              icon: const Icon(Icons.add, size: 17),
              label: const Text('New Client'),
            ),
          ],
        ),
        const SizedBox(height: 16),
        AuthStatsGrid(
          items: [
            AuthStatItem(label: 'All Clients', value: '${c.clients.length}', sub: 'Registered OAuth apps', icon: Icons.vpn_key_rounded, color: AuthPalette.indigo),
            AuthStatItem(label: 'Web', value: '${c.clients.where((x) => x.profile == ClientProfile.web).length}', sub: 'HTTPS confidential', icon: Icons.web_rounded, color: AuthPalette.sky),
            AuthStatItem(label: 'Native', value: '${c.clients.where((x) => x.profile == ClientProfile.native).length}', sub: 'Public + PKCE S256', icon: Icons.phone_android_rounded, color: AuthPalette.violet),
            AuthStatItem(label: 'M2M API', value: '${c.clients.where((x) => x.profile == ClientProfile.api).length}', sub: 'Zero redirect URIs', icon: Icons.api_rounded, color: AuthPalette.teal),
          ],
        ),
        const SizedBox(height: 16),
        AuthFilterBar(
          tabs: const ['All', 'WEB', 'NATIVE', 'API'],
          selected: _filter,
          accent: AuthPalette.sky,
          onSelected: (v) => setState(() => _filter = v),
        ),
        const SizedBox(height: 16),
        ...filtered.map((cl) {
          final col = switch (cl.profile) {
            ClientProfile.web => AuthPalette.sky,
            ClientProfile.native => AuthPalette.violet,
            ClientProfile.api => AuthPalette.teal,
          };
          return Padding(
            padding: const EdgeInsets.only(bottom: 12),
            child: AuthSectionCard(
              title: cl.name,
              subtitle: 'client_id: ${cl.clientId} · ${cl.kind.name} · auth: ${cl.authMethod}',
              icon: cl.profile == ClientProfile.native ? Icons.phone_android_rounded : (cl.profile == ClientProfile.api ? Icons.api_rounded : Icons.web_rounded),
              accent: col,
              trailing: Wrap(
                spacing: 8,
                children: [
                  AuthTagPill(label: cl.profile.name.toUpperCase(), color: col),
                  if (cl.pkceRequired) const AuthTagPill(label: 'PKCE S256', color: AuthPalette.emerald),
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
                      ...cl.grantTypes.map((g) => AuthTagPill(label: g, color: AuthPalette.indigo)),
                      AuthTagPill(label: '${cl.linkedApiIds.length} linked APIs', color: AuthPalette.teal, icon: Icons.link),
                      if (cl.encryptionKeyId != null) AuthTagPill(label: 'key: ${cl.encryptionKeyId}', color: AuthPalette.rose, icon: Icons.key_rounded),
                    ],
                  ),
                  const SizedBox(height: 12),
                  Wrap(
                    spacing: 10,
                    runSpacing: 8,
                    children: [
                      FilledButton.tonalIcon(
                        onPressed: () => AuthDialogs.showInspectClient(context, c, cl),
                        icon: const Icon(Icons.visibility_outlined, size: 16),
                        label: const Text('Inspect & Link API'),
                      ),
                      if (cl.kind == ClientKind.confidential)
                        OutlinedButton.icon(
                          onPressed: () {
                            final preview = c.rotateClientSecret(cl.clientId);
                            ScaffoldMessenger.of(context).showSnackBar(
                              SnackBar(content: Text('Rotated secret for ${cl.clientId}: $preview (shown once)')),
                            );
                          },
                          icon: const Icon(Icons.refresh_rounded, size: 16),
                          label: const Text('Rotate Secret'),
                        ),
                      OutlinedButton.icon(
                        onPressed: () => c.setClientStatus(cl.clientId, cl.status == 'active' ? 'revoked' : 'active'),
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
  }
}
