import 'package:flutter/material.dart';
import '../state/auth_controller.dart';


class DomainsScreen extends StatelessWidget {
  const DomainsScreen({super.key, required this.controller});
  final AuthController controller;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text('auth_schema.tenant_domain · ck_tenant_domain_primary', style: Theme.of(context).textTheme.bodySmall),
        const SizedBox(height: 4),
        Text('Tenant Domains', style: Theme.of(context).textTheme.headlineMedium?.copyWith(fontWeight: FontWeight.w700)),
        const SizedBox(height: 4),
        Text('Home-tenant host discovery. Custom domains require DNS TXT verification before becoming primary.', style: Theme.of(context).textTheme.bodyMedium),
        const SizedBox(height: 16),
        const Card(
          child: Padding(
            padding: EdgeInsets.all(16),
            child: Text('Supports platform subdomains (pre-verified) and custom hostnames verified by DNS TXT record.'),
          ),
        ),
      ],
    );
  }
}
