import 'package:flutter/material.dart';
import '../models/auth_models.dart';
import 'auth_state.dart';

class AuthSeed {
  const AuthSeed._();

  static AuthState initial() {
    final applications = [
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
    ];

    final tenants = [
      AuthTenant(id: 'ten-oak', applicationId: 'app-school', code: 'oakridge_intl', name: 'Oakridge Intl Academy', slug: 'oakridge-intl', crmTenantId: 'crm-8821', sourceVersion: 4),
      AuthTenant(id: 'ten-west', applicationId: 'app-school', code: 'westside_prep', name: 'Westside Preparatory', slug: 'westside-prep', crmTenantId: 'crm-8834', sourceVersion: 2),
      AuthTenant(id: 'ten-hrz', applicationId: 'app-crm', code: 'horizon_rev', name: 'Horizon Revenue Corp', slug: 'horizon-rev', crmTenantId: 'crm-9102', sourceVersion: 1),
    ];

    final tenantPolicies = <String, SecurityPolicy>{
      'ten-oak': const SecurityPolicy(mfaRequired: true, passwordMinLength: 12, passwordHistoryCount: 8, lockoutThreshold: 5, lockoutMinutes: 15, sessionIdleMinutes: 30, sessionMaxHours: 24),
      'ten-west': const SecurityPolicy(mfaRequired: false, passwordMinLength: 10, passwordHistoryCount: 5, lockoutThreshold: 6, lockoutMinutes: 10, sessionIdleMinutes: 45, sessionMaxHours: 48),
      'ten-hrz': const SecurityPolicy(mfaRequired: true, passwordMinLength: 14, passwordHistoryCount: 10, lockoutThreshold: 4, lockoutMinutes: 30, sessionIdleMinutes: 20, sessionMaxHours: 12),
    };

    final domains = [
      TenantDomain(id: 'dom-1', tenantId: 'ten-oak', applicationId: 'app-school', hostname: 'oakridge.campusgrid.app', domainType: 'platform', isVerified: true, isPrimary: true),
      TenantDomain(id: 'dom-2', tenantId: 'ten-oak', applicationId: 'app-school', hostname: 'sso.oakridge.edu', domainType: 'custom', isVerified: false, isPrimary: false),
      TenantDomain(id: 'dom-3', tenantId: 'ten-west', applicationId: 'app-school', hostname: 'westside.campusgrid.app', domainType: 'platform', isVerified: true, isPrimary: true),
      TenantDomain(id: 'dom-4', tenantId: 'ten-hrz', applicationId: 'app-crm', hostname: 'auth.horizonrev.com', domainType: 'custom', isVerified: true, isPrimary: true),
    ];

    final encryptionKeys = [
      EncryptionKeyEntry(keyId: 'kms-2026-q4', keyRef: 'kms:arn:aws:kms:us-west-2:auth-key-2026q4', algorithm: 'AES-256-GCM', status: 'active'),
      EncryptionKeyEntry(keyId: 'kms-2025-legacy', keyRef: 'kms:arn:aws:kms:us-west-2:auth-key-2025', algorithm: 'AES-256-GCM', status: 'decrypt_only'),
    ];

    final signingKeys = [
      SigningKeyEntry(keyId: 'jwks-2026-a', alg: 'RS256', privateRef: 'vault://keys/jwks-2026-a', encryptionKeyId: 'kms-2026-q4', publicJwkPreview: '{"kty":"RSA","kid":"jwks-2026-a","use":"sig","alg":"RS256"}', status: 'active'),
      SigningKeyEntry(keyId: 'jwks-2027-next', alg: 'ES256', privateRef: 'vault://keys/jwks-2027-next', encryptionKeyId: 'kms-2026-q4', publicJwkPreview: '{"kty":"EC","crv":"P-256","kid":"jwks-2027-next","alg":"ES256"}', status: 'next'),
      SigningKeyEntry(keyId: 'jwks-2025-old', alg: 'RS256', privateRef: 'vault://keys/jwks-2025-old', encryptionKeyId: 'kms-2025-legacy', publicJwkPreview: '{"kty":"RSA","kid":"jwks-2025-old","use":"sig","alg":"RS256"}', status: 'retiring'),
    ];

    final ssoConnections = [
      TenantSsoConnection(id: 'sso-1', tenantId: 'ten-oak', providerCode: 'google', displayName: 'Google Workspace SSO', protocol: 'oidc', issuer: 'https://accounts.google.com', emailDomains: ['oakridge.edu'], encryptionKeyId: 'kms-2026-q4'),
      TenantSsoConnection(id: 'sso-2', tenantId: 'ten-west', providerCode: 'okta', displayName: 'Okta Workforce SAML', protocol: 'saml', issuer: 'https://westside.okta.com/sso/saml', emailDomains: ['westsideprep.org'], encryptionKeyId: 'kms-2025-legacy'),
      TenantSsoConnection(id: 'sso-3', tenantId: 'ten-hrz', providerCode: 'entra', displayName: 'Microsoft Entra ID', protocol: 'oidc', issuer: 'https://login.microsoftonline.com/common/v2.0', emailDomains: ['horizonrev.com'], encryptionKeyId: 'kms-2026-q4'),
    ];

    final apis = [
      ResourceApi(id: 'api-school', applicationId: 'app-school', name: 'CampusGrid Core API', identifier: 'https://api.campusgrid.app/v2', audience: 'campusgrid-api', ttlSeconds: 600, tokenFormat: 'jwt', scopes: ['students:read', 'grades:write', 'attendance:mark']),
      ResourceApi(id: 'api-crm', applicationId: 'app-crm', name: 'RevenueCRM Billing API', identifier: 'https://api.revenuecrm.io/v1', audience: 'revenuecrm-api', ttlSeconds: 900, tokenFormat: 'jwt', scopes: ['deals:read', 'invoices:write']),
      ResourceApi(id: 'api-plat', applicationId: 'app-platform', name: 'Platform Control API', identifier: 'https://admin.keyline.io/internal', audience: 'keyline-control', ttlSeconds: 300, tokenFormat: 'opaque', scopes: ['keys:rotate', 'tenants:suspend']),
    ];

    final clients = [
      OAuthClient(clientId: 'campusgrid-web', applicationId: 'app-school', name: 'CampusGrid Web Portal', profile: ClientProfile.web, kind: ClientKind.confidential, authMethod: 'client_secret_basic', pkceRequired: true, redirectUris: ['https://campusgrid.app/oauth/callback'], grantTypes: ['authorization_code', 'refresh_token'], encryptionKeyId: 'kms-2026-q4', linkedApiIds: ['api-school']),
      OAuthClient(clientId: 'campusgrid-flutter', applicationId: 'app-school', name: 'CampusGrid Flutter Native', profile: ClientProfile.native, kind: ClientKind.publicClient, authMethod: 'none', pkceRequired: true, redirectUris: ['com.keyline.auth:/oauth2redirect', 'http://127.0.0.1:43821/cb'], grantTypes: ['authorization_code', 'refresh_token'], linkedApiIds: ['api-school']),
      OAuthClient(clientId: 'crm-billing-sync', applicationId: 'app-crm', tenantId: 'ten-hrz', name: 'CRM Sync Daemon (M2M)', profile: ClientProfile.api, kind: ClientKind.confidential, authMethod: 'client_secret_post', pkceRequired: false, redirectUris: const [], grantTypes: ['client_credentials'], encryptionKeyId: 'kms-2025-legacy', linkedApiIds: ['api-crm']),
      OAuthClient(clientId: 'keyline-admin-web', applicationId: 'app-platform', name: 'Platform Admin Console', profile: ClientProfile.web, kind: ClientKind.confidential, authMethod: 'client_secret_basic', pkceRequired: true, redirectUris: ['https://admin.keyline.io/callback'], grantTypes: ['authorization_code'], encryptionKeyId: 'kms-2026-q4', linkedApiIds: ['api-plat']),
    ];

    final oidcConfig = OidcConfig(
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

    final users = [
      AuthUser(id: 'u-ops', email: 'maya.patel@keyline.io', displayName: 'Maya Patel', mfaEnrolled: true, hasPlatformRole: true, version: 3),
      AuthUser(id: 'u-op2', email: 'ops.backup@keyline.io', displayName: 'Liam OConnor', mfaEnrolled: false, hasPlatformRole: true, version: 1),
      AuthUser(id: 'u-priya', email: 'priya.nair@oakridge.edu', displayName: 'Priya Nair', mfaEnrolled: true, version: 2),
      AuthUser(id: 'u-dan', email: 'daniel.chen@westsideprep.org', displayName: 'Daniel Chen', mfaEnrolled: false, locked: true, failedCount: 6, version: 2),
      AuthUser(id: 'u-elena', email: 'elena.rossi@horizonrev.com', displayName: 'Elena Rossi', mfaEnrolled: true, version: 1),
    ];

    final memberships = [
      TenantMembership(id: 'mem-1', userId: 'u-priya', applicationId: 'app-school', tenantId: 'ten-oak', source: 'sso', isDefault: true),
      TenantMembership(id: 'mem-2', userId: 'u-priya', applicationId: 'app-school', tenantId: 'ten-west', source: 'invite'),
      TenantMembership(id: 'mem-3', userId: 'u-dan', applicationId: 'app-school', tenantId: 'ten-west', source: 'signup', isDefault: true),
      TenantMembership(id: 'mem-4', userId: 'u-elena', applicationId: 'app-crm', tenantId: 'ten-hrz', source: 'crm_sync', isDefault: true),
    ];

    final operatorRoles = [
      PlatformOperatorRole(userId: 'u-ops', roleCode: 'platform_super_admin', reason: 'Primary security owner', expiresAt: '2028-01-01'),
      PlatformOperatorRole(userId: 'u-op2', roleCode: 'platform_tenant_operator', reason: 'On-call rotation', expiresAt: '2027-06-30'),
    ];

    final credentials = [
      UserCredential(id: 'cr-1', userId: 'u-ops', type: 'passkey', label: 'MacBook Pro Touch ID', createdAt: '2026-01-12', lastUsedAt: 'Today 08:42'),
      UserCredential(id: 'cr-2', userId: 'u-ops', type: 'password', label: 'Argon2id Password', createdAt: '2025-11-04', lastUsedAt: 'Yesterday'),
      UserCredential(id: 'cr-3', userId: 'u-priya', type: 'sso', label: 'Google Workspace Federated', createdAt: '2026-02-19', lastUsedAt: 'Today 08:15'),
      UserCredential(id: 'cr-4', userId: 'u-dan', type: 'password', label: 'Argon2id Password', createdAt: '2025-09-22', lastUsedAt: 'Today 07:58'),
      UserCredential(id: 'cr-5', userId: 'u-elena', type: 'passkey', label: 'YubiKey 5C NFC', createdAt: '2026-03-08', lastUsedAt: 'Today 08:30'),
    ];

    final mfaFactors = [
      UserMfaFactor(id: 'mfa-1', userId: 'u-ops', factorType: 'passkey', label: 'MacBook Pro Touch ID', verified: true, isPrimary: true),
      UserMfaFactor(id: 'mfa-2', userId: 'u-ops', factorType: 'totp', label: '1Password TOTP Vault', verified: true),
      UserMfaFactor(id: 'mfa-3', userId: 'u-priya', factorType: 'totp', label: 'Google Authenticator', verified: true, isPrimary: true),
      UserMfaFactor(id: 'mfa-4', userId: 'u-elena', factorType: 'passkey', label: 'YubiKey 5C NFC', verified: true, isPrimary: true),
      UserMfaFactor(id: 'mfa-5', userId: 'u-elena', factorType: 'recovery_codes', label: '10 Printed Backup Codes', verified: false),
    ];

    final sessions = [
      AuthSessionRecord(sessionId: 'sess-901', userId: 'u-ops', userName: 'Maya Patel', applicationId: 'app-platform', clientId: 'keyline-admin-web', deviceName: 'Chrome · Windows 11', ipAddress: '10.14.2.88', oidcSessionUid: 'sid-a84f', amr: ['pwd', 'webauthn']),
      AuthSessionRecord(sessionId: 'sess-902', userId: 'u-priya', userName: 'Priya Nair', applicationId: 'app-school', tenantId: 'ten-oak', clientId: 'campusgrid-flutter', deviceName: 'Pixel 9 · Android 15', ipAddress: '172.16.40.12', oidcSessionUid: 'sid-c32e', amr: ['sso', 'totp']),
      AuthSessionRecord(sessionId: 'sess-903', userId: 'u-elena', userName: 'Elena Rossi', applicationId: 'app-crm', tenantId: 'ten-hrz', clientId: 'crm-billing-sync', deviceName: 'iPad Pro · Safari', ipAddress: '198.51.100.7', oidcSessionUid: 'sid-e19a', amr: ['webauthn']),
    ];

    final loginAttempts = [
      LoginAttemptRecord(email: 'maya.patel@keyline.io', method: 'passkey', clientId: 'keyline-admin-web', succeeded: true, timestamp: '08:42:10'),
      LoginAttemptRecord(email: 'priya.nair@oakridge.edu', method: 'sso', clientId: 'campusgrid-flutter', succeeded: true, timestamp: '08:15:44'),
      LoginAttemptRecord(email: 'daniel.chen@westsideprep.org', method: 'password', clientId: 'campusgrid-web', succeeded: false, failureReason: 'account_locked', timestamp: '07:58:02'),
      LoginAttemptRecord(email: 'ops.backup@keyline.io', method: 'password', clientId: 'keyline-admin-web', succeeded: false, failureReason: 'mfa_required', timestamp: '07:41:19'),
    ];

    const securityEvents = [
      SecurityEventLog(eventType: 'mfa_verified', userLabel: 'Maya Patel', details: 'WebAuthn Touch ID assertion verified for Platform Console', occurredAt: '08:42:10'),
      SecurityEventLog(eventType: 'account_locked', userLabel: 'Daniel Chen', details: 'Exceeded 5 failed password attempts — locked for 15 min', occurredAt: '07:58:02'),
      SecurityEventLog(eventType: 'key_rotated', userLabel: 'Maya Patel', details: 'Promoted kms-2026-q4 active; 3 legacy rows queued', occurredAt: '06:30:00'),
      SecurityEventLog(eventType: 'client_linked', userLabel: 'Platform', details: 'Linked campusgrid-flutter to CampusGrid Core API', occurredAt: '05:12:41'),
    ];

    final outboxEvents = [
      OutboxEventLog(eventType: 'tenant.updated', aggregateType: 'tenant', version: 4, payload: '{"slug":"oakridge-intl","mfa_required":true}', published: true),
      OutboxEventLog(eventType: 'user.locked', aggregateType: 'user', version: 2, payload: '{"email":"daniel.chen@westsideprep.org","fails":6}', published: false),
      OutboxEventLog(eventType: 'key.rotation_started', aggregateType: 'encryption_key', version: 1, payload: '{"new_key":"kms-2026-q4","backlog":3}', published: false),
    ];

    final workflows = [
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
    ];

    return AuthState(
      themeMode: ThemeMode.light,
      activeRoute: '/overview',
      activeAppId: applications.first.id,
      applications: applications,
      tenants: tenants,
      domains: domains,
      ssoConnections: ssoConnections,
      tenantPolicies: tenantPolicies,
      clients: clients,
      apis: apis,
      oidcConfig: oidcConfig,
      users: users,
      credentials: credentials,
      mfaFactors: mfaFactors,
      memberships: memberships,
      operatorRoles: operatorRoles,
      sessions: sessions,
      loginAttempts: loginAttempts,
      encryptionKeys: encryptionKeys,
      signingKeys: signingKeys,
      securityEvents: List.of(securityEvents),
      outboxEvents: outboxEvents,
      workflows: workflows,
      workflowRuns: const [],
      platformPolicy: const SecurityPolicy(
        mfaRequired: true,
        passwordMinLength: 14,
        passwordHistoryCount: 12,
        lockoutThreshold: 4,
        lockoutMinutes: 30,
        passwordMaxAgeDays: 90,
        sessionIdleMinutes: 20,
        sessionMaxHours: 12,
      ),
      lastSelectedWorkflowId: workflows.first.id,
      lastSelectedNodeId: workflows.first.nodes.first.id,
    );
  }
}
