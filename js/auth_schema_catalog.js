/* Complete metadata catalog of auth_schema v4 extracted from public/assets/aistudio/auth_34183b70.sql. */
(function (root) {
  'use strict';

  var SCHEMA_STATS = {
    schema: 'auth_schema',
    version: 'v4',
    tables: 37,
    views: 1,
    functions: 52,
    triggers: 32,
  };

  var DOMAINS = [
    {
      id: 'encryption',
      title: 'Encryption & Signing Keys',
      description: 'AES-256-GCM key registry, re-encryption backlog tracking, and JWT token signing key lifecycle.',
      tables: [
        { name: 'encryption_key', kind: 'table', key: 'key_id', purpose: 'Active, decrypt_only, and retired application-held keys referenced by secret columns.' },
        { name: 'signing_keys', kind: 'table', key: 'key_id', purpose: 'RS256/PS256/ES256/EdDSA keys progressing next -> active -> retiring -> retired.' },
        { name: 'v_reencryption_backlog', kind: 'view', key: 'table_name, encryption_key_id', purpose: 'Counts rows still encrypted by decrypt_only keys before retirement is allowed.' },
      ],
    },
    {
      id: 'identity',
      title: 'Users, Credentials & MFA',
      description: 'Global identities (one per email), password hashes, passkeys, TOTP seeds, and upstream IdP links.',
      tables: [
        { name: 'users', kind: 'table', key: 'user_id', purpose: 'Global identity row with version counter and soft-delete erasure support.' },
        { name: 'user_credentials', kind: 'table', key: 'user_id', purpose: 'Argon2id/scrypt/bcrypt PHC password hashes with policy-driven expiry.' },
        { name: 'password_history', kind: 'table', key: 'user_id, retired_at', purpose: 'Append-only retired hashes trimmed by strictest effective policy.' },
        { name: 'external_identities', kind: 'table', key: 'external_identity_id', purpose: 'Links a global user to an upstream OIDC/SAML subject.' },
        { name: 'mfa_factors', kind: 'table', key: 'factor_id', purpose: 'Encrypted TOTP seeds with replay step protection.' },
        { name: 'mfa_recovery_codes', kind: 'table', key: 'recovery_code_id', purpose: 'Single-use SHA-256 backup code hashes grouped by batch.' },
        { name: 'webauthn_credentials', kind: 'table', key: 'webauthn_credential_id', purpose: 'Passkeys and hardware security keys with clone-detecting sign_count.' },
        { name: 'pending_mfa_challenges', kind: 'table', key: 'interaction_uid', purpose: 'Short-lived second-factor verification step capped at 5 attempts.' },
      ],
    },
    {
      id: 'sessions',
      title: 'Sign-In, Lockout & Sessions',
      description: 'Append-only sign-in logs driving automatic lockout, visible device sessions, and single-use tokens.',
      tables: [
        { name: 'login_attempts', kind: 'table', key: 'attempt_id', purpose: 'Append-only sign-in history updating user_signin_state via trigger.' },
        { name: 'user_signin_state', kind: 'table', key: 'user_id', purpose: 'Hot failed_count and time-bound locked_until off the users table.' },
        { name: 'auth_sessions', kind: 'table', key: 'session_id', purpose: 'User-visible device sessions linked bidirectionally via oidc_session_uid.' },
        { name: 'one_time_tokens', kind: 'table', key: 'token_id', purpose: 'Hashed password reset, verification, invitation, and email OTP tokens.' },
        { name: 'oidc_artifacts', kind: 'table', key: 'artifact_id', purpose: 'oidc-provider storage indexed by generated account_id, session_uid, client_id.' },
      ],
    },
    {
      id: 'tenancy',
      title: 'Applications, Tenants & Policies',
      description: 'Strict application -> tenant ownership, platform apps without tenants, custom domains, SSO, and policies.',
      tables: [
        { name: 'application', kind: 'table', key: 'application_id', purpose: 'Product registry: tenant-kind apps vs platform-kind consoles (no tenants).' },
        { name: 'tenant', kind: 'table', key: 'tenant_id', purpose: 'Customer workspace belonging to ONE application (synced via crm_tenant_id).' },
        { name: 'tenant_security_policy', kind: 'table', key: 'tenant_id', purpose: 'Per-tenant MFA, login methods, password, lockout, and session rules.' },
        { name: 'platform_security_policy', kind: 'table', key: 'singleton', purpose: 'Singleton policy enforcing MFA for platform operators.' },
        { name: 'tenant_domain', kind: 'table', key: 'tenant_domain_id', purpose: 'Platform and DNS-TXT verified custom domains for tenant discovery.' },
        { name: 'tenant_sso_connection', kind: 'table', key: 'sso_connection_id', purpose: 'Tenant OIDC/SAML upstream IdP config with encrypted client secret.' },
        { name: 'tenant_sso_domain', kind: 'table', key: 'sso_connection_id, email_domain', purpose: 'Home-realm email domain routing to an upstream SSO connection.' },
        { name: 'tenant_membership', kind: 'table', key: 'membership_id', purpose: 'Sign-in gate membership per (application, tenant, user); no RBAC roles.' },
      ],
    },
    {
      id: 'oauth',
      title: 'OAuth Clients & Resource APIs',
      description: 'Profile-checked web, native, and api clients paired with audience-scoped resource servers.',
      tables: [
        { name: 'resource_servers', kind: 'table', key: 'resource_server_id', purpose: 'Protected APIs (shared or tenant-private) with JWT/opaque format and TTL.' },
        { name: 'resource_server_scopes', kind: 'table', key: 'resource_server_id, scope_code', purpose: 'Coarse API delegation scopes (never replacing tenant-local RBAC).' },
        { name: 'oauth_clients', kind: 'table', key: 'client_id', purpose: 'Web, native (public+PKCE), and api (confidential, no redirects) clients.' },
        { name: 'oauth_client_resources', kind: 'table', key: 'client_id, resource_server_id', purpose: 'Allowed API links enforced to match application and tenant scope.' },
        { name: 'oauth_client_scopes', kind: 'table', key: 'client_id, resource_server_id, scope_code', purpose: 'Optional least-privilege scope restriction per client and API.' },
      ],
    },
    {
      id: 'platform',
      title: 'Platform Operators & Audit',
      description: 'Global operator RBAC, super-admin guard, and immutable audit / security event logs.',
      tables: [
        { name: 'platform_role', kind: 'table', key: 'platform_role_id', purpose: 'System operator roles (platform_super_admin, platform_tenant_operator).' },
        { name: 'platform_permission', kind: 'table', key: 'platform_permission_id', purpose: '11 dotted permission codes governing platform management.' },
        { name: 'platform_role_permission', kind: 'table', key: 'platform_role_id, platform_permission_id', purpose: 'Maps operator permissions to platform roles.' },
        { name: 'platform_user_role', kind: 'table', key: 'user_id, platform_role_id', purpose: 'Operator assignments with optional JIT expires_at and last-admin guard.' },
        { name: 'platform_audit_log', kind: 'table', key: 'audit_id', purpose: 'Append-only operator action log with application/tenant context.' },
        { name: 'oauth_client_audit', kind: 'table', key: 'audit_id', purpose: 'Append-only client lifecycle history (never contains secrets).' },
        { name: 'security_event', kind: 'table', key: 'security_event_id', purpose: 'Append-only account security activity (password, MFA, passkeys, revocation).' },
      ],
    },
    {
      id: 'events',
      title: 'Transactional Outbox & CRM Sync',
      description: 'Reliable event publication out to apps/CRM and idempotent tenant/membership ingestion.',
      tables: [
        { name: 'outbox_event', kind: 'table', key: 'event_id', purpose: 'Versioned user.* and membership.* events relayed in occurred_at order.' },
        { name: 'inbox_event', kind: 'table', key: 'source, message_id', purpose: 'Deduplication table for CRM tenant.sync messages.' },
      ],
    },
  ];

  var KEY_FUNCTIONS = [
    { name: 'fn_user_access', args: '(user_id, application_id, tenant_id)', role: 'Sign-in gate checking user status, lockout, app/tenant status, platform role, membership, and MFA policy.' },
    { name: 'fn_effective_policy', args: '(user_id)', role: 'Computes strictest password, lockout, and MFA requirements across all active tenants plus platform policy.' },
    { name: 'fn_context_policy', args: '(application_id, tenant_id)', role: 'Returns allowed login methods, MFA requirement, idle/max session TTL, and step-up window for one sign-in.' },
    { name: 'fn_valid_redirect_uris', args: '(profile, uris[])', role: 'Rejects wildcards/fragments; enforces https/loopback for web, reverse-DNS/loopback/https for native, none for api.' },
    { name: 'fn_derive_client_profile', args: '(kind, pkce, redirect_uris[])', role: 'Derives web, native, or api profile when omitted on insert.' },
    { name: 'fn_client_resource_scopes', args: '(client_id, resource_identifier)', role: 'Resolves effective API scopes a client may request (explicit allow-list or all active scopes).' },
    { name: 'fn_revoke_user_sessions', args: '(user_id, reason)', role: 'Revokes auth_sessions, deletes oidc_artifacts and pending MFA challenges, and logs security_event.' },
    { name: 'fn_revoke_membership_sessions', args: '(user_id, app_id, tenant_id, reason)', role: 'Revokes sessions and grants for one application/tenant without ending other apps.' },
    { name: 'fn_revoke_tenant_sessions', args: '(tenant_id, reason)', role: 'Revokes all member sessions and private machine client tokens when a tenant suspends or archives.' },
    { name: 'fn_revoke_application_tokens', args: '(application_id, reason)', role: 'Revokes all sessions and tokens across an application when suspended or archived.' },
    { name: 'fn_rotate_encryption_key', args: '(new_key_id, key_ref)', role: 'Demotes active key to decrypt_only and activates the new AES-256-GCM key.' },
    { name: 'fn_delete_user', args: '(user_id)', role: 'GDPR erasure: anonymizes PII, deletes credentials/MFA/passkeys/links, revokes memberships & sessions.' },
    { name: 'fn_apply_tenant_event', args: '(msg_id, app_code, crm_tid, code, name, slug, status, ver)', role: 'Idempotent CRM -> auth tenant sync ignoring older versions via inbox_event.' },
    { name: 'fn_set_membership', args: '(app_code, crm_tid, user_id, status, is_default)', role: 'CRM -> auth sign-in membership upsert; suspending/revoking ends tokens immediately.' },
    { name: 'fn_remove_membership', args: '(app_code, crm_tid, user_id)', role: 'CRM -> auth deletes a membership and revokes associated tenant sessions.' },
    { name: 'fn_purge_expired', args: '(login_retention, limit)', role: 'Scheduled retention purge across artifacts, MFA challenges, tokens, old sessions, outbox, and login_attempts.' },
  ];

  var KEY_TRIGGERS = [
    { name: 'trg_updated_at', table: '10 tables', event: 'BEFORE UPDATE', effect: 'Keeps updated_at fresh via tg_set_updated_at().' },
    { name: 'trg_append_only', table: '5 log tables', event: 'BEFORE UPDATE', effect: 'Blocks mutation on login_attempts, audit logs, security_event, password_history.' },
    { name: 'trg_users_version', table: 'users', event: 'BEFORE UPDATE', effect: 'Monotonically increments version and stamps deleted_at.' },
    { name: 'trg_users_outbox', table: 'users', event: 'AFTER INSERT/UPDATE', effect: 'Emits user.upserted or user.deleted to outbox_event.' },
    { name: 'trg_users_status_changed', table: 'users', event: 'AFTER UPDATE status', effect: 'Logs security_event and revokes sessions/OTTs on suspend, lock, or delete.' },
    { name: 'trg_password_changed', table: 'user_credentials', event: 'AFTER UPDATE hash', effect: 'Archives old hash in password_history, logs event, revokes all sessions.' },
    { name: 'trg_login_attempts_track', table: 'login_attempts', event: 'AFTER INSERT', effect: 'Updates user_signin_state failed_count and sets time-bound locked_until.' },
    { name: 'trg_tenant_application_kind', table: 'tenant', event: 'BEFORE INSERT/UPDATE', effect: 'Prevents creating tenants under platform-kind applications.' },
    { name: 'trg_tenant_defaults', table: 'tenant', event: 'AFTER INSERT', effect: 'Creates default tenant_security_policy row automatically.' },
    { name: 'trg_oauth_client_resources_scope', table: 'oauth_client_resources', event: 'BEFORE INSERT/UPDATE', effect: 'Blocks cross-application API links and foreign tenant-private APIs.' },
    { name: 'trg_auth_sessions_revoked', table: 'auth_sessions', event: 'AFTER UPDATE revoked_at', effect: 'Deletes linked oidc-provider Session, grants, and tokens.' },
    { name: 'trg_encryption_key_lifecycle', table: 'encryption_key', event: 'BEFORE INSERT/UPDATE', effect: 'Blocks retiring any key still referenced in v_reencryption_backlog.' },
    { name: 'trg_platform_user_role_guard', table: 'platform_user_role', event: 'BEFORE DELETE', effect: 'Prevents removing the last active platform_super_admin.' },
  ];

  var ROLES_AND_GRANTS = [
    { role: 'auth_service', scope: 'Runtime auth server', access: 'DML on tables; NO UPDATE/DELETE on append-only logs; NO DELETE on encryption_key; EXECUTE on functions.' },
    { role: 'auth_readonly', scope: 'Support / reporting', access: 'Read-only views; NO access to password hashes, TOTP seeds, recovery codes, OTTs, client secrets, or private JWKs.' },
    { role: 'auth_crm_sync', scope: 'CRM control plane', access: 'EXECUTE only on fn_apply_tenant_event, fn_set_membership, fn_remove_membership.' },
  ];

  var api = {
    SCHEMA_STATS: SCHEMA_STATS,
    DOMAINS: DOMAINS,
    KEY_FUNCTIONS: KEY_FUNCTIONS,
    KEY_TRIGGERS: KEY_TRIGGERS,
    ROLES_AND_GRANTS: ROLES_AND_GRANTS,
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.AuthSchemaCatalog = api;
})(typeof window !== 'undefined' ? window : globalThis);
