import 'package:flutter/material.dart';
import '../domain/auth_rules.dart';
import '../models/auth_models.dart';
import '../state/auth_controller.dart';
import '../theme/auth_theme.dart';
import 'status_text.dart';

class AuthDialogs {
  const AuthDialogs._();

  static void showNewApplication(BuildContext context, AuthController ctrl) {
    final codeCtrl = TextEditingController();
    final nameCtrl = TextEditingController();
    final domCtrl = TextEditingController();
    final descCtrl = TextEditingController();
    ApplicationKind kind = ApplicationKind.tenant;

    showDialog<void>(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setState) => AlertDialog(
          title: const Text('Register Application'),
          content: SizedBox(
            width: 440,
            child: SingleChildScrollView(
              child: Column(
                mainAxisSize: MainAxisSize.min,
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
                ],
              ),
            ),
          ),
          actions: [
            TextButton(onPressed: () => Navigator.of(ctx).pop(), child: const Text('Cancel')),
            FilledButton(
              onPressed: () {
                if (codeCtrl.text.trim().isEmpty || nameCtrl.text.trim().isEmpty) return;
                ctrl.createApplication(
                  code: codeCtrl.text.trim(),
                  name: nameCtrl.text.trim(),
                  kind: kind,
                  baseDomain: domCtrl.text.trim().isEmpty ? null : domCtrl.text.trim(),
                  description: descCtrl.text.trim(),
                );
                Navigator.of(ctx).pop();
              },
              child: const Text('Create Application'),
            ),
          ],
        ),
      ),
    );
  }

  static void showNewTenant(BuildContext context, AuthController ctrl) {
    final nameCtrl = TextEditingController();
    final codeCtrl = TextEditingController();
    final slugCtrl = TextEditingController();
    String appId = ctrl.applications.firstWhere((a) => a.kind == ApplicationKind.tenant, orElse: () => ctrl.applications.first).id;
    String? err;

    showDialog<void>(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setState) => AlertDialog(
          title: const Text('Create Tenant Workspace'),
          content: SizedBox(
            width: 440,
            child: SingleChildScrollView(
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  if (err != null)
                    Container(
                      margin: const EdgeInsets.only(bottom: 12),
                      padding: const EdgeInsets.all(10),
                      decoration: BoxDecoration(
                        color: AuthPalette.rose.withValues(alpha: 0.12),
                        borderRadius: BorderRadius.circular(8),
                        border: Border.all(color: AuthPalette.rose.withValues(alpha: 0.4)),
                      ),
                      child: Text(err!, style: const TextStyle(fontSize: 12, color: AuthPalette.rose)),
                    ),
                  DropdownButtonFormField<String>(
                    initialValue: appId,
                    decoration: const InputDecoration(labelText: 'Parent Application'),
                    items: ctrl.applications.map((a) => DropdownMenuItem(value: a.id, child: Text('${a.name} [${a.kind.name}]'))).toList(),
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
                ],
              ),
            ),
          ),
          actions: [
            TextButton(onPressed: () => Navigator.of(ctx).pop(), child: const Text('Cancel')),
            FilledButton(
              onPressed: () {
                final res = ctrl.createTenant(
                  applicationId: appId,
                  name: nameCtrl.text.trim(),
                  code: codeCtrl.text.trim(),
                  slug: slugCtrl.text.trim(),
                );
                if (res != null) {
                  setState(() => err = res);
                } else {
                  Navigator.of(ctx).pop();
                }
              },
              child: const Text('Create Tenant'),
            ),
          ],
        ),
      ),
    );
  }

  static void showEditTenantPolicy(BuildContext context, AuthController ctrl, AuthTenant tenant) {
    final p = ctrl.policyForTenant(tenant.id);
    bool mfaReq = p.mfaRequired;
    final minLenCtrl = TextEditingController(text: '${p.passwordMinLength}');
    final histCtrl = TextEditingController(text: '${p.passwordHistoryCount}');
    final lockCtrl = TextEditingController(text: '${p.lockoutThreshold}');
    final lockMinCtrl = TextEditingController(text: '${p.lockoutMinutes}');
    final idleCtrl = TextEditingController(text: '${p.sessionIdleMinutes}');
    final maxHCtrl = TextEditingController(text: '${p.sessionMaxHours}');
    final methods = Set<String>.from(p.allowedLoginMethods);

    showDialog<void>(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setState) => AlertDialog(
          title: Text('Security Policy · ${tenant.name}'),
          content: SizedBox(
            width: 460,
            child: SingleChildScrollView(
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.start,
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
                ],
              ),
            ),
          ),
          actions: [
            TextButton(onPressed: () => Navigator.of(ctx).pop(), child: const Text('Cancel')),
            FilledButton(
              onPressed: () {
                ctrl.updateTenantPolicy(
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
                );
                Navigator.of(ctx).pop();
              },
              child: const Text('Save Policy'),
            ),
          ],
        ),
      ),
    );
  }

  static void showNewDomain(BuildContext context, AuthController ctrl) {
    final hostCtrl = TextEditingController();
    String tenantId = ctrl.tenants.first.id;
    String domainType = 'custom';

    showDialog<void>(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setState) => AlertDialog(
          title: const Text('Add Tenant Domain'),
          content: SizedBox(
            width: 420,
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                DropdownButtonFormField<String>(
                  initialValue: tenantId,
                  decoration: const InputDecoration(labelText: 'Tenant'),
                  items: ctrl.tenants.map((t) => DropdownMenuItem(value: t.id, child: Text(t.name))).toList(),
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
              ],
            ),
          ),
          actions: [
            TextButton(onPressed: () => Navigator.of(ctx).pop(), child: const Text('Cancel')),
            FilledButton(
              onPressed: () {
                if (hostCtrl.text.trim().isEmpty) return;
                ctrl.addDomain(tenantId: tenantId, hostname: hostCtrl.text.trim(), domainType: domainType);
                Navigator.of(ctx).pop();
              },
              child: const Text('Add Domain'),
            ),
          ],
        ),
      ),
    );
  }

  static void showNewSso(BuildContext context, AuthController ctrl) {
    final nameCtrl = TextEditingController();
    final issuerCtrl = TextEditingController(text: 'https://accounts.google.com');
    final domCtrl = TextEditingController(text: 'academy.edu');
    String tenantId = ctrl.tenants.first.id;
    String protocol = 'oidc';

    showDialog<void>(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setState) => AlertDialog(
          title: const Text('Add Upstream SSO Connection'),
          content: SizedBox(
            width: 440,
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                DropdownButtonFormField<String>(
                  initialValue: tenantId,
                  decoration: const InputDecoration(labelText: 'Tenant'),
                  items: ctrl.tenants.map((t) => DropdownMenuItem(value: t.id, child: Text(t.name))).toList(),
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
              ],
            ),
          ),
          actions: [
            TextButton(onPressed: () => Navigator.of(ctx).pop(), child: const Text('Cancel')),
            FilledButton(
              onPressed: () {
                if (nameCtrl.text.trim().isEmpty) return;
                ctrl.addSsoConnection(
                  tenantId: tenantId,
                  displayName: nameCtrl.text.trim(),
                  protocol: protocol,
                  issuer: issuerCtrl.text.trim(),
                  emailDomains: domCtrl.text.split(',').map((e) => e.trim()).where((e) => e.isNotEmpty).toList(),
                );
                Navigator.of(ctx).pop();
              },
              child: const Text('Save Connection'),
            ),
          ],
        ),
      ),
    );
  }

  static void showNewClient(BuildContext context, AuthController ctrl) {
    final idCtrl = TextEditingController();
    final nameCtrl = TextEditingController();
    final redirCtrl = TextEditingController(text: 'com.keyline.auth:/oauth2redirect, http://127.0.0.1:43821/cb');
    final grantCtrl = TextEditingController(text: 'authorization_code, refresh_token');
    ClientProfile profile = ClientProfile.native;
    ClientKind kind = ClientKind.publicClient;
    String authMethod = 'none';
    bool pkce = true;
    String appId = ctrl.activeAppId;
    String tenantId = '';
    String? err;

    showDialog<void>(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setState) => AlertDialog(
          title: const Text('Create OAuth Client'),
          content: SizedBox(
            width: 480,
            child: SingleChildScrollView(
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  if (err != null)
                    Container(
                      margin: const EdgeInsets.only(bottom: 12),
                      padding: const EdgeInsets.all(10),
                      decoration: BoxDecoration(
                        color: AuthPalette.rose.withValues(alpha: 0.12),
                        borderRadius: BorderRadius.circular(8),
                        border: Border.all(color: AuthPalette.rose.withValues(alpha: 0.4)),
                      ),
                      child: Text(err!, style: const TextStyle(fontSize: 12, color: AuthPalette.rose)),
                    ),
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
                        items: ctrl.applications.map((a) => DropdownMenuItem(value: a.id, child: Text(a.name, overflow: TextOverflow.ellipsis))).toList(),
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
                          ...ctrl.tenants.map((t) => DropdownMenuItem(value: t.id, child: Text(t.name, overflow: TextOverflow.ellipsis))),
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
                ],
              ),
            ),
          ),
          actions: [
            TextButton(onPressed: () => Navigator.of(ctx).pop(), child: const Text('Cancel')),
            FilledButton(
              onPressed: () {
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
                ctrl.createClient(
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
                );
                Navigator.of(ctx).pop();
              },
              child: const Text('Validate & Create'),
            ),
          ],
        ),
      ),
    );
  }

  static void showInspectClient(BuildContext context, AuthController ctrl, OAuthClient c) {
    String selectedApi = ctrl.apis.isNotEmpty ? ctrl.apis.first.id : '';
    showDialog<void>(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setState) => AlertDialog(
          title: Row(
            children: [
              const Icon(Icons.vpn_key_outlined, color: AuthPalette.sky),
              const SizedBox(width: 10),
              Expanded(child: Text(c.name)),
              StatusText(status: c.status, compact: true),
            ],
          ),
          content: SizedBox(
            width: 480,
            child: SingleChildScrollView(
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text('client_id: ${c.clientId}', style: const TextStyle(fontFamily: 'monospace', fontSize: 12.5, fontWeight: FontWeight.w700)),
                  const SizedBox(height: 6),
                  Text('Profile: ${c.profile.name.toUpperCase()} · Kind: ${c.kind.name} · Auth: ${c.authMethod}'),
                  Text('PKCE Required: ${c.pkceRequired} · Key ID: ${c.encryptionKeyId ?? "none"}'),
                  const Divider(height: 20),
                  const Text('Redirect URIs', style: TextStyle(fontWeight: FontWeight.w700, fontSize: 12.5)),
                  const SizedBox(height: 4),
                  Text(c.redirectUris.isEmpty ? 'None (API / M2M profile)' : c.redirectUris.join('\n'), style: const TextStyle(fontFamily: 'monospace', fontSize: 11.5)),
                  const Divider(height: 20),
                  Text('Linked Resource APIs (${c.linkedApiIds.length})', style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 12.5)),
                  const SizedBox(height: 6),
                  for (final aid in c.linkedApiIds)
                    Padding(
                      padding: const EdgeInsets.only(bottom: 4),
                      child: Row(
                        children: [
                          const Icon(Icons.link, size: 15, color: AuthPalette.teal),
                          const SizedBox(width: 6),
                          Expanded(child: Text(ctrl.apiLabel(aid), style: const TextStyle(fontSize: 12))),
                        ],
                      ),
                    ),
                  if (ctrl.apis.isNotEmpty) ...[
                    const SizedBox(height: 10),
                    Row(
                      children: [
                        Expanded(
                          child: DropdownButtonFormField<String>(
                            initialValue: selectedApi,
                            decoration: const InputDecoration(labelText: 'Link Resource API'),
                            items: ctrl.apis.map((a) => DropdownMenuItem(value: a.id, child: Text(a.name, overflow: TextOverflow.ellipsis))).toList(),
                            onChanged: (v) {
                              if (v != null) setState(() => selectedApi = v);
                            },
                          ),
                        ),
                        const SizedBox(width: 8),
                        FilledButton(
                          onPressed: () {
                            ctrl.linkClientApi(c.clientId, selectedApi);
                            setState(() {});
                          },
                          child: const Text('Link'),
                        ),
                      ],
                    ),
                  ],
                ],
              ),
            ),
          ),
          actions: [
            FilledButton(onPressed: () => Navigator.of(ctx).pop(), child: const Text('Done')),
          ],
        ),
      ),
    );
  }

  static void showNewApi(BuildContext context, AuthController ctrl) {
    final nameCtrl = TextEditingController();
    final idCtrl = TextEditingController(text: 'https://api.example.com/v1');
    final audCtrl = TextEditingController();
    final ttlCtrl = TextEditingController(text: '600');
    final scopesCtrl = TextEditingController(text: 'read, write');
    String fmt = 'jwt';
    String appId = ctrl.activeAppId;

    showDialog<void>(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setState) => AlertDialog(
          title: const Text('Register Resource API'),
          content: SizedBox(
            width: 440,
            child: SingleChildScrollView(
              child: Column(
                mainAxisSize: MainAxisSize.min,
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
                    items: ctrl.applications.map((a) => DropdownMenuItem(value: a.id, child: Text(a.name))).toList(),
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
                ],
              ),
            ),
          ),
          actions: [
            TextButton(onPressed: () => Navigator.of(ctx).pop(), child: const Text('Cancel')),
            FilledButton(
              onPressed: () {
                if (nameCtrl.text.trim().isEmpty || audCtrl.text.trim().isEmpty) return;
                ctrl.createApi(
                  applicationId: appId,
                  name: nameCtrl.text.trim(),
                  identifier: idCtrl.text.trim(),
                  audience: audCtrl.text.trim(),
                  tokenFormat: fmt,
                  ttlSeconds: int.tryParse(ttlCtrl.text) ?? 600,
                  scopes: scopesCtrl.text.split(',').map((e) => e.trim()).where((e) => e.isNotEmpty).toList(),
                );
                Navigator.of(ctx).pop();
              },
              child: const Text('Create API'),
            ),
          ],
        ),
      ),
    );
  }

  static void showNewUser(BuildContext context, AuthController ctrl) {
    final nameCtrl = TextEditingController();
    final emailCtrl = TextEditingController();
    String tenantId = '';
    bool mfa = false;

    showDialog<void>(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setState) => AlertDialog(
          title: const Text('Create Global Identity'),
          content: SizedBox(
            width: 440,
            child: Column(
              mainAxisSize: MainAxisSize.min,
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
                    ...ctrl.tenants.map((t) => DropdownMenuItem(value: t.id, child: Text(t.name))),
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
              ],
            ),
          ),
          actions: [
            TextButton(onPressed: () => Navigator.of(ctx).pop(), child: const Text('Cancel')),
            FilledButton(
              onPressed: () {
                if (nameCtrl.text.trim().isEmpty || emailCtrl.text.trim().isEmpty) return;
                ctrl.createUser(
                  displayName: nameCtrl.text.trim(),
                  email: emailCtrl.text.trim().toLowerCase(),
                  initialTenantId: tenantId.isEmpty ? null : tenantId,
                  enrollMfa: mfa,
                );
                Navigator.of(ctx).pop();
              },
              child: const Text('Create User'),
            ),
          ],
        ),
      ),
    );
  }

  static void showAddMembership(BuildContext context, AuthController ctrl) {
    final activeUsers = ctrl.users.where((u) => u.status != 'deleted').toList();
    String userId = activeUsers.isNotEmpty ? activeUsers.first.id : '';
    String tenantId = ctrl.tenants.isNotEmpty ? ctrl.tenants.first.id : '';
    bool isDefault = false;

    showDialog<void>(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setState) => AlertDialog(
          title: const Text('Assign Tenant Membership'),
          content: SizedBox(
            width: 420,
            child: Column(
              mainAxisSize: MainAxisSize.min,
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
                  items: ctrl.tenants.map((t) => DropdownMenuItem(value: t.id, child: Text(t.name))).toList(),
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
              ],
            ),
          ),
          actions: [
            TextButton(onPressed: () => Navigator.of(ctx).pop(), child: const Text('Cancel')),
            FilledButton(
              onPressed: () {
                if (userId.isEmpty || tenantId.isEmpty) return;
                ctrl.addMembership(userId: userId, tenantId: tenantId, isDefault: isDefault);
                Navigator.of(ctx).pop();
              },
              child: const Text('Assign'),
            ),
          ],
        ),
      ),
    );
  }

  static void showEnrollMfa(BuildContext context, AuthController ctrl) {
    final activeUsers = ctrl.users.where((u) => u.status != 'deleted').toList();
    String userId = activeUsers.isNotEmpty ? activeUsers.first.id : '';
    String factorType = 'totp';
    final labelCtrl = TextEditingController(text: '1Password Authenticator');

    showDialog<void>(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setState) => AlertDialog(
          title: const Text('Enroll MFA Factor'),
          content: SizedBox(
            width: 420,
            child: Column(
              mainAxisSize: MainAxisSize.min,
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
              ],
            ),
          ),
          actions: [
            TextButton(onPressed: () => Navigator.of(ctx).pop(), child: const Text('Cancel')),
            FilledButton(
              onPressed: () {
                ctrl.enrollMfaFactor(userId: userId, factorType: factorType, label: labelCtrl.text.trim());
                Navigator.of(ctx).pop();
              },
              child: const Text('Enroll Factor'),
            ),
          ],
        ),
      ),
    );
  }

  static void showRotateEncryptionKey(BuildContext context, AuthController ctrl) {
    final idCtrl = TextEditingController(text: 'kms-2027-q1');
    final refCtrl = TextEditingController(text: 'kms:arn:aws:kms:us-west-2:auth-key-2027q1');
    showDialog<void>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Rotate Encryption Key'),
        content: SizedBox(
          width: 440,
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              TextField(controller: idCtrl, decoration: const InputDecoration(labelText: 'New key_id')),
              const SizedBox(height: 12),
              TextField(controller: refCtrl, decoration: const InputDecoration(labelText: 'KMS / Vault Reference')),
            ],
          ),
        ),
        actions: [
          TextButton(onPressed: () => Navigator.of(ctx).pop(), child: const Text('Cancel')),
          FilledButton(
            onPressed: () {
              if (idCtrl.text.trim().isEmpty) return;
              ctrl.rotateEncryptionKey(idCtrl.text.trim(), refCtrl.text.trim());
              Navigator.of(ctx).pop();
            },
            child: const Text('Rotate Key'),
          ),
        ],
      ),
    );
  }

  static void showGrantOperator(BuildContext context, AuthController ctrl) {
    final activeUsers = ctrl.users.where((u) => u.status == 'active').toList();
    String userId = activeUsers.isNotEmpty ? activeUsers.first.id : '';
    String roleCode = 'platform_tenant_operator';
    final reasonCtrl = TextEditingController(text: 'On-call tenant support');

    showDialog<void>(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setState) => AlertDialog(
          title: const Text('Grant Platform Operator Role'),
          content: SizedBox(
            width: 420,
            child: Column(
              mainAxisSize: MainAxisSize.min,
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
              ],
            ),
          ),
          actions: [
            TextButton(onPressed: () => Navigator.of(ctx).pop(), child: const Text('Cancel')),
            FilledButton(
              onPressed: () {
                ctrl.grantOperatorRole(userId: userId, roleCode: roleCode, reason: reasonCtrl.text.trim());
                Navigator.of(ctx).pop();
              },
              child: const Text('Grant Role'),
            ),
          ],
        ),
      ),
    );
  }
}
