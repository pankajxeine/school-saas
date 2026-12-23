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
