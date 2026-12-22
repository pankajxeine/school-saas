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
    this.description = '',
  });

  final String id;
  final String code;
  final String name;
  final ApplicationKind kind;
  final String? baseDomain;
  String status;
  final String description;
}

class AuthTenant {
  AuthTenant({
    required this.id,
    required this.applicationId,
    required this.code,
    required this.name,
    required this.slug,
    this.status = 'active',
    this.crmTenantId = 'crm-auto',
    this.sourceVersion = 1,
  });

  final String id;
  final String applicationId;
  final String code;
  final String name;
  final String slug;
  String status;
  final String crmTenantId;
  int sourceVersion;
}

class TenantDomain {
  TenantDomain({
    required this.id,
    required this.tenantId,
    required this.applicationId,
    required this.hostname,
    required this.domainType,
    this.isVerified = false,
    this.isPrimary = false,
  });

  final String id;
  final String tenantId;
  final String applicationId;
  final String hostname;
  final String domainType;
  bool isVerified;
  bool isPrimary;
}

class TenantSsoConnection {
  TenantSsoConnection({
    required this.id,
    required this.tenantId,
    required this.providerCode,
    required this.displayName,
    required this.protocol,
    required this.issuer,
    required this.emailDomains,
    required this.encryptionKeyId,
    this.enabled = true,
  });

  final String id;
  final String tenantId;
  final String providerCode;
  final String displayName;
  final String protocol;
  final String issuer;
  final List<String> emailDomains;
  String encryptionKeyId;
  bool enabled;
}

class SecurityPolicy {
  const SecurityPolicy({
    required this.mfaRequired,
    required this.passwordMinLength,
    required this.passwordHistoryCount,
    required this.lockoutThreshold,
    required this.lockoutMinutes,
    this.passwordMaxAgeDays,
    this.sessionIdleMinutes = 30,
    this.sessionMaxHours = 24,
    this.allowedLoginMethods = const ['password', 'passkey', 'sso', 'email_otp'],
  });

  final bool mfaRequired;
  final int passwordMinLength;
  final int passwordHistoryCount;
  final int lockoutThreshold;
  final int lockoutMinutes;
  final int? passwordMaxAgeDays;
  final int sessionIdleMinutes;
  final int sessionMaxHours;
  final List<String> allowedLoginMethods;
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
    List<String>? linkedApiIds,
  }) : linkedApiIds = linkedApiIds ?? [];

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
  final List<String> linkedApiIds;
}

class ResourceApi {
  ResourceApi({
    required this.id,
    required this.applicationId,
    this.tenantId,
    required this.name,
    required this.identifier,
    required this.audience,
    required this.ttlSeconds,
    required this.tokenFormat,
    List<String>? scopes,
  }) : scopes = scopes ?? [];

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

class OidcConfig {
  OidcConfig({
    required this.issuer,
    required this.authorizationEndpoint,
    required this.tokenEndpoint,
    required this.userinfoEndpoint,
    required this.jwksUri,
    required this.backchannelLogoutEnabled,
    required this.pkceEnforced,
    required this.idTokenTtlSec,
    required this.accessTokenTtlSec,
    required this.refreshTokenTtlDays,
    required this.signingAlg,
    required this.supportedGrants,
    required this.supportedResponseTypes,
    required this.corsOrigins,
  });

  String issuer;
  String authorizationEndpoint;
  String tokenEndpoint;
  String userinfoEndpoint;
  String jwksUri;
  bool backchannelLogoutEnabled;
  bool pkceEnforced;
  int idTokenTtlSec;
  int accessTokenTtlSec;
  int refreshTokenTtlDays;
  String signingAlg;
  List<String> supportedGrants;
  List<String> supportedResponseTypes;
  List<String> corsOrigins;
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
    this.failedCount = 0,
    this.version = 1,
  });

  final String id;
  String? email;
  String displayName;
  String status;
  bool mfaEnrolled;
  bool hasPlatformRole;
  bool locked;
  int failedCount;
  int version;
}

class UserCredential {
  UserCredential({
    required this.id,
    required this.userId,
    required this.type,
    required this.label,
    required this.createdAt,
    required this.lastUsedAt,
    this.status = 'active',
  });

  final String id;
  final String userId;
  final String type;
  final String label;
  final String createdAt;
  String lastUsedAt;
  String status;
}

class UserMfaFactor {
  UserMfaFactor({
    required this.id,
    required this.userId,
    required this.factorType,
    required this.label,
    this.verified = true,
    this.isPrimary = false,
    this.status = 'active',
  });

  final String id;
  final String userId;
  final String factorType;
  final String label;
  bool verified;
  bool isPrimary;
  String status;
}

class TenantMembership {
  TenantMembership({
    required this.id,
    required this.userId,
    required this.applicationId,
    required this.tenantId,
    required this.source,
    this.isDefault = false,
    this.status = 'active',
  });

  final String id;
  final String userId;
  final String applicationId;
  final String tenantId;
  final String source;
  bool isDefault;
  String status;
}

class PlatformOperatorRole {
  PlatformOperatorRole({
    required this.userId,
    required this.roleCode,
    required this.reason,
    required this.expiresAt,
  });

  final String userId;
  final String roleCode;
  final String reason;
  final String expiresAt;
}

class AuthSessionRecord {
  AuthSessionRecord({
    required this.sessionId,
    required this.userId,
    required this.userName,
    required this.applicationId,
    this.tenantId,
    required this.clientId,
    required this.deviceName,
    required this.ipAddress,
    required this.oidcSessionUid,
    required this.amr,
    this.revoked = false,
  });

  final String sessionId;
  final String userId;
  final String userName;
  final String applicationId;
  final String? tenantId;
  final String clientId;
  final String deviceName;
  final String ipAddress;
  final String oidcSessionUid;
  final List<String> amr;
  bool revoked;
}

class LoginAttemptRecord {
  LoginAttemptRecord({
    required this.email,
    required this.method,
    required this.clientId,
    required this.succeeded,
    this.failureReason,
    required this.timestamp,
  });

  final String email;
  final String method;
  final String clientId;
  final bool succeeded;
  final String? failureReason;
  final String timestamp;
}

class EncryptionKeyEntry {
  EncryptionKeyEntry({
    required this.keyId,
    required this.keyRef,
    required this.algorithm,
    required this.status,
  });

  final String keyId;
  final String keyRef;
  final String algorithm;
  String status;
}

class SigningKeyEntry {
  SigningKeyEntry({
    required this.keyId,
    required this.alg,
    required this.privateRef,
    this.encryptionKeyId,
    required this.publicJwkPreview,
    required this.status,
  });

  final String keyId;
  final String alg;
  final String privateRef;
  String? encryptionKeyId;
  final String publicJwkPreview;
  String status;
}

class ReencryptionBacklogItem {
  const ReencryptionBacklogItem({
    required this.tableName,
    required this.encryptionKeyId,
    required this.keyStatus,
    required this.rowCount,
  });

  final String tableName;
  final String encryptionKeyId;
  final String keyStatus;
  final int rowCount;
}

class SecurityEventLog {
  const SecurityEventLog({
    required this.eventType,
    required this.userLabel,
    required this.details,
    required this.occurredAt,
  });

  final String eventType;
  final String userLabel;
  final String details;
  final String occurredAt;
}

class OutboxEventLog {
  OutboxEventLog({
    required this.eventType,
    required this.aggregateType,
    required this.version,
    required this.payload,
    this.published = false,
  });

  final String eventType;
  final String aggregateType;
  final int version;
  final String payload;
  bool published;
}

/* ---------- Visual Workflow Engine Models ---------- */
class WorkflowNode {
  WorkflowNode({
    required this.id,
    required this.type,
    required this.label,
    required this.subtitle,
    required this.x,
    required this.y,
    this.field = '',
    this.op = 'eq',
    this.compareValue = '',
  });

  final String id;
  final String type;
  String label;
  String subtitle;
  double x;
  double y;
  String field;
  String op;
  String compareValue;

  Map<String, dynamic> toJson() => {
        'id': id,
        'type': type,
        'label': label,
        'subtitle': subtitle,
        'x': x.round(),
        'y': y.round(),
        if (field.isNotEmpty) 'field': field,
        if (field.isNotEmpty) 'op': op,
        if (compareValue.isNotEmpty) 'compareValue': compareValue,
      };
}

class WorkflowEdge {
  WorkflowEdge({
    required this.id,
    required this.from,
    required this.to,
    this.port = 'next',
  });

  final String id;
  final String from;
  final String to;
  final String port;

  Map<String, dynamic> toJson() => {
        'id': id,
        'from': from,
        'to': to,
        'port': port,
      };
}

class AuthWorkflow {
  AuthWorkflow({
    required this.id,
    required this.name,
    required this.description,
    required this.entity,
    required this.event,
    this.priority = 10,
    this.enabled = true,
    List<WorkflowNode>? nodes,
    List<WorkflowEdge>? edges,
  })  : nodes = nodes ?? [],
        edges = edges ?? [];

  final String id;
  String name;
  String description;
  final String entity;
  final String event;
  int priority;
  bool enabled;
  final List<WorkflowNode> nodes;
  final List<WorkflowEdge> edges;

  Map<String, dynamic> toJson() => {
        'id': id,
        'name': name,
        'description': description,
        'entity': entity,
        'event': event,
        'priority': priority,
        'enabled': enabled,
        'nodes': nodes.map((n) => n.toJson()).toList(),
        'edges': edges.map((e) => e.toJson()).toList(),
      };
}

class WorkflowStepTrace {
  const WorkflowStepTrace({
    required this.nodeId,
    required this.nodeType,
    required this.label,
    required this.detail,
  });

  final String nodeId;
  final String nodeType;
  final String label;
  final String detail;
}

class WorkflowRunResult {
  const WorkflowRunResult({
    required this.workflowId,
    required this.workflowName,
    required this.blocked,
    required this.summary,
    required this.steps,
    required this.nodeStatuses,
    required this.edgeStatuses,
    required this.timestamp,
  });

  final String workflowId;
  final String workflowName;
  final bool blocked;
  final String summary;
  final List<WorkflowStepTrace> steps;
  final Map<String, String> nodeStatuses;
  final Map<String, String> edgeStatuses;
  final String timestamp;
}
