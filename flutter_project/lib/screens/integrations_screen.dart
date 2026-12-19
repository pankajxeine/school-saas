import 'package:flutter/material.dart';

class IntegrationsScreen extends StatelessWidget {
  const IntegrationsScreen({super.key});

  @override
  Widget build(BuildContext context) {
    const items = [
      ('SAML 2.0 Identity Provider', 'Connected · Enforced'),
      ('SCIM 2.0 Directory Sync', 'Active · 15m interval'),
      ('SIEM Log Drain', 'Streaming · us-east-1'),
    ];
    return ListView.separated(
      padding: const EdgeInsets.all(24),
      itemCount: items.length,
      separatorBuilder: (_, __) => const SizedBox(height: 12),
      itemBuilder: (_, i) => Card(
        child: ListTile(
          contentPadding: const EdgeInsets.all(20),
          title: Text(items[i].$1, style: const TextStyle(fontWeight: FontWeight.w700)),
          subtitle: Text(items[i].$2),
        ),
      ),
    );
  }
}
