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
          noticeMessage: 'Welcome back, ${e.displayName}.',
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
  String _nextId(String prefix) => '$prefix-${_seq++}';
  String _stamp() {
    final now = DateTime.now();
    return '${now.hour.toString().padLeft(2, "0")}:${now.minute.toString().padLeft(2, "0")}:${now.second.toString().padLeft(2, "0")}';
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
      securityEvents: _appendEvent(state.securityEvents, 'app_created', 'Operator', 'Created ${e.kind.name} app ${e.name} (${e.code})'),
      noticeMessage: 'Created application ${e.name}.',
    ));
  }

  void _onApplicationStatusChanged(ApplicationStatusChanged e, Emitter<AuthState> emit) {
    final apps = List<AuthApplication>.of(state.applications);
    final a = apps.firstWhere((x) => x.id == e.id);
    a.status = e.status;
    emit(state.copyWith(
      applications: apps,
      securityEvents: _appendEvent(state.securityEvents, 'app_status', 'Operator', '${a.name} set to ${e.status}'),
      noticeMessage: '${a.name} marked ${e.status}.',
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
        OutboxEventLog(eventType: 'tenant.created', aggregateType: 'tenant', version: 1, payload: '{"slug":"${e.slug}"}'),
        ...state.outboxEvents,
      ],
      securityEvents: _appendEvent(state.securityEvents, 'tenant_created', 'Operator', 'Created tenant ${e.name} under ${app.name}'),
      noticeMessage: 'Created tenant ${e.name}.',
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
        OutboxEventLog(eventType: 'tenant.updated', aggregateType: 'tenant', version: t.sourceVersion, payload: '{"slug":"${t.slug}","status":"${e.status}"}'),
        ...state.outboxEvents,
      ],
      securityEvents: _appendEvent(state.securityEvents, 'tenant_status', 'Operator', 'Tenant ${t.name} set to ${e.status}'),
      noticeMessage: 'Tenant ${t.name} marked ${e.status}.',
    ));
  }

  void _onTenantPolicyUpdated(TenantPolicyUpdated e, Emitter<AuthState> emit) {
    final nextPolicies = Map<String, SecurityPolicy>.of(state.tenantPolicies);
    nextPolicies[e.tenantId] = e.policy;
    emit(state.copyWith(
      tenantPolicies: nextPolicies,
      securityEvents: _appendEvent(state.securityEvents, 'policy_updated', 'Operator', 'Updated security policy for ${e.tenantId} (MFA=${e.policy.mfaRequired})'),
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
      securityEvents: _appendEvent(state.securityEvents, 'domain_added', 'Operator', 'Added ${e.hostname} to ${t.name}'),
      noticeMessage: 'Added domain ${e.hostname}.',
    ));
  }

  void _onDomainVerified(DomainVerified e, Emitter<AuthState> emit) {
    final domains = List<TenantDomain>.of(state.domains);
    final d = domains.firstWhere((x) => x.id == e.id);
    d.isVerified = true;
    emit(state.copyWith(
      domains: domains,
      securityEvents: _appendEvent(state.securityEvents, 'domain_verified', 'Operator', 'Verified DNS TXT for ${d.hostname}'),
      noticeMessage: 'Verified DNS TXT for ${d.hostname}.',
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
      securityEvents: _appendEvent(state.securityEvents, 'domain_primary', 'Operator', 'Set ${d.hostname} as primary'),
      noticeMessage: '${d.hostname} set as primary domain.',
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
      securityEvents: _appendEvent(state.securityEvents, 'sso_added', 'Operator', 'Added ${e.protocol} SSO ${e.displayName}'),
      noticeMessage: 'Added SSO connection ${e.displayName}.',
    ));
  }

  void _onSsoToggled(SsoConnectionToggled e, Emitter<AuthState> emit) {
    final list = List<TenantSsoConnection>.of(state.ssoConnections);
    final s = list.firstWhere((x) => x.id == e.id);
    s.enabled = !s.enabled;
    emit(state.copyWith(
      ssoConnections: list,
      securityEvents: _appendEvent(state.securityEvents, 'sso_toggled', 'Operator', '${s.displayName} enabled=${s.enabled}'),
      noticeMessage: '${s.displayName} ${s.enabled ? "enabled" : "disabled"}.',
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
      securityEvents: _appendEvent(state.securityEvents, 'client_created', 'Operator', 'Registered ${e.profile.name} client ${e.clientId}'),
      noticeMessage: 'Created OAuth client ${e.clientId}.',
    ));
  }

  void _onClientStatusChanged(ClientStatusChanged e, Emitter<AuthState> emit) {
    final list = List<OAuthClient>.of(state.clients);
    final cl = list.firstWhere((x) => x.clientId == e.clientId);
    cl.status = e.status;
    emit(state.copyWith(
      clients: list,
      securityEvents: _appendEvent(state.securityEvents, 'client_status', 'Operator', 'Client ${e.clientId} set to ${e.status}'),
      noticeMessage: 'Client ${e.clientId} marked ${e.status}.',
    ));
  }

  void _onClientSecretRotated(ClientSecretRotated e, Emitter<AuthState> emit) {
    final secret = 'kl_sec_${DateTime.now().millisecondsSinceEpoch % 999999}';
    emit(state.copyWith(
      securityEvents: _appendEvent(state.securityEvents, 'secret_rotated', 'Operator', 'Rotated secret for ${e.clientId}'),
      noticeMessage: 'Rotated secret for ${e.clientId}: $secret (shown once)',
    ));
  }

  void _onClientApiLinked(ClientApiLinked e, Emitter<AuthState> emit) {
    final list = List<OAuthClient>.of(state.clients);
    final cl = list.firstWhere((x) => x.clientId == e.clientId);
    if (!cl.linkedApiIds.contains(e.apiId)) {
      cl.linkedApiIds.add(e.apiId);
      emit(state.copyWith(
        clients: list,
        securityEvents: _appendEvent(state.securityEvents, 'client_linked', 'Operator', 'Linked ${e.clientId} -> ${e.apiId}'),
        noticeMessage: 'Linked API to ${e.clientId}.',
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
      securityEvents: _appendEvent(state.securityEvents, 'api_created', 'Operator', 'Registered resource API ${e.name}'),
      noticeMessage: 'Registered API ${e.name}.',
    ));
  }

  void _onApiScopeAdded(ApiScopeAdded e, Emitter<AuthState> emit) {
    final list = List<ResourceApi>.of(state.apis);
    final a = list.firstWhere((x) => x.id == e.apiId);
    if (!a.scopes.contains(e.scopeCode)) {
      a.scopes.add(e.scopeCode);
      emit(state.copyWith(
        apis: list,
        noticeMessage: 'Added scope ${e.scopeCode} to ${a.name}.',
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
      securityEvents: _appendEvent(state.securityEvents, 'oidc_updated', 'Operator', 'Updated OIDC discovery defaults (alg=${cfg.signingAlg})'),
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
      securityEvents: _appendEvent(state.securityEvents, 'user_created', e.displayName, 'Created identity ${e.email}'),
      noticeMessage: 'Created user ${e.displayName}.',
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
      noticeMessage: 'Unlocked ${u.displayName}.',
    ));
  }

  void _onUserStatusChanged(UserStatusChanged e, Emitter<AuthState> emit) {
    final users = List<AuthUser>.of(state.users);
    final u = users.firstWhere((x) => x.id == e.id);
    u.status = e.status;
    u.version++;
    emit(state.copyWith(
      users: users,
      securityEvents: _appendEvent(state.securityEvents, 'user_status', u.displayName, 'Status changed to ${e.status}'),
      noticeMessage: '${u.displayName} marked ${e.status}.',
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
      securityEvents: _appendEvent(state.securityEvents, 'membership_added', e.userId, 'Assigned to ${t.name}'),
      noticeMessage: 'Assigned membership to ${t.name}.',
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
      securityEvents: _appendEvent(state.securityEvents, 'mfa_enrolled', u.displayName, 'Enrolled ${e.factorType}: ${e.label}'),
      noticeMessage: 'Enrolled ${e.factorType} for ${u.displayName}.',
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
      securityEvents: _appendEvent(state.securityEvents, 'mfa_verified', u.displayName, 'Verified ${f.label}'),
      noticeMessage: 'Verified ${f.label}.',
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
      securityEvents: _appendEvent(state.securityEvents, 'mfa_revoked', u.displayName, 'Revoked ${f.label}'),
      noticeMessage: 'Revoked ${f.label}.',
    ));
  }

  void _onCredentialRotated(CredentialRotated e, Emitter<AuthState> emit) {
    final creds = List<UserCredential>.of(state.credentials);
    final cr = creds.firstWhere((x) => x.id == e.id);
    cr.lastUsedAt = 'Rotated ${_stamp()}';
    emit(state.copyWith(
      credentials: creds,
      securityEvents: _appendEvent(state.securityEvents, 'credential_rotated', cr.userId, 'Rotated ${cr.label}'),
      noticeMessage: 'Rotated credential ${cr.label}.',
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
        events = _appendEvent(events, 'account_locked', user.displayName, 'Locked after ${user.failedCount} failures');
      }
      final decision = AccessDecision(allowed: false, code: 'invalid_credential', detail: 'Bad secret/factor (fails: ${user.failedCount}/${eff.lockoutThreshold}).');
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
      events = _appendEvent(events, 'session_created', user.displayName, 'Signed in via ${e.clientId} (${e.method})');
    } else {
      events = _appendEvent(events, 'signin_blocked', user.displayName, '${d.code}: ${d.detail}');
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
      securityEvents: _appendEvent(state.securityEvents, 'session_revoked', s.userName, 'Revoked ${e.sessionId} + linked OIDC tokens'),
      noticeMessage: 'Revoked session ${e.sessionId}.',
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
      securityEvents: _appendEvent(state.securityEvents, 'operator_granted', u.displayName, 'Granted ${e.roleCode}'),
      noticeMessage: 'Granted ${e.roleCode} to ${u.displayName}.',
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
      securityEvents: _appendEvent(state.securityEvents, 'operator_revoked', u.displayName, 'Revoked ${e.roleCode}'),
      noticeMessage: 'Revoked ${e.roleCode} from ${u.displayName}.',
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
      securityEvents: _appendEvent(state.securityEvents, 'key_rotated', 'Operator', 'Activated AES-256-GCM key ${e.keyId}'),
      noticeMessage: 'Rotated encryption key to ${e.keyId}.',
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
      securityEvents: _appendEvent(state.securityEvents, 'reencrypted', 'Operator', 'Moved $count rows from ${e.oldKeyId} -> $activeKey'),
      noticeMessage: 'Re-encrypted $count rows to active key $activeKey.',
    ));
  }

  void _onEncryptionKeyRetired(EncryptionKeyRetired e, Emitter<AuthState> emit) {
    final rows = state.reencryptionBacklog.where((b) => b.encryptionKeyId == e.keyId).fold<int>(0, (s, b) => s + b.rowCount);
    if (rows > 0) {
      emit(state.copyWith(
        noticeMessage: 'Blocked: $rows rows still encrypted under ${e.keyId}. Re-encrypt backlog first.',
        isErrorNotice: true,
      ));
      return;
    }
    final keys = List<EncryptionKeyEntry>.of(state.encryptionKeys);
    keys.firstWhere((x) => x.keyId == e.keyId).status = 'retired';
    emit(state.copyWith(
      encryptionKeys: keys,
      securityEvents: _appendEvent(state.securityEvents, 'key_retired', 'Operator', 'Retired encryption key ${e.keyId}'),
      noticeMessage: 'Retired encryption key ${e.keyId}.',
    ));
  }

  void _onSigningKeyAdded(SigningKeyAdded e, Emitter<AuthState> emit) {
    final activeEnc = state.encryptionKeys.firstWhere((k) => k.status == 'active', orElse: () => state.encryptionKeys.first).keyId;
    final sk = SigningKeyEntry(
      keyId: e.keyId,
      alg: e.alg,
      privateRef: 'vault://keys/${e.keyId}',
      encryptionKeyId: activeEnc,
      publicJwkPreview: '{"kid":"${e.keyId}","alg":"${e.alg}","use":"sig"}',
      status: 'next',
    );
    emit(state.copyWith(
      signingKeys: [sk, ...state.signingKeys],
      securityEvents: _appendEvent(state.securityEvents, 'jwks_staged', 'Operator', 'Staged signing key ${e.keyId} (${e.alg})'),
      noticeMessage: 'Staged signing key ${e.keyId}.',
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
      securityEvents: _appendEvent(state.securityEvents, 'jwks_activated', 'Operator', 'Promoted ${e.keyId} to active signer'),
      noticeMessage: 'Promoted ${e.keyId} active.',
    ));
  }

  void _onSigningKeyRetired(SigningKeyRetired e, Emitter<AuthState> emit) {
    final sks = List<SigningKeyEntry>.of(state.signingKeys);
    sks.firstWhere((x) => x.keyId == e.keyId).status = 'retired';
    emit(state.copyWith(
      signingKeys: sks,
      securityEvents: _appendEvent(state.securityEvents, 'jwks_retired', 'Operator', 'Retired signing key ${e.keyId}'),
      noticeMessage: 'Retired signing key ${e.keyId}.',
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
      securityEvents: _appendEvent(state.securityEvents, 'outbox_relayed', 'System', 'Published $count pending outbox events'),
      noticeMessage: 'Relayed $count pending outbox events.',
    ));
  }

  void _onCrmSync(CrmSyncSimulated e, Emitter<AuthState> emit) {
    final app = state.applications.firstWhere((a) => a.code == e.appCode, orElse: () => state.applications.first);
    final t = AuthTenant(id: _nextId('ten'), applicationId: app.id, code: e.code, name: e.name, slug: e.slug, crmTenantId: e.messageId);
    emit(state.copyWith(
      tenants: [...state.tenants, t],
      outboxEvents: [
        OutboxEventLog(eventType: 'crm.tenant_synced', aggregateType: 'tenant', version: 1, payload: '{"msg":"${e.messageId}","slug":"${e.slug}"}'),
        ...state.outboxEvents,
      ],
      securityEvents: _appendEvent(state.securityEvents, 'crm_sync', 'CRM Relay', 'Synced tenant ${e.name} (${e.messageId})'),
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
        WorkflowNode(id: triggerId, type: 'trigger', label: 'On ${e.eventName}', subtitle: '${e.entity}.${e.eventName}', x: 46, y: 150),
      ],
    );
    emit(state.copyWith(
      workflows: [wf, ...state.workflows],
      lastSelectedWorkflowId: wf.id,
      lastSelectedNodeId: triggerId,
      clearLastWorkflowRun: true,
      securityEvents: _appendEvent(state.securityEvents, 'workflow_created', 'Operator', 'Created workflow ${e.name}'),
      noticeMessage: 'Created workflow ${e.name}.',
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
