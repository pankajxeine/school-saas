import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import vm from 'node:vm';

interface AuthRulesApi {
  validRedirectUris: (profile: string, uris: string[]) => boolean;
  deriveClientProfile: (kind: string, pkce: boolean, uris: string[]) => string;
  validateOAuthClient: (input: Record<string, unknown>) => { ok: boolean; errors: string[]; profile: string };
  hasPlatformRole: (state: Record<string, unknown>, userId: string, nowMs?: number) => boolean;
  userHasMfa: (state: Record<string, unknown>, userId: string) => boolean;
  isLocked: (state: Record<string, unknown>, userId: string, nowMs?: number) => string | null;
  computeEffectivePolicy: (state: Record<string, unknown>, userId: string, nowMs?: number) => Record<string, unknown>;
  evaluateUserAccess: (
    state: Record<string, unknown>,
    userId: string,
    appId: string,
    tenantId: string | null,
    nowMs?: number
  ) => { allowed: boolean; reason: string | null; membership_id: string | null; mfa_required: boolean; mfa_enrolled: boolean };
  clientResourceScopes: (state: Record<string, unknown>, clientId: string, resourceId: string) => string[];
  computeReencryptionBacklog: (state: Record<string, unknown>) => Array<{ table_name: string; encryption_key_id: string; key_status: string; row_count: number }>;
  canRetireEncryptionKey: (state: Record<string, unknown>, keyId: string) => { allowed: boolean; row_count: number };
  canRemovePlatformRole: (state: Record<string, unknown>, userId: string, roleId: string, nowMs?: number) => boolean;
}

interface AuthSchemaCatalogApi {
  SCHEMA_STATS: { schema: string; version: string; tables: number; views: number; functions: number; triggers: number };
  DOMAINS: Array<{ id: string; tables: Array<{ name: string; kind: string }> }>;
  KEY_FUNCTIONS: Array<{ name: string }>;
  KEY_TRIGGERS: Array<{ name: string }>;
  ROLES_AND_GRANTS: Array<{ role: string }>;
}

function loadAuthModules() {
  const sandbox: Record<string, unknown> = {};
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  vm.runInNewContext(readFileSync(resolve('js/auth_rules.js'), 'utf-8'), sandbox);
  vm.runInNewContext(readFileSync(resolve('js/auth_schema_catalog.js'), 'utf-8'), sandbox);
  return {
    rules: sandbox.AuthRules as AuthRulesApi,
    catalog: sandbox.AuthSchemaCatalog as AuthSchemaCatalogApi,
  };
}

test('validRedirectUris mirrors fn_valid_redirect_uris across web, native, and api', () => {
  const { rules } = loadAuthModules();
  assert.equal(rules.validRedirectUris('web', ['https://app.example.com/cb', 'http://localhost:3000/cb', 'http://127.0.0.1:8080/auth']), true);
  assert.equal(rules.validRedirectUris('web', ['https://*.example.com/cb']), false);
  assert.equal(rules.validRedirectUris('web', ['https://app.example.com/cb#frag']), false);
  assert.equal(rules.validRedirectUris('web', ['http://insecure.example.com/cb']), false);
  assert.equal(rules.validRedirectUris('web', ['com.keyline.app:/oauth']), false);

  assert.equal(rules.validRedirectUris('native', ['com.keyline.app:/oauth/cb', 'http://[::1]:54321/cb', 'http://localhost:4000/cb', 'https://app.example.com/cb']), true);
  assert.equal(rules.validRedirectUris('native', ['com.keyline.app:/cb#hash']), false);
  assert.equal(rules.validRedirectUris('native', ['http://remote.example.com/cb']), false);

  assert.equal(rules.validRedirectUris('api', []), true);
  assert.equal(rules.validRedirectUris('api', ['https://api.example.com/cb']), false);
});

test('deriveClientProfile mirrors fn_derive_client_profile', () => {
  const { rules } = loadAuthModules();
  assert.equal(rules.deriveClientProfile('confidential', false, []), 'api');
  assert.equal(rules.deriveClientProfile('public', true, ['com.keyline.mobile:/cb']), 'native');
  assert.equal(rules.deriveClientProfile('public', true, ['https://app.example.com/cb']), 'web');
  assert.equal(rules.deriveClientProfile('confidential', true, ['https://app.example.com/cb']), 'web');
});

test('validateOAuthClient enforces all oauth_clients CHECK constraints', () => {
  const { rules } = loadAuthModules();

  const validWeb = rules.validateOAuthClient({
    client_id: 'campusgrid-web',
    client_name: 'CampusGrid Web',
    application_id: 'app-1',
    client_profile: 'web',
    client_kind: 'confidential',
    pkce_required: true,
    token_endpoint_auth_method: 'client_secret_basic',
    redirect_uris: ['https://app.campusgrid.edu/callback'],
    grant_types: ['authorization_code', 'refresh_token'],
    scopes: ['openid', 'profile', 'school:read'],
  });
  assert.equal(validWeb.ok, true);

  const badPrivateKeyJwt = rules.validateOAuthClient({
    client_id: 'svc-worker',
    client_name: 'Worker',
    application_id: 'app-1',
    client_profile: 'api',
    client_kind: 'confidential',
    token_endpoint_auth_method: 'private_key_jwt',
    redirect_uris: [],
    grant_types: ['client_credentials'],
  });
  assert.equal(badPrivateKeyJwt.ok, false);
  assert.ok(badPrivateKeyJwt.errors.some((e) => e.includes('jwks')));

  const badApi = rules.validateOAuthClient({
    client_id: 'bad-api',
    client_name: 'Bad API',
    application_id: 'app-1',
    client_profile: 'api',
    client_kind: 'public',
    token_endpoint_auth_method: 'none',
    redirect_uris: ['https://example.com/cb'],
    grant_types: ['authorization_code'],
  });
  assert.equal(badApi.ok, false);
  assert.ok(badApi.errors.some((e) => e.includes('confidential')));
  assert.ok(badApi.errors.some((e) => e.includes('zero redirect URIs')));
  assert.ok(badApi.errors.some((e) => e.includes('client_credentials')));

  const badNative = rules.validateOAuthClient({
    client_id: 'bad-native',
    client_name: 'Bad Native',
    application_id: 'app-1',
    client_profile: 'native',
    client_kind: 'public',
    pkce_required: false,
    token_endpoint_auth_method: 'none',
    redirect_uris: ['com.keyline.app:/cb'],
    grant_types: ['authorization_code'],
  });
  assert.equal(badNative.ok, false);
  assert.ok(badNative.errors.some((e) => e.includes('PKCE')));

  const badWildcard = rules.validateOAuthClient({
    client_id: 'wild-web',
    client_name: 'Wildcard Web',
    application_id: 'app-1',
    client_profile: 'web',
    client_kind: 'public',
    pkce_required: true,
    token_endpoint_auth_method: 'none',
    redirect_uris: ['https://*.example.com/cb'],
    grant_types: ['authorization_code'],
  });
  assert.equal(badWildcard.ok, false);
  assert.ok(badWildcard.errors.some((e) => e.includes('Invalid redirect URI')));
});

test('computeEffectivePolicy picks strictest policy across active tenants and platform role', () => {
  const { rules } = loadAuthModules();
  const now = Date.parse('2026-12-19T12:00:00Z');
  const state = {
    tenants: [
      { tenant_id: 't1', status: 'active' },
      { tenant_id: 't2', status: 'active' },
      { tenant_id: 't3', status: 'suspended' },
    ],
    tenant_memberships: [
      { auth_user_id: 'u1', tenant_id: 't1', status: 'active' },
      { auth_user_id: 'u1', tenant_id: 't2', status: 'active' },
      { auth_user_id: 'u1', tenant_id: 't3', status: 'active' },
    ],
    tenant_security_policies: [
      { tenant_id: 't1', mfa_required: false, password_min_length: 12, password_history_count: 5, password_max_age_days: 180, lockout_threshold: 6, lockout_minutes: 15 },
      { tenant_id: 't2', mfa_required: true, password_min_length: 14, password_history_count: 8, password_max_age_days: 90, lockout_threshold: 4, lockout_minutes: 30 },
      { tenant_id: 't3', mfa_required: false, password_min_length: 30, password_history_count: 20, password_max_age_days: 7, lockout_threshold: 1, lockout_minutes: 999 },
    ],
    platform_user_roles: [{ user_id: 'u1', platform_role_id: 'r1', expires_at: '2026-12-20T00:00:00Z' }],
    platform_security_policy: { mfa_required: true, password_min_length: 16, password_history_count: 10, password_max_age_days: 60, lockout_threshold: 3, lockout_minutes: 45 },
  };
  const eff = rules.computeEffectivePolicy(state, 'u1', now);
  assert.equal(eff.mfa_required, true);
  assert.equal(eff.password_min_length, 16);
  assert.equal(eff.password_history_count, 10);
  assert.equal(eff.password_max_age_days, 60);
  assert.equal(eff.lockout_threshold, 3);
  assert.equal(eff.lockout_minutes, 45);
  assert.equal(eff.policy_count, 3); // t1, t2, platform (suspended t3 excluded)
});

test('evaluateUserAccess mirrors fn_user_access across tenant and platform apps', () => {
  const { rules } = loadAuthModules();
  const now = Date.parse('2026-12-19T12:00:00Z');
  const state = {
    users: [
      { user_id: 'u-ok', status: 'active' },
      { user_id: 'u-op', status: 'active' },
      { user_id: 'u-lock', status: 'active' },
      { user_id: 'u-susp', status: 'suspended' },
    ],
    user_signin_states: [
      { user_id: 'u-lock', locked_until: '2026-12-19T12:20:00Z' },
    ],
    applications: [
      { application_id: 'app-t', application_kind: 'tenant', status: 'active' },
      { application_id: 'app-p', application_kind: 'platform', status: 'active' },
      { application_id: 'app-off', application_kind: 'tenant', status: 'suspended' },
    ],
    tenants: [
      { tenant_id: 'ten-ok', application_id: 'app-t', status: 'active' },
      { tenant_id: 'ten-susp', application_id: 'app-t', status: 'suspended' },
    ],
    tenant_memberships: [
      { membership_id: 'm1', auth_user_id: 'u-ok', application_id: 'app-t', tenant_id: 'ten-ok', status: 'active' },
    ],
    tenant_security_policies: [
      { tenant_id: 'ten-ok', mfa_required: true, allowed_login_methods: ['password'], session_idle_minutes: 30, session_max_hours: 8, step_up_minutes: 10 },
    ],
    platform_user_roles: [{ user_id: 'u-op', platform_role_id: 'pr1', expires_at: null }],
    platform_security_policy: { mfa_required: true, allowed_login_methods: ['passkey'], session_idle_minutes: 15, session_max_hours: 4, step_up_minutes: 5 },
    mfa_factors: [{ user_id: 'u-ok', verified_at: '2026-01-01T00:00:00Z', revoked_at: null }],
    webauthn_credentials: [],
  };

  const okTenant = rules.evaluateUserAccess(state, 'u-ok', 'app-t', 'ten-ok', now);
  assert.equal(okTenant.allowed, true);
  assert.equal(okTenant.reason, null);
  assert.equal(okTenant.membership_id, 'm1');
  assert.equal(okTenant.mfa_enrolled, true);
  assert.equal(okTenant.mfa_required, true);

  assert.equal(rules.evaluateUserAccess(state, 'u-ok', 'app-t', null, now).reason, 'tenant_required');
  assert.equal(rules.evaluateUserAccess(state, 'u-ok', 'app-t', 'ten-other', now).reason, 'tenant_mismatch');
  assert.equal(rules.evaluateUserAccess(state, 'u-ok', 'app-t', 'ten-susp', now).reason, 'tenant_suspended');
  assert.equal(rules.evaluateUserAccess(state, 'u-op', 'app-t', 'ten-ok', now).reason, 'no_membership');
  assert.equal(rules.evaluateUserAccess(state, 'u-ok', 'app-p', null, now).reason, 'no_platform_role');
  assert.equal(rules.evaluateUserAccess(state, 'u-op', 'app-p', 'ten-ok', now).reason, 'tenant_mismatch');
  assert.equal(rules.evaluateUserAccess(state, 'u-op', 'app-p', null, now).allowed, true);
  assert.equal(rules.evaluateUserAccess(state, 'u-lock', 'app-t', 'ten-ok', now).reason, 'locked');
  assert.equal(rules.evaluateUserAccess(state, 'u-susp', 'app-t', 'ten-ok', now).reason, 'suspended');
  assert.equal(rules.evaluateUserAccess(state, 'u-ok', 'app-off', 'ten-ok', now).reason, 'application_suspended');
});

test('clientResourceScopes enforces explicit allow-list or falls back to active API scopes', () => {
  const { rules } = loadAuthModules();
  const state = {
    oauth_clients: [
      { client_id: 'c-all', status: 'active' },
      { client_id: 'c-lim', status: 'active' },
    ],
    resource_servers: [
      { resource_server_id: 'rs1', resource_identifier: 'https://api.example.com', status: 'active' },
    ],
    oauth_client_resources: [
      { client_id: 'c-all', resource_server_id: 'rs1', status: 'active' },
      { client_id: 'c-lim', resource_server_id: 'rs1', status: 'active' },
    ],
    resource_server_scopes: [
      { resource_server_id: 'rs1', scope_code: 'read', status: 'active' },
      { resource_server_id: 'rs1', scope_code: 'write', status: 'active' },
      { resource_server_id: 'rs1', scope_code: 'old', status: 'deprecated' },
    ],
    oauth_client_scopes: [
      { client_id: 'c-lim', resource_server_id: 'rs1', scope_code: 'read' },
    ],
  };
  assert.deepEqual(Array.from(rules.clientResourceScopes(state, 'c-all', 'https://api.example.com')), ['read', 'write']);
  assert.deepEqual(Array.from(rules.clientResourceScopes(state, 'c-lim', 'https://api.example.com')), ['read']);
  assert.deepEqual(Array.from(rules.clientResourceScopes(state, 'missing', 'https://api.example.com')), []);
});

test('computeReencryptionBacklog and canRetireEncryptionKey guard key retirement', () => {
  const { rules } = loadAuthModules();
  const state = {
    encryption_keys: [
      { key_id: 'k1', status: 'decrypt_only' },
      { key_id: 'k2', status: 'active' },
      { key_id: 'k3', status: 'decrypt_only' },
    ],
    mfa_factors: [{ encryption_key_id: 'k1' }, { encryption_key_id: 'k2' }],
    oauth_clients: [{ encryption_key_id: 'k1' }],
    tenant_sso_connections: [],
    signing_keys: [],
  };
  const backlog = rules.computeReencryptionBacklog(state);
  assert.equal(backlog.length, 2);
  assert.equal(rules.canRetireEncryptionKey(state, 'k1').allowed, false);
  assert.equal(rules.canRetireEncryptionKey(state, 'k1').row_count, 2);
  assert.equal(rules.canRetireEncryptionKey(state, 'k3').allowed, true);
});

test('canRemovePlatformRole prevents removing last active platform_super_admin', () => {
  const { rules } = loadAuthModules();
  const now = Date.parse('2026-12-19T12:00:00Z');
  const state = {
    platform_roles: [
      { platform_role_id: 'r-super', role_code: 'platform_super_admin' },
      { platform_role_id: 'r-ops', role_code: 'platform_tenant_operator' },
    ],
    users: [
      { user_id: 'u1', status: 'active' },
      { user_id: 'u2', status: 'suspended' },
      { user_id: 'u3', status: 'active' },
    ],
    platform_user_roles: [
      { user_id: 'u1', platform_role_id: 'r-super', expires_at: null },
      { user_id: 'u2', platform_role_id: 'r-super', expires_at: null },
      { user_id: 'u3', platform_role_id: 'r-super', expires_at: '2026-12-01T00:00:00Z' },
      { user_id: 'u1', platform_role_id: 'r-ops', expires_at: null },
    ],
  };
  assert.equal(rules.canRemovePlatformRole(state, 'u1', 'r-super', now), false);
  assert.equal(rules.canRemovePlatformRole(state, 'u1', 'r-ops', now), true);

  state.users[2].status = 'active';
  state.platform_user_roles[2].expires_at = '2026-12-30T00:00:00Z';
  assert.equal(rules.canRemovePlatformRole(state, 'u1', 'r-super', now), true);
});

test('auth_schema_catalog matches table/view/function/trigger counts in auth_34183b70.sql', () => {
  const { catalog } = loadAuthModules();
  const sqlRaw = readFileSync(resolve('public/assets/aistudio/auth_34183b70.sql'), 'utf-8');
  const sqlNoComments = sqlRaw
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/--.*$/gm, '');

  const tableMatches = sqlNoComments.match(/\bCREATE\s+TABLE\b/gi) || [];
  const viewMatches = sqlNoComments.match(/\bCREATE\s+(?:OR\s+REPLACE\s+)?VIEW\b/gi) || [];
  const fnMatches = sqlNoComments.match(/\bCREATE\s+(?:OR\s+REPLACE\s+)?FUNCTION\b/gi) || [];
  const trigMatches = sqlNoComments.match(/\bCREATE\s+TRIGGER\b/gi) || [];

  assert.equal(catalog.SCHEMA_STATS.tables, tableMatches.length);
  assert.equal(catalog.SCHEMA_STATS.views, viewMatches.length);
  assert.equal(catalog.SCHEMA_STATS.functions, fnMatches.length);
  assert.equal(catalog.SCHEMA_STATS.triggers, trigMatches.length);

  const catalogTables = catalog.DOMAINS.flatMap((d) => d.tables).filter((t) => t.kind === 'table');
  const catalogViews = catalog.DOMAINS.flatMap((d) => d.tables).filter((t) => t.kind === 'view');
  assert.equal(catalogTables.length, catalog.SCHEMA_STATS.tables);
  assert.equal(catalogViews.length, catalog.SCHEMA_STATS.views);
  assert.equal(catalog.ROLES_AND_GRANTS.length, 3);
});
