import 'package:flutter/material.dart';
import '../state/auth_controller.dart';
import '../theme/auth_theme.dart';
import '../widgets/auth_dialogs.dart';
import '../widgets/auth_ui.dart';
import '../widgets/status_text.dart';

class KeysScreen extends StatelessWidget {
  const KeysScreen({super.key, required this.controller});
  final AuthController controller;

  @override
  Widget build(BuildContext context) {
    final c = controller;
    final backlog = c.reencryptionBacklog;
    final totalRows = backlog.fold<int>(0, (s, b) => s + b.rowCount);

    return ListView(
      padding: const EdgeInsets.fromLTRB(20, 18, 20, 32),
      children: [
        AuthPageHeader(
          schemaRef: 'auth_schema.encryption_keys · signing_keys · v_reencryption_backlog',
          title: 'Keys & Encryption Lifecycle',
          subtitle: 'Rotate AES-256-GCM envelope keys, drain the live re-encryption backlog before retirement, and manage JWKS signing keys (next → active → retiring → retired).',
          accent: AuthPalette.rose,
          icon: Icons.enhanced_encryption_rounded,
          actions: [
            OutlinedButton.icon(
              onPressed: () {
                final id = 'jwks-${DateTime.now().millisecondsSinceEpoch % 10000}';
                c.addSigningKey(id, c.oidcConfig.signingAlg);
              },
              icon: const Icon(Icons.key_rounded, size: 16),
              label: const Text('Stage Signing Key'),
            ),
            FilledButton.icon(
              style: FilledButton.styleFrom(backgroundColor: AuthPalette.rose),
              onPressed: () => AuthDialogs.showRotateEncryptionKey(context, c),
              icon: const Icon(Icons.autorenew_rounded, size: 17),
              label: const Text('Rotate Encryption Key'),
            ),
          ],
        ),
        const SizedBox(height: 16),
        AuthStatsGrid(
          items: [
            AuthStatItem(label: 'Encryption Keys', value: '${c.encryptionKeys.length}', sub: 'AES-256-GCM KMS refs', icon: Icons.enhanced_encryption_rounded, color: AuthPalette.rose),
            AuthStatItem(label: 'Backlog Rows', value: '$totalRows', sub: totalRows == 0 ? 'Safe to retire old keys' : 'Pending re-encryption', icon: Icons.sync_problem_rounded, color: totalRows == 0 ? AuthPalette.emerald : AuthPalette.amber),
            AuthStatItem(label: 'Signing Keys', value: '${c.signingKeys.length}', sub: 'Published via JWKS', icon: Icons.verified_rounded, color: AuthPalette.indigo),
            AuthStatItem(label: 'Active Alg', value: c.oidcConfig.signingAlg, sub: 'Default ID token signer', icon: Icons.shield_rounded, color: AuthPalette.violet),
          ],
        ),
        const SizedBox(height: 18),
        AuthSectionCard(
          title: 'Encryption Key Registry (AES-256-GCM)',
          icon: Icons.vpn_key_rounded,
          accent: AuthPalette.rose,
          child: Column(
            children: c.encryptionKeys.map((k) {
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
                          Text(k.keyId, style: const TextStyle(fontFamily: 'monospace', fontWeight: FontWeight.w800)),
                          Text(k.keyRef, style: TextStyle(fontSize: 11, fontFamily: 'monospace', color: Theme.of(context).colorScheme.onSurfaceVariant)),
                        ],
                      ),
                    ),
                    AuthTagPill(label: k.algorithm, color: AuthPalette.indigo),
                    AuthTagPill(label: '$keyBacklog backlog rows', color: keyBacklog > 0 ? AuthPalette.amber : AuthPalette.emerald),
                    StatusText(status: k.status, compact: true),
                    if (k.status != 'active' && keyBacklog > 0)
                      FilledButton.tonalIcon(
                        onPressed: () {
                          final moved = c.reencryptBacklog(k.keyId);
                          ScaffoldMessenger.of(context).showSnackBar(
                            SnackBar(content: Text('Re-encrypted $moved rows to active key.')),
                          );
                        },
                        icon: const Icon(Icons.sync_rounded, size: 15),
                        label: const Text('Re-encrypt'),
                      ),
                    if (k.status != 'active' && k.status != 'retired')
                      OutlinedButton.icon(
                        onPressed: () {
                          final err = c.retireEncryptionKey(k.keyId);
                          if (err != null) {
                            ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(err)));
                          }
                        },
                        icon: const Icon(Icons.archive_outlined, size: 15),
                        label: const Text('Retire'),
                      ),
                  ],
                ),
              );
            }).toList(),
          ),
        ),
        const SizedBox(height: 16),
        AuthSectionCard(
          title: 'Live Re-Encryption Backlog (v_reencryption_backlog)',
          icon: Icons.table_chart_rounded,
          accent: AuthPalette.amber,
          child: backlog.isEmpty
              ? const Padding(
                  padding: EdgeInsets.symmetric(vertical: 8),
                  child: Text('Zero rows pending re-encryption. Every encrypted column is on the active key.', style: TextStyle(color: AuthPalette.emerald, fontWeight: FontWeight.w600)),
                )
              : Column(
                  children: backlog.map((b) => AuthKvRow(label: b.tableName, value: '${b.rowCount} rows on ${b.encryptionKeyId} (${b.keyStatus})', mono: true, valueColor: AuthPalette.amber)).toList(),
                ),
        ),
        const SizedBox(height: 16),
        AuthSectionCard(
          title: 'JWT Signing Keys (JWKS Lifecycle)',
          subtitle: 'next → active → retiring → retired',
          icon: Icons.draw_rounded,
          accent: AuthPalette.indigo,
          child: Column(
            children: c.signingKeys.map((sk) => Container(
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
                            Text(sk.keyId, style: const TextStyle(fontFamily: 'monospace', fontWeight: FontWeight.w800)),
                            Text(sk.publicJwkPreview, maxLines: 1, overflow: TextOverflow.ellipsis, style: TextStyle(fontSize: 10.5, fontFamily: 'monospace', color: Theme.of(context).colorScheme.onSurfaceVariant)),
                          ],
                        ),
                      ),
                      AuthTagPill(label: sk.alg, color: AuthPalette.violet),
                      StatusText(status: sk.status, compact: true),
                      if (sk.status == 'next')
                        FilledButton.tonal(
                          onPressed: () => c.activateSigningKey(sk.keyId),
                          child: const Text('Promote Active'),
                        ),
                      if (sk.status == 'retiring' || sk.status == 'next')
                        OutlinedButton(
                          onPressed: () => c.retireSigningKey(sk.keyId),
                          child: const Text('Retire'),
                        ),
                    ],
                  ),
                )).toList(),
          ),
        ),
      ],
    );
  }
}
