import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import '../bloc/auth_bloc.dart';
import '../bloc/auth_event.dart';
import '../bloc/auth_state.dart';
import '../theme/auth_theme.dart';
import '../widgets/auth_sheets.dart';
import '../widgets/auth_ui.dart';
import '../widgets/status_text.dart';

class KeysScreen extends StatelessWidget {
  const KeysScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return BlocBuilder<AuthBloc, AuthState>(
      builder: (context, st) {
        final bloc = context.read<AuthBloc>();
        final backlog = st.reencryptionBacklog;
        final totalRows = backlog.fold<int>(0, (s, b) => s + b.rowCount);

        return ListView(
          padding: const EdgeInsets.fromLTRB(20, 18, 20, 32),
          children: [
            AuthPageHeader(
              schemaRef: 'auth_schema.encryption_keys · signing_keys · v_reencryption_backlog',
              title: 'Keys & Encryption Lifecycle',
              subtitle: 'Rotate AES-256-GCM envelope keys, drain the live re-encryption backlog before retirement, and manage JWKS signing keys (next → active → retiring → retired).',
              icon: Icons.enhanced_encryption_outlined,
              actions: [
                OutlinedButton.icon(
                  onPressed: () {
                    final id = 'jwks-${DateTime.now().millisecondsSinceEpoch % 10000}';
                    bloc.add(SigningKeyAdded(id, st.oidcConfig.signingAlg));
                  },
                  icon: const Icon(Icons.key_outlined, size: 16),
                  label: const Text('Stage Signing Key'),
                ),
                FilledButton.icon(
                  onPressed: () => AuthSheets.showRotateEncryptionKey(context),
                  icon: const Icon(Icons.autorenew_outlined, size: 17),
                  label: const Text('Rotate Encryption Key'),
                ),
              ],
            ),
            const SizedBox(height: 16),
            AuthStatsGrid(
              items: [
                AuthStatItem(label: 'Encryption Keys', value: '${st.encryptionKeys.length}', sub: 'AES-256-GCM KMS refs', icon: Icons.enhanced_encryption_outlined),
                AuthStatItem(label: 'Backlog Rows', value: '$totalRows', sub: totalRows == 0 ? 'Safe to retire old keys' : 'Pending re-encryption', icon: Icons.sync_problem_outlined, statusColor: totalRows == 0 ? AuthPalette.ok : AuthPalette.warn),
                AuthStatItem(label: 'Signing Keys', value: '${st.signingKeys.length}', sub: 'Published via JWKS', icon: Icons.verified_outlined),
                AuthStatItem(label: 'Active Alg', value: st.oidcConfig.signingAlg, sub: 'Default ID token signer', icon: Icons.shield_outlined),
              ],
            ),
            const SizedBox(height: 16),
            AuthSectionCard(
              title: 'Encryption Key Registry (AES-256-GCM)',
              icon: Icons.vpn_key_outlined,
              child: Column(
                children: st.encryptionKeys.map((k) {
                  final keyBacklog = backlog.where((b) => b.encryptionKeyId == k.keyId).fold<int>(0, (s, b) => s + b.rowCount);
                  return Container(
                    padding: const EdgeInsets.symmetric(vertical: 11),
                    decoration: BoxDecoration(border: Border(bottom: BorderSide(color: Theme.of(context).dividerColor.withValues(alpha: 0.6)))),
                    child: Wrap(
                      spacing: 12,
                      runSpacing: 8,
                      crossAxisAlignment: WrapCrossAlignment.center,
                      children: [
                        SizedBox(
                          width: 260,
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(k.keyId, style: const TextStyle(fontFamily: 'monospace', fontWeight: FontWeight.w700)),
                              Text(k.keyRef, style: TextStyle(fontSize: 11, fontFamily: 'monospace', color: Theme.of(context).colorScheme.onSurfaceVariant)),
                            ],
                          ),
                        ),
                        AuthTagPill(label: k.algorithm),
                        AuthTagPill(label: '$keyBacklog backlog rows', color: keyBacklog > 0 ? AuthPalette.warn : AuthPalette.ok),
                        StatusText(status: k.status, compact: true),
                        if (k.status != 'active' && keyBacklog > 0)
                          FilledButton.tonalIcon(
                            onPressed: () => bloc.add(BacklogReencrypted(k.keyId)),
                            icon: const Icon(Icons.sync_outlined, size: 15),
                            label: const Text('Re-encrypt'),
                          ),
                        if (k.status != 'active' && k.status != 'retired')
                          OutlinedButton.icon(
                            onPressed: () => bloc.add(EncryptionKeyRetired(k.keyId)),
                            icon: const Icon(Icons.archive_outlined, size: 15),
                            label: const Text('Retire'),
                          ),
                      ],
                    ),
                  );
                }).toList(),
              ),
            ),
            const SizedBox(height: 14),
            AuthSectionCard(
              title: 'Live Re-Encryption Backlog (v_reencryption_backlog)',
              icon: Icons.table_chart_outlined,
              child: backlog.isEmpty
                  ? const Padding(
                      padding: EdgeInsets.symmetric(vertical: 8),
                      child: Text('Zero rows pending re-encryption. Every encrypted column is on the active key.', style: TextStyle(color: AuthPalette.ok, fontWeight: FontWeight.w600)),
                    )
                  : Column(
                      children: backlog.map((b) => AuthKvRow(label: b.tableName, value: '${b.rowCount} rows on ${b.encryptionKeyId} (${b.keyStatus})', mono: true, valueColor: AuthPalette.warn)).toList(),
                    ),
            ),
            const SizedBox(height: 14),
            AuthSectionCard(
              title: 'JWT Signing Keys (JWKS Lifecycle)',
              subtitle: 'next → active → retiring → retired',
              icon: Icons.draw_outlined,
              child: Column(
                children: st.signingKeys.map((sk) => Container(
                      padding: const EdgeInsets.symmetric(vertical: 11),
                      decoration: BoxDecoration(border: Border(bottom: BorderSide(color: Theme.of(context).dividerColor.withValues(alpha: 0.6)))),
                      child: Wrap(
                        spacing: 12,
                        runSpacing: 8,
                        crossAxisAlignment: WrapCrossAlignment.center,
                        children: [
                          SizedBox(
                            width: 240,
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(sk.keyId, style: const TextStyle(fontFamily: 'monospace', fontWeight: FontWeight.w700)),
                                Text(sk.publicJwkPreview, maxLines: 1, overflow: TextOverflow.ellipsis, style: TextStyle(fontSize: 10.5, fontFamily: 'monospace', color: Theme.of(context).colorScheme.onSurfaceVariant)),
                              ],
                            ),
                          ),
                          AuthTagPill(label: sk.alg),
                          StatusText(status: sk.status, compact: true),
                          if (sk.status == 'next')
                            FilledButton.tonal(
                              onPressed: () => bloc.add(SigningKeyActivated(sk.keyId)),
                              child: const Text('Promote Active'),
                            ),
                          if (sk.status == 'retiring' || sk.status == 'next')
                            OutlinedButton(
                              onPressed: () => bloc.add(SigningKeyRetired(sk.keyId)),
                              child: const Text('Retire'),
                            ),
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
