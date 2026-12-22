import 'package:flutter/material.dart';
import '../domain/auth_rules.dart';
import '../models/auth_models.dart';

class AuthController extends ChangeNotifier {
  AuthController() {
    _seed();
  }

  ThemeMode themeMode = ThemeMode.dark;
  String activeRoute = '/overview';
  String activeAppId = 'app-school';

  final List<AuthApplication> applications = [];
  final List<AuthTenant> tenants = [];
  final List<TenantDomain> domains = [];
  final List<TenantSsoConnection> ssoConnections = [];
  final Map<String, SecurityPolicy> tenantPolicies = {};
  final List<OAuthClient> clients = [];
  final List<ResourceApi> apis = [];
  late OidcConfig oidcConfig;
  final List<AuthUser> users = [];
  final List<UserCredential> credentials = [];
  final List<UserMfaFactor> mfaFactors = [];
  final List<TenantMembership> memberships = [];
  final List<PlatformOperatorRole> operatorRoles = [];
  final List<AuthSessionRecord> sessions = [];
  final List<LoginAttemptRecord> loginAttempts = [];
  final List<EncryptionKeyEntry> encryptionKeys = [];
  final List<SigningKeyEntry> signingKeys = [];
  final List<SecurityEventLog> securityEvents = [];
  final List<OutboxEventLog> outboxEvents = [];
  final List<AuthWorkflow> workflows = [];
  final List<WorkflowRunResult> workflowRuns = [];

  SecurityPolicy platformPolicy = const SecurityPolicy(
    mfaRequired: true,
    passwordMinLength: 14,
    passwordHistoryCount: 12,
    lockoutThreshold: 4,
    lockoutMinutes: 30,
    passwordMaxAgeDays: 90,
    sessionIdleMinutes: 20,
    sessionMaxHours: 12,
  );

  int _seq = 100;
  String _nextId(String prefix) => '$prefix-${_seq++}';
  String _stamp() {
    final now = DateTime.now();
    return '${now.hour.toString().padLeft(2, "0")}:${now.minute.toString().padLeft(2, "0")}:${now.second.toString().padLeft(2, "0")}';
  }

  AuthApplication get activeApp => applications.firstWhere((a) => a.id == activeAppId, orElse: () => applications.first);

  List<ReencryptionBacklogItem> get reencryptionBacklog => AuthRules.computeReencryptionBacklog(
        keys: encryptionKeys,
        ssoConnections: ssoConnections,
        clients: clients,
        signingKeys: signingKeys,
      );

  void toggleTheme() {
    themeMode = themeMode == ThemeMode.dark ? ThemeMode.light : ThemeMode.dark;
    notifyListeners();
  }

  void setRoute(String route) {
    activeRoute = route;
    notifyListeners();
  }

  void setActiveApp(String appId) {
    activeAppId = appId;
    notifyListeners();
  }

  void resetDemo() {
    applications.clear();
    tenants.clear();
    domains.clear();
    ssoConnections.clear();
    tenantPolicies.clear();
    clients.clear();
    apis.clear();
    users.clear();
    credentials.clear();
    mfaFactors.clear();
    memberships.clear();
    operatorRoles.clear();
    sessions.clear();
    loginAttempts.clear();
    encryptionKeys.clear();
    signingKeys.clear();
    securityEvents.clear();
    outboxEvents.clear();
    workflows.clear();
    workflowRuns.clear();
    _seed();
    activeAppId = applications.first.id;
    notifyListeners();
  }

  void _logEvent(String type, String user, String details) {
    securityEvents.insert(0, SecurityEventLog(eventType: type, userLabel: user, details: details, occurredAt: _stamp()));
  }

  void _seed() {
    applications.addAll([
      AuthApplication(
        id: 'app-school',
        code: 'school_saas',
        name: 'CampusGrid School SaaS',
        kind: ApplicationKind.tenant,
        baseDomain: 'campusgrid.app',
        description: 'Multi-tenant K-12 campus ERP, gradebooks, and guardian portals.',
      ),
      AuthApplication(
        id: 'app-crm',
        code: 'crm_cloud',
        name: 'RevenueCRM Cloud',
        kind: ApplicationKind.tenant,
        baseDomain: 'revenuecrm.io',
        description: 'B2B pipeline, billing, and customer success workspace.',
      ),
      AuthApplication(
        id: 'app-platform',
        code: 'platform_console',
        name: 'Keyline Platform Console',
        kind: ApplicationKind.platform,
        baseDomain: 'admin.keyline.io',
        description: 'Internal operator console — zero tenants allowed, mandatory MFA.',
      ),
    ]);

    tenants.addAll([
      AuthTenant(id: 'ten-oak', applicationId: 'app-school', code: 'oakridge_intl', name: 'Oakridge Intl Academy', slug: 'oakridge-intl', crmTenantId: 'crm-8821', sourceVersion: 4),
      AuthTenant(id: 'ten-west', applicationId: 'app-school', code: 'westside_prep', name: 'Westside Preparatory', slug: 'westside-prep', crmTenantId: 'crm-8834', sourceVersion: 2),
      AuthTenant(id: 'ten-hrz', applicationId: 'app-crm', code: 'horizon_rev', name: 'Horizon Revenue Corp', slug: 'horizon-rev', crmTenantId: 'crm-9102', sourceVersion: 1),
    ]);

    tenantPolicies['ten-oak'] = const SecurityPolicy(mfaRequired: true, passwordMinLength: 12, passwordHistoryCount: 8, lockoutThreshold: 5, lockoutMinutes: 15, sessionIdleMinutes: 30, sessionMaxHours: 24);
    tenantPolicies['ten-west'] = const SecurityPolicy(mfaRequired: false, passwordMinLength: 10, passwordHistoryCount: 5, lockoutThreshold: 6, lockoutMinutes: 10, sessionIdleMinutes: 45, sessionMaxHours: 48);
    tenantPolicies['ten-hrz'] = const SecurityPolicy(mfaRequired: true, passwordMinLength: 14, passwordHistoryCount: 10, lockoutThreshold: 4, lockoutMinutes: 30, sessionIdleMinutes: 20, sessionMaxHours: 12);

    domains.addAll([
      TenantDomain(id: 'dom-1', tenantId: 'ten-oak', applicationId: 'app-school', hostname: 'oakridge.campusgrid.app', domainType: 'platform', isVerified: true, isPrimary: true),
      TenantDomain(id: 'dom-2', tenantId: 'ten-oak', applicationId: 'app-school', hostname: 'sso.oakridge.edu', domainType: 'custom', isVerified: false, isPrimary: false),
      TenantDomain(id: 'dom-3', tenantId: 'ten-west', applicationId: 'app-school', hostname: 'westside.campusgrid.app', domainType: 'platform', isVerified: true, isPrimary: true),
      TenantDomain(id: 'dom-4', tenantId: 'ten-hrz', applicationId: 'app-crm', hostname: 'auth.horizonrev.com', domainType: 'custom', isVerified: true, isPrimary: true),
    ]);

    encryptionKeys.addAll([
      EncryptionKeyEntry(keyId: 'kms-2026-q4', keyRef: 'kms:arn:aws:kms:us-west-2:auth-key-2026q4', algorithm: 'AES-256-GCM', status: 'active'),
      EncryptionKeyEntry(keyId: 'kms-2025-legacy', keyRef: 'kms:arn:aws:kms:us-west-2:auth-key-2025', algorithm: 'AES-256-GCM', status: 'decrypt_only'),
    ]);

    signingKeys.addAll([
      SigningKeyEntry(keyId: 'jwks-2026-a', alg: 'RS256', privateRef: 'vault://keys/jwks-2026-a', encryptionKeyId: 'kms-2026-q4', publicJwkPreview: '{"kty":"RSA","kid":"jwks-2026-a","use":"sig","alg":"RS256"}', status: 'active'),
      SigningKeyEntry(keyId: 'jwks-2027-next', alg: 'ES256', privateRef: 'vault://keys/jwks-2027-next', encryptionKeyId: 'kms-2026-q4', publicJwkPreview: '{"kty":"EC","crv":"P-256","kid":"jwks-2027-next","alg":"ES256"}', status: 'next'),
      SigningKeyEntry(keyId: 'jwks-2025-old', alg: 'RS256', privateRef: 'vault://keys/jwks-2025-old', encryptionKeyId: 'kms-2025-legacy', publicJwkPreview: '{"kty":"RSA","kid":"jwks-2025-old","use":"sig","alg":"RS256"}', status: 'retiring'),
    ]);

    ssoConnections.addAll([
      TenantSsoConnection(id: 'sso-1', tenantId: 'ten-oak', providerCode: 'google', displayName: 'Google Workspace SSO', protocol: 'oidc', issuer: 'https://accounts.google.com', emailDomains: ['oakridge.edu'], encryptionKeyId: 'kms-2026-q4'),
      TenantSsoConnection(id: 'sso-2', tenantId: 'ten-west', providerCode: 'okta', displayName: 'Okta Workforce SAML', protocol: 'saml', issuer: 'https://westside.okta.com/sso/saml', emailDomains: ['westsideprep.org'], encryptionKeyId: 'kms-2025-legacy'),
      TenantSsoConnection(id: 'sso-3', tenantId: 'ten-hrz', providerCode: 'entra', displayName: 'Microsoft Entra ID', protocol: 'oidc', issuer: 'https://login.microsoftonline.com/common/v2.0', emailDomains: ['horizonrev.com'], encryptionKeyId: 'kms-2026-q4'),
    ]);

    apis.addAll([
      ResourceApi(id: 'api-school', applicationId: 'app-school', name: 'CampusGrid Core API', identifier: 'https://api.campusgrid.app/v2', audience: 'campusgrid-api', ttlSeconds: 600, tokenFormat: 'jwt', scopes: ['students:read', 'grades:write', 'attendance:mark']),
      ResourceApi(id: 'api-crm', applicationId: 'app-crm', name: 'RevenueCRM Billing API', identifier: 'https://api.revenuecrm.io/v1', audience: 'revenuecrm-api', ttlSeconds: 900, tokenFormat: 'jwt', scopes: ['deals:read', 'invoices:write']),
      ResourceApi(id: 'api-plat', applicationId: 'app-platform', name: 'Platform Control API', identifier: 'https://admin.keyline.io/internal', audience: 'keyline-control', ttlSeconds: 300, tokenFormat: 'opaque', scopes: ['keys:rotate', 'tenants:suspend']),
    ]);

    clients.addAll([
      OAuthClient(clientId: 'campusgrid-web', applicationId: 'app-school', name: 'CampusGrid Web Portal', profile: ClientProfile.web, kind: ClientKind.confidential, authMethod: 'client_secret_basic', pkceRequired: true, redirectUris: ['https://campusgrid.app/oauth/callback'], grantTypes: ['authorization_code', 'refresh_token'], encryptionKeyId: 'kms-2026-q4', linkedApiIds: ['api-school']),
      OAuthClient(clientId: 'campusgrid-flutter', applicationId: 'app-school', name: 'CampusGrid Flutter Native', profile: ClientProfile.native, kind: ClientKind.publicClient, authMethod: 'none', pkceRequired: true, redirectUris: ['com.keyline.auth:/oauth2redirect', 'http://127.0.0.1:43821/cb'], grantTypes: ['authorization_code', 'refresh_token'], linkedApiIds: ['api-school']),
      OAuthClient(clientId: 'crm-billing-sync', applicationId: 'app-crm', tenantId: 'ten-hrz', name: 'CRM Sync Daemon (M2M)', profile: ClientProfile.api, kind: ClientKind.confidential, authMethod: 'client_secret_post', pkceRequired: false, redirectUris: const [], grantTypes: ['client_credentials'], encryptionKeyId: 'kms-2025-legacy', linkedApiIds: ['api-crm']),
      OAuthClient(clientId: 'keyline-admin-web', applicationId: 'app-platform', name: 'Platform Admin Console', profile: ClientProfile.web, kind: ClientKind.confidential, authMethod: 'client_secret_basic', pkceRequired: true, redirectUris: ['https://admin.keyline.io/callback'], grantTypes: ['authorization_code'], encryptionKeyId: 'kms-2026-q4', linkedApiIds: ['api-plat']),
    ]);

    oidcConfig = OidcConfig(
      issuer: 'https://auth.keyline.io',
      authorizationEndpoint: 'https://auth.keyline.io/oauth2/authorize',
      tokenEndpoint: 'https://auth.keyline.io/oauth2/token',
      userinfoEndpoint: 'https://auth.keyline.io/oidc/userinfo',
      jwksUri: 'https://auth.keyline.io/.well-known/jwks.json',
      backchannelLogoutEnabled: true,
      pkceEnforced: true,
      idTokenTtlSec: 1800,
      accessTokenTtlSec: 600,
      refreshTokenTtlDays: 30,
      signingAlg: 'RS256',
      supportedGrants: ['authorization_code', 'refresh_token', 'client_credentials'],
      supportedResponseTypes: ['code'],
      corsOrigins: ['https://campusgrid.app', 'https://revenuecrm.io', 'https://admin.keyline.io'],
    );

    users.addAll([
      AuthUser(id: 'u-ops', email: 'maya.patel@keyline.io', displayName: 'Maya Patel', mfaEnrolled: true, hasPlatformRole: true, version: 3),
      AuthUser(id: 'u-op2', email: 'ops.backup@keyline.io', displayName: 'Liam OConnor', mfaEnrolled: false, hasPlatformRole: true, version: 1),
      AuthUser(id: 'u-priya', email: 'priya.nair@oakridge.edu', displayName: 'Priya Nair', mfaEnrolled: true, version: 2),
      AuthUser(id: 'u-dan', email: 'daniel.chen@westsideprep.org', displayName: 'Daniel Chen', mfaEnrolled: false, locked: true, failedCount: 6, version: 2),
      AuthUser(id: 'u-elena', email: 'elena.rossi@horizonrev.com', displayName: 'Elena Rossi', mfaEnrolled: true, version: 1),
    ]);

    memberships.addAll([
      TenantMembership(id: 'mem-1', userId: 'u-priya', applicationId: 'app-school', tenantId: 'ten-oak', source: 'sso', isDefault: true),
      TenantMembership(id: 'mem-2', userId: 'u-priya', applicationId: 'app-school', tenantId: 'ten-west', source: 'invite'),
      TenantMembership(id: 'mem-3', userId: 'u-dan', applicationId: 'app-school', tenantId: 'ten-west', source: 'signup', isDefault: true),
      TenantMembership(id: 'mem-4', userId: 'u-elena', applicationId: 'app-crm', tenantId: 'ten-hrz', source: 'crm_sync', isDefault: true),
    ]);

    operatorRoles.addAll([
      PlatformOperatorRole(userId: 'u-ops', roleCode: 'platform_super_admin', reason: 'Primary security owner', expiresAt: '2028-01-01'),
      PlatformOperatorRole(userId: 'u-op2', roleCode: 'platform_tenant_operator', reason: 'On-call rotation', expiresAt: '2027-06-30'),
    ]);

    credentials.addAll([
      UserCredential(id: 'cr-1', userId: 'u-ops', type: 'passkey', label: 'MacBook Pro Touch ID', createdAt: '2026-01-12', lastUsedAt: 'Today 08:42'),
      UserCredential(id: 'cr-2', userId: 'u-ops', type: 'password', label: 'Argon2id Password', createdAt: '2025-11-04', lastUsedAt: 'Yesterday'),
      UserCredential(id: 'cr-3', userId: 'u-priya', type: 'sso', label: 'Google Workspace Federated', createdAt: '2026-02-19', lastUsedAt: 'Today 08:15'),
      UserCredential(id: 'cr-4', userId: 'u-dan', type: 'password', label: 'Argon2id Password', createdAt: '2025-09-22', lastUsedAt: 'Today 07:58'),
      UserCredential(id: 'cr-5', userId: 'u-elena', type: 'passkey', label: 'YubiKey 5C NFC', createdAt: '2026-03-08', lastUsedAt: 'Today 08:30'),
    ]);

    mfaFactors.addAll([
      UserMfaFactor(id: 'mfa-1', userId: 'u-ops', factorType: 'passkey', label: 'MacBook Pro Touch ID', verified: true, isPrimary: true),
      UserMfaFactor(id: 'mfa-2', userId: 'u-ops', factorType: 'totp', label: '1Password TOTP Vault', verified: true),
      UserMfaFactor(id: 'mfa-3', userId: 'u-priya', factorType: 'totp', label: 'Google Authenticator', verified: true, isPrimary: true),
      UserMfaFactor(id: 'mfa-4', userId: 'u-elena', factorType: 'passkey', label: 'YubiKey 5C NFC', verified: true, isPrimary: true),
      UserMfaFactor(id: 'mfa-5', userId: 'u-elena', factorType: 'recovery_codes', label: '10 Printed Backup Codes', verified: false),
    ]);

    sessions.addAll([
      AuthSessionRecord(sessionId: 'sess-901', userId: 'u-ops', userName: 'Maya Patel', applicationId: 'app-platform', clientId: 'keyline-admin-web', deviceName: 'Chrome · Windows 11', ipAddress: '10.14.2.88', oidcSessionUid: 'sid-a84f', amr: ['pwd', 'webauthn']),
      AuthSessionRecord(sessionId: 'sess-902', userId: 'u-priya', userName: 'Priya Nair', applicationId: 'app-school', tenantId: 'ten-oak', clientId: 'campusgrid-flutter', deviceName: 'Pixel 9 · Android 15', ipAddress: '172.16.40.12', oidcSessionUid: 'sid-c32e', amr: ['sso', 'totp']),
      AuthSessionRecord(sessionId: 'sess-903', userId: 'u-elena', userName: 'Elena Rossi', applicationId: 'app-crm', tenantId: 'ten-hrz', clientId: 'crm-billing-sync', deviceName: 'iPad Pro · Safari', ipAddress: '198.51.100.7', oidcSessionUid: 'sid-e19a', amr: ['webauthn']),
    ]);

    loginAttempts.addAll([
      LoginAttemptRecord(email: 'maya.patel@keyline.io', method: 'passkey', clientId: 'keyline-admin-web', succeeded: true, timestamp: '08:42:10'),
      LoginAttemptRecord(email: 'priya.nair@oakridge.edu', method: 'sso', clientId: 'campusgrid-flutter', succeeded: true, timestamp: '08:15:44'),
      LoginAttemptRecord(email: 'daniel.chen@westsideprep.org', method: 'password', clientId: 'campusgrid-web', succeeded: false, failureReason: 'account_locked', timestamp: '07:58:02'),
      LoginAttemptRecord(email: 'ops.backup@keyline.io', method: 'password', clientId: 'keyline-admin-web', succeeded: false, failureReason: 'mfa_required', timestamp: '07:41:19'),
    ]);

    securityEvents.addAll([
      const SecurityEventLog(eventType: 'mfa_verified', userLabel: 'Maya Patel', details: 'WebAuthn Touch ID assertion verified for Platform Console', occurredAt: '08:42:10'),
      const SecurityEventLog(eventType: 'account_locked', userLabel: 'Daniel Chen', details: 'Exceeded 5 failed password attempts — locked for 15 min', occurredAt: '07:58:02'),
      const SecurityEventLog(eventType: 'key_rotated', userLabel: 'Maya Patel', details: 'Promoted kms-2026-q4 active; 3 legacy rows queued', occurredAt: '06:30:00'),
      const SecurityEventLog(eventType: 'client_linked', userLabel: 'Platform', details: 'Linked campusgrid-flutter to CampusGrid Core API', occurredAt: '05:12:41'),
    ]);

    outboxEvents.addAll([
      OutboxEventLog(eventType: 'tenant.updated', aggregateType: 'tenant', version: 4, payload: '{"slug":"oakridge-intl","mfa_required":true}', published: true),
      OutboxEventLog(eventType: 'user.locked', aggregateType: 'user', version: 2, payload: '{"email":"daniel.chen@westsideprep.org","fails":6}', published: false),
      OutboxEventLog(eventType: 'key.rotation_started', aggregateType: 'encryption_key', version: 1, payload: '{"new_key":"kms-2026-q4","backlog":3}', published: false),
    ]);

    /* 4 Seeded Visual Workflows matching the preview node-graph builder */
    workflows.addAll([
      AuthWorkflow(
        id: 'wf-mfa-guard',
        name: 'Require MFA for Platform Operators',
        description: 'Blocks any platform session creation when the operator has no verified MFA factor enrolled.',
        entity: 'auth_sessions',
        event: 'beforeCreate',
        priority: 1,
        nodes: [
          WorkflowNode(id: 'n1', type: 'trigger', label: 'Session Requested', subtitle: 'auth_sessions.beforeCreate', x: 42, y: 150),
          WorkflowNode(id: 'n2', type: 'condition', label: 'Has MFA Enrolled?', subtitle: 'mfa_enrolled == false', x: 310, y: 150, field: 'mfa_enrolled', op: 'eq', compareValue: 'false'),
          WorkflowNode(id: 'n3', type: 'block', label: 'Block Sign-In', subtitle: 'Operator MFA enrollment required', x: 590, y: 74),
          WorkflowNode(id: 'n4', type: 'auditLog', label: 'Log Verified Login', subtitle: 'Emit mfa_verified security event', x: 590, y: 230),
        ],
        edges: [
          WorkflowEdge(id: 'e1', from: 'n1', to: 'n2', port: 'next'),
          WorkflowEdge(id: 'e2', from: 'n2', to: 'n3', port: 'yes'),
          WorkflowEdge(id: 'e3', from: 'n2', to: 'n4', port: 'no'),
        ],
      ),
      AuthWorkflow(
        id: 'wf-bruteforce',
        name: 'Brute-Force Lockout & Alert',
        description: 'Automatically locks accounts after 5 failed attempts and notifies SOC webhook.',
        entity: 'login_attempts',
        event: 'afterCreate',
        priority: 2,
        nodes: [
          WorkflowNode(id: 'b1', type: 'trigger', label: 'Failed Login', subtitle: 'login_attempts.afterCreate', x: 42, y: 150),
          WorkflowNode(id: 'b2', type: 'condition', label: 'Fails >= 5?', subtitle: 'failed_count >= 5', x: 300, y: 150, field: 'failed_count', op: 'gte', compareValue: '5'),
          WorkflowNode(id: 'b3', type: 'setField', label: 'Set Locked Flag', subtitle: 'users.locked = true', x: 565, y: 74),
          WorkflowNode(id: 'b4', type: 'notify', label: 'Alert SOC Team', subtitle: 'PagerDuty + email warning', x: 825, y: 74),
          WorkflowNode(id: 'b5', type: 'auditLog', label: 'Record Attempt', subtitle: 'Append login_attempts row', x: 565, y: 230),
        ],
        edges: [
          WorkflowEdge(id: 'be1', from: 'b1', to: 'b2', port: 'next'),
          WorkflowEdge(id: 'be2', from: 'b2', to: 'b3', port: 'yes'),
          WorkflowEdge(id: 'be3', from: 'b3', to: 'b4', port: 'next'),
          WorkflowEdge(id: 'be4', from: 'b2', to: 'b5', port: 'no'),
        ],
      ),
      AuthWorkflow(
        id: 'wf-tenant-suspend',
        name: 'Tenant Suspend Session Cascade',
        description: 'Revokes tokens and triggers backchannel logout webhook whenever a tenant is suspended.',
        entity: 'tenants',
        event: 'afterUpdate',
        priority: 3,
        nodes: [
          WorkflowNode(id: 't1', type: 'trigger', label: 'Tenant Updated', subtitle: 'tenants.afterUpdate', x: 42, y: 150),
          WorkflowNode(id: 't2', type: 'condition', label: 'Status Suspended?', subtitle: 'status == suspended', x: 300, y: 150, field: 'status', op: 'eq', compareValue: 'suspended'),
          WorkflowNode(id: 't3', type: 'transform', label: 'Revoke Tokens', subtitle: 'Invalidate oidc_artifacts', x: 565, y: 74),
          WorkflowNode(id: 't4', type: 'webhook', label: 'Backchannel Logout', subtitle: 'POST /logout_token', x: 825, y: 74),
          WorkflowNode(id: 't5', type: 'auditLog', label: 'Sync CRM Outbox', subtitle: 'Emit tenant.updated event', x: 565, y: 230),
        ],
        edges: [
          WorkflowEdge(id: 'te1', from: 't1', to: 't2', port: 'next'),
          WorkflowEdge(id: 'te2', from: 't2', to: 't3', port: 'yes'),
          WorkflowEdge(id: 'te3', from: 't3', to: 't4', port: 'next'),
          WorkflowEdge(id: 'te4', from: 't2', to: 't5', port: 'no'),
        ],
      ),
      AuthWorkflow(
        id: 'wf-key-retire',
        name: 'Encryption Key Retire Guard',
        description: 'Prevents retiring an AES-256-GCM key while v_reencryption_backlog contains rows.',
        entity: 'encryption_keys',
        event: 'beforeUpdate',
        priority: 4,
        nodes: [
          WorkflowNode(id: 'k1', type: 'trigger', label: 'Retire Requested', subtitle: 'encryption_keys.beforeUpdate', x: 42, y: 150),
          WorkflowNode(id: 'k2', type: 'condition', label: 'Backlog > 0?', subtitle: 'backlog_rows > 0', x: 305, y: 150, field: 'backlog_rows', op: 'gt', compareValue: '0'),
          WorkflowNode(id: 'k3', type: 'block', label: 'Reject Retirement', subtitle: 'Re-encrypt backlog rows first', x: 580, y: 74),
          WorkflowNode(id: 'k4', type: 'auditLog', label: 'Allow Key Retire', subtitle: 'Mark status = retired', x: 580, y: 230),
        ],
        edges: [
          WorkflowEdge(id: 'ke1', from: 'k1', to: 'k2', port: 'next'),
          WorkflowEdge(id: 'ke2', from: 'k2', to: 'k3', port: 'yes'),
          WorkflowEdge(id: 'ke3', from: 'k2', to: 'k4', port: 'no'),
        ],
      ),
    ]);
  }

  /* ---------- Applications ---------- */
  void createApplication({required String code, required String name, required ApplicationKind kind, String? baseDomain, String description = ''}) {
    final app = AuthApplication(id: _nextId('app'), code: code, name: name, kind: kind, baseDomain: baseDomain, description: description);
    applications.add(app);
    _logEvent('app_created', 'Operator', 'Created ${kind.name} app $name ($code)');
    notifyListeners();
  }

  void setApplicationStatus(String id, String status) {
    final a = applications.firstWhere((x) => x.id == id);
    a.status = status;
    _logEvent('app_status', 'Operator', '${a.name} set to $status');
    notifyListeners();
  }

  /* ---------- Tenants & Policies ---------- */
  SecurityPolicy policyForTenant(String tenantId) =>
      tenantPolicies[tenantId] ??
      const SecurityPolicy(mfaRequired: false, passwordMinLength: 10, passwordHistoryCount: 5, lockoutThreshold: 5, lockoutMinutes: 15);

  String? createTenant({required String applicationId, required String name, required String code, required String slug}) {
    final app = applications.firstWhere((a) => a.id == applicationId);
    if (app.kind == ApplicationKind.platform) {
      return 'Trigger trg_tenants_require_tenant_app rejected: cannot create tenants under a platform application.';
    }
    if (name.isEmpty || code.isEmpty || slug.isEmpty) return 'Name, code, and slug are required.';
    final t = AuthTenant(id: _nextId('ten'), applicationId: applicationId, code: code, name: name, slug: slug);
    tenants.add(t);
    tenantPolicies[t.id] = const SecurityPolicy(mfaRequired: false, passwordMinLength: 12, passwordHistoryCount: 5, lockoutThreshold: 5, lockoutMinutes: 15);
    outboxEvents.insert(0, OutboxEventLog(eventType: 'tenant.created', aggregateType: 'tenant', version: 1, payload: '{"slug":"$slug"}'));
    _logEvent('tenant_created', 'Operator', 'Created tenant $name under ${app.name}');
    notifyListeners();
    return null;
  }

  void setTenantStatus(String id, String status) {
    final t = tenants.firstWhere((x) => x.id == id);
    t.status = status;
    t.sourceVersion++;
    if (status == 'suspended') {
      for (final s in sessions.where((s) => s.tenantId == id && !s.revoked)) {
        s.revoked = true;
      }
    }
    outboxEvents.insert(0, OutboxEventLog(eventType: 'tenant.updated', aggregateType: 'tenant', version: t.sourceVersion, payload: '{"slug":"${t.slug}","status":"$status"}'));
    _logEvent('tenant_status', 'Operator', 'Tenant ${t.name} set to $status');
    notifyListeners();
  }

  void updateTenantPolicy(String tenantId, SecurityPolicy policy) {
    tenantPolicies[tenantId] = policy;
    _logEvent('policy_updated', 'Operator', 'Updated security policy for $tenantId (MFA=${policy.mfaRequired})');
    notifyListeners();
  }

  /* ---------- Domains ---------- */
  void addDomain({required String tenantId, required String hostname, required String domainType}) {
    final t = tenants.firstWhere((x) => x.id == tenantId);
    domains.add(TenantDomain(id: _nextId('dom'), tenantId: tenantId, applicationId: t.applicationId, hostname: hostname, domainType: domainType, isVerified: domainType == 'platform'));
    _logEvent('domain_added', 'Operator', 'Added $hostname to ${t.name}');
    notifyListeners();
  }

  void verifyDomain(String id) {
    final d = domains.firstWhere((x) => x.id == id);
    d.isVerified = true;
    _logEvent('domain_verified', 'Operator', 'Verified DNS TXT for ${d.hostname}');
    notifyListeners();
  }

  void setPrimaryDomain(String id) {
    final d = domains.firstWhere((x) => x.id == id);
    for (final other in domains.where((x) => x.tenantId == d.tenantId)) {
      other.isPrimary = other.id == id;
    }
    _logEvent('domain_primary', 'Operator', 'Set ${d.hostname} as primary');
    notifyListeners();
  }

  /* ---------- SSO ---------- */
  void addSsoConnection({required String tenantId, required String displayName, required String protocol, required String issuer, required List<String> emailDomains}) {
    final activeKey = encryptionKeys.firstWhere((k) => k.status == 'active', orElse: () => encryptionKeys.first).keyId;
    ssoConnections.add(TenantSsoConnection(id: _nextId('sso'), tenantId: tenantId, providerCode: protocol, displayName: displayName, protocol: protocol, issuer: issuer, emailDomains: emailDomains, encryptionKeyId: activeKey));
    _logEvent('sso_added', 'Operator', 'Added $protocol SSO $displayName');
    notifyListeners();
  }

  void toggleSso(String id) {
    final s = ssoConnections.firstWhere((x) => x.id == id);
    s.enabled = !s.enabled;
    _logEvent('sso_toggled', 'Operator', '${s.displayName} enabled=${s.enabled}');
    notifyListeners();
  }

  /* ---------- Clients & APIs ---------- */
  String apiLabel(String apiId) => apis.firstWhere((a) => a.id == apiId, orElse: () => apis.first).name;

  void createClient({required String clientId, required String name, required String applicationId, String? tenantId, required ClientProfile profile, required ClientKind kind, required String authMethod, required bool pkceRequired, required List<String> redirectUris, required List<String> grantTypes}) {
    final activeKey = kind == ClientKind.confidential ? encryptionKeys.firstWhere((k) => k.status == 'active', orElse: () => encryptionKeys.first).keyId : null;
    clients.add(OAuthClient(clientId: clientId, applicationId: applicationId, tenantId: tenantId, name: name, profile: profile, kind: kind, authMethod: authMethod, pkceRequired: pkceRequired, redirectUris: redirectUris, grantTypes: grantTypes, encryptionKeyId: activeKey));
    _logEvent('client_created', 'Operator', 'Registered ${profile.name} client $clientId');
    notifyListeners();
  }

  void setClientStatus(String clientId, String status) {
    final cl = clients.firstWhere((x) => x.clientId == clientId);
    cl.status = status;
    _logEvent('client_status', 'Operator', 'Client $clientId set to $status');
    notifyListeners();
  }

  String rotateClientSecret(String clientId) {
    final secret = 'kl_sec_${DateTime.now().millisecondsSinceEpoch % 999999}';
    _logEvent('secret_rotated', 'Operator', 'Rotated secret for $clientId');
    notifyListeners();
    return secret;
  }

  void linkClientApi(String clientId, String apiId) {
    final cl = clients.firstWhere((x) => x.clientId == clientId);
    if (!cl.linkedApiIds.contains(apiId)) {
      cl.linkedApiIds.add(apiId);
      _logEvent('client_linked', 'Operator', 'Linked $clientId -> $apiId');
      notifyListeners();
    }
  }

  void createApi({required String applicationId, required String name, required String identifier, required String audience, required String tokenFormat, required int ttlSeconds, required List<String> scopes}) {
    apis.add(ResourceApi(id: _nextId('api'), applicationId: applicationId, name: name, identifier: identifier, audience: audience, ttlSeconds: ttlSeconds, tokenFormat: tokenFormat, scopes: scopes));
    _logEvent('api_created', 'Operator', 'Registered resource API $name');
    notifyListeners();
  }

  void addApiScope(String apiId, String scopeCode) {
    final a = apis.firstWhere((x) => x.id == apiId);
    if (!a.scopes.contains(scopeCode)) {
      a.scopes.add(scopeCode);
      notifyListeners();
    }
  }

  /* ---------- OIDC Config ---------- */
  void updateOidcConfig({bool? backchannelLogoutEnabled, bool? pkceEnforced, int? idTokenTtlSec, int? accessTokenTtlSec, int? refreshTokenTtlDays, String? signingAlg, List<String>? supportedGrants}) {
    if (backchannelLogoutEnabled != null) oidcConfig.backchannelLogoutEnabled = backchannelLogoutEnabled;
    if (pkceEnforced != null) oidcConfig.pkceEnforced = pkceEnforced;
    if (idTokenTtlSec != null) oidcConfig.idTokenTtlSec = idTokenTtlSec;
    if (accessTokenTtlSec != null) oidcConfig.accessTokenTtlSec = accessTokenTtlSec;
    if (refreshTokenTtlDays != null) oidcConfig.refreshTokenTtlDays = refreshTokenTtlDays;
    if (signingAlg != null) oidcConfig.signingAlg = signingAlg;
    if (supportedGrants != null) oidcConfig.supportedGrants = supportedGrants;
    _logEvent('oidc_updated', 'Operator', 'Updated OIDC discovery defaults (alg=${oidcConfig.signingAlg})');
    notifyListeners();
  }

  /* ---------- Users, Memberships, Credentials & MFA ---------- */
  void createUser({required String displayName, required String email, String? initialTenantId, bool enrollMfa = false}) {
    final u = AuthUser(id: _nextId('u'), displayName: displayName, email: email, mfaEnrolled: enrollMfa);
    users.add(u);
    credentials.add(UserCredential(id: _nextId('cr'), userId: u.id, type: 'password', label: 'Argon2id Password', createdAt: 'Today', lastUsedAt: 'Never'));
    if (enrollMfa) {
      mfaFactors.add(UserMfaFactor(id: _nextId('mfa'), userId: u.id, factorType: 'totp', label: 'TOTP Authenticator', verified: true, isPrimary: true));
    }
    if (initialTenantId != null) {
      final t = tenants.firstWhere((x) => x.id == initialTenantId);
      memberships.add(TenantMembership(id: _nextId('mem'), userId: u.id, applicationId: t.applicationId, tenantId: t.id, source: 'admin', isDefault: true));
    }
    _logEvent('user_created', displayName, 'Created identity $email');
    notifyListeners();
  }

  void unlockUser(String id) {
    final u = users.firstWhere((x) => x.id == id);
    u.locked = false;
    u.failedCount = 0;
    _logEvent('user_unlocked', u.displayName, 'Cleared lockout counter');
    notifyListeners();
  }

  void setUserStatus(String id, String status) {
    final u = users.firstWhere((x) => x.id == id);
    u.status = status;
    u.version++;
    _logEvent('user_status', u.displayName, 'Status changed to $status');
    notifyListeners();
  }

  void eraseUser(String id) {
    final u = users.firstWhere((x) => x.id == id);
    u.status = 'deleted';
    u.email = null;
    u.displayName = 'Erased User';
    u.version++;
    for (final s in sessions.where((s) => s.userId == id)) {
      s.revoked = true;
    }
    _logEvent('user_erased', id, 'GDPR PII erasure completed');
    notifyListeners();
  }

  void addMembership({required String userId, required String tenantId, bool isDefault = false}) {
    final t = tenants.firstWhere((x) => x.id == tenantId);
    if (isDefault) {
      for (final m in memberships.where((m) => m.userId == userId)) {
        m.isDefault = false;
      }
    }
    memberships.add(TenantMembership(id: _nextId('mem'), userId: userId, applicationId: t.applicationId, tenantId: tenantId, source: 'admin', isDefault: isDefault));
    _logEvent('membership_added', userId, 'Assigned to ${t.name}');
    notifyListeners();
  }

  void setMembershipStatus(String id, String status) {
    final m = memberships.firstWhere((x) => x.id == id);
    m.status = status;
    notifyListeners();
  }

  void enrollMfaFactor({required String userId, required String factorType, required String label}) {
    final u = users.firstWhere((x) => x.id == userId);
    mfaFactors.insert(0, UserMfaFactor(id: _nextId('mfa'), userId: userId, factorType: factorType, label: label, verified: factorType != 'recovery_codes', isPrimary: !mfaFactors.any((f) => f.userId == userId && f.isPrimary)));
    if (factorType == 'passkey') {
      credentials.insert(0, UserCredential(id: _nextId('cr'), userId: userId, type: 'passkey', label: label, createdAt: 'Today', lastUsedAt: 'Just now'));
    }
    u.mfaEnrolled = true;
    _logEvent('mfa_enrolled', u.displayName, 'Enrolled $factorType: $label');
    notifyListeners();
  }

  void verifyMfaFactor(String id) {
    final f = mfaFactors.firstWhere((x) => x.id == id);
    f.verified = true;
    final u = users.firstWhere((x) => x.id == f.userId);
    u.mfaEnrolled = true;
    _logEvent('mfa_verified', u.displayName, 'Verified ${f.label}');
    notifyListeners();
  }

  void revokeMfaFactor(String id) {
    final f = mfaFactors.firstWhere((x) => x.id == id);
    f.status = 'revoked';
    final u = users.firstWhere((x) => x.id == f.userId);
    u.mfaEnrolled = mfaFactors.any((x) => x.userId == u.id && x.status == 'active' && x.verified);
    _logEvent('mfa_revoked', u.displayName, 'Revoked ${f.label}');
    notifyListeners();
  }

  void rotateCredential(String id) {
    final cr = credentials.firstWhere((x) => x.id == id);
    cr.lastUsedAt = 'Rotated ${_stamp()}';
    _logEvent('credential_rotated', cr.userId, 'Rotated ${cr.label}');
    notifyListeners();
  }

  /* ---------- Sign-In Gate & Sessions ---------- */
  AccessDecision attemptSignIn({required String userId, required String appId, String? tenantId, required String clientId, required String method, required bool factorValid}) {
    final user = users.firstWhere((x) => x.id == userId);
    final app = applications.firstWhere((x) => x.id == appId);
    final tenant = tenantId == null ? null : tenants.firstWhere((x) => x.id == tenantId);
    final hasMem = tenant == null || memberships.any((m) => m.userId == userId && m.tenantId == tenant.id && m.status == 'active');
    final policies = <SecurityPolicy>[
      if (user.hasPlatformRole) platformPolicy,
      if (tenant != null) policyForTenant(tenant.id),
    ];
    final eff = AuthRules.computeEffectivePolicy(policies);

    if (!factorValid) {
      user.failedCount++;
      if (user.failedCount >= eff.lockoutThreshold) {
        user.locked = true;
        _logEvent('account_locked', user.displayName, 'Locked after ${user.failedCount} failures');
      }
      loginAttempts.insert(0, LoginAttemptRecord(email: user.email ?? 'unknown', method: method, clientId: clientId, succeeded: false, failureReason: 'invalid_credential', timestamp: _stamp()));
      notifyListeners();
      return AccessDecision(allowed: false, code: 'invalid_credential', detail: 'Bad secret/factor (fails: ${user.failedCount}/${eff.lockoutThreshold}).');
    }

    final d = AuthRules.evaluateAccess(user: user, app: app, tenant: tenant, hasActiveMembership: hasMem, effectivePolicy: eff);
    loginAttempts.insert(0, LoginAttemptRecord(email: user.email ?? 'unknown', method: method, clientId: clientId, succeeded: d.allowed, failureReason: d.allowed ? null : d.code, timestamp: _stamp()));
    if (d.allowed) {
      user.failedCount = 0;
      sessions.insert(0, AuthSessionRecord(sessionId: _nextId('sess'), userId: user.id, userName: user.displayName, applicationId: app.id, tenantId: tenant?.id, clientId: clientId, deviceName: 'Simulator Session', ipAddress: '127.0.0.1', oidcSessionUid: _nextId('sid'), amr: [method, if (user.mfaEnrolled) 'mfa']));
      _logEvent('session_created', user.displayName, 'Signed in via $clientId ($method)');
    } else {
      _logEvent('signin_blocked', user.displayName, '${d.code}: ${d.detail}');
    }
    notifyListeners();
    return d;
  }

  void revokeSession(String sessionId) {
    final s = sessions.firstWhere((x) => x.sessionId == sessionId);
    s.revoked = true;
    _logEvent('session_revoked', s.userName, 'Revoked $sessionId + linked OIDC tokens');
    notifyListeners();
  }

  /* ---------- Operators & RBAC ---------- */
  void updatePlatformPolicy(SecurityPolicy policy) {
    platformPolicy = policy;
    _logEvent('platform_policy_updated', 'Operator', 'Updated singleton platform policy');
    notifyListeners();
  }

  void grantOperatorRole({required String userId, required String roleCode, required String reason}) {
    operatorRoles.add(PlatformOperatorRole(userId: userId, roleCode: roleCode, reason: reason, expiresAt: '2028-01-01'));
    final u = users.firstWhere((x) => x.id == userId);
    u.hasPlatformRole = true;
    _logEvent('operator_granted', u.displayName, 'Granted $roleCode');
    notifyListeners();
  }

  String? revokeOperatorRole(String userId, String roleCode) {
    final supers = operatorRoles.where((r) => r.roleCode == 'platform_super_admin').length;
    if (roleCode == 'platform_super_admin' && supers <= 1) {
      return 'Guard blocked: cannot revoke the last platform_super_admin.';
    }
    operatorRoles.removeWhere((r) => r.userId == userId && r.roleCode == roleCode);
    final u = users.firstWhere((x) => x.id == userId);
    u.hasPlatformRole = operatorRoles.any((r) => r.userId == userId);
    _logEvent('operator_revoked', u.displayName, 'Revoked $roleCode');
    notifyListeners();
    return null;
  }

  /* ---------- Encryption & Signing Keys ---------- */
  void rotateEncryptionKey(String keyId, String keyRef) {
    for (final k in encryptionKeys) {
      if (k.status == 'active') k.status = 'decrypt_only';
    }
    encryptionKeys.insert(0, EncryptionKeyEntry(keyId: keyId, keyRef: keyRef, algorithm: 'AES-256-GCM', status: 'active'));
    _logEvent('key_rotated', 'Operator', 'Activated AES-256-GCM key $keyId');
    notifyListeners();
  }

  int reencryptBacklog(String oldKeyId) {
    final activeKey = encryptionKeys.firstWhere((k) => k.status == 'active').keyId;
    var count = 0;
    for (final s in ssoConnections.where((x) => x.encryptionKeyId == oldKeyId)) {
      s.encryptionKeyId = activeKey;
      count++;
    }
    for (final cl in clients.where((x) => x.encryptionKeyId == oldKeyId)) {
      cl.encryptionKeyId = activeKey;
      count++;
    }
    for (final sk in signingKeys.where((x) => x.encryptionKeyId == oldKeyId)) {
      sk.encryptionKeyId = activeKey;
      count++;
    }
    _logEvent('reencrypted', 'Operator', 'Moved $count rows from $oldKeyId -> $activeKey');
    notifyListeners();
    return count;
  }

  String? retireEncryptionKey(String keyId) {
    final rows = reencryptionBacklog.where((b) => b.encryptionKeyId == keyId).fold<int>(0, (s, b) => s + b.rowCount);
    if (rows > 0) {
      return 'Blocked: $rows rows still encrypted under $keyId. Re-encrypt backlog first.';
    }
    final k = encryptionKeys.firstWhere((x) => x.keyId == keyId);
    k.status = 'retired';
    _logEvent('key_retired', 'Operator', 'Retired encryption key $keyId');
    notifyListeners();
    return null;
  }

  void addSigningKey(String keyId, String alg) {
    final activeEnc = encryptionKeys.firstWhere((k) => k.status == 'active', orElse: () => encryptionKeys.first).keyId;
    signingKeys.insert(0, SigningKeyEntry(keyId: keyId, alg: alg, privateRef: 'vault://keys/$keyId', encryptionKeyId: activeEnc, publicJwkPreview: '{"kid":"$keyId","alg":"$alg","use":"sig"}', status: 'next'));
    _logEvent('jwks_staged', 'Operator', 'Staged signing key $keyId ($alg)');
    notifyListeners();
  }

  void activateSigningKey(String keyId) {
    for (final sk in signingKeys) {
      if (sk.status == 'active') sk.status = 'retiring';
      if (sk.keyId == keyId) sk.status = 'active';
    }
    _logEvent('jwks_activated', 'Operator', 'Promoted $keyId to active signer');
    notifyListeners();
  }

  void retireSigningKey(String keyId) {
    final sk = signingKeys.firstWhere((x) => x.keyId == keyId);
    sk.status = 'retired';
    _logEvent('jwks_retired', 'Operator', 'Retired signing key $keyId');
    notifyListeners();
  }

  /* ---------- Outbox & CRM Sync ---------- */
  int publishOutboxAll() {
    var count = 0;
    for (final o in outboxEvents.where((x) => !x.published)) {
      o.published = true;
      count++;
    }
    _logEvent('outbox_relayed', 'System', 'Published $count pending outbox events');
    notifyListeners();
    return count;
  }

  void simulateCrmSync({required String messageId, required String appCode, required String code, required String name, required String slug}) {
    final app = applications.firstWhere((a) => a.code == appCode, orElse: () => applications.first);
    tenants.add(AuthTenant(id: _nextId('ten'), applicationId: app.id, code: code, name: name, slug: slug, crmTenantId: messageId));
    outboxEvents.insert(0, OutboxEventLog(eventType: 'crm.tenant_synced', aggregateType: 'tenant', version: 1, payload: '{"msg":"$messageId","slug":"$slug"}'));
    _logEvent('crm_sync', 'CRM Relay', 'Synced tenant $name ($messageId)');
    notifyListeners();
  }

  /* ---------- Workflows CRUD & Simulator ---------- */
  AuthWorkflow createWorkflow({required String name, required String description, required String entity, required String event}) {
    final wf = AuthWorkflow(
      id: _nextId('wf'),
      name: name,
      description: description,
      entity: entity,
      event: event,
      nodes: [
        WorkflowNode(id: _nextId('nd'), type: 'trigger', label: 'On $event', subtitle: '$entity.$event', x: 46, y: 150),
      ],
    );
    workflows.insert(0, wf);
    _logEvent('workflow_created', 'Operator', 'Created workflow $name');
    notifyListeners();
    return wf;
  }

  void deleteWorkflow(String id) {
    workflows.removeWhere((w) => w.id == id);
    notifyListeners();
  }

  void toggleWorkflowEnabled(String id, bool enabled) {
    final wf = workflows.firstWhere((w) => w.id == id);
    wf.enabled = enabled;
    notifyListeners();
  }

  void updateWorkflowMeta(String id, {String? name, String? description}) {
    final wf = workflows.firstWhere((w) => w.id == id);
    if (name != null) wf.name = name;
    if (description != null) wf.description = description;
    notifyListeners();
  }

  WorkflowNode addWorkflowNode(String wfId, String type, String label) {
    final wf = workflows.firstWhere((w) => w.id == wfId);
    final idx = wf.nodes.length;
    final node = WorkflowNode(
      id: _nextId('nd'),
      type: type,
      label: label,
      subtitle: type == 'condition' ? 'status == active' : 'Configure step',
      x: 120.0 + (idx % 4) * 230.0,
      y: 70.0 + ((idx ~/ 4) * 120.0),
      field: type == 'condition' ? 'status' : '',
      op: 'eq',
      compareValue: type == 'condition' ? 'active' : '',
    );
    wf.nodes.add(node);
    notifyListeners();
    return node;
  }

  void updateWorkflowNode(String wfId, String nodeId, {String? label, String? subtitle, String? field, String? op, String? compareValue}) {
    final wf = workflows.firstWhere((w) => w.id == wfId);
    final n = wf.nodes.firstWhere((x) => x.id == nodeId);
    if (label != null) n.label = label;
    if (subtitle != null) n.subtitle = subtitle;
    if (field != null) n.field = field;
    if (op != null) n.op = op;
    if (compareValue != null) n.compareValue = compareValue;
    notifyListeners();
  }

  void moveWorkflowNode(String wfId, String nodeId, double dx, double dy) {
    final wf = workflows.firstWhere((w) => w.id == wfId);
    final n = wf.nodes.firstWhere((x) => x.id == nodeId);
    n.x = (n.x + dx).clamp(16, 1800).toDouble();
    n.y = (n.y + dy).clamp(16, 900).toDouble();
    notifyListeners();
  }

  void deleteWorkflowNode(String wfId, String nodeId) {
    final wf = workflows.firstWhere((w) => w.id == wfId);
    wf.nodes.removeWhere((n) => n.id == nodeId);
    wf.edges.removeWhere((e) => e.from == nodeId || e.to == nodeId);
    notifyListeners();
  }

  void connectWorkflowEdge(String wfId, String fromId, String port, String toId) {
    final wf = workflows.firstWhere((w) => w.id == wfId);
    if (fromId == toId) return;
    wf.edges.removeWhere((e) => e.from == fromId && e.port == port);
    wf.edges.add(WorkflowEdge(id: _nextId('ed'), from: fromId, to: toId, port: port));
    notifyListeners();
  }

  void removeWorkflowEdge(String wfId, String edgeId) {
    final wf = workflows.firstWhere((w) => w.id == wfId);
    wf.edges.removeWhere((e) => e.id == edgeId);
    notifyListeners();
  }

  void autoLayoutWorkflow(String wfId) {
    final wf = workflows.firstWhere((w) => w.id == wfId);
    AuthRules.autoLayoutWorkflow(wf);
    notifyListeners();
  }

  WorkflowRunResult runWorkflowSimulation(String wfId, Map<String, dynamic> payload) {
    final wf = workflows.firstWhere((w) => w.id == wfId);
    final res = AuthRules.simulateWorkflow(wf, payload);
    workflowRuns.insert(0, res);
    _logEvent(res.blocked ? 'workflow_blocked' : 'workflow_passed', wf.name, res.summary);
    notifyListeners();
    return res;
  }
}
