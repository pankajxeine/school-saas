import 'package:flutter/material.dart';
import '../state/auth_controller.dart';
import '../widgets/status_text.dart';

class ClientsScreen extends StatelessWidget {
  const ClientsScreen({super.key, required this.controller});
  final AuthController controller;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text('auth_schema.oauth_clients · fn_valid_redirect_uris', style: Theme.of(context).textTheme.bodySmall),
        const SizedBox(height: 4),
        Text('OAuth Clients (Web, Native, API)', style: Theme.of(context).textTheme.headlineMedium?.copyWith(fontWeight: FontWeight.w700)),
        const SizedBox(height: 4),
        Text('Enforces exact redirect URIs, mandatory PKCE for native clients, and zero redirects for API clients.', style: Theme.of(context).textTheme.bodyMedium),
        const SizedBox(height: 16),
        Card(
          child: Column(
            children: [
              for (final c in controller.clients)
                ListTile(
                  title: Text('${c.name} (${c.clientId})'),
                  subtitle: Text('${c.profile.name.toUpperCase()} · ${c.authMethod} · PKCE: ${c.pkceRequired}'),
                  trailing: StatusText(status: c.status),
                ),
            ],
          ),
        ),
      ],
    );
  }
}
