import '../models/auth_models.dart';

class AccessDecision {
  const AccessDecision({
    required this.allowed,
    this.reason,
    required this.mfaRequired,
    required this.mfaEnrolled,
  });

  final bool allowed;
  final String? reason;
  final bool mfaRequired;
  final bool mfaEnrolled;
}

class AuthRules {
  const AuthRules._();

  static final RegExp _webHttps = RegExp(r'^https://[^\s#*]+$');
  static final RegExp _webLoop = RegExp(r'^http://(localhost|127\.0\.0\.1)(:[0-9]+)?(/[^\s#]*)?$');
  static final RegExp _nativeScheme = RegExp(r'^[a-z][a-z0-9+.-]*\.[a-z0-9+.-]+:/[^\s#]*$');
  static final RegExp _nativeLoop = RegExp(r'^http://(localhost|127\.0\.0\.1|\[::1\])(:[0-9]+)?(/[^\s#]*)?$');

  /// Mirrors auth_schema.fn_valid_redirect_uris
  static bool validRedirectUris(ClientProfile profile, List<String> uris) {
    if (uris.isEmpty) return true;
    for (final raw in uris) {
      final u = raw.trim();
      if (profile == ClientProfile.web) {
        if (!(_webHttps.hasMatch(u) || _webLoop.hasMatch(u))) return false;
      } else if (profile == ClientProfile.native) {
        if (!(_nativeScheme.hasMatch(u) || _nativeLoop.hasMatch(u) || _webHttps.hasMatch(u))) {
          return false;
        }
      } else {
        return false;
      }
    }
    return true;
  }

  /// Mirrors auth_schema.fn_derive_client_profile
  static ClientProfile deriveClientProfile(ClientKind kind, bool pkceRequired, List<String> uris) {
    if (kind == ClientKind.confidential && uris.isEmpty) return ClientProfile.api;
    if (kind == ClientKind.publicClient &&
        pkceRequired &&
        uris.any((u) => !u.startsWith('http://') && !u.startsWith('https://'))) {
      return ClientProfile.native;
    }
    return ClientProfile.web;
  }

  /// Mirrors auth_schema.fn_effective_policy (strictest across all active policies)
  static SecurityPolicy computeEffectivePolicy(List<SecurityPolicy> policies) {
    if (policies.isEmpty) {
      return const SecurityPolicy(
        mfaRequired: false,
        passwordMinLength: 12,
        passwordHistoryCount: 5,
        lockoutThreshold: 5,
        lockoutMinutes: 15,
      );
    }
    var mfa = false;
    var minLen = 8;
    var hist = 0;
    var lockThresh = 1000;
    var lockMin = 0;
    int? maxAge;
    for (final p in policies) {
      if (p.mfaRequired) mfa = true;
      if (p.passwordMinLength > minLen) minLen = p.passwordMinLength;
      if (p.passwordHistoryCount > hist) hist = p.passwordHistoryCount;
      if (p.lockoutThreshold < lockThresh) lockThresh = p.lockoutThreshold;
      if (p.lockoutMinutes > lockMin) lockMin = p.lockoutMinutes;
      if (p.passwordMaxAgeDays != null) {
        maxAge = maxAge == null || p.passwordMaxAgeDays! < maxAge
            ? p.passwordMaxAgeDays
            : maxAge;
      }
    }
    return SecurityPolicy(
      mfaRequired: mfa,
      passwordMinLength: minLen,
      passwordHistoryCount: hist,
      lockoutThreshold: lockThresh,
      lockoutMinutes: lockMin,
      passwordMaxAgeDays: maxAge,
    );
  }

  /// Mirrors auth_schema.fn_user_access
  static AccessDecision evaluateAccess({
    required AuthUser? user,
    required AuthApplication? app,
    required AuthTenant? tenant,
    required bool hasActiveMembership,
    required bool mfaRequired,
  }) {
    if (user == null || user.status == 'deleted') {
      return AccessDecision(allowed: false, reason: 'unknown_user', mfaRequired: mfaRequired, mfaEnrolled: false);
    }
    if (user.status == 'suspended' || user.status == 'locked') {
      return AccessDecision(allowed: false, reason: 'suspended', mfaRequired: mfaRequired, mfaEnrolled: user.mfaEnrolled);
    }
    if (user.locked) {
      return AccessDecision(allowed: false, reason: 'locked', mfaRequired: mfaRequired, mfaEnrolled: user.mfaEnrolled);
    }
    if (app == null || app.status != 'active') {
      return AccessDecision(allowed: false, reason: 'application_suspended', mfaRequired: mfaRequired, mfaEnrolled: user.mfaEnrolled);
    }
    if (app.kind == ApplicationKind.platform) {
      if (tenant != null) {
        return AccessDecision(allowed: false, reason: 'tenant_mismatch', mfaRequired: mfaRequired, mfaEnrolled: user.mfaEnrolled);
      }
      if (!user.hasPlatformRole) {
        return AccessDecision(allowed: false, reason: 'no_platform_role', mfaRequired: mfaRequired, mfaEnrolled: user.mfaEnrolled);
      }
      return AccessDecision(allowed: true, mfaRequired: mfaRequired, mfaEnrolled: user.mfaEnrolled);
    }
    if (tenant == null) {
      return AccessDecision(allowed: false, reason: 'tenant_required', mfaRequired: mfaRequired, mfaEnrolled: user.mfaEnrolled);
    }
    if (tenant.applicationId != app.id) {
      return AccessDecision(allowed: false, reason: 'tenant_mismatch', mfaRequired: mfaRequired, mfaEnrolled: user.mfaEnrolled);
    }
    if (tenant.status != 'active') {
      return AccessDecision(allowed: false, reason: 'tenant_suspended', mfaRequired: mfaRequired, mfaEnrolled: user.mfaEnrolled);
    }
    if (!hasActiveMembership) {
      return AccessDecision(allowed: false, reason: 'no_membership', mfaRequired: mfaRequired, mfaEnrolled: user.mfaEnrolled);
    }
    return AccessDecision(allowed: true, mfaRequired: mfaRequired, mfaEnrolled: user.mfaEnrolled);
  }
}
