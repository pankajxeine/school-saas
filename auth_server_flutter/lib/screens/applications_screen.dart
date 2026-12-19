import 'package:flutter/material.dart';
import '../state/auth_controller.dart';
import '../widgets/status_text.dart';

class ApplicationsScreen extends StatelessWidget {
  const ApplicationsScreen({super.key, required this.controller});
  final AuthController controller;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text('auth_schema.application · tg_application_kind_change', style: Theme.of(context).textTheme.bodySmall),
        const SizedBox(height: 4),
        Text('Applications', style: Theme.of(context).textTheme.headlineMedium?.copyWith(fontWeight: FontWeight.w700)),
        const SizedBox(height: 4),
        Text('Tenant applications own customer workspaces; platform applications admit only operators.', style: Theme.of(context).textTheme.bodyMedium),
        const SizedBox(height: 16),
        Card(
          child: Column(
            children: [
              for (final a in controller.applications)
                ListTile(
                  title: Text('${a.name} (${a.code})'),
                  subtitle: Text('${a.kind.name} · ${a.baseDomain ?? "no domain"}'),
                  trailing: StatusText(status: a.status),
                ),
            ],
          ),
        ),
      ],
    );
  }
}
