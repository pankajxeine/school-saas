import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import '../bloc/auth_bloc.dart';
import '../bloc/auth_event.dart';
import '../bloc/auth_state.dart';
import '../domain/auth_rules.dart';
import '../models/auth_models.dart';
import '../theme/auth_theme.dart';
import 'status_text.dart';

/// Opens a right-hand slide-over drawer sheet on desktop/tablet (>=720px)
/// and a modal bottom sheet on mobile (<720px).
Future<T?> showAuthAdaptiveSheet<T>({
  required BuildContext context,
  required String title,
  String? subtitle,
  IconData? icon,
  required Widget Function(BuildContext sheetCtx) bodyBuilder,
  double desktopWidth = 480,
}) {
  final isMobile = MediaQuery.sizeOf(context).width < 720;
  final primary = Theme.of(context).colorScheme.primary;

  Widget buildSheetFrame(BuildContext sheetCtx, {required bool bottom}) {
    final surface = Theme.of(sheetCtx).colorScheme.surface;
    final div = Theme.of(sheetCtx).dividerColor;
    final maxH = MediaQuery.sizeOf(sheetCtx).height * (bottom ? 0.92 : 1.0);
    return Material(
      color: surface,
      elevation: 16,
      shape: bottom
          ? const RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(16)))
          : Border(left: BorderSide(color: div)),
      clipBehavior: Clip.antiAlias,
      child: ConstrainedBox(
        constraints: BoxConstraints(
          maxHeight: maxH,
          maxWidth: bottom ? double.infinity : desktopWidth,
          minWidth: bottom ? double.infinity : desktopWidth,
        ),
        child: SafeArea(
          top: !bottom,
          child: Padding(
            padding: EdgeInsets.only(bottom: bottom ? MediaQuery.viewInsetsOf(sheetCtx).bottom : 0),
            child: Column(
              mainAxisSize: bottom ? MainAxisSize.min : MainAxisSize.max,
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                if (bottom)
                  Center(
                    child: Container(
                      margin: const EdgeInsets.only(top: 10, bottom: 4),
                      width: 38,
                      height: 4,
                      decoration: BoxDecoration(
                        color: div,
                        borderRadius: BorderRadius.circular(2),
                      ),
                    ),
                  ),
                Container(
                  padding: const EdgeInsets.fromLTRB(20, 14, 12, 14),
                  decoration: BoxDecoration(border: Border(bottom: BorderSide(color: div))),
                  child: Row(
                    children: [
                      if (icon != null) ...[
                        Container(
                          width: 34,
                          height: 34,
                          decoration: BoxDecoration(
                            color: primary.withValues(alpha: 0.10),
                            borderRadius: BorderRadius.circular(7),
                          ),
                          child: Icon(icon, size: 18, color: primary),
                        ),
                        const SizedBox(width: 11),
                      ],
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(title, style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w700)),
                            if (subtitle != null)
                              Text(
                                subtitle,
                                style: TextStyle(fontSize: 12, color: Theme.of(sheetCtx).colorScheme.onSurfaceVariant),
                              ),
                          ],
                        ),
                      ),
                      IconButton(
                        tooltip: 'Close',
                        icon: const Icon(Icons.close_rounded, size: 20),
                        onPressed: () => Navigator.of(sheetCtx).pop(),
                      ),
                    ],
                  ),
                ),
                Flexible(
                  fit: bottom ? FlexFit.loose : FlexFit.tight,
                  child: SingleChildScrollView(
                    padding: const EdgeInsets.all(20),
                    child: bodyBuilder(sheetCtx),
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }

  if (isMobile) {
    return showModalBottomSheet<T>(
      context: context,
      isScrollControlled: true,
      useSafeArea: true,
      backgroundColor: Colors.transparent,
      builder: (sheetCtx) => buildSheetFrame(sheetCtx, bottom: true),
    );
  }

  return showGeneralDialog<T>(
    context: context,
    barrierDismissible: true,
    barrierLabel: 'Dismiss sheet',
    barrierColor: Colors.black.withValues(alpha: 0.36),
    transitionDuration: const Duration(milliseconds: 220),
    pageBuilder: (sheetCtx, _, __) => Align(
      alignment: Alignment.centerRight,
      child: buildSheetFrame(sheetCtx, bottom: false),
    ),
    transitionBuilder: (_, anim, __, child) {
      final curved = CurvedAnimation(parent: anim, curve: Curves.easeOutCubic);
      return SlideTransition(
        position: Tween<Offset>(begin: const Offset(1, 0), end: Offset.zero).animate(curved),
        child: child,
      );
    },
  );
}

class AuthSheets {
  const AuthSheets._();

  static Widget _footer(BuildContext ctx, String submitLabel, VoidCallback onSubmit) {
    return Padding(
      padding: const EdgeInsets.only(top: 20),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.end,
        children: [
          OutlinedButton(onPressed: () => Navigator.of(ctx).pop(), child: const Text('Cancel')),
          const SizedBox(width: 10),
          FilledButton(onPressed: onSubmit, child: Text(submitLabel)),
        ],
      ),
    );
  }

  static Widget _errorBanner(String msg) {
    return Container(
      width: double.infinity,
      margin: const EdgeInsets.only(bottom: 12),
      padding: const EdgeInsets.all(10),
      decoration: BoxDecoration(
        color: AuthPalette.danger.withValues(alpha: 0.09),
        borderRadius: BorderRadius.circular(6),
        border: Border.all(color: AuthPalette.danger.withValues(alpha: 0.35)),
      ),
      child: Text(msg, style: const TextStyle(fontSize: 12, color: AuthPalette.danger, fontWeight: FontWeight.w500)),
    );
  }

  static void showNewApplication(BuildContext context) {
    final bloc = context.read<AuthBloc>();
    final codeCtrl = TextEditingController();
    final nameCtrl = TextEditingController();
    final domCtrl = TextEditingController();
    final descCtrl = TextEditingController();
    ApplicationKind kind = ApplicationKind.tenant;

    showAuthAdaptiveSheet<void>(
      context: context,
      title: 'Register Application',
      subtitle: 'auth_schema.applications',
      icon: Icons.apps_rounded,
      bodyBuilder: (ctx) => StatefulBuilder(
        builder: (ctx, setState) => Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            TextField(controller: codeCtrl, decoration: const InputDecoration(labelText: 'Application Code (snake_case)', hintText: 'billing_portal')),
            const SizedBox(height: 12),
            DropdownButtonFormField<ApplicationKind>(
              initialValue: kind,
              decoration: const InputDecoration(labelText: 'Application Kind'),
              items: const [
                DropdownMenuItem(value: ApplicationKind.tenant, child: Text('tenant (customer workspaces)')),
                DropdownMenuItem(value: ApplicationKind.platform, child: Text('platform (operators only, zero tenants)')),
              ],
              onChanged: (v) {
                if (v != null) setState(() => kind = v);
              },
            ),
            const SizedBox(height: 12),
            TextField(controller: nameCtrl, decoration: const InputDecoration(labelText: 'Display Name')),
            const SizedBox(height: 12),
            TextField(controller: domCtrl, decoration: const InputDecoration(labelText: 'Base Domain', hintText: 'billing.example.com')),
            const SizedBox(height: 12),
            TextField(controller: descCtrl, maxLines: 2, decoration: const InputDecoration(labelText: 'Description')),
            _footer(ctx, 'Create Application', () {
              if (codeCtrl.text.trim().isEmpty || nameCtrl.text.trim().isEmpty) return;
              bloc.add(ApplicationCreated(
                code: codeCtrl.text.trim(),
                name: nameCtrl.text.trim(),
                kind: kind,
                baseDomain: domCtrl.text.trim().isEmpty ? null : domCtrl.text.trim(),
                description: descCtrl.text.trim(),
              ));
              Navigator.of(ctx).pop();
            }),
          ],
        ),
      ),
    );
  }

  static void showNewTenant(BuildContext context) {
    final bloc = context.read<AuthBloc>();
    final st = bloc.state;
    final nameCtrl = TextEditingController();
    final codeCtrl = TextEditingController();
    final slugCtrl = TextEditingController();
    String appId = st.applications.firstWhere((a) => a.kind == ApplicationKind.tenant, orElse: () => st.applications.first).id;
    String? err;

    showAuthAdaptiveSheet<void>(
      context: context,
      title: 'Create Tenant Workspace',
      subtitle: 'auth_schema.tenants',
      icon: Icons.add_business_rounded,
      bodyBuilder: (ctx) => StatefulBuilder(
        builder: (ctx, setState) => Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            if (err != null) _errorBanner(err!),
            DropdownButtonFormField<String>(
              initialValue: appId,
              decoration: const InputDecoration(labelText: 'Parent Application'),
              items: st.applications.map((a) => DropdownMenuItem(value: a.id, child: Text('${a.name} [${a.kind.name}]'))).toList(),
              onChanged: (v) {
                if (v != null) setState(() => appId = v);
              },
            ),
            const SizedBox(height: 12),
            TextField(controller: nameCtrl, decoration: const InputDecoration(labelText: 'Tenant Name')),
            const SizedBox(height: 12),
            TextField(controller: codeCtrl, decoration: const InputDecoration(labelText: 'Tenant Code', hintText: 'westside_prep')),
            const SizedBox(height: 12),
            TextField(controller: slugCtrl, decoration: const InputDecoration(labelText: 'Slug', hintText: 'westside-prep')),
            _footer(ctx, 'Create Tenant', () {
              final app = st.applications.firstWhere((a) => a.id == appId);
              if (app.kind == ApplicationKind.platform) {
                setState(() => err = 'Trigger trg_tenants_require_tenant_app rejected: cannot create tenants under a platform application.');
                return;
              }
              if (nameCtrl.text.trim().isEmpty || codeCtrl.text.trim().isEmpty || slugCtrl.text.trim().isEmpty) {
                setState(() => err = 'Name, code, and slug are required.');
                return;
              }
              bloc.add(TenantCreated(
                applicationId: appId,
                name: nameCtrl.text.trim(),
                code: codeCtrl.text.trim(),
                slug: slugCtrl.text.trim(),
              ));
              Navigator.of(ctx).pop();
            }),
          ],
        ),
      ),
    );
  }

  static void showEditTenantPolicy(BuildContext context, AuthTenant tenant) {
    final bloc = context.read<AuthBloc>();
    final p = bloc.state.policyForTenant(tenant.id);
    bool mfaReq = p.mfaRequired;
    final minLenCtrl = TextEditingController(text: '${p.passwordMinLength}');
    final histCtrl = TextEditingController(text: '${p.passwordHistoryCount}');
    final lockCtrl = TextEditingController(text: '${p.lockoutThreshold}');
    final lockMinCtrl = TextEditingController(text: '${p.lockoutMinutes}');
    final idleCtrl = TextEditingController(text: '${p.sessionIdleMinutes}');
    final maxHCtrl = TextEditingController(text: '${p.sessionMaxHours}');
    final methods = Set<String>.from(p.allowedLoginMethods);

    showAuthAdaptiveSheet<void>(
      context: context,
      title: 'Security Policy · ${tenant.name}',
      subtitle: 'tenant_security_policies',
      icon: Icons.tune_rounded,
      bodyBuilder: (ctx) => StatefulBuilder(
        builder: (ctx, setState) => Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            SwitchListTile(
              contentPadding: EdgeInsets.zero,
              title: const Text('Require MFA for all sign-ins'),
              value: mfaReq,
              onChanged: (v) => setState(() => mfaReq = v),
            ),
            const SizedBox(height: 8),
            const Text('Allowed Login Methods', style: TextStyle(fontSize: 12, fontWeight: FontWeight.w600)),
            const SizedBox(height: 6),
            Wrap(
              spacing: 6,
              runSpacing: 6,
              children: const ['password', 'passkey', 'sso', 'email_otp'].map((m) {
                final on = methods.contains(m);
                return FilterChip(
                  label: Text(m),
                  selected: on,
                  onSelected: (sel) => setState(() {
                    if (sel) {
                      methods.add(m);
                    } else if (methods.length > 1) {
                      methods.remove(m);
                    }
                  }),
                );
              }).toList(),
            ),
            const SizedBox(height: 12),
            Row(children: [
              Expanded(child: TextField(controller: minLenCtrl, keyboardType: TextInputType.number, decoration: const InputDecoration(labelText: 'Min Password'))),
              const SizedBox(width: 10),
              Expanded(child: TextField(controller: histCtrl, keyboardType: TextInputType.number, decoration: const InputDecoration(labelText: 'History Count'))),
            ]),
            const SizedBox(height: 12),
            Row(children: [
              Expanded(child: TextField(controller: lockCtrl, keyboardType: TextInputType.number, decoration: const InputDecoration(labelText: 'Lockout Fails'))),
              const SizedBox(width: 10),
              Expanded(child: TextField(controller: lockMinCtrl, keyboardType: TextInputType.number, decoration: const InputDecoration(labelText: 'Lockout Min'))),
            ]),
            const SizedBox(height: 12),
            Row(children: [
              Expanded(child: TextField(controller: idleCtrl, keyboardType: TextInputType.number, decoration: const InputDecoration(labelText: 'Session Idle (m)'))),
              const SizedBox(width: 10),
              Expanded(child: TextField(controller: maxHCtrl, keyboardType: TextInputType.number, decoration: const InputDecoration(labelText: 'Session Max (h)'))),
            ]),
            _footer(ctx, 'Save Policy', () {
              bloc.add(TenantPolicyUpdated(
                tenant.id,
                SecurityPolicy(
                  mfaRequired: mfaReq,
                  passwordMinLength: (int.tryParse(minLenCtrl.text) ?? 12).clamp(8, 128).toInt(),
                  passwordHistoryCount: (int.tryParse(histCtrl.text) ?? 5).clamp(0, 24).toInt(),
                  lockoutThreshold: (int.tryParse(lockCtrl.text) ?? 5).clamp(3, 20).toInt(),
                  lockoutMinutes: (int.tryParse(lockMinCtrl.text) ?? 15).clamp(1, 1440).toInt(),
                  sessionIdleMinutes: (int.tryParse(idleCtrl.text) ?? 30).clamp(5, 1440).toInt(),
                  sessionMaxHours: (int.tryParse(maxHCtrl.text) ?? 24).clamp(1, 720).toInt(),
                  allowedLoginMethods: methods.toList(),
                ),
              ));
              Navigator.of(ctx).pop();
            }),
          ],
        ),
      ),
    );
  }

  static void showNewDomain(BuildContext context) {
    final bloc = context.read<AuthBloc>();
    final st = bloc.state;
    final hostCtrl = TextEditingController();
    String tenantId = st.tenants.first.id;
    String domainType = 'custom';

    showAuthAdaptiveSheet<void>(
      context: context,
      title: 'Add Tenant Domain',
      subtitle: 'auth_schema.tenant_domains',
      icon: Icons.dns_rounded,
      bodyBuilder: (ctx) => StatefulBuilder(
        builder: (ctx, setState) => Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            DropdownButtonFormField<String>(
              initialValue: tenantId,
              decoration: const InputDecoration(labelText: 'Tenant'),
              items: st.tenants.map((t) => DropdownMenuItem(value: t.id, child: Text(t.name))).toList(),
              onChanged: (v) {
                if (v != null) setState(() => tenantId = v);
              },
            ),
            const SizedBox(height: 12),
            TextField(controller: hostCtrl, decoration: const InputDecoration(labelText: 'Hostname', hintText: 'sso.academy.edu')),
            const SizedBox(height: 12),
            DropdownButtonFormField<String>(
              initialValue: domainType,
              decoration: const InputDecoration(labelText: 'Domain Type'),
              items: const [
                DropdownMenuItem(value: 'custom', child: Text('custom (requires DNS TXT verify)')),
                DropdownMenuItem(value: 'platform', child: Text('platform (pre-verified)')),
              ],
              onChanged: (v) {
                if (v != null) setState(() => domainType = v);
              },
            ),
            _footer(ctx, 'Add Domain', () {
              if (hostCtrl.text.trim().isEmpty) return;
              bloc.add(DomainAdded(tenantId: tenantId, hostname: hostCtrl.text.trim(), domainType: domainType));
              Navigator.of(ctx).pop();
            }),
          ],
        ),
      ),
    );
  }

  static void showNewSso(BuildContext context) {
    final bloc = context.read<AuthBloc>();
    final st = bloc.state;
    final nameCtrl = TextEditingController();
    final issuerCtrl = TextEditingController(text: 'https://accounts.google.com');
    final domCtrl = TextEditingController(text: 'academy.edu');
    String tenantId = st.tenants.first.id;
    String protocol = 'oidc';

    showAuthAdaptiveSheet<void>(
      context: context,
      title: 'Add Upstream SSO Connection',
      subtitle: 'tenant_sso_connections',
      icon: Icons.hub_rounded,
      bodyBuilder: (ctx) => StatefulBuilder(
        builder: (ctx, setState) => Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            DropdownButtonFormField<String>(
              initialValue: tenantId,
              decoration: const InputDecoration(labelText: 'Tenant'),
              items: st.tenants.map((t) => DropdownMenuItem(value: t.id, child: Text(t.name))).toList(),
              onChanged: (v) {
                if (v != null) setState(() => tenantId = v);
              },
            ),
            const SizedBox(height: 12),
            TextField(controller: nameCtrl, decoration: const InputDecoration(labelText: 'Display Name', hintText: 'Google Workspace SSO')),
            const SizedBox(height: 12),
            DropdownButtonFormField<String>(
              initialValue: protocol,
              decoration: const InputDecoration(labelText: 'Protocol'),
              items: const [
                DropdownMenuItem(value: 'oidc', child: Text('OIDC (OpenID Connect)')),
                DropdownMenuItem(value: 'saml', child: Text('SAML 2.0')),
              ],
              onChanged: (v) {
                if (v != null) setState(() => protocol = v);
              },
            ),
            const SizedBox(height: 12),
            TextField(controller: issuerCtrl, decoration: const InputDecoration(labelText: 'Issuer / Entity ID')),
            const SizedBox(height: 12),
            TextField(controller: domCtrl, decoration: const InputDecoration(labelText: 'Home-Realm Email Domains (comma separated)')),
            _footer(ctx, 'Save Connection', () {
              if (nameCtrl.text.trim().isEmpty) return;
              bloc.add(SsoConnectionAdded(
                tenantId: tenantId,
                displayName: nameCtrl.text.trim(),
                protocol: protocol,
                issuer: issuerCtrl.text.trim(),
                emailDomains: domCtrl.text.split(',').map((e) => e.trim()).where((e) => e.isNotEmpty).toList(),
              ));
              Navigator.of(ctx).pop();
            }),
          ],
        ),
      ),
    );
  }

  static void showNewClient(BuildContext context) {
    final bloc = context.read<AuthBloc>();
    final st = bloc.state;
    final idCtrl = TextEditingController();
    final nameCtrl = TextEditingController();
    final redirCtrl = TextEditingController(text: 'com.keyline.auth:/oauth2redirect, http://127.0.0.1:43821/cb');
    final grantCtrl = TextEditingController(text: 'authorization_code, refresh_token');
    ClientProfile profile = ClientProfile.native;
    ClientKind kind = ClientKind.publicClient;
    String authMethod = 'none';
    bool pkce = true;
    String appId = st.activeAppId;
    String tenantId = '';
    String? err;

    showAuthAdaptiveSheet<void>(
      context: context,
      title: 'Create OAuth Client',
      subtitle: 'oauth_clients · fn_valid_redirect_uris',
      icon: Icons.vpn_key_rounded,
      desktopWidth: 520,
      bodyBuilder: (ctx) => StatefulBuilder(
        builder: (ctx, setState) => Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            if (err != null) _errorBanner(err!),
            Row(children: [
              Expanded(
                child: DropdownButtonFormField<ClientProfile>(
                  initialValue: profile,
                  decoration: const InputDecoration(labelText: 'Profile'),
                  items: const [
                    DropdownMenuItem(value: ClientProfile.native, child: Text('native (Flutter)')),
                    DropdownMenuItem(value: ClientProfile.web, child: Text('web (Browser)')),
                    DropdownMenuItem(value: ClientProfile.api, child: Text('api (M2M)')),
                  ],
                  onChanged: (p) {
                    if (p == null) return;
                    setState(() {
                      profile = p;
                      if (p == ClientProfile.native) {
                        kind = ClientKind.publicClient;
                        authMethod = 'none';
                        pkce = true;
                        redirCtrl.text = 'com.keyline.auth:/oauth2redirect, http://127.0.0.1:43821/cb';
                        grantCtrl.text = 'authorization_code, refresh_token';
                      } else if (p == ClientProfile.web) {
                        kind = ClientKind.confidential;
                        authMethod = 'client_secret_basic';
                        pkce = true;
                        redirCtrl.text = 'https://app.example.com/oauth/callback';
                        grantCtrl.text = 'authorization_code, refresh_token';
                      } else {
                        kind = ClientKind.confidential;
                        authMethod = 'client_secret_post';
                        pkce = false;
                        redirCtrl.text = '';
                        grantCtrl.text = 'client_credentials';
                      }
                    });
                  },
                ),
              ),
              const SizedBox(width: 10),
              Expanded(
                child: DropdownButtonFormField<ClientKind>(
                  initialValue: kind,
                  decoration: const InputDecoration(labelText: 'Kind'),
                  items: const [
                    DropdownMenuItem(value: ClientKind.publicClient, child: Text('public')),
                    DropdownMenuItem(value: ClientKind.confidential, child: Text('confidential')),
                  ],
                  onChanged: (v) {
                    if (v != null) setState(() => kind = v);
                  },
                ),
              ),
            ]),
            const SizedBox(height: 12),
            Row(children: [
              Expanded(child: TextField(controller: idCtrl, decoration: const InputDecoration(labelText: 'client_id', hintText: 'acme-mobile'))),
              const SizedBox(width: 10),
              Expanded(child: TextField(controller: nameCtrl, decoration: const InputDecoration(labelText: 'Display Name'))),
            ]),
            const SizedBox(height: 12),
            Row(children: [
              Expanded(
                child: DropdownButtonFormField<String>(
                  initialValue: appId,
                  decoration: const InputDecoration(labelText: 'Application'),
                  items: st.applications.map((a) => DropdownMenuItem(value: a.id, child: Text(a.name, overflow: TextOverflow.ellipsis))).toList(),
                  onChanged: (v) {
                    if (v != null) setState(() => appId = v);
                  },
                ),
              ),
              const SizedBox(width: 10),
              Expanded(
                child: DropdownButtonFormField<String>(
                  initialValue: tenantId,
                  decoration: const InputDecoration(labelText: 'Tenant Scope'),
                  items: [
                    const DropdownMenuItem(value: '', child: Text('Shared (all tenants)')),
                    ...st.tenants.map((t) => DropdownMenuItem(value: t.id, child: Text(t.name, overflow: TextOverflow.ellipsis))),
                  ],
                  onChanged: (v) {
                    if (v != null) setState(() => tenantId = v);
                  },
                ),
              ),
            ]),
            const SizedBox(height: 12),
            SwitchListTile(
              contentPadding: EdgeInsets.zero,
              title: const Text('Require PKCE (S256)'),
              value: pkce,
              onChanged: (v) => setState(() => pkce = v),
            ),
            TextField(controller: redirCtrl, decoration: const InputDecoration(labelText: 'Redirect URIs (comma separated; empty for api)')),
            const SizedBox(height: 12),
            TextField(controller: grantCtrl, decoration: const InputDecoration(labelText: 'Grant Types (comma separated)')),
            _footer(ctx, 'Validate & Create', () {
              final uris = redirCtrl.text.split(',').map((e) => e.trim()).where((e) => e.isNotEmpty).toList();
              final grants = grantCtrl.text.split(',').map((e) => e.trim()).where((e) => e.isNotEmpty).toList();
              if (!AuthRules.validRedirectUris(profile, uris)) {
                setState(() => err = 'Redirect URIs violate fn_valid_redirect_uris for ${profile.name} profile (no wildcards; API must be empty).');
                return;
              }
              if (idCtrl.text.trim().isEmpty || nameCtrl.text.trim().isEmpty) {
                setState(() => err = 'client_id and name are required.');
                return;
              }
              bloc.add(ClientCreated(
                clientId: idCtrl.text.trim(),
                name: nameCtrl.text.trim(),
                applicationId: appId,
                tenantId: tenantId.isEmpty ? null : tenantId,
                profile: profile,
                kind: kind,
                authMethod: authMethod,
                pkceRequired: pkce,
                redirectUris: uris,
                grantTypes: grants,
              ));
              Navigator.of(ctx).pop();
            }),
          ],
        ),
      ),
    );
  }

  static void showInspectClient(BuildContext context, OAuthClient initialClient) {
    final bloc = context.read<AuthBloc>();
    String selectedApi = bloc.state.apis.isNotEmpty ? bloc.state.apis.first.id : '';

    showAuthAdaptiveSheet<void>(
      context: context,
      title: initialClient.name,
      subtitle: 'client_id: ${initialClient.clientId}',
      icon: Icons.vpn_key_outlined,
      desktopWidth: 500,
      bodyBuilder: (ctx) => BlocBuilder<AuthBloc, AuthState>(
        bloc: bloc,
        builder: (ctx, st) {
          final c = st.clients.firstWhere((x) => x.clientId == initialClient.clientId, orElse: () => initialClient);
          return StatefulBuilder(
            builder: (ctx, setState) => Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Wrap(
                  spacing: 8,
                  runSpacing: 6,
                  children: [
                    AuthTagPill(label: c.profile.name.toUpperCase()),
                    AuthTagPill(label: c.kind.name),
                    AuthTagPill(label: c.authMethod),
                    if (c.pkceRequired) const AuthTagPill(label: 'PKCE S256', color: AuthPalette.ok),
                    StatusText(status: c.status, compact: true),
                  ],
                ),
                const SizedBox(height: 14),
                Text('Key ID: ${c.encryptionKeyId ?? "none (public client)"}', style: const TextStyle(fontFamily: 'monospace', fontSize: 12)),
                const Divider(height: 24),
                const Text('Redirect URIs', style: TextStyle(fontWeight: FontWeight.w700, fontSize: 12.5)),
                const SizedBox(height: 6),
                Text(
                  c.redirectUris.isEmpty ? 'None (API / M2M profile)' : c.redirectUris.join('\n'),
                  style: const TextStyle(fontFamily: 'monospace', fontSize: 11.8),
                ),
                const Divider(height: 24),
                Text('Linked Resource APIs (${c.linkedApiIds.length})', style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 12.5)),
                const SizedBox(height: 8),
                for (final aid in c.linkedApiIds)
                  Padding(
                    padding: const EdgeInsets.only(bottom: 6),
                    child: Row(
                      children: [
                        Icon(Icons.link, size: 15, color: Theme.of(ctx).colorScheme.primary),
                        const SizedBox(width: 6),
                        Expanded(child: Text(st.apiLabel(aid), style: const TextStyle(fontSize: 12.5))),
                      ],
                    ),
                  ),
                if (st.apis.isNotEmpty) ...[
                  const SizedBox(height: 14),
                  Row(
                    children: [
                      Expanded(
                        child: DropdownButtonFormField<String>(
                          initialValue: selectedApi,
                          decoration: const InputDecoration(labelText: 'Link Resource API'),
                          items: st.apis.map((a) => DropdownMenuItem(value: a.id, child: Text(a.name, overflow: TextOverflow.ellipsis))).toList(),
                          onChanged: (v) {
                            if (v != null) setState(() => selectedApi = v);
                          },
                        ),
                      ),
                      const SizedBox(width: 8),
                      FilledButton(
                        onPressed: () => bloc.add(ClientApiLinked(c.clientId, selectedApi)),
                        child: const Text('Link'),
                      ),
                    ],
                  ),
                ],
                const SizedBox(height: 20),
                Align(
                  alignment: Alignment.centerRight,
                  child: FilledButton(onPressed: () => Navigator.of(ctx).pop(), child: const Text('Done')),
                ),
              ],
            ),
          );
        },
      ),
    );
  }

  static void showNewApi(BuildContext context) {
    final bloc = context.read<AuthBloc>();
    final st = bloc.state;
    final nameCtrl = TextEditingController();
    final idCtrl = TextEditingController(text: 'https://api.example.com/v1');
    final audCtrl = TextEditingController();
    final ttlCtrl = TextEditingController(text: '600');
    final scopesCtrl = TextEditingController(text: 'read, write');
    String fmt = 'jwt';
    String appId = st.activeAppId;

    showAuthAdaptiveSheet<void>(
      context: context,
      title: 'Register Resource API',
      subtitle: 'resource_apis · api_scopes',
      icon: Icons.cloud_done_rounded,
      bodyBuilder: (ctx) => StatefulBuilder(
        builder: (ctx, setState) => Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            TextField(controller: nameCtrl, decoration: const InputDecoration(labelText: 'API Name')),
            const SizedBox(height: 12),
            TextField(controller: idCtrl, decoration: const InputDecoration(labelText: 'Resource Identifier')),
            const SizedBox(height: 12),
            Row(children: [
              Expanded(child: TextField(controller: audCtrl, decoration: const InputDecoration(labelText: 'Audience (aud)'))),
              const SizedBox(width: 10),
              Expanded(
                child: DropdownButtonFormField<String>(
                  initialValue: fmt,
                  decoration: const InputDecoration(labelText: 'Format'),
                  items: const [
                    DropdownMenuItem(value: 'jwt', child: Text('JWT')),
                    DropdownMenuItem(value: 'opaque', child: Text('Opaque')),
                  ],
                  onChanged: (v) {
                    if (v != null) setState(() => fmt = v);
                  },
                ),
              ),
            ]),
            const SizedBox(height: 12),
            DropdownButtonFormField<String>(
              initialValue: appId,
              decoration: const InputDecoration(labelText: 'Application'),
              items: st.applications.map((a) => DropdownMenuItem(value: a.id, child: Text(a.name))).toList(),
              onChanged: (v) {
                if (v != null) setState(() => appId = v);
              },
            ),
            const SizedBox(height: 12),
            Row(children: [
              Expanded(child: TextField(controller: ttlCtrl, keyboardType: TextInputType.number, decoration: const InputDecoration(labelText: 'TTL (sec)'))),
              const SizedBox(width: 10),
              Expanded(child: TextField(controller: scopesCtrl, decoration: const InputDecoration(labelText: 'Scopes (comma)'))),
            ]),
            _footer(ctx, 'Create API', () {
              if (nameCtrl.text.trim().isEmpty || audCtrl.text.trim().isEmpty) return;
              bloc.add(ApiCreated(
                applicationId: appId,
                name: nameCtrl.text.trim(),
                identifier: idCtrl.text.trim(),
                audience: audCtrl.text.trim(),
                tokenFormat: fmt,
                ttlSeconds: int.tryParse(ttlCtrl.text) ?? 600,
                scopes: scopesCtrl.text.split(',').map((e) => e.trim()).where((e) => e.isNotEmpty).toList(),
              ));
              Navigator.of(ctx).pop();
            }),
          ],
        ),
      ),
    );
  }

  static void showAddScope(BuildContext context, ResourceApi api) {
    final bloc = context.read<AuthBloc>();
    final ctrl = TextEditingController();
    showAuthAdaptiveSheet<void>(
      context: context,
      title: 'Add Scope · ${api.name}',
      subtitle: 'api_scopes',
      icon: Icons.checklist_rounded,
      bodyBuilder: (ctx) => Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          TextField(controller: ctrl, decoration: const InputDecoration(labelText: 'Scope Code', hintText: 'invoices:write')),
          _footer(ctx, 'Add Scope', () {
            final s = ctrl.text.trim();
            if (s.isNotEmpty) bloc.add(ApiScopeAdded(api.id, s));
            Navigator.of(ctx).pop();
          }),
        ],
      ),
    );
  }

  static void showNewUser(BuildContext context) {
    final bloc = context.read<AuthBloc>();
    final st = bloc.state;
    final nameCtrl = TextEditingController();
    final emailCtrl = TextEditingController();
    String tenantId = '';
    bool mfa = false;

    showAuthAdaptiveSheet<void>(
      context: context,
      title: 'Create Global Identity',
      subtitle: 'auth_schema.users',
      icon: Icons.person_add_rounded,
      bodyBuilder: (ctx) => StatefulBuilder(
        builder: (ctx, setState) => Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            TextField(controller: nameCtrl, decoration: const InputDecoration(labelText: 'Display Name')),
            const SizedBox(height: 12),
            TextField(controller: emailCtrl, decoration: const InputDecoration(labelText: 'Normalized Email')),
            const SizedBox(height: 12),
            DropdownButtonFormField<String>(
              initialValue: tenantId,
              decoration: const InputDecoration(labelText: 'Initial Tenant Membership'),
              items: [
                const DropdownMenuItem(value: '', child: Text('None (global identity only)')),
                ...st.tenants.map((t) => DropdownMenuItem(value: t.id, child: Text(t.name))),
              ],
              onChanged: (v) {
                if (v != null) setState(() => tenantId = v);
              },
            ),
            SwitchListTile(
              contentPadding: EdgeInsets.zero,
              title: const Text('Pre-enroll TOTP MFA Factor'),
              value: mfa,
              onChanged: (v) => setState(() => mfa = v),
            ),
            _footer(ctx, 'Create User', () {
              if (nameCtrl.text.trim().isEmpty || emailCtrl.text.trim().isEmpty) return;
              bloc.add(UserCreated(
                displayName: nameCtrl.text.trim(),
                email: emailCtrl.text.trim().toLowerCase(),
                initialTenantId: tenantId.isEmpty ? null : tenantId,
                enrollMfa: mfa,
              ));
              Navigator.of(ctx).pop();
            }),
          ],
        ),
      ),
    );
  }

  static void showAddMembership(BuildContext context) {
    final bloc = context.read<AuthBloc>();
    final st = bloc.state;
    final activeUsers = st.users.where((u) => u.status != 'deleted').toList();
    String userId = activeUsers.isNotEmpty ? activeUsers.first.id : '';
    String tenantId = st.tenants.isNotEmpty ? st.tenants.first.id : '';
    bool isDefault = false;

    showAuthAdaptiveSheet<void>(
      context: context,
      title: 'Assign Tenant Membership',
      subtitle: 'tenant_memberships',
      icon: Icons.badge_rounded,
      bodyBuilder: (ctx) => StatefulBuilder(
        builder: (ctx, setState) => Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            DropdownButtonFormField<String>(
              initialValue: userId,
              decoration: const InputDecoration(labelText: 'User'),
              items: activeUsers.map((u) => DropdownMenuItem(value: u.id, child: Text(u.displayName))).toList(),
              onChanged: (v) {
                if (v != null) setState(() => userId = v);
              },
            ),
            const SizedBox(height: 12),
            DropdownButtonFormField<String>(
              initialValue: tenantId,
              decoration: const InputDecoration(labelText: 'Tenant'),
              items: st.tenants.map((t) => DropdownMenuItem(value: t.id, child: Text(t.name))).toList(),
              onChanged: (v) {
                if (v != null) setState(() => tenantId = v);
              },
            ),
            SwitchListTile(
              contentPadding: EdgeInsets.zero,
              title: const Text('Set as default workspace'),
              value: isDefault,
              onChanged: (v) => setState(() => isDefault = v),
            ),
            _footer(ctx, 'Assign Membership', () {
              if (userId.isEmpty || tenantId.isEmpty) return;
              bloc.add(MembershipAdded(userId: userId, tenantId: tenantId, isDefault: isDefault));
              Navigator.of(ctx).pop();
            }),
          ],
        ),
      ),
    );
  }

  static void showEnrollMfa(BuildContext context) {
    final bloc = context.read<AuthBloc>();
    final st = bloc.state;
    final activeUsers = st.users.where((u) => u.status != 'deleted').toList();
    String userId = activeUsers.isNotEmpty ? activeUsers.first.id : '';
    String factorType = 'totp';
    final labelCtrl = TextEditingController(text: '1Password Authenticator');

    showAuthAdaptiveSheet<void>(
      context: context,
      title: 'Enroll MFA Factor',
      subtitle: 'user_mfa_factors',
      icon: Icons.fingerprint_rounded,
      bodyBuilder: (ctx) => StatefulBuilder(
        builder: (ctx, setState) => Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            DropdownButtonFormField<String>(
              initialValue: userId,
              decoration: const InputDecoration(labelText: 'User'),
              items: activeUsers.map((u) => DropdownMenuItem(value: u.id, child: Text(u.displayName))).toList(),
              onChanged: (v) {
                if (v != null) setState(() => userId = v);
              },
            ),
            const SizedBox(height: 12),
            DropdownButtonFormField<String>(
              initialValue: factorType,
              decoration: const InputDecoration(labelText: 'Factor Type'),
              items: const [
                DropdownMenuItem(value: 'totp', child: Text('TOTP Authenticator App')),
                DropdownMenuItem(value: 'passkey', child: Text('WebAuthn / Passkey')),
                DropdownMenuItem(value: 'recovery_codes', child: Text('Single-Use Recovery Codes')),
              ],
              onChanged: (v) {
                if (v != null) setState(() => factorType = v);
              },
            ),
            const SizedBox(height: 12),
            TextField(controller: labelCtrl, decoration: const InputDecoration(labelText: 'Device / Factor Label')),
            _footer(ctx, 'Enroll Factor', () {
              if (labelCtrl.text.trim().isEmpty) return;
              bloc.add(MfaFactorEnrolled(userId: userId, factorType: factorType, label: labelCtrl.text.trim()));
              Navigator.of(ctx).pop();
            }),
          ],
        ),
      ),
    );
  }

  static void showRotateEncryptionKey(BuildContext context) {
    final bloc = context.read<AuthBloc>();
    final idCtrl = TextEditingController(text: 'kms-2027-q1');
    final refCtrl = TextEditingController(text: 'kms:arn:aws:kms:us-west-2:auth-key-2027q1');
    showAuthAdaptiveSheet<void>(
      context: context,
      title: 'Rotate Encryption Key',
      subtitle: 'encryption_keys (AES-256-GCM)',
      icon: Icons.enhanced_encryption_rounded,
      bodyBuilder: (ctx) => Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          TextField(controller: idCtrl, decoration: const InputDecoration(labelText: 'New key_id')),
          const SizedBox(height: 12),
          TextField(controller: refCtrl, decoration: const InputDecoration(labelText: 'KMS / Vault Reference')),
          _footer(ctx, 'Rotate Key', () {
            if (idCtrl.text.trim().isEmpty) return;
            bloc.add(EncryptionKeyRotated(idCtrl.text.trim(), refCtrl.text.trim()));
            Navigator.of(ctx).pop();
          }),
        ],
      ),
    );
  }

  static void showGrantOperator(BuildContext context) {
    final bloc = context.read<AuthBloc>();
    final st = bloc.state;
    final activeUsers = st.users.where((u) => u.status == 'active').toList();
    String userId = activeUsers.isNotEmpty ? activeUsers.first.id : '';
    String roleCode = 'platform_tenant_operator';
    final reasonCtrl = TextEditingController(text: 'On-call tenant support');

    showAuthAdaptiveSheet<void>(
      context: context,
      title: 'Grant Platform Operator Role',
      subtitle: 'platform_user_roles',
      icon: Icons.admin_panel_settings_rounded,
      bodyBuilder: (ctx) => StatefulBuilder(
        builder: (ctx, setState) => Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            DropdownButtonFormField<String>(
              initialValue: userId,
              decoration: const InputDecoration(labelText: 'User'),
              items: activeUsers.map((u) => DropdownMenuItem(value: u.id, child: Text(u.displayName))).toList(),
              onChanged: (v) {
                if (v != null) setState(() => userId = v);
              },
            ),
            const SizedBox(height: 12),
            DropdownButtonFormField<String>(
              initialValue: roleCode,
              decoration: const InputDecoration(labelText: 'Role Code'),
              items: const [
                DropdownMenuItem(value: 'platform_super_admin', child: Text('platform_super_admin (11 perms)')),
                DropdownMenuItem(value: 'platform_tenant_operator', child: Text('platform_tenant_operator (6 perms)')),
              ],
              onChanged: (v) {
                if (v != null) setState(() => roleCode = v);
              },
            ),
            const SizedBox(height: 12),
            TextField(controller: reasonCtrl, decoration: const InputDecoration(labelText: 'Grant Reason')),
            _footer(ctx, 'Grant Role', () {
              bloc.add(OperatorRoleGranted(userId: userId, roleCode: roleCode, reason: reasonCtrl.text.trim()));
              Navigator.of(ctx).pop();
            }),
          ],
        ),
      ),
    );
  }

  static void showNewWorkflow(BuildContext context) {
    final bloc = context.read<AuthBloc>();
    final nameCtrl = TextEditingController();
    final descCtrl = TextEditingController();
    String entity = 'auth_sessions';
    String eventName = 'beforeCreate';

    showAuthAdaptiveSheet<void>(
      context: context,
      title: 'Create Automation Workflow',
      subtitle: 'auth_schema · policy trigger graph',
      icon: Icons.account_tree_rounded,
      bodyBuilder: (ctx) => StatefulBuilder(
        builder: (ctx, setState) => Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            TextField(controller: nameCtrl, decoration: const InputDecoration(labelText: 'Workflow Name')),
            const SizedBox(height: 12),
            TextField(controller: descCtrl, maxLines: 2, decoration: const InputDecoration(labelText: 'Description')),
            const SizedBox(height: 12),
            DropdownButtonFormField<String>(
              initialValue: entity,
              decoration: const InputDecoration(labelText: 'Target Auth Entity'),
              items: const ['auth_sessions', 'login_attempts', 'tenants', 'oauth_clients', 'encryption_keys', 'users', 'tenant_memberships']
                  .map((e) => DropdownMenuItem(value: e, child: Text(e)))
                  .toList(),
              onChanged: (v) {
                if (v != null) setState(() => entity = v);
              },
            ),
            const SizedBox(height: 12),
            DropdownButtonFormField<String>(
              initialValue: eventName,
              decoration: const InputDecoration(labelText: 'CRUD / Auth Event'),
              items: const ['beforeCreate', 'afterCreate', 'beforeUpdate', 'afterUpdate', 'beforeDelete', 'afterDelete']
                  .map((e) => DropdownMenuItem(value: e, child: Text(e)))
                  .toList(),
              onChanged: (v) {
                if (v != null) setState(() => eventName = v);
              },
            ),
            _footer(ctx, 'Create Workflow', () {
              if (nameCtrl.text.trim().isEmpty) return;
              bloc.add(WorkflowCreated(
                name: nameCtrl.text.trim(),
                description: descCtrl.text.trim(),
                entity: entity,
                eventName: eventName,
              ));
              Navigator.of(ctx).pop();
            }),
          ],
        ),
      ),
    );
  }
}
