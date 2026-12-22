import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import '../bloc/auth_bloc.dart';
import '../bloc/auth_event.dart';
import '../bloc/auth_state.dart';
import '../widgets/auth_ui.dart';
import '../widgets/status_text.dart';

class OidcConfigScreen extends StatelessWidget {
  const OidcConfigScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return BlocBuilder<AuthBloc, AuthState>(
      builder: (context, st) {
        final bloc = context.read<AuthBloc>();
        final cfg = st.oidcConfig;
        final discoveryJson = const JsonEncoder.withIndent('  ').convert({
          'issuer': cfg.issuer,
          'authorization_endpoint': cfg.authorizationEndpoint,
          'token_endpoint': cfg.tokenEndpoint,
          'userinfo_endpoint': cfg.userinfoEndpoint,
          'jwks_uri': cfg.jwksUri,
          'grant_types_supported': cfg.supportedGrants,
          'response_types_supported': cfg.supportedResponseTypes,
          'id_token_signing_alg_values_supported': [cfg.signingAlg],
          'code_challenge_methods_supported': cfg.pkceEnforced ? ['S256'] : ['S256', 'plain'],
          'backchannel_logout_supported': cfg.backchannelLogoutEnabled,
        });

        return ListView(
          padding: const EdgeInsets.fromLTRB(20, 18, 20, 32),
          children: [
            AuthPageHeader(
              schemaRef: '/.well-known/openid-configuration',
              title: 'OIDC Configuration & Discovery',
              subtitle: 'Configure issuer endpoints, signing algorithm, PKCE enforcement, token lifetimes, supported grants, and CORS origins.',
              icon: Icons.tune_outlined,
              actions: [
                FilledButton.icon(
                  onPressed: () {
                    Clipboard.setData(ClipboardData(text: discoveryJson));
                    ScaffoldMessenger.of(context).showSnackBar(
                      const SnackBar(content: Text('OpenID discovery document copied to clipboard.')),
                    );
                  },
                  icon: const Icon(Icons.copy_outlined, size: 16),
                  label: const Text('Copy Discovery JSON'),
                ),
              ],
            ),
            const SizedBox(height: 16),
            AuthStatsGrid(
              items: [
                AuthStatItem(label: 'Signing Alg', value: cfg.signingAlg, sub: 'Active JWK key pair', icon: Icons.verified_outlined),
                AuthStatItem(label: 'ID Token TTL', value: '${(cfg.idTokenTtlSec / 60).round()}m', sub: '${cfg.idTokenTtlSec} seconds', icon: Icons.timer_outlined),
                AuthStatItem(label: 'Access TTL', value: '${(cfg.accessTokenTtlSec / 60).round()}m', sub: '${cfg.accessTokenTtlSec} seconds', icon: Icons.key_outlined),
                AuthStatItem(label: 'Refresh TTL', value: '${cfg.refreshTokenTtlDays}d', sub: 'Rotating single-use', icon: Icons.autorenew_outlined),
              ],
            ),
            const SizedBox(height: 16),
            AuthSectionCard(
              title: 'Issuer Endpoints & Security Defaults',
              icon: Icons.settings_ethernet_outlined,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  AuthKvRow(label: 'Issuer URL', value: cfg.issuer, mono: true),
                  AuthKvRow(label: 'Authorization', value: cfg.authorizationEndpoint, mono: true),
                  AuthKvRow(label: 'Token Endpoint', value: cfg.tokenEndpoint, mono: true),
                  AuthKvRow(label: 'UserInfo', value: cfg.userinfoEndpoint, mono: true),
                  AuthKvRow(label: 'JWKS URI', value: cfg.jwksUri, mono: true),
                  const SizedBox(height: 12),
                  DropdownButtonFormField<String>(
                    initialValue: cfg.signingAlg,
                    decoration: const InputDecoration(labelText: 'ID Token Signing Algorithm'),
                    items: const [
                      DropdownMenuItem(value: 'RS256', child: Text('RS256 (RSA-SHA256)')),
                      DropdownMenuItem(value: 'ES256', child: Text('ES256 (ECDSA P-256)')),
                      DropdownMenuItem(value: 'EdDSA', child: Text('EdDSA (Ed25519)')),
                    ],
                    onChanged: (v) {
                      if (v != null) bloc.add(OidcConfigUpdated(signingAlg: v));
                    },
                  ),
                  const SizedBox(height: 8),
                  SwitchListTile(
                    contentPadding: EdgeInsets.zero,
                    title: const Text('Enforce PKCE (S256) globally', style: TextStyle(fontWeight: FontWeight.w600, fontSize: 13.5)),
                    subtitle: const Text('Reject plain challenge or missing code_challenge on authorization requests'),
                    value: cfg.pkceEnforced,
                    onChanged: (v) => bloc.add(OidcConfigUpdated(pkceEnforced: v)),
                  ),
                  SwitchListTile(
                    contentPadding: EdgeInsets.zero,
                    title: const Text('Enable Backchannel Logout', style: TextStyle(fontWeight: FontWeight.w600, fontSize: 13.5)),
                    subtitle: const Text('Send logout_token notifications to relying parties when a session is revoked'),
                    value: cfg.backchannelLogoutEnabled,
                    onChanged: (v) => bloc.add(OidcConfigUpdated(backchannelLogoutEnabled: v)),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 14),
            AuthSectionCard(
              title: 'Token Lifetimes & Supported Flows',
              icon: Icons.schedule_outlined,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text('ID Token TTL: ${(cfg.idTokenTtlSec / 60).round()} minutes', style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 12.8)),
                  Slider(
                    min: 300,
                    max: 7200,
                    divisions: 23,
                    value: cfg.idTokenTtlSec.toDouble().clamp(300, 7200).toDouble(),
                    onChanged: (v) => bloc.add(OidcConfigUpdated(idTokenTtlSec: v.round())),
                  ),
                  Text('Access Token TTL: ${(cfg.accessTokenTtlSec / 60).round()} minutes', style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 12.8)),
                  Slider(
                    min: 180,
                    max: 3600,
                    divisions: 19,
                    value: cfg.accessTokenTtlSec.toDouble().clamp(180, 3600).toDouble(),
                    onChanged: (v) => bloc.add(OidcConfigUpdated(accessTokenTtlSec: v.round())),
                  ),
                  Text('Refresh Token TTL: ${cfg.refreshTokenTtlDays} days', style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 12.8)),
                  Slider(
                    min: 1,
                    max: 90,
                    divisions: 89,
                    value: cfg.refreshTokenTtlDays.toDouble().clamp(1, 90).toDouble(),
                    onChanged: (v) => bloc.add(OidcConfigUpdated(refreshTokenTtlDays: v.round())),
                  ),
                  const SizedBox(height: 8),
                  const Text('Supported Grant Types', style: TextStyle(fontWeight: FontWeight.w600, fontSize: 12.5)),
                  const SizedBox(height: 6),
                  Wrap(
                    spacing: 8,
                    runSpacing: 6,
                    children: const ['authorization_code', 'refresh_token', 'client_credentials', 'urn:ietf:params:oauth:grant-type:device_code'].map((g) {
                      final on = cfg.supportedGrants.contains(g);
                      return FilterChip(
                        label: Text(g, style: const TextStyle(fontSize: 11.5)),
                        selected: on,
                        onSelected: (sel) {
                          final next = Set<String>.from(cfg.supportedGrants);
                          if (sel) {
                            next.add(g);
                          } else if (next.length > 1) {
                            next.remove(g);
                          }
                          bloc.add(OidcConfigUpdated(supportedGrants: next.toList()));
                        },
                      );
                    }).toList(),
                  ),
                  const SizedBox(height: 14),
                  const Text('Allowed CORS Origins', style: TextStyle(fontWeight: FontWeight.w600, fontSize: 12.5)),
                  const SizedBox(height: 6),
                  Wrap(
                    spacing: 8,
                    runSpacing: 6,
                    children: cfg.corsOrigins.map((o) => AuthTagPill(label: o, icon: Icons.public)).toList(),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 14),
            AuthSectionCard(
              title: 'Live /.well-known/openid-configuration Preview',
              icon: Icons.code_outlined,
              child: Container(
                width: double.infinity,
                padding: const EdgeInsets.all(14),
                decoration: BoxDecoration(
                  color: Theme.of(context).brightness == Brightness.dark ? const Color(0xFF0A0F14) : const Color(0xFFF3F6F9),
                  borderRadius: BorderRadius.circular(8),
                  border: Border.all(color: Theme.of(context).dividerColor),
                ),
                child: SelectableText(discoveryJson, style: const TextStyle(fontFamily: 'monospace', fontSize: 11.8)),
              ),
            ),
          ],
        );
      },
    );
  }
}
