import 'package:equatable/equatable.dart';
import 'package:flutter/material.dart';
import '../models/auth_models.dart';

sealed class AuthEvent extends Equatable {
  const AuthEvent();

  @override
  List<Object?> get props => [];
}

class AuthThemeToggled extends AuthEvent {
  const AuthThemeToggled();
}

class AuthRouteChanged extends AuthEvent {
  const AuthRouteChanged(this.route);
  final String route;
  @override
  List<Object?> get props => [route];
}

class AuthActiveAppChanged extends AuthEvent {
  const AuthActiveAppChanged(this.appId);
  final String appId;
  @override
  List<Object?> get props => [appId];
}

class AuthDemoReset extends AuthEvent {
  const AuthDemoReset();
}

class AuthNoticeCleared extends AuthEvent {
  const AuthNoticeCleared();
}

/* Session Auth */
class AuthSignedIn extends AuthEvent {
  const AuthSignedIn({
    required this.displayName,
    required this.email,
    required this.role,
  });
  final String displayName;
  final String email;
  final String role;
  @override
  List<Object?> get props => [displayName, email, role];
}

class AuthSignedOut extends AuthEvent {
  const AuthSignedOut();
}

/* Applications */
class ApplicationCreated extends AuthEvent {
  const ApplicationCreated({
    required this.code,
    required this.name,
    required this.kind,
    this.baseDomain,
    this.description = '',
  });
  final String code;
  final String name;
  final ApplicationKind kind;
  final String? baseDomain;
  final String description;
  @override
  List<Object?> get props => [code, name, kind, baseDomain, description];
}

class ApplicationStatusChanged extends AuthEvent {
  const ApplicationStatusChanged(this.id, this.status);
  final String id;
  final String status;
  @override
  List<Object?> get props => [id, status];
}

/* Tenants & Policy */
class TenantCreated extends AuthEvent {
  const TenantCreated({
    required this.applicationId,
    required this.name,
    required this.code,
    required this.slug,
  });
  final String applicationId;
  final String name;
  final String code;
  final String slug;
  @override
  List<Object?> get props => [applicationId, name, code, slug];
}

class TenantStatusChanged extends AuthEvent {
  const TenantStatusChanged(this.id, this.status);
  final String id;
  final String status;
  @override
  List<Object?> get props => [id, status];
}

class TenantPolicyUpdated extends AuthEvent {
  const TenantPolicyUpdated(this.tenantId, this.policy);
  final String tenantId;
  final SecurityPolicy policy;
  @override
  List<Object?> get props => [tenantId, policy];
}

/* Domains */
class DomainAdded extends AuthEvent {
  const DomainAdded({
    required this.tenantId,
    required this.hostname,
    required this.domainType,
  });
  final String tenantId;
  final String hostname;
  final String domainType;
  @override
  List<Object?> get props => [tenantId, hostname, domainType];
}

class DomainVerified extends AuthEvent {
  const DomainVerified(this.id);
  final String id;
  @override
  List<Object?> get props => [id];
}

class DomainSetPrimary extends AuthEvent {
  const DomainSetPrimary(this.id);
  final String id;
  @override
  List<Object?> get props => [id];
}

/* SSO */
class SsoConnectionAdded extends AuthEvent {
  const SsoConnectionAdded({
    required this.tenantId,
    required this.displayName,
    required this.protocol,
    required this.issuer,
    required this.emailDomains,
  });
  final String tenantId;
  final String displayName;
  final String protocol;
  final String issuer;
  final List<String> emailDomains;
  @override
  List<Object?> get props => [tenantId, displayName, protocol, issuer, emailDomains];
}

class SsoConnectionToggled extends AuthEvent {
  const SsoConnectionToggled(this.id);
  final String id;
  @override
  List<Object?> get props => [id];
}

/* OAuth Clients & Resource APIs */
class ClientCreated extends AuthEvent {
  const ClientCreated({
    required this.clientId,
    required this.name,
    required this.applicationId,
    this.tenantId,
    required this.profile,
    required this.kind,
    required this.authMethod,
    required this.pkceRequired,
    required this.redirectUris,
    required this.grantTypes,
  });
  final String clientId;
  final String name;
  final String applicationId;
  final String? tenantId;
  final ClientProfile profile;
  final ClientKind kind;
  final String authMethod;
  final bool pkceRequired;
  final List<String> redirectUris;
  final List<String> grantTypes;
  @override
  List<Object?> get props => [clientId, name, applicationId, tenantId, profile, kind, authMethod, pkceRequired, redirectUris, grantTypes];
}

class ClientStatusChanged extends AuthEvent {
  const ClientStatusChanged(this.clientId, this.status);
  final String clientId;
  final String status;
  @override
  List<Object?> get props => [clientId, status];
}

class ClientSecretRotated extends AuthEvent {
  const ClientSecretRotated(this.clientId);
  final String clientId;
  @override
  List<Object?> get props => [clientId];
}

class ClientApiLinked extends AuthEvent {
  const ClientApiLinked(this.clientId, this.apiId);
  final String clientId;
  final String apiId;
  @override
  List<Object?> get props => [clientId, apiId];
}

class ApiCreated extends AuthEvent {
  const ApiCreated({
    required this.applicationId,
    required this.name,
    required this.identifier,
    required this.audience,
    required this.tokenFormat,
    required this.ttlSeconds,
    required this.scopes,
  });
  final String applicationId;
  final String name;
  final String identifier;
  final String audience;
  final String tokenFormat;
  final int ttlSeconds;
  final List<String> scopes;
  @override
  List<Object?> get props => [applicationId, name, identifier, audience, tokenFormat, ttlSeconds, scopes];
}

class ApiScopeAdded extends AuthEvent {
  const ApiScopeAdded(this.apiId, this.scopeCode);
  final String apiId;
  final String scopeCode;
  @override
  List<Object?> get props => [apiId, scopeCode];
}

/* OIDC Config */
class OidcConfigUpdated extends AuthEvent {
  const OidcConfigUpdated({
    this.backchannelLogoutEnabled,
    this.pkceEnforced,
    this.idTokenTtlSec,
    this.accessTokenTtlSec,
    this.refreshTokenTtlDays,
    this.signingAlg,
    this.supportedGrants,
  });
  final bool? backchannelLogoutEnabled;
  final bool? pkceEnforced;
  final int? idTokenTtlSec;
  final int? accessTokenTtlSec;
  final int? refreshTokenTtlDays;
  final String? signingAlg;
  final List<String>? supportedGrants;
  @override
  List<Object?> get props => [backchannelLogoutEnabled, pkceEnforced, idTokenTtlSec, accessTokenTtlSec, refreshTokenTtlDays, signingAlg, supportedGrants];
}

/* Users, Memberships, Credentials & MFA */
class UserCreated extends AuthEvent {
  const UserCreated({
    required this.displayName,
    required this.email,
    this.initialTenantId,
    this.enrollMfa = false,
  });
  final String displayName;
  final String email;
  final String? initialTenantId;
  final bool enrollMfa;
  @override
  List<Object?> get props => [displayName, email, initialTenantId, enrollMfa];
}

class UserUnlocked extends AuthEvent {
  const UserUnlocked(this.id);
  final String id;
  @override
  List<Object?> get props => [id];
}

class UserStatusChanged extends AuthEvent {
  const UserStatusChanged(this.id, this.status);
  final String id;
  final String status;
  @override
  List<Object?> get props => [id, status];
}

class UserErased extends AuthEvent {
  const UserErased(this.id);
  final String id;
  @override
  List<Object?> get props => [id];
}

class MembershipAdded extends AuthEvent {
  const MembershipAdded({
    required this.userId,
    required this.tenantId,
    this.isDefault = false,
  });
  final String userId;
  final String tenantId;
  final bool isDefault;
  @override
  List<Object?> get props => [userId, tenantId, isDefault];
}

class MembershipStatusChanged extends AuthEvent {
  const MembershipStatusChanged(this.id, this.status);
  final String id;
  final String status;
  @override
  List<Object?> get props => [id, status];
}

class MfaFactorEnrolled extends AuthEvent {
  const MfaFactorEnrolled({
    required this.userId,
    required this.factorType,
    required this.label,
  });
  final String userId;
  final String factorType;
  final String label;
  @override
  List<Object?> get props => [userId, factorType, label];
}

class MfaFactorVerified extends AuthEvent {
  const MfaFactorVerified(this.id);
  final String id;
  @override
  List<Object?> get props => [id];
}

class MfaFactorRevoked extends AuthEvent {
  const MfaFactorRevoked(this.id);
  final String id;
  @override
  List<Object?> get props => [id];
}

class CredentialRotated extends AuthEvent {
  const CredentialRotated(this.id);
  final String id;
  @override
  List<Object?> get props => [id];
}

/* Sign-In Gate & Sessions */
class SignInAttempted extends AuthEvent {
  const SignInAttempted({
    required this.userId,
    required this.appId,
    this.tenantId,
    required this.clientId,
    required this.method,
    required this.factorValid,
  });
  final String userId;
  final String appId;
  final String? tenantId;
  final String clientId;
  final String method;
  final bool factorValid;
  @override
  List<Object?> get props => [userId, appId, tenantId, clientId, method, factorValid];
}

class SessionRevoked extends AuthEvent {
  const SessionRevoked(this.sessionId);
  final String sessionId;
  @override
  List<Object?> get props => [sessionId];
}

/* Operators & RBAC */
class PlatformPolicyUpdated extends AuthEvent {
  const PlatformPolicyUpdated(this.policy);
  final SecurityPolicy policy;
  @override
  List<Object?> get props => [policy];
}

class OperatorRoleGranted extends AuthEvent {
  const OperatorRoleGranted({
    required this.userId,
    required this.roleCode,
    required this.reason,
  });
  final String userId;
  final String roleCode;
  final String reason;
  @override
  List<Object?> get props => [userId, roleCode, reason];
}

class OperatorRoleRevoked extends AuthEvent {
  const OperatorRoleRevoked(this.userId, this.roleCode);
  final String userId;
  final String roleCode;
  @override
  List<Object?> get props => [userId, roleCode];
}

/* Keys & Encryption */
class EncryptionKeyRotated extends AuthEvent {
  const EncryptionKeyRotated(this.keyId, this.keyRef);
  final String keyId;
  final String keyRef;
  @override
  List<Object?> get props => [keyId, keyRef];
}

class BacklogReencrypted extends AuthEvent {
  const BacklogReencrypted(this.oldKeyId);
  final String oldKeyId;
  @override
  List<Object?> get props => [oldKeyId];
}

class EncryptionKeyRetired extends AuthEvent {
  const EncryptionKeyRetired(this.keyId);
  final String keyId;
  @override
  List<Object?> get props => [keyId];
}

class SigningKeyAdded extends AuthEvent {
  const SigningKeyAdded(this.keyId, this.alg);
  final String keyId;
  final String alg;
  @override
  List<Object?> get props => [keyId, alg];
}

class SigningKeyActivated extends AuthEvent {
  const SigningKeyActivated(this.keyId);
  final String keyId;
  @override
  List<Object?> get props => [keyId];
}

class SigningKeyRetired extends AuthEvent {
  const SigningKeyRetired(this.keyId);
  final String keyId;
  @override
  List<Object?> get props => [keyId];
}

/* Outbox & CRM Sync */
class OutboxRelayRequested extends AuthEvent {
  const OutboxRelayRequested();
}

class CrmSyncSimulated extends AuthEvent {
  const CrmSyncSimulated({
    required this.messageId,
    required this.appCode,
    required this.code,
    required this.name,
    required this.slug,
  });
  final String messageId;
  final String appCode;
  final String code;
  final String name;
  final String slug;
  @override
  List<Object?> get props => [messageId, appCode, code, name, slug];
}

/* Workflows */
class WorkflowCreated extends AuthEvent {
  const WorkflowCreated({
    required this.name,
    required this.description,
    required this.entity,
    required this.eventName,
  });
  final String name;
  final String description;
  final String entity;
  final String eventName;
  @override
  List<Object?> get props => [name, description, entity, eventName];
}

class WorkflowDeleted extends AuthEvent {
  const WorkflowDeleted(this.id);
  final String id;
  @override
  List<Object?> get props => [id];
}

class WorkflowToggled extends AuthEvent {
  const WorkflowToggled(this.id, this.enabled);
  final String id;
  final bool enabled;
  @override
  List<Object?> get props => [id, enabled];
}

class WorkflowMetaUpdated extends AuthEvent {
  const WorkflowMetaUpdated(this.id, {this.name, this.description});
  final String id;
  final String? name;
  final String? description;
  @override
  List<Object?> get props => [id, name, description];
}

class WorkflowNodeAdded extends AuthEvent {
  const WorkflowNodeAdded(this.wfId, this.type, this.label);
  final String wfId;
  final String type;
  final String label;
  @override
  List<Object?> get props => [wfId, type, label];
}

class WorkflowNodeUpdated extends AuthEvent {
  const WorkflowNodeUpdated(
    this.wfId,
    this.nodeId, {
    this.label,
    this.subtitle,
    this.field,
    this.op,
    this.compareValue,
  });
  final String wfId;
  final String nodeId;
  final String? label;
  final String? subtitle;
  final String? field;
  final String? op;
  final String? compareValue;
  @override
  List<Object?> get props => [wfId, nodeId, label, subtitle, field, op, compareValue];
}

class WorkflowNodeMoved extends AuthEvent {
  const WorkflowNodeMoved(this.wfId, this.nodeId, this.dx, this.dy);
  final String wfId;
  final String nodeId;
  final double dx;
  final double dy;
  @override
  List<Object?> get props => [wfId, nodeId, dx, dy];
}

class WorkflowNodeDeleted extends AuthEvent {
  const WorkflowNodeDeleted(this.wfId, this.nodeId);
  final String wfId;
  final String nodeId;
  @override
  List<Object?> get props => [wfId, nodeId];
}

class WorkflowEdgeConnected extends AuthEvent {
  const WorkflowEdgeConnected(this.wfId, this.fromId, this.port, this.toId);
  final String wfId;
  final String fromId;
  final String port;
  final String toId;
  @override
  List<Object?> get props => [wfId, fromId, port, toId];
}

class WorkflowEdgeRemoved extends AuthEvent {
  const WorkflowEdgeRemoved(this.wfId, this.edgeId);
  final String wfId;
  final String edgeId;
  @override
  List<Object?> get props => [wfId, edgeId];
}

class WorkflowAutoLayoutRequested extends AuthEvent {
  const WorkflowAutoLayoutRequested(this.wfId);
  final String wfId;
  @override
  List<Object?> get props => [wfId];
}

class WorkflowSimulationExecuted extends AuthEvent {
  const WorkflowSimulationExecuted(this.wfId, this.payload);
  final String wfId;
  final Map<String, dynamic> payload;
  @override
  List<Object?> get props => [wfId, payload];
}

class AuthThemeSet extends AuthEvent {
  const AuthThemeSet(this.mode);
  final ThemeMode mode;
  @override
  List<Object?> get props => [mode];
}
