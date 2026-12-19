import 'package:flutter/material.dart';
import '../state/auth_controller.dart';


class SsoScreen extends StatelessWidget {
  const SsoScreen({super.key, required this.controller});
  final AuthController controller;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text('auth_schema.tenant_sso_connection · tenant_sso_domain', style: Theme.of(context).textTheme.bodySmall),
        const SizedBox(height: 4),
        Text('SSO Connections', style: Theme.of(context).textTheme.headlineMedium?.copyWith(fontWeight: FontWeight.w700)),
        const SizedBox(height: 4),
        Text('Configure Google Workspace, Entra ID, or SAML IdPs with JIT provisioning and encrypted client secrets.', style: Theme.of(context).textTheme.bodyMedium),
        const SizedBox(height: 16),
        const Card(
          child: Padding(
            padding: EdgeInsets.all(16),
            child: Text('Email domain home-realm discovery routes users directly to their tenant upstream IdP.'),
          ),
        ),
      ],
    );
  }
}
