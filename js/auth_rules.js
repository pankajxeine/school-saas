/* Pure domain rules mirroring auth_schema v4 PostgreSQL constraints, functions & triggers. */
(function (root) {
  'use strict';

  var EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
  var HOSTNAME_RE = /^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/;
  var APP_CODE_RE = /^[a-z][a-z0-9_-]{1,79}$/;
  var TENANT_CODE_RE = /^[a-z0-9][a-z0-9_-]{1,79}$/;
  var TENANT_SLUG_RE = /^[a-z0-9]([a-z0-9-]{0,98}[a-z0-9])?$/;
  var CLIENT_ID_RE = /^[A-Za-z0-9][A-Za-z0-9._-]{2,179}$/;
  var SCOPE_CODE_RE = /^[a-z][a-z0-9_.-]*(:[a-z][a-z0-9_.-]*)*$/;
  var KEY_ID_RE = /^[a-z0-9][a-z0-9._-]{0,39}$/;
  var KEY_REF_RE = /^(env|file|kms|vault):\S+$/;
  var CORS_RE = /^https?:\/\/[^/\s]+$/;
  var RESOURCE_ID_RE = /^(https:\/\/\S+|http:\/\/(localhost|127\.0\.0\.1)(:[0-9]+)?(\/\S*)?|urn:[a-z0-9][a-z0-9-]*:\S+)$/;
  var USERNAME_RE = /^[a-z0-9][a-z0-9._-]{2,59}$/;
  var PHONE_RE = /^\+[1-9][0-9]{6,14}$/;

  var ALLOWED_GRANTS = [
    'authorization_code',
    'refresh_token',
    'client_credentials',
    'urn:ietf:params:oauth:grant-type:device_code',
    'urn:ietf:params:oauth:grant-type:token-exchange',
  ];

  var API_GRANTS = [
    'client_credentials',
    'urn:ietf:params:oauth:grant-type:token-exchange',
  ];

  /** Mirrors auth_schema.fn_valid_redirect_uris(p_profile, p_uris) */
  function validRedirectUris(profile, uris) {
    var list = Array.isArray(uris) ? uris.filter(function (u) { return typeof u === 'string' && u.trim().length > 0; }) : [];
    if (list.length === 0) return true;
    var webHttps = /^https:\/\/[^\s#*]+$/;
    var webLoop = /^http:\/\/(localhost|127\.0\.0\.1)(:[0-9]+)?(\/[^\s#]*)?$/;
    var nativeScheme = /^[a-z][a-z0-9+.-]*\.[a-z0-9+.-]+:\/[^\s#]*$/;
    var nativeLoop = /^http:\/\/(localhost|127\.0\.0\.1|\[::1\])(:[0-9]+)?(\/[^\s#]*)?$/;

    return list.every(function (u) {
      var val = u.trim();
      if (profile === 'web') return webHttps.test(val) || webLoop.test(val);
      if (profile === 'native') return nativeScheme.test(val) || nativeLoop.test(val) || webHttps.test(val);
      return false;
    });
  }

  /** Mirrors auth_schema.fn_derive_client_profile(p_kind, p_pkce, p_redirect_uris) */
  function deriveClientProfile(kind, pkceRequired, redirectUris) {
    var uris = Array.isArray(redirectUris) ? redirectUris.filter(Boolean) : [];
    if (kind === 'confidential' && uris.length === 0) return 'api';
    if (kind === 'public' && pkceRequired && uris.some(function (u) { return !/^https?:\/\//.test(u); })) {
      return 'native';
    }
    return 'web';
  }

  /** Validates full oauth_clients CHECK constraint set before insert/update */
  function validateOAuthClient(input) {
    var errors = [];
    var clientId = String(input.client_id || '').trim();
    if (!CLIENT_ID_RE.test(clientId)) {
      errors.push('client_id must be 3–180 chars matching ^[A-Za-z0-9][A-Za-z0-9._-]+$.');
    }
    if (!input.client_name || !String(input.client_name).trim()) {
      errors.push('Client name is required.');
    }
    if (!input.application_id) {
      errors.push('Application is required.');
    }

    var profile = input.client_profile || deriveClientProfile(input.client_kind, !!input.pkce_required, input.redirect_uris);
    var kind = input.client_kind;
    var pkce = !!input.pkce_required;
    var authMethod = input.token_endpoint_auth_method || (kind === 'public' ? 'none' : 'client_secret_basic');
    var redirects = (input.redirect_uris || []).map(function (s) { return String(s).trim(); }).filter(Boolean);
    var logoutRedirects = (input.post_logout_redirect_uris || []).map(function (s) { return String(s).trim(); }).filter(Boolean);
    var grants = (input.grant_types || []).filter(Boolean);
    var scopes = (input.scopes || []).filter(Boolean);
    var cors = (input.allowed_cors_origins || []).map(function (s) { return String(s).trim(); }).filter(Boolean);

    if (profile !== 'web' && profile !== 'native' && profile !== 'api') {
      errors.push('client_profile must be web, native, or api.');
    }
    if (kind !== 'public' && kind !== 'confidential') {
      errors.push('client_kind must be public or confidential.');
    }
    if (kind === 'public' && authMethod !== 'none') {
      errors.push('Public clients must use token_endpoint_auth_method = "none".');
    }
    if (kind === 'confidential' && authMethod !== 'client_secret_basic' && authMethod !== 'client_secret_post' && authMethod !== 'private_key_jwt') {
      errors.push('Confidential clients require client_secret_basic, client_secret_post, or private_key_jwt.');
    }
    if (kind === 'confidential' && authMethod === 'private_key_jwt' && !input.jwks_uri && !input.jwks) {
      errors.push('private_key_jwt clients require jwks_uri or inline jwks.');
    }

    if (profile === 'native' && (kind !== 'public' || !pkce)) {
      errors.push('Native clients must be public and have PKCE required (ck_oauth_clients_profile).');
    }
    if (profile === 'api') {
      if (kind !== 'confidential') errors.push('API clients must be confidential.');
      if (redirects.length > 0) errors.push('API clients must have zero redirect URIs.');
      if (grants.some(function (g) { return API_GRANTS.indexOf(g) === -1; })) {
        errors.push('API clients may only use client_credentials or token-exchange grants.');
      }
    }
    if (profile === 'web' && kind === 'public' && !pkce) {
      errors.push('Public web clients must require PKCE.');
    }

    if (grants.length === 0) {
      errors.push('At least one grant type is required.');
    } else if (grants.some(function (g) { return ALLOWED_GRANTS.indexOf(g) === -1; })) {
      errors.push('Grant types contain an unsupported OAuth grant.');
    }
    if (grants.indexOf('authorization_code') !== -1 && redirects.length === 0) {
      errors.push('authorization_code grant requires at least one redirect URI.');
    }

    if (!validRedirectUris(profile, redirects)) {
      errors.push('Invalid redirect URI(s) for "' + profile + '" profile (exact URIs, no wildcards/fragments).');
    }
    if (!validRedirectUris(profile, logoutRedirects)) {
      errors.push('Invalid post-logout redirect URI(s) for "' + profile + '" profile.');
    }

    if (scopes.some(function (s) { return !SCOPE_CODE_RE.test(s); })) {
      errors.push('Invalid scope format (lowercase letters, digits, _, ., -, :).');
    }
    if (cors.some(function (c) { return !CORS_RE.test(c); })) {
      errors.push('CORS origins must be http(s)://host[:port] with no path.');
    }
    if (input.service_user_id && profile !== 'api') {
      errors.push('Only API clients may bind a service_user_id.');
    }
    if (input.refresh_token_ttl != null && input.refresh_token_ttl !== '') {
      var rttl = Number(input.refresh_token_ttl);
      if (Number.isNaN(rttl) || rttl < 300 || rttl > 31536000) {
        errors.push('refresh_token_ttl must be between 300 and 31,536,000 seconds.');
      }
    }

    return { ok: errors.length === 0, errors: errors, profile: profile };
  }

  /** Mirrors auth_schema.fn_has_platform_role(p_user_id) */
  function hasPlatformRole(state, userId, nowMs) {
    var ts = nowMs != null ? nowMs : Date.now();
    return (state.platform_user_roles || []).some(function (r) {
      if (r.user_id !== userId) return false;
      if (!r.expires_at) return true;
      return Date.parse(r.expires_at) > ts;
    });
  }

  /** Mirrors auth_schema.fn_user_has_mfa(p_user_id) */
  function userHasMfa(state, userId) {
    var hasTotp = (state.mfa_factors || []).some(function (f) {
      return f.user_id === userId && !!f.verified_at && !f.revoked_at;
    });
    var hasPasskey = (state.webauthn_credentials || []).some(function (w) {
      return w.user_id === userId && !w.revoked_at;
    });
    return hasTotp || hasPasskey;
  }

  /** Mirrors auth_schema.fn_is_locked(p_user_id) */
  function isLocked(state, userId, nowMs) {
    var ts = nowMs != null ? nowMs : Date.now();
    var row = (state.user_signin_states || []).find(function (s) { return s.user_id === userId; });
    if (!row || !row.locked_until) return null;
    return Date.parse(row.locked_until) > ts ? row.locked_until : null;
  }

  /** Mirrors auth_schema.fn_effective_policy(p_user_id) — strictest across active tenants + platform policy */
  function computeEffectivePolicy(state, userId, nowMs) {
    var policies = [];
    var memberships = (state.tenant_memberships || []).filter(function (m) {
      return m.auth_user_id === userId && (m.status === 'invited' || m.status === 'active');
    });

    memberships.forEach(function (mem) {
      var ten = (state.tenants || []).find(function (t) {
        return t.tenant_id === mem.tenant_id && t.status === 'active';
      });
      if (!ten) return;
      var pol = (state.tenant_security_policies || []).find(function (p) { return p.tenant_id === ten.tenant_id; });
      if (pol) policies.push(pol);
    });

    if (hasPlatformRole(state, userId, nowMs) && state.platform_security_policy) {
      policies.push(state.platform_security_policy);
    }

    if (policies.length === 0) {
      return {
        mfa_required: false,
        password_min_length: 12,
        password_history_count: 5,
        password_max_age_days: null,
        lockout_threshold: 5,
        lockout_minutes: 15,
        policy_count: 0,
      };
    }

    var ages = policies.map(function (p) { return p.password_max_age_days; }).filter(function (v) { return v != null; });
    return {
      mfa_required: policies.some(function (p) { return !!p.mfa_required; }),
      password_min_length: Math.max.apply(null, policies.map(function (p) { return Number(p.password_min_length); })),
      password_history_count: Math.max.apply(null, policies.map(function (p) { return Number(p.password_history_count); })),
      password_max_age_days: ages.length ? Math.min.apply(null, ages.map(Number)) : null,
      lockout_threshold: Math.min.apply(null, policies.map(function (p) { return Number(p.lockout_threshold); })),
      lockout_minutes: Math.max.apply(null, policies.map(function (p) { return Number(p.lockout_minutes); })),
      policy_count: policies.length,
    };
  }

  /** Mirrors auth_schema.fn_context_policy(p_application_id, p_tenant_id) */
  function computeContextPolicy(state, applicationId, tenantId) {
    var app = (state.applications || []).find(function (a) { return a.application_id === applicationId; });
    if (app && app.application_kind === 'platform' && state.platform_security_policy) {
      var psp = state.platform_security_policy;
      return {
        mfa_required: !!psp.mfa_required,
        allowed_login_methods: psp.allowed_login_methods.slice(),
        session_idle_minutes: psp.session_idle_minutes,
        session_max_hours: psp.session_max_hours,
        step_up_minutes: psp.step_up_minutes,
      };
    }
    var ten = (state.tenants || []).find(function (t) {
      return t.tenant_id === tenantId && t.application_id === applicationId;
    });
    if (ten) {
      var tsp = (state.tenant_security_policies || []).find(function (p) { return p.tenant_id === ten.tenant_id; });
      if (tsp) {
        return {
          mfa_required: !!tsp.mfa_required,
          allowed_login_methods: tsp.allowed_login_methods.slice(),
          session_idle_minutes: tsp.session_idle_minutes,
          session_max_hours: tsp.session_max_hours,
          step_up_minutes: tsp.step_up_minutes,
        };
      }
    }
    return {
      mfa_required: false,
      allowed_login_methods: ['password'],
      session_idle_minutes: 30,
      session_max_hours: 12,
      step_up_minutes: 15,
    };
  }

  /** Mirrors auth_schema.fn_user_access(p_user_id, p_application_id, p_tenant_id) */
  function evaluateUserAccess(state, userId, applicationId, tenantId, nowMs) {
    var ts = nowMs != null ? nowMs : Date.now();
    var usr = (state.users || []).find(function (u) { return u.user_id === userId; }) || null;
    var app = (state.applications || []).find(function (a) { return a.application_id === applicationId; }) || null;
    var ten = tenantId
      ? (state.tenants || []).find(function (t) { return t.tenant_id === tenantId && t.application_id === applicationId; }) || null
      : null;
    var mem = tenantId
      ? (state.tenant_memberships || []).find(function (m) {
          return m.auth_user_id === userId && m.application_id === applicationId && m.tenant_id === tenantId;
        }) || null
      : null;
    var lockedUntil = usr ? isLocked(state, userId, ts) : null;
    var platformRole = usr ? hasPlatformRole(state, userId, ts) : false;

    var reason = null;
    if (!usr || usr.status === 'deleted') {
      reason = 'unknown_user';
    } else if (usr.status === 'suspended' || usr.status === 'locked') {
      reason = 'suspended';
    } else if (lockedUntil) {
      reason = 'locked';
    } else if (!app || app.status !== 'active') {
      reason = 'application_suspended';
    } else if (app.application_kind === 'platform' && tenantId) {
      reason = 'tenant_mismatch';
    } else if (app.application_kind === 'platform' && !platformRole) {
      reason = 'no_platform_role';
    } else if (app.application_kind !== 'platform') {
      if (!tenantId) {
        reason = 'tenant_required';
      } else if (!ten) {
        reason = 'tenant_mismatch';
      } else if (ten.status !== 'active') {
        reason = 'tenant_suspended';
      } else if (!mem || (mem.status !== 'active' && mem.status !== 'invited')) {
        reason = 'no_membership';
      }
    }

    var ctxPol = computeContextPolicy(state, applicationId, tenantId);
    return {
      allowed: reason === null,
      reason: reason,
      membership_id: mem ? mem.membership_id : null,
      mfa_required: ctxPol.mfa_required,
      mfa_enrolled: usr ? userHasMfa(state, userId) : false,
      context_policy: ctxPol,
    };
  }

  /** Mirrors auth_schema.fn_client_resource_scopes(p_client_id, p_resource_identifier) */
  function clientResourceScopes(state, clientId, resourceIdentifier) {
    var client = (state.oauth_clients || []).find(function (c) { return c.client_id === clientId && c.status === 'active'; });
    var rs = (state.resource_servers || []).find(function (r) {
      return r.resource_identifier === resourceIdentifier && r.status === 'active';
    });
    if (!client || !rs) return [];
    var link = (state.oauth_client_resources || []).find(function (cr) {
      return cr.client_id === clientId && cr.resource_server_id === rs.resource_server_id && cr.status === 'active';
    });
    if (!link) return [];

    var apiScopes = (state.resource_server_scopes || []).filter(function (s) {
      return s.resource_server_id === rs.resource_server_id && s.status === 'active';
    });
    var restricted = (state.oauth_client_scopes || []).filter(function (cs) {
      return cs.client_id === clientId && cs.resource_server_id === rs.resource_server_id;
    });
    if (restricted.length === 0) {
      return apiScopes.map(function (s) { return s.scope_code; }).sort();
    }
    var allowedSet = new Set(restricted.map(function (cs) { return cs.scope_code; }));
    return apiScopes
      .filter(function (s) { return allowedSet.has(s.scope_code); })
      .map(function (s) { return s.scope_code; })
      .sort();
  }

  /** Mirrors auth_schema.v_reencryption_backlog */
  function computeReencryptionBacklog(state) {
    var nonActive = new Map();
    (state.encryption_keys || []).forEach(function (k) {
      if (k.status !== 'active') nonActive.set(k.key_id, k.status);
    });
    var counts = new Map();
    function tally(table, rows) {
      (rows || []).forEach(function (r) {
        var kid = r.encryption_key_id;
        if (!kid || !nonActive.has(kid)) return;
        var key = table + '|' + kid;
        counts.set(key, (counts.get(key) || 0) + 1);
      });
    }
    tally('mfa_factors', state.mfa_factors);
    tally('oauth_clients', state.oauth_clients);
    tally('tenant_sso_connection', state.tenant_sso_connections);
    tally('signing_keys', state.signing_keys);

    var out = [];
    counts.forEach(function (count, key) {
      var parts = key.split('|');
      out.push({
        table_name: parts[0],
        encryption_key_id: parts[1],
        key_status: nonActive.get(parts[1]),
        row_count: count,
      });
    });
    return out.sort(function (a, b) {
      return a.table_name.localeCompare(b.table_name) || a.encryption_key_id.localeCompare(b.encryption_key_id);
    });
  }

  /** Checks tg_encryption_key_lifecycle retirement guard */
  function canRetireEncryptionKey(state, keyId) {
    var backlog = computeReencryptionBacklog(state).filter(function (b) { return b.encryption_key_id === keyId; });
    var total = backlog.reduce(function (s, b) { return s + b.row_count; }, 0);
    return { allowed: total === 0, row_count: total };
  }

  /** Checks tg_platform_user_role_guard (cannot remove last active platform_super_admin) */
  function canRemovePlatformRole(state, userId, roleId, nowMs) {
    var ts = nowMs != null ? nowMs : Date.now();
    var role = (state.platform_roles || []).find(function (r) { return r.platform_role_id === roleId; });
    if (!role || role.role_code !== 'platform_super_admin') return true;
    return (state.platform_user_roles || []).some(function (pur) {
      if (pur.user_id === userId && pur.platform_role_id === roleId) return false;
      if (pur.platform_role_id !== roleId) return false;
      if (pur.expires_at && Date.parse(pur.expires_at) <= ts) return false;
      var u = (state.users || []).find(function (usr) { return usr.user_id === pur.user_id; });
      return !!u && u.status === 'active';
    });
  }

  var api = {
    ALLOWED_GRANTS: ALLOWED_GRANTS,
    API_GRANTS: API_GRANTS,
    EMAIL_RE: EMAIL_RE,
    HOSTNAME_RE: HOSTNAME_RE,
    APP_CODE_RE: APP_CODE_RE,
    TENANT_CODE_RE: TENANT_CODE_RE,
    TENANT_SLUG_RE: TENANT_SLUG_RE,
    CLIENT_ID_RE: CLIENT_ID_RE,
    SCOPE_CODE_RE: SCOPE_CODE_RE,
    KEY_ID_RE: KEY_ID_RE,
    KEY_REF_RE: KEY_REF_RE,
    RESOURCE_ID_RE: RESOURCE_ID_RE,
    USERNAME_RE: USERNAME_RE,
    PHONE_RE: PHONE_RE,
    validRedirectUris: validRedirectUris,
    deriveClientProfile: deriveClientProfile,
    validateOAuthClient: validateOAuthClient,
    hasPlatformRole: hasPlatformRole,
    userHasMfa: userHasMfa,
    isLocked: isLocked,
    computeEffectivePolicy: computeEffectivePolicy,
    computeContextPolicy: computeContextPolicy,
    evaluateUserAccess: evaluateUserAccess,
    clientResourceScopes: clientResourceScopes,
    computeReencryptionBacklog: computeReencryptionBacklog,
    canRetireEncryptionKey: canRetireEncryptionKey,
    canRemovePlatformRole: canRemovePlatformRole,
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.AuthRules = api;
})(typeof window !== 'undefined' ? window : globalThis);
