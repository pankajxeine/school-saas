import 'package:flutter/material.dart';
import '../state/auth_controller.dart';


class ApisScreen extends StatelessWidget {
  const ApisScreen({super.key, required this.controller});
  final AuthController controller;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text('auth_schema.resource_servers · resource_server_scopes', style: Theme.of(context).textTheme.bodySmall),
        const SizedBox(height: 4),
        Text('Resource APIs & Scopes', style: Theme.of(context).textTheme.headlineMedium?.copyWith(fontWeight: FontWeight.w700)),
        const SizedBox(height: 4),
        Text('Shared and tenant-private APIs issuing JWT or opaque tokens with strict audience binding.', style: Theme.of(context).textTheme.bodyMedium),
        const SizedBox(height: 16),
        Card(
          child: Column(
            children: [
              for (final api in controller.apis)
                ListTile(
                  title: Text('${api.name} (${api.audience})'),
                  subtitle: Text('${api.identifier} · ${api.scopes.join(", ")}'),
                  trailing: Text('${api.ttlSeconds}s'),
                ),
            ],
          ),
        ),
      ],
    );
  }
}
