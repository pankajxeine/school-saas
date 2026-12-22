import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import '../bloc/auth_bloc.dart';
import '../bloc/auth_event.dart';
import '../bloc/auth_state.dart';
import '../theme/auth_theme.dart';
import '../widgets/auth_ui.dart';
import '../widgets/status_text.dart';

class EventsSchemaScreen extends StatefulWidget {
  const EventsSchemaScreen({super.key});

  @override
  State<EventsSchemaScreen> createState() => _EventsSchemaScreenState();
}

class _EventsSchemaScreenState extends State<EventsSchemaScreen> {
  String _tab = 'Security Events';

  static const List<Map<String, String>> _schemaGroups = [
    {'domain': 'Applications & Tenancy (6)', 'tables': 'applications, tenants, tenant_domains, tenant_sso_connections, tenant_security_policies, tenant_settings'},
    {'domain': 'OAuth 2.0 & OIDC Core (8)', 'tables': 'oauth_clients, oauth_client_secrets, oauth_client_redirect_uris, oauth_client_api_links, resource_apis, api_scopes, oidc_artifacts, authorization_codes'},
    {'domain': 'Users & Credentials (7)', 'tables': 'users, user_credentials, user_mfa_factors, user_recovery_codes, tenant_memberships, password_history, email_verifications'},
    {'domain': 'Sessions & Security Gate (5)', 'tables': 'auth_sessions, login_attempts, account_lockouts, security_events, risk_evaluations'},
    {'domain': 'Operators & RBAC (4)', 'tables': 'platform_roles, platform_permissions, platform_role_permissions, platform_user_roles, platform_security_policy'},
    {'domain': 'Keys, Outbox & Automation (7)', 'tables': 'encryption_keys, signing_keys, outbox_events, crm_sync_inbox, workflows, workflow_runs, webhook_deliveries'},
  ];

  @override
  Widget build(BuildContext context) {
    return BlocBuilder<AuthBloc, AuthState>(
      builder: (context, st) {
        final bloc = context.read<AuthBloc>();
        final pendingOutbox = st.outboxEvents.where((o) => !o.published).length;

        return ListView(
          padding: const EdgeInsets.fromLTRB(20, 18, 20, 32),
          children: [
            AuthPageHeader(
              schemaRef: 'auth_schema v4 · 37 tables · 1 view · 52 functions',
              title: 'Events, Outbox & Schema Explorer',
              subtitle: 'Inspect append-only login attempts and security events, relay transactional outbox events to CRM, and explore the full 37-table PostgreSQL schema.',
              icon: Icons.storage_outlined,
              actions: [
                OutlinedButton.icon(
                  onPressed: () {
                    final now = DateTime.now();
                    final id = 'crm-msg-${now.millisecondsSinceEpoch % 10000}';
                    bloc.add(CrmSyncSimulated(
                      messageId: id,
                      appCode: st.applications.first.code,
                      code: 'synced_${now.second}',
                      name: 'CRM Synced Workspace ${now.second}',
                      slug: 'crm-ws-${now.second}',
                    ));
                  },
                  icon: const Icon(Icons.sync_outlined, size: 16),
                  label: const Text('Simulate CRM Sync'),
                ),
                FilledButton.icon(
                  onPressed: () => bloc.add(const OutboxRelayRequested()),
                  icon: const Icon(Icons.send_outlined, size: 16),
                  label: Text('Relay Pending ($pendingOutbox)'),
                ),
              ],
            ),
            const SizedBox(height: 16),
            AuthFilterBar(
              tabs: const ['Security Events', 'Login Attempts', 'Outbox & Sync', '37-Table Schema'],
              selected: _tab,
              onSelected: (v) => setState(() => _tab = v),
            ),
            const SizedBox(height: 16),
            if (_tab == 'Security Events')
              AuthSectionCard(
                title: 'Append-Only Security Event Stream',
                icon: Icons.shield_outlined,
                child: Column(
                  children: st.securityEvents.map((e) {
                    final isAlert = e.eventType.contains('blocked') || e.eventType.contains('revoked') || e.eventType.contains('locked');
                    return Container(
                      padding: const EdgeInsets.symmetric(vertical: 9),
                      decoration: BoxDecoration(border: Border(bottom: BorderSide(color: Theme.of(context).dividerColor.withValues(alpha: 0.6)))),
                      child: Row(
                        children: [
                          AuthTagPill(label: e.eventType, color: isAlert ? AuthPalette.danger : null),
                          const SizedBox(width: 10),
                          Expanded(child: Text('${e.userLabel}: ${e.details}', style: const TextStyle(fontSize: 12.5))),
                          Text(e.occurredAt, style: TextStyle(fontSize: 11, fontFamily: 'monospace', color: Theme.of(context).colorScheme.onSurfaceVariant)),
                        ],
                      ),
                    );
                  }).toList(),
                ),
              )
            else if (_tab == 'Login Attempts')
              AuthSectionCard(
                title: 'Login Attempts Audit Log',
                icon: Icons.login_outlined,
                child: Column(
                  children: st.loginAttempts.map((l) => Container(
                        padding: const EdgeInsets.symmetric(vertical: 9),
                        decoration: BoxDecoration(border: Border(bottom: BorderSide(color: Theme.of(context).dividerColor.withValues(alpha: 0.6)))),
                        child: Wrap(
                          spacing: 10,
                          runSpacing: 6,
                          crossAxisAlignment: WrapCrossAlignment.center,
                          children: [
                            StatusText(status: l.succeeded ? 'succeeded' : 'denied', compact: true),
                            Text(l.email, style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 12.5)),
                            AuthTagPill(label: l.method),
                            AuthTagPill(label: l.clientId),
                            if (l.failureReason != null) Text(l.failureReason!, style: const TextStyle(fontSize: 11.5, color: AuthPalette.danger)),
                          ],
                        ),
                      )).toList(),
                ),
              )
            else if (_tab == 'Outbox & Sync')
              AuthSectionCard(
                title: 'Transactional Outbox Events',
                icon: Icons.outbox_outlined,
                child: Column(
                  children: st.outboxEvents.map((o) => Container(
                        padding: const EdgeInsets.symmetric(vertical: 10),
                        decoration: BoxDecoration(border: Border(bottom: BorderSide(color: Theme.of(context).dividerColor.withValues(alpha: 0.6)))),
                        child: Wrap(
                          spacing: 10,
                          runSpacing: 6,
                          crossAxisAlignment: WrapCrossAlignment.center,
                          children: [
                            StatusText(status: o.published ? 'published' : 'pending', compact: true),
                            AuthTagPill(label: o.eventType),
                            Text('${o.aggregateType} v${o.version} · ${o.payload}', style: const TextStyle(fontSize: 12, fontFamily: 'monospace')),
                          ],
                        ),
                      )).toList(),
                ),
              )
            else
              AuthSectionCard(
                title: 'auth_schema v4 Domain Catalog (37 Tables)',
                icon: Icons.schema_outlined,
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: _schemaGroups.map((g) => Padding(
                        padding: const EdgeInsets.only(bottom: 12),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(g['domain']!, style: TextStyle(fontSize: 13.5, fontWeight: FontWeight.w700, color: Theme.of(context).colorScheme.primary)),
                            const SizedBox(height: 4),
                            Text(g['tables']!, style: const TextStyle(fontFamily: 'monospace', fontSize: 12, height: 1.5)),
                          ],
                        ),
                      )).toList(),
                ),
              ),
          ],
        );
      },
    );
  }
}
