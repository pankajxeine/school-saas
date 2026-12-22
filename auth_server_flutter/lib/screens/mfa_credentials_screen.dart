import 'package:flutter/material.dart';
import '../state/auth_controller.dart';
import '../theme/auth_theme.dart';
import '../widgets/auth_dialogs.dart';
import '../widgets/auth_ui.dart';
import '../widgets/status_text.dart';

class MfaCredentialsScreen extends StatefulWidget {
  const MfaCredentialsScreen({super.key, required this.controller});
  final AuthController controller;

  @override
  State<MfaCredentialsScreen> createState() => _MfaCredentialsScreenState();
}

class _MfaCredentialsScreenState extends State<MfaCredentialsScreen> {
  String _tab = 'MFA Factors';

  @override
  Widget build(BuildContext context) {
    final c = widget.controller;
    final activeFactors = c.mfaFactors.where((f) => f.status == 'active').toList();
    final passkeys = c.credentials.where((cr) => cr.type == 'passkey' || cr.type == 'webauthn').length;
    final verifiedFactors = activeFactors.where((f) => f.verified).length;

    return ListView(
      padding: const EdgeInsets.fromLTRB(20, 18, 20, 32),
      children: [
        AuthPageHeader(
          schemaRef: 'auth_schema.user_credentials · user_mfa_factors',
          title: 'Credentials & MFA',
          subtitle: 'End-to-end management of Argon2id password credentials, WebAuthn Passkeys, TOTP authenticators, and single-use recovery codes.',
          accent: AuthPalette.violet,
          icon: Icons.fingerprint_rounded,
          actions: [
            FilledButton.icon(
              style: FilledButton.styleFrom(backgroundColor: AuthPalette.violet),
              onPressed: () => AuthDialogs.showEnrollMfa(context, c),
              icon: const Icon(Icons.add_moderator_rounded, size: 17),
              label: const Text('Enroll MFA Factor'),
            ),
          ],
        ),
        const SizedBox(height: 16),
        AuthStatsGrid(
          items: [
            AuthStatItem(label: 'Active Credentials', value: '${c.credentials.where((x) => x.status == "active").length}', sub: 'Passwords, Passkeys, OTP', icon: Icons.password_rounded, color: AuthPalette.indigo),
            AuthStatItem(label: 'Passkeys (WebAuthn)', value: '$passkeys', sub: 'Phishing-resistant FIDO2', icon: Icons.fingerprint_rounded, color: AuthPalette.violet),
            AuthStatItem(label: 'MFA Factors', value: '${activeFactors.length}', sub: '$verifiedFactors verified', icon: Icons.security_rounded, color: AuthPalette.emerald),
            AuthStatItem(label: 'Users w/o MFA', value: '${c.users.where((u) => u.status != "deleted" && !u.mfaEnrolled).length}', sub: 'Follow-up recommended', icon: Icons.warning_amber_rounded, color: AuthPalette.amber),
          ],
        ),
        const SizedBox(height: 16),
        AuthFilterBar(
          tabs: const ['MFA Factors', 'Credentials Vault'],
          selected: _tab,
          accent: AuthPalette.violet,
          onSelected: (v) => setState(() => _tab = v),
        ),
        const SizedBox(height: 16),
        if (_tab == 'MFA Factors')
          ...c.mfaFactors.map((f) {
            final user = c.users.firstWhere((u) => u.id == f.userId, orElse: () => c.users.first);
            final col = f.factorType == 'passkey' ? AuthPalette.violet : (f.factorType == 'totp' ? AuthPalette.sky : AuthPalette.amber);
            return Padding(
              padding: const EdgeInsets.only(bottom: 12),
              child: AuthSectionCard(
                title: f.label,
                subtitle: '${user.displayName} · ${user.email ?? "redacted"}',
                icon: f.factorType == 'passkey' ? Icons.fingerprint_rounded : (f.factorType == 'totp' ? Icons.phonelink_lock_rounded : Icons.key_rounded),
                accent: col,
                trailing: Wrap(
                  spacing: 8,
                  children: [
                    AuthTagPill(label: f.factorType.toUpperCase(), color: col),
                    if (f.isPrimary) const AuthTagPill(label: 'PRIMARY', color: AuthPalette.indigo),
                    StatusText(status: f.status == 'active' ? (f.verified ? 'verified' : 'pending') : 'revoked', compact: true),
                  ],
                ),
                child: Wrap(
                  spacing: 10,
                  runSpacing: 8,
                  children: [
                    if (f.status == 'active' && !f.verified)
                      FilledButton.icon(
                        style: FilledButton.styleFrom(backgroundColor: AuthPalette.emerald),
                        onPressed: () => c.verifyMfaFactor(f.id),
                        icon: const Icon(Icons.verified_outlined, size: 16),
                        label: const Text('Verify Factor'),
                      ),
                    if (f.status == 'active')
                      OutlinedButton.icon(
                        onPressed: () => c.revokeMfaFactor(f.id),
                        icon: const Icon(Icons.block, size: 16, color: AuthPalette.rose),
                        label: const Text('Revoke Factor', style: TextStyle(color: AuthPalette.rose)),
                      ),
                  ],
                ),
              ),
            );
          })
        else
          ...c.credentials.map((cr) {
            final user = c.users.firstWhere((u) => u.id == cr.userId, orElse: () => c.users.first);
            final col = switch (cr.type) {
              'passkey' => AuthPalette.violet,
              'password' => AuthPalette.indigo,
              'email_otp' => AuthPalette.teal,
              _ => AuthPalette.sky,
            };
            return Padding(
              padding: const EdgeInsets.only(bottom: 12),
              child: AuthSectionCard(
                title: cr.label,
                subtitle: '${user.displayName} · Created: ${cr.createdAt} · Last used: ${cr.lastUsedAt}',
                icon: cr.type == 'passkey' ? Icons.fingerprint_rounded : Icons.password_rounded,
                accent: col,
                trailing: Wrap(
                  spacing: 8,
                  children: [
                    AuthTagPill(label: cr.type.toUpperCase(), color: col),
                    StatusText(status: cr.status, compact: true),
                  ],
                ),
                child: OutlinedButton.icon(
                  onPressed: () {
                    c.rotateCredential(cr.id);
                    ScaffoldMessenger.of(context).showSnackBar(
                      SnackBar(content: Text('Rotated credential ${cr.label} for ${user.displayName}.')),
                    );
                  },
                  icon: const Icon(Icons.refresh_rounded, size: 16),
                  label: const Text('Rotate / Re-issue Credential'),
                ),
              ),
            );
          }),
      ],
    );
  }
}
