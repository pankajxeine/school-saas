import 'package:flutter/material.dart';
import '../state/auth_controller.dart';


class EventsSchemaScreen extends StatelessWidget {
  const EventsSchemaScreen({super.key, required this.controller});
  final AuthController controller;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text('auth_schema.outbox_event · inbox_event · audit logs', style: Theme.of(context).textTheme.bodySmall),
        const SizedBox(height: 4),
        Text('Events, Audit & Schema', style: Theme.of(context).textTheme.headlineMedium?.copyWith(fontWeight: FontWeight.w700)),
        const SizedBox(height: 4),
        Text('Append-only security logs, versioned outbox relay, CRM sync inbox, and complete 37-table schema.', style: Theme.of(context).textTheme.bodyMedium),
        const SizedBox(height: 16),
        const Card(
          child: Padding(
            padding: EdgeInsets.all(16),
            child: Text('Namespace: auth_schema v4 — 37 tables, 1 view (v_reencryption_backlog), 52 functions, 32 trigger definitions.'),
          ),
        ),
      ],
    );
  }
}
