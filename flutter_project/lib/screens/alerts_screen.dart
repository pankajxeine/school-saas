import 'package:flutter/material.dart';

class AlertsScreen extends StatelessWidget {
  const AlertsScreen({super.key});

  @override
  Widget build(BuildContext context) {
    const rules = [
      ('API Quota > 85%', 'Email + Webhook · Active'),
      ('Denied RBAC Escalation', 'Pager + Email · Immediate'),
    ];
    return ListView.separated(
      padding: const EdgeInsets.all(24),
      itemCount: rules.length,
      separatorBuilder: (_, __) => const SizedBox(height: 12),
      itemBuilder: (_, i) => Card(
        child: ListTile(
          contentPadding: const EdgeInsets.all(20),
          title: Text(rules[i].$1, style: const TextStyle(fontWeight: FontWeight.w700)),
          subtitle: Text(rules[i].$2),
        ),
      ),
    );
  }
}
