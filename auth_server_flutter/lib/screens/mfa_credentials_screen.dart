import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import '../bloc/auth_bloc.dart';
import '../bloc/auth_event.dart';
import '../bloc/auth_state.dart';
import '../theme/auth_theme.dart';
import '../widgets/auth_sheets.dart';
import '../widgets/auth_ui.dart';
import '../widgets/status_text.dart';

class MfaCredentialsScreen extends StatefulWidget {
  const MfaCredentialsScreen({super.key});

  @override
  State<MfaCredentialsScreen> createState() => _MfaCredentialsScreenState();
}

class _MfaCredentialsScreenState extends State<MfaCredentialsScreen> {
  String _tab = 'MFA Factors';

  @override
  Widget build(BuildContext context) {
    return BlocBuilder<AuthBloc, AuthState>(
      builder: (context, st) {
        final bloc = context.read<AuthBloc>();
        final activeFactors = st.mfaFactors.where((f) => f.status == 'active').toList();
        final passkeys = st.credentials.where((cr) => cr.type == 'passkey' || cr.type == 'webauthn').length;
        final verifiedFactors = activeFactors.where((f) => f.verified).length;
        final noMfa = st.users.where((u) => u.status != 'deleted' && !u.mfaEnrolled).length;

        return ListView(
          padding: const EdgeInsets.fromLTRB(20, 18, 20, 32),
          children: [
            AuthPageHeader(
              schemaRef: 'auth_schema.user_credentials · user_mfa_factors',
              title: 'Credentials & MFA',
              subtitle: 'End-to-end management of Argon2id password credentials, WebAuthn Passkeys, TOTP authenticators, and single-use recovery codes.',
              icon: Icons.fingerprint_outlined,
              actions: [
                FilledButton.icon(
                  onPressed: () => AuthSheets.showEnrollMfa(context),
                  icon: const Icon(Icons.add_moderator_outlined, size: 17),
                  label: const Text('Enroll MFA Factor'),
                ),
              ],
            ),
            const SizedBox(height: 16),
            AuthStatsGrid(
              items: [
                AuthStatItem(label: 'Active Credentials', value: '${st.credentials.where((x) => x.status == "active").length}', sub: 'Passwords, Passkeys, OTP', icon: Icons.password_outlined),
                AuthStatItem(label: 'Passkeys (WebAuthn)', value: '$passkeys', sub: 'Phishing-resistant FIDO2', icon: Icons.fingerprint_outlined),
                AuthStatItem(label: 'MFA Factors', value: '${activeFactors.length}', sub: '$verifiedFactors verified', icon: Icons.security_outlined, statusColor: AuthPalette.ok),
                AuthStatItem(label: 'Users w/o MFA', value: '$noMfa', sub: 'Follow-up recommended', icon: Icons.warning_amber_outlined, statusColor: noMfa > 0 ? AuthPalette.warn : AuthPalette.ok),
              ],
            ),
            const SizedBox(height: 14),
            AuthFilterBar(
              tabs: const ['MFA Factors', 'Credentials Vault'],
              selected: _tab,
              onSelected: (v) => setState(() => _tab = v),
            ),
            const SizedBox(height: 14),
            if (_tab == 'MFA Factors')
              ...st.mfaFactors.map((f) {
                final user = st.users.firstWhere((u) => u.id == f.userId, orElse: () => st.users.first);
                return Padding(
                  padding: const EdgeInsets.only(bottom: 12),
                  child: AuthSectionCard(
                    title: f.label,
                    subtitle: '${user.displayName} · ${user.email ?? "redacted"}',
                    icon: f.factorType == 'passkey' ? Icons.fingerprint_outlined : (f.factorType == 'totp' ? Icons.phonelink_lock_outlined : Icons.key_outlined),
                    trailing: Wrap(
                      spacing: 8,
                      children: [
                        AuthTagPill(label: f.factorType.toUpperCase()),
                        if (f.isPrimary) const AuthTagPill(label: 'PRIMARY'),
                        StatusText(status: f.status == 'active' ? (f.verified ? 'verified' : 'pending') : 'revoked', compact: true),
                      ],
                    ),
                    child: Wrap(
                      spacing: 10,
                      runSpacing: 8,
                      children: [
                        if (f.status == 'active' && !f.verified)
                          FilledButton.icon(
                            onPressed: () => bloc.add(MfaFactorVerified(f.id)),
                            icon: const Icon(Icons.verified_outlined, size: 16),
                            label: const Text('Verify Factor'),
                          ),
                        if (f.status == 'active')
                          OutlinedButton.icon(
                            onPressed: () => bloc.add(MfaFactorRevoked(f.id)),
                            icon: const Icon(Icons.block, size: 16, color: AuthPalette.danger),
                            label: const Text('Revoke Factor', style: TextStyle(color: AuthPalette.danger)),
                          ),
                      ],
                    ),
                  ),
                );
              })
            else
              ...st.credentials.map((cr) {
                final user = st.users.firstWhere((u) => u.id == cr.userId, orElse: () => st.users.first);
                return Padding(
                  padding: const EdgeInsets.only(bottom: 12),
                  child: AuthSectionCard(
                    title: cr.label,
                    subtitle: '${user.displayName} · Created: ${cr.createdAt} · Last used: ${cr.lastUsedAt}',
                    icon: cr.type == 'passkey' ? Icons.fingerprint_outlined : Icons.password_outlined,
                    trailing: Wrap(
                      spacing: 8,
                      children: [
                        AuthTagPill(label: cr.type.toUpperCase()),
                        StatusText(status: cr.status, compact: true),
                      ],
                    ),
                    child: OutlinedButton.icon(
                      onPressed: () => bloc.add(CredentialRotated(cr.id)),
                      icon: const Icon(Icons.refresh_outlined, size: 16),
                      label: const Text('Rotate / Re-issue Credential'),
                    ),
                  ),
                );
              }),
          ],
        );
      },
    );
  }
}
