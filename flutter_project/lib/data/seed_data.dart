import '../models/workspace_models.dart';

abstract final class SeedData {
  static const List<Tenant> tenants = [
    Tenant(
      id: 'org_alpha',
      name: 'Workspace Alpha',
      domain: 'console.workspace-alpha.example',
      region: 'us-east-1',
      plan: PlanTier.enterprise,
      mrr: 18400,
      activeSeats: 4,
      seatCap: 60,
      apiUsedM: 8.42,
      apiCapM: 10.0,
      storageGb: 382,
      storageCapGb: 500,
      slaUptime: 99.98,
      dailyApiSeries: [510, 540, 595, 620, 608, 490, 465, 645, 710, 742, 725, 790, 815, 842],
    ),
    Tenant(
      id: 'org_beta',
      name: 'Workspace Beta',
      domain: 'console.workspace-beta.example',
      region: 'eu-central-1',
      plan: PlanTier.enterprise,
      mrr: 24900,
      activeSeats: 19,
      seatCap: 80,
      apiUsedM: 13.8,
      apiCapM: 15.0,
      storageGb: 620,
      storageCapGb: 750,
      slaUptime: 99.99,
      dailyApiSeries: [820, 860, 895, 910, 930, 870, 840, 980, 1020, 1045, 1090, 1110, 1140, 1185],
    ),
    Tenant(
      id: 'org_gamma',
      name: 'Workspace Gamma',
      domain: 'console.workspace-gamma.example',
      region: 'us-west-2',
      plan: PlanTier.scale,
      mrr: 6800,
      activeSeats: 11,
      seatCap: 25,
      apiUsedM: 4.35,
      apiCapM: 5.0,
      storageGb: 185,
      storageCapGb: 250,
      slaUptime: 99.95,
      dailyApiSeries: [290, 310, 330, 325, 340, 295, 280, 355, 370, 385, 390, 410, 425, 440],
    ),
    Tenant(
      id: 'org_delta',
      name: 'Workspace Delta',
      domain: 'console.workspace-delta.example',
      region: 'us-east-1',
      plan: PlanTier.growth,
      mrr: 2400,
      activeSeats: 5,
      seatCap: 15,
      apiUsedM: 1.12,
      apiCapM: 2.0,
      storageGb: 48,
      storageCapGb: 100,
      slaUptime: 99.92,
      mfaRequired: false,
      dailyApiSeries: [82, 88, 95, 92, 101, 79, 75, 104, 112, 118, 115, 121, 128, 134],
    ),
  ];

  static const List<AppRecord> applications = [
    AppRecord(id: 'app_console', name: 'Admin Console Web', slug: 'admin-console-web', tenantId: 'org_alpha', platform: 'Web', env: 'prod', status: 'Active', version: 'v3.14.2', latencyMs: 42, requests24h: 412000, owner: 'Maren Lindqvist'),
    AppRecord(id: 'app_mobile', name: 'Customer Portal Mobile', slug: 'portal-mobile-app', tenantId: 'org_alpha', platform: 'iOS & Android', env: 'prod', status: 'Active', version: 'v2.9.0', latencyMs: 68, requests24h: 289000, owner: 'Priya Subramanian'),
    AppRecord(id: 'app_win', name: 'Operations Desktop', slug: 'ops-win32-client', tenantId: 'org_beta', platform: 'Windows', env: 'prod', status: 'Active', version: 'v1.8.4', latencyMs: 51, requests24h: 194000, owner: 'Toma Alvarez'),
    AppRecord(id: 'app_ingest', name: 'Telemetry Ingestion API', slug: 'telemetry-ingest-api', tenantId: 'org_beta', platform: 'API Service', env: 'prod', status: 'Active', version: 'v4.2.1', latencyMs: 24, requests24h: 890000, owner: 'Lukas Weber'),
    AppRecord(id: 'app_sso', name: 'SSO Identity Broker', slug: 'sso-identity-broker', tenantId: 'org_gamma', platform: 'API Service', env: 'staging', status: 'Degraded', version: 'v2.1.0-rc3', latencyMs: 148, requests24h: 64000, owner: 'Priya Subramanian'),
    AppRecord(id: 'app_partner', name: 'Partner SDK Sandbox', slug: 'partner-sdk-sandbox', tenantId: 'org_gamma', platform: 'Web', env: 'dev', status: 'Active', version: 'v1.4.0', latencyMs: 59, requests24h: 32000, owner: 'Lukas Weber'),
    AppRecord(id: 'app_siem', name: 'Audit SIEM Connector', slug: 'audit-siem-connector', tenantId: 'org_delta', platform: 'API Service', env: 'prod', status: 'Maintenance', version: 'v1.2.7', latencyMs: 92, requests24h: 18500, owner: 'Toma Alvarez'),
    AppRecord(id: 'app_flags', name: 'Edge Flag Evaluator', slug: 'edge-flag-evaluator', tenantId: 'org_alpha', platform: 'API Service', env: 'prod', status: 'Active', version: 'v5.0.3', latencyMs: 11, requests24h: 1240000, owner: 'Maren Lindqvist'),
  ];

  static const List<GlobalUser> globalUsers = [
    GlobalUser(id: 'u_01', name: 'Maren Lindqvist', email: 'maren@workspace-alpha.example', tenantId: 'org_alpha', tenantName: 'Workspace Alpha', roleName: 'Platform Owner', mfaEnabled: true, status: 'Active', lastActive: '2m ago'),
    GlobalUser(id: 'u_02', name: 'Toma Alvarez', email: 'toma@workspace-alpha.example', tenantId: 'org_alpha', tenantName: 'Workspace Alpha', roleName: 'Security Admin', mfaEnabled: true, status: 'Active', lastActive: '14m ago'),
    GlobalUser(id: 'u_03', name: 'Priya Subramanian', email: 'priya@workspace-alpha.example', tenantId: 'org_alpha', tenantName: 'Workspace Alpha', roleName: 'Release Engineer', mfaEnabled: true, status: 'Active', lastActive: '29m ago'),
    GlobalUser(id: 'u_04', name: 'Clara Osei', email: 'clara@workspace-alpha.example', tenantId: 'org_alpha', tenantName: 'Workspace Alpha', roleName: 'Release Engineer', mfaEnabled: false, status: 'Suspended', lastActive: '2d ago'),
    GlobalUser(id: 'u_05', name: 'Lukas Weber', email: 'lukas@workspace-beta.example', tenantId: 'org_beta', tenantName: 'Workspace Beta', roleName: 'Platform Owner', mfaEnabled: true, status: 'Active', lastActive: '8m ago'),
    GlobalUser(id: 'u_06', name: 'Hana Sato', email: 'hana@workspace-beta.example', tenantId: 'org_beta', tenantName: 'Workspace Beta', roleName: 'Billing Manager', mfaEnabled: true, status: 'Active', lastActive: '1h ago'),
    GlobalUser(id: 'u_07', name: 'David Kim', email: 'david@workspace-gamma.example', tenantId: 'org_gamma', tenantName: 'Workspace Gamma', roleName: 'Security Admin', mfaEnabled: true, status: 'Active', lastActive: '42m ago'),
    GlobalUser(id: 'u_08', name: 'Elena Novak', email: 'elena@workspace-delta.example', tenantId: 'org_delta', tenantName: 'Workspace Delta', roleName: 'Viewer', mfaEnabled: false, status: 'Pending', lastActive: 'Invited', isInvite: true),
  ];

  static const List<AppNotification> notifications = [
    AppNotification(id: 'n_01', title: 'SSO Identity Broker degraded', body: 'p95 latency rose to 148ms in Workspace Gamma (staging).', timeAgo: '6m ago'),
    AppNotification(id: 'n_02', title: 'Denied RBAC escalation', body: 'Clara Osei attempted Admin + Billing write without scope.', timeAgo: '24m ago'),
    AppNotification(id: 'n_03', title: 'Feature flag parity drift', body: 'tenant_custom_domains is ON in PROD and OFF in STAGING.', timeAgo: '1h ago'),
  ];

  static const List<FeatureFlagItem> flags = [
    FeatureFlagItem(key: 'saml_jit_provisioning', title: 'SAML Just-in-Time Provisioning', owner: 'Toma Alvarez', devEnabled: true, stagingEnabled: true, prodEnabled: true, rolloutPercent: 100),
    FeatureFlagItem(key: 'siem_webhook_stream', title: 'Real-Time SIEM Audit Webhook Stream', owner: 'Priya Subramanian', devEnabled: true, stagingEnabled: true, prodEnabled: false, rolloutPercent: 25),
    FeatureFlagItem(key: 'scoped_tokens_v2', title: 'Scoped Service Account Tokens v2', owner: 'Maren Lindqvist', devEnabled: true, stagingEnabled: true, prodEnabled: true, rolloutPercent: 50),
    FeatureFlagItem(key: 'tenant_custom_domains', title: 'Automated Custom Domain TLS', owner: 'Priya Subramanian', devEnabled: true, stagingEnabled: false, prodEnabled: true, rolloutPercent: 40),
    FeatureFlagItem(key: 'scim_group_sync', title: 'SCIM 2.0 Directory Group Sync', owner: 'Lukas Weber', devEnabled: true, stagingEnabled: false, prodEnabled: false, rolloutPercent: 0),
  ];

  static const List<TeamMember> members = [
    TeamMember(name: 'Maren Lindqvist', email: 'maren@workspace.example', role: 'Platform Owner', mfaEnabled: true, status: 'Active'),
    TeamMember(name: 'Toma Alvarez', email: 'toma@workspace.example', role: 'Security Admin', mfaEnabled: true, status: 'Active'),
    TeamMember(name: 'Priya Subramanian', email: 'priya@workspace.example', role: 'Release Engineer', mfaEnabled: true, status: 'Active'),
    TeamMember(name: 'Clara Osei', email: 'clara@workspace.example', role: 'Release Engineer', mfaEnabled: false, status: 'Suspended'),
  ];

  static const List<AuditEvent> audits = [
    AuditEvent(id: 'aud_01', actor: 'Clara Osei', action: 'rbac.permission.update', summary: 'Attempted to grant Admin + Billing write without Security Admin scope.', outcome: 'denied', timestamp: '2026-11-29 21:42 UTC', environment: 'prod'),
    AuditEvent(id: 'aud_02', actor: 'Toma Alvarez', action: 'member.status.suspend', summary: 'Suspended Clara Osei following repeated unauthorized privilege escalations.', outcome: 'success', timestamp: '2026-11-29 19:08 UTC', environment: 'prod'),
    AuditEvent(id: 'aud_03', actor: 'Priya Subramanian', action: 'flag.rollout.update', summary: 'Adjusted rollout percentage for Real-Time SIEM Webhook Stream to 25%.', outcome: 'success', timestamp: '2026-11-29 17:45 UTC', environment: 'prod'),
    AuditEvent(id: 'aud_04', actor: 'Maren Lindqvist', action: 'security.sso.enforce', summary: 'Verified SAML 2.0 assertion certificate and enforced SSO across Workspace Alpha.', outcome: 'success', timestamp: '2026-11-28 18:30 UTC', environment: 'prod'),
  ];
}
