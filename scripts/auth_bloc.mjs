/* Keyline Auth Flutter — BLoC layer (events, state, seed data & AuthBloc). */
export function addAuthBloc(add) {
  add('lib/bloc/auth_event.dart', 'BLoC', 'dart', 'Sealed AuthEvent hierarchy for all 15 screens using Equatable', `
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
`);

  add('lib/bloc/auth_state.dart', 'BLoC', 'dart', 'Equatable AuthState holding the complete identity plane snapshot and feedback notices', `
import 'package:equatable/equatable.dart';
import 'package:flutter/material.dart';
import '../domain/auth_rules.dart';
import '../models/auth_models.dart';

class AuthState extends Equatable {
  const AuthState({
    required this.themeMode,
    required this.activeRoute,
    required this.activeAppId,
    required this.applications,
    required this.tenants,
    required this.domains,
    required this.ssoConnections,
    required this.tenantPolicies,
    required this.clients,
    required this.apis,
    required this.oidcConfig,
    required this.users,
    required this.credentials,
    required this.mfaFactors,
    required this.memberships,
    required this.operatorRoles,
    required this.sessions,
    required this.loginAttempts,
    required this.encryptionKeys,
    required this.signingKeys,
    required this.securityEvents,
    required this.outboxEvents,
    required this.workflows,
    required this.workflowRuns,
    required this.platformPolicy,
    this.isAuthenticated = false,
    this.signedInUser,
    this.signedInEmail,
    this.signedInRole,
    this.lastAccessDecision,
    this.lastWorkflowRun,
    this.lastSelectedWorkflowId,
    this.lastSelectedNodeId,
    this.noticeMessage,
    this.isErrorNotice = false,
    this.revision = 0,
  });

  final ThemeMode themeMode;
  final String activeRoute;
  final String activeAppId;
  final bool isAuthenticated;
  final String? signedInUser;
  final String? signedInEmail;
  final String? signedInRole;
  final List<AuthApplication> applications;
  final List<AuthTenant> tenants;
  final List<TenantDomain> domains;
  final List<TenantSsoConnection> ssoConnections;
  final Map<String, SecurityPolicy> tenantPolicies;
  final List<OAuthClient> clients;
  final List<ResourceApi> apis;
  final OidcConfig oidcConfig;
  final List<AuthUser> users;
  final List<UserCredential> credentials;
  final List<UserMfaFactor> mfaFactors;
  final List<TenantMembership> memberships;
  final List<PlatformOperatorRole> operatorRoles;
  final List<AuthSessionRecord> sessions;
  final List<LoginAttemptRecord> loginAttempts;
  final List<EncryptionKeyEntry> encryptionKeys;
  final List<SigningKeyEntry> signingKeys;
  final List<SecurityEventLog> securityEvents;
  final List<OutboxEventLog> outboxEvents;
  final List<AuthWorkflow> workflows;
  final List<WorkflowRunResult> workflowRuns;
  final SecurityPolicy platformPolicy;
  final AccessDecision? lastAccessDecision;
  final WorkflowRunResult? lastWorkflowRun;
  final String? lastSelectedWorkflowId;
  final String? lastSelectedNodeId;
  final String? noticeMessage;
  final bool isErrorNotice;
  final int revision;

  AuthApplication get activeApp =>
      applications.firstWhere((a) => a.id == activeAppId, orElse: () => applications.first);

  SecurityPolicy policyForTenant(String tenantId) =>
      tenantPolicies[tenantId] ??
      const SecurityPolicy(
        mfaRequired: false,
        passwordMinLength: 10,
        passwordHistoryCount: 5,
        lockoutThreshold: 5,
        lockoutMinutes: 15,
      );

  String apiLabel(String apiId) =>
      apis.firstWhere((a) => a.id == apiId, orElse: () => apis.first).name;

  List<ReencryptionBacklogItem> get reencryptionBacklog => AuthRules.computeReencryptionBacklog(
        keys: encryptionKeys,
        ssoConnections: ssoConnections,
        clients: clients,
        signingKeys: signingKeys,
      );

  AuthState copyWith({
    ThemeMode? themeMode,
    String? activeRoute,
    String? activeAppId,
    bool? isAuthenticated,
    String? signedInUser,
    String? signedInEmail,
    String? signedInRole,
    bool clearSignedIn = false,
    List<AuthApplication>? applications,
    List<AuthTenant>? tenants,
    List<TenantDomain>? domains,
    List<TenantSsoConnection>? ssoConnections,
    Map<String, SecurityPolicy>? tenantPolicies,
    List<OAuthClient>? clients,
    List<ResourceApi>? apis,
    OidcConfig? oidcConfig,
    List<AuthUser>? users,
    List<UserCredential>? credentials,
    List<UserMfaFactor>? mfaFactors,
    List<TenantMembership>? memberships,
    List<PlatformOperatorRole>? operatorRoles,
    List<AuthSessionRecord>? sessions,
    List<LoginAttemptRecord>? loginAttempts,
    List<EncryptionKeyEntry>? encryptionKeys,
    List<SigningKeyEntry>? signingKeys,
    List<SecurityEventLog>? securityEvents,
    List<OutboxEventLog>? outboxEvents,
    List<AuthWorkflow>? workflows,
    List<WorkflowRunResult>? workflowRuns,
    SecurityPolicy? platformPolicy,
    AccessDecision? lastAccessDecision,
    WorkflowRunResult? lastWorkflowRun,
    bool clearLastWorkflowRun = false,
    String? lastSelectedWorkflowId,
    String? lastSelectedNodeId,
    String? noticeMessage,
    bool clearNotice = false,
    bool isErrorNotice = false,
  }) {
    return AuthState(
      themeMode: themeMode ?? this.themeMode,
      activeRoute: activeRoute ?? this.activeRoute,
      activeAppId: activeAppId ?? this.activeAppId,
      isAuthenticated: isAuthenticated ?? this.isAuthenticated,
      signedInUser: clearSignedIn ? null : (signedInUser ?? this.signedInUser),
      signedInEmail: clearSignedIn ? null : (signedInEmail ?? this.signedInEmail),
      signedInRole: clearSignedIn ? null : (signedInRole ?? this.signedInRole),
      applications: applications ?? this.applications,
      tenants: tenants ?? this.tenants,
      domains: domains ?? this.domains,
      ssoConnections: ssoConnections ?? this.ssoConnections,
      tenantPolicies: tenantPolicies ?? this.tenantPolicies,
      clients: clients ?? this.clients,
      apis: apis ?? this.apis,
      oidcConfig: oidcConfig ?? this.oidcConfig,
      users: users ?? this.users,
      credentials: credentials ?? this.credentials,
      mfaFactors: mfaFactors ?? this.mfaFactors,
      memberships: memberships ?? this.memberships,
      operatorRoles: operatorRoles ?? this.operatorRoles,
      sessions: sessions ?? this.sessions,
      loginAttempts: loginAttempts ?? this.loginAttempts,
      encryptionKeys: encryptionKeys ?? this.encryptionKeys,
      signingKeys: signingKeys ?? this.signingKeys,
      securityEvents: securityEvents ?? this.securityEvents,
      outboxEvents: outboxEvents ?? this.outboxEvents,
      workflows: workflows ?? this.workflows,
      workflowRuns: workflowRuns ?? this.workflowRuns,
      platformPolicy: platformPolicy ?? this.platformPolicy,
      lastAccessDecision: lastAccessDecision ?? this.lastAccessDecision,
      lastWorkflowRun: clearLastWorkflowRun ? null : (lastWorkflowRun ?? this.lastWorkflowRun),
      lastSelectedWorkflowId: lastSelectedWorkflowId ?? this.lastSelectedWorkflowId,
      lastSelectedNodeId: lastSelectedNodeId ?? this.lastSelectedNodeId,
      noticeMessage: clearNotice ? null : noticeMessage,
      isErrorNotice: clearNotice ? false : isErrorNotice,
      revision: revision + 1,
    );
  }

  @override
  List<Object?> get props => [
        themeMode,
        activeRoute,
        activeAppId,
        isAuthenticated,
        signedInUser,
        signedInEmail,
        signedInRole,
        lastAccessDecision,
        lastWorkflowRun,
        lastSelectedWorkflowId,
        lastSelectedNodeId,
        noticeMessage,
        isErrorNotice,
        revision,
      ];
}
`);

  add('lib/bloc/auth_seed.dart', 'BLoC', 'dart', 'Initial seeded auth_schema v4 identity plane and 4 visual policy workflows', `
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
`);

  add('lib/bloc/auth_bloc.dart', 'BLoC', 'dart', 'AuthBloc managing all Keyline Auth domain events, guards, audit logs, and workflow execution', `
import 'package:bloc/bloc.dart';
import 'package:flutter/material.dart';
import '../domain/auth_rules.dart';
import '../models/auth_models.dart';
import 'auth_event.dart';
import 'auth_seed.dart';
import 'auth_state.dart';

class AuthBloc extends Bloc<AuthEvent, AuthState> {
  AuthBloc({AuthState? initialState}) : super(initialState ?? AuthSeed.initial()) {
    on<AuthThemeToggled>(_onThemeToggled);
    on<AuthThemeSet>((e, emit) => emit(state.copyWith(themeMode: e.mode, clearNotice: true)));
    on<AuthRouteChanged>((e, emit) => emit(state.copyWith(activeRoute: e.route, clearNotice: true)));
    on<AuthActiveAppChanged>((e, emit) => emit(state.copyWith(activeAppId: e.appId, clearNotice: true)));
    on<AuthDemoReset>(_onDemoReset);
    on<AuthNoticeCleared>((e, emit) => emit(state.copyWith(clearNotice: true)));
    on<AuthSignedIn>((e, emit) => emit(state.copyWith(
          isAuthenticated: true,
          signedInUser: e.displayName,
          signedInEmail: e.email,
          signedInRole: e.role,
          activeRoute: '/overview',
          noticeMessage: 'Welcome back, \${e.displayName}.',
        )));
    on<AuthSignedOut>((e, emit) => emit(state.copyWith(
          isAuthenticated: false,
          clearSignedIn: true,
          activeRoute: '/overview',
          clearNotice: true,
        )));

    on<ApplicationCreated>(_onApplicationCreated);
    on<ApplicationStatusChanged>(_onApplicationStatusChanged);

    on<TenantCreated>(_onTenantCreated);
    on<TenantStatusChanged>(_onTenantStatusChanged);
    on<TenantPolicyUpdated>(_onTenantPolicyUpdated);

    on<DomainAdded>(_onDomainAdded);
    on<DomainVerified>(_onDomainVerified);
    on<DomainSetPrimary>(_onDomainSetPrimary);

    on<SsoConnectionAdded>(_onSsoAdded);
    on<SsoConnectionToggled>(_onSsoToggled);

    on<ClientCreated>(_onClientCreated);
    on<ClientStatusChanged>(_onClientStatusChanged);
    on<ClientSecretRotated>(_onClientSecretRotated);
    on<ClientApiLinked>(_onClientApiLinked);

    on<ApiCreated>(_onApiCreated);
    on<ApiScopeAdded>(_onApiScopeAdded);

    on<OidcConfigUpdated>(_onOidcConfigUpdated);

    on<UserCreated>(_onUserCreated);
    on<UserUnlocked>(_onUserUnlocked);
    on<UserStatusChanged>(_onUserStatusChanged);
    on<UserErased>(_onUserErased);

    on<MembershipAdded>(_onMembershipAdded);
    on<MembershipStatusChanged>(_onMembershipStatusChanged);

    on<MfaFactorEnrolled>(_onMfaEnrolled);
    on<MfaFactorVerified>(_onMfaVerified);
    on<MfaFactorRevoked>(_onMfaRevoked);
    on<CredentialRotated>(_onCredentialRotated);

    on<SignInAttempted>(_onSignInAttempted);
    on<SessionRevoked>(_onSessionRevoked);

    on<PlatformPolicyUpdated>(_onPlatformPolicyUpdated);
    on<OperatorRoleGranted>(_onOperatorGranted);
    on<OperatorRoleRevoked>(_onOperatorRevoked);

    on<EncryptionKeyRotated>(_onEncryptionKeyRotated);
    on<BacklogReencrypted>(_onBacklogReencrypted);
    on<EncryptionKeyRetired>(_onEncryptionKeyRetired);
    on<SigningKeyAdded>(_onSigningKeyAdded);
    on<SigningKeyActivated>(_onSigningKeyActivated);
    on<SigningKeyRetired>(_onSigningKeyRetired);

    on<OutboxRelayRequested>(_onOutboxRelay);
    on<CrmSyncSimulated>(_onCrmSync);

    on<WorkflowCreated>(_onWorkflowCreated);
    on<WorkflowDeleted>(_onWorkflowDeleted);
    on<WorkflowToggled>(_onWorkflowToggled);
    on<WorkflowMetaUpdated>(_onWorkflowMetaUpdated);
    on<WorkflowNodeAdded>(_onWorkflowNodeAdded);
    on<WorkflowNodeUpdated>(_onWorkflowNodeUpdated);
    on<WorkflowNodeMoved>(_onWorkflowNodeMoved);
    on<WorkflowNodeDeleted>(_onWorkflowNodeDeleted);
    on<WorkflowEdgeConnected>(_onWorkflowEdgeConnected);
    on<WorkflowEdgeRemoved>(_onWorkflowEdgeRemoved);
    on<WorkflowAutoLayoutRequested>(_onWorkflowAutoLayout);
    on<WorkflowSimulationExecuted>(_onWorkflowSimulate);
  }

  int _seq = 200;
  String _nextId(String prefix) => '\$prefix-\${_seq++}';
  String _stamp() {
    final now = DateTime.now();
    return '\${now.hour.toString().padLeft(2, "0")}:\${now.minute.toString().padLeft(2, "0")}:\${now.second.toString().padLeft(2, "0")}';
  }

  List<SecurityEventLog> _appendEvent(List<SecurityEventLog> current, String type, String user, String details) => [
        SecurityEventLog(eventType: type, userLabel: user, details: details, occurredAt: _stamp()),
        ...current,
      ];

  void _onThemeToggled(AuthThemeToggled e, Emitter<AuthState> emit) {
    final next = state.themeMode == ThemeMode.dark ? ThemeMode.light : ThemeMode.dark;
    emit(state.copyWith(themeMode: next, clearNotice: true));
  }

  void _onDemoReset(AuthDemoReset e, Emitter<AuthState> emit) {
    final fresh = AuthSeed.initial();
    emit(fresh.copyWith(noticeMessage: 'Auth server demo data restored.'));
  }

  /* Applications */
  void _onApplicationCreated(ApplicationCreated e, Emitter<AuthState> emit) {
    final app = AuthApplication(
      id: _nextId('app'),
      code: e.code,
      name: e.name,
      kind: e.kind,
      baseDomain: e.baseDomain,
      description: e.description,
    );
    emit(state.copyWith(
      applications: [...state.applications, app],
      securityEvents: _appendEvent(state.securityEvents, 'app_created', 'Operator', 'Created \${e.kind.name} app \${e.name} (\${e.code})'),
      noticeMessage: 'Created application \${e.name}.',
    ));
  }

  void _onApplicationStatusChanged(ApplicationStatusChanged e, Emitter<AuthState> emit) {
    final apps = List<AuthApplication>.of(state.applications);
    final a = apps.firstWhere((x) => x.id == e.id);
    a.status = e.status;
    emit(state.copyWith(
      applications: apps,
      securityEvents: _appendEvent(state.securityEvents, 'app_status', 'Operator', '\${a.name} set to \${e.status}'),
      noticeMessage: '\${a.name} marked \${e.status}.',
    ));
  }

  /* Tenants & Policy */
  void _onTenantCreated(TenantCreated e, Emitter<AuthState> emit) {
    final app = state.applications.firstWhere((a) => a.id == e.applicationId);
    if (app.kind == ApplicationKind.platform) {
      emit(state.copyWith(
        noticeMessage: 'Trigger trg_tenants_require_tenant_app rejected: cannot create tenants under a platform application.',
        isErrorNotice: true,
      ));
      return;
    }
    final t = AuthTenant(id: _nextId('ten'), applicationId: e.applicationId, code: e.code, name: e.name, slug: e.slug);
    final nextPolicies = Map<String, SecurityPolicy>.of(state.tenantPolicies);
    nextPolicies[t.id] = const SecurityPolicy(mfaRequired: false, passwordMinLength: 12, passwordHistoryCount: 5, lockoutThreshold: 5, lockoutMinutes: 15);
    emit(state.copyWith(
      tenants: [...state.tenants, t],
      tenantPolicies: nextPolicies,
      outboxEvents: [
        OutboxEventLog(eventType: 'tenant.created', aggregateType: 'tenant', version: 1, payload: '{"slug":"\${e.slug}"}'),
        ...state.outboxEvents,
      ],
      securityEvents: _appendEvent(state.securityEvents, 'tenant_created', 'Operator', 'Created tenant \${e.name} under \${app.name}'),
      noticeMessage: 'Created tenant \${e.name}.',
    ));
  }

  void _onTenantStatusChanged(TenantStatusChanged e, Emitter<AuthState> emit) {
    final tenants = List<AuthTenant>.of(state.tenants);
    final t = tenants.firstWhere((x) => x.id == e.id);
    t.status = e.status;
    t.sourceVersion++;
    final sessions = List<AuthSessionRecord>.of(state.sessions);
    if (e.status == 'suspended') {
      for (final s in sessions.where((s) => s.tenantId == e.id && !s.revoked)) {
        s.revoked = true;
      }
    }
    emit(state.copyWith(
      tenants: tenants,
      sessions: sessions,
      outboxEvents: [
        OutboxEventLog(eventType: 'tenant.updated', aggregateType: 'tenant', version: t.sourceVersion, payload: '{"slug":"\${t.slug}","status":"\${e.status}"}'),
        ...state.outboxEvents,
      ],
      securityEvents: _appendEvent(state.securityEvents, 'tenant_status', 'Operator', 'Tenant \${t.name} set to \${e.status}'),
      noticeMessage: 'Tenant \${t.name} marked \${e.status}.',
    ));
  }

  void _onTenantPolicyUpdated(TenantPolicyUpdated e, Emitter<AuthState> emit) {
    final nextPolicies = Map<String, SecurityPolicy>.of(state.tenantPolicies);
    nextPolicies[e.tenantId] = e.policy;
    emit(state.copyWith(
      tenantPolicies: nextPolicies,
      securityEvents: _appendEvent(state.securityEvents, 'policy_updated', 'Operator', 'Updated security policy for \${e.tenantId} (MFA=\${e.policy.mfaRequired})'),
      noticeMessage: 'Security policy saved.',
    ));
  }

  /* Domains */
  void _onDomainAdded(DomainAdded e, Emitter<AuthState> emit) {
    final t = state.tenants.firstWhere((x) => x.id == e.tenantId);
    final d = TenantDomain(
      id: _nextId('dom'),
      tenantId: e.tenantId,
      applicationId: t.applicationId,
      hostname: e.hostname,
      domainType: e.domainType,
      isVerified: e.domainType == 'platform',
    );
    emit(state.copyWith(
      domains: [...state.domains, d],
      securityEvents: _appendEvent(state.securityEvents, 'domain_added', 'Operator', 'Added \${e.hostname} to \${t.name}'),
      noticeMessage: 'Added domain \${e.hostname}.',
    ));
  }

  void _onDomainVerified(DomainVerified e, Emitter<AuthState> emit) {
    final domains = List<TenantDomain>.of(state.domains);
    final d = domains.firstWhere((x) => x.id == e.id);
    d.isVerified = true;
    emit(state.copyWith(
      domains: domains,
      securityEvents: _appendEvent(state.securityEvents, 'domain_verified', 'Operator', 'Verified DNS TXT for \${d.hostname}'),
      noticeMessage: 'Verified DNS TXT for \${d.hostname}.',
    ));
  }

  void _onDomainSetPrimary(DomainSetPrimary e, Emitter<AuthState> emit) {
    final domains = List<TenantDomain>.of(state.domains);
    final d = domains.firstWhere((x) => x.id == e.id);
    for (final other in domains.where((x) => x.tenantId == d.tenantId)) {
      other.isPrimary = other.id == e.id;
    }
    emit(state.copyWith(
      domains: domains,
      securityEvents: _appendEvent(state.securityEvents, 'domain_primary', 'Operator', 'Set \${d.hostname} as primary'),
      noticeMessage: '\${d.hostname} set as primary domain.',
    ));
  }

  /* SSO */
  void _onSsoAdded(SsoConnectionAdded e, Emitter<AuthState> emit) {
    final activeKey = state.encryptionKeys.firstWhere((k) => k.status == 'active', orElse: () => state.encryptionKeys.first).keyId;
    final sso = TenantSsoConnection(
      id: _nextId('sso'),
      tenantId: e.tenantId,
      providerCode: e.protocol,
      displayName: e.displayName,
      protocol: e.protocol,
      issuer: e.issuer,
      emailDomains: e.emailDomains,
      encryptionKeyId: activeKey,
    );
    emit(state.copyWith(
      ssoConnections: [...state.ssoConnections, sso],
      securityEvents: _appendEvent(state.securityEvents, 'sso_added', 'Operator', 'Added \${e.protocol} SSO \${e.displayName}'),
      noticeMessage: 'Added SSO connection \${e.displayName}.',
    ));
  }

  void _onSsoToggled(SsoConnectionToggled e, Emitter<AuthState> emit) {
    final list = List<TenantSsoConnection>.of(state.ssoConnections);
    final s = list.firstWhere((x) => x.id == e.id);
    s.enabled = !s.enabled;
    emit(state.copyWith(
      ssoConnections: list,
      securityEvents: _appendEvent(state.securityEvents, 'sso_toggled', 'Operator', '\${s.displayName} enabled=\${s.enabled}'),
      noticeMessage: '\${s.displayName} \${s.enabled ? "enabled" : "disabled"}.',
    ));
  }

  /* OAuth Clients & APIs */
  void _onClientCreated(ClientCreated e, Emitter<AuthState> emit) {
    final activeKey = e.kind == ClientKind.confidential
        ? state.encryptionKeys.firstWhere((k) => k.status == 'active', orElse: () => state.encryptionKeys.first).keyId
        : null;
    final cl = OAuthClient(
      clientId: e.clientId,
      applicationId: e.applicationId,
      tenantId: e.tenantId,
      name: e.name,
      profile: e.profile,
      kind: e.kind,
      authMethod: e.authMethod,
      pkceRequired: e.pkceRequired,
      redirectUris: e.redirectUris,
      grantTypes: e.grantTypes,
      encryptionKeyId: activeKey,
    );
    emit(state.copyWith(
      clients: [...state.clients, cl],
      securityEvents: _appendEvent(state.securityEvents, 'client_created', 'Operator', 'Registered \${e.profile.name} client \${e.clientId}'),
      noticeMessage: 'Created OAuth client \${e.clientId}.',
    ));
  }

  void _onClientStatusChanged(ClientStatusChanged e, Emitter<AuthState> emit) {
    final list = List<OAuthClient>.of(state.clients);
    final cl = list.firstWhere((x) => x.clientId == e.clientId);
    cl.status = e.status;
    emit(state.copyWith(
      clients: list,
      securityEvents: _appendEvent(state.securityEvents, 'client_status', 'Operator', 'Client \${e.clientId} set to \${e.status}'),
      noticeMessage: 'Client \${e.clientId} marked \${e.status}.',
    ));
  }

  void _onClientSecretRotated(ClientSecretRotated e, Emitter<AuthState> emit) {
    final secret = 'kl_sec_\${DateTime.now().millisecondsSinceEpoch % 999999}';
    emit(state.copyWith(
      securityEvents: _appendEvent(state.securityEvents, 'secret_rotated', 'Operator', 'Rotated secret for \${e.clientId}'),
      noticeMessage: 'Rotated secret for \${e.clientId}: \$secret (shown once)',
    ));
  }

  void _onClientApiLinked(ClientApiLinked e, Emitter<AuthState> emit) {
    final list = List<OAuthClient>.of(state.clients);
    final cl = list.firstWhere((x) => x.clientId == e.clientId);
    if (!cl.linkedApiIds.contains(e.apiId)) {
      cl.linkedApiIds.add(e.apiId);
      emit(state.copyWith(
        clients: list,
        securityEvents: _appendEvent(state.securityEvents, 'client_linked', 'Operator', 'Linked \${e.clientId} -> \${e.apiId}'),
        noticeMessage: 'Linked API to \${e.clientId}.',
      ));
    }
  }

  void _onApiCreated(ApiCreated e, Emitter<AuthState> emit) {
    final api = ResourceApi(
      id: _nextId('api'),
      applicationId: e.applicationId,
      name: e.name,
      identifier: e.identifier,
      audience: e.audience,
      ttlSeconds: e.ttlSeconds,
      tokenFormat: e.tokenFormat,
      scopes: List<String>.of(e.scopes),
    );
    emit(state.copyWith(
      apis: [...state.apis, api],
      securityEvents: _appendEvent(state.securityEvents, 'api_created', 'Operator', 'Registered resource API \${e.name}'),
      noticeMessage: 'Registered API \${e.name}.',
    ));
  }

  void _onApiScopeAdded(ApiScopeAdded e, Emitter<AuthState> emit) {
    final list = List<ResourceApi>.of(state.apis);
    final a = list.firstWhere((x) => x.id == e.apiId);
    if (!a.scopes.contains(e.scopeCode)) {
      a.scopes.add(e.scopeCode);
      emit(state.copyWith(
        apis: list,
        noticeMessage: 'Added scope \${e.scopeCode} to \${a.name}.',
      ));
    }
  }

  /* OIDC Config */
  void _onOidcConfigUpdated(OidcConfigUpdated e, Emitter<AuthState> emit) {
    final cfg = state.oidcConfig;
    if (e.backchannelLogoutEnabled != null) cfg.backchannelLogoutEnabled = e.backchannelLogoutEnabled!;
    if (e.pkceEnforced != null) cfg.pkceEnforced = e.pkceEnforced!;
    if (e.idTokenTtlSec != null) cfg.idTokenTtlSec = e.idTokenTtlSec!;
    if (e.accessTokenTtlSec != null) cfg.accessTokenTtlSec = e.accessTokenTtlSec!;
    if (e.refreshTokenTtlDays != null) cfg.refreshTokenTtlDays = e.refreshTokenTtlDays!;
    if (e.signingAlg != null) cfg.signingAlg = e.signingAlg!;
    if (e.supportedGrants != null) cfg.supportedGrants = List<String>.of(e.supportedGrants!);
    emit(state.copyWith(
      oidcConfig: cfg,
      securityEvents: _appendEvent(state.securityEvents, 'oidc_updated', 'Operator', 'Updated OIDC discovery defaults (alg=\${cfg.signingAlg})'),
    ));
  }

  /* Users, Memberships, Credentials & MFA */
  void _onUserCreated(UserCreated e, Emitter<AuthState> emit) {
    final u = AuthUser(id: _nextId('u'), displayName: e.displayName, email: e.email, mfaEnrolled: e.enrollMfa);
    final creds = [
      ...state.credentials,
      UserCredential(id: _nextId('cr'), userId: u.id, type: 'password', label: 'Argon2id Password', createdAt: 'Today', lastUsedAt: 'Never'),
    ];
    final factors = List<UserMfaFactor>.of(state.mfaFactors);
    if (e.enrollMfa) {
      factors.insert(0, UserMfaFactor(id: _nextId('mfa'), userId: u.id, factorType: 'totp', label: 'TOTP Authenticator', verified: true, isPrimary: true));
    }
    final mems = List<TenantMembership>.of(state.memberships);
    if (e.initialTenantId != null) {
      final t = state.tenants.firstWhere((x) => x.id == e.initialTenantId);
      mems.add(TenantMembership(id: _nextId('mem'), userId: u.id, applicationId: t.applicationId, tenantId: t.id, source: 'admin', isDefault: true));
    }
    emit(state.copyWith(
      users: [...state.users, u],
      credentials: creds,
      mfaFactors: factors,
      memberships: mems,
      securityEvents: _appendEvent(state.securityEvents, 'user_created', e.displayName, 'Created identity \${e.email}'),
      noticeMessage: 'Created user \${e.displayName}.',
    ));
  }

  void _onUserUnlocked(UserUnlocked e, Emitter<AuthState> emit) {
    final users = List<AuthUser>.of(state.users);
    final u = users.firstWhere((x) => x.id == e.id);
    u.locked = false;
    u.failedCount = 0;
    emit(state.copyWith(
      users: users,
      securityEvents: _appendEvent(state.securityEvents, 'user_unlocked', u.displayName, 'Cleared lockout counter'),
      noticeMessage: 'Unlocked \${u.displayName}.',
    ));
  }

  void _onUserStatusChanged(UserStatusChanged e, Emitter<AuthState> emit) {
    final users = List<AuthUser>.of(state.users);
    final u = users.firstWhere((x) => x.id == e.id);
    u.status = e.status;
    u.version++;
    emit(state.copyWith(
      users: users,
      securityEvents: _appendEvent(state.securityEvents, 'user_status', u.displayName, 'Status changed to \${e.status}'),
      noticeMessage: '\${u.displayName} marked \${e.status}.',
    ));
  }

  void _onUserErased(UserErased e, Emitter<AuthState> emit) {
    final users = List<AuthUser>.of(state.users);
    final u = users.firstWhere((x) => x.id == e.id);
    u.status = 'deleted';
    u.email = null;
    u.displayName = 'Erased User';
    u.version++;
    final sessions = List<AuthSessionRecord>.of(state.sessions);
    for (final s in sessions.where((s) => s.userId == e.id)) {
      s.revoked = true;
    }
    emit(state.copyWith(
      users: users,
      sessions: sessions,
      securityEvents: _appendEvent(state.securityEvents, 'user_erased', e.id, 'GDPR PII erasure completed'),
      noticeMessage: 'Erased PII and revoked sessions for user.',
    ));
  }

  void _onMembershipAdded(MembershipAdded e, Emitter<AuthState> emit) {
    final t = state.tenants.firstWhere((x) => x.id == e.tenantId);
    final mems = List<TenantMembership>.of(state.memberships);
    if (e.isDefault) {
      for (final m in mems.where((m) => m.userId == e.userId)) {
        m.isDefault = false;
      }
    }
    mems.add(TenantMembership(id: _nextId('mem'), userId: e.userId, applicationId: t.applicationId, tenantId: e.tenantId, source: 'admin', isDefault: e.isDefault));
    emit(state.copyWith(
      memberships: mems,
      securityEvents: _appendEvent(state.securityEvents, 'membership_added', e.userId, 'Assigned to \${t.name}'),
      noticeMessage: 'Assigned membership to \${t.name}.',
    ));
  }

  void _onMembershipStatusChanged(MembershipStatusChanged e, Emitter<AuthState> emit) {
    final mems = List<TenantMembership>.of(state.memberships);
    final m = mems.firstWhere((x) => x.id == e.id);
    m.status = e.status;
    emit(state.copyWith(memberships: mems));
  }

  void _onMfaEnrolled(MfaFactorEnrolled e, Emitter<AuthState> emit) {
    final users = List<AuthUser>.of(state.users);
    final u = users.firstWhere((x) => x.id == e.userId);
    final factors = List<UserMfaFactor>.of(state.mfaFactors);
    final hasPrimary = factors.any((f) => f.userId == e.userId && f.isPrimary && f.status == 'active');
    factors.insert(0, UserMfaFactor(id: _nextId('mfa'), userId: e.userId, factorType: e.factorType, label: e.label, verified: e.factorType != 'recovery_codes', isPrimary: !hasPrimary));
    final creds = List<UserCredential>.of(state.credentials);
    if (e.factorType == 'passkey') {
      creds.insert(0, UserCredential(id: _nextId('cr'), userId: e.userId, type: 'passkey', label: e.label, createdAt: 'Today', lastUsedAt: 'Just now'));
    }
    u.mfaEnrolled = true;
    emit(state.copyWith(
      users: users,
      mfaFactors: factors,
      credentials: creds,
      securityEvents: _appendEvent(state.securityEvents, 'mfa_enrolled', u.displayName, 'Enrolled \${e.factorType}: \${e.label}'),
      noticeMessage: 'Enrolled \${e.factorType} for \${u.displayName}.',
    ));
  }

  void _onMfaVerified(MfaFactorVerified e, Emitter<AuthState> emit) {
    final factors = List<UserMfaFactor>.of(state.mfaFactors);
    final f = factors.firstWhere((x) => x.id == e.id);
    f.verified = true;
    final users = List<AuthUser>.of(state.users);
    final u = users.firstWhere((x) => x.id == f.userId);
    u.mfaEnrolled = true;
    emit(state.copyWith(
      users: users,
      mfaFactors: factors,
      securityEvents: _appendEvent(state.securityEvents, 'mfa_verified', u.displayName, 'Verified \${f.label}'),
      noticeMessage: 'Verified \${f.label}.',
    ));
  }

  void _onMfaRevoked(MfaFactorRevoked e, Emitter<AuthState> emit) {
    final factors = List<UserMfaFactor>.of(state.mfaFactors);
    final f = factors.firstWhere((x) => x.id == e.id);
    f.status = 'revoked';
    final users = List<AuthUser>.of(state.users);
    final u = users.firstWhere((x) => x.id == f.userId);
    u.mfaEnrolled = factors.any((x) => x.userId == u.id && x.status == 'active' && x.verified);
    emit(state.copyWith(
      users: users,
      mfaFactors: factors,
      securityEvents: _appendEvent(state.securityEvents, 'mfa_revoked', u.displayName, 'Revoked \${f.label}'),
      noticeMessage: 'Revoked \${f.label}.',
    ));
  }

  void _onCredentialRotated(CredentialRotated e, Emitter<AuthState> emit) {
    final creds = List<UserCredential>.of(state.credentials);
    final cr = creds.firstWhere((x) => x.id == e.id);
    cr.lastUsedAt = 'Rotated \${_stamp()}';
    emit(state.copyWith(
      credentials: creds,
      securityEvents: _appendEvent(state.securityEvents, 'credential_rotated', cr.userId, 'Rotated \${cr.label}'),
      noticeMessage: 'Rotated credential \${cr.label}.',
    ));
  }

  /* Sign-In Gate & Sessions */
  void _onSignInAttempted(SignInAttempted e, Emitter<AuthState> emit) {
    final users = List<AuthUser>.of(state.users);
    final user = users.firstWhere((x) => x.id == e.userId);
    final app = state.applications.firstWhere((x) => x.id == e.appId);
    final tenant = e.tenantId == null ? null : state.tenants.firstWhere((x) => x.id == e.tenantId);
    final hasMem = tenant == null || state.memberships.any((m) => m.userId == e.userId && m.tenantId == tenant.id && m.status == 'active');
    final policies = <SecurityPolicy>[
      if (user.hasPlatformRole) state.platformPolicy,
      if (tenant != null) state.policyForTenant(tenant.id),
    ];
    final eff = AuthRules.computeEffectivePolicy(policies);

    if (!e.factorValid) {
      user.failedCount++;
      var events = state.securityEvents;
      if (user.failedCount >= eff.lockoutThreshold) {
        user.locked = true;
        events = _appendEvent(events, 'account_locked', user.displayName, 'Locked after \${user.failedCount} failures');
      }
      final decision = AccessDecision(allowed: false, code: 'invalid_credential', detail: 'Bad secret/factor (fails: \${user.failedCount}/\${eff.lockoutThreshold}).');
      emit(state.copyWith(
        users: users,
        securityEvents: events,
        loginAttempts: [
          LoginAttemptRecord(email: user.email ?? 'unknown', method: e.method, clientId: e.clientId, succeeded: false, failureReason: 'invalid_credential', timestamp: _stamp()),
          ...state.loginAttempts,
        ],
        lastAccessDecision: decision,
      ));
      return;
    }

    final d = AuthRules.evaluateAccess(user: user, app: app, tenant: tenant, hasActiveMembership: hasMem, effectivePolicy: eff);
    final sessions = List<AuthSessionRecord>.of(state.sessions);
    var events = state.securityEvents;
    if (d.allowed) {
      user.failedCount = 0;
      sessions.insert(0, AuthSessionRecord(sessionId: _nextId('sess'), userId: user.id, userName: user.displayName, applicationId: app.id, tenantId: tenant?.id, clientId: e.clientId, deviceName: 'Simulator Session', ipAddress: '127.0.0.1', oidcSessionUid: _nextId('sid'), amr: [e.method, if (user.mfaEnrolled) 'mfa']));
      events = _appendEvent(events, 'session_created', user.displayName, 'Signed in via \${e.clientId} (\${e.method})');
    } else {
      events = _appendEvent(events, 'signin_blocked', user.displayName, '\${d.code}: \${d.detail}');
    }
    emit(state.copyWith(
      users: users,
      sessions: sessions,
      securityEvents: events,
      loginAttempts: [
        LoginAttemptRecord(email: user.email ?? 'unknown', method: e.method, clientId: e.clientId, succeeded: d.allowed, failureReason: d.allowed ? null : d.code, timestamp: _stamp()),
        ...state.loginAttempts,
      ],
      lastAccessDecision: d,
    ));
  }

  void _onSessionRevoked(SessionRevoked e, Emitter<AuthState> emit) {
    final sessions = List<AuthSessionRecord>.of(state.sessions);
    final s = sessions.firstWhere((x) => x.sessionId == e.sessionId);
    s.revoked = true;
    emit(state.copyWith(
      sessions: sessions,
      securityEvents: _appendEvent(state.securityEvents, 'session_revoked', s.userName, 'Revoked \${e.sessionId} + linked OIDC tokens'),
      noticeMessage: 'Revoked session \${e.sessionId}.',
    ));
  }

  /* Operators & RBAC */
  void _onPlatformPolicyUpdated(PlatformPolicyUpdated e, Emitter<AuthState> emit) {
    emit(state.copyWith(
      platformPolicy: e.policy,
      securityEvents: _appendEvent(state.securityEvents, 'platform_policy_updated', 'Operator', 'Updated singleton platform policy'),
    ));
  }

  void _onOperatorGranted(OperatorRoleGranted e, Emitter<AuthState> emit) {
    final roles = [...state.operatorRoles, PlatformOperatorRole(userId: e.userId, roleCode: e.roleCode, reason: e.reason, expiresAt: '2028-01-01')];
    final users = List<AuthUser>.of(state.users);
    final u = users.firstWhere((x) => x.id == e.userId);
    u.hasPlatformRole = true;
    emit(state.copyWith(
      operatorRoles: roles,
      users: users,
      securityEvents: _appendEvent(state.securityEvents, 'operator_granted', u.displayName, 'Granted \${e.roleCode}'),
      noticeMessage: 'Granted \${e.roleCode} to \${u.displayName}.',
    ));
  }

  void _onOperatorRevoked(OperatorRoleRevoked e, Emitter<AuthState> emit) {
    final supers = state.operatorRoles.where((r) => r.roleCode == 'platform_super_admin').length;
    if (e.roleCode == 'platform_super_admin' && supers <= 1) {
      emit(state.copyWith(
        noticeMessage: 'Guard blocked: cannot revoke the last platform_super_admin.',
        isErrorNotice: true,
      ));
      return;
    }
    final roles = List<PlatformOperatorRole>.of(state.operatorRoles)
      ..removeWhere((r) => r.userId == e.userId && r.roleCode == e.roleCode);
    final users = List<AuthUser>.of(state.users);
    final u = users.firstWhere((x) => x.id == e.userId);
    u.hasPlatformRole = roles.any((r) => r.userId == e.userId);
    emit(state.copyWith(
      operatorRoles: roles,
      users: users,
      securityEvents: _appendEvent(state.securityEvents, 'operator_revoked', u.displayName, 'Revoked \${e.roleCode}'),
      noticeMessage: 'Revoked \${e.roleCode} from \${u.displayName}.',
    ));
  }

  /* Keys & Encryption */
  void _onEncryptionKeyRotated(EncryptionKeyRotated e, Emitter<AuthState> emit) {
    final keys = List<EncryptionKeyEntry>.of(state.encryptionKeys);
    for (final k in keys) {
      if (k.status == 'active') k.status = 'decrypt_only';
    }
    keys.insert(0, EncryptionKeyEntry(keyId: e.keyId, keyRef: e.keyRef, algorithm: 'AES-256-GCM', status: 'active'));
    emit(state.copyWith(
      encryptionKeys: keys,
      securityEvents: _appendEvent(state.securityEvents, 'key_rotated', 'Operator', 'Activated AES-256-GCM key \${e.keyId}'),
      noticeMessage: 'Rotated encryption key to \${e.keyId}.',
    ));
  }

  void _onBacklogReencrypted(BacklogReencrypted e, Emitter<AuthState> emit) {
    final activeKey = state.encryptionKeys.firstWhere((k) => k.status == 'active').keyId;
    var count = 0;
    final ssos = List<TenantSsoConnection>.of(state.ssoConnections);
    for (final s in ssos.where((x) => x.encryptionKeyId == e.oldKeyId)) {
      s.encryptionKeyId = activeKey;
      count++;
    }
    final clients = List<OAuthClient>.of(state.clients);
    for (final cl in clients.where((x) => x.encryptionKeyId == e.oldKeyId)) {
      cl.encryptionKeyId = activeKey;
      count++;
    }
    final sks = List<SigningKeyEntry>.of(state.signingKeys);
    for (final sk in sks.where((x) => x.encryptionKeyId == e.oldKeyId)) {
      sk.encryptionKeyId = activeKey;
      count++;
    }
    emit(state.copyWith(
      ssoConnections: ssos,
      clients: clients,
      signingKeys: sks,
      securityEvents: _appendEvent(state.securityEvents, 'reencrypted', 'Operator', 'Moved \$count rows from \${e.oldKeyId} -> \$activeKey'),
      noticeMessage: 'Re-encrypted \$count rows to active key \$activeKey.',
    ));
  }

  void _onEncryptionKeyRetired(EncryptionKeyRetired e, Emitter<AuthState> emit) {
    final rows = state.reencryptionBacklog.where((b) => b.encryptionKeyId == e.keyId).fold<int>(0, (s, b) => s + b.rowCount);
    if (rows > 0) {
      emit(state.copyWith(
        noticeMessage: 'Blocked: \$rows rows still encrypted under \${e.keyId}. Re-encrypt backlog first.',
        isErrorNotice: true,
      ));
      return;
    }
    final keys = List<EncryptionKeyEntry>.of(state.encryptionKeys);
    keys.firstWhere((x) => x.keyId == e.keyId).status = 'retired';
    emit(state.copyWith(
      encryptionKeys: keys,
      securityEvents: _appendEvent(state.securityEvents, 'key_retired', 'Operator', 'Retired encryption key \${e.keyId}'),
      noticeMessage: 'Retired encryption key \${e.keyId}.',
    ));
  }

  void _onSigningKeyAdded(SigningKeyAdded e, Emitter<AuthState> emit) {
    final activeEnc = state.encryptionKeys.firstWhere((k) => k.status == 'active', orElse: () => state.encryptionKeys.first).keyId;
    final sk = SigningKeyEntry(
      keyId: e.keyId,
      alg: e.alg,
      privateRef: 'vault://keys/\${e.keyId}',
      encryptionKeyId: activeEnc,
      publicJwkPreview: '{"kid":"\${e.keyId}","alg":"\${e.alg}","use":"sig"}',
      status: 'next',
    );
    emit(state.copyWith(
      signingKeys: [sk, ...state.signingKeys],
      securityEvents: _appendEvent(state.securityEvents, 'jwks_staged', 'Operator', 'Staged signing key \${e.keyId} (\${e.alg})'),
      noticeMessage: 'Staged signing key \${e.keyId}.',
    ));
  }

  void _onSigningKeyActivated(SigningKeyActivated e, Emitter<AuthState> emit) {
    final sks = List<SigningKeyEntry>.of(state.signingKeys);
    for (final sk in sks) {
      if (sk.status == 'active') sk.status = 'retiring';
      if (sk.keyId == e.keyId) sk.status = 'active';
    }
    emit(state.copyWith(
      signingKeys: sks,
      securityEvents: _appendEvent(state.securityEvents, 'jwks_activated', 'Operator', 'Promoted \${e.keyId} to active signer'),
      noticeMessage: 'Promoted \${e.keyId} active.',
    ));
  }

  void _onSigningKeyRetired(SigningKeyRetired e, Emitter<AuthState> emit) {
    final sks = List<SigningKeyEntry>.of(state.signingKeys);
    sks.firstWhere((x) => x.keyId == e.keyId).status = 'retired';
    emit(state.copyWith(
      signingKeys: sks,
      securityEvents: _appendEvent(state.securityEvents, 'jwks_retired', 'Operator', 'Retired signing key \${e.keyId}'),
      noticeMessage: 'Retired signing key \${e.keyId}.',
    ));
  }

  /* Outbox & CRM Sync */
  void _onOutboxRelay(OutboxRelayRequested e, Emitter<AuthState> emit) {
    final outbox = List<OutboxEventLog>.of(state.outboxEvents);
    var count = 0;
    for (final o in outbox.where((x) => !x.published)) {
      o.published = true;
      count++;
    }
    emit(state.copyWith(
      outboxEvents: outbox,
      securityEvents: _appendEvent(state.securityEvents, 'outbox_relayed', 'System', 'Published \$count pending outbox events'),
      noticeMessage: 'Relayed \$count pending outbox events.',
    ));
  }

  void _onCrmSync(CrmSyncSimulated e, Emitter<AuthState> emit) {
    final app = state.applications.firstWhere((a) => a.code == e.appCode, orElse: () => state.applications.first);
    final t = AuthTenant(id: _nextId('ten'), applicationId: app.id, code: e.code, name: e.name, slug: e.slug, crmTenantId: e.messageId);
    emit(state.copyWith(
      tenants: [...state.tenants, t],
      outboxEvents: [
        OutboxEventLog(eventType: 'crm.tenant_synced', aggregateType: 'tenant', version: 1, payload: '{"msg":"\${e.messageId}","slug":"\${e.slug}"}'),
        ...state.outboxEvents,
      ],
      securityEvents: _appendEvent(state.securityEvents, 'crm_sync', 'CRM Relay', 'Synced tenant \${e.name} (\${e.messageId})'),
      noticeMessage: 'Simulated CRM tenant upsert & outbox event.',
    ));
  }

  /* Workflows */
  void _onWorkflowCreated(WorkflowCreated e, Emitter<AuthState> emit) {
    final triggerId = _nextId('nd');
    final wf = AuthWorkflow(
      id: _nextId('wf'),
      name: e.name,
      description: e.description,
      entity: e.entity,
      event: e.eventName,
      nodes: [
        WorkflowNode(id: triggerId, type: 'trigger', label: 'On \${e.eventName}', subtitle: '\${e.entity}.\${e.eventName}', x: 46, y: 150),
      ],
    );
    emit(state.copyWith(
      workflows: [wf, ...state.workflows],
      lastSelectedWorkflowId: wf.id,
      lastSelectedNodeId: triggerId,
      clearLastWorkflowRun: true,
      securityEvents: _appendEvent(state.securityEvents, 'workflow_created', 'Operator', 'Created workflow \${e.name}'),
      noticeMessage: 'Created workflow \${e.name}.',
    ));
  }

  void _onWorkflowDeleted(WorkflowDeleted e, Emitter<AuthState> emit) {
    final next = List<AuthWorkflow>.of(state.workflows)..removeWhere((w) => w.id == e.id);
    emit(state.copyWith(
      workflows: next,
      lastSelectedWorkflowId: next.isNotEmpty ? next.first.id : '',
      lastSelectedNodeId: next.isNotEmpty && next.first.nodes.isNotEmpty ? next.first.nodes.first.id : '',
      clearLastWorkflowRun: true,
      noticeMessage: 'Deleted workflow.',
    ));
  }

  void _onWorkflowToggled(WorkflowToggled e, Emitter<AuthState> emit) {
    final list = List<AuthWorkflow>.of(state.workflows);
    list.firstWhere((w) => w.id == e.id).enabled = e.enabled;
    emit(state.copyWith(workflows: list));
  }

  void _onWorkflowMetaUpdated(WorkflowMetaUpdated e, Emitter<AuthState> emit) {
    final list = List<AuthWorkflow>.of(state.workflows);
    final wf = list.firstWhere((w) => w.id == e.id);
    if (e.name != null) wf.name = e.name!;
    if (e.description != null) wf.description = e.description!;
    emit(state.copyWith(workflows: list));
  }

  void _onWorkflowNodeAdded(WorkflowNodeAdded e, Emitter<AuthState> emit) {
    final list = List<AuthWorkflow>.of(state.workflows);
    final wf = list.firstWhere((w) => w.id == e.wfId);
    final idx = wf.nodes.length;
    final node = WorkflowNode(
      id: _nextId('nd'),
      type: e.type,
      label: e.label,
      subtitle: e.type == 'condition' ? 'status == active' : 'Configure step',
      x: 120.0 + (idx % 4) * 230.0,
      y: 70.0 + ((idx ~/ 4) * 120.0),
      field: e.type == 'condition' ? 'status' : '',
      op: 'eq',
      compareValue: e.type == 'condition' ? 'active' : '',
    );
    wf.nodes.add(node);
    emit(state.copyWith(workflows: list, lastSelectedNodeId: node.id));
  }

  void _onWorkflowNodeUpdated(WorkflowNodeUpdated e, Emitter<AuthState> emit) {
    final list = List<AuthWorkflow>.of(state.workflows);
    final wf = list.firstWhere((w) => w.id == e.wfId);
    final n = wf.nodes.firstWhere((x) => x.id == e.nodeId);
    if (e.label != null) n.label = e.label!;
    if (e.subtitle != null) n.subtitle = e.subtitle!;
    if (e.field != null) n.field = e.field!;
    if (e.op != null) n.op = e.op!;
    if (e.compareValue != null) n.compareValue = e.compareValue!;
    emit(state.copyWith(workflows: list));
  }

  void _onWorkflowNodeMoved(WorkflowNodeMoved e, Emitter<AuthState> emit) {
    final list = List<AuthWorkflow>.of(state.workflows);
    final wf = list.firstWhere((w) => w.id == e.wfId);
    final n = wf.nodes.firstWhere((x) => x.id == e.nodeId);
    n.x = (n.x + e.dx).clamp(16, 1800).toDouble();
    n.y = (n.y + e.dy).clamp(16, 900).toDouble();
    emit(state.copyWith(workflows: list));
  }

  void _onWorkflowNodeDeleted(WorkflowNodeDeleted e, Emitter<AuthState> emit) {
    final list = List<AuthWorkflow>.of(state.workflows);
    final wf = list.firstWhere((w) => w.id == e.wfId);
    wf.nodes.removeWhere((n) => n.id == e.nodeId);
    wf.edges.removeWhere((ed) => ed.from == e.nodeId || ed.to == e.nodeId);
    emit(state.copyWith(
      workflows: list,
      lastSelectedNodeId: wf.nodes.isNotEmpty ? wf.nodes.first.id : '',
      clearLastWorkflowRun: true,
    ));
  }

  void _onWorkflowEdgeConnected(WorkflowEdgeConnected e, Emitter<AuthState> emit) {
    if (e.fromId == e.toId) return;
    final list = List<AuthWorkflow>.of(state.workflows);
    final wf = list.firstWhere((w) => w.id == e.wfId);
    wf.edges.removeWhere((ed) => ed.from == e.fromId && ed.port == e.port);
    wf.edges.add(WorkflowEdge(id: _nextId('ed'), from: e.fromId, to: e.toId, port: e.port));
    emit(state.copyWith(workflows: list, clearLastWorkflowRun: true));
  }

  void _onWorkflowEdgeRemoved(WorkflowEdgeRemoved e, Emitter<AuthState> emit) {
    final list = List<AuthWorkflow>.of(state.workflows);
    final wf = list.firstWhere((w) => w.id == e.wfId);
    wf.edges.removeWhere((ed) => ed.id == e.edgeId);
    emit(state.copyWith(workflows: list, clearLastWorkflowRun: true));
  }

  void _onWorkflowAutoLayout(WorkflowAutoLayoutRequested e, Emitter<AuthState> emit) {
    final list = List<AuthWorkflow>.of(state.workflows);
    final wf = list.firstWhere((w) => w.id == e.wfId);
    AuthRules.autoLayoutWorkflow(wf);
    emit(state.copyWith(workflows: list));
  }

  void _onWorkflowSimulate(WorkflowSimulationExecuted e, Emitter<AuthState> emit) {
    final wf = state.workflows.firstWhere((w) => w.id == e.wfId);
    final res = AuthRules.simulateWorkflow(wf, e.payload);
    emit(state.copyWith(
      workflowRuns: [res, ...state.workflowRuns],
      lastWorkflowRun: res,
      securityEvents: _appendEvent(state.securityEvents, res.blocked ? 'workflow_blocked' : 'workflow_passed', wf.name, res.summary),
    ));
  }
}
`);
}
