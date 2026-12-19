-- =============================================================================
-- Central auth server — schema v4 (final state, re-runnable)
--
-- Model: application → tenant (a tenant belongs to ONE application) → users
-- (global identities, one per e-mail) with memberships per (application, tenant).
-- Platform applications (application_kind = 'platform', e.g. the CRM) have no tenants:
-- platform operators (platform_user_role) sign in to them under the platform policy.
--
-- One database (saas_db), one schema per service:
--   auth_schema   this file: users, credentials, MFA, passkeys, external identities, sessions,
--                 lockout, one-time tokens, signing / encryption keys, OAuth clients, resource
--                 APIs and scopes, applications, tenants, domains, SSO, security policies,
--                 platform operators, tenant memberships (sign-in access only), logs, outbox / inbox
--   crm_schema    the CRM (iam_*, …): owns tenants, memberships, roles and permissions; pushes
--                 tenants and memberships here in the same transaction through
--                 fn_apply_tenant_event / fn_set_membership / fn_remove_membership (role auth_crm_sync)
--   <tenant>_<app>_schema   application data and tenant-local roles (e.g. abc_school_schema)
-- Authorisation (roles, permissions) is not kept here: tokens carry user, tenant and scopes.
--
-- v4: schemas auth_iam + iam merged into auth_schema; central role / permission tables removed;
--     CRM interface functions; roles auth_service / auth_readonly / auth_crm_sync.
-- v3: platform sign-in path (A1), effective policy (A2), revocation (A3), auth_sessions ⇄
--     oidc-provider sessions (A4), passkeys (A5), encryption-key registry (A7).
-- Table and column names are those of v1. Upgrade: auth_server_upgrade_v3_to_v4.sql (from v3),
-- v2_to_v3 / v1_to_v2 (older, chained). Demo rows: auth_server_seed_demo.sql.
-- Requires PostgreSQL 13+. Safe to run again on a v4 database.
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE SCHEMA IF NOT EXISTS auth_schema;

COMMENT ON SCHEMA auth_schema IS 'Central auth server: authentication, OAuth/OIDC, applications, tenants, sign-in memberships, platform operators. No roles / permissions (those live in crm_schema and the tenant schemas).';

-- =============================================================================
-- 0. shared functions
-- =============================================================================
CREATE OR REPLACE FUNCTION tg_set_updated_at() RETURNS trigger
    LANGUAGE plpgsql AS $$
BEGIN
    NEW.updated_at := now();
    RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION tg_forbid_mutation() RETURNS trigger
    LANGUAGE plpgsql AS $$
BEGIN
    RAISE EXCEPTION '%.% is append-only', TG_TABLE_SCHEMA, TG_TABLE_NAME USING ERRCODE = 'insufficient_privilege';
END;
$$;

CREATE OR REPLACE FUNCTION fn_array_all_match(p_values text[], p_pattern text) RETURNS boolean
    LANGUAGE sql IMMUTABLE AS $$
    SELECT coalesce(bool_and(v ~ p_pattern), true) FROM unnest(p_values) v
$$;

COMMENT ON FUNCTION fn_array_all_match (text [], text) IS 'true when every element matches (empty array = true). Used by CHECK constraints on array columns.';

CREATE OR REPLACE FUNCTION fn_valid_redirect_uris(p_profile text, p_uris text[]) RETURNS boolean
    LANGUAGE sql IMMUTABLE AS $$
    SELECT coalesce(bool_and(CASE p_profile
               WHEN 'web'    THEN u ~ '^https://[^\s#*]+$' OR u ~ '^http://(localhost|127\.0\.0\.1)(:[0-9]+)?(/[^\s#]*)?$'
               WHEN 'native' THEN u ~ '^[a-z][a-z0-9+.-]*\.[a-z0-9+.-]+:/[^\s#]*$'
                               OR u ~ '^http://(localhost|127\.0\.0\.1|\[::1\])(:[0-9]+)?(/[^\s#]*)?$'
                               OR u ~ '^https://[^\s#*]+$'
               ELSE false END), true)
      FROM unnest(p_uris) u
$$;

COMMENT ON FUNCTION fn_valid_redirect_uris (text, text []) IS 'Exact redirect URIs, no wildcards / fragments. web: https (http loopback for development); native: reverse-DNS custom scheme, loopback or claimed https; api: none.';

-- =============================================================================
-- 0b. encryption keys (A7) — which application-held key encrypted each secret column
-- =============================================================================
CREATE TABLE IF NOT EXISTS auth_schema.encryption_key (
    key_id varchar(40) PRIMARY KEY,
    key_ref text NOT NULL,
    algorithm varchar(20) NOT NULL DEFAULT 'AES-256-GCM',
    status varchar(12) NOT NULL DEFAULT 'active',
    created_at timestamptz NOT NULL DEFAULT now(),
    activated_at timestamptz,
    retired_at timestamptz,
    CONSTRAINT ck_encryption_key_id CHECK (
        key_id ~ '^[a-z0-9][a-z0-9._-]{0,39}$'
    ),
    CONSTRAINT ck_encryption_key_ref CHECK (
        key_ref ~ '^(env|file|kms|vault):\S+$'
    ),
    CONSTRAINT ck_encryption_key_status CHECK (
        status IN (
            'active',
            'decrypt_only',
            'retired'
        )
    ),
    CONSTRAINT ck_encryption_key_retired CHECK (
        (status = 'retired') = (retired_at IS NOT NULL)
    )
);

COMMENT ON TABLE encryption_key IS 'Registry of the keys the application uses to encrypt secret columns (TOTP seeds, client secrets, SSO secrets, signing keys). Exactly one active key encrypts; decrypt_only keys still decrypt until every row is re-encrypted (v_reencryption_backlog); retired keys must not be referenced. Rotate with fn_rotate_encryption_key.';

COMMENT ON COLUMN encryption_key.key_ref IS 'Where the key material lives (env:NAME, file:/path, kms:…, vault:…). Never the key itself.';

CREATE UNIQUE INDEX IF NOT EXISTS uq_encryption_key_active ON encryption_key (status)
WHERE
    status = 'active';

-- =============================================================================
-- 1. users and credentials
-- =============================================================================
CREATE TABLE IF NOT EXISTS users (
    user_id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
    email_normalized varchar(320) UNIQUE,
    email_verified_at timestamptz,
    phone_e164 varchar(32),
    phone_verified_at timestamptz,
    display_name varchar(160),
    status varchar(20) NOT NULL DEFAULT 'pending' CHECK (
        status IN (
            'pending',
            'active',
            'suspended',
            'locked',
            'deleted'
        )
    ),
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    username varchar(60),
    locale varchar(10),
    timezone varchar(60),
    last_login_at timestamptz,
    deleted_at timestamptz,
    version bigint NOT NULL DEFAULT 1,
    CONSTRAINT ck_users_email_format CHECK (
        email_normalized IS NULL
        OR (
            email_normalized = lower(btrim(email_normalized))
            AND email_normalized ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'
        )
    ),
    CONSTRAINT ck_users_phone_format CHECK (
        phone_e164 IS NULL
        OR phone_e164 ~ '^\+[1-9][0-9]{6,14}$'
    ),
    CONSTRAINT ck_users_email_verified CHECK (
        email_verified_at IS NULL
        OR email_normalized IS NOT NULL
    ),
    CONSTRAINT ck_users_phone_verified CHECK (
        phone_verified_at IS NULL
        OR phone_e164 IS NOT NULL
    ),
    CONSTRAINT ck_users_username CHECK (
        username IS NULL
        OR username ~ '^[a-z0-9][a-z0-9._-]{2,59}$'
    ),
    CONSTRAINT ck_users_identifier CHECK (
        status = 'deleted'
        OR email_normalized IS NOT NULL
        OR phone_e164 IS NOT NULL
        OR username IS NOT NULL
    ),
    CONSTRAINT ck_users_deleted CHECK (
        (status = 'deleted') = (deleted_at IS NOT NULL)
    )
);

COMMENT ON TABLE users IS 'Global identity (one per person). Access to an application tenant comes from tenant_membership. Never hard-deleted: fn_delete_user anonymises and sets status deleted.';

COMMENT ON COLUMN users.status IS 'pending (invited / unverified), active, suspended (admin), locked (admin hard lock, no expiry), deleted. Automatic lockout after failed sign-ins is time-bound in user_signin_state, not here.';

COMMENT ON COLUMN users.version IS 'Incremented on every update; carried on user.* outbox events so consumers apply changes in order.';

CREATE UNIQUE INDEX IF NOT EXISTS uq_users_username ON users (username)
WHERE
    username IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS uq_users_verified_phone ON users (phone_e164)
WHERE
    phone_verified_at IS NOT NULL;

CREATE INDEX IF NOT EXISTS ix_users_status ON users (status)
WHERE
    status <> 'active';

CREATE TABLE IF NOT EXISTS user_credentials (
    user_id uuid PRIMARY KEY REFERENCES users (user_id) ON DELETE CASCADE,
    password_hash text NOT NULL,
    password_changed_at timestamptz NOT NULL DEFAULT now(),
    hash_algorithm varchar(20) NOT NULL DEFAULT 'argon2id',
    must_change boolean NOT NULL DEFAULT false,
    expires_at timestamptz,
    CONSTRAINT ck_user_credentials_algorithm CHECK (
        hash_algorithm IN (
            'argon2id',
            'scrypt',
            'bcrypt'
        )
    ),
    CONSTRAINT ck_user_credentials_expiry CHECK (
        expires_at IS NULL
        OR expires_at > password_changed_at
    )
);

COMMENT ON COLUMN user_credentials.password_hash IS 'PHC string (argon2id recommended: m=19456, t=2, p=1). bcrypt / scrypt accepted for imports and rehashed at next sign-in. SENSITIVE.';

CREATE TABLE IF NOT EXISTS password_history (
    user_id uuid NOT NULL REFERENCES users (user_id) ON DELETE CASCADE,
    retired_at timestamptz NOT NULL DEFAULT clock_timestamp(),
    password_hash text NOT NULL,
    PRIMARY KEY (user_id, retired_at)
);

COMMENT ON TABLE password_history IS 'Previous password hashes (kept: largest password_history_count of the user''s tenants, default 5). A new password must not verify against any. SENSITIVE.';

CREATE TABLE IF NOT EXISTS external_identities (
    external_identity_id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
    user_id uuid NOT NULL REFERENCES users (user_id) ON DELETE CASCADE,
    issuer text NOT NULL,
    subject text NOT NULL,
    email_at_provider text,
    created_at timestamptz NOT NULL DEFAULT now(),
    sso_connection_id uuid,
    last_used_at timestamptz,
    UNIQUE (issuer, subject)
);

COMMENT ON TABLE external_identities IS 'Link of a user to a subject at an upstream IdP (tenant SSO, social). (issuer, subject) identifies the upstream account. subject is SENSITIVE.';

CREATE INDEX IF NOT EXISTS ix_external_identities_user ON external_identities (user_id);

-- =============================================================================
-- 2. MFA
-- =============================================================================
CREATE TABLE IF NOT EXISTS mfa_factors (
    factor_id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
    user_id uuid NOT NULL REFERENCES users (user_id) ON DELETE CASCADE,
    factor_type varchar(20) NOT NULL CHECK (factor_type IN ('totp')),
    secret_ciphertext text NOT NULL,
    verified_at timestamptz,
    created_at timestamptz NOT NULL DEFAULT now(),
    label varchar(60),
    last_used_step bigint,
    last_used_at timestamptz,
    revoked_at timestamptz,
    encryption_key_id varchar(40),
    CONSTRAINT fk_mfa_factors_encryption_key FOREIGN KEY (encryption_key_id) REFERENCES encryption_key (key_id),
    CONSTRAINT ck_mfa_factors_encryption_key CHECK (
        secret_ciphertext IS NULL
        OR encryption_key_id IS NOT NULL
    )
);

COMMENT ON COLUMN mfa_factors.secret_ciphertext IS 'TOTP seed encrypted by the application (AES-256-GCM with a KMS-held key). Never plain. SENSITIVE.';

COMMENT ON COLUMN mfa_factors.last_used_step IS 'TOTP time step of the last accepted code; a code of the same or an earlier step is refused (replay protection).';

CREATE INDEX IF NOT EXISTS ix_mfa_factors_user ON mfa_factors (user_id)
WHERE
    revoked_at IS NULL;

CREATE TABLE IF NOT EXISTS mfa_recovery_codes (
    recovery_code_id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
    user_id uuid NOT NULL REFERENCES users (user_id) ON DELETE CASCADE,
    batch_id uuid NOT NULL,
    code_hash text NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    used_at timestamptz,
    CONSTRAINT uq_mfa_recovery_codes_hash UNIQUE (user_id, code_hash)
);

COMMENT ON TABLE mfa_recovery_codes IS 'Single-use backup codes (hash only, e.g. SHA-256 of a 10-character code). Generating a new batch deletes the previous one. SENSITIVE.';

CREATE INDEX IF NOT EXISTS ix_mfa_recovery_codes_unused ON mfa_recovery_codes (user_id)
WHERE
    used_at IS NULL;

CREATE TABLE IF NOT EXISTS webauthn_credentials (
    webauthn_credential_id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
    user_id uuid NOT NULL REFERENCES users (user_id) ON DELETE CASCADE,
    credential_id bytea NOT NULL,
    public_key bytea NOT NULL,
    sign_count bigint NOT NULL DEFAULT 0,
    aaguid uuid,
    transports text [] NOT NULL DEFAULT '{}',
    backup_eligible boolean NOT NULL DEFAULT false,
    backup_state boolean NOT NULL DEFAULT false,
    attestation_format varchar(30),
    label varchar(60),
    created_at timestamptz NOT NULL DEFAULT now(),
    last_used_at timestamptz,
    revoked_at timestamptz,
    CONSTRAINT uq_webauthn_credentials_credential UNIQUE (credential_id),
    CONSTRAINT ck_webauthn_credentials_id CHECK (
        octet_length(credential_id) BETWEEN 16 AND 1023
    ),
    CONSTRAINT ck_webauthn_credentials_sign_count CHECK (sign_count >= 0),
    CONSTRAINT ck_webauthn_credentials_transports CHECK (
        transports <@ ARRAY[
            'usb',
            'nfc',
            'ble',
            'internal',
            'hybrid',
            'smart-card'
        ]::text []
    )
);

COMMENT ON TABLE webauthn_credentials IS 'Passkeys / security keys (WebAuthn). Usable as passwordless sign-in (tenant_security_policy.allowed_login_methods ∋ passkey) and as a second factor. The application rejects an assertion whose sign_count does not increase (cloned authenticator), except authenticators that always report 0.';

COMMENT ON COLUMN webauthn_credentials.public_key IS 'COSE public key from registration. Public, but only meaningful with the credential id.';

CREATE INDEX IF NOT EXISTS ix_webauthn_credentials_user ON webauthn_credentials (user_id)
WHERE
    revoked_at IS NULL;

CREATE TABLE IF NOT EXISTS pending_mfa_challenges (
    interaction_uid VARCHAR(255) PRIMARY KEY,
    user_id UUID NOT NULL,
    factor_id UUID NULL,
    expires_at TIMESTAMPTZ NOT NULL,
    purpose VARCHAR(20) NOT NULL,
    attempt_count INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT fk_pending_mfa_challenges_user FOREIGN KEY (user_id) REFERENCES users (user_id) ON DELETE CASCADE,
    CONSTRAINT fk_pending_mfa_challenges_factor FOREIGN KEY (factor_id) REFERENCES mfa_factors (factor_id) ON DELETE SET NULL,
    CONSTRAINT chk_pending_mfa_challenges_purpose CHECK (
        purpose IN ('login', 'enroll')
    ),
    CONSTRAINT chk_pending_mfa_challenges_attempt_count CHECK (attempt_count >= 0)
);

COMMENT ON TABLE pending_mfa_challenges IS 'Second-factor step of an interaction. The application refuses (and deletes) the challenge after 5 wrong codes.';

CREATE INDEX IF NOT EXISTS ix_pending_mfa_expiry ON pending_mfa_challenges (expires_at);

CREATE INDEX IF NOT EXISTS idx_pending_mfa_challenges_user ON pending_mfa_challenges (user_id);

CREATE INDEX IF NOT EXISTS idx_pending_mfa_challenges_factor ON pending_mfa_challenges (factor_id)
WHERE
    factor_id IS NOT NULL;

-- =============================================================================
-- 3. sign-in log, lockout, sessions, one-time tokens
-- =============================================================================
CREATE TABLE IF NOT EXISTS login_attempts (
    attempt_id bigserial PRIMARY KEY,
    email_normalized varchar(320),
    source_ip inet,
    succeeded boolean NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    user_id uuid,
    application_id uuid,
    tenant_id uuid,
    client_id varchar(180),
    method varchar(12) NOT NULL DEFAULT 'password',
    failure_reason varchar(30),
    user_agent text,
    CONSTRAINT fk_login_attempts_user FOREIGN KEY (user_id) REFERENCES users (user_id) ON DELETE SET NULL,
    CONSTRAINT ck_login_attempts_method CHECK (
        method IN (
            'password',
            'sso',
            'email_otp',
            'passkey',
            'refresh'
        )
    ),
    CONSTRAINT ck_login_attempts_failure CHECK (
        NOT succeeded
        OR failure_reason IS NULL
    ),
    CONSTRAINT ck_login_attempts_reason CHECK (
        failure_reason IS NULL
        OR failure_reason IN (
            'bad_password',
            'unknown_user',
            'locked',
            'not_active',
            'suspended',
            'mfa_failed',
            'no_membership',
            'tenant_suspended',
            'application_suspended',
            'expired_password',
            'sso_rejected',
            'rate_limited',
            'no_platform_role',
            'tenant_required',
            'tenant_mismatch'
        )
    )
);

COMMENT ON TABLE login_attempts IS 'Append-only sign-in log. user_id is resolved from email_normalized when the caller does not set it; the AFTER INSERT trigger maintains user_signin_state (lockout). No FKs to application / tenant / client on purpose: the log outlives them.';

COMMENT ON COLUMN login_attempts.failure_reason IS 'NULL on failure = legacy caller (counted as bad_password for lockout).';

CREATE INDEX IF NOT EXISTS ix_login_attempts_email ON login_attempts (
    email_normalized,
    created_at DESC
);

CREATE INDEX IF NOT EXISTS ix_login_attempts_user ON login_attempts (user_id, created_at DESC)
WHERE
    user_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS ix_login_attempts_ip_failed ON login_attempts (source_ip, created_at)
WHERE
    NOT succeeded;

CREATE INDEX IF NOT EXISTS brin_login_attempts_created ON login_attempts USING brin (created_at);

CREATE TABLE IF NOT EXISTS user_signin_state (
    user_id uuid PRIMARY KEY REFERENCES users (user_id) ON DELETE CASCADE,
    failed_count smallint NOT NULL DEFAULT 0,
    locked_until timestamptz,
    last_failure_at timestamptz,
    last_success_at timestamptz,
    CONSTRAINT ck_user_signin_state_failed CHECK (
        failed_count BETWEEN 0 AND 1000
    )
);

COMMENT ON TABLE user_signin_state IS 'Hot lockout state, off the users row (a failed sign-in does not bump users.version). Locked ⇔ locked_until > now(); expires by itself. Check with fn_is_locked(user_id).';

CREATE TABLE IF NOT EXISTS auth_sessions (
    session_id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
    user_id uuid NOT NULL REFERENCES users (user_id) ON DELETE CASCADE,
    created_at timestamptz NOT NULL DEFAULT now(),
    expires_at timestamptz NOT NULL,
    revoked_at timestamptz,
    application_id uuid,
    tenant_id uuid,
    client_id varchar(180),
    ip_address inet,
    user_agent text,
    device_name varchar(120),
    amr text [] NOT NULL DEFAULT '{}',
    acr varchar(60),
    last_seen_at timestamptz,
    revoked_reason varchar(30),
    oidc_session_uid text,
    CONSTRAINT ck_auth_sessions_expiry CHECK (expires_at > created_at),
    CONSTRAINT ck_auth_sessions_revoked CHECK (
        revoked_reason IS NULL
        OR revoked_at IS NOT NULL
    )
);

COMMENT ON TABLE auth_sessions IS 'User-visible sessions / devices ("signed in on …", sign out everywhere). Password change, suspension and deletion revoke them (triggers).';

COMMENT ON COLUMN auth_sessions.oidc_session_uid IS 'uid of the oidc-provider Session this row represents. When set: revoking the row deletes that provider session with its grants and tokens, and ending the provider session (logout, expiry) revokes the row. Set it with application_id / tenant_id / client_id when the sign-in completes; rows without it are revoked by user-wide fallbacks.';

CREATE INDEX IF NOT EXISTS ix_auth_sessions_user_active ON auth_sessions (user_id)
WHERE
    revoked_at IS NULL;

CREATE UNIQUE INDEX IF NOT EXISTS uq_auth_sessions_oidc_session ON auth_sessions (oidc_session_uid)
WHERE
    oidc_session_uid IS NOT NULL;

CREATE INDEX IF NOT EXISTS ix_auth_sessions_tenant_active ON auth_sessions (tenant_id, user_id)
WHERE
    revoked_at IS NULL;

CREATE INDEX IF NOT EXISTS ix_auth_sessions_expires ON auth_sessions (expires_at);

CREATE TABLE IF NOT EXISTS one_time_tokens (
    token_id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
    user_id uuid NOT NULL REFERENCES users (user_id) ON DELETE CASCADE,
    purpose varchar(20) NOT NULL,
    token_hash text NOT NULL,
    application_id uuid,
    tenant_id uuid,
    created_by uuid REFERENCES users (user_id) ON DELETE SET NULL,
    requested_ip inet,
    attempt_count smallint NOT NULL DEFAULT 0,
    created_at timestamptz NOT NULL DEFAULT now(),
    expires_at timestamptz NOT NULL,
    used_at timestamptz,
    invalidated_at timestamptz,
    CONSTRAINT uq_one_time_tokens_hash UNIQUE (token_hash),
    CONSTRAINT ck_one_time_tokens_purpose CHECK (
        purpose IN (
            'password_reset',
            'email_verify',
            'phone_verify',
            'invitation',
            'email_otp'
        )
    ),
    CONSTRAINT ck_one_time_tokens_expiry CHECK (
        expires_at > created_at
        AND expires_at <= created_at + CASE purpose
            WHEN 'invitation' THEN interval '14 days'
            WHEN 'email_otp' THEN interval '15 minutes'
            WHEN 'phone_verify' THEN interval '15 minutes'
            ELSE interval '24 hours'
        END
    ),
    CONSTRAINT ck_one_time_tokens_final CHECK (
        used_at IS NULL
        OR invalidated_at IS NULL
    ),
    CONSTRAINT ck_one_time_tokens_attempts CHECK (
        attempt_count BETWEEN 0 AND 10
    )
);

COMMENT ON TABLE one_time_tokens IS 'Password reset, e-mail / phone verification, invitations (with the application / tenant they invite to) and e-mail OTPs. Only the SHA-256 of the token is stored. One open token per user and purpose.';

CREATE UNIQUE INDEX IF NOT EXISTS uq_one_time_tokens_open ON one_time_tokens (user_id, purpose)
WHERE
    used_at IS NULL
    AND invalidated_at IS NULL;

-- =============================================================================
-- 4. applications, tenants, domains, SSO, security policy
-- =============================================================================
CREATE TABLE IF NOT EXISTS application (
    application_id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
    application_code varchar(80) NOT NULL UNIQUE,
    application_name varchar(160) NOT NULL,
    base_domain varchar(255),
    status varchar(20) NOT NULL DEFAULT 'active' CHECK (
        status IN (
            'active',
            'suspended',
            'archived'
        )
    ),
    created_at timestamptz NOT NULL DEFAULT now(),
    description text,
    updated_at timestamptz NOT NULL DEFAULT now(),
    application_kind varchar(10) NOT NULL DEFAULT 'tenant',
    CONSTRAINT ck_application_code CHECK (
        application_code ~ '^[a-z][a-z0-9_-]{1,79}$'
    ),
    CONSTRAINT ck_application_base_domain CHECK (
        base_domain IS NULL
        OR base_domain ~ '^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$'
    ),
    CONSTRAINT ck_application_kind CHECK (
        application_kind IN ('tenant', 'platform')
    )
);

COMMENT ON TABLE application IS 'Product (school, health, ecommerce, the CRM itself). Owns its tenants, clients and resource APIs.';

COMMENT ON COLUMN application.application_kind IS 'tenant: used by members of its tenants (tenant_membership). platform: has no tenants; used by platform operators (any active platform_user_role) under platform_security_policy — e.g. the CRM / staff console.';

CREATE TABLE IF NOT EXISTS tenant (
    tenant_id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
    application_id uuid NOT NULL REFERENCES application (application_id),
    tenant_code varchar(80) NOT NULL,
    tenant_name varchar(160) NOT NULL,
    tenant_slug varchar(100) NOT NULL,
    status varchar(20) NOT NULL DEFAULT 'active' CHECK (
        status IN (
            'active',
            'suspended',
            'archived'
        )
    ),
    created_at timestamptz NOT NULL DEFAULT now(),
    crm_tenant_id uuid,
    source_version bigint NOT NULL DEFAULT 0,
    suspended_at timestamptz,
    archived_at timestamptz,
    updated_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (application_id, tenant_code),
    UNIQUE (application_id, tenant_slug),
    UNIQUE (application_id, tenant_id),
    CONSTRAINT ck_tenant_code CHECK (
        tenant_code ~ '^[a-z0-9][a-z0-9_-]{1,79}$'
    ),
    CONSTRAINT ck_tenant_slug CHECK (
        tenant_slug ~ '^[a-z0-9]([a-z0-9-]{0,98}[a-z0-9])?$'
    )
);

COMMENT ON TABLE tenant IS 'Customer workspace of ONE application (the same customer on two applications = two tenants, linked by crm_tenant_id).';

COMMENT ON COLUMN tenant.crm_tenant_id IS 'Tenant id in crm_schema; kept in step by fn_apply_tenant_event. No FK on purpose: auth_schema references no other schema, so it can move to its own database later.';

COMMENT ON COLUMN tenant.source_version IS 'Version of the last applied CRM event; older or repeated events are ignored.';

CREATE UNIQUE INDEX IF NOT EXISTS uq_tenant_crm ON tenant (application_id, crm_tenant_id)
WHERE
    crm_tenant_id IS NOT NULL;

CREATE TABLE IF NOT EXISTS tenant_security_policy (
    tenant_id uuid PRIMARY KEY REFERENCES tenant (tenant_id) ON DELETE CASCADE,
    mfa_required boolean NOT NULL DEFAULT false,
    allowed_login_methods text [] NOT NULL DEFAULT ARRAY['password'],
    password_min_length smallint NOT NULL DEFAULT 12,
    password_history_count smallint NOT NULL DEFAULT 5,
    password_max_age_days smallint,
    lockout_threshold smallint NOT NULL DEFAULT 5,
    lockout_minutes smallint NOT NULL DEFAULT 15,
    session_idle_minutes smallint NOT NULL DEFAULT 30,
    session_max_hours smallint NOT NULL DEFAULT 12,
    step_up_minutes smallint NOT NULL DEFAULT 15,
    updated_at timestamptz NOT NULL DEFAULT now(),
    updated_by uuid,
    CONSTRAINT ck_tenant_security_methods CHECK (
        cardinality(allowed_login_methods) > 0
        AND allowed_login_methods <@ ARRAY[
            'password',
            'sso',
            'email_otp',
            'passkey'
        ]::text []
    ),
    CONSTRAINT ck_tenant_security_password CHECK (
        password_min_length BETWEEN 8 AND 128
        AND password_history_count BETWEEN 0 AND 24
        AND (
            password_max_age_days IS NULL
            OR password_max_age_days BETWEEN 30 AND 730
        )
    ),
    CONSTRAINT ck_tenant_security_lockout CHECK (
        lockout_threshold BETWEEN 3 AND 20
        AND lockout_minutes BETWEEN 1 AND 1440
    ),
    CONSTRAINT ck_tenant_security_session CHECK (
        session_idle_minutes BETWEEN 5 AND 1440
        AND session_max_hours BETWEEN 1 AND 720
        AND session_idle_minutes <= session_max_hours * 60
        AND step_up_minutes BETWEEN 1 AND 240
    )
);

COMMENT ON TABLE tenant_security_policy IS 'Sign-in, password, lockout, MFA and session policy of a tenant. A default row is created with each tenant. Credential-wide rules of a user (password, lockout, MFA enrolment) are the strictest across all their tenants: fn_effective_policy.';

CREATE TABLE IF NOT EXISTS platform_security_policy (
    singleton boolean PRIMARY KEY DEFAULT true,
    mfa_required boolean NOT NULL DEFAULT true,
    allowed_login_methods text [] NOT NULL DEFAULT ARRAY['password', 'passkey', 'sso'],
    password_min_length smallint NOT NULL DEFAULT 14,
    password_history_count smallint NOT NULL DEFAULT 12,
    password_max_age_days smallint,
    lockout_threshold smallint NOT NULL DEFAULT 5,
    lockout_minutes smallint NOT NULL DEFAULT 30,
    session_idle_minutes smallint NOT NULL DEFAULT 30,
    session_max_hours smallint NOT NULL DEFAULT 12,
    step_up_minutes smallint NOT NULL DEFAULT 15,
    updated_at timestamptz NOT NULL DEFAULT now(),
    updated_by uuid,
    CONSTRAINT ck_platform_security_singleton CHECK (singleton),
    CONSTRAINT ck_platform_security_methods CHECK (
        cardinality(allowed_login_methods) > 0
        AND allowed_login_methods <@ ARRAY[
            'password',
            'sso',
            'email_otp',
            'passkey'
        ]::text []
    ),
    CONSTRAINT ck_platform_security_password CHECK (
        password_min_length BETWEEN 8 AND 128
        AND password_history_count BETWEEN 0 AND 24
        AND (
            password_max_age_days IS NULL
            OR password_max_age_days BETWEEN 30 AND 730
        )
    ),
    CONSTRAINT ck_platform_security_lockout CHECK (
        lockout_threshold BETWEEN 3 AND 20
        AND lockout_minutes BETWEEN 1 AND 1440
    ),
    CONSTRAINT ck_platform_security_session CHECK (
        session_idle_minutes BETWEEN 5 AND 1440
        AND session_max_hours BETWEEN 1 AND 720
        AND session_idle_minutes <= session_max_hours * 60
        AND step_up_minutes BETWEEN 1 AND 240
    )
);

COMMENT ON TABLE platform_security_policy IS 'Policy of platform operators signing in to platform applications (one row). MFA is required by default. Applies to a user''s effective policy while they hold an active platform role.';

CREATE TABLE IF NOT EXISTS tenant_domain (
    tenant_domain_id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
    application_id uuid NOT NULL,
    tenant_id uuid NOT NULL,
    hostname varchar(255) NOT NULL UNIQUE,
    domain_type varchar(20) NOT NULL CHECK (
        domain_type IN ('platform', 'custom')
    ),
    is_verified boolean NOT NULL DEFAULT false,
    is_primary boolean NOT NULL DEFAULT false,
    created_at timestamptz NOT NULL DEFAULT now(),
    verification_token_hash text,
    verified_at timestamptz,
    updated_at timestamptz NOT NULL DEFAULT now(),
    FOREIGN KEY (application_id, tenant_id) REFERENCES tenant (application_id, tenant_id),
    CONSTRAINT ck_tenant_domain_hostname CHECK (
        hostname = lower(hostname)
        AND hostname ~ '^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$'
    ),
    CONSTRAINT ck_tenant_domain_verified CHECK (
        is_verified = (verified_at IS NOT NULL)
    ),
    CONSTRAINT ck_tenant_domain_primary CHECK (
        NOT is_primary
        OR is_verified
    )
);

COMMENT ON TABLE tenant_domain IS 'Host names of a tenant (home-tenant discovery from the request host). A custom domain is used only after DNS TXT verification; only a verified domain can be primary.';

CREATE UNIQUE INDEX IF NOT EXISTS uq_tenant_primary_domain ON tenant_domain (application_id, tenant_id)
WHERE
    is_primary;

CREATE TABLE IF NOT EXISTS tenant_sso_connection (
    sso_connection_id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
    tenant_id uuid NOT NULL REFERENCES tenant (tenant_id) ON DELETE CASCADE,
    provider_code varchar(80) NOT NULL,
    issuer text NOT NULL,
    client_id text NOT NULL,
    client_secret_ciphertext text NOT NULL,
    scopes text [] NOT NULL DEFAULT ARRAY['openid', 'profile', 'email'],
    enabled boolean NOT NULL DEFAULT false,
    created_at timestamptz NOT NULL DEFAULT now(),
    protocol varchar(4) NOT NULL DEFAULT 'oidc',
    display_name varchar(120),
    metadata jsonb NOT NULL DEFAULT '{}',
    jit_provisioning boolean NOT NULL DEFAULT false,
    trust_email boolean NOT NULL DEFAULT false,
    attribute_mapping jsonb NOT NULL DEFAULT '{}',
    updated_at timestamptz NOT NULL DEFAULT now(),
    encryption_key_id varchar(40),
    UNIQUE (tenant_id, provider_code),
    CONSTRAINT fk_tenant_sso_encryption_key FOREIGN KEY (encryption_key_id) REFERENCES encryption_key (key_id),
    CONSTRAINT ck_tenant_sso_encryption_key CHECK (
        client_secret_ciphertext IS NULL
        OR encryption_key_id IS NOT NULL
    ),
    CONSTRAINT ck_tenant_sso_protocol CHECK (protocol IN ('oidc', 'saml')),
    CONSTRAINT ck_tenant_sso_issuer CHECK (
        issuer ~ '^https://\S+$'
        OR issuer ~ '^http://(localhost|127\.0\.0\.1)[:/]'
    ),
    CONSTRAINT ck_tenant_sso_scopes CHECK (
        'openid' = ANY (scopes)
        OR protocol = 'saml'
    ),
    CONSTRAINT ck_tenant_sso_no_secret_in_metadata CHECK (
        NOT metadata ?| ARRAY[
            'client_secret',
            'private_key'
        ]
    )
);

COMMENT ON TABLE tenant_sso_connection IS 'Upstream IdP of a tenant (school Google Workspace, Entra ID). jit_provisioning: create the user on first sign-in; trust_email: the IdP is authoritative for e-mail (Entra sends no email_verified).';

COMMENT ON COLUMN tenant_sso_connection.client_secret_ciphertext IS 'Encrypted by the application (KMS key). SENSITIVE.';

COMMENT ON COLUMN tenant_sso_connection.metadata IS 'Endpoint overrides (authorization_endpoint, token_endpoint, jwks_uri) for IdPs without discovery. Never secrets.';

CREATE TABLE IF NOT EXISTS tenant_sso_domain (
    sso_connection_id uuid NOT NULL REFERENCES tenant_sso_connection (sso_connection_id) ON DELETE CASCADE,
    email_domain varchar(253) NOT NULL,
    PRIMARY KEY (
        sso_connection_id,
        email_domain
    ),
    CONSTRAINT ck_tenant_sso_domain CHECK (
        email_domain = lower(email_domain)
        AND email_domain ~ '^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$'
    )
);

COMMENT ON TABLE tenant_sso_domain IS 'Home-realm discovery: an e-mail of this domain signing in to the tenant is sent to this IdP.';

CREATE INDEX IF NOT EXISTS ix_tenant_sso_domain ON tenant_sso_domain (email_domain);

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_external_identities_sso_connection') THEN
        ALTER TABLE external_identities ADD CONSTRAINT fk_external_identities_sso_connection
            FOREIGN KEY (sso_connection_id) REFERENCES tenant_sso_connection (sso_connection_id) ON DELETE SET NULL;

END IF;

END $$;

-- =============================================================================
-- 5. signing keys
-- =============================================================================
CREATE TABLE IF NOT EXISTS signing_keys (
    key_id varchar(100) PRIMARY KEY,
    alg varchar(20) NOT NULL,
    private_jwk jsonb,
    public_jwk jsonb NOT NULL,
    active boolean NOT NULL DEFAULT false,
    created_at timestamptz NOT NULL DEFAULT now(),
    private_jwk_ciphertext text,
    private_key_ref text,
    status varchar(10) NOT NULL DEFAULT 'next',
    activated_at timestamptz,
    retired_at timestamptz,
    encryption_key_id varchar(40),
    CONSTRAINT fk_signing_keys_encryption_key FOREIGN KEY (encryption_key_id) REFERENCES encryption_key (key_id),
    CONSTRAINT ck_signing_keys_encryption_key CHECK (
        private_jwk_ciphertext IS NULL
        OR encryption_key_id IS NOT NULL
    ),
    CONSTRAINT ck_signing_keys_alg CHECK (
        alg IN (
            'RS256',
            'PS256',
            'ES256',
            'EdDSA'
        )
    ),
    CONSTRAINT ck_signing_keys_private CHECK (
        num_nonnulls (
            private_jwk,
            private_jwk_ciphertext,
            private_key_ref
        ) = 1
    ),
    CONSTRAINT ck_signing_keys_public_only CHECK (
        NOT (
            public_jwk ?| ARRAY[
                'd',
                'p',
                'q',
                'dp',
                'dq',
                'qi',
                'k'
            ]
        )
    ),
    CONSTRAINT ck_signing_keys_status CHECK (
        status IN (
            'next',
            'active',
            'retiring',
            'retired'
        )
    ),
    CONSTRAINT ck_signing_keys_active CHECK (active = (status = 'active')),
    CONSTRAINT ck_signing_keys_retired CHECK (
        (status = 'retired') = (retired_at IS NOT NULL)
    )
);

COMMENT ON TABLE signing_keys IS 'Token signing keys. Lifecycle next (published, not signing) → active (signs; exactly one) → retiring (published until its tokens expire) → retired. Code may keep toggling `active`: trg_signing_keys_status derives status.';

COMMENT ON COLUMN signing_keys.private_jwk IS 'DEPRECATED plain private key (v1 rows). New keys must use private_jwk_ciphertext (encrypted by the application) or private_key_ref (KMS / vault). Exactly one of the three is set. SENSITIVE.';

CREATE UNIQUE INDEX IF NOT EXISTS uq_auth_active_signing_key ON signing_keys (active)
WHERE
    active = true;

-- =============================================================================
-- 6. resource APIs, OAuth clients, scopes
-- =============================================================================
CREATE TABLE IF NOT EXISTS resource_servers (
    resource_server_id UUID PRIMARY KEY DEFAULT gen_random_uuid (),
    application_id UUID NOT NULL,
    tenant_id UUID NULL,
    resource_identifier TEXT NOT NULL UNIQUE,
    audience TEXT NOT NULL,
    access_token_ttl INTEGER NOT NULL DEFAULT 600,
    status VARCHAR(20) NOT NULL DEFAULT 'active',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    name varchar(160),
    description text,
    token_format varchar(6) NOT NULL DEFAULT 'jwt',
    CONSTRAINT chk_resource_server_ttl CHECK (
        access_token_ttl BETWEEN 60 AND 86400
    ),
    CONSTRAINT chk_resource_server_status CHECK (
        status IN ('active', 'inactive')
    ),
    CONSTRAINT fk_resource_servers_application FOREIGN KEY (application_id) REFERENCES application (application_id),
    CONSTRAINT fk_resource_servers_tenant FOREIGN KEY (application_id, tenant_id) REFERENCES tenant (application_id, tenant_id),
    CONSTRAINT ck_resource_servers_identifier CHECK (
        resource_identifier ~ '^(https://\S+|http://(localhost|127\.0\.0\.1)(:[0-9]+)?(/\S*)?|urn:[a-z0-9][a-z0-9-]*:\S+)$'
    ),
    CONSTRAINT ck_resource_servers_format CHECK (
        token_format IN ('jwt', 'opaque')
    )
);

COMMENT ON TABLE resource_servers IS 'API that accepts this server''s tokens (resource indicator = resource_identifier, token aud = audience). tenant_id NULL = shared by every tenant of the application; set = private to one tenant.';

COMMENT ON COLUMN resource_servers.access_token_ttl IS 'Seconds (60 – 86 400). Keep short (5–10 min): APIs re-read permissions per request, so revocations apply quickly.';

CREATE UNIQUE INDEX IF NOT EXISTS uq_resource_servers_audience ON resource_servers (audience);

CREATE INDEX IF NOT EXISTS idx_resource_servers_application ON resource_servers (
    application_id,
    tenant_id,
    status
);

CREATE TABLE IF NOT EXISTS resource_server_scopes (
    resource_server_id UUID NOT NULL,
    scope_code VARCHAR(150) NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'active',
    description text,
    is_default boolean NOT NULL DEFAULT false,
    created_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (
        resource_server_id,
        scope_code
    ),
    CONSTRAINT fk_resource_scope_server FOREIGN KEY (resource_server_id) REFERENCES resource_servers (resource_server_id) ON DELETE CASCADE,
    CONSTRAINT chk_resource_scope_status CHECK (
        status IN ('active', 'inactive')
    ),
    CONSTRAINT ck_resource_scope_code CHECK (
        scope_code ~ '^[a-z][a-z0-9_.-]*(:[a-z][a-z0-9_.-]*)*$'
    )
);

COMMENT ON TABLE resource_server_scopes IS 'Coarse scopes of an API (customer:read). Delegation limits, not user permissions: the API still checks the user''s roles (effective = scope ∩ permission). is_default: granted when a client asks for the API without naming scopes.';

CREATE INDEX IF NOT EXISTS idx_resource_scopes_server ON resource_server_scopes (resource_server_id, status);

CREATE TABLE IF NOT EXISTS oauth_clients (
    client_id varchar(180) PRIMARY KEY,
    application_id uuid NOT NULL,
    tenant_id uuid,
    client_name varchar(180) NOT NULL,
    client_kind varchar(20) NOT NULL CHECK (
        client_kind IN ('public', 'confidential')
    ),
    client_secret_hash text,
    redirect_uris text [] NOT NULL DEFAULT '{}',
    post_logout_redirect_uris text [] NOT NULL DEFAULT '{}',
    grant_types text [] NOT NULL DEFAULT ARRAY[
        'authorization_code',
        'refresh_token'
    ],
    response_types text [] NOT NULL DEFAULT ARRAY['code'],
    scopes text [] NOT NULL DEFAULT ARRAY['openid', 'profile', 'email'],
    token_endpoint_auth_method varchar(40) NOT NULL DEFAULT 'none',
    pkce_required boolean NOT NULL DEFAULT true,
    status varchar(20) NOT NULL DEFAULT 'active' CHECK (
        status IN (
            'active',
            'suspended',
            'revoked'
        )
    ),
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    client_secret_encrypted text,
    client_profile varchar(10) NOT NULL,
    jwks_uri text,
    jwks jsonb,
    service_user_id uuid,
    is_first_party boolean NOT NULL DEFAULT true,
    allowed_cors_origins text [] NOT NULL DEFAULT '{}',
    refresh_token_ttl integer,
    secret_rotated_at timestamptz,
    secret_expires_at timestamptz,
    description text,
    created_by uuid,
    updated_by uuid,
    encryption_key_id varchar(40),
    CONSTRAINT fk_oauth_clients_encryption_key FOREIGN KEY (encryption_key_id) REFERENCES encryption_key (key_id),
    CONSTRAINT ck_oauth_clients_encryption_key CHECK (
        client_secret_encrypted IS NULL
        OR encryption_key_id IS NOT NULL
    ),
    CONSTRAINT fk_oauth_client_application FOREIGN KEY (application_id) REFERENCES application (application_id),
    CONSTRAINT fk_oauth_client_tenant FOREIGN KEY (application_id, tenant_id) REFERENCES tenant (application_id, tenant_id),
    CONSTRAINT fk_oauth_clients_service_user FOREIGN KEY (service_user_id) REFERENCES users (user_id),
    CONSTRAINT ck_oauth_clients_id CHECK (
        client_id ~ '^[A-Za-z0-9][A-Za-z0-9._-]{2,179}$'
    ),
    CONSTRAINT ck_oauth_clients_auth CHECK (
        (
            client_kind = 'public'
            AND client_secret_hash IS NULL
            AND client_secret_encrypted IS NULL
            AND token_endpoint_auth_method = 'none'
        )
        OR (
            client_kind = 'confidential'
            AND token_endpoint_auth_method IN (
                'client_secret_basic',
                'client_secret_post'
            )
            AND client_secret_hash IS NOT NULL
        )
        OR (
            client_kind = 'confidential'
            AND token_endpoint_auth_method = 'private_key_jwt'
            AND (
                jwks_uri IS NOT NULL
                OR jwks IS NOT NULL
            )
        )
    ),
    CONSTRAINT ck_oauth_clients_profile_value CHECK (
        client_profile IN ('web', 'native', 'api')
    ),
    CONSTRAINT ck_oauth_clients_profile CHECK (
        (
            client_profile = 'native'
            AND client_kind = 'public'
            AND pkce_required
        )
        OR (
            client_profile = 'api'
            AND client_kind = 'confidential'
            AND cardinality(redirect_uris) = 0
            AND grant_types <@ ARRAY[
                'client_credentials',
                'urn:ietf:params:oauth:grant-type:token-exchange'
            ]::text []
        )
        OR (
            client_profile = 'web'
            AND (
                client_kind = 'confidential'
                OR pkce_required
            )
        )
    ),
    CONSTRAINT ck_oauth_clients_redirects CHECK (
        fn_valid_redirect_uris (client_profile, redirect_uris)
        AND fn_valid_redirect_uris (
            client_profile,
            post_logout_redirect_uris
        )
    ),
    CONSTRAINT ck_oauth_clients_code_needs_redirect CHECK (
        NOT (
            'authorization_code' = ANY (grant_types)
        )
        OR cardinality(redirect_uris) > 0
    ),
    CONSTRAINT ck_oauth_clients_grant_types CHECK (
        cardinality(grant_types) > 0
        AND grant_types <@ ARRAY[
            'authorization_code',
            'refresh_token',
            'client_credentials',
            'urn:ietf:params:oauth:grant-type:device_code',
            'urn:ietf:params:oauth:grant-type:token-exchange'
        ]::text []
    ),
    CONSTRAINT ck_oauth_clients_response_types CHECK (
        response_types <@ ARRAY['code']::text []
    ),
    CONSTRAINT ck_oauth_clients_scopes CHECK (
        fn_array_all_match (
            scopes,
            '^[a-z][a-z0-9_.-]*(:[a-z][a-z0-9_.-]*)*$'
        )
    ),
    CONSTRAINT ck_oauth_clients_cors CHECK (
        fn_array_all_match (
            allowed_cors_origins,
            '^https?://[^/\s]+$'
        )
    ),
    CONSTRAINT ck_oauth_clients_service_user CHECK (
        service_user_id IS NULL
        OR client_profile = 'api'
    ),
    CONSTRAINT ck_oauth_clients_refresh_ttl CHECK (
        refresh_token_ttl IS NULL
        OR refresh_token_ttl BETWEEN 300 AND 31536000
    ),
    CONSTRAINT ck_oauth_clients_jwks CHECK (
        jwks IS NULL
        OR jwks ? 'keys'
    )
);

COMMENT ON TABLE oauth_clients IS 'Client of an application (tenant_id NULL = shared by all its tenants; set = private to one tenant). client_profile: web (browser), native (mobile / desktop: public + PKCE), api (machine: confidential, no redirects, acts as service_user_id). Arrays are validated by CHECK constraints.';

COMMENT ON COLUMN oauth_clients.client_profile IS 'Derived on insert when not given (custom-scheme redirect → native; confidential without redirects → api; else web).';

COMMENT ON COLUMN oauth_clients.client_secret_hash IS 'Hash of the client secret (verification / audit). SENSITIVE.';

COMMENT ON COLUMN oauth_clients.client_secret_encrypted IS 'Secret encrypted by the application for oidc-provider, which needs the original to authenticate the client. SENSITIVE.';

CREATE INDEX IF NOT EXISTS ix_oauth_clients_application ON oauth_clients (application_id, tenant_id)
WHERE
    status = 'active';

CREATE TABLE IF NOT EXISTS oauth_client_resources (
    client_id varchar(180) NOT NULL,
    resource_server_id UUID NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'active',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (client_id, resource_server_id),
    CONSTRAINT fk_client_resource_server FOREIGN KEY (resource_server_id) REFERENCES resource_servers (resource_server_id) ON DELETE CASCADE,
    CONSTRAINT fk_client_resource_client FOREIGN KEY (client_id) REFERENCES oauth_clients (client_id) ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT chk_client_resource_status CHECK (
        status IN ('active', 'inactive')
    )
);

COMMENT ON TABLE oauth_client_resources IS 'APIs a client may get tokens for. The API must belong to the client''s application, and a tenant-private API only to that tenant''s clients (trg_oauth_client_resources_scope).';

CREATE INDEX IF NOT EXISTS idx_client_resources_client ON oauth_client_resources (client_id, status);

CREATE INDEX IF NOT EXISTS ix_client_resources_server ON oauth_client_resources (resource_server_id);

CREATE TABLE IF NOT EXISTS oauth_client_scopes (
    client_id varchar(180) NOT NULL,
    resource_server_id uuid NOT NULL,
    scope_code varchar(150) NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (
        client_id,
        resource_server_id,
        scope_code
    ),
    CONSTRAINT fk_oauth_client_scopes_resource FOREIGN KEY (client_id, resource_server_id) REFERENCES oauth_client_resources (client_id, resource_server_id) ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT fk_oauth_client_scopes_scope FOREIGN KEY (
        resource_server_id,
        scope_code
    ) REFERENCES resource_server_scopes (
        resource_server_id,
        scope_code
    ) ON DELETE CASCADE ON UPDATE CASCADE
);

COMMENT ON TABLE oauth_client_scopes IS 'Optional least-privilege list: when a client has rows for an API it may request only those scopes; with no rows, every active scope of the API (fn_client_resource_scopes).';

-- =============================================================================
-- 7. oidc-provider storage
-- =============================================================================
CREATE TABLE IF NOT EXISTS oidc_artifacts (
    artifact_id text PRIMARY KEY,
    model_name varchar(80) NOT NULL,
    payload jsonb NOT NULL,
    grant_id text,
    user_code text,
    uid text,
    expires_at timestamptz,
    consumed_at timestamptz,
    created_at timestamptz NOT NULL DEFAULT now(),
    account_id uuid GENERATED ALWAYS AS (
        CASE
            WHEN payload ->> 'accountId' ~ '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$' THEN (payload ->> 'accountId')::uuid
        END
    ) STORED,
    session_uid text GENERATED ALWAYS AS (
        CASE
            WHEN model_name = 'Session' THEN payload ->> 'uid'
            ELSE payload ->> 'sessionUid'
        END
    ) STORED,
    client_id text GENERATED ALWAYS AS (payload ->> 'clientId') STORED
);

COMMENT ON COLUMN oidc_artifacts.session_uid IS 'Generated: the provider session a Session row is, or a token / code belongs to (payload.sessionUid). Revocation by session (fn_revoke_oidc_session).';

COMMENT ON COLUMN oidc_artifacts.client_id IS 'Generated from payload.clientId (grants, codes, tokens): revocation by client and by application.';

COMMENT ON TABLE oidc_artifacts IS 'oidc-provider adapter storage (Session, Grant, Interaction, AuthorizationCode, RefreshToken, …). Purged by fn_purge_expired.';

COMMENT ON COLUMN oidc_artifacts.account_id IS 'Generated from payload.accountId so every session / grant / refresh token of a user can be revoked with one indexed DELETE (password change, suspension).';

CREATE INDEX IF NOT EXISTS ix_oidc_artifacts_expiry ON oidc_artifacts (expires_at);

CREATE INDEX IF NOT EXISTS ix_oidc_artifacts_model_user_code ON oidc_artifacts (model_name, user_code)
WHERE
    user_code IS NOT NULL;

CREATE INDEX IF NOT EXISTS ix_oidc_artifacts_model_uid ON oidc_artifacts (model_name, uid)
WHERE
    uid IS NOT NULL;

CREATE INDEX IF NOT EXISTS ix_oidc_artifacts_grant ON oidc_artifacts (grant_id)
WHERE
    grant_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS ix_oidc_artifacts_account ON oidc_artifacts (account_id)
WHERE
    account_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS ix_oidc_artifacts_session ON oidc_artifacts (session_uid)
WHERE
    session_uid IS NOT NULL;

CREATE INDEX IF NOT EXISTS ix_oidc_artifacts_client ON oidc_artifacts (client_id, account_id)
WHERE
    client_id IS NOT NULL;

-- =============================================================================
-- 8. platform operators and logs
-- =============================================================================
CREATE TABLE IF NOT EXISTS platform_role (
    platform_role_id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
    role_code varchar(80) NOT NULL UNIQUE,
    role_name varchar(160) NOT NULL,
    description text,
    is_system boolean NOT NULL DEFAULT false,
    created_at timestamptz NOT NULL DEFAULT now()
);

COMMENT ON TABLE platform_role IS 'Roles of platform operators (global, never tenant-managed).';

CREATE TABLE IF NOT EXISTS platform_permission (
    platform_permission_id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
    permission_code varchar(160) NOT NULL UNIQUE,
    description text,
    CONSTRAINT ck_platform_permission_code CHECK (
        permission_code ~ '^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*)+$'
    )
);

CREATE TABLE IF NOT EXISTS platform_role_permission (
    platform_role_id uuid NOT NULL REFERENCES platform_role (platform_role_id) ON DELETE CASCADE,
    platform_permission_id uuid NOT NULL REFERENCES platform_permission (platform_permission_id) ON DELETE CASCADE,
    PRIMARY KEY (
        platform_role_id,
        platform_permission_id
    )
);

CREATE INDEX IF NOT EXISTS ix_platform_role_permission_permission ON platform_role_permission (platform_permission_id);

CREATE TABLE IF NOT EXISTS platform_user_role (
    user_id uuid NOT NULL REFERENCES users (user_id) ON DELETE CASCADE,
    platform_role_id uuid NOT NULL REFERENCES platform_role (platform_role_id) ON DELETE CASCADE,
    assigned_by uuid REFERENCES users (user_id),
    created_at timestamptz NOT NULL DEFAULT now(),
    expires_at timestamptz,
    reason text,
    PRIMARY KEY (user_id, platform_role_id),
    CONSTRAINT ck_platform_user_role_self CHECK (
        assigned_by IS NULL
        OR assigned_by <> user_id
    ),
    CONSTRAINT ck_platform_user_role_expiry CHECK (
        expires_at IS NULL
        OR expires_at > created_at
    )
);

COMMENT ON TABLE platform_user_role IS 'Operator role grants. expires_at = just-in-time elevation. Nobody grants themselves; the last active super admin cannot be removed.';

CREATE INDEX IF NOT EXISTS ix_platform_user_role_role ON platform_user_role (platform_role_id);

CREATE TABLE IF NOT EXISTS platform_audit_log (
    audit_id bigserial PRIMARY KEY,
    actor_user_id uuid,
    action varchar(160) NOT NULL,
    target_type varchar(100) NOT NULL,
    target_id text,
    source_ip inet,
    details jsonb NOT NULL DEFAULT '{}',
    created_at timestamptz NOT NULL DEFAULT now(),
    application_id uuid,
    tenant_id uuid,
    request_id varchar(100),
    user_agent text
);

COMMENT ON TABLE platform_audit_log IS 'Append-only log of operator / admin actions. No FKs: it outlives what it describes. Ship to the SIEM.';

CREATE INDEX IF NOT EXISTS ix_platform_audit_actor ON platform_audit_log (
    actor_user_id,
    created_at DESC
);

CREATE INDEX IF NOT EXISTS ix_platform_audit_target ON platform_audit_log (target_type, target_id);

CREATE INDEX IF NOT EXISTS brin_platform_audit_created ON platform_audit_log USING brin (created_at);

CREATE TABLE IF NOT EXISTS oauth_client_audit (
    audit_id bigserial PRIMARY KEY,
    client_id varchar(180) NOT NULL,
    action varchar(40) NOT NULL,
    actor_user_id uuid,
    details jsonb NOT NULL DEFAULT '{}',
    created_at timestamptz NOT NULL DEFAULT now()
);

COMMENT ON TABLE oauth_client_audit IS 'Append-only history of client changes (created, secret_rotated, suspended …). Never contains secrets.';

CREATE INDEX IF NOT EXISTS ix_oauth_client_audit_client ON oauth_client_audit (client_id, created_at DESC);

CREATE TABLE IF NOT EXISTS security_event (
    security_event_id bigserial PRIMARY KEY,
    user_id uuid REFERENCES users (user_id) ON DELETE SET NULL,
    event_type varchar(40) NOT NULL,
    application_id uuid,
    tenant_id uuid,
    actor_user_id uuid,
    ip_address inet,
    user_agent text,
    details jsonb NOT NULL DEFAULT '{}',
    occurred_at timestamptz NOT NULL DEFAULT clock_timestamp(),
    CONSTRAINT ck_security_event_type CHECK (
        event_type IN (
            'user.status_changed',
            'user.deleted',
            'password.changed',
            'password.reset_requested',
            'mfa.enrolled',
            'mfa.revoked',
            'mfa.recovery_codes_generated',
            'mfa.recovery_code_used',
            'sessions.revoked',
            'sso.linked',
            'sso.unlinked',
            'membership.changed',
            'platform_role.granted',
            'platform_role.revoked',
            'signing_key.rotated',
            'passkey.registered',
            'passkey.revoked'
        )
    )
);

COMMENT ON TABLE security_event IS 'Append-only account security history (also shown to the user as "recent security activity"). Sign-ins are in login_attempts.';

CREATE INDEX IF NOT EXISTS ix_security_event_user ON security_event (user_id, occurred_at DESC)
WHERE
    user_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS brin_security_event_occurred ON security_event USING brin (occurred_at);

-- =============================================================================
-- 9. events: outbox (to the CRM / applications) and inbox (from the CRM)
-- =============================================================================
CREATE TABLE IF NOT EXISTS outbox_event (
    event_id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
    aggregate_type varchar(20) NOT NULL,
    aggregate_id uuid NOT NULL,
    aggregate_version bigint NOT NULL,
    event_type varchar(40) NOT NULL,
    application_id uuid,
    tenant_id uuid,
    payload jsonb NOT NULL,
    occurred_at timestamptz NOT NULL DEFAULT clock_timestamp(),
    published_at timestamptz,
    attempts smallint NOT NULL DEFAULT 0,
    last_error text,
    CONSTRAINT ck_outbox_event_type CHECK (
        event_type IN (
            'user.upserted',
            'user.deleted',
            'membership.upserted',
            'membership.deleted'
        )
    )
);

COMMENT ON TABLE outbox_event IS 'Transactional outbox. user.* → the CRM and every application the user is a member of; membership.* → the application of application_id (it keeps the user in the tenant schema). Relay publishes in occurred_at order; consumers apply only newer aggregate_version.';

CREATE INDEX IF NOT EXISTS ix_outbox_event_unpublished ON outbox_event (occurred_at)
WHERE
    published_at IS NULL;

CREATE TABLE IF NOT EXISTS inbox_event (
    source varchar(20) NOT NULL,
    message_id text NOT NULL,
    event_type varchar(60) NOT NULL,
    received_at timestamptz NOT NULL DEFAULT now(),
    processed_at timestamptz,
    PRIMARY KEY (source, message_id)
);

COMMENT ON TABLE inbox_event IS 'De-duplication of consumed events (CRM tenant / application sync).';

CREATE SEQUENCE IF NOT EXISTS membership_event_version;

-- =============================================================================
-- 10. tenant memberships: who may sign in to which tenant (written by the CRM: fn_set_membership)
-- =============================================================================

DROP TABLE IF EXISTS tenant_membership CASCADE;

CREATE TABLE IF NOT EXISTS tenant_membership (
    membership_id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
    auth_user_id uuid NOT NULL,
    application_id uuid NOT NULL REFERENCES application (application_id),
    tenant_id uuid NOT NULL,
    status varchar(20) NOT NULL DEFAULT 'invited' CHECK (
        status IN (
            'invited',
            'active',
            'suspended',
            'revoked'
        )
    ),
    is_default boolean NOT NULL DEFAULT false,
    created_at timestamptz NOT NULL DEFAULT now(),
    invited_by uuid,
    activated_at timestamptz,
    revoked_at timestamptz,
    source varchar(12) NOT NULL DEFAULT 'admin',
    updated_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (
        application_id,
        tenant_id,
        auth_user_id
    ),
    FOREIGN KEY (application_id, tenant_id) REFERENCES tenant (application_id, tenant_id),
    CONSTRAINT fk_tenant_membership_user FOREIGN KEY (auth_user_id) REFERENCES users (user_id) ON DELETE CASCADE,
    CONSTRAINT fk_tenant_membership_invited_by FOREIGN KEY (invited_by) REFERENCES users (user_id) ON DELETE SET NULL,
    CONSTRAINT ck_tenant_membership_revoked CHECK (
        (status = 'revoked') = (revoked_at IS NOT NULL)
    ),
    CONSTRAINT ck_tenant_membership_source CHECK (
        source IN (
            'provisioning',
            'admin',
            'invitation',
            'sso_jit',
            'sync'
        )
    )
);

-- v4 upgrade compatibility: older auth_schema/iam tables may already exist
-- because CREATE TABLE IF NOT EXISTS does not add newly introduced columns.
-- The lifecycle trigger below requires these columns to be present.
ALTER TABLE tenant_membership
ADD COLUMN IF NOT EXISTS invited_by uuid,
ADD COLUMN IF NOT EXISTS activated_at timestamptz,
ADD COLUMN IF NOT EXISTS revoked_at timestamptz,
ADD COLUMN IF NOT EXISTS source varchar(12) NOT NULL DEFAULT 'admin',
ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();

COMMENT ON TABLE tenant_membership IS 'A user''s access to one tenant of one application. Required to sign in to that tenant. is_default: the tenant picked when the user signs in to the application without choosing one (one per user and application).';

CREATE INDEX IF NOT EXISTS ix_tenant_membership_user ON tenant_membership (
    auth_user_id,
    application_id,
    status
);

CREATE INDEX IF NOT EXISTS ix_tenant_membership_tenant ON tenant_membership (
    application_id,
    tenant_id,
    status
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_tenant_membership_default ON tenant_membership (auth_user_id, application_id)
WHERE
    is_default;

-- =============================================================================
-- 11. triggers and functions
-- =============================================================================

-- updated_at / append-only
DO $$
DECLARE
    t text;
BEGIN
    FOREACH t IN ARRAY ARRAY['users', 'application', 'tenant', 'tenant_security_policy',
                             'platform_security_policy',
                             'tenant_domain', 'tenant_sso_connection', 'resource_servers',
                             'oauth_clients', 'tenant_membership'] LOOP
        EXECUTE format('DROP TRIGGER IF EXISTS trg_updated_at ON %s', t);
        EXECUTE format('CREATE TRIGGER trg_updated_at BEFORE UPDATE ON %s FOR EACH ROW EXECUTE FUNCTION tg_set_updated_at()', t);
    END LOOP;
    FOREACH t IN ARRAY ARRAY['login_attempts', 'platform_audit_log', 'oauth_client_audit',
                             'security_event', 'password_history'] LOOP
        EXECUTE format('DROP TRIGGER IF EXISTS trg_append_only ON %s', t);
        EXECUTE format('CREATE TRIGGER trg_append_only BEFORE UPDATE ON %s FOR EACH ROW EXECUTE FUNCTION tg_forbid_mutation()', t);
    END LOOP;
END $$;

-- security log helper and sign-out everywhere
CREATE OR REPLACE FUNCTION fn_log_security_event(p_user_id uuid, p_event_type text, p_details jsonb DEFAULT '{}')
    RETURNS void LANGUAGE sql AS $$
    INSERT INTO security_event (user_id, event_type, actor_user_id, details)
    VALUES (p_user_id, p_event_type, nullif(current_setting('auth.actor_user_id', true), '')::uuid, coalesce(p_details, '{}'))
$$;

COMMENT ON FUNCTION fn_log_security_event (uuid, text, jsonb) IS 'Appends to security_event; the actor is SET LOCAL auth.actor_user_id of the admin request (NULL for the user themself / the system).';

CREATE OR REPLACE FUNCTION fn_revoke_user_sessions(p_user_id uuid, p_reason text) RETURNS integer
    LANGUAGE plpgsql AS $$
DECLARE
    v_sessions integer;
    v_artifacts integer;
BEGIN
    UPDATE auth_sessions SET revoked_at = now(), revoked_reason = left(p_reason, 30)
     WHERE user_id = p_user_id AND revoked_at IS NULL;
    GET DIAGNOSTICS v_sessions = ROW_COUNT;
    DELETE FROM oidc_artifacts WHERE account_id = p_user_id;
    GET DIAGNOSTICS v_artifacts = ROW_COUNT;
    DELETE FROM pending_mfa_challenges WHERE user_id = p_user_id;
    PERFORM fn_log_security_event(p_user_id, 'sessions.revoked',
            jsonb_build_object('reason', p_reason, 'sessions', v_sessions, 'artifacts', v_artifacts));
    RETURN v_sessions + v_artifacts;
END;
$$;

COMMENT ON FUNCTION fn_revoke_user_sessions (uuid, text) IS 'Signs a user out everywhere: revokes auth_sessions and deletes their oidc-provider sessions, grants and refresh tokens. Access tokens already issued expire within the API''s access_token_ttl.';

-- policies (A1, A2) ----------------------------------------------------------------
CREATE OR REPLACE FUNCTION fn_has_platform_role(p_user_id uuid) RETURNS boolean
    LANGUAGE sql STABLE AS $$
    SELECT EXISTS (SELECT 1 FROM platform_user_role pur
                    WHERE pur.user_id = p_user_id AND (pur.expires_at IS NULL OR pur.expires_at > now()))
$$;

CREATE OR REPLACE FUNCTION fn_effective_policy(p_user_id uuid)
    RETURNS TABLE (mfa_required boolean, password_min_length smallint, password_history_count smallint,
                   password_max_age_days smallint, lockout_threshold smallint, lockout_minutes smallint, policy_count integer)
    LANGUAGE sql STABLE AS $$
    WITH pol AS (
        SELECT tsp.mfa_required, tsp.password_min_length, tsp.password_history_count, tsp.password_max_age_days,
               tsp.lockout_threshold, tsp.lockout_minutes
          FROM tenant_membership mem
          JOIN tenant ten ON ten.tenant_id = mem.tenant_id AND ten.status = 'active'
          JOIN tenant_security_policy tsp ON tsp.tenant_id = mem.tenant_id
         WHERE mem.auth_user_id = p_user_id AND mem.status IN ('invited', 'active')
        UNION ALL
        SELECT psp.mfa_required, psp.password_min_length, psp.password_history_count, psp.password_max_age_days,
               psp.lockout_threshold, psp.lockout_minutes
          FROM platform_security_policy psp
         WHERE fn_has_platform_role(p_user_id))
    SELECT coalesce(bool_or(pol.mfa_required), false),
           coalesce(max(pol.password_min_length), 12)::smallint,
           coalesce(max(pol.password_history_count), 5)::smallint,
           min(pol.password_max_age_days)::smallint,
           coalesce(min(pol.lockout_threshold), 5)::smallint,
           coalesce(max(pol.lockout_minutes), 15)::smallint,
           count(*)::integer
      FROM pol
$$;

COMMENT ON FUNCTION fn_effective_policy (uuid) IS 'Credential-wide rules of a global user = strictest across the policies of their active tenants (and the platform policy while they hold a platform role): MFA required if any requires it, longest minimum length and history, shortest maximum age, lowest lockout threshold, longest lockout. Defaults 12 / 5 / none / 5 / 15 when the user has no policy. Check new passwords against it.';

CREATE OR REPLACE FUNCTION fn_context_policy(p_application_id uuid, p_tenant_id uuid)
    RETURNS TABLE (mfa_required boolean, allowed_login_methods text[], session_idle_minutes smallint,
                   session_max_hours smallint, step_up_minutes smallint)
    LANGUAGE sql STABLE AS $$
    SELECT coalesce(pol.mfa_required, false), coalesce(pol.allowed_login_methods, ARRAY['password']),
           coalesce(pol.session_idle_minutes, 30)::smallint, coalesce(pol.session_max_hours, 12)::smallint,
           coalesce(pol.step_up_minutes, 15)::smallint
      FROM (SELECT 1) one
      LEFT JOIN LATERAL (
            SELECT psp.mfa_required, psp.allowed_login_methods, psp.session_idle_minutes, psp.session_max_hours, psp.step_up_minutes
              FROM platform_security_policy psp
             WHERE EXISTS (SELECT 1 FROM application app WHERE app.application_id = p_application_id AND app.application_kind = 'platform')
            UNION ALL
            SELECT tsp.mfa_required, tsp.allowed_login_methods, tsp.session_idle_minutes, tsp.session_max_hours, tsp.step_up_minutes
              FROM tenant_security_policy tsp
              JOIN tenant ten ON ten.tenant_id = tsp.tenant_id AND ten.application_id = p_application_id
             WHERE tsp.tenant_id = p_tenant_id
            LIMIT 1) pol ON true
$$;

COMMENT ON FUNCTION fn_context_policy (uuid, uuid) IS 'Rules of one sign-in context: the tenant''s policy, or the platform policy for a platform application. Decides the login methods offered, whether MFA is challenged here, session lifetime and step-up window.';

CREATE OR REPLACE FUNCTION fn_user_has_mfa(p_user_id uuid) RETURNS boolean
    LANGUAGE sql STABLE AS $$
    SELECT EXISTS (SELECT 1 FROM mfa_factors mf WHERE mf.user_id = p_user_id AND mf.verified_at IS NOT NULL AND mf.revoked_at IS NULL)
        OR EXISTS (SELECT 1 FROM webauthn_credentials wc WHERE wc.user_id = p_user_id AND wc.revoked_at IS NULL)
$$;

COMMENT ON FUNCTION fn_user_has_mfa (uuid) IS 'The user has a usable second factor (verified TOTP or a passkey).';

-- users: version, outbox, lifecycle
CREATE OR REPLACE FUNCTION tg_users_version() RETURNS trigger
    LANGUAGE plpgsql AS $$
BEGIN
    NEW.version := OLD.version + 1;
    IF NEW.status = 'deleted' AND OLD.status <> 'deleted' THEN
        NEW.deleted_at := coalesce(NEW.deleted_at, now());
    END IF;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_users_version ON users;

CREATE TRIGGER trg_users_version BEFORE UPDATE ON users FOR EACH ROW EXECUTE FUNCTION tg_users_version();

CREATE OR REPLACE FUNCTION tg_users_outbox() RETURNS trigger
    LANGUAGE plpgsql AS $$
BEGIN
    IF TG_OP = 'UPDATE' AND (OLD.email_normalized, OLD.display_name, OLD.locale, OLD.status, OLD.phone_e164, OLD.username)
                        IS NOT DISTINCT FROM (NEW.email_normalized, NEW.display_name, NEW.locale, NEW.status, NEW.phone_e164, NEW.username) THEN
        RETURN NULL;
    END IF;
    INSERT INTO outbox_event (aggregate_type, aggregate_id, aggregate_version, event_type, payload)
    VALUES ('user', NEW.user_id, NEW.version, CASE WHEN NEW.status = 'deleted' THEN 'user.deleted' ELSE 'user.upserted' END,
            jsonb_build_object('user_id', NEW.user_id, 'version', NEW.version, 'email', NEW.email_normalized,
                               'display_name', NEW.display_name, 'locale', NEW.locale, 'status', NEW.status));
    RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS trg_users_outbox ON users;

CREATE TRIGGER trg_users_outbox AFTER INSERT OR UPDATE ON users FOR EACH ROW EXECUTE FUNCTION tg_users_outbox();

CREATE OR REPLACE FUNCTION tg_users_status_changed() RETURNS trigger
    LANGUAGE plpgsql AS $$
BEGIN
    PERFORM fn_log_security_event(NEW.user_id, 'user.status_changed', jsonb_build_object('from', OLD.status, 'to', NEW.status));
    IF NEW.status IN ('suspended', 'locked', 'deleted') THEN
        PERFORM fn_revoke_user_sessions(NEW.user_id, 'user_' || NEW.status);
        UPDATE one_time_tokens SET invalidated_at = now()
         WHERE user_id = NEW.user_id AND used_at IS NULL AND invalidated_at IS NULL;
    END IF;
    RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS trg_users_status_changed ON users;

CREATE TRIGGER trg_users_status_changed AFTER UPDATE OF status ON users
    FOR EACH ROW WHEN (OLD.status IS DISTINCT FROM NEW.status) EXECUTE FUNCTION tg_users_status_changed();

CREATE OR REPLACE FUNCTION fn_delete_user(p_user_id uuid) RETURNS void
    LANGUAGE plpgsql AS $$
BEGIN
    UPDATE users
       SET status = 'deleted', deleted_at = coalesce(deleted_at, now()), email_normalized = NULL, email_verified_at = NULL,
           phone_e164 = NULL, phone_verified_at = NULL, username = NULL, display_name = 'Deleted user'
     WHERE user_id = p_user_id;
    DELETE FROM user_credentials WHERE user_id = p_user_id;
    DELETE FROM mfa_factors WHERE user_id = p_user_id;
    DELETE FROM mfa_recovery_codes WHERE user_id = p_user_id;
    DELETE FROM webauthn_credentials WHERE user_id = p_user_id;
    DELETE FROM external_identities WHERE user_id = p_user_id;
    UPDATE tenant_membership SET status = 'revoked', revoked_at = coalesce(revoked_at, now())
     WHERE auth_user_id = p_user_id AND status <> 'revoked';
    PERFORM fn_log_security_event(p_user_id, 'user.deleted');
END;
$$;

COMMENT ON FUNCTION fn_delete_user (uuid) IS 'Right to erasure: anonymises the identity (frees the e-mail for re-registration), removes credentials, factors and links, revokes memberships and sessions. The row and its id stay so logs and foreign keys remain valid.';

-- credentials: history and sign-out on change
CREATE OR REPLACE FUNCTION tg_password_changed() RETURNS trigger
    LANGUAGE plpgsql AS $$
DECLARE
    v_keep integer;
BEGIN
    SELECT pol.password_history_count INTO v_keep FROM fn_effective_policy(NEW.user_id) pol;
    IF v_keep > 0 THEN
        INSERT INTO password_history (user_id, password_hash) VALUES (OLD.user_id, OLD.password_hash);
        DELETE FROM password_history h
         WHERE h.user_id = NEW.user_id
           AND h.retired_at < (SELECT min(x.retired_at) FROM (SELECT retired_at FROM password_history
                                                              WHERE user_id = NEW.user_id ORDER BY retired_at DESC LIMIT v_keep) x);
    END IF;
    PERFORM fn_log_security_event(NEW.user_id, 'password.changed');
    PERFORM fn_revoke_user_sessions(NEW.user_id, 'password_changed');
    UPDATE one_time_tokens SET invalidated_at = now()
     WHERE user_id = NEW.user_id AND purpose = 'password_reset' AND used_at IS NULL AND invalidated_at IS NULL;
    RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS trg_password_changed ON user_credentials;

CREATE TRIGGER trg_password_changed AFTER UPDATE OF password_hash ON user_credentials
    FOR EACH ROW WHEN (OLD.password_hash IS DISTINCT FROM NEW.password_hash) EXECUTE FUNCTION tg_password_changed();

-- sign-in log → lockout
CREATE OR REPLACE FUNCTION tg_login_attempts_resolve_user() RETURNS trigger
    LANGUAGE plpgsql AS $$
BEGIN
    IF NEW.user_id IS NULL AND NEW.email_normalized IS NOT NULL THEN
        SELECT u.user_id INTO NEW.user_id FROM users u WHERE u.email_normalized = lower(btrim(NEW.email_normalized));
    END IF;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_login_attempts_resolve_user ON login_attempts;

CREATE TRIGGER trg_login_attempts_resolve_user BEFORE INSERT ON login_attempts
    FOR EACH ROW EXECUTE FUNCTION tg_login_attempts_resolve_user();

CREATE OR REPLACE FUNCTION tg_login_attempts_track() RETURNS trigger
    LANGUAGE plpgsql AS $$
DECLARE
    v_threshold smallint := 5;
    v_minutes   smallint := 15;
BEGIN
    IF NEW.user_id IS NULL THEN
        RETURN NULL;
    END IF;
    -- one credential, many tenants: the strictest lockout of the user's policies applies wherever the attempt came from
    SELECT pol.lockout_threshold, pol.lockout_minutes INTO v_threshold, v_minutes FROM fn_effective_policy(NEW.user_id) pol;
    INSERT INTO user_signin_state (user_id) VALUES (NEW.user_id) ON CONFLICT (user_id) DO NOTHING;
    IF NEW.succeeded THEN
        UPDATE user_signin_state SET failed_count = 0, locked_until = NULL, last_success_at = NEW.created_at
         WHERE user_id = NEW.user_id;
        UPDATE users SET last_login_at = NEW.created_at WHERE user_id = NEW.user_id
           AND (last_login_at IS NULL OR last_login_at < NEW.created_at - interval '1 minute');
    ELSIF coalesce(NEW.failure_reason, 'bad_password') IN ('bad_password', 'mfa_failed') THEN
        UPDATE user_signin_state
           SET failed_count = least(failed_count + 1, 1000), last_failure_at = NEW.created_at,
               locked_until = CASE WHEN failed_count + 1 >= v_threshold THEN NEW.created_at + make_interval(mins => v_minutes)
                                   ELSE locked_until END
         WHERE user_id = NEW.user_id;
    END IF;
    RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS trg_login_attempts_track ON login_attempts;

CREATE TRIGGER trg_login_attempts_track AFTER INSERT ON login_attempts
    FOR EACH ROW EXECUTE FUNCTION tg_login_attempts_track();

CREATE OR REPLACE FUNCTION fn_is_locked(p_user_id uuid) RETURNS timestamptz
    LANGUAGE sql STABLE AS $$
    SELECT CASE WHEN locked_until > now() THEN locked_until END FROM user_signin_state WHERE user_id = p_user_id
$$;

COMMENT ON FUNCTION fn_is_locked (uuid) IS 'Lock expiry if the user is temporarily locked out, else NULL. Check before verifying the password.';

-- tenants: default policy, status timestamps, CRM sync
CREATE OR REPLACE FUNCTION tg_tenant_defaults() RETURNS trigger
    LANGUAGE plpgsql AS $$
BEGIN
    INSERT INTO tenant_security_policy (tenant_id) VALUES (NEW.tenant_id) ON CONFLICT (tenant_id) DO NOTHING;
    RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS trg_tenant_defaults ON tenant;

CREATE TRIGGER trg_tenant_defaults AFTER INSERT ON tenant FOR EACH ROW EXECUTE FUNCTION tg_tenant_defaults();

CREATE OR REPLACE FUNCTION tg_tenant_status() RETURNS trigger
    LANGUAGE plpgsql AS $$
BEGIN
    IF NEW.status IS DISTINCT FROM OLD.status THEN
        NEW.suspended_at := CASE WHEN NEW.status = 'suspended' THEN now() END;
        NEW.archived_at := CASE WHEN NEW.status = 'archived' THEN now() ELSE NEW.archived_at END;
    END IF;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_tenant_status ON tenant;

CREATE TRIGGER trg_tenant_status BEFORE UPDATE OF status ON tenant FOR EACH ROW EXECUTE FUNCTION tg_tenant_status();

CREATE OR REPLACE FUNCTION fn_apply_tenant_event(p_message_id text, p_application_code text, p_crm_tenant_id uuid,
                                                          p_tenant_code text, p_tenant_name text, p_tenant_slug text,
                                                          p_status text, p_version bigint) RETURNS uuid
    LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, pg_temp AS $$
DECLARE
    v_app    uuid := (SELECT application_id FROM application WHERE application_code = p_application_code);
    v_tenant uuid;
BEGIN
    IF v_app IS NULL THEN
        RAISE EXCEPTION 'unknown application %', p_application_code USING ERRCODE = 'no_data_found';
    END IF;
    INSERT INTO inbox_event (source, message_id, event_type) VALUES ('crm', p_message_id, 'tenant.sync')
    ON CONFLICT DO NOTHING;
    IF FOUND THEN
        INSERT INTO tenant AS cur (application_id, crm_tenant_id, tenant_code, tenant_name, tenant_slug, status, source_version)
        VALUES (v_app, p_crm_tenant_id, p_tenant_code, p_tenant_name, p_tenant_slug, p_status, p_version)
        ON CONFLICT (application_id, tenant_code) DO UPDATE
           SET crm_tenant_id = EXCLUDED.crm_tenant_id, tenant_name = EXCLUDED.tenant_name, tenant_slug = EXCLUDED.tenant_slug,
               status = EXCLUDED.status, source_version = EXCLUDED.source_version
         WHERE cur.source_version < EXCLUDED.source_version;
        UPDATE inbox_event SET processed_at = now() WHERE source = 'crm' AND message_id = p_message_id;
    END IF;
    SELECT tenant_id INTO v_tenant FROM tenant WHERE application_id = v_app AND tenant_code = p_tenant_code;
    RETURN v_tenant;
END;
$$;

COMMENT ON FUNCTION fn_apply_tenant_event (
    text,
    text,
    uuid,
    text,
    text,
    text,
    text,
    bigint
) IS 'CRM tenant / subscription event → tenant of that application (create or update). Exactly once per message; older versions ignored.';

-- signing keys: status follows `active`
CREATE OR REPLACE FUNCTION tg_signing_keys_status() RETURNS trigger
    LANGUAGE plpgsql AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        IF NEW.active THEN NEW.status := 'active'; END IF;
    ELSIF NEW.active IS DISTINCT FROM OLD.active THEN
        NEW.status := CASE WHEN NEW.active THEN 'active' WHEN OLD.status = 'active' THEN 'retiring' ELSE NEW.status END;
    ELSIF NEW.status IS DISTINCT FROM OLD.status THEN
        NEW.active := NEW.status = 'active';
    END IF;
    IF NEW.status = 'active' THEN NEW.activated_at := coalesce(NEW.activated_at, now()); END IF;
    IF NEW.status = 'retired' THEN NEW.retired_at := coalesce(NEW.retired_at, now()); ELSE NEW.retired_at := NULL; END IF;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_signing_keys_status ON signing_keys;

CREATE TRIGGER trg_signing_keys_status BEFORE INSERT OR UPDATE ON signing_keys
    FOR EACH ROW EXECUTE FUNCTION tg_signing_keys_status();

-- OAuth clients: profile when not given
CREATE OR REPLACE FUNCTION fn_derive_client_profile(p_kind text, p_pkce boolean, p_redirect_uris text[]) RETURNS varchar
    LANGUAGE sql IMMUTABLE AS $$
    SELECT CASE
        WHEN p_kind = 'confidential' AND cardinality(p_redirect_uris) = 0 THEN 'api'
        WHEN p_kind = 'public' AND p_pkce AND EXISTS (SELECT 1 FROM unnest(p_redirect_uris) u WHERE u !~ '^https?://') THEN 'native'
        ELSE 'web' END::varchar
$$;

CREATE OR REPLACE FUNCTION tg_oauth_clients_profile() RETURNS trigger
    LANGUAGE plpgsql AS $$
BEGIN
    NEW.client_profile := coalesce(NEW.client_profile, fn_derive_client_profile(NEW.client_kind, NEW.pkce_required, NEW.redirect_uris));
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_oauth_clients_profile ON oauth_clients;

CREATE TRIGGER trg_oauth_clients_profile BEFORE INSERT ON oauth_clients
    FOR EACH ROW EXECUTE FUNCTION tg_oauth_clients_profile();

-- client ↔ API: same application, tenant-private APIs only for that tenant's clients
CREATE OR REPLACE FUNCTION tg_oauth_client_resources_scope() RETURNS trigger
    LANGUAGE plpgsql AS $$
DECLARE
    v_client oauth_clients%ROWTYPE;
    v_api    resource_servers%ROWTYPE;
BEGIN
    SELECT * INTO v_client FROM oauth_clients WHERE client_id = NEW.client_id;
    SELECT * INTO v_api FROM resource_servers WHERE resource_server_id = NEW.resource_server_id;
    IF v_client.application_id <> v_api.application_id THEN
        RAISE EXCEPTION 'client % (application %) cannot use API % of another application', NEW.client_id, v_client.application_id, v_api.resource_identifier
            USING ERRCODE = 'check_violation';
    END IF;
    IF v_api.tenant_id IS NOT NULL AND v_api.tenant_id IS DISTINCT FROM v_client.tenant_id THEN
        RAISE EXCEPTION 'API % is private to tenant %; client % is not', v_api.resource_identifier, v_api.tenant_id, NEW.client_id
            USING ERRCODE = 'check_violation';
    END IF;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_oauth_client_resources_scope ON oauth_client_resources;

CREATE TRIGGER trg_oauth_client_resources_scope BEFORE INSERT OR UPDATE OF client_id, resource_server_id ON oauth_client_resources
    FOR EACH ROW EXECUTE FUNCTION tg_oauth_client_resources_scope();

CREATE OR REPLACE FUNCTION fn_client_resource_scopes(p_client_id text, p_resource_identifier text) RETURNS SETOF varchar
    LANGUAGE sql STABLE AS $$
    WITH link AS (
        SELECT rs.resource_server_id
          FROM oauth_client_resources cr
          JOIN resource_servers rs ON rs.resource_server_id = cr.resource_server_id
          JOIN oauth_clients oc ON oc.client_id = cr.client_id
         WHERE cr.client_id = p_client_id AND rs.resource_identifier = p_resource_identifier
           AND cr.status = 'active' AND rs.status = 'active' AND oc.status = 'active')
    SELECT sc.scope_code
      FROM link
      JOIN resource_server_scopes sc ON sc.resource_server_id = link.resource_server_id AND sc.status = 'active'
     WHERE NOT EXISTS (SELECT 1 FROM oauth_client_scopes cs
                        WHERE cs.client_id = p_client_id AND cs.resource_server_id = link.resource_server_id)
        OR EXISTS (SELECT 1 FROM oauth_client_scopes cs
                    WHERE cs.client_id = p_client_id AND cs.resource_server_id = link.resource_server_id AND cs.scope_code = sc.scope_code)
     ORDER BY 1
$$;

COMMENT ON FUNCTION fn_client_resource_scopes (text, text) IS 'Scopes a client may request for an API (resource indicator): its oauth_client_scopes rows, or every active scope when it has none. Empty = no access.';

-- sign-in gate (A1: platform applications; return type grew in v3, hence DROP)
DROP FUNCTION IF EXISTS fn_user_access (uuid, uuid, uuid);

CREATE FUNCTION fn_user_access(p_user_id uuid, p_application_id uuid, p_tenant_id uuid)
    RETURNS TABLE (allowed boolean, reason text, membership_id uuid, mfa_required boolean, mfa_enrolled boolean)
    LANGUAGE sql STABLE AS $$
    WITH ctx AS (
        SELECT usr.user_id, usr.status AS user_status, sis.locked_until, app.status AS app_status, app.application_kind,
               ten.tenant_id AS ten_id, ten.status AS ten_status, mem.membership_id, mem.status AS mem_status,
               fn_has_platform_role(p_user_id) AS has_platform_role
          FROM (SELECT 1) one
          LEFT JOIN users usr ON usr.user_id = p_user_id
          LEFT JOIN user_signin_state sis ON sis.user_id = p_user_id
          LEFT JOIN application app ON app.application_id = p_application_id
          LEFT JOIN tenant ten ON ten.tenant_id = p_tenant_id AND ten.application_id = p_application_id
          LEFT JOIN tenant_membership mem
                 ON mem.auth_user_id = p_user_id AND mem.application_id = p_application_id AND mem.tenant_id = p_tenant_id),
    decision AS (
        SELECT CASE
                 WHEN ctx.user_id IS NULL OR ctx.user_status = 'deleted' THEN 'unknown_user'
                 WHEN ctx.user_status IN ('suspended', 'locked') THEN 'suspended'
                 WHEN ctx.locked_until > now() THEN 'locked'
                 WHEN ctx.app_status IS DISTINCT FROM 'active' THEN 'application_suspended'
                 WHEN ctx.application_kind = 'platform' AND p_tenant_id IS NOT NULL THEN 'tenant_mismatch'
                 WHEN ctx.application_kind = 'platform' AND NOT ctx.has_platform_role THEN 'no_platform_role'
                 WHEN ctx.application_kind = 'platform' THEN NULL
                 WHEN p_tenant_id IS NULL THEN 'tenant_required'
                 WHEN ctx.ten_id IS NULL THEN 'tenant_mismatch'
                 WHEN ctx.ten_status <> 'active' THEN 'tenant_suspended'
                 WHEN ctx.membership_id IS NULL OR ctx.mem_status NOT IN ('active', 'invited') THEN 'no_membership'
               END AS reason,
               ctx.membership_id
          FROM ctx)
    SELECT decision.reason IS NULL, decision.reason, decision.membership_id, cp.mfa_required, fn_user_has_mfa(p_user_id)
      FROM decision CROSS JOIN LATERAL fn_context_policy(p_application_id, p_tenant_id) cp
$$;

COMMENT ON FUNCTION fn_user_access (uuid, uuid, uuid) IS 'May this user sign in to this application (tenant) now? Tenant applications need p_tenant_id and an active / invited membership; platform applications need p_tenant_id NULL and an active platform role. reason ∈ unknown_user, suspended, locked, application_suspended, tenant_required, tenant_mismatch, tenant_suspended, no_membership, no_platform_role (all valid login_attempts.failure_reason values). mfa_required = this context''s policy; mfa_enrolled = the user has TOTP or a passkey (enrol first when required and not enrolled).';

-- memberships: outbox, status timestamps
CREATE OR REPLACE FUNCTION tg_tenant_membership_outbox() RETURNS trigger
    LANGUAGE plpgsql AS $$
DECLARE
    r tenant_membership%ROWTYPE;
    v bigint;
BEGIN
    IF TG_OP = 'DELETE' THEN r := OLD; ELSE r := NEW; END IF;
    IF TG_OP = 'UPDATE' AND (OLD.status, OLD.is_default) IS NOT DISTINCT FROM (NEW.status, NEW.is_default) THEN
        RETURN NULL;
    END IF;
    v := nextval('membership_event_version');
    INSERT INTO outbox_event (aggregate_type, aggregate_id, aggregate_version, event_type, application_id, tenant_id, payload)
    SELECT 'membership', r.membership_id, v,
           CASE WHEN TG_OP = 'DELETE' OR r.status = 'revoked' THEN 'membership.deleted' ELSE 'membership.upserted' END,
           r.application_id, r.tenant_id,
           jsonb_build_object('membership_id', r.membership_id, 'version', v, 'user_id', r.auth_user_id,
                              'application_code', app.application_code, 'tenant_id', r.tenant_id, 'tenant_code', ten.tenant_code,
                              'status', CASE WHEN TG_OP = 'DELETE' THEN 'revoked' ELSE r.status END,
                              'email', usr.email_normalized, 'display_name', usr.display_name, 'locale', usr.locale)
      FROM application app
      JOIN tenant ten ON ten.tenant_id = r.tenant_id
      LEFT JOIN users usr ON usr.user_id = r.auth_user_id
     WHERE app.application_id = r.application_id;
    PERFORM fn_log_security_event(r.auth_user_id, 'membership.changed',
            jsonb_build_object('tenant_id', r.tenant_id, 'status', CASE WHEN TG_OP = 'DELETE' THEN 'deleted' ELSE r.status END));
    RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS trg_tenant_membership_outbox ON tenant_membership;

CREATE TRIGGER trg_tenant_membership_outbox AFTER INSERT OR UPDATE OR DELETE ON tenant_membership
    FOR EACH ROW EXECUTE FUNCTION tg_tenant_membership_outbox();

CREATE OR REPLACE FUNCTION tg_tenant_membership_status() RETURNS trigger
    LANGUAGE plpgsql AS $$
BEGIN
    IF NEW.status = 'active' THEN NEW.activated_at := coalesce(NEW.activated_at, now()); END IF;
    IF NEW.status = 'revoked' THEN NEW.revoked_at := coalesce(NEW.revoked_at, now()); ELSE NEW.revoked_at := NULL; END IF;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_tenant_membership_status ON tenant_membership;

CREATE TRIGGER trg_tenant_membership_status BEFORE INSERT OR UPDATE OF status ON tenant_membership
    FOR EACH ROW EXECUTE FUNCTION tg_tenant_membership_status();

-- platform operators: never remove the last super admin
CREATE OR REPLACE FUNCTION tg_platform_user_role_guard() RETURNS trigger
    LANGUAGE plpgsql AS $$
BEGIN
    IF EXISTS (SELECT 1 FROM platform_role rol WHERE rol.platform_role_id = OLD.platform_role_id AND rol.role_code = 'platform_super_admin')
       AND NOT EXISTS (SELECT 1 FROM platform_user_role ur
                         JOIN platform_role rol ON rol.platform_role_id = ur.platform_role_id AND rol.role_code = 'platform_super_admin'
                         JOIN users usr ON usr.user_id = ur.user_id AND usr.status = 'active'
                        WHERE (ur.expires_at IS NULL OR ur.expires_at > now())
                          AND (ur.user_id, ur.platform_role_id) <> (OLD.user_id, OLD.platform_role_id)) THEN
        RAISE EXCEPTION 'the last active platform super admin cannot be removed' USING ERRCODE = 'check_violation';
    END IF;
    RETURN OLD;
END;
$$;

DROP TRIGGER IF EXISTS trg_platform_user_role_guard ON platform_user_role;

CREATE TRIGGER trg_platform_user_role_guard BEFORE DELETE ON platform_user_role
    FOR EACH ROW EXECUTE FUNCTION tg_platform_user_role_guard();

-- =============================================================================
-- 11b. v3: password expiry, platform applications, revocation, session link,
--      passkeys, encryption keys
-- =============================================================================

-- A2: a new password gets its expiry from the user's effective policy
CREATE OR REPLACE FUNCTION tg_user_credentials_policy() RETURNS trigger
    LANGUAGE plpgsql AS $$
DECLARE
    v_max_age smallint;
BEGIN
    IF TG_OP = 'INSERT' OR NEW.password_hash IS DISTINCT FROM OLD.password_hash THEN
        SELECT pol.password_max_age_days INTO v_max_age FROM fn_effective_policy(NEW.user_id) pol;
        IF TG_OP = 'UPDATE' THEN
            NEW.password_changed_at := now();
            NEW.expires_at := NULL;
            IF NEW.must_change IS NOT DISTINCT FROM OLD.must_change THEN
                NEW.must_change := false;                   -- the user chose a new password (an admin reset sets must_change explicitly)
            END IF;
        END IF;
        IF NEW.expires_at IS NULL AND v_max_age IS NOT NULL THEN      -- an import may bring its own password_changed_at / expires_at
            NEW.expires_at := NEW.password_changed_at + make_interval(days => v_max_age);
        END IF;
    END IF;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_user_credentials_policy ON user_credentials;

CREATE TRIGGER trg_user_credentials_policy BEFORE INSERT OR UPDATE OF password_hash ON user_credentials
    FOR EACH ROW EXECUTE FUNCTION tg_user_credentials_policy();

-- A1: platform applications have no tenants
CREATE OR REPLACE FUNCTION tg_tenant_application_kind() RETURNS trigger
    LANGUAGE plpgsql AS $$
BEGIN
    IF EXISTS (SELECT 1 FROM application app WHERE app.application_id = NEW.application_id AND app.application_kind = 'platform') THEN
        RAISE EXCEPTION 'application % is a platform application and cannot have tenants', NEW.application_id USING ERRCODE = 'check_violation';
    END IF;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_tenant_application_kind ON tenant;

CREATE TRIGGER trg_tenant_application_kind BEFORE INSERT OR UPDATE OF application_id ON tenant
    FOR EACH ROW EXECUTE FUNCTION tg_tenant_application_kind();

CREATE OR REPLACE FUNCTION tg_application_kind_change() RETURNS trigger
    LANGUAGE plpgsql AS $$
BEGIN
    IF NEW.application_kind = 'platform' AND EXISTS (SELECT 1 FROM tenant ten WHERE ten.application_id = NEW.application_id) THEN
        RAISE EXCEPTION 'application % has tenants and cannot become a platform application', NEW.application_code USING ERRCODE = 'check_violation';
    END IF;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_application_kind_change ON application;

CREATE TRIGGER trg_application_kind_change BEFORE UPDATE OF application_kind ON application
    FOR EACH ROW WHEN (OLD.application_kind IS DISTINCT FROM NEW.application_kind) EXECUTE FUNCTION tg_application_kind_change();

-- A3 / A4: revocation building blocks
CREATE OR REPLACE FUNCTION fn_revoke_oidc_session(p_session_uid text) RETURNS integer
    LANGUAGE plpgsql AS $$
DECLARE
    v_grants text[];
    v_rows   integer;
BEGIN
    IF p_session_uid IS NULL THEN
        RETURN 0;
    END IF;
    SELECT coalesce(array_agg(DISTINCT auz.value ->> 'grantId') FILTER (WHERE auz.value ->> 'grantId' IS NOT NULL), '{}')
      INTO v_grants
      FROM oidc_artifacts art
     CROSS JOIN LATERAL jsonb_each(CASE WHEN jsonb_typeof(art.payload -> 'authorizations') = 'object'
                                        THEN art.payload -> 'authorizations' ELSE '{}'::jsonb END) auz
     WHERE art.model_name = 'Session' AND art.session_uid = p_session_uid;
    DELETE FROM oidc_artifacts
     WHERE session_uid = p_session_uid OR grant_id = ANY (v_grants) OR (model_name = 'Grant' AND artifact_id = ANY (v_grants));
    GET DIAGNOSTICS v_rows = ROW_COUNT;
    RETURN v_rows;
END;
$$;

COMMENT ON FUNCTION fn_revoke_oidc_session (text) IS 'Deletes one oidc-provider session: the Session row, every code / token carrying its sessionUid, and the grants it authorised with their tokens.';

CREATE OR REPLACE FUNCTION fn_revoke_membership_sessions(p_user_id uuid, p_application_id uuid, p_tenant_id uuid, p_reason text)
    RETURNS integer LANGUAGE plpgsql AS $$
DECLARE
    v_sessions  integer;
    v_artifacts integer;
BEGIN
    -- sessions of that context; rows without application / tenant are revoked too (unknown context = revoke)
    UPDATE auth_sessions SET revoked_at = now(), revoked_reason = left(p_reason, 30)
     WHERE user_id = p_user_id AND revoked_at IS NULL
       AND (application_id IS NULL OR application_id = p_application_id)
       AND (tenant_id IS NULL OR tenant_id IS NOT DISTINCT FROM p_tenant_id);
    GET DIAGNOSTICS v_sessions = ROW_COUNT;
    -- grants, codes and tokens the user holds for the application's clients (shared + that tenant's private ones)
    DELETE FROM oidc_artifacts art
     WHERE art.account_id = p_user_id
       AND art.client_id IN (SELECT oc.client_id FROM oauth_clients oc
                              WHERE oc.application_id = p_application_id
                                AND (oc.tenant_id IS NULL OR oc.tenant_id IS NOT DISTINCT FROM p_tenant_id));
    GET DIAGNOSTICS v_artifacts = ROW_COUNT;
    IF v_sessions + v_artifacts > 0 AND EXISTS (SELECT 1 FROM users usr WHERE usr.user_id = p_user_id) THEN
        PERFORM fn_log_security_event(p_user_id, 'sessions.revoked',
                jsonb_build_object('reason', p_reason, 'application_id', p_application_id, 'tenant_id', p_tenant_id,
                                   'sessions', v_sessions, 'artifacts', v_artifacts));
    END IF;
    RETURN v_sessions + v_artifacts;
END;
$$;

COMMENT ON FUNCTION fn_revoke_membership_sessions (uuid, uuid, uuid, text) IS 'Ends a user''s access to one application tenant (p_tenant_id NULL = a platform application): revokes those auth_sessions (linked provider sessions follow via trg_auth_sessions_revoked) and deletes the user''s grants / tokens for the application''s clients. The provider session itself survives, so other applications stay signed in; the next authorisation for this application needs consent again, where the application must call fn_user_access.';

CREATE OR REPLACE FUNCTION fn_revoke_tenant_sessions(p_tenant_id uuid, p_reason text) RETURNS integer
    LANGUAGE plpgsql AS $$
DECLARE
    v_total integer := 0;
    v_rows  integer;
    v_mem   record;
BEGIN
    FOR v_mem IN SELECT DISTINCT mem.auth_user_id, mem.application_id FROM tenant_membership mem WHERE mem.tenant_id = p_tenant_id LOOP
        v_total := v_total + fn_revoke_membership_sessions(v_mem.auth_user_id, v_mem.application_id, p_tenant_id, p_reason);
    END LOOP;
    DELETE FROM oidc_artifacts art
     WHERE art.client_id IN (SELECT oc.client_id FROM oauth_clients oc WHERE oc.tenant_id = p_tenant_id);
    GET DIAGNOSTICS v_rows = ROW_COUNT;
    RETURN v_total + v_rows;
END;
$$;

COMMENT ON FUNCTION fn_revoke_tenant_sessions (uuid, text) IS 'Tenant suspended / archived: every member''s sessions and tokens for that tenant, and all tokens of the tenant''s private clients (machine tokens included).';

CREATE OR REPLACE FUNCTION fn_revoke_client_tokens(p_client_id text, p_reason text) RETURNS integer
    LANGUAGE plpgsql AS $$
DECLARE
    v_sessions  integer;
    v_artifacts integer;
BEGIN
    UPDATE auth_sessions SET revoked_at = now(), revoked_reason = left(p_reason, 30)
     WHERE client_id = p_client_id AND revoked_at IS NULL;
    GET DIAGNOSTICS v_sessions = ROW_COUNT;
    DELETE FROM oidc_artifacts WHERE client_id = p_client_id;
    GET DIAGNOSTICS v_artifacts = ROW_COUNT;
    RETURN v_sessions + v_artifacts;
END;
$$;

CREATE OR REPLACE FUNCTION fn_revoke_application_tokens(p_application_id uuid, p_reason text) RETURNS integer
    LANGUAGE plpgsql AS $$
DECLARE
    v_sessions  integer;
    v_artifacts integer;
BEGIN
    UPDATE auth_sessions SET revoked_at = now(), revoked_reason = left(p_reason, 30)
     WHERE application_id = p_application_id AND revoked_at IS NULL;
    GET DIAGNOSTICS v_sessions = ROW_COUNT;
    DELETE FROM oidc_artifacts art
     WHERE art.client_id IN (SELECT oc.client_id FROM oauth_clients oc WHERE oc.application_id = p_application_id);
    GET DIAGNOSTICS v_artifacts = ROW_COUNT;
    RETURN v_sessions + v_artifacts;
END;
$$;

-- A3: who triggers revocation
CREATE OR REPLACE FUNCTION tg_tenant_membership_revoke() RETURNS trigger
    LANGUAGE plpgsql AS $$
BEGIN
    IF TG_OP = 'DELETE' THEN
        PERFORM fn_revoke_membership_sessions(OLD.auth_user_id, OLD.application_id, OLD.tenant_id, 'membership_deleted');
    ELSIF NEW.status IN ('suspended', 'revoked') AND OLD.status IN ('invited', 'active') THEN
        PERFORM fn_revoke_membership_sessions(NEW.auth_user_id, NEW.application_id, NEW.tenant_id, 'membership_' || NEW.status);
    END IF;
    RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS trg_tenant_membership_revoke ON tenant_membership;

CREATE TRIGGER trg_tenant_membership_revoke AFTER UPDATE OF status OR DELETE ON tenant_membership
    FOR EACH ROW EXECUTE FUNCTION tg_tenant_membership_revoke();

CREATE OR REPLACE FUNCTION tg_tenant_revoke() RETURNS trigger
    LANGUAGE plpgsql AS $$
BEGIN
    PERFORM fn_revoke_tenant_sessions(NEW.tenant_id, 'tenant_' || NEW.status);
    RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS trg_tenant_revoke ON tenant;

CREATE TRIGGER trg_tenant_revoke AFTER UPDATE OF status ON tenant
    FOR EACH ROW WHEN (OLD.status = 'active' AND NEW.status IN ('suspended', 'archived')) EXECUTE FUNCTION tg_tenant_revoke();

CREATE OR REPLACE FUNCTION tg_oauth_clients_revoke() RETURNS trigger
    LANGUAGE plpgsql AS $$
BEGIN
    PERFORM fn_revoke_client_tokens(NEW.client_id, 'client_' || NEW.status);
    RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS trg_oauth_clients_revoke ON oauth_clients;

CREATE TRIGGER trg_oauth_clients_revoke AFTER UPDATE OF status ON oauth_clients
    FOR EACH ROW WHEN (OLD.status = 'active' AND NEW.status <> 'active') EXECUTE FUNCTION tg_oauth_clients_revoke();

CREATE OR REPLACE FUNCTION tg_application_revoke() RETURNS trigger
    LANGUAGE plpgsql AS $$
BEGIN
    PERFORM fn_revoke_application_tokens(NEW.application_id, 'application_' || NEW.status);
    RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS trg_application_revoke ON application;

CREATE TRIGGER trg_application_revoke AFTER UPDATE OF status ON application
    FOR EACH ROW WHEN (OLD.status = 'active' AND NEW.status <> 'active') EXECUTE FUNCTION tg_application_revoke();

CREATE OR REPLACE FUNCTION tg_platform_user_role_events() RETURNS trigger
    LANGUAGE plpgsql AS $$
DECLARE
    v_app record;
BEGIN
    IF TG_OP = 'INSERT' THEN
        PERFORM fn_log_security_event(NEW.user_id, 'platform_role.granted', jsonb_build_object('platform_role_id', NEW.platform_role_id));
        RETURN NULL;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM users usr WHERE usr.user_id = OLD.user_id) THEN
        RETURN NULL;                                                    -- cascade from a hard-deleted user
    END IF;
    PERFORM fn_log_security_event(OLD.user_id, 'platform_role.revoked', jsonb_build_object('platform_role_id', OLD.platform_role_id));
    IF NOT fn_has_platform_role(OLD.user_id) THEN             -- that was the user's last platform role
        FOR v_app IN SELECT app.application_id FROM application app WHERE app.application_kind = 'platform' LOOP
            PERFORM fn_revoke_membership_sessions(OLD.user_id, v_app.application_id, NULL, 'platform_role_removed');
        END LOOP;
    END IF;
    RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS trg_platform_user_role_events ON platform_user_role;

CREATE TRIGGER trg_platform_user_role_events AFTER INSERT OR DELETE ON platform_user_role
    FOR EACH ROW EXECUTE FUNCTION tg_platform_user_role_events();

-- A4: auth_sessions ⇄ oidc-provider Session
CREATE OR REPLACE FUNCTION tg_auth_sessions_revoked() RETURNS trigger
    LANGUAGE plpgsql AS $$
BEGIN
    PERFORM fn_revoke_oidc_session(NEW.oidc_session_uid);
    RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS trg_auth_sessions_revoked ON auth_sessions;

CREATE TRIGGER trg_auth_sessions_revoked AFTER UPDATE OF revoked_at ON auth_sessions
    FOR EACH ROW WHEN (OLD.revoked_at IS NULL AND NEW.revoked_at IS NOT NULL AND NEW.oidc_session_uid IS NOT NULL)
    EXECUTE FUNCTION tg_auth_sessions_revoked();

CREATE OR REPLACE FUNCTION tg_oidc_session_ended() RETURNS trigger
    LANGUAGE plpgsql AS $$
BEGIN
    UPDATE auth_sessions SET revoked_at = now(), revoked_reason = 'oidc_session_ended'
     WHERE oidc_session_uid = OLD.session_uid AND revoked_at IS NULL;
    RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS trg_oidc_session_ended ON oidc_artifacts;

CREATE TRIGGER trg_oidc_session_ended AFTER DELETE ON oidc_artifacts
    FOR EACH ROW WHEN (OLD.model_name = 'Session' AND OLD.session_uid IS NOT NULL) EXECUTE FUNCTION tg_oidc_session_ended();

-- A5: passkey events
CREATE OR REPLACE FUNCTION tg_webauthn_events() RETURNS trigger
    LANGUAGE plpgsql AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        PERFORM fn_log_security_event(NEW.user_id, 'passkey.registered', jsonb_build_object('label', NEW.label, 'aaguid', NEW.aaguid));
    ELSIF NEW.revoked_at IS NOT NULL AND OLD.revoked_at IS NULL THEN
        PERFORM fn_log_security_event(NEW.user_id, 'passkey.revoked', jsonb_build_object('label', NEW.label));
    END IF;
    RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS trg_webauthn_events ON webauthn_credentials;

CREATE TRIGGER trg_webauthn_events AFTER INSERT OR UPDATE OF revoked_at ON webauthn_credentials
    FOR EACH ROW EXECUTE FUNCTION tg_webauthn_events();

-- A7: encryption keys
CREATE OR REPLACE FUNCTION tg_encryption_key_stamp() RETURNS trigger
    LANGUAGE plpgsql AS $$
DECLARE
    v_new text := to_jsonb(NEW) ->> TG_ARGV[0];
    v_key varchar(40);
BEGIN
    IF v_new IS NULL THEN
        RETURN NEW;
    END IF;
    IF NEW.encryption_key_id IS NULL
       OR (TG_OP = 'UPDATE' AND v_new IS DISTINCT FROM to_jsonb(OLD) ->> TG_ARGV[0]
           AND NEW.encryption_key_id IS NOT DISTINCT FROM OLD.encryption_key_id) THEN
        SELECT ek.key_id INTO v_key FROM encryption_key ek WHERE ek.status = 'active';
        IF v_key IS NULL THEN
            RAISE EXCEPTION 'no active key in encryption_key: register one before storing encrypted values' USING ERRCODE = 'no_data_found';
        END IF;
        NEW.encryption_key_id := v_key;
    END IF;
    RETURN NEW;
END;
$$;

COMMENT ON FUNCTION tg_encryption_key_stamp () IS 'Stamps the active encryption key on a row whose ciphertext (column TG_ARGV[0]) is written without an explicit key id: new rows and re-encrypted rows get the current key.';

DROP TRIGGER IF EXISTS trg_encryption_key_stamp ON mfa_factors;

CREATE TRIGGER trg_encryption_key_stamp BEFORE INSERT OR UPDATE ON mfa_factors
    FOR EACH ROW EXECUTE FUNCTION tg_encryption_key_stamp('secret_ciphertext');

DROP TRIGGER IF EXISTS trg_encryption_key_stamp ON oauth_clients;

CREATE TRIGGER trg_encryption_key_stamp BEFORE INSERT OR UPDATE ON oauth_clients
    FOR EACH ROW EXECUTE FUNCTION tg_encryption_key_stamp('client_secret_encrypted');

DROP TRIGGER IF EXISTS trg_encryption_key_stamp ON tenant_sso_connection;

CREATE TRIGGER trg_encryption_key_stamp BEFORE INSERT OR UPDATE ON tenant_sso_connection
    FOR EACH ROW EXECUTE FUNCTION tg_encryption_key_stamp('client_secret_ciphertext');

DROP TRIGGER IF EXISTS trg_encryption_key_stamp ON signing_keys;

CREATE TRIGGER trg_encryption_key_stamp BEFORE INSERT OR UPDATE ON signing_keys
    FOR EACH ROW EXECUTE FUNCTION tg_encryption_key_stamp('private_jwk_ciphertext');

CREATE OR REPLACE VIEW v_reencryption_backlog AS
SELECT ref.table_name, ref.encryption_key_id, ek.status AS key_status, count(*)::integer AS row_count
FROM (
        SELECT
            'mfa_factors'::text AS table_name, encryption_key_id
        FROM mfa_factors
        WHERE
            encryption_key_id IS NOT NULL
        UNION ALL
        SELECT 'oauth_clients', encryption_key_id
        FROM oauth_clients
        WHERE
            encryption_key_id IS NOT NULL
        UNION ALL
        SELECT 'tenant_sso_connection', encryption_key_id
        FROM tenant_sso_connection
        WHERE
            encryption_key_id IS NOT NULL
        UNION ALL
        SELECT 'signing_keys', encryption_key_id
        FROM signing_keys
        WHERE
            encryption_key_id IS NOT NULL
    ) ref
    JOIN encryption_key ek ON ek.key_id = ref.encryption_key_id
WHERE
    ek.status <> 'active'
GROUP BY
    ref.table_name,
    ref.encryption_key_id,
    ek.status;

COMMENT ON VIEW v_reencryption_backlog IS 'Rows still encrypted with a key that is no longer active. Re-encrypt them (decrypt with the old key, encrypt with the active key, write the ciphertext) until this is empty, then retire the old key.';

CREATE OR REPLACE FUNCTION tg_encryption_key_lifecycle() RETURNS trigger
    LANGUAGE plpgsql AS $$
DECLARE
    v_rows integer;
BEGIN
    IF NEW.status = 'active' THEN
        NEW.activated_at := coalesce(NEW.activated_at, now());
    END IF;
    IF NEW.status = 'retired' THEN
        IF TG_OP = 'UPDATE' THEN
            SELECT (SELECT count(*) FROM mfa_factors WHERE encryption_key_id = NEW.key_id)
                 + (SELECT count(*) FROM oauth_clients WHERE encryption_key_id = NEW.key_id)
                 + (SELECT count(*) FROM tenant_sso_connection WHERE encryption_key_id = NEW.key_id)
                 + (SELECT count(*) FROM signing_keys WHERE encryption_key_id = NEW.key_id) INTO v_rows;
            IF v_rows > 0 THEN
                RAISE EXCEPTION 'key % still encrypts % rows (see v_reencryption_backlog); re-encrypt them first', NEW.key_id, v_rows
                    USING ERRCODE = 'check_violation';
            END IF;
        END IF;
        NEW.retired_at := coalesce(NEW.retired_at, now());
    ELSE
        NEW.retired_at := NULL;
    END IF;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_encryption_key_lifecycle ON encryption_key;

CREATE TRIGGER trg_encryption_key_lifecycle BEFORE INSERT OR UPDATE ON encryption_key
    FOR EACH ROW EXECUTE FUNCTION tg_encryption_key_lifecycle();

CREATE OR REPLACE FUNCTION fn_rotate_encryption_key(p_new_key_id text, p_key_ref text) RETURNS void
    LANGUAGE plpgsql AS $$
BEGIN
    UPDATE encryption_key SET status = 'decrypt_only' WHERE status = 'active';
    INSERT INTO encryption_key (key_id, key_ref, status) VALUES (p_new_key_id, p_key_ref, 'active');
END;
$$;

COMMENT ON FUNCTION fn_rotate_encryption_key (text, text) IS 'Makes a new key active (new writes use it) and the previous one decrypt_only. Then re-encrypt the rows in v_reencryption_backlog and retire the old key. The application must hold both keys during the rotation.';

-- housekeeping
CREATE OR REPLACE FUNCTION fn_purge_expired(p_login_retention interval DEFAULT interval '180 days', p_limit integer DEFAULT 10000)
    RETURNS jsonb LANGUAGE plpgsql AS $$
DECLARE
    v jsonb := '{}';
    n integer;
BEGIN
    DELETE FROM oidc_artifacts WHERE artifact_id IN
        (SELECT artifact_id FROM oidc_artifacts WHERE expires_at < now() - interval '1 hour' LIMIT p_limit);
    GET DIAGNOSTICS n = ROW_COUNT; v := v || jsonb_build_object('oidc_artifacts', n);
    DELETE FROM pending_mfa_challenges WHERE expires_at < now();
    GET DIAGNOSTICS n = ROW_COUNT; v := v || jsonb_build_object('pending_mfa_challenges', n);
    DELETE FROM one_time_tokens WHERE expires_at < now() - interval '30 days';
    GET DIAGNOSTICS n = ROW_COUNT; v := v || jsonb_build_object('one_time_tokens', n);
    DELETE FROM auth_sessions WHERE coalesce(revoked_at, expires_at) < now() - interval '90 days';
    GET DIAGNOSTICS n = ROW_COUNT; v := v || jsonb_build_object('auth_sessions', n);
    DELETE FROM outbox_event WHERE published_at < now() - interval '30 days';
    GET DIAGNOSTICS n = ROW_COUNT; v := v || jsonb_build_object('outbox_event', n);
    DELETE FROM login_attempts WHERE attempt_id IN
        (SELECT attempt_id FROM login_attempts WHERE created_at < now() - p_login_retention LIMIT p_limit);
    GET DIAGNOSTICS n = ROW_COUNT; v := v || jsonb_build_object('login_attempts', n);
    RETURN v;
END;
$$;

COMMENT ON FUNCTION fn_purge_expired (interval, integer) IS 'Scheduler job (every 15 min): expired provider artifacts, MFA challenges, old tokens / sessions / published events, sign-in log past retention. Returns counts. Append-only logs forbid UPDATE, not retention DELETE; the runtime role has no DELETE on them, so run this as the schema owner.';

-- =============================================================================
-- 11c. CRM interface — the CRM (crm_schema, same database) owns tenants and memberships
--      and pushes them here inside its own transaction. SECURITY DEFINER: the caller needs
--      only role auth_crm_sync (EXECUTE on these functions), no rights on auth tables.
--      Audit attribution: SET LOCAL auth.actor_user_id = '<CRM user id>' before calling.
-- =============================================================================
CREATE OR REPLACE FUNCTION fn_set_membership(p_application_code text, p_crm_tenant_id uuid, p_user_id uuid,
                                                         p_status text DEFAULT 'active', p_is_default boolean DEFAULT false)
    RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, pg_temp AS $$
DECLARE
    v_app    uuid;
    v_tenant uuid;
    v_id     uuid;
BEGIN
    SELECT ten.application_id, ten.tenant_id INTO v_app, v_tenant
      FROM tenant ten
      JOIN application app ON app.application_id = ten.application_id
     WHERE app.application_code = p_application_code AND ten.crm_tenant_id = p_crm_tenant_id;
    IF v_tenant IS NULL THEN
        RAISE EXCEPTION 'tenant % of application % is unknown to the auth server: send it with fn_apply_tenant_event first',
                        p_crm_tenant_id, p_application_code USING ERRCODE = 'no_data_found';
    END IF;
    IF p_is_default THEN                                   -- one default tenant per user and application
        UPDATE tenant_membership SET is_default = false
         WHERE auth_user_id = p_user_id AND application_id = v_app AND tenant_id <> v_tenant AND is_default;
    END IF;
    INSERT INTO tenant_membership AS cur (auth_user_id, application_id, tenant_id, status, is_default, source)
    VALUES (p_user_id, v_app, v_tenant, p_status, p_is_default, 'sync')
    ON CONFLICT (application_id, tenant_id, auth_user_id) DO UPDATE
       SET status = EXCLUDED.status, is_default = EXCLUDED.is_default
     WHERE (cur.status, cur.is_default) IS DISTINCT FROM (EXCLUDED.status, EXCLUDED.is_default)
    RETURNING membership_id INTO v_id;
    IF v_id IS NULL THEN                                   -- unchanged
        SELECT membership_id INTO v_id FROM tenant_membership
         WHERE application_id = v_app AND tenant_id = v_tenant AND auth_user_id = p_user_id;
    END IF;
    RETURN v_id;
END;
$$;

COMMENT ON FUNCTION fn_set_membership (
    text,
    uuid,
    uuid,
    text,
    boolean
) IS 'CRM → auth: create or update a user''s sign-in membership of a tenant (identified by application code + CRM tenant id; user = auth user id / token sub). status invited | active | suspended | revoked; suspending or revoking ends the user''s sessions and tokens for that tenant at once (trg_tenant_membership_revoke). Returns membership_id.';

CREATE OR REPLACE FUNCTION fn_remove_membership(p_application_code text, p_crm_tenant_id uuid, p_user_id uuid)
    RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, pg_temp AS $$
BEGIN
    DELETE FROM tenant_membership mem
     USING tenant ten, application app
     WHERE ten.tenant_id = mem.tenant_id AND app.application_id = mem.application_id
       AND app.application_code = p_application_code AND ten.crm_tenant_id = p_crm_tenant_id AND mem.auth_user_id = p_user_id;
    RETURN FOUND;
END;
$$;

COMMENT ON FUNCTION fn_remove_membership (text, uuid, uuid) IS 'CRM → auth: delete a sign-in membership (sessions and tokens for that tenant are revoked). false when there was none.';

-- =============================================================================
-- 12. roles and privileges
--   auth_service   the auth server at runtime (DML, no DDL, logs append-only)
--   auth_readonly  support / reporting: no credentials, secrets or tokens
--   auth_crm_sync  the CRM: EXECUTE on the CRM interface functions only (11c)
-- =============================================================================
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'auth_service') THEN CREATE ROLE auth_service NOLOGIN; END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'auth_readonly') THEN CREATE ROLE auth_readonly NOLOGIN; END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'auth_crm_sync') THEN CREATE ROLE auth_crm_sync NOLOGIN; END IF;
END $$;

REVOKE ALL ON ALL TABLES IN SCHEMA auth_schema FROM PUBLIC;

REVOKE ALL ON ALL SEQUENCES IN SCHEMA auth_schema FROM PUBLIC;

REVOKE EXECUTE ON ALL FUNCTIONS IN SCHEMA auth_schema FROM PUBLIC;
-- other schemas in saas_db must not call auth functions
GRANT USAGE ON SCHEMA auth_schema TO auth_service, auth_readonly;

GRANT
SELECT, INSERT,
UPDATE, DELETE ON ALL TABLES IN SCHEMA auth_schema TO auth_service;

REVOKE
UPDATE,
DELETE ON login_attempts,
platform_audit_log,
oauth_client_audit,
security_event
FROM auth_service;

REVOKE UPDATE ON password_history FROM auth_service;
-- DELETE stays: trg_password_changed trims the history
REVOKE DELETE ON encryption_key FROM auth_service;
-- keys are retired, never deleted (rows may still reference them)
GRANT USAGE,
SELECT ON ALL SEQUENCES IN SCHEMA auth_schema TO auth_service;

GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA auth_schema TO auth_service;

GRANT USAGE ON SCHEMA auth_schema TO auth_crm_sync;

GRANT
EXECUTE ON FUNCTION fn_apply_tenant_event (
    text,
    text,
    uuid,
    text,
    text,
    text,
    text,
    bigint
),
fn_set_membership (
    text,
    uuid,
    uuid,
    text,
    boolean
),
fn_remove_membership (text, uuid, uuid) TO auth_crm_sync;

DO $$
BEGIN   -- the CRM API role, when crm_schema is installed first (install_saas_db.sql grants it otherwise)
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'app_control_plane') THEN GRANT auth_crm_sync TO app_control_plane; END IF;
END $$;

GRANT
SELECT
    ON users,
    external_identities,
    login_attempts,
    user_signin_state,
    auth_sessions,
    application,
    tenant,
    tenant_security_policy,
    tenant_domain,
    tenant_sso_domain,
    resource_servers,
    resource_server_scopes,
    oauth_client_resources,
    oauth_client_scopes,
    platform_role,
    platform_permission,
    platform_role_permission,
    platform_user_role,
    platform_audit_log,
    oauth_client_audit,
    security_event,
    outbox_event,
    inbox_event,
    platform_security_policy,
    encryption_key,
    v_reencryption_backlog TO auth_readonly;

GRANT
SELECT (
        webauthn_credential_id,
        user_id,
        aaguid,
        transports,
        backup_eligible,
        backup_state,
        attestation_format,
        label,
        created_at,
        last_used_at,
        revoked_at
    ) ON webauthn_credentials TO auth_readonly;

GRANT SELECT ON tenant_membership TO auth_readonly;

GRANT
SELECT (
        client_id, application_id, tenant_id, client_name, client_kind, client_profile, redirect_uris, post_logout_redirect_uris, grant_types, response_types, scopes, token_endpoint_auth_method, pkce_required, status, is_first_party, allowed_cors_origins, created_at, updated_at
    ) ON oauth_clients TO auth_readonly;

GRANT
SELECT (
        sso_connection_id,
        tenant_id,
        provider_code,
        protocol,
        display_name,
        issuer,
        client_id,
        scopes,
        enabled,
        jit_provisioning,
        trust_email,
        created_at,
        updated_at
    ) ON tenant_sso_connection TO auth_readonly;

GRANT
SELECT (
        key_id, alg, public_jwk, active, status, created_at, activated_at, retired_at
    ) ON signing_keys TO auth_readonly;
-- no access for auth_readonly: user_credentials, password_history, mfa_factors, mfa_recovery_codes,
-- pending_mfa_challenges, one_time_tokens, oidc_artifacts, webauthn credential ids / public keys

-- =============================================================================
-- 13. reference data: platform operator roles and permissions
-- =============================================================================
INSERT INTO
    platform_role (
        role_code,
        role_name,
        is_system
    )
VALUES (
        'platform_super_admin',
        'Platform Super Administrator',
        true
    ),
    (
        'platform_tenant_operator',
        'Platform Tenant Operator',
        true
    )
ON CONFLICT (role_code) DO NOTHING;

INSERT INTO
    platform_permission (permission_code, description)
VALUES (
        'platform.applications.read',
        'Read application registry'
    ),
    (
        'platform.applications.manage',
        'Create and update applications'
    ),
    (
        'platform.tenants.read',
        'Read tenant registry'
    ),
    (
        'platform.tenants.manage',
        'Create and suspend tenants'
    ),
    (
        'platform.domains.manage',
        'Verify and manage tenant domains'
    ),
    (
        'platform.oauth_clients.manage',
        'Provision tenant OAuth clients'
    ),
    (
        'platform.platform_admins.manage',
        'Manage platform administrators'
    ),
    (
        'platform.audit.read',
        'Read platform audit records'
    ),
    (
        'platform.users.read',
        'Look up users across tenants (support)'
    ),
    (
        'platform.users.manage',
        'Suspend, unlock, reset MFA of users'
    ),
    (
        'platform.signing_keys.manage',
        'Rotate token signing keys'
    )
ON CONFLICT (permission_code) DO NOTHING;

INSERT INTO
    platform_role_permission (
        platform_role_id,
        platform_permission_id
    )
SELECT r.platform_role_id, p.platform_permission_id
FROM
    platform_role r
    CROSS JOIN platform_permission p
WHERE
    r.role_code = 'platform_super_admin'
ON CONFLICT DO NOTHING;

INSERT INTO
    platform_role_permission (
        platform_role_id,
        platform_permission_id
    )
SELECT r.platform_role_id, p.platform_permission_id
FROM
    platform_role r
    JOIN platform_permission p ON p.permission_code IN (
        'platform.applications.read',
        'platform.tenants.read',
        'platform.tenants.manage',
        'platform.domains.manage',
        'platform.oauth_clients.manage',
        'platform.users.read'
    )
WHERE
    r.role_code = 'platform_tenant_operator'
ON CONFLICT DO NOTHING;

-- =============================================================================
-- 14. v3 reference data: platform policy row, first encryption key
-- =============================================================================
INSERT INTO
    platform_security_policy (singleton)
VALUES (true)
ON CONFLICT (singleton) DO NOTHING;

-- the first key points at an environment variable; register / rotate others with fn_rotate_encryption_key
INSERT INTO
    encryption_key (key_id, key_ref, status)
SELECT 'primary', 'env:AUTH_ENCRYPTION_KEY', 'active'
WHERE
    NOT EXISTS (
        SELECT 1
        FROM encryption_key
    );

-- =============================================================================
-- Upgrade an auth database built from auth_server.sql v3 to v4, keeping all data.
--   psql -v ON_ERROR_STOP=1 --single-transaction -d <db> -f database/auth_server_upgrade_v3_to_v4.sql
-- Run from the database/ directory layout (it includes auth_server.sql with \ir). Without psql:
-- run part 1 of this file, then auth_server.sql. Back up first (pg_dump). Safe to re-run.
-- Older databases: auth_server_upgrade_v1_to_v2.sql / _v2_to_v3.sql include this file.
--
-- v4 changes (no row is rewritten or deleted):
--   * schema auth_iam renamed to auth_schema (ALTER SCHEMA … RENAME: every table, index,
--     sequence and row stays where it is; functions are re-created by auth_server.sql)
--   * iam.tenant_membership moved to auth_schema.tenant_membership (rows, ids, indexes kept)
--   * the central role / permission tables of v1–v3 are owned by the CRM from v4 on. They are
--     moved, with their rows, to schema auth_v3_archive (no access for the service roles):
--       application_permission, tenant_role, tenant_role_permission, membership_role,
--       tenant_authorization_policy, fn_effective_permissions, tg_membership_role_scope
--     Once the CRM holds that data, the DBA removes the archive schema.
--   * schema iam removed when it is empty afterwards (a schema iam with other objects is kept)
--   * roles auth_iam_service / auth_iam_readonly renamed to auth_service / auth_readonly
--     (members and grants are kept); new role auth_crm_sync for the CRM
-- =============================================================================

-- =============================================================================
-- part 1 · rename and move
-- =============================================================================
-- DO $$
-- DECLARE
--     v_old boolean := to_regnamespace('auth_iam') IS NOT NULL;
--     v_new boolean := to_regnamespace('auth_schema') IS NOT NULL;
--     v_obj text;
-- BEGIN
--     -- IF v_old AND v_new THEN
--     --     RAISE EXCEPTION 'both auth_iam and auth_schema exist: resolve manually (auth_schema may come from a fresh v4 install)';
--     -- ELSIF v_old THEN
--     --     ALTER SCHEMA auth_iam RENAME TO auth_schema;
--     -- ELSIF NOT v_new THEN
--     --     RAISE EXCEPTION 'auth schema not found: install with auth_server.sql instead';
--     -- END IF;

--     -- IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'auth_iam_service') AND NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'auth_service') THEN
--     --     ALTER ROLE auth_iam_service RENAME TO auth_service;
--     -- END IF;
--     -- IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'auth_iam_readonly') AND NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'auth_readonly') THEN
--     --     ALTER ROLE auth_iam_readonly RENAME TO auth_readonly;
--     -- END IF;

--     IF to_regnamespace('iam') IS NULL THEN
--         RETURN;
--     END IF;

--     -- memberships stay with the auth server: they decide who may sign in to which tenant
--     IF to_regclass('iam.tenant_membership') IS NOT NULL AND to_regclass('auth_schema.tenant_membership') IS NULL THEN
--         ALTER TABLE iam.tenant_membership SET SCHEMA auth_schema;
--     END IF;
--     FOREACH v_obj IN ARRAY ARRAY['tg_tenant_membership_outbox', 'tg_tenant_membership_status', 'tg_tenant_membership_revoke'] LOOP
--         IF to_regprocedure('iam.' || v_obj || '()') IS NOT NULL AND to_regprocedure('auth_schema.' || v_obj || '()') IS NULL THEN
--             EXECUTE format('ALTER FUNCTION iam.%I() SET SCHEMA auth_schema', v_obj);
--         END IF;
--     END LOOP;

--     -- central RBAC → archive (kept with its rows; owned by the CRM from v4 on)
--     IF to_regclass('iam.tenant_role') IS NOT NULL OR to_regclass('iam.application_permission') IS NOT NULL
--        OR to_regclass('iam.membership_role') IS NOT NULL OR to_regclass('iam.tenant_role_permission') IS NOT NULL
--        OR to_regclass('iam.tenant_authorization_policy') IS NOT NULL THEN
--         CREATE SCHEMA IF NOT EXISTS auth_v3_archive;
--         COMMENT ON SCHEMA auth_v3_archive IS 'Central roles / permissions of auth schema v1–v3, kept by the v4 upgrade. The CRM owns this data from v4 on; remove the schema once it has been taken over.';
--         FOREACH v_obj IN ARRAY ARRAY['membership_role', 'tenant_role_permission', 'tenant_role', 'application_permission', 'tenant_authorization_policy'] LOOP
--             IF to_regclass('iam.' || v_obj) IS NOT NULL AND to_regclass('auth_v3_archive.' || v_obj) IS NULL THEN
--                 EXECUTE format('ALTER TABLE iam.%I SET SCHEMA auth_v3_archive', v_obj);
--             END IF;
--         END LOOP;
--         IF to_regprocedure('iam.fn_effective_permissions(uuid)') IS NOT NULL THEN
--             ALTER FUNCTION iam.fn_effective_permissions(uuid) SET SCHEMA auth_v3_archive;
--         END IF;
--         IF to_regprocedure('iam.tg_membership_role_scope()') IS NOT NULL THEN
--             ALTER FUNCTION iam.tg_membership_role_scope() SET SCHEMA auth_v3_archive;
--         END IF;
--         REVOKE ALL ON ALL TABLES IN SCHEMA auth_v3_archive FROM PUBLIC;
--         IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'auth_service') THEN
--             EXECUTE 'REVOKE ALL ON ALL TABLES IN SCHEMA auth_v3_archive FROM auth_service';
--         END IF;
--         IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'auth_readonly') THEN
--             EXECUTE 'REVOKE ALL ON ALL TABLES IN SCHEMA auth_v3_archive FROM auth_readonly';
--         END IF;
--     END IF;

--     IF NOT EXISTS (SELECT 1 FROM pg_class WHERE relnamespace = 'iam'::regnamespace)
--        AND NOT EXISTS (SELECT 1 FROM pg_proc WHERE pronamespace = 'iam'::regnamespace)
--        AND NOT EXISTS (SELECT 1 FROM pg_type WHERE typnamespace = 'iam'::regnamespace) THEN
--         DROP SCHEMA iam;                                    -- empty (RESTRICT): nothing else is removed
--     ELSE
--         RAISE NOTICE 'schema iam still holds other objects and was kept';
--     END IF;
-- END $$;

-- =============================================================================
-- part 2 · functions (re-created against auth_schema), CRM interface, grants
-- =============================================================================