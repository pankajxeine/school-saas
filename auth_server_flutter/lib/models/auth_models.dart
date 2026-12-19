enum ApplicationKind { tenant, platform }

enum ClientProfile { web, native, api }

enum ClientKind { publicClient, confidential }

class AuthApplication {
  AuthApplication({
    required this.id,
    required this.code,
    required this.name,
    required this.kind,
    this.baseDomain,
    this.status = 'active',
  });

  final String id;
  final String code;
  final String name;
  final ApplicationKind kind;
  final String? baseDomain;
  String status;
}

class AuthTenant {
  AuthTenant({
    required this.id,
    required this.applicationId,
    required this.code,
    required this.name,
    required this.slug,
    this.status = 'active',
    this.sourceVersion = 1,
  });

  final String id;
  final String applicationId;
  final String code;
  final String name;
  final String slug;
  String status;
  int sourceVersion;
}

class OAuthClient {
  OAuthClient({
    required this.clientId,
    required this.applicationId,
    this.tenantId,
    required this.name,
    required this.profile,
    required this.kind,
    required this.authMethod,
    required this.pkceRequired,
    required this.redirectUris,
    required this.grantTypes,
    this.status = 'active',
    this.encryptionKeyId,
  });

  final String clientId;
  final String applicationId;
  final String? tenantId;
  final String name;
  final ClientProfile profile;
  final ClientKind kind;
  final String authMethod;
  final bool pkceRequired;
  final List<String> redirectUris;
  final List<String> grantTypes;
  String status;
  String? encryptionKeyId;
}

class ResourceApi {
  const ResourceApi({
    required this.id,
    required this.applicationId,
    this.tenantId,
    required this.name,
    required this.identifier,
    required this.audience,
    required this.ttlSeconds,
    required this.tokenFormat,
    required this.scopes,
  });

  final String id;
  final String applicationId;
  final String? tenantId;
  final String name;
  final String identifier;
  final String audience;
  final int ttlSeconds;
  final String tokenFormat;
  final List<String> scopes;
}

class SecurityPolicy {
  const SecurityPolicy({
    required this.mfaRequired,
    required this.passwordMinLength,
    required this.passwordHistoryCount,
    required this.lockoutThreshold,
    required this.lockoutMinutes,
    this.passwordMaxAgeDays,
  });

  final bool mfaRequired;
  final int passwordMinLength;
  final int passwordHistoryCount;
  final int lockoutThreshold;
  final int lockoutMinutes;
  final int? passwordMaxAgeDays;
}

class AuthUser {
  AuthUser({
    required this.id,
    this.email,
    required this.displayName,
    this.status = 'active',
    this.mfaEnrolled = false,
    this.hasPlatformRole = false,
    this.locked = false,
  });

  final String id;
  String? email;
  String displayName;
  String status;
  bool mfaEnrolled;
  bool hasPlatformRole;
  bool locked;
}

class AuthSessionRecord {
  AuthSessionRecord({
    required this.sessionId,
    required this.userName,
    required this.clientId,
    required this.deviceName,
    required this.oidcSessionUid,
    this.revoked = false,
  });

  final String sessionId;
  final String userName;
  final String clientId;
  final String deviceName;
  final String oidcSessionUid;
  bool revoked;
}

class EncryptionKeyEntry {
  EncryptionKeyEntry({
    required this.keyId,
    required this.keyRef,
    required this.status,
  });

  final String keyId;
  final String keyRef;
  String status;
}

class SigningKeyEntry {
  SigningKeyEntry({
    required this.keyId,
    required this.alg,
    required this.status,
  });

  final String keyId;
  final String alg;
  String status;
}
