import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import '../bloc/auth_bloc.dart';
import '../bloc/auth_state.dart';
import '../widgets/auth_sheets.dart';
import '../widgets/auth_ui.dart';
import '../widgets/status_text.dart';

class ApisScreen extends StatelessWidget {
  const ApisScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return BlocBuilder<AuthBloc, AuthState>(
      builder: (context, st) {
        final totalScopes = st.apis.fold<int>(0, (s, a) => s + a.scopes.length);
        return ListView(
          padding: const EdgeInsets.fromLTRB(20, 18, 20, 32),
          children: [
            AuthPageHeader(
              schemaRef: 'auth_schema.resource_apis · api_scopes',
              title: 'Resource APIs & Scopes',
              subtitle: 'Define downstream audience identifiers, JWT or opaque access token formats, lifetimes, and granular scopes.',
              icon: Icons.cloud_done_outlined,
              actions: [
                FilledButton.icon(
                  onPressed: () => AuthSheets.showNewApi(context),
                  icon: const Icon(Icons.add, size: 17),
                  label: const Text('Register API'),
                ),
              ],
            ),
            const SizedBox(height: 16),
            AuthStatsGrid(
              items: [
                AuthStatItem(label: 'Resource APIs', value: '${st.apis.length}', sub: 'Registered audiences', icon: Icons.cloud_done_outlined),
                AuthStatItem(label: 'Total Scopes', value: '$totalScopes', sub: 'Granular permissions', icon: Icons.checklist_outlined),
                AuthStatItem(label: 'JWT APIs', value: '${st.apis.where((a) => a.tokenFormat == "jwt").length}', sub: 'Self-contained tokens', icon: Icons.token_outlined),
                AuthStatItem(label: 'Opaque APIs', value: '${st.apis.where((a) => a.tokenFormat == "opaque").length}', sub: 'Introspected at edge', icon: Icons.lock_outline),
              ],
            ),
            const SizedBox(height: 16),
            ...st.apis.map((a) => Padding(
                  padding: const EdgeInsets.only(bottom: 12),
                  child: AuthSectionCard(
                    title: a.name,
                    subtitle: '${a.identifier} · aud: ${a.audience}',
                    icon: Icons.api_outlined,
                    trailing: Wrap(
                      spacing: 8,
                      children: [
                        AuthTagPill(label: a.tokenFormat.toUpperCase()),
                        AuthTagPill(label: 'TTL ${a.ttlSeconds}s'),
                      ],
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Wrap(
                          spacing: 8,
                          runSpacing: 6,
                          children: a.scopes.map((s) => AuthTagPill(label: s, icon: Icons.check)).toList(),
                        ),
                        const SizedBox(height: 12),
                        OutlinedButton.icon(
                          onPressed: () => AuthSheets.showAddScope(context, a),
                          icon: const Icon(Icons.add, size: 15),
                          label: const Text('Add Scope'),
                        ),
                      ],
                    ),
                  ),
                )),
          ],
        );
      },
    );
  }
}
