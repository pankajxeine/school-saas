/* Keyline Auth — localStorage-backed state store faithfully mirroring auth_schema v4 triggers & events. */
(function (root) {
  'use strict';

  var STORAGE_KEY = 'keyline.auth.v4.state';
  var THEME_KEY = 'keyline.auth.theme';

  var idSeq = 500;
  function makeId(prefix) {
    idSeq += 1;
    var hex = (idSeq * 2654435761 >>> 0).toString(16).padStart(8, '0');
    return prefix + '-' + hex + '-' + Date.now().toString(16).slice(-4);
  }

  function nowIso() {
    return new Date().toISOString();
  }

  function addMinutesIso(mins) {
    return new Date(Date.now() + mins * 60000).toISOString();
  }

  function addDaysIso(days) {
    return new Date(Date.now() + days * 86400000).toISOString();
  }

  function seedState() {
    var createdBase = '2026-09-12T08:15:00.000Z';
    return {
      activeApplicationId: 'app-school',
      activeTenantId: 'ten-gwn',
      currentOperatorId: 'usr-priya',

      encryption_keys: [
        {
          key_id: 'primary',
          key_ref: 'env:AUTH_ENCRYPTION_KEY',
          algorithm: 'AES-256-GCM',
          status: 'decrypt_only',
          created_at: '2026-06-01T00:00:00.000Z',
          activated_at: '2026-06-01T00:00:00.000Z',
          retired_at: null,
        },
        {
          key_id: 'kms-2026-q4',
          key_ref: 'kms:arn:aws:kms:us-west-2:auth-key-2026q4',
          algorithm: 'AES-256-GCM',
          status: 'active',
          created_at: '2026-10-01T09:00:00.000Z',
          activated_at: '2026-10-01T09:05:00.000Z',
          retired_at: null,
        },
      ],

      signing_keys: [
        {
          key_id: 'sig-eddsa-2026-10',
          alg: 'EdDSA',
          status: 'active',
          active: true,
          private_ref: 'kms:auth-signing-eddsa-2026-10',
          encryption_key_id: null,
          public_jwk_preview: '{"kty":"OKP","crv":"Ed25519","kid":"sig-eddsa-2026-10","use":"sig"}',
          created_at: '2026-10-01T08:00:00.000Z',
          activated_at: '2026-10-01T08:30:00.000Z',
          retired_at: null,
        },
        {
          key_id: 'sig-es256-2026-12',
          alg: 'ES256',
          status: 'next',
          active: false,
          private_ref: 'private_jwk_ciphertext',
          encryption_key_id: 'kms-2026-q4',
          public_jwk_preview: '{"kty":"EC","crv":"P-256","kid":"sig-es256-2026-12","use":"sig"}',
          created_at: '2026-12-01T10:00:00.000Z',
          activated_at: null,
          retired_at: null,
        },
        {
          key_id: 'sig-rs256-2026-07',
          alg: 'RS256',
          status: 'retiring',
          active: false,
          private_ref: 'private_jwk_ciphertext',
          encryption_key_id: 'primary',
          public_jwk_preview: '{"kty":"RSA","kid":"sig-rs256-2026-07","alg":"RS256","use":"sig"}',
          created_at: '2026-07-01T08:00:00.000Z',
          activated_at: '2026-07-01T08:15:00.000Z',
          retired_at: null,
        },
      ],

      applications: [
        {
          application_id: 'app-school',
          application_code: 'campusgrid',
          application_name: 'CampusGrid School SaaS',
          application_kind: 'tenant',
          base_domain: 'campusgrid.app',
          status: 'active',
          description: 'Multi-tenant K-12 and higher-education platform (SIS, exams, fees, canteen).',
          created_at: createdBase,
          updated_at: '2026-12-10T14:20:00.000Z',
        },
        {
          application_id: 'app-health',
          application_code: 'medledger',
          application_name: 'MedLedger Health',
          application_kind: 'tenant',
          base_domain: 'medledger.io',
          status: 'active',
          description: 'Clinic EHR, scheduling, billing, and patient portal workspaces.',
          created_at: '2026-09-25T11:00:00.000Z',
          updated_at: '2026-12-04T09:10:00.000Z',
        },
        {
          application_id: 'app-shop',
          application_code: 'cartstack',
          application_name: 'CartStack Commerce',
          application_kind: 'tenant',
          base_domain: 'cartstack.store',
          status: 'active',
          description: 'Multi-storefront B2B/B2C commerce platform with private checkout APIs.',
          created_at: '2026-10-08T16:40:00.000Z',
          updated_at: '2026-11-29T18:05:00.000Z',
        },
        {
          application_id: 'app-crm',
          application_code: 'platform_crm',
          application_name: 'Platform CRM Console',
          application_kind: 'platform',
          base_domain: 'crm.keyline.internal',
          status: 'active',
          description: 'Internal control-plane application. No tenants — platform operators only.',
          created_at: '2026-06-01T00:00:00.000Z',
          updated_at: '2026-12-14T11:30:00.000Z',
        },
      ],

      tenants: [
        {
          tenant_id: 'ten-gwn',
          application_id: 'app-school',
          tenant_code: 'greenwood_north',
          tenant_name: 'Greenwood North',
          tenant_slug: 'greenwood-north',
          status: 'active',
          crm_tenant_id: 'crm-t-1001',
          source_version: 14,
          suspended_at: null,
          archived_at: null,
          created_at: '2026-09-14T09:00:00.000Z',
          updated_at: '2026-12-12T10:00:00.000Z',
        },
        {
          tenant_id: 'ten-gwc',
          application_id: 'app-school',
          tenant_code: 'greenwood_city',
          tenant_name: 'Greenwood City College',
          tenant_slug: 'greenwood-city',
          status: 'active',
          crm_tenant_id: 'crm-t-1002',
          source_version: 9,
          suspended_at: null,
          archived_at: null,
          created_at: '2026-09-20T09:00:00.000Z',
          updated_at: '2026-12-08T15:30:00.000Z',
        },
        {
          tenant_id: 'ten-oak',
          application_id: 'app-school',
          tenant_code: 'oakridge_intl',
          tenant_name: 'Oakridge International',
          tenant_slug: 'oakridge-intl',
          status: 'suspended',
          crm_tenant_id: 'crm-t-1003',
          source_version: 6,
          suspended_at: '2026-12-15T12:00:00.000Z',
          archived_at: null,
          created_at: '2026-10-02T10:00:00.000Z',
          updated_at: '2026-12-15T12:00:00.000Z',
        },
        {
          tenant_id: 'ten-hc1',
          application_id: 'app-health',
          tenant_code: 'harbor_clinic',
          tenant_name: 'Harborview Clinic',
          tenant_slug: 'harborview-clinic',
          status: 'active',
          crm_tenant_id: 'crm-t-2001',
          source_version: 11,
          suspended_at: null,
          archived_at: null,
          created_at: '2026-10-12T08:00:00.000Z',
          updated_at: '2026-12-10T11:45:00.000Z',
        },
        {
          tenant_id: 'ten-cs1',
          application_id: 'app-shop',
          tenant_code: 'northwind_supply',
          tenant_name: 'Northwind Supply Co.',
          tenant_slug: 'northwind-supply',
          status: 'active',
          crm_tenant_id: 'crm-t-3001',
          source_version: 5,
          suspended_at: null,
          archived_at: null,
          created_at: '2026-11-01T14:00:00.000Z',
          updated_at: '2026-12-03T16:15:00.000Z',
        },
      ],

      tenant_security_policies: [
        {
          tenant_id: 'ten-gwn',
          mfa_required: true,
          allowed_login_methods: ['password', 'sso', 'passkey'],
          password_min_length: 12,
          password_history_count: 6,
          password_max_age_days: 180,
          lockout_threshold: 5,
          lockout_minutes: 15,
          session_idle_minutes: 30,
          session_max_hours: 12,
          step_up_minutes: 15,
          updated_at: '2026-12-01T10:00:00.000Z',
        },
        {
          tenant_id: 'ten-gwc',
          mfa_required: false,
          allowed_login_methods: ['password', 'sso', 'email_otp'],
          password_min_length: 12,
          password_history_count: 5,
          password_max_age_days: 365,
          lockout_threshold: 6,
          lockout_minutes: 15,
          session_idle_minutes: 45,
          session_max_hours: 24,
          step_up_minutes: 15,
          updated_at: '2026-11-22T09:00:00.000Z',
        },
        {
          tenant_id: 'ten-oak',
          mfa_required: false,
          allowed_login_methods: ['password'],
          password_min_length: 10,
          password_history_count: 5,
          password_max_age_days: null,
          lockout_threshold: 5,
          lockout_minutes: 20,
          session_idle_minutes: 30,
          session_max_hours: 12,
          step_up_minutes: 15,
          updated_at: '2026-10-02T10:00:00.000Z',
        },
        {
          tenant_id: 'ten-hc1',
          mfa_required: true,
          allowed_login_methods: ['password', 'passkey', 'sso'],
          password_min_length: 14,
          password_history_count: 10,
          password_max_age_days: 90,
          lockout_threshold: 4,
          lockout_minutes: 30,
          session_idle_minutes: 15,
          session_max_hours: 8,
          step_up_minutes: 10,
          updated_at: '2026-12-05T13:00:00.000Z',
        },
        {
          tenant_id: 'ten-cs1',
          mfa_required: false,
          allowed_login_methods: ['password', 'email_otp'],
          password_min_length: 12,
          password_history_count: 5,
          password_max_age_days: null,
          lockout_threshold: 5,
          lockout_minutes: 15,
          session_idle_minutes: 60,
          session_max_hours: 24,
          step_up_minutes: 20,
          updated_at: '2026-11-01T14:00:00.000Z',
        },
      ],

      platform_security_policy: {
        singleton: true,
        mfa_required: true,
        allowed_login_methods: ['password', 'passkey', 'sso'],
        password_min_length: 14,
        password_history_count: 12,
        password_max_age_days: 90,
        lockout_threshold: 5,
        lockout_minutes: 30,
        session_idle_minutes: 30,
        session_max_hours: 12,
        step_up_minutes: 15,
        updated_at: '2026-11-18T08:00:00.000Z',
      },

      tenant_domains: [
        {
          tenant_domain_id: 'dom-1',
          application_id: 'app-school',
          tenant_id: 'ten-gwn',
          hostname: 'greenwood-north.campusgrid.app',
          domain_type: 'platform',
          is_verified: true,
          is_primary: true,
          verified_at: '2026-09-14T09:00:00.000Z',
          verification_token_hash: null,
        },
        {
          tenant_domain_id: 'dom-2',
          application_id: 'app-school',
          tenant_id: 'ten-gwn',
          hostname: 'portal.greenwoodnorth.edu',
          domain_type: 'custom',
          is_verified: false,
          is_primary: false,
          verified_at: null,
          verification_token_hash: 'sha256:9f4b2c...e119',
        },
        {
          tenant_domain_id: 'dom-3',
          application_id: 'app-school',
          tenant_id: 'ten-gwc',
          hostname: 'city.campusgrid.app',
          domain_type: 'platform',
          is_verified: true,
          is_primary: true,
          verified_at: '2026-09-20T09:00:00.000Z',
          verification_token_hash: null,
        },
        {
          tenant_domain_id: 'dom-4',
          application_id: 'app-health',
          tenant_id: 'ten-hc1',
          hostname: 'harborview.medledger.io',
          domain_type: 'platform',
          is_verified: true,
          is_primary: true,
          verified_at: '2026-10-12T08:00:00.000Z',
          verification_token_hash: null,
        },
        {
          tenant_domain_id: 'dom-5',
          application_id: 'app-shop',
          tenant_id: 'ten-cs1',
          hostname: 'northwind.cartstack.store',
          domain_type: 'platform',
          is_verified: true,
          is_primary: true,
          verified_at: '2026-11-01T14:00:00.000Z',
          verification_token_hash: null,
        },
      ],

      tenant_sso_connections: [
        {
          sso_connection_id: 'sso-gwn-google',
          tenant_id: 'ten-gwn',
          provider_code: 'google_workspace',
          protocol: 'oidc',
          display_name: 'Greenwood Google Workspace',
          issuer: 'https://accounts.google.com',
          client_id: '90421588-gwn.apps.googleusercontent.com',
          scopes: ['openid', 'profile', 'email'],
          enabled: true,
          jit_provisioning: true,
          trust_email: true,
          encryption_key_id: 'primary',
          email_domains: ['greenwoodnorth.edu'],
        },
        {
          sso_connection_id: 'sso-hc1-entra',
          tenant_id: 'ten-hc1',
          provider_code: 'microsoft_entra',
          protocol: 'oidc',
          display_name: 'Harborview Entra ID',
          issuer: 'https://login.microsoftonline.com/harborview/v2.0',
          client_id: 'hc1-entra-client-882',
          scopes: ['openid', 'profile', 'email'],
          enabled: true,
          jit_provisioning: false,
          trust_email: true,
          encryption_key_id: 'kms-2026-q4',
          email_domains: ['harborviewclinic.org'],
        },
      ],

      resource_servers: [
        {
          resource_server_id: 'rs-school-core',
          application_id: 'app-school',
          tenant_id: null,
          name: 'CampusGrid Core API',
          resource_identifier: 'https://api.campusgrid.app/v1',
          audience: 'campusgrid-core-api',
          access_token_ttl: 600,
          token_format: 'jwt',
          status: 'active',
          description: 'Shared API for SIS, attendance, exams, and fee ledgers.',
        },
        {
          resource_server_id: 'rs-school-gwn-pos',
          application_id: 'app-school',
          tenant_id: 'ten-gwn',
          name: 'Greenwood North Canteen POS API',
          resource_identifier: 'https://pos.greenwoodnorth.edu/api',
          audience: 'gwn-canteen-pos',
          access_token_ttl: 300,
          token_format: 'jwt',
          status: 'active',
          description: 'Tenant-private API restricted strictly to Greenwood North clients.',
        },
        {
          resource_server_id: 'rs-health-fhir',
          application_id: 'app-health',
          tenant_id: null,
          name: 'MedLedger FHIR API',
          resource_identifier: 'https://fhir.medledger.io/r4',
          audience: 'medledger-fhir',
          access_token_ttl: 300,
          token_format: 'jwt',
          status: 'active',
          description: 'HIPAA-scoped clinical records API with short 5-minute access token TTL.',
        },
        {
          resource_server_id: 'rs-crm-api',
          application_id: 'app-crm',
          tenant_id: null,
          name: 'Control Plane CRM API',
          resource_identifier: 'https://crm.keyline.internal/api',
          audience: 'platform-crm-api',
          access_token_ttl: 300,
          token_format: 'opaque',
          status: 'active',
          description: 'Operator-only tenant provisioning and subscription sync API.',
        },
      ],

      resource_server_scopes: [
        { resource_server_id: 'rs-school-core', scope_code: 'students:read', description: 'Read student profiles', is_default: true, status: 'active' },
        { resource_server_id: 'rs-school-core', scope_code: 'students:write', description: 'Update student enrollments', is_default: false, status: 'active' },
        { resource_server_id: 'rs-school-core', scope_code: 'finance:read', description: 'Read fee invoices', is_default: false, status: 'active' },
        { resource_server_id: 'rs-school-core', scope_code: 'finance:write', description: 'Post payment allocations', is_default: false, status: 'active' },
        { resource_server_id: 'rs-school-gwn-pos', scope_code: 'canteen:charge', description: 'Charge prepaid wallet', is_default: true, status: 'active' },
        { resource_server_id: 'rs-health-fhir', scope_code: 'patient:read', description: 'Read FHIR patient resource', is_default: true, status: 'active' },
        { resource_server_id: 'rs-health-fhir', scope_code: 'patient:write', description: 'Write clinical observations', is_default: false, status: 'active' },
        { resource_server_id: 'rs-crm-api', scope_code: 'tenants:sync', description: 'Push tenant events to auth_schema', is_default: true, status: 'active' },
      ],

      oauth_clients: [
        {
          client_id: 'campusgrid-web-portal',
          application_id: 'app-school',
          tenant_id: null,
          client_name: 'CampusGrid Web Portal',
          client_kind: 'confidential',
          client_profile: 'web',
          token_endpoint_auth_method: 'client_secret_basic',
          pkce_required: true,
          redirect_uris: ['https://campusgrid.app/oauth/callback', 'http://localhost:3000/callback'],
          post_logout_redirect_uris: ['https://campusgrid.app/logged-out'],
          grant_types: ['authorization_code', 'refresh_token'],
          response_types: ['code'],
          scopes: ['openid', 'profile', 'email'],
          allowed_cors_origins: ['https://campusgrid.app', 'http://localhost:3000'],
          is_first_party: true,
          service_user_id: null,
          refresh_token_ttl: 604800,
          encryption_key_id: 'primary',
          secret_rotated_at: '2026-09-18T12:00:00.000Z',
          status: 'active',
          description: 'Shared browser BFF client for all CampusGrid school tenants.',
        },
        {
          client_id: 'campusgrid-flutter-app',
          application_id: 'app-school',
          tenant_id: null,
          client_name: 'CampusGrid Mobile & Desktop (Flutter)',
          client_kind: 'public',
          client_profile: 'native',
          token_endpoint_auth_method: 'none',
          pkce_required: true,
          redirect_uris: ['app.campusgrid.mobile:/oauth2redirect', 'http://127.0.0.1:43821/callback'],
          post_logout_redirect_uris: ['app.campusgrid.mobile:/logout'],
          grant_types: ['authorization_code', 'refresh_token'],
          response_types: ['code'],
          scopes: ['openid', 'profile', 'email'],
          allowed_cors_origins: [],
          is_first_party: true,
          service_user_id: null,
          refresh_token_ttl: 2592000,
          encryption_key_id: null,
          secret_rotated_at: null,
          status: 'active',
          description: 'Cross-platform Flutter client for Android, iOS, macOS, and Windows.',
        },
        {
          client_id: 'gwn-canteen-sync-api',
          application_id: 'app-school',
          tenant_id: 'ten-gwn',
          client_name: 'Greenwood North POS Sync Worker',
          client_kind: 'confidential',
          client_profile: 'api',
          token_endpoint_auth_method: 'client_secret_post',
          pkce_required: false,
          redirect_uris: [],
          post_logout_redirect_uris: [],
          grant_types: ['client_credentials'],
          response_types: [],
          scopes: ['canteen:charge'],
          allowed_cors_origins: [],
          is_first_party: false,
          service_user_id: 'usr-svc-pos',
          refresh_token_ttl: null,
          encryption_key_id: 'kms-2026-q4',
          secret_rotated_at: '2026-11-28T07:30:00.000Z',
          status: 'active',
          description: 'Machine-to-machine worker syncing wallet charges for Greenwood North only.',
        },
        {
          client_id: 'medledger-web-ehr',
          application_id: 'app-health',
          tenant_id: null,
          client_name: 'MedLedger EHR Web App',
          client_kind: 'confidential',
          client_profile: 'web',
          token_endpoint_auth_method: 'private_key_jwt',
          jwks_uri: 'https://medledger.io/.well-known/client-jwks.json',
          pkce_required: true,
          redirect_uris: ['https://medledger.io/auth/callback'],
          post_logout_redirect_uris: ['https://medledger.io/'],
          grant_types: ['authorization_code', 'refresh_token'],
          response_types: ['code'],
          scopes: ['openid', 'profile', 'email'],
          allowed_cors_origins: ['https://medledger.io'],
          is_first_party: true,
          service_user_id: null,
          refresh_token_ttl: 28800,
          encryption_key_id: null,
          secret_rotated_at: null,
          status: 'active',
          description: 'Private-key JWT browser client for clinicians.',
        },
        {
          client_id: 'platform-crm-console',
          application_id: 'app-crm',
          tenant_id: null,
          client_name: 'Platform CRM Operator Console',
          client_kind: 'confidential',
          client_profile: 'web',
          token_endpoint_auth_method: 'client_secret_basic',
          pkce_required: true,
          redirect_uris: ['https://crm.keyline.internal/oauth/callback'],
          post_logout_redirect_uris: ['https://crm.keyline.internal/'],
          grant_types: ['authorization_code', 'refresh_token'],
          response_types: ['code'],
          scopes: ['openid', 'profile', 'email'],
          allowed_cors_origins: ['https://crm.keyline.internal'],
          is_first_party: true,
          service_user_id: null,
          refresh_token_ttl: 43200,
          encryption_key_id: 'kms-2026-q4',
          secret_rotated_at: '2026-12-02T11:00:00.000Z',
          status: 'active',
          description: 'Internal operator console authenticated under platform_security_policy.',
        },
      ],

      oauth_client_resources: [
        { client_id: 'campusgrid-web-portal', resource_server_id: 'rs-school-core', status: 'active' },
        { client_id: 'campusgrid-flutter-app', resource_server_id: 'rs-school-core', status: 'active' },
        { client_id: 'gwn-canteen-sync-api', resource_server_id: 'rs-school-gwn-pos', status: 'active' },
        { client_id: 'medledger-web-ehr', resource_server_id: 'rs-health-fhir', status: 'active' },
        { client_id: 'platform-crm-console', resource_server_id: 'rs-crm-api', status: 'active' },
      ],

      oauth_client_scopes: [
        { client_id: 'campusgrid-flutter-app', resource_server_id: 'rs-school-core', scope_code: 'students:read' },
        { client_id: 'campusgrid-flutter-app', resource_server_id: 'rs-school-core', scope_code: 'finance:read' },
      ],

      users: [
        {
          user_id: 'usr-priya',
          email_normalized: 'priya.raman@greenwoodnorth.edu',
          email_verified_at: '2026-09-15T10:00:00.000Z',
          phone_e164: '+15035550198',
          username: 'priya.raman',
          display_name: 'Priya Raman',
          locale: 'en-US',
          timezone: 'America/Los_Angeles',
          status: 'active',
          hash_algorithm: 'argon2id',
          must_change: false,
          last_login_at: '2026-12-19T08:42:00.000Z',
          version: 7,
          deleted_at: null,
        },
        {
          user_id: 'usr-daniel',
          email_normalized: 'daniel.chen@example.org',
          email_verified_at: '2026-09-18T11:20:00.000Z',
          phone_e164: '+15035550142',
          username: 'daniel.chen',
          display_name: 'Daniel Chen',
          locale: 'en-US',
          timezone: 'America/Los_Angeles',
          status: 'active',
          hash_algorithm: 'argon2id',
          must_change: false,
          last_login_at: '2026-12-18T19:12:00.000Z',
          version: 3,
          deleted_at: null,
        },
        {
          user_id: 'usr-isabella',
          email_normalized: 'isabella.rossi@greenwoodcity.edu',
          email_verified_at: '2026-09-24T09:05:00.000Z',
          phone_e164: '+12065550181',
          username: 'isabella.rossi',
          display_name: 'Isabella Rossi',
          locale: 'en-US',
          timezone: 'America/Los_Angeles',
          status: 'active',
          hash_algorithm: 'argon2id',
          must_change: false,
          last_login_at: '2026-12-19T07:55:00.000Z',
          version: 4,
          deleted_at: null,
        },
        {
          user_id: 'usr-dr-patel',
          email_normalized: 'arjun.patel@harborviewclinic.org',
          email_verified_at: '2026-10-14T14:00:00.000Z',
          phone_e164: '+14155550134',
          username: 'dr.patel',
          display_name: 'Dr. Arjun Patel',
          locale: 'en-US',
          timezone: 'America/Los_Angeles',
          status: 'active',
          hash_algorithm: 'argon2id',
          must_change: false,
          last_login_at: '2026-12-19T09:01:00.000Z',
          version: 5,
          deleted_at: null,
        },
        {
          user_id: 'usr-marcus',
          email_normalized: 'marcus.lee@oakridge.edu',
          email_verified_at: '2026-10-05T08:00:00.000Z',
          phone_e164: null,
          username: 'marcus.lee',
          display_name: 'Marcus Lee',
          locale: 'en-GB',
          timezone: 'Europe/London',
          status: 'active',
          hash_algorithm: 'bcrypt',
          must_change: true,
          last_login_at: '2026-12-14T16:30:00.000Z',
          version: 2,
          deleted_at: null,
        },
        {
          user_id: 'usr-svc-pos',
          email_normalized: 'svc-pos@greenwoodnorth.edu',
          email_verified_at: '2026-10-01T00:00:00.000Z',
          phone_e164: null,
          username: 'svc.gwn.pos',
          display_name: 'GWN Canteen Service Account',
          locale: 'en-US',
          timezone: 'UTC',
          status: 'active',
          hash_algorithm: 'argon2id',
          must_change: false,
          last_login_at: null,
          version: 1,
          deleted_at: null,
        },
      ],

      mfa_factors: [
        {
          factor_id: 'mfa-priya-1',
          user_id: 'usr-priya',
          factor_type: 'totp',
          label: '1Password Authenticator',
          encryption_key_id: 'primary',
          verified_at: '2026-09-16T08:00:00.000Z',
          last_used_at: '2026-12-19T08:42:00.000Z',
          revoked_at: null,
        },
        {
          factor_id: 'mfa-patel-1',
          user_id: 'usr-dr-patel',
          factor_type: 'totp',
          label: 'Clinic Auth App',
          encryption_key_id: 'kms-2026-q4',
          verified_at: '2026-10-14T15:00:00.000Z',
          last_used_at: '2026-12-19T09:01:00.000Z',
          revoked_at: null,
        },
      ],

      webauthn_credentials: [
        {
          webauthn_credential_id: 'pk-priya-1',
          user_id: 'usr-priya',
          label: 'MacBook Pro Touch ID',
          transports: ['internal'],
          sign_count: 42,
          backup_eligible: true,
          created_at: '2026-11-03T09:00:00.000Z',
          last_used_at: '2026-12-18T17:20:00.000Z',
          revoked_at: null,
        },
        {
          webauthn_credential_id: 'pk-patel-1',
          user_id: 'usr-dr-patel',
          label: 'YubiKey 5C NFC',
          transports: ['usb', 'nfc'],
          sign_count: 19,
          backup_eligible: false,
          created_at: '2026-10-20T11:00:00.000Z',
          last_used_at: '2026-12-19T09:01:00.000Z',
          revoked_at: null,
        },
      ],

      tenant_memberships: [
        { membership_id: 'mem-1', auth_user_id: 'usr-priya', application_id: 'app-school', tenant_id: 'ten-gwn', status: 'active', is_default: true, source: 'admin', activated_at: '2026-09-15T10:00:00.000Z', revoked_at: null },
        { membership_id: 'mem-2', auth_user_id: 'usr-priya', application_id: 'app-health', tenant_id: 'ten-hc1', status: 'active', is_default: true, source: 'sync', activated_at: '2026-10-18T08:00:00.000Z', revoked_at: null },
        { membership_id: 'mem-3', auth_user_id: 'usr-daniel', application_id: 'app-school', tenant_id: 'ten-gwn', status: 'active', is_default: true, source: 'invitation', activated_at: '2026-09-18T11:20:00.000Z', revoked_at: null },
        { membership_id: 'mem-4', auth_user_id: 'usr-isabella', application_id: 'app-school', tenant_id: 'ten-gwc', status: 'active', is_default: true, source: 'sso_jit', activated_at: '2026-09-24T09:05:00.000Z', revoked_at: null },
        { membership_id: 'mem-5', auth_user_id: 'usr-dr-patel', application_id: 'app-health', tenant_id: 'ten-hc1', status: 'active', is_default: true, source: 'provisioning', activated_at: '2026-10-14T14:00:00.000Z', revoked_at: null },
        { membership_id: 'mem-6', auth_user_id: 'usr-marcus', application_id: 'app-school', tenant_id: 'ten-oak', status: 'active', is_default: true, source: 'sync', activated_at: '2026-10-05T08:00:00.000Z', revoked_at: null },
      ],

      platform_roles: [
        { platform_role_id: 'pr-super', role_code: 'platform_super_admin', role_name: 'Platform Super Administrator', is_system: true },
        { platform_role_id: 'pr-ops', role_code: 'platform_tenant_operator', role_name: 'Platform Tenant Operator', is_system: true },
      ],

      platform_permissions: [
        { code: 'platform.applications.read', desc: 'Read application registry', super: true, ops: true },
        { code: 'platform.applications.manage', desc: 'Create and update applications', super: true, ops: false },
        { code: 'platform.tenants.read', desc: 'Read tenant registry', super: true, ops: true },
        { code: 'platform.tenants.manage', desc: 'Create and suspend tenants', super: true, ops: true },
        { code: 'platform.domains.manage', desc: 'Verify and manage tenant domains', super: true, ops: true },
        { code: 'platform.oauth_clients.manage', desc: 'Provision tenant OAuth clients', super: true, ops: true },
        { code: 'platform.platform_admins.manage', desc: 'Manage platform administrators', super: true, ops: false },
        { code: 'platform.audit.read', desc: 'Read platform audit records', super: true, ops: false },
        { code: 'platform.users.read', desc: 'Look up users across tenants', super: true, ops: true },
        { code: 'platform.users.manage', desc: 'Suspend, unlock, reset MFA of users', super: true, ops: false },
        { code: 'platform.signing_keys.manage', desc: 'Rotate token signing keys', super: true, ops: false },
      ],

      platform_user_roles: [
        { user_id: 'usr-priya', platform_role_id: 'pr-super', assigned_by: null, created_at: '2026-06-01T00:00:00.000Z', expires_at: null, reason: 'Founding platform owner' },
        { user_id: 'usr-dr-patel', platform_role_id: 'pr-ops', assigned_by: 'usr-priya', created_at: '2026-11-12T10:00:00.000Z', expires_at: '2027-02-12T10:00:00.000Z', reason: 'Quarterly tenant onboarding elevation' },
      ],

      user_signin_states: [
        { user_id: 'usr-priya', failed_count: 0, locked_until: null, last_failure_at: null, last_success_at: '2026-12-19T08:42:00.000Z' },
        { user_id: 'usr-daniel', failed_count: 2, locked_until: null, last_failure_at: '2026-12-18T19:08:00.000Z', last_success_at: '2026-12-18T19:12:00.000Z' },
      ],

      auth_sessions: [
        {
          session_id: 'ses-101',
          user_id: 'usr-priya',
          application_id: 'app-crm',
          tenant_id: null,
          client_id: 'platform-crm-console',
          device_name: 'MacBook Pro · Chrome 131',
          ip_address: '198.51.100.14',
          amr: ['pwd', 'hwk'],
          acr: 'urn:keyline:loa2',
          oidc_session_uid: 'oidc-uid-8a1f',
          created_at: '2026-12-19T08:42:00.000Z',
          expires_at: addDaysIso(0.5),
          revoked_at: null,
          revoked_reason: null,
        },
        {
          session_id: 'ses-102',
          user_id: 'usr-priya',
          application_id: 'app-school',
          tenant_id: 'ten-gwn',
          client_id: 'campusgrid-flutter-app',
          device_name: 'iPhone 16 Pro · Flutter Native',
          ip_address: '198.51.100.22',
          amr: ['pwd', 'otp'],
          acr: 'urn:keyline:loa2',
          oidc_session_uid: 'oidc-uid-4c09',
          created_at: '2026-12-19T07:15:00.000Z',
          expires_at: addDaysIso(14),
          revoked_at: null,
          revoked_reason: null,
        },
        {
          session_id: 'ses-103',
          user_id: 'usr-isabella',
          application_id: 'app-school',
          tenant_id: 'ten-gwc',
          client_id: 'campusgrid-web-portal',
          device_name: 'Windows 11 · Edge',
          ip_address: '203.0.113.41',
          amr: ['sso'],
          acr: 'urn:keyline:loa1',
          oidc_session_uid: 'oidc-uid-9e72',
          created_at: '2026-12-19T07:55:00.000Z',
          expires_at: addDaysIso(1),
          revoked_at: null,
          revoked_reason: null,
        },
        {
          session_id: 'ses-104',
          user_id: 'usr-dr-patel',
          application_id: 'app-health',
          tenant_id: 'ten-hc1',
          client_id: 'medledger-web-ehr',
          device_name: 'iPad Pro · Safari',
          ip_address: '192.0.2.88',
          amr: ['pwd', 'hwk'],
          acr: 'urn:keyline:loa2',
          oidc_session_uid: 'oidc-uid-2d51',
          created_at: '2026-12-19T09:01:00.000Z',
          expires_at: addDaysIso(0.3),
          revoked_at: null,
          revoked_reason: null,
        },
      ],

      oidc_artifacts: [
        { artifact_id: 'art-s1', model_name: 'Session', session_uid: 'oidc-uid-8a1f', account_id: 'usr-priya', client_id: 'platform-crm-console' },
        { artifact_id: 'art-rt1', model_name: 'RefreshToken', session_uid: 'oidc-uid-8a1f', account_id: 'usr-priya', client_id: 'platform-crm-console' },
        { artifact_id: 'art-s2', model_name: 'Session', session_uid: 'oidc-uid-4c09', account_id: 'usr-priya', client_id: 'campusgrid-flutter-app' },
        { artifact_id: 'art-s3', model_name: 'Session', session_uid: 'oidc-uid-9e72', account_id: 'usr-isabella', client_id: 'campusgrid-web-portal' },
        { artifact_id: 'art-s4', model_name: 'Session', session_uid: 'oidc-uid-2d51', account_id: 'usr-dr-patel', client_id: 'medledger-web-ehr' },
        { artifact_id: 'art-cc1', model_name: 'ClientCredentials', session_uid: null, account_id: null, client_id: 'gwn-canteen-sync-api' },
      ],

      login_attempts: [
        { attempt_id: 904, email_normalized: 'priya.raman@greenwoodnorth.edu', user_id: 'usr-priya', application_id: 'app-crm', tenant_id: null, client_id: 'platform-crm-console', method: 'passkey', succeeded: true, failure_reason: null, source_ip: '198.51.100.14', created_at: '2026-12-19T08:42:00.000Z' },
        { attempt_id: 903, email_normalized: 'arjun.patel@harborviewclinic.org', user_id: 'usr-dr-patel', application_id: 'app-health', tenant_id: 'ten-hc1', client_id: 'medledger-web-ehr', method: 'password', succeeded: true, failure_reason: null, source_ip: '192.0.2.88', created_at: '2026-12-19T09:01:00.000Z' },
        { attempt_id: 902, email_normalized: 'daniel.chen@example.org', user_id: 'usr-daniel', application_id: 'app-school', tenant_id: 'ten-gwn', client_id: 'campusgrid-web-portal', method: 'password', succeeded: false, failure_reason: 'bad_password', source_ip: '198.51.100.77', created_at: '2026-12-18T19:08:00.000Z' },
        { attempt_id: 901, email_normalized: 'marcus.lee@oakridge.edu', user_id: 'usr-marcus', application_id: 'app-school', tenant_id: 'ten-oak', client_id: 'campusgrid-web-portal', method: 'password', succeeded: false, failure_reason: 'tenant_suspended', source_ip: '203.0.113.19', created_at: '2026-12-16T11:20:00.000Z' },
      ],

      oauth_client_audit: [
        { audit_id: 302, client_id: 'platform-crm-console', action: 'secret_rotated', actor_user_id: 'usr-priya', details: '{"key_id":"kms-2026-q4"}', created_at: '2026-12-02T11:00:00.000Z' },
        { audit_id: 301, client_id: 'gwn-canteen-sync-api', action: 'created', actor_user_id: 'usr-priya', details: '{"profile":"api","tenant":"greenwood_north"}', created_at: '2026-11-28T07:30:00.000Z' },
      ],

      platform_audit_log: [
        { audit_id: 403, actor_user_id: 'usr-priya', action: 'tenant.suspended', target_type: 'tenant', target_id: 'ten-oak', application_id: 'app-school', tenant_id: 'ten-oak', details: 'CRM event v6 revoked active sessions', created_at: '2026-12-15T12:00:00.000Z' },
        { audit_id: 402, actor_user_id: 'usr-priya', action: 'encryption_key.rotated', target_type: 'encryption_key', target_id: 'kms-2026-q4', application_id: null, tenant_id: null, details: 'primary moved to decrypt_only', created_at: '2026-10-01T09:05:00.000Z' },
        { audit_id: 401, actor_user_id: 'usr-priya', action: 'platform_role.granted', target_type: 'platform_user_role', target_id: 'usr-dr-patel', application_id: 'app-crm', tenant_id: null, details: 'JIT platform_tenant_operator until 2027-02-12', created_at: '2026-11-12T10:00:00.000Z' },
      ],

      security_event: [
        { security_event_id: 703, user_id: 'usr-priya', event_type: 'passkey.registered', details: '{"label":"MacBook Pro Touch ID"}', occurred_at: '2026-11-03T09:00:00.000Z' },
        { security_event_id: 702, user_id: 'usr-dr-patel', event_type: 'platform_role.granted', details: '{"role":"platform_tenant_operator"}', occurred_at: '2026-11-12T10:00:00.000Z' },
        { security_event_id: 701, user_id: 'usr-marcus', event_type: 'sessions.revoked', details: '{"reason":"tenant_suspended"}', occurred_at: '2026-12-15T12:00:00.000Z' },
      ],

      outbox_event: [
        { event_id: 'ob-1', aggregate_type: 'membership', aggregate_id: 'mem-6', aggregate_version: 21, event_type: 'membership.upserted', application_id: 'app-school', tenant_id: 'ten-oak', payload: '{"status":"active","tenant_code":"oakridge_intl"}', occurred_at: '2026-12-15T12:00:00.000Z', published_at: null, attempts: 0 },
        { event_id: 'ob-2', aggregate_type: 'user', aggregate_id: 'usr-priya', aggregate_version: 7, event_type: 'user.upserted', application_id: null, tenant_id: null, payload: '{"email":"priya.raman@greenwoodnorth.edu"}', occurred_at: '2026-12-14T10:00:00.000Z', published_at: '2026-12-14T10:00:04.000Z', attempts: 1 },
      ],

      inbox_event: [
        { source: 'crm', message_id: 'msg-crm-6004', event_type: 'tenant.sync', received_at: '2026-12-15T12:00:00.000Z', processed_at: '2026-12-15T12:00:01.000Z' },
        { source: 'crm', message_id: 'msg-crm-5988', event_type: 'tenant.sync', received_at: '2026-12-12T10:00:00.000Z', processed_at: '2026-12-12T10:00:00.000Z' },
      ],

      nextAttemptId: 905,
      nextAuditId: 404,
      nextClientAuditId: 303,
      nextSecEventId: 704,
      nextOutboxVer: 22,
    };
  }

  function loadState() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.applications) && Array.isArray(parsed.oauth_clients)) {
          return parsed;
        }
      }
    } catch (e) { /* fall back to seed */ }
    var seeded = seedState();
    saveState(seeded);
    return seeded;
  }

  function saveState(state) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) { /* ignore quota */ }
  }

  var state = loadState();
  var listeners = [];

  function subscribe(fn) {
    listeners.push(fn);
    return function () { listeners = listeners.filter(function (x) { return x !== fn; }); };
  }

  function emit() {
    saveState(state);
    listeners.forEach(function (fn) { fn(state); });
  }

  function logPlatformAudit(action, targetType, targetId, applicationId, tenantId, details) {
    state.platform_audit_log.unshift({
      audit_id: state.nextAuditId++,
      actor_user_id: state.currentOperatorId,
      action: action,
      target_type: targetType,
      target_id: targetId,
      application_id: applicationId || null,
      tenant_id: tenantId || null,
      details: details || '',
      created_at: nowIso(),
    });
  }

  function logSecurityEvent(userId, eventType, details) {
    state.security_event.unshift({
      security_event_id: state.nextSecEventId++,
      user_id: userId,
      event_type: eventType,
      details: typeof details === 'string' ? details : JSON.stringify(details || {}),
      occurred_at: nowIso(),
    });
  }

  function logClientAudit(clientId, action, details) {
    state.oauth_client_audit.unshift({
      audit_id: state.nextClientAuditId++,
      client_id: clientId,
      action: action,
      actor_user_id: state.currentOperatorId,
      details: typeof details === 'string' ? details : JSON.stringify(details || {}),
      created_at: nowIso(),
    });
  }

  function emitOutbox(aggregateType, aggregateId, eventType, applicationId, tenantId, payload) {
    state.outbox_event.unshift({
      event_id: makeId('ob'),
      aggregate_type: aggregateType,
      aggregate_id: aggregateId,
      aggregate_version: state.nextOutboxVer++,
      event_type: eventType,
      application_id: applicationId || null,
      tenant_id: tenantId || null,
      payload: JSON.stringify(payload || {}),
      occurred_at: nowIso(),
      published_at: null,
      attempts: 0,
    });
  }

  function revokeOidcSession(oidcSessionUid) {
    if (!oidcSessionUid) return 0;
    var before = state.oidc_artifacts.length;
    state.oidc_artifacts = state.oidc_artifacts.filter(function (a) { return a.session_uid !== oidcSessionUid; });
    return before - state.oidc_artifacts.length;
  }

  function revokeUserSessions(userId, reason) {
    var count = 0;
    state.auth_sessions.forEach(function (s) {
      if (s.user_id === userId && !s.revoked_at) {
        s.revoked_at = nowIso();
        s.revoked_reason = reason;
        revokeOidcSession(s.oidc_session_uid);
        count += 1;
      }
    });
    var beforeArt = state.oidc_artifacts.length;
    state.oidc_artifacts = state.oidc_artifacts.filter(function (a) { return a.account_id !== userId; });
    count += beforeArt - state.oidc_artifacts.length;
    logSecurityEvent(userId, 'sessions.revoked', { reason: reason, revoked: count });
    return count;
  }

  function revokeMembershipSessions(userId, appId, tenantId, reason) {
    state.auth_sessions.forEach(function (s) {
      if (s.user_id === userId && !s.revoked_at &&
          (!s.application_id || s.application_id === appId) &&
          (!s.tenant_id || s.tenant_id === tenantId)) {
        s.revoked_at = nowIso();
        s.revoked_reason = reason;
        revokeOidcSession(s.oidc_session_uid);
      }
    });
    var clientSet = new Set(state.oauth_clients.filter(function (c) {
      return c.application_id === appId && (!c.tenant_id || c.tenant_id === tenantId);
    }).map(function (c) { return c.client_id; }));
    state.oidc_artifacts = state.oidc_artifacts.filter(function (a) {
      return !(a.account_id === userId && clientSet.has(a.client_id));
    });
    logSecurityEvent(userId, 'sessions.revoked', { reason: reason, application_id: appId, tenant_id: tenantId });
  }

  function activeEncryptionKeyId() {
    var active = state.encryption_keys.find(function (k) { return k.status === 'active'; });
    return active ? active.key_id : null;
  }

  var Actions = {
    getState: function () { return state; },
    subscribe: subscribe,
    resetDemo: function () {
      state = seedState();
      emit();
    },

    getTheme: function () {
      try {
        return localStorage.getItem(THEME_KEY) === 'dark' ? 'dark' : 'light';
      } catch (e) { return 'light'; }
    },
    setTheme: function (theme) {
      var next = theme === 'dark' ? 'dark' : 'light';
      try { localStorage.setItem(THEME_KEY, next); } catch (e) { /* ignore */ }
      if (typeof document !== 'undefined') document.documentElement.setAttribute('data-theme', next);
      return next;
    },

    setContext: function (appId, tenantId) {
      state.activeApplicationId = appId;
      var app = state.applications.find(function (a) { return a.application_id === appId; });
      if (app && app.application_kind === 'platform') {
        state.activeTenantId = null;
      } else if (tenantId !== undefined) {
        state.activeTenantId = tenantId || null;
      } else {
        var first = state.tenants.find(function (t) { return t.application_id === appId; });
        state.activeTenantId = first ? first.tenant_id : null;
      }
      emit();
    },

    createApplication: function (data) {
      var rules = root.AuthRules;
      var code = String(data.application_code || '').trim().toLowerCase();
      if (!rules.APP_CODE_RE.test(code)) return { ok: false, error: 'application_code must match ^[a-z][a-z0-9_-]{1,79}$.' };
      if (state.applications.some(function (a) { return a.application_code === code; })) {
        return { ok: false, error: 'application_code already exists.' };
      }
      if (data.base_domain && !rules.HOSTNAME_RE.test(String(data.base_domain).trim().toLowerCase())) {
        return { ok: false, error: 'base_domain must be a valid lowercase hostname.' };
      }
      var app = {
        application_id: makeId('app'),
        application_code: code,
        application_name: String(data.application_name || '').trim(),
        application_kind: data.application_kind === 'platform' ? 'platform' : 'tenant',
        base_domain: data.base_domain ? String(data.base_domain).trim().toLowerCase() : null,
        status: 'active',
        description: String(data.description || '').trim(),
        created_at: nowIso(),
        updated_at: nowIso(),
      };
      if (!app.application_name) return { ok: false, error: 'Application name is required.' };
      state.applications.push(app);
      logPlatformAudit('application.created', 'application', app.application_id, app.application_id, null, app.application_code + ' (' + app.application_kind + ')');
      emit();
      return { ok: true, application: app };
    },

    setApplicationStatus: function (appId, nextStatus) {
      var app = state.applications.find(function (a) { return a.application_id === appId; });
      if (!app || app.status === nextStatus) return { ok: false, error: 'Invalid application status change.' };
      var prev = app.status;
      app.status = nextStatus;
      app.updated_at = nowIso();
      var revoked = 0;
      if (prev === 'active' && nextStatus !== 'active') {
        state.auth_sessions.forEach(function (s) {
          if (s.application_id === appId && !s.revoked_at) {
            s.revoked_at = nowIso();
            s.revoked_reason = 'application_' + nextStatus;
            revokeOidcSession(s.oidc_session_uid);
            revoked += 1;
          }
        });
        var appClients = new Set(state.oauth_clients.filter(function (c) { return c.application_id === appId; }).map(function (c) { return c.client_id; }));
        var b = state.oidc_artifacts.length;
        state.oidc_artifacts = state.oidc_artifacts.filter(function (a) { return !appClients.has(a.client_id); });
        revoked += b - state.oidc_artifacts.length;
      }
      logPlatformAudit('application.' + nextStatus, 'application', appId, appId, null, 'Revoked ' + revoked + ' sessions/tokens');
      emit();
      return { ok: true, revoked: revoked };
    },

    createTenant: function (data) {
      var rules = root.AuthRules;
      var app = state.applications.find(function (a) { return a.application_id === data.application_id; });
      if (!app) return { ok: false, error: 'Select an application.' };
      if (app.application_kind === 'platform') {
        return { ok: false, error: 'tg_tenant_application_kind: Platform applications cannot have tenants.' };
      }
      var code = String(data.tenant_code || '').trim().toLowerCase();
      var slug = String(data.tenant_slug || '').trim().toLowerCase();
      if (!rules.TENANT_CODE_RE.test(code)) return { ok: false, error: 'Invalid tenant_code format.' };
      if (!rules.TENANT_SLUG_RE.test(slug)) return { ok: false, error: 'Invalid tenant_slug format.' };
      if (!data.tenant_name || !String(data.tenant_name).trim()) return { ok: false, error: 'Tenant name is required.' };
      if (state.tenants.some(function (t) { return t.application_id === app.application_id && (t.tenant_code === code || t.tenant_slug === slug); })) {
        return { ok: false, error: 'Tenant code or slug already exists under this application.' };
      }

      var tenant = {
        tenant_id: makeId('ten'),
        application_id: app.application_id,
        tenant_code: code,
        tenant_name: String(data.tenant_name).trim(),
        tenant_slug: slug,
        status: 'active',
        crm_tenant_id: makeId('crm-t'),
        source_version: 1,
        suspended_at: null,
        archived_at: null,
        created_at: nowIso(),
        updated_at: nowIso(),
      };
      state.tenants.push(tenant);
      // trg_tenant_defaults
      state.tenant_security_policies.push({
        tenant_id: tenant.tenant_id,
        mfa_required: false,
        allowed_login_methods: ['password'],
        password_min_length: 12,
        password_history_count: 5,
        password_max_age_days: null,
        lockout_threshold: 5,
        lockout_minutes: 15,
        session_idle_minutes: 30,
        session_max_hours: 12,
        step_up_minutes: 15,
        updated_at: nowIso(),
      });
      if (app.base_domain) {
        state.tenant_domains.push({
          tenant_domain_id: makeId('dom'),
          application_id: app.application_id,
          tenant_id: tenant.tenant_id,
          hostname: slug + '.' + app.base_domain,
          domain_type: 'platform',
          is_verified: true,
          is_primary: true,
          verified_at: nowIso(),
          verification_token_hash: null,
        });
      }
      logPlatformAudit('tenant.created', 'tenant', tenant.tenant_id, app.application_id, tenant.tenant_id, tenant.tenant_name);
      emit();
      return { ok: true, tenant: tenant };
    },

    setTenantStatus: function (tenantId, nextStatus) {
      var ten = state.tenants.find(function (t) { return t.tenant_id === tenantId; });
      if (!ten || ten.status === nextStatus) return { ok: false, error: 'No change.' };
      var prev = ten.status;
      ten.status = nextStatus;
      ten.updated_at = nowIso();
      if (nextStatus === 'suspended') ten.suspended_at = nowIso();
      if (nextStatus === 'active') ten.suspended_at = null;
      if (nextStatus === 'archived') ten.archived_at = nowIso();

      if (prev === 'active' && nextStatus !== 'active') {
        state.tenant_memberships
          .filter(function (m) { return m.tenant_id === tenantId; })
          .forEach(function (m) {
            revokeMembershipSessions(m.auth_user_id, m.application_id, tenantId, 'tenant_' + nextStatus);
          });
        var privateClients = new Set(state.oauth_clients.filter(function (c) { return c.tenant_id === tenantId; }).map(function (c) { return c.client_id; }));
        state.oidc_artifacts = state.oidc_artifacts.filter(function (a) { return !privateClients.has(a.client_id); });
      }
      logPlatformAudit('tenant.' + nextStatus, 'tenant', tenantId, ten.application_id, tenantId, ten.tenant_name);
      emit();
      return { ok: true };
    },

    addTenantDomain: function (tenantId, hostname, domainType) {
      var rules = root.AuthRules;
      var ten = state.tenants.find(function (t) { return t.tenant_id === tenantId; });
      if (!ten) return { ok: false, error: 'Tenant not found.' };
      var h = String(hostname || '').trim().toLowerCase();
      if (!rules.HOSTNAME_RE.test(h)) return { ok: false, error: 'Hostname must be lowercase DNS format (e.g. auth.school.edu).' };
      if (state.tenant_domains.some(function (d) { return d.hostname === h; })) {
        return { ok: false, error: 'Hostname is already claimed by another tenant.' };
      }
      var isPlatform = domainType === 'platform';
      var dom = {
        tenant_domain_id: makeId('dom'),
        application_id: ten.application_id,
        tenant_id: ten.tenant_id,
        hostname: h,
        domain_type: isPlatform ? 'platform' : 'custom',
        is_verified: isPlatform,
        is_primary: false,
        verified_at: isPlatform ? nowIso() : null,
        verification_token_hash: isPlatform ? null : 'sha256:' + makeId('txt').slice(-10),
      };
      state.tenant_domains.push(dom);
      logPlatformAudit('domain.added', 'tenant_domain', dom.tenant_domain_id, ten.application_id, ten.tenant_id, h);
      emit();
      return { ok: true, domain: dom };
    },

    verifyDomain: function (domainId) {
      var dom = state.tenant_domains.find(function (d) { return d.tenant_domain_id === domainId; });
      if (!dom) return { ok: false, error: 'Domain not found.' };
      dom.is_verified = true;
      dom.verified_at = nowIso();
      logPlatformAudit('domain.verified', 'tenant_domain', domainId, dom.application_id, dom.tenant_id, dom.hostname);
      emit();
      return { ok: true };
    },

    setPrimaryDomain: function (domainId) {
      var dom = state.tenant_domains.find(function (d) { return d.tenant_domain_id === domainId; });
      if (!dom) return { ok: false, error: 'Domain not found.' };
      if (!dom.is_verified) return { ok: false, error: 'ck_tenant_domain_primary: Only verified domains can be set primary.' };
      state.tenant_domains.forEach(function (d) {
        if (d.application_id === dom.application_id && d.tenant_id === dom.tenant_id) d.is_primary = false;
      });
      dom.is_primary = true;
      emit();
      return { ok: true };
    },

    updateTenantPolicy: function (tenantId, patch) {
      var pol = state.tenant_security_policies.find(function (p) { return p.tenant_id === tenantId; });
      if (!pol) return { ok: false, error: 'Policy not found.' };
      if (!patch.allowed_login_methods || patch.allowed_login_methods.length === 0) {
        return { ok: false, error: 'At least one login method is required.' };
      }
      var idle = Number(patch.session_idle_minutes);
      var maxH = Number(patch.session_max_hours);
      if (idle > maxH * 60) {
        return { ok: false, error: 'session_idle_minutes cannot exceed session_max_hours * 60.' };
      }
      Object.assign(pol, {
        mfa_required: !!patch.mfa_required,
        allowed_login_methods: patch.allowed_login_methods.slice(),
        password_min_length: Math.max(8, Math.min(128, Number(patch.password_min_length))),
        password_history_count: Math.max(0, Math.min(24, Number(patch.password_history_count))),
        password_max_age_days: patch.password_max_age_days ? Number(patch.password_max_age_days) : null,
        lockout_threshold: Math.max(3, Math.min(20, Number(patch.lockout_threshold))),
        lockout_minutes: Math.max(1, Math.min(1440, Number(patch.lockout_minutes))),
        session_idle_minutes: idle,
        session_max_hours: maxH,
        updated_at: nowIso(),
      });
      logPlatformAudit('tenant_policy.updated', 'tenant_security_policy', tenantId, null, tenantId, 'mfa=' + pol.mfa_required + ', minLen=' + pol.password_min_length);
      emit();
      return { ok: true };
    },

    updatePlatformPolicy: function (patch) {
      var psp = state.platform_security_policy;
      if (!patch.allowed_login_methods || patch.allowed_login_methods.length === 0) {
        return { ok: false, error: 'At least one login method is required.' };
      }
      Object.assign(psp, {
        mfa_required: !!patch.mfa_required,
        allowed_login_methods: patch.allowed_login_methods.slice(),
        password_min_length: Math.max(8, Math.min(128, Number(patch.password_min_length))),
        password_history_count: Math.max(0, Math.min(24, Number(patch.password_history_count))),
        password_max_age_days: patch.password_max_age_days ? Number(patch.password_max_age_days) : null,
        lockout_threshold: Math.max(3, Math.min(20, Number(patch.lockout_threshold))),
        lockout_minutes: Math.max(1, Math.min(1440, Number(patch.lockout_minutes))),
        updated_at: nowIso(),
      });
      logPlatformAudit('platform_policy.updated', 'platform_security_policy', 'singleton', null, null, 'mfa=' + psp.mfa_required);
      emit();
      return { ok: true };
    },

    createOAuthClient: function (data) {
      var rules = root.AuthRules;
      var check = rules.validateOAuthClient(data);
      if (!check.ok) return { ok: false, error: check.errors[0], errors: check.errors };
      if (state.oauth_clients.some(function (c) { return c.client_id === data.client_id.trim(); })) {
        return { ok: false, error: 'client_id already exists.' };
      }
      var isSecretAuth = data.client_kind === 'confidential' && data.token_endpoint_auth_method !== 'private_key_jwt';
      var client = {
        client_id: data.client_id.trim(),
        application_id: data.application_id,
        tenant_id: data.tenant_id || null,
        client_name: data.client_name.trim(),
        client_kind: data.client_kind,
        client_profile: check.profile,
        token_endpoint_auth_method: data.token_endpoint_auth_method || (data.client_kind === 'public' ? 'none' : 'client_secret_basic'),
        pkce_required: !!data.pkce_required,
        redirect_uris: (data.redirect_uris || []).map(function (s) { return s.trim(); }).filter(Boolean),
        post_logout_redirect_uris: (data.post_logout_redirect_uris || []).map(function (s) { return s.trim(); }).filter(Boolean),
        grant_types: data.grant_types.slice(),
        response_types: data.grant_types.indexOf('authorization_code') !== -1 ? ['code'] : [],
        scopes: (data.scopes || ['openid', 'profile', 'email']).filter(Boolean),
        allowed_cors_origins: (data.allowed_cors_origins || []).map(function (s) { return s.trim(); }).filter(Boolean),
        is_first_party: data.is_first_party !== false,
        service_user_id: check.profile === 'api' ? (data.service_user_id || null) : null,
        jwks_uri: data.jwks_uri || null,
        refresh_token_ttl: data.refresh_token_ttl ? Number(data.refresh_token_ttl) : null,
        encryption_key_id: isSecretAuth ? activeEncryptionKeyId() : null,
        secret_rotated_at: isSecretAuth ? nowIso() : null,
        status: 'active',
        description: String(data.description || '').trim(),
      };
      state.oauth_clients.unshift(client);
      if (data.resource_server_id) {
        var rs = state.resource_servers.find(function (r) { return r.resource_server_id === data.resource_server_id; });
        if (rs && rs.application_id === client.application_id && (!rs.tenant_id || rs.tenant_id === client.tenant_id)) {
          state.oauth_client_resources.push({ client_id: client.client_id, resource_server_id: rs.resource_server_id, status: 'active' });
        }
      }
      logClientAudit(client.client_id, 'created', { profile: client.client_profile, kind: client.client_kind });
      logPlatformAudit('oauth_client.created', 'oauth_clients', client.client_id, client.application_id, client.tenant_id, client.client_profile + ' / ' + client.client_kind);
      emit();
      return { ok: true, client: client };
    },

    rotateClientSecret: function (clientId) {
      var c = state.oauth_clients.find(function (x) { return x.client_id === clientId; });
      if (!c || c.client_kind !== 'confidential' || c.token_endpoint_auth_method === 'private_key_jwt') {
        return { ok: false, error: 'Only secret-authenticated confidential clients can rotate secrets.' };
      }
      c.secret_rotated_at = nowIso();
      c.encryption_key_id = activeEncryptionKeyId();
      logClientAudit(clientId, 'secret_rotated', { encryption_key_id: c.encryption_key_id });
      emit();
      return { ok: true, rotated_preview: 'kl_' + makeId('sec').replace(/[^a-z0-9]/gi, '').slice(0, 24) };
    },

    setClientStatus: function (clientId, nextStatus) {
      var c = state.oauth_clients.find(function (x) { return x.client_id === clientId; });
      if (!c || c.status === nextStatus) return { ok: false, error: 'No change.' };
      var prev = c.status;
      c.status = nextStatus;
      var revoked = 0;
      if (prev === 'active' && nextStatus !== 'active') {
        state.auth_sessions.forEach(function (s) {
          if (s.client_id === clientId && !s.revoked_at) {
            s.revoked_at = nowIso();
            s.revoked_reason = 'client_' + nextStatus;
            revokeOidcSession(s.oidc_session_uid);
            revoked += 1;
          }
        });
        var b = state.oidc_artifacts.length;
        state.oidc_artifacts = state.oidc_artifacts.filter(function (a) { return a.client_id !== clientId; });
        revoked += b - state.oidc_artifacts.length;
      }
      logClientAudit(clientId, nextStatus, { revoked: revoked });
      emit();
      return { ok: true, revoked: revoked };
    },

    linkClientResource: function (clientId, resourceServerId) {
      var c = state.oauth_clients.find(function (x) { return x.client_id === clientId; });
      var rs = state.resource_servers.find(function (r) { return r.resource_server_id === resourceServerId; });
      if (!c || !rs) return { ok: false, error: 'Client or API not found.' };
      // trg_oauth_client_resources_scope
      if (c.application_id !== rs.application_id) {
        return { ok: false, error: 'trg_oauth_client_resources_scope: Client cannot link to an API of another application.' };
      }
      if (rs.tenant_id && rs.tenant_id !== c.tenant_id) {
        return { ok: false, error: 'trg_oauth_client_resources_scope: Tenant-private API can only link to that tenant’s clients.' };
      }
      var exists = state.oauth_client_resources.some(function (l) {
        return l.client_id === clientId && l.resource_server_id === resourceServerId;
      });
      if (exists) return { ok: false, error: 'Already linked.' };
      state.oauth_client_resources.push({ client_id: clientId, resource_server_id: resourceServerId, status: 'active' });
      logClientAudit(clientId, 'resource_linked', { resource: rs.resource_identifier });
      emit();
      return { ok: true };
    },

    createResourceServer: function (data) {
      var rules = root.AuthRules;
      var rid = String(data.resource_identifier || '').trim();
      var aud = String(data.audience || '').trim();
      var ttl = Number(data.access_token_ttl || 600);
      if (!rules.RESOURCE_ID_RE.test(rid)) return { ok: false, error: 'resource_identifier must be https://, http://localhost, or urn:...' };
      if (!aud) return { ok: false, error: 'audience is required.' };
      if (state.resource_servers.some(function (r) { return r.resource_identifier === rid || r.audience === aud; })) {
        return { ok: false, error: 'resource_identifier or audience already exists.' };
      }
      if (ttl < 60 || ttl > 86400) return { ok: false, error: 'access_token_ttl must be 60–86400 seconds.' };
      var rs = {
        resource_server_id: makeId('rs'),
        application_id: data.application_id,
        tenant_id: data.tenant_id || null,
        name: String(data.name || aud).trim(),
        resource_identifier: rid,
        audience: aud,
        access_token_ttl: ttl,
        token_format: data.token_format === 'opaque' ? 'opaque' : 'jwt',
        status: 'active',
        description: String(data.description || '').trim(),
      };
      state.resource_servers.push(rs);
      logPlatformAudit('resource_server.created', 'resource_servers', rs.resource_server_id, rs.application_id, rs.tenant_id, rid);
      emit();
      return { ok: true, resource_server: rs };
    },

    addResourceScope: function (rsId, scopeCode, description) {
      var rules = root.AuthRules;
      var sc = String(scopeCode || '').trim();
      if (!rules.SCOPE_CODE_RE.test(sc)) return { ok: false, error: 'Scope must match ^[a-z][a-z0-9_.-]*(:[a-z][a-z0-9_.-]*)*$.' };
      if (state.resource_server_scopes.some(function (s) { return s.resource_server_id === rsId && s.scope_code === sc; })) {
        return { ok: false, error: 'Scope already exists on this API.' };
      }
      state.resource_server_scopes.push({ resource_server_id: rsId, scope_code: sc, description: String(description || '').trim(), is_default: false, status: 'active' });
      emit();
      return { ok: true };
    },

    createUser: function (data) {
      var rules = root.AuthRules;
      var email = String(data.email || '').trim().toLowerCase();
      if (!rules.EMAIL_RE.test(email)) return { ok: false, error: 'Valid normalized email is required.' };
      if (state.users.some(function (u) { return u.email_normalized === email; })) {
        return { ok: false, error: 'Email already exists (global identity is unique per email).' };
      }
      var usr = {
        user_id: makeId('usr'),
        email_normalized: email,
        email_verified_at: data.verified ? nowIso() : null,
        phone_e164: data.phone_e164 || null,
        username: data.username ? String(data.username).trim().toLowerCase() : null,
        display_name: String(data.display_name || email.split('@')[0]).trim(),
        locale: 'en-US',
        timezone: 'UTC',
        status: data.verified ? 'active' : 'pending',
        hash_algorithm: 'argon2id',
        must_change: false,
        last_login_at: null,
        version: 1,
        deleted_at: null,
      };
      state.users.unshift(usr);
      emitOutbox('user', usr.user_id, 'user.upserted', null, null, { user_id: usr.user_id, email: usr.email_normalized, status: usr.status });
      if (data.application_id && data.tenant_id) {
        state.tenant_memberships.push({
          membership_id: makeId('mem'),
          auth_user_id: usr.user_id,
          application_id: data.application_id,
          tenant_id: data.tenant_id,
          status: usr.status === 'active' ? 'active' : 'invited',
          is_default: true,
          source: 'admin',
          activated_at: usr.status === 'active' ? nowIso() : null,
          revoked_at: null,
        });
      }
      logPlatformAudit('user.created', 'users', usr.user_id, data.application_id, data.tenant_id, usr.email_normalized);
      emit();
      return { ok: true, user: usr };
    },

    setUserStatus: function (userId, nextStatus) {
      var u = state.users.find(function (x) { return x.user_id === userId; });
      if (!u || u.status === 'deleted' || u.status === nextStatus) return { ok: false, error: 'Cannot change status.' };
      var prev = u.status;
      u.status = nextStatus;
      u.version += 1;
      logSecurityEvent(userId, 'user.status_changed', { from: prev, to: nextStatus });
      if (nextStatus === 'suspended' || nextStatus === 'locked') {
        revokeUserSessions(userId, 'user_' + nextStatus);
      }
      emitOutbox('user', userId, 'user.upserted', null, null, { user_id: userId, status: nextStatus, version: u.version });
      emit();
      return { ok: true };
    },

    deleteUserErasure: function (userId) {
      var u = state.users.find(function (x) { return x.user_id === userId; });
      if (!u || u.status === 'deleted') return { ok: false, error: 'User already erased.' };
      u.status = 'deleted';
      u.deleted_at = nowIso();
      u.email_normalized = null;
      u.email_verified_at = null;
      u.phone_e164 = null;
      u.username = null;
      u.display_name = 'Deleted user';
      u.version += 1;
      state.mfa_factors = state.mfa_factors.filter(function (f) { return f.user_id !== userId; });
      state.webauthn_credentials = state.webauthn_credentials.filter(function (w) { return w.user_id !== userId; });
      state.tenant_memberships.forEach(function (m) {
        if (m.auth_user_id === userId && m.status !== 'revoked') {
          m.status = 'revoked';
          m.revoked_at = nowIso();
        }
      });
      revokeUserSessions(userId, 'user_deleted');
      logSecurityEvent(userId, 'user.deleted', {});
      emitOutbox('user', userId, 'user.deleted', null, null, { user_id: userId, status: 'deleted', version: u.version });
      emit();
      return { ok: true };
    },

    unlockUser: function (userId) {
      var s = state.user_signin_states.find(function (x) { return x.user_id === userId; });
      if (s) {
        s.failed_count = 0;
        s.locked_until = null;
      }
      logPlatformAudit('user.unlocked', 'user_signin_state', userId, null, null, 'Manual lockout reset');
      emit();
      return { ok: true };
    },

    setMembershipStatus: function (membershipId, nextStatus) {
      var m = state.tenant_memberships.find(function (x) { return x.membership_id === membershipId; });
      if (!m || m.status === nextStatus) return { ok: false, error: 'No change.' };
      m.status = nextStatus;
      if (nextStatus === 'active' && !m.activated_at) m.activated_at = nowIso();
      if (nextStatus === 'revoked') m.revoked_at = nowIso();
      else m.revoked_at = null;
      if (nextStatus === 'suspended' || nextStatus === 'revoked') {
        revokeMembershipSessions(m.auth_user_id, m.application_id, m.tenant_id, 'membership_' + nextStatus);
      }
      emitOutbox('membership', m.membership_id, nextStatus === 'revoked' ? 'membership.deleted' : 'membership.upserted', m.application_id, m.tenant_id, { user_id: m.auth_user_id, status: nextStatus });
      emit();
      return { ok: true };
    },

    recordLoginAttempt: function (userId, appId, tenantId, clientId, method, passwordCorrect) {
      var rules = root.AuthRules;
      var usr = state.users.find(function (u) { return u.user_id === userId; });
      var gate = rules.evaluateUserAccess(state, userId, appId, tenantId || null);
      var succeeded = false;
      var failureReason = null;

      if (!gate.allowed) {
        failureReason = gate.reason;
      } else if (method === 'password' && !passwordCorrect) {
        failureReason = 'bad_password';
      } else if (gate.mfa_required && !gate.mfa_enrolled) {
        failureReason = 'mfa_failed';
      } else {
        succeeded = true;
      }

      state.login_attempts.unshift({
        attempt_id: state.nextAttemptId++,
        email_normalized: usr ? usr.email_normalized : null,
        user_id: usr ? usr.user_id : null,
        application_id: appId,
        tenant_id: tenantId || null,
        client_id: clientId || null,
        method: method,
        succeeded: succeeded,
        failure_reason: failureReason,
        source_ip: '198.51.100.42',
        created_at: nowIso(),
      });

      if (usr) {
        var pol = rules.computeEffectivePolicy(state, usr.user_id);
        var st = state.user_signin_states.find(function (x) { return x.user_id === usr.user_id; });
        if (!st) {
          st = { user_id: usr.user_id, failed_count: 0, locked_until: null, last_failure_at: null, last_success_at: null };
          state.user_signin_states.push(st);
        }
        if (succeeded) {
          st.failed_count = 0;
          st.locked_until = null;
          st.last_success_at = nowIso();
          usr.last_login_at = nowIso();
          var oidcUid = makeId('oidc-uid');
          state.auth_sessions.unshift({
            session_id: makeId('ses'),
            user_id: usr.user_id,
            application_id: appId,
            tenant_id: tenantId || null,
            client_id: clientId || 'simulator',
            device_name: 'Auth Gate Simulator · ' + method,
            ip_address: '198.51.100.42',
            amr: gate.mfa_required ? ['pwd', 'otp'] : [method === 'password' ? 'pwd' : method],
            acr: gate.mfa_required ? 'urn:keyline:loa2' : 'urn:keyline:loa1',
            oidc_session_uid: oidcUid,
            created_at: nowIso(),
            expires_at: addMinutesIso(gate.context_policy.session_max_hours * 60),
            revoked_at: null,
            revoked_reason: null,
          });
          state.oidc_artifacts.unshift({
            artifact_id: makeId('art'),
            model_name: 'Session',
            session_uid: oidcUid,
            account_id: usr.user_id,
            client_id: clientId || 'simulator',
          });
        } else if (failureReason === 'bad_password' || failureReason === 'mfa_failed') {
          st.failed_count = Math.min(st.failed_count + 1, 1000);
          st.last_failure_at = nowIso();
          if (st.failed_count >= pol.lockout_threshold) {
            st.locked_until = addMinutesIso(pol.lockout_minutes);
          }
        }
      }

      emit();
      return { ok: true, succeeded: succeeded, failure_reason: failureReason, gate: gate };
    },

    revokeSession: function (sessionId) {
      var s = state.auth_sessions.find(function (x) { return x.session_id === sessionId; });
      if (!s || s.revoked_at) return { ok: false };
      s.revoked_at = nowIso();
      s.revoked_reason = 'admin_revoked';
      var removed = revokeOidcSession(s.oidc_session_uid);
      logSecurityEvent(s.user_id, 'sessions.revoked', { session_id: sessionId, oidc_removed: removed });
      emit();
      return { ok: true, oidc_removed: removed };
    },

    grantPlatformRole: function (userId, roleId, reason, expiresDays) {
      if (state.platform_user_roles.some(function (r) { return r.user_id === userId && r.platform_role_id === roleId; })) {
        return { ok: false, error: 'User already holds this platform role.' };
      }
      state.platform_user_roles.push({
        user_id: userId,
        platform_role_id: roleId,
        assigned_by: state.currentOperatorId === userId ? null : state.currentOperatorId,
        created_at: nowIso(),
        expires_at: expiresDays ? addDaysIso(Number(expiresDays)) : null,
        reason: String(reason || 'Granted by operator').trim(),
      });
      logSecurityEvent(userId, 'platform_role.granted', { role_id: roleId });
      emit();
      return { ok: true };
    },

    revokePlatformRole: function (userId, roleId) {
      var rules = root.AuthRules;
      if (!rules.canRemovePlatformRole(state, userId, roleId)) {
        return { ok: false, error: 'trg_platform_user_role_guard: The last active platform_super_admin cannot be removed.' };
      }
      state.platform_user_roles = state.platform_user_roles.filter(function (r) {
        return !(r.user_id === userId && r.platform_role_id === roleId);
      });
      logSecurityEvent(userId, 'platform_role.revoked', { role_id: roleId });
      if (!rules.hasPlatformRole(state, userId)) {
        state.applications.filter(function (a) { return a.application_kind === 'platform'; }).forEach(function (app) {
          revokeMembershipSessions(userId, app.application_id, null, 'platform_role_removed');
        });
      }
      emit();
      return { ok: true };
    },

    rotateEncryptionKey: function (keyId, keyRef) {
      var rules = root.AuthRules;
      var kid = String(keyId || '').trim();
      var kref = String(keyRef || '').trim();
      if (!rules.KEY_ID_RE.test(kid)) return { ok: false, error: 'key_id must match ^[a-z0-9][a-z0-9._-]{0,39}$.' };
      if (!rules.KEY_REF_RE.test(kref)) return { ok: false, error: 'key_ref must start with env:, file:, kms:, or vault:.' };
      if (state.encryption_keys.some(function (k) { return k.key_id === kid; })) {
        return { ok: false, error: 'key_id already exists.' };
      }
      state.encryption_keys.forEach(function (k) {
        if (k.status === 'active') k.status = 'decrypt_only';
      });
      state.encryption_keys.unshift({
        key_id: kid,
        key_ref: kref,
        algorithm: 'AES-256-GCM',
        status: 'active',
        created_at: nowIso(),
        activated_at: nowIso(),
        retired_at: null,
      });
      logPlatformAudit('encryption_key.rotated', 'encryption_key', kid, null, null, kref);
      emit();
      return { ok: true };
    },

    reencryptBacklog: function (oldKeyId) {
      var active = activeEncryptionKeyId();
      if (!active || active === oldKeyId) return { ok: false, error: 'No newer active key available.' };
      var moved = 0;
      function move(list) {
        (list || []).forEach(function (r) {
          if (r.encryption_key_id === oldKeyId) {
            r.encryption_key_id = active;
            moved += 1;
          }
        });
      }
      move(state.mfa_factors);
      move(state.oauth_clients);
      move(state.tenant_sso_connections);
      move(state.signing_keys);
      logPlatformAudit('encryption_key.reencrypted', 'encryption_key', oldKeyId, null, null, moved + ' rows -> ' + active);
      emit();
      return { ok: true, moved: moved };
    },

    retireEncryptionKey: function (keyId) {
      var rules = root.AuthRules;
      var k = state.encryption_keys.find(function (x) { return x.key_id === keyId; });
      if (!k || k.status !== 'decrypt_only') return { ok: false, error: 'Only decrypt_only keys can be retired.' };
      var guard = rules.canRetireEncryptionKey(state, keyId);
      if (!guard.allowed) {
        return { ok: false, error: 'tg_encryption_key_lifecycle: Key still encrypts ' + guard.row_count + ' row(s). Re-encrypt first.' };
      }
      k.status = 'retired';
      k.retired_at = nowIso();
      logPlatformAudit('encryption_key.retired', 'encryption_key', keyId, null, null, 'Zero remaining references');
      emit();
      return { ok: true };
    },

    activateSigningKey: function (keyId) {
      var target = state.signing_keys.find(function (k) { return k.key_id === keyId; });
      if (!target || target.status === 'active') return { ok: false, error: 'Select a non-active signing key.' };
      state.signing_keys.forEach(function (k) {
        if (k.status === 'active') {
          k.active = false;
          k.status = 'retiring';
        }
      });
      target.active = true;
      target.status = 'active';
      target.activated_at = nowIso();
      target.retired_at = null;
      logPlatformAudit('signing_key.rotated', 'signing_keys', keyId, null, null, target.alg + ' promoted to active');
      emit();
      return { ok: true };
    },

    retireSigningKey: function (keyId) {
      var target = state.signing_keys.find(function (k) { return k.key_id === keyId; });
      if (!target || target.status !== 'retiring') return { ok: false, error: 'Only retiring keys can be retired.' };
      target.status = 'retired';
      target.retired_at = nowIso();
      target.active = false;
      logPlatformAudit('signing_key.retired', 'signing_keys', keyId, null, null, 'Removed from JWKS');
      emit();
      return { ok: true };
    },

    publishOutboxAll: function () {
      var count = 0;
      state.outbox_event.forEach(function (ev) {
        if (!ev.published_at) {
          ev.published_at = nowIso();
          ev.attempts += 1;
          count += 1;
        }
      });
      emit();
      return count;
    },

    simulateCrmTenantSync: function (messageId, appCode, tenantCode, tenantName, slug, status, version) {
      var app = state.applications.find(function (a) { return a.application_code === appCode; });
      if (!app) return { ok: false, error: 'Unknown application code.' };
      if (app.application_kind === 'platform') return { ok: false, error: 'Platform applications cannot hold tenants.' };
      if (state.inbox_event.some(function (i) { return i.source === 'crm' && i.message_id === messageId; })) {
        return { ok: true, deduplicated: true, message: 'Message already processed in inbox_event (idempotent skip).' };
      }
      state.inbox_event.unshift({ source: 'crm', message_id: messageId, event_type: 'tenant.sync', received_at: nowIso(), processed_at: nowIso() });
      var existing = state.tenants.find(function (t) { return t.application_id === app.application_id && t.tenant_code === tenantCode; });
      if (existing) {
        if (existing.source_version < version) {
          existing.tenant_name = tenantName;
          existing.tenant_slug = slug;
          existing.source_version = version;
          if (existing.status !== status) Actions.setTenantStatus(existing.tenant_id, status);
        }
      } else {
        var created = Actions.createTenant({
          application_id: app.application_id,
          tenant_code: tenantCode,
          tenant_name: tenantName,
          tenant_slug: slug,
        });
        if (!created.ok) return created;
        created.tenant.source_version = version;
      }
      emit();
      return { ok: true, deduplicated: false, message: 'Processed crm:' + messageId + ' (v' + version + ').' };
    },
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = Actions;
  if (root) root.AuthStore = Actions;
})(typeof window !== 'undefined' ? window : globalThis);
