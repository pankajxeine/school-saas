/* ==========================================================================
   Loam — Multi-Tenant B2B SaaS Reactive Client Store (loam.saas.v1)
   Multi-workspace state: Tenants, Scoped Quotas, RBAC Matrix, Feature Flags,
   Immutable Audit Logs with JSON Diffs, Impersonation & Workspace Settings.
   ========================================================================== */

(function (global) {
  'use strict';

  var STORAGE_KEY = 'workspace.admin.v2';

  var NAV_ITEMS = [
    { id: 'overview',     label: 'Overview', section: 'Workspace', icon: 'overview', shortcut: 'G O' },
    { id: 'analytics',    label: 'Analytics', section: 'Workspace', icon: 'analytics', shortcut: 'G N' },
    { id: 'tenants',      label: 'Organizations', section: 'Workspace', icon: 'tenants', shortcut: 'G T' },
    { id: 'applications', label: 'Applications', section: 'Workspace', icon: 'apps', shortcut: 'G C' },
    { id: 'billing',      label: 'Billing', section: 'Workspace', icon: 'billing', shortcut: 'G B' },
    { id: 'flags',        label: 'Feature Flags', section: 'Delivery', icon: 'flags', shortcut: 'G F' },
    { id: 'developers',   label: 'API & Webhooks', section: 'Delivery', icon: 'code', shortcut: 'G D' },
    { id: 'integrations', label: 'Integrations', section: 'Delivery', icon: 'plug', shortcut: 'G I' },
    { id: 'users',        label: 'All Users', section: 'Governance', icon: 'users', shortcut: 'G L' },
    { id: 'rbac',         label: 'Users & Access', section: 'Governance', icon: 'users', shortcut: 'G U' },
    { id: 'audit',        label: 'Audit Log', section: 'Governance', icon: 'audit', shortcut: 'G A' },
    { id: 'alerts',       label: 'Alerts & Rules', section: 'Governance', icon: 'bell', shortcut: 'G R' },
    { id: 'settings',     label: 'Workspace Settings', section: 'System', icon: 'settings', shortcut: 'G S' },
    { id: 'flutter',      label: 'Flutter Project', section: 'System', icon: 'code', shortcut: 'G P' }
  ];

  var RBAC_MODULES = [
    { id: 'workspaces', label: 'Workspaces & Quotas', desc: 'Workspace overview, telemetry, and quota allocation' },
    { id: 'tenants',    label: 'Organizations & Tenants', desc: 'Tenant directory, lifecycle status, and impersonation' },
    { id: 'rbac',       label: 'Users, Roles & Invites', desc: 'Member roster, invitation tokens, and role policies' },
    { id: 'flags',      label: 'Feature Flags & Rollouts', desc: 'Environment toggles, percentage rollouts, overrides' },
    { id: 'audit',      label: 'Audit Log & Forensics', desc: 'Security trail inspection, AI queries, CSV export' },
    { id: 'billing',    label: 'Billing & Subscriptions', desc: 'Plan tiers, MRR ledgers, invoices, seat limits' }
  ];

  var RBAC_ACTIONS = ['read', 'write', 'admin', 'billing'];

  function createSeedState() {
    return {
      version: 2,
      operator: {
        id: 'op_maren',
        name: 'Maren Lindqvist',
        email: 'maren@workspace-admin.example',
        role: 'Platform Owner',
        avatar: 'https://www.gstatic.com/aistudio/starter-apps/assets/saas-admin-workspace/avatar-host.jpg',
        ip: '198.51.100.42'
      },
      activeTenantId: 'org_alpha',
      impersonatingTenantId: null,
      activeEnv: 'prod',
      sidebarCollapsed: false,

      tenants: [
        {
          id: 'org_alpha',
          name: 'Workspace Alpha',
          slug: 'workspace-alpha',
          monogram: 'WA',
          plan: 'Enterprise',
          mrr: 18400,
          status: 'Active',
          region: 'us-east-1',
          domain: 'console.workspace-alpha.example',
          subdomain: 'workspace-alpha',
          supportEmail: 'security@workspace-alpha.example',
          webhookUrl: 'https://hooks.workspace-alpha.example/v2/events',
          createdAt: '2025-04-12',
          uptimePct: 99.98,
          errorBudgetPct: 94,
          p95LatencyMs: 68,
          seatLimit: 60,
          quotas: {
            api: { used: 8420000, limit: 10000000, unit: 'req/mo' },
            storage: { used: 382, limit: 500, unit: 'GB' },
            webhooks: { used: 148200, limit: 250000, unit: 'events' }
          },
          dailyApiSeries: [510, 540, 595, 620, 608, 490, 465, 645, 710, 742, 725, 790, 815, 842],
          security: {
            ssoEnforced: true,
            ssoProvider: 'SAML 2.0 Identity Provider',
            mfaRequired: true,
            sessionTimeoutHours: 12,
            auditRetentionDays: 365,
            ipAllowlist: '198.51.100.0/24, 203.0.113.18/32'
          }
        },
        {
          id: 'org_beta',
          name: 'Workspace Beta',
          slug: 'workspace-beta',
          monogram: 'WB',
          plan: 'Enterprise',
          mrr: 24900,
          status: 'Active',
          region: 'eu-central-1',
          domain: 'ops.workspace-beta.example',
          subdomain: 'workspace-beta',
          supportEmail: 'compliance@workspace-beta.example',
          webhookUrl: 'https://events.workspace-beta.example/hooks',
          createdAt: '2025-01-28',
          uptimePct: 99.99,
          errorBudgetPct: 98,
          p95LatencyMs: 52,
          seatLimit: 100,
          quotas: {
            api: { used: 14100000, limit: 20000000, unit: 'req/mo' },
            storage: { used: 890, limit: 1000, unit: 'GB' },
            webhooks: { used: 412000, limit: 500000, unit: 'events' }
          },
          dailyApiSeries: [890, 920, 960, 980, 1010, 840, 820, 1040, 1090, 1120, 1180, 1210, 1190, 1245],
          security: {
            ssoEnforced: true,
            ssoProvider: 'OIDC Enterprise Federation',
            mfaRequired: true,
            sessionTimeoutHours: 8,
            auditRetentionDays: 730,
            ipAllowlist: '192.0.2.0/24, 198.51.100.88/32'
          }
        },
        {
          id: 'org_gamma',
          name: 'Workspace Gamma',
          slug: 'workspace-gamma',
          monogram: 'WG',
          plan: 'Scale',
          mrr: 6800,
          status: 'Active',
          region: 'us-west-2',
          domain: 'dispatch.workspace-gamma.example',
          subdomain: 'workspace-gamma',
          supportEmail: 'ops@workspace-gamma.example',
          webhookUrl: 'https://api.workspace-gamma.example/webhooks',
          createdAt: '2025-09-03',
          uptimePct: 99.92,
          errorBudgetPct: 81,
          p95LatencyMs: 94,
          seatLimit: 25,
          quotas: {
            api: { used: 4550000, limit: 5000000, unit: 'req/mo' },
            storage: { used: 142, limit: 250, unit: 'GB' },
            webhooks: { used: 89400, limit: 100000, unit: 'events' }
          },
          dailyApiSeries: [240, 265, 290, 315, 340, 280, 260, 355, 380, 410, 425, 440, 452, 468],
          security: {
            ssoEnforced: false,
            ssoProvider: 'Directory Sync (SCIM 2.0)',
            mfaRequired: true,
            sessionTimeoutHours: 24,
            auditRetentionDays: 90,
            ipAllowlist: '203.0.113.0/24'
          }
        },
        {
          id: 'org_delta',
          name: 'Workspace Delta',
          slug: 'workspace-delta',
          monogram: 'WD',
          plan: 'Growth',
          mrr: 2400,
          status: 'Trial',
          region: 'us-west-2',
          domain: 'fleet.workspace-delta.example',
          subdomain: 'workspace-delta',
          supportEmail: 'infra@workspace-delta.example',
          webhookUrl: 'https://telemetry.workspace-delta.example/hooks',
          createdAt: '2026-11-08',
          uptimePct: 99.95,
          errorBudgetPct: 91,
          p95LatencyMs: 74,
          seatLimit: 15,
          quotas: {
            api: { used: 620000, limit: 2000000, unit: 'req/mo' },
            storage: { used: 34, limit: 100, unit: 'GB' },
            webhooks: { used: 18500, limit: 50000, unit: 'events' }
          },
          dailyApiSeries: [22, 28, 35, 41, 48, 32, 30, 52, 58, 63, 66, 71, 74, 79],
          security: {
            ssoEnforced: false,
            ssoProvider: 'Not Configured',
            mfaRequired: false,
            sessionTimeoutHours: 48,
            auditRetentionDays: 30,
            ipAllowlist: ''
          }
        }
      ],

      roles: [
        {
          id: 'role_owner',
          name: 'Workspace Owner',
          description: 'Full administrative control over tenant configuration, RBAC, flags, and billing.',
          system: true,
          permissions: {
            workspaces: { read: true, write: true, admin: true, billing: true },
            tenants:    { read: true, write: true, admin: true, billing: true },
            rbac:       { read: true, write: true, admin: true, billing: false },
            flags:      { read: true, write: true, admin: true, billing: false },
            audit:      { read: true, write: false, admin: true, billing: false },
            billing:    { read: true, write: true, admin: true, billing: true }
          }
        },
        {
          id: 'role_sec_admin',
          name: 'Security Admin',
          description: 'Manages SSO/2FA policies, RBAC permissions, and immutable security audit logs.',
          system: true,
          permissions: {
            workspaces: { read: true, write: true, admin: false, billing: false },
            tenants:    { read: true, write: false, admin: true, billing: false },
            rbac:       { read: true, write: true, admin: true, billing: false },
            flags:      { read: true, write: false, admin: false, billing: false },
            audit:      { read: true, write: true, admin: true, billing: false },
            billing:    { read: true, write: false, admin: false, billing: false }
          }
        },
        {
          id: 'role_release_eng',
          name: 'Release Engineer',
          description: 'Controls feature flag environments, percentage rollouts, and tenant overrides.',
          system: false,
          permissions: {
            workspaces: { read: true, write: false, admin: false, billing: false },
            tenants:    { read: true, write: false, admin: false, billing: false },
            rbac:       { read: true, write: false, admin: false, billing: false },
            flags:      { read: true, write: true, admin: true, billing: false },
            audit:      { read: true, write: false, admin: false, billing: false },
            billing:    { read: false, write: false, admin: false, billing: false }
          }
        },
        {
          id: 'role_billing',
          name: 'Billing Analyst',
          description: 'Monitors usage quotas, seat limits, plan tiers, and monthly recurring revenue.',
          system: false,
          permissions: {
            workspaces: { read: true, write: false, admin: false, billing: true },
            tenants:    { read: true, write: false, admin: false, billing: true },
            rbac:       { read: true, write: false, admin: false, billing: false },
            flags:      { read: false, write: false, admin: false, billing: false },
            audit:      { read: true, write: false, admin: false, billing: false },
            billing:    { read: true, write: true, admin: false, billing: true }
          }
        }
      ],

      members: [
        /* Workspace Alpha */
        { id: 'm1', tenantId: 'org_alpha', name: 'Maren Lindqvist', email: 'maren@workspace-alpha.example', roleId: 'role_owner', status: 'Active', mfa: true, lastActive: '2m ago' },
        { id: 'm2', tenantId: 'org_alpha', name: 'Toma Alvarez', email: 'toma@workspace-alpha.example', roleId: 'role_sec_admin', status: 'Active', mfa: true, lastActive: '18m ago' },
        { id: 'm3', tenantId: 'org_alpha', name: 'Priya Subramanian', email: 'priya@workspace-alpha.example', roleId: 'role_release_eng', status: 'Active', mfa: true, lastActive: '41m ago' },
        { id: 'm4', tenantId: 'org_alpha', name: 'Henrik Solberg', email: 'henrik@workspace-alpha.example', roleId: 'role_billing', status: 'Active', mfa: true, lastActive: '3h ago' },
        { id: 'm5', tenantId: 'org_alpha', name: 'Clara Osei', email: 'clara@workspace-alpha.example', roleId: 'role_release_eng', status: 'Suspended', mfa: false, lastActive: '6d ago' },
        /* Workspace Beta */
        { id: 'm6', tenantId: 'org_beta', name: 'Dr. Nadia Benali', email: 'nadia@workspace-beta.example', roleId: 'role_owner', status: 'Active', mfa: true, lastActive: '5m ago' },
        { id: 'm7', tenantId: 'org_beta', name: 'Lukas Weber', email: 'lukas@workspace-beta.example', roleId: 'role_sec_admin', status: 'Active', mfa: true, lastActive: '29m ago' },
        { id: 'm8', tenantId: 'org_beta', name: 'Amara Okafor', email: 'amara@workspace-beta.example', roleId: 'role_release_eng', status: 'Active', mfa: true, lastActive: '1h ago' },
        { id: 'm9', tenantId: 'org_beta', name: 'Soren Dahl', email: 'soren@workspace-beta.example', roleId: 'role_billing', status: 'Active', mfa: true, lastActive: '4h ago' },
        /* Workspace Gamma */
        { id: 'm10', tenantId: 'org_gamma', name: 'Devon Sato', email: 'devon@workspace-gamma.example', roleId: 'role_owner', status: 'Active', mfa: true, lastActive: '12m ago' },
        { id: 'm11', tenantId: 'org_gamma', name: 'June Morales', email: 'june@workspace-gamma.example', roleId: 'role_release_eng', status: 'Active', mfa: true, lastActive: '52m ago' },
        { id: 'm12', tenantId: 'org_gamma', name: 'Owen Gallagher', email: 'owen@workspace-gamma.example', roleId: 'role_sec_admin', status: 'Active', mfa: false, lastActive: '2d ago' },
        /* Workspace Delta */
        { id: 'm13', tenantId: 'org_delta', name: 'Kira Takahashi', email: 'kira@workspace-delta.example', roleId: 'role_owner', status: 'Active', mfa: true, lastActive: '9m ago' },
        { id: 'm14', tenantId: 'org_delta', name: 'Mateo Silva', email: 'mateo@workspace-delta.example', roleId: 'role_release_eng', status: 'Active', mfa: false, lastActive: '5h ago' }
      ],

      invitations: [
        { id: 'inv1', tenantId: 'org_alpha', email: 'elena.rossi@workspace-alpha.example', roleId: 'role_sec_admin', invitedBy: 'Maren Lindqvist', sentAt: '2026-11-28', expiresAt: '2026-12-05', token: 'inv_wa_9f8a21c4' },
        { id: 'inv2', tenantId: 'org_alpha', email: 'marcus.chen@workspace-alpha.example', roleId: 'role_release_eng', invitedBy: 'Toma Alvarez', sentAt: '2026-11-29', expiresAt: '2026-12-06', token: 'inv_wa_4e7b10d9' },
        { id: 'inv3', tenantId: 'org_beta', email: 'elise.moreau@workspace-beta.example', roleId: 'role_billing', invitedBy: 'Dr. Nadia Benali', sentAt: '2026-11-27', expiresAt: '2026-12-04', token: 'inv_wb_2c1a99f0' },
        { id: 'inv4', tenantId: 'org_gamma', email: 'ray.patel@workspace-gamma.example', roleId: 'role_release_eng', invitedBy: 'Devon Sato', sentAt: '2026-11-29', expiresAt: '2026-12-06', token: 'inv_wg_7b2d41e2' }
      ],

      featureFlags: [
        {
          id: 'ff_1',
          key: 'sso_jit_provisioning',
          name: 'SAML Just-in-Time Provisioning',
          description: 'Automatically create and assign workspace roles on first SAML 2.0 assertion.',
          owner: 'Toma Alvarez',
          environments: { dev: true, staging: true, prod: true },
          rolloutPercent: 100,
          overrides: { org_delta: 'force_off' },
          updatedAt: '2026-11-29 11:20 UTC'
        },
        {
          id: 'ff_2',
          key: 'realtime_audit_stream',
          name: 'Real-Time SIEM Audit Webhook Stream',
          description: 'Streams immutable security events to tenant SIEM, telemetry, and object storage destinations in under 2s.',
          owner: 'Priya Subramanian',
          environments: { dev: true, staging: true, prod: false },
          rolloutPercent: 25,
          overrides: { org_beta: 'force_on' },
          updatedAt: '2026-11-29 09:45 UTC'
        },
        {
          id: 'ff_3',
          key: 'granular_api_scopes',
          name: 'Scoped Service Account Tokens v2',
          description: 'Enables module-level read/write bearer token scoping with 24h automated key rotation.',
          owner: 'Maren Lindqvist',
          environments: { dev: true, staging: true, prod: true },
          rolloutPercent: 50,
          overrides: { org_alpha: 'force_on', org_gamma: 'force_off' },
          updatedAt: '2026-11-28 17:12 UTC'
        },
        {
          id: 'ff_4',
          key: 'tenant_custom_domains',
          name: 'Automated Custom Domain TLS',
          description: 'Issues ACME wildcard certificates and custom login portals per organization subdomain.',
          owner: 'Priya Subramanian',
          environments: { dev: true, staging: false, prod: true },
          rolloutPercent: 40,
          overrides: { org_alpha: 'force_on', org_beta: 'force_on' },
          updatedAt: '2026-11-27 14:30 UTC'
        },
        {
          id: 'ff_5',
          key: 'bulk_scim_sync',
          name: 'SCIM 2.0 Directory Group Sync',
          description: 'Maps external IdP groups directly to custom RBAC role matrices every 15 minutes.',
          owner: 'Lukas Weber',
          environments: { dev: true, staging: true, prod: false },
          rolloutPercent: 10,
          overrides: {},
          updatedAt: '2026-11-26 20:05 UTC'
        },
        {
          id: 'ff_6',
          key: 'ai_anomaly_digest',
          name: 'AI Audit Anomaly Digest',
          description: 'Summarizes anomalous permission denials, token spikes, and out-of-policy flag edits.',
          owner: 'Maren Lindqvist',
          environments: { dev: true, staging: true, prod: true },
          rolloutPercent: 75,
          overrides: { org_alpha: 'force_on' },
          updatedAt: '2026-11-29 13:05 UTC'
        }
      ],

      auditLogs: [
        {
          id: 'aud_1018',
          timestamp: '2026-11-29T21:42:10Z',
          tenantId: 'org_alpha',
          actor: 'Clara Osei',
          actorRole: 'Release Engineer',
          ip: '185.220.101.14',
          env: 'prod',
          category: 'rbac',
          action: 'rbac.permission.update',
          resource: 'role:role_release_eng',
          outcome: 'denied',
          summary: 'Attempted to grant Admin + Billing write on Billing & Subscriptions without Security Admin scope.',
          diff: {
            before: { module: 'billing', read: false, write: false, admin: false, billing: false },
            after: { module: 'billing', read: true, write: true, admin: true, billing: true, rejectedReason: 'MISSING_RBAC_ADMIN' }
          }
        },
        {
          id: 'aud_1017',
          timestamp: '2026-11-29T20:15:33Z',
          tenantId: 'org_alpha',
          actor: 'Clara Osei',
          actorRole: 'Release Engineer',
          ip: '185.220.101.14',
          env: 'prod',
          category: 'rbac',
          action: 'rbac.role.assign',
          resource: 'member:clara@workspace-alpha.example',
          outcome: 'failed',
          summary: 'Failed self-escalation from Release Engineer to Workspace Owner blocked by policy guard.',
          diff: {
            before: { member: 'clara@workspace-alpha.example', roleId: 'role_release_eng' },
            after: { member: 'clara@workspace-alpha.example', attemptedRoleId: 'role_owner', error: 'ERR_SELF_ESCALATION_DENIED' }
          }
        },
        {
          id: 'aud_1016',
          timestamp: '2026-11-29T19:08:04Z',
          tenantId: 'org_alpha',
          actor: 'Toma Alvarez',
          actorRole: 'Security Admin',
          ip: '198.51.100.44',
          env: 'prod',
          category: 'rbac',
          action: 'member.status.suspend',
          resource: 'member:clara@workspace-alpha.example',
          outcome: 'success',
          summary: 'Suspended Clara Osei following repeated unauthorized privilege escalation attempts.',
          diff: {
            before: { status: 'Active', mfa: false },
            after: { status: 'Suspended', mfa: false, reason: 'Anomalous RBAC escalation' }
          }
        },
        {
          id: 'aud_1015',
          timestamp: '2026-11-29T17:45:19Z',
          tenantId: 'org_alpha',
          actor: 'Priya Subramanian',
          actorRole: 'Release Engineer',
          ip: '198.51.100.51',
          env: 'prod',
          category: 'flags',
          action: 'flag.rollout.update',
          resource: 'flag:realtime_audit_stream',
          outcome: 'success',
          summary: 'Adjusted rollout percentage for Real-Time SIEM Audit Webhook Stream to 25% of tenants.',
          diff: {
            before: { rolloutPercent: 10, prod: false },
            after: { rolloutPercent: 25, prod: false }
          }
        },
        {
          id: 'aud_1014',
          timestamp: '2026-11-29T16:11:50Z',
          tenantId: 'org_beta',
          actor: 'Lukas Weber',
          actorRole: 'Security Admin',
          ip: '192.0.2.88',
          env: 'prod',
          category: 'flags',
          action: 'flag.override.set',
          resource: 'flag:realtime_audit_stream',
          outcome: 'success',
          summary: 'Added forced ON tenant override for Workspace Beta SIEM integration.',
          diff: {
            before: { overrides: {} },
            after: { overrides: { org_beta: 'force_on' } }
          }
        },
        {
          id: 'aud_1013',
          timestamp: '2026-11-28T23:19:44Z',
          tenantId: 'org_gamma',
          actor: 'Owen Gallagher',
          actorRole: 'Security Admin',
          ip: '203.0.113.71',
          env: 'prod',
          category: 'rbac',
          action: 'rbac.permission.update',
          resource: 'role:role_billing',
          outcome: 'failed',
          summary: 'Failed permission update on Billing Analyst role due to expired 2FA step-up token.',
          diff: {
            before: { module: 'tenants', admin: false },
            after: { module: 'tenants', attemptedAdmin: true, error: 'ERR_MFA_STEPUP_EXPIRED' }
          }
        },
        {
          id: 'aud_1012',
          timestamp: '2026-11-28T18:30:12Z',
          tenantId: 'org_alpha',
          actor: 'Maren Lindqvist',
          actorRole: 'Platform Owner',
          ip: '198.51.100.42',
          env: 'prod',
          category: 'settings',
          action: 'security.sso.enforce',
          resource: 'tenant:org_alpha',
          outcome: 'success',
          summary: 'Verified SAML 2.0 Identity Provider assertion certificate and enforced SSO across all Workspace Alpha seats.',
          diff: {
            before: { ssoEnforced: false, sessionTimeoutHours: 24 },
            after: { ssoEnforced: true, sessionTimeoutHours: 12 }
          }
        },
        {
          id: 'aud_1011',
          timestamp: '2026-11-27T14:32:00Z',
          tenantId: 'org_alpha',
          actor: 'Priya Subramanian',
          actorRole: 'Release Engineer',
          ip: '198.51.100.51',
          env: 'prod',
          category: 'flags',
          action: 'flag.env.toggle',
          resource: 'flag:tenant_custom_domains',
          outcome: 'success',
          summary: 'Enabled Automated Custom Domain TLS in Prod while Staging remained OFF (parity drift).',
          diff: {
            before: { staging: false, prod: false },
            after: { staging: false, prod: true }
          }
        },
        {
          id: 'aud_1010',
          timestamp: '2026-11-26T15:04:22Z',
          tenantId: 'org_beta',
          actor: 'Dr. Nadia Benali',
          actorRole: 'Workspace Owner',
          ip: '192.0.2.15',
          env: 'prod',
          category: 'rbac',
          action: 'rbac.invite.create',
          resource: 'invite:elise.moreau@workspace-beta.example',
          outcome: 'success',
          summary: 'Issued signed invite link for Billing Analyst seat (expires Dec 4).',
          diff: {
            before: null,
            after: { email: 'elise.moreau@workspace-beta.example', roleId: 'role_billing' }
          }
        },
        {
          id: 'aud_1009',
          timestamp: '2026-11-25T11:22:09Z',
          tenantId: 'org_delta',
          actor: 'Mateo Silva',
          actorRole: 'Release Engineer',
          ip: '198.51.100.209',
          env: 'staging',
          category: 'rbac',
          action: 'rbac.permission.update',
          resource: 'role:role_owner',
          outcome: 'denied',
          summary: 'Denied modification of immutable Workspace Owner system role permissions.',
          diff: {
            before: { role: 'role_owner', system: true },
            after: { attemptedAction: 'revoke_audit_admin', error: 'ERR_SYSTEM_ROLE_IMMUTABLE' }
          }
        },
        {
          id: 'aud_1008',
          timestamp: '2026-11-24T09:15:40Z',
          tenantId: 'org_gamma',
          actor: 'Devon Sato',
          actorRole: 'Workspace Owner',
          ip: '203.0.113.19',
          env: 'prod',
          category: 'billing',
          action: 'quota.threshold.warn',
          resource: 'tenant:org_gamma/api',
          outcome: 'success',
          summary: 'Monthly API request utilization crossed 90% warning threshold (4.55M / 5.00M).',
          diff: {
            before: { usedPercent: 84 },
            after: { usedPercent: 91, alertSentTo: 'ops@workspace-gamma.example' }
          }
        },
        {
          id: 'aud_1007',
          timestamp: '2026-11-23T16:48:03Z',
          tenantId: 'org_alpha',
          actor: 'Maren Lindqvist',
          actorRole: 'Platform Owner',
          ip: '198.51.100.42',
          env: 'prod',
          category: 'tenants',
          action: 'tenant.impersonation.start',
          resource: 'tenant:org_gamma',
          outcome: 'success',
          summary: 'Started time-boxed support impersonation session for Workspace Gamma webhook debugging.',
          diff: {
            before: { impersonatingTenantId: null },
            after: { impersonatingTenantId: 'org_gamma', ticket: 'SUP-4812' }
          }
        },
        {
          id: 'aud_1006',
          timestamp: '2026-11-18T10:12:55Z',
          tenantId: 'org_beta',
          actor: 'Soren Dahl',
          actorRole: 'Billing Analyst',
          ip: '192.0.2.41',
          env: 'prod',
          category: 'rbac',
          action: 'rbac.permission.update',
          resource: 'role:role_billing',
          outcome: 'failed',
          summary: 'Historical failed permission change (>7 days ago) rejected by dual-approval policy.',
          diff: {
            before: { module: 'flags', write: false },
            after: { module: 'flags', attemptedWrite: true, error: 'ERR_DUAL_APPROVAL_REQUIRED' }
          }
        }
      ],

      /* Billing Profiles & Invoices */
      billingProfiles: {
        org_alpha: { cycle: 'annual', cardBrand: 'Corporate Card', cardLast4: '4829', cardExp: '09/2028', taxId: 'US-84-2910482', billingEmail: 'ap@workspace-alpha.example', nextRenewal: '2026-12-15' },
        org_beta:    { cycle: 'annual', cardBrand: 'ACH Direct Debit', cardLast4: '9041', cardExp: '04/2029', taxId: 'DE-298410293', billingEmail: 'finance@workspace-beta.example', nextRenewal: '2026-12-01' },
        org_gamma:   { cycle: 'monthly', cardBrand: 'Wire Transfer', cardLast4: '3017', cardExp: '11/2027', taxId: 'US-91-4402819', billingEmail: 'billing@workspace-gamma.example', nextRenewal: '2026-12-03' },
        org_delta:     { cycle: 'monthly', cardBrand: 'Corporate Card', cardLast4: '7712', cardExp: '06/2028', taxId: 'US-47-1182034', billingEmail: 'ops@workspace-delta.example', nextRenewal: '2026-12-08' }
      },

      invoices: [
        { id: 'inv_2026_1104', number: 'INV-2026-1104', tenantId: 'org_alpha', date: '2026-11-15', plan: 'Enterprise', seats: 60, overage: 420, amount: 18820, status: 'Paid', lineItems: [{ desc: 'Enterprise Platform Base (60 seats)', qty: 1, total: 18400 }, { desc: 'API Burst Overage (420K req)', qty: 1, total: 420 }] },
        { id: 'inv_2026_1101', number: 'INV-2026-1101', tenantId: 'org_beta', date: '2026-11-01', plan: 'Enterprise', seats: 100, overage: 0, amount: 24900, status: 'Paid', lineItems: [{ desc: 'Enterprise Platform Base (100 seats)', qty: 1, total: 24900 }] },
        { id: 'inv_2026_1103', number: 'INV-2026-1103', tenantId: 'org_gamma', date: '2026-11-03', plan: 'Scale', seats: 25, overage: 310, amount: 7110, status: 'Open', lineItems: [{ desc: 'Scale Plan Base (25 seats)', qty: 1, total: 6800 }, { desc: 'Webhook Delivery Burst (31K events)', qty: 1, total: 310 }] },
        { id: 'inv_2026_1015', number: 'INV-2026-1015', tenantId: 'org_alpha', date: '2026-10-15', plan: 'Enterprise', seats: 60, overage: 0, amount: 18400, status: 'Paid', lineItems: [{ desc: 'Enterprise Platform Base (60 seats)', qty: 1, total: 18400 }] },
        { id: 'inv_2026_1001', number: 'INV-2026-1001', tenantId: 'org_beta', date: '2026-10-01', plan: 'Enterprise', seats: 100, overage: 640, amount: 25540, status: 'Paid', lineItems: [{ desc: 'Enterprise Platform Base (100 seats)', qty: 1, total: 24900 }, { desc: 'Encrypted Object Storage Add-on (320 GB)', qty: 1, total: 640 }] },
        { id: 'inv_2026_0915', number: 'INV-2026-0915', tenantId: 'org_alpha', date: '2026-09-15', plan: 'Enterprise', seats: 50, overage: 0, amount: 18400, status: 'Paid', lineItems: [{ desc: 'Enterprise Platform Base (50 seats)', qty: 1, total: 18400 }] }
      ],

      /* API Keys & Webhooks */
      apiKeys: [
        { id: 'key_01', tenantId: 'org_alpha', name: 'Production Telemetry Ingest', prefix: 'sk_live_9f4a...c81e', env: 'prod', scopes: ['read', 'write', 'webhooks'], createdAt: '2026-08-14', lastUsed: '4m ago', expiresAt: '2027-08-14', status: 'Active' },
        { id: 'key_02', tenantId: 'org_alpha', name: 'CI Feature Flag Sync', prefix: 'sk_live_3b21...a09d', env: 'staging', scopes: ['read', 'write'], createdAt: '2026-10-02', lastUsed: '1h ago', expiresAt: '2027-04-02', status: 'Active' },
        { id: 'key_03', tenantId: 'org_alpha', name: 'SIEM Read-Only Exporter', prefix: 'sk_live_7d80...f12a', env: 'prod', scopes: ['read'], createdAt: '2026-06-22', lastUsed: '12m ago', expiresAt: '2027-06-22', status: 'Active' },
        { id: 'key_04', tenantId: 'org_beta', name: 'EU Compliance Streamer', prefix: 'sk_live_6e19...b44c', env: 'prod', scopes: ['read', 'webhooks'], createdAt: '2026-09-10', lastUsed: '9m ago', expiresAt: '2027-09-10', status: 'Active' },
        { id: 'key_05', tenantId: 'org_gamma', name: 'Legacy Dispatch Worker', prefix: 'sk_live_1c05...d99b', env: 'dev', scopes: ['read', 'write'], createdAt: '2026-05-01', lastUsed: '19d ago', expiresAt: '2026-11-01', status: 'Revoked' }
      ],

      webhooks: [
        { id: 'wh_01', tenantId: 'org_alpha', url: 'https://hooks.workspace-alpha.example/v2/events', description: 'Primary SIEM & RBAC event bus', events: ['rbac.permission.update', 'flag.env.toggle', 'tenant.impersonation.start'], secretPrefix: 'whsec_wa_8f2a...91c0', status: 'Active', successRate: 99.8 },
        { id: 'wh_02', tenantId: 'org_alpha', url: 'https://billing.workspace-alpha.example/hooks/usage', description: 'Metered quota threshold notifications', events: ['quota.threshold.85', 'invoice.created', 'billing.plan.change'], secretPrefix: 'whsec_wa_4c1d...20b8', status: 'Active', successRate: 98.4 },
        { id: 'wh_03', tenantId: 'org_beta', url: 'https://events.workspace-beta.example/hooks', description: 'EU audit archive collector', events: ['rbac.permission.update', 'workspace.settings.update'], secretPrefix: 'whsec_wb_7a91...e34f', status: 'Active', successRate: 100.0 },
        { id: 'wh_04', tenantId: 'org_gamma', url: 'https://api.workspace-gamma.example/webhooks', description: 'Dispatch rollout listener', events: ['flag.rollout.update', 'flag.override.set'], secretPrefix: 'whsec_wg_2d04...77a1', status: 'Paused', successRate: 94.2 }
      ],

      webhookDeliveries: [
        { id: 'del_901', webhookId: 'wh_01', tenantId: 'org_alpha', event: 'rbac.permission.update', statusCode: 200, latencyMs: 112, timestamp: '2026-11-29T14:18:10Z', payload: { event: 'rbac.permission.update', tenant: 'workspace-alpha', actor: 'toma@workspace-alpha.example', outcome: 'denied' }, responseBody: '{"ok":true,"ingested_id":"siem_88421"}' },
        { id: 'del_902', webhookId: 'wh_02', tenantId: 'org_alpha', event: 'quota.threshold.85', statusCode: 502, latencyMs: 1840, timestamp: '2026-11-29T13:45:02Z', payload: { event: 'quota.threshold.85', tenant: 'workspace-alpha', resource: 'api', utilization: 84.2 }, responseBody: '<html>502 Bad Gateway — upstream billing worker timeout</html>' },
        { id: 'del_903', webhookId: 'wh_01', tenantId: 'org_alpha', event: 'flag.env.toggle', statusCode: 200, latencyMs: 89, timestamp: '2026-11-29T11:20:44Z', payload: { event: 'flag.env.toggle', flag: 'tenant_custom_domains', env: 'prod', enabled: true }, responseBody: '{"ok":true,"ingested_id":"siem_88390"}' },
        { id: 'del_904', webhookId: 'wh_03', tenantId: 'org_beta', event: 'workspace.settings.update', statusCode: 200, latencyMs: 74, timestamp: '2026-11-28T19:02:18Z', payload: { event: 'workspace.settings.update', tenant: 'workspace-beta', retentionDays: 730 }, responseBody: '{"status":"archived"}' },
        { id: 'del_905', webhookId: 'wh_04', tenantId: 'org_gamma', event: 'flag.rollout.update', statusCode: 408, latencyMs: 5002, timestamp: '2026-11-28T15:11:31Z', payload: { event: 'flag.rollout.update', flag: 'api_scoped_tokens_v2', rolloutPercent: 50 }, responseBody: '{"error":"request_timeout"}' }
      ],

      /* Integrations & SCIM Directory Sync */
      integrations: [
        { id: 'int_sso', name: 'SAML & SCIM Identity Sync', category: 'Identity & SSO', status: 'Connected', description: 'Enforce SAML 2.0 single sign-on and automatically sync directory groups into workspace RBAC roles.', config: { domain: 'idp.workspace-alpha.example', syncInterval: '15 min', lastSync: '6m ago' } },
        { id: 'int_chat', name: 'Team Chat Security Alerts', category: 'Alerting', status: 'Connected', description: 'Stream real-time RBAC denials, quota warnings, and production flag toggles into dedicated team chat channels.', config: { channel: '#sec-ops-alerts', syncInterval: 'Real-time', lastSync: '2m ago' } },
        { id: 'int_telemetry', name: 'Metrics & Log Telemetry', category: 'Observability', status: 'Connected', description: 'Forward p95 latency metrics, webhook error budgets, and immutable audit traces to your telemetry pipeline.', config: { site: 'telemetry.example', syncInterval: '1 min', lastSync: '1m ago' } },
        { id: 'int_billing', name: 'Billing Ledger Sync', category: 'Billing & Data', status: 'Connected', description: 'Synchronize plan tiers, seat overages, metered API billing records, and automated invoice receipts.', config: { account: 'acct_live_prod_01', syncInterval: 'Hourly', lastSync: '28m ago' } },
        { id: 'int_oidc', name: 'OIDC Directory Federation', category: 'Identity & SSO', status: 'Available', description: 'Provision enterprise workspaces with OIDC federation and automated seat deprovisioning.', config: { domain: '', syncInterval: '30 min', lastSync: 'Never' } },
        { id: 'int_paging', name: 'On-Call Incident Paging', category: 'Alerting', status: 'Available', description: 'Page on-call infrastructure engineers automatically when tenant SLA error budgets or 5xx thresholds breach.', config: { serviceKey: '', syncInterval: 'Real-time', lastSync: 'Never' } },
        { id: 'int_warehouse', name: 'Audit Data Warehouse Export', category: 'Billing & Data', status: 'Available', description: 'Replicate RFC-compliant security audit tables and tenant usage rollups directly into your analytics warehouse.', config: { warehouse: '', syncInterval: 'Daily', lastSync: 'Never' } },
        { id: 'int_cicd', name: 'CI/CD Deployment Annotations', category: 'Observability', status: 'Available', description: 'Annotate feature flag rollouts and production environment switches with commit SHAs and deployment metadata.', config: { org: '', syncInterval: 'On deploy', lastSync: 'Never' } }
      ],

      scimMappings: [
        { id: 'scim_1', provider: 'SAML & SCIM Identity Sync', externalGroup: 'idp:platform-owners', roleId: 'role_owner', syncedUsers: 3, active: true },
        { id: 'scim_2', provider: 'SAML & SCIM Identity Sync', externalGroup: 'idp:sec-governance', roleId: 'role_sec_admin', syncedUsers: 4, active: true },
        { id: 'scim_3', provider: 'SAML & SCIM Identity Sync', externalGroup: 'idp:release-eng', roleId: 'role_release_eng', syncedUsers: 5, active: true },
        { id: 'scim_4', provider: 'SAML & SCIM Identity Sync', externalGroup: 'idp:finops-analysts', roleId: 'role_billing', syncedUsers: 2, active: false }
      ],

      /* Alerts & Threshold Rules */
      alertRules: [
        { id: 'rule_01', name: 'High API Quota Pressure', metric: 'API Quota Utilization', operator: '>', threshold: '85%', window: '15 min', severity: 'Warning', channels: ['in_app', 'chat', 'email'], enabled: true },
        { id: 'rule_02', name: 'Repeated RBAC Escalation Denials', metric: 'Failed RBAC Mutations', operator: '>=', threshold: '3 events', window: '1 hour', severity: 'Critical', channels: ['in_app', 'chat', 'email', 'webhook'], enabled: true },
        { id: 'rule_03', name: 'Edge p95 Latency Degradation', metric: 'p95 Edge Latency', operator: '>', threshold: '110 ms', window: '5 min', severity: 'Warning', channels: ['in_app', 'chat'], enabled: true },
        { id: 'rule_04', name: 'Webhook 5xx Failure Spike', metric: 'Webhook 5xx Rate', operator: '>', threshold: '2.0%', window: '10 min', severity: 'Critical', channels: ['in_app', 'webhook'], enabled: false }
      ],

      routingMatrix: {
        security: { in_app: true, email: true, chat: true, webhook: true },
        quotas:   { in_app: true, email: true, chat: true, webhook: false },
        flags:    { in_app: true, email: false, chat: true, webhook: false },
        billing:  { in_app: true, email: true, chat: false, webhook: true }
      },

      alertHistory: [
        { id: 'al_501', ruleId: 'rule_02', tenantId: 'org_alpha', severity: 'Critical', title: 'Repeated RBAC privilege escalation attempts blocked', detail: '4 denied permission updates from 185.220.101.14 within 24 hours.', triggeredAt: '2026-11-29T14:22:10Z', status: 'Open', channelCount: 4 },
        { id: 'al_502', ruleId: 'rule_01', tenantId: 'org_gamma', severity: 'Warning', title: 'Workspace Gamma crossed 90% monthly API quota', detail: '4.55M of 5.0M requests consumed with 1 day remaining in cycle.', triggeredAt: '2026-11-29T10:14:00Z', status: 'Acknowledged', channelCount: 3 },
        { id: 'al_503', ruleId: 'rule_04', tenantId: 'org_alpha', severity: 'Warning', title: 'Billing webhook endpoint returned HTTP 502', detail: 'Delivery del_902 timed out after 1840ms; queued for replay.', triggeredAt: '2026-11-29T13:45:05Z', status: 'Open', channelCount: 2 },
        { id: 'al_504', ruleId: 'rule_03', tenantId: 'org_beta', severity: 'Warning', title: 'eu-central-1 transient latency spike recovered', detail: 'p95 peaked at 114ms for 6 minutes and stabilized at 52ms.', triggeredAt: '2026-11-27T18:30:00Z', status: 'Resolved', channelCount: 2 }
      ],

      /* Notification Center */
      notifications: [
        { id: 'not_1', category: 'Security', title: '4 failed RBAC permission changes detected', detail: 'Blocked privilege escalation attempts from 185.220.101.14 on Workspace Alpha.', timestamp: '2026-11-29T14:22:10Z', read: false, targetRoute: 'audit', tenantId: 'org_alpha' },
        { id: 'not_2', category: 'Delivery', title: 'Webhook delivery del_902 returned 502', detail: 'https://billing.workspace-alpha.example/hooks/usage failed and is ready to replay.', timestamp: '2026-11-29T13:45:05Z', read: false, targetRoute: 'developers', tenantId: 'org_alpha' },
        { id: 'not_3', category: 'Billing', title: 'Invoice INV-2026-1103 is open for Workspace Gamma', detail: '$7,110 total including $310 webhook burst overage.', timestamp: '2026-11-29T09:10:00Z', read: false, targetRoute: 'billing', tenantId: 'org_gamma' },
        { id: 'not_4', category: 'Delivery', title: 'Parity drift on Automated Custom Domain TLS', detail: 'Enabled in PROD while disabled in STAGING.', timestamp: '2026-11-28T16:40:00Z', read: true, targetRoute: 'flags', tenantId: 'org_alpha' }
      ],

      /* Operator Active Sessions & Workspace Onboarding Checklist */
      operatorSessions: [
        { id: 'sess_1', device: 'Desktop · Web Browser', location: 'San Francisco, US', ip: '198.51.100.42', current: true, lastActive: 'Active now' },
        { id: 'sess_2', device: 'Mobile · Web Browser', location: 'San Francisco, US', ip: '198.51.100.89', current: false, lastActive: '3h ago' },
        { id: 'sess_3', device: 'Server · CLI Token Runner', location: 'Ashburn, US (us-east-1)', ip: '203.0.113.18', current: false, lastActive: '1d ago' }
      ],

      onboardingChecklist: {
        dismissed: false,
        items: [
          { id: 'chk_sso', label: 'Enforce SAML 2.0 SSO & 2FA policy', desc: 'Verify identity provider and hardware MFA on Workspace Settings.', route: 'settings', done: true },
          { id: 'chk_rbac', label: 'Create a custom RBAC role & invite a teammate', desc: 'Configure granular Read/Write/Admin permissions and copy an invite link.', route: 'rbac', done: true },
          { id: 'chk_webhook', label: 'Register a signed webhook endpoint', desc: 'Subscribe to security or rollout topics and verify 200 OK delivery.', route: 'developers', done: false },
          { id: 'chk_alert', label: 'Configure a quota or RBAC alert rule', desc: 'Route threshold alerts to Chat, Email, or Webhook channels.', route: 'alerts', done: false },
          { id: 'chk_tenant', label: 'Launch a new organization with the setup wizard', desc: 'Run the 4-step tenant onboarding stepper to provision an isolated workspace.', route: 'tenants', done: false }
        ]
      },

      /* Cross-Tenant Applications Catalog */
      applications: [
        { id: 'app_console', name: 'Admin Console Web', slug: 'admin-console-web', tenantId: 'org_alpha', platform: 'Web', env: 'prod', status: 'Active', version: 'v3.14.2', latencyMs: 42, requests24h: 412000, owner: 'Maren Lindqvist' },
        { id: 'app_mobile', name: 'Customer Portal Mobile', slug: 'portal-mobile-app', tenantId: 'org_alpha', platform: 'iOS & Android', env: 'prod', status: 'Active', version: 'v2.9.0', latencyMs: 68, requests24h: 289000, owner: 'Priya Subramanian' },
        { id: 'app_win', name: 'Operations Desktop', slug: 'ops-win32-client', tenantId: 'org_beta', platform: 'Windows', env: 'prod', status: 'Active', version: 'v1.8.4', latencyMs: 51, requests24h: 194000, owner: 'Toma Alvarez' },
        { id: 'app_ingest', name: 'Telemetry Ingestion API', slug: 'telemetry-ingest-api', tenantId: 'org_beta', platform: 'API Service', env: 'prod', status: 'Active', version: 'v4.2.1', latencyMs: 24, requests24h: 890000, owner: 'Lukas Weber' },
        { id: 'app_sso', name: 'SSO Identity Broker', slug: 'sso-identity-broker', tenantId: 'org_gamma', platform: 'API Service', env: 'staging', status: 'Degraded', version: 'v2.1.0-rc3', latencyMs: 148, requests24h: 64000, owner: 'Priya Subramanian' },
        { id: 'app_partner', name: 'Partner SDK Sandbox', slug: 'partner-sdk-sandbox', tenantId: 'org_gamma', platform: 'Web', env: 'dev', status: 'Active', version: 'v1.4.0', latencyMs: 59, requests24h: 32000, owner: 'Lukas Weber' },
        { id: 'app_siem', name: 'Audit SIEM Connector', slug: 'audit-siem-connector', tenantId: 'org_delta', platform: 'API Service', env: 'prod', status: 'Maintenance', version: 'v1.2.7', latencyMs: 92, requests24h: 18500, owner: 'Toma Alvarez' },
        { id: 'app_flags', name: 'Edge Flag Evaluator', slug: 'edge-flag-evaluator', tenantId: 'org_alpha', platform: 'API Service', env: 'prod', status: 'Active', version: 'v5.0.3', latencyMs: 11, requests24h: 1240000, owner: 'Maren Lindqvist' }
      ],

      recentRoutes: ['overview', 'applications', 'users', 'tenants'],

      /* Saved Table Filter Views */
      savedViews: {
        tenants: [
          { id: 'sv_t1', name: 'Enterprise Active', filters: { plan: 'Enterprise', status: 'Active', search: '' } },
          { id: 'sv_t2', name: 'Trial Accounts', filters: { plan: 'all', status: 'Trial', search: '' } }
        ],
        audit: [
          { id: 'sv_a1', name: 'Denied RBAC Events', filters: { category: 'rbac', outcome: 'denied', days: '7', scope: 'all', actor: 'all', search: '' } },
          { id: 'sv_a2', name: 'Flag Changes (30d)', filters: { category: 'flags', outcome: 'all', days: '30', scope: 'all', actor: 'all', search: '' } }
        ]
      }
    };
  }

  var state = createSeedState();
  var listeners = [];

  function loadState() {
    try {
      var raw = global.localStorage && global.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && parsed.version === 2 && Array.isArray(parsed.tenants) && Array.isArray(parsed.auditLogs)) {
          var seed = createSeedState();
          /* Gracefully hydrate any newly added collections for existing saved sessions */
          Object.keys(seed).forEach(function (k) {
            if (parsed[k] === undefined) {
              parsed[k] = seed[k];
            }
          });
          state = parsed;
        }
      }
    } catch (e) {
      /* Safe in-memory fallback */
    }
  }

  function persistState() {
    try {
      if (global.localStorage) {
        global.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      }
    } catch (e) {
      /* Safe in-memory fallback */
    }
  }

  function notify() {
    persistState();
    for (var i = 0; i < listeners.length; i++) {
      try {
        listeners[i](state);
      } catch (err) {
        /* isolate subscriber errors */
      }
    }
  }

  function uid(prefix) {
    return prefix + '_' + Math.random().toString(36).slice(2, 8);
  }

  function nowIso() {
    /* Anchored smoothly to current date so 7-day audit filters remain consistent */
    var d = new Date();
    return d.toISOString().replace(/\.\d{3}Z$/, 'Z');
  }

  function nowShortUtc() {
    var iso = nowIso();
    return iso.slice(0, 10) + ' ' + iso.slice(11, 16) + ' UTC';
  }

  loadState();

  var LoamStore = {
    STORAGE_KEY: STORAGE_KEY,
    NAV_ITEMS: NAV_ITEMS,
    RBAC_MODULES: RBAC_MODULES,
    RBAC_ACTIONS: RBAC_ACTIONS,

    getState: function () {
      return state;
    },

    subscribe: function (fn) {
      if (typeof fn === 'function') listeners.push(fn);
      return function () {
        listeners = listeners.filter(function (f) { return f !== fn; });
      };
    },

    resetDemo: function () {
      state = createSeedState();
      notify();
      return state;
    },

    getActiveTenant: function () {
      var tid = state.impersonatingTenantId || state.activeTenantId;
      return state.tenants.find(function (t) { return t.id === tid; }) || state.tenants[0];
    },

    getTenant: function (id) {
      return state.tenants.find(function (t) { return t.id === id; }) || null;
    },

    getRole: function (id) {
      return state.roles.find(function (r) { return r.id === id; }) || state.roles[0];
    },

    getTenantMembers: function (tenantId) {
      var tid = tenantId || this.getActiveTenant().id;
      return state.members.filter(function (m) { return m.tenantId === tid; });
    },

    getTenantInvitations: function (tenantId) {
      var tid = tenantId || this.getActiveTenant().id;
      return state.invitations.filter(function (i) { return i.tenantId === tid; });
    },

    getTenantAuditLogs: function (tenantId) {
      if (!tenantId || tenantId === 'all') return state.auditLogs.slice();
      return state.auditLogs.filter(function (l) { return l.tenantId === tenantId; });
    },

    getApplications: function (tenantId) {
      var list = Array.isArray(state.applications) ? state.applications : [];
      if (!tenantId || tenantId === 'all') return list.slice();
      return list.filter(function (a) { return a.tenantId === tenantId; });
    },

    addApplication: function (payload) {
      if (!Array.isArray(state.applications)) state.applications = [];
      var name = String(payload.name || '').trim();
      if (!name) return null;
      var slug = String(payload.slug || name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'new-app');
      var app = {
        id: uid('app'),
        name: name,
        slug: slug,
        tenantId: payload.tenantId || this.getActiveTenant().id,
        platform: payload.platform || 'Web',
        env: payload.env || 'prod',
        status: payload.status || 'Active',
        version: payload.version || 'v1.0.0',
        latencyMs: 38,
        requests24h: 0,
        owner: state.operator ? state.operator.name : 'Platform Owner'
      };
      state.applications.unshift(app);
      notify();
      return app;
    },

    getAllUsers: function () {
      var self = this;
      var members = (state.members || []).map(function (m) {
        var t = self.getTenant(m.tenantId);
        var r = self.getRole(m.roleId);
        return {
          id: m.id,
          name: m.name,
          email: m.email,
          tenantId: m.tenantId,
          tenantName: t ? t.name : m.tenantId,
          roleId: m.roleId,
          roleName: r ? r.name : m.roleId,
          mfa: !!m.mfa,
          status: m.status || 'Active',
          lastActive: m.lastActive || 'Today',
          isInvite: false
        };
      });
      var invites = (state.invitations || []).map(function (inv) {
        var t = self.getTenant(inv.tenantId);
        var r = self.getRole(inv.roleId);
        return {
          id: inv.id,
          name: inv.email.split('@')[0],
          email: inv.email,
          tenantId: inv.tenantId,
          tenantName: t ? t.name : inv.tenantId,
          roleId: inv.roleId,
          roleName: r ? r.name : inv.roleId,
          mfa: false,
          status: 'Invited',
          lastActive: inv.sentAt || 'Pending',
          isInvite: true
        };
      });
      return members.concat(invites);
    },

    getRecentRoutes: function () {
      var raw = Array.isArray(state.recentRoutes) ? state.recentRoutes : [];
      var validIds = NAV_ITEMS.map(function (n) { return n.id; });
      return raw.filter(function (id) { return validIds.indexOf(id) !== -1; }).slice(0, 5);
    },

    recordRecentRoute: function (routeId) {
      if (!routeId) return;
      var validIds = NAV_ITEMS.map(function (n) { return n.id; });
      if (validIds.indexOf(routeId) === -1) return;
      var prev = Array.isArray(state.recentRoutes) ? state.recentRoutes : [];
      var next = [routeId].concat(prev.filter(function (id) { return id !== routeId; })).slice(0, 5);
      if (JSON.stringify(prev) === JSON.stringify(next)) return;
      state.recentRoutes = next;
      persistState();
    },

    recordAudit: function (entry) {
      var tenant = this.getActiveTenant();
      var item = Object.assign({
        id: uid('aud'),
        timestamp: nowIso(),
        tenantId: tenant ? tenant.id : 'org_alpha',
        actor: state.operator.name,
        actorRole: state.operator.role,
        ip: state.operator.ip,
        env: state.activeEnv || 'prod',
        category: 'settings',
        action: 'workspace.update',
        resource: 'workspace:' + (tenant ? tenant.slug : 'default'),
        outcome: 'success',
        summary: 'Updated workspace configuration.',
        diff: { before: {}, after: {} }
      }, entry || {});
      state.auditLogs.unshift(item);
      return item;
    },

    /* Workspace & Environment Switching */
    switchTenant: function (tenantId) {
      var target = this.getTenant(tenantId);
      if (!target) return null;
      var prev = this.getActiveTenant();
      state.activeTenantId = target.id;
      state.impersonatingTenantId = null;
      this.recordAudit({
        tenantId: target.id,
        category: 'tenants',
        action: 'workspace.context.switch',
        resource: 'tenant:' + target.slug,
        summary: 'Switched active workspace scope from ' + (prev ? prev.name : 'None') + ' to ' + target.name + '.',
        diff: {
          before: { activeTenantId: prev ? prev.id : null },
          after: { activeTenantId: target.id }
        }
      });
      notify();
      return target;
    },

    setEnvironment: function (env) {
      if (['dev', 'staging', 'prod'].indexOf(env) === -1) return;
      state.activeEnv = env;
      notify();
    },

    toggleSidebar: function (collapsed) {
      state.sidebarCollapsed = typeof collapsed === 'boolean' ? collapsed : !state.sidebarCollapsed;
      notify();
    },

    /* Tenant Impersonation */
    startImpersonation: function (tenantId) {
      var target = this.getTenant(tenantId);
      if (!target) return null;
      state.impersonatingTenantId = target.id;
      this.recordAudit({
        tenantId: target.id,
        category: 'tenants',
        action: 'tenant.impersonation.start',
        resource: 'tenant:' + target.slug,
        summary: 'Entered scoped admin impersonation session for ' + target.name + '.',
        diff: {
          before: { impersonatingTenantId: null },
          after: { impersonatingTenantId: target.id, operator: state.operator.email }
        }
      });
      notify();
      return target;
    },

    stopImpersonation: function () {
      var prevId = state.impersonatingTenantId;
      if (!prevId) return;
      var prev = this.getTenant(prevId);
      state.impersonatingTenantId = null;
      this.recordAudit({
        tenantId: prevId,
        category: 'tenants',
        action: 'tenant.impersonation.end',
        resource: 'tenant:' + (prev ? prev.slug : prevId),
        summary: 'Exited admin impersonation session for ' + (prev ? prev.name : prevId) + '.',
        diff: {
          before: { impersonatingTenantId: prevId },
          after: { impersonatingTenantId: null }
        }
      });
      notify();
    },

    /* Tenants CRUD & Bulk Actions */
    addTenant: function (data) {
      var name = (data.name || 'New Workspace').trim();
      var slug = (data.slug || name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')) || uid('org');
      var parts = name.split(/\s+/);
      var mono = (parts.length > 1 ? parts[0][0] + parts[1][0] : name.slice(0, 2)).toUpperCase();
      var planMrr = { Enterprise: 18000, Scale: 6500, Growth: 2400 };
      var planSeats = { Enterprise: 80, Scale: 30, Growth: 15 };
      var plan = data.plan || 'Scale';

      var tenant = {
        id: uid('org'),
        name: name,
        slug: slug,
        monogram: mono,
        plan: plan,
        mrr: Number(data.mrr) || planMrr[plan] || 4800,
        status: data.status || 'Active',
        region: data.region || 'us-east-1',
        domain: data.domain || ('app.' + slug + '.example'),
        subdomain: slug,
        supportEmail: 'admin@' + slug + '.example',
        webhookUrl: 'https://hooks.' + slug + '.example/events',
        createdAt: nowIso().slice(0, 10),
        uptimePct: 100.0,
        errorBudgetPct: 100,
        p95LatencyMs: 58,
        seatLimit: planSeats[plan] || 25,
        quotas: {
          api: { used: 120000, limit: plan === 'Enterprise' ? 15000000 : 5000000, unit: 'req/mo' },
          storage: { used: 12, limit: plan === 'Enterprise' ? 500 : 200, unit: 'GB' },
          webhooks: { used: 4200, limit: 150000, unit: 'events' }
        },
        dailyApiSeries: [10, 14, 18, 22, 26, 20, 18, 28, 34, 40, 44, 52, 58, 64],
        security: {
          ssoEnforced: plan === 'Enterprise',
          ssoProvider: plan === 'Enterprise' ? 'SAML 2.0 Identity Provider' : 'OIDC Enterprise Federation',
          mfaRequired: true,
          sessionTimeoutHours: 12,
          auditRetentionDays: plan === 'Enterprise' ? 365 : 90,
          ipAllowlist: ''
        }
      };

      state.tenants.unshift(tenant);
      /* Seed owner member */
      state.members.unshift({
        id: uid('m'),
        tenantId: tenant.id,
        name: state.operator.name,
        email: 'admin@' + slug + '.example',
        roleId: 'role_owner',
        status: 'Active',
        mfa: true,
        lastActive: 'Just now'
      });

      this.recordAudit({
        tenantId: tenant.id,
        category: 'tenants',
        action: 'tenant.provision',
        resource: 'tenant:' + tenant.slug,
        summary: 'Provisioned new ' + tenant.plan + ' organization "' + tenant.name + '" in ' + tenant.region + '.',
        diff: {
          before: null,
          after: { id: tenant.id, name: tenant.name, plan: tenant.plan, region: tenant.region, mrr: tenant.mrr }
        }
      });
      notify();
      return tenant;
    },

    bulkUpdateTenantsStatus: function (tenantIds, newStatus) {
      var changed = [];
      tenantIds.forEach(function (id) {
        var t = state.tenants.find(function (x) { return x.id === id; });
        if (t && t.status !== newStatus) {
          changed.push({ id: t.id, name: t.name, prev: t.status, next: newStatus });
          t.status = newStatus;
        }
      });
      if (changed.length) {
        this.recordAudit({
          category: 'tenants',
          action: 'tenant.bulk.status',
          resource: 'tenants:' + changed.length + '_records',
          summary: 'Bulk updated ' + changed.length + ' organization(s) to status ' + newStatus + '.',
          diff: {
            before: changed.map(function (c) { return { tenant: c.name, status: c.prev }; }),
            after: changed.map(function (c) { return { tenant: c.name, status: c.next }; })
          }
        });
        notify();
      }
      return changed.length;
    },

    deleteTenant: function (tenantId) {
      if (state.tenants.length <= 1) return false;
      var target = this.getTenant(tenantId);
      if (!target) return false;
      state.tenants = state.tenants.filter(function (t) { return t.id !== tenantId; });
      if (state.activeTenantId === tenantId) {
        state.activeTenantId = state.tenants[0].id;
      }
      if (state.impersonatingTenantId === tenantId) {
        state.impersonatingTenantId = null;
      }
      this.recordAudit({
        tenantId: state.activeTenantId,
        category: 'tenants',
        action: 'tenant.delete',
        resource: 'tenant:' + target.slug,
        summary: 'Permanently deleted organization "' + target.name + '" and revoked scoped credentials.',
        diff: {
          before: { id: target.id, name: target.name, plan: target.plan, status: target.status },
          after: { deleted: true }
        }
      });
      notify();
      return true;
    },

    /* RBAC: Roles, Permissions, Members & Invitations */
    createRole: function (data) {
      var perms = {};
      RBAC_MODULES.forEach(function (mod) {
        perms[mod.id] = {
          read: true,
          write: !!(data.defaultWrite),
          admin: false,
          billing: false
        };
      });
      var role = {
        id: uid('role'),
        name: (data.name || 'Custom Role').trim(),
        description: (data.description || 'Custom scoped workspace role.').trim(),
        system: false,
        permissions: perms
      };
      state.roles.push(role);
      this.recordAudit({
        category: 'rbac',
        action: 'rbac.role.create',
        resource: 'role:' + role.id,
        summary: 'Created custom RBAC role "' + role.name + '".',
        diff: {
          before: null,
          after: { id: role.id, name: role.name, description: role.description }
        }
      });
      notify();
      return role;
    },

    toggleRolePermission: function (roleId, moduleId, actionKey) {
      var role = state.roles.find(function (r) { return r.id === roleId; });
      if (!role || !role.permissions[moduleId]) return null;
      var beforeVal = !!role.permissions[moduleId][actionKey];
      var afterVal = !beforeVal;
      role.permissions[moduleId][actionKey] = afterVal;
      this.recordAudit({
        category: 'rbac',
        action: 'rbac.permission.update',
        resource: 'role:' + role.name + '/' + moduleId,
        summary: (afterVal ? 'Granted ' : 'Revoked ') + actionKey.toUpperCase() + ' on ' + moduleId + ' for role "' + role.name + '".',
        diff: {
          before: { role: role.name, module: moduleId, permission: actionKey, allowed: beforeVal },
          after: { role: role.name, module: moduleId, permission: actionKey, allowed: afterVal }
        }
      });
      notify();
      return role;
    },

    inviteMember: function (email, roleId) {
      var tenant = this.getActiveTenant();
      var role = this.getRole(roleId);
      var token = 'inv_' + tenant.slug.slice(0, 4) + '_' + Math.random().toString(36).slice(2, 10);
      var invite = {
        id: uid('inv'),
        tenantId: tenant.id,
        email: email.trim().toLowerCase(),
        roleId: role.id,
        invitedBy: state.operator.name,
        sentAt: nowIso().slice(0, 10),
        expiresAt: '2026-12-06',
        token: token
      };
      state.invitations.unshift(invite);
      this.recordAudit({
        tenantId: tenant.id,
        category: 'rbac',
        action: 'rbac.invite.create',
        resource: 'invite:' + invite.email,
        summary: 'Invited ' + invite.email + ' to ' + tenant.name + ' with role "' + role.name + '".',
        diff: {
          before: null,
          after: { email: invite.email, role: role.name, token: invite.token }
        }
      });
      notify();
      return invite;
    },

    revokeInvitation: function (inviteId) {
      var inv = state.invitations.find(function (i) { return i.id === inviteId; });
      if (!inv) return;
      state.invitations = state.invitations.filter(function (i) { return i.id !== inviteId; });
      this.recordAudit({
        tenantId: inv.tenantId,
        category: 'rbac',
        action: 'rbac.invite.revoke',
        resource: 'invite:' + inv.email,
        summary: 'Revoked pending workspace invitation for ' + inv.email + '.',
        diff: {
          before: { email: inv.email, roleId: inv.roleId, status: 'Pending' },
          after: { status: 'Revoked' }
        }
      });
      notify();
    },

    acceptInvitationDemo: function (inviteId) {
      var inv = state.invitations.find(function (i) { return i.id === inviteId; });
      if (!inv) return null;
      state.invitations = state.invitations.filter(function (i) { return i.id !== inviteId; });
      var nameGuess = inv.email.split('@')[0].split(/[._-]/).map(function (p) {
        return p ? p.charAt(0).toUpperCase() + p.slice(1) : '';
      }).join(' ');
      var member = {
        id: uid('m'),
        tenantId: inv.tenantId,
        name: nameGuess || inv.email,
        email: inv.email,
        roleId: inv.roleId,
        status: 'Active',
        mfa: true,
        lastActive: 'Just now'
      };
      state.members.unshift(member);
      this.recordAudit({
        tenantId: inv.tenantId,
        category: 'rbac',
        action: 'rbac.invite.accept',
        resource: 'member:' + member.email,
        summary: member.name + ' accepted workspace invitation and joined as ' + this.getRole(member.roleId).name + '.',
        diff: {
          before: { invitation: inv.token, status: 'Pending' },
          after: { memberId: member.id, roleId: member.roleId, status: 'Active' }
        }
      });
      notify();
      return member;
    },

    updateMemberRole: function (memberId, newRoleId) {
      var m = state.members.find(function (x) { return x.id === memberId; });
      if (!m || m.roleId === newRoleId) return;
      var oldRole = this.getRole(m.roleId);
      var newRole = this.getRole(newRoleId);
      m.roleId = newRoleId;
      this.recordAudit({
        tenantId: m.tenantId,
        category: 'rbac',
        action: 'rbac.role.assign',
        resource: 'member:' + m.email,
        summary: 'Changed role for ' + m.name + ' from "' + oldRole.name + '" to "' + newRole.name + '".',
        diff: {
          before: { member: m.email, role: oldRole.name },
          after: { member: m.email, role: newRole.name }
        }
      });
      notify();
    },

    bulkUpdateMembers: function (memberIds, patch) {
      var updated = [];
      var self = this;
      memberIds.forEach(function (id) {
        var m = state.members.find(function (x) { return x.id === id; });
        if (!m) return;
        var prev = { email: m.email, roleId: m.roleId, status: m.status };
        if (patch.roleId) m.roleId = patch.roleId;
        if (patch.status) m.status = patch.status;
        updated.push({ prev: prev, next: { email: m.email, roleId: m.roleId, status: m.status } });
      });
      if (updated.length) {
        this.recordAudit({
          category: 'rbac',
          action: 'rbac.members.bulk_update',
          resource: 'members:' + updated.length + '_seats',
          summary: 'Bulk updated ' + updated.length + ' workspace member(s)' +
            (patch.roleId ? ' to role ' + self.getRole(patch.roleId).name : '') +
            (patch.status ? ' to status ' + patch.status : '') + '.',
          diff: {
            before: updated.map(function (u) { return u.prev; }),
            after: updated.map(function (u) { return u.next; })
          }
        });
        notify();
      }
      return updated.length;
    },

    /* Feature Flags & Environments */
    createFlag: function (data) {
      var key = (data.key || 'new_feature_flag').toLowerCase().replace(/[^a-z0-9_]+/g, '_');
      var flag = {
        id: uid('ff'),
        key: key,
        name: (data.name || key).trim(),
        description: (data.description || 'Staged workspace capability toggle.').trim(),
        owner: state.operator.name,
        environments: { dev: true, staging: !!data.staging, prod: !!data.prod },
        rolloutPercent: Number(data.rolloutPercent) || 0,
        overrides: {},
        updatedAt: nowShortUtc()
      };
      state.featureFlags.unshift(flag);
      this.recordAudit({
        category: 'flags',
        action: 'flag.create',
        resource: 'flag:' + flag.key,
        summary: 'Created feature flag "' + flag.key + '" (rollout ' + flag.rolloutPercent + '%).',
        diff: {
          before: null,
          after: { key: flag.key, environments: flag.environments, rolloutPercent: flag.rolloutPercent }
        }
      });
      notify();
      return flag;
    },

    toggleFlagEnv: function (flagId, env) {
      var flag = state.featureFlags.find(function (f) { return f.id === flagId; });
      if (!flag || ['dev', 'staging', 'prod'].indexOf(env) === -1) return null;
      var before = !!flag.environments[env];
      var after = !before;
      flag.environments[env] = after;
      flag.updatedAt = nowShortUtc();
      this.recordAudit({
        env: env,
        category: 'flags',
        action: 'flag.env.toggle',
        resource: 'flag:' + flag.key,
        summary: (after ? 'Enabled ' : 'Disabled ') + flag.key + ' in ' + env.toUpperCase() + ' environment.',
        diff: {
          before: { key: flag.key, environment: env, enabled: before },
          after: { key: flag.key, environment: env, enabled: after }
        }
      });
      notify();
      return flag;
    },

    setFlagRollout: function (flagId, percent) {
      var flag = state.featureFlags.find(function (f) { return f.id === flagId; });
      if (!flag) return null;
      var clamped = Math.max(0, Math.min(100, Math.round(Number(percent) || 0)));
      if (flag.rolloutPercent === clamped) return flag;
      var before = flag.rolloutPercent;
      flag.rolloutPercent = clamped;
      flag.updatedAt = nowShortUtc();
      this.recordAudit({
        env: state.activeEnv,
        category: 'flags',
        action: 'flag.rollout.update',
        resource: 'flag:' + flag.key,
        summary: 'Updated tenant rollout for "' + flag.key + '" from ' + before + '% to ' + clamped + '%.',
        diff: {
          before: { key: flag.key, rolloutPercent: before },
          after: { key: flag.key, rolloutPercent: clamped }
        }
      });
      notify();
      return flag;
    },

    setFlagOverride: function (flagId, tenantId, rule) {
      var flag = state.featureFlags.find(function (f) { return f.id === flagId; });
      var tenant = this.getTenant(tenantId);
      if (!flag || !tenant) return null;
      var beforeRule = flag.overrides[tenantId] || 'inherit';
      if (!rule || rule === 'inherit') {
        delete flag.overrides[tenantId];
      } else {
        flag.overrides[tenantId] = rule;
      }
      flag.updatedAt = nowShortUtc();
      this.recordAudit({
        tenantId: tenantId,
        category: 'flags',
        action: 'flag.override.set',
        resource: 'flag:' + flag.key + '/' + tenant.slug,
        summary: 'Set tenant override for "' + flag.key + '" on ' + tenant.name + ' to ' + (rule || 'inherit') + '.',
        diff: {
          before: { tenant: tenant.slug, rule: beforeRule },
          after: { tenant: tenant.slug, rule: rule || 'inherit' }
        }
      });
      notify();
      return flag;
    },

    /* Workspace Settings & Danger Zone */
    updateTenantSettings: function (tenantId, patch, summaryMsg) {
      var t = this.getTenant(tenantId || this.getActiveTenant().id);
      if (!t) return null;
      var before = {
        name: t.name,
        domain: t.domain,
        subdomain: t.subdomain,
        supportEmail: t.supportEmail,
        webhookUrl: t.webhookUrl,
        security: Object.assign({}, t.security)
      };
      if (patch.security) {
        Object.assign(t.security, patch.security);
      }
      ['name', 'domain', 'subdomain', 'supportEmail', 'webhookUrl', 'region'].forEach(function (k) {
        if (patch[k] !== undefined) t[k] = patch[k];
      });
      var after = {
        name: t.name,
        domain: t.domain,
        subdomain: t.subdomain,
        supportEmail: t.supportEmail,
        webhookUrl: t.webhookUrl,
        security: Object.assign({}, t.security)
      };
      this.recordAudit({
        tenantId: t.id,
        category: 'settings',
        action: 'workspace.settings.update',
        resource: 'tenant:' + t.slug,
        summary: summaryMsg || ('Updated workspace settings & security policy for ' + t.name + '.'),
        diff: { before: before, after: after }
      });
      notify();
      return t;
    },

    rotateApiKeys: function (tenantId) {
      var t = this.getTenant(tenantId || this.getActiveTenant().id);
      if (!t) return null;
      var newPrefix = 'sk_live_' + Math.random().toString(36).slice(2, 10);
      this.recordAudit({
        tenantId: t.id,
        category: 'settings',
        action: 'security.keys.rotate',
        resource: 'tenant:' + t.slug + '/api-keys',
        summary: 'Rotated all active production API signing keys for ' + t.name + '.',
        diff: {
          before: { keyGeneration: 'v4-prev', activeKeys: 3 },
          after: { keyGeneration: 'v5-rotated', primaryPrefix: newPrefix, revokedPrevious: true }
        }
      });
      notify();
      return newPrefix;
    },

    purgeStagingData: function (tenantId) {
      var t = this.getTenant(tenantId || this.getActiveTenant().id);
      if (!t) return null;
      t.quotas.webhooks.used = Math.max(0, Math.round(t.quotas.webhooks.used * 0.45));
      this.recordAudit({
        tenantId: t.id,
        env: 'staging',
        category: 'settings',
        action: 'workspace.staging.purge',
        resource: 'tenant:' + t.slug + '/staging',
        summary: 'Purged staging webhook queues and ephemeral test records for ' + t.name + '.',
        diff: {
          before: { stagingRecords: 'retained' },
          after: { stagingRecords: 'purged', webhooksCleared: true }
        }
      });
      notify();
      return t;
    },

    /* Billing & Subscriptions */
    getBillingProfile: function (tenantId) {
      var tid = tenantId || this.getActiveTenant().id;
      if (!state.billingProfiles[tid]) {
        var t = this.getTenant(tid);
        state.billingProfiles[tid] = {
          cycle: 'monthly',
          cardBrand: 'Corporate Card',
          cardLast4: '4242',
          cardExp: '12/2028',
          taxId: 'US-00-0000000',
          billingEmail: t ? t.supportEmail : 'billing@workspace-admin.example',
          nextRenewal: '2026-12-28'
        };
      }
      return state.billingProfiles[tid];
    },

    changeTenantPlan: function (tenantId, newPlan, newCycle, seatLimit) {
      var t = this.getTenant(tenantId || this.getActiveTenant().id);
      if (!t) return null;
      var prof = this.getBillingProfile(t.id);
      var baseRates = { Growth: 2400, Scale: 6800, Enterprise: 18400 };
      var defaultSeats = { Growth: 15, Scale: 30, Enterprise: 60 };
      var prev = { plan: t.plan, cycle: prof.cycle, mrr: t.mrr, seatLimit: t.seatLimit };
      var base = baseRates[newPlan] || t.mrr;
      var targetSeats = Number(seatLimit) || defaultSeats[newPlan] || t.seatLimit;
      var extraSeats = Math.max(0, targetSeats - (defaultSeats[newPlan] || 15));
      var gross = base + extraSeats * 45;
      var finalMrr = newCycle === 'annual' ? Math.round(gross * 0.85) : gross;

      t.plan = newPlan;
      t.seatLimit = targetSeats;
      t.mrr = finalMrr;
      prof.cycle = newCycle || prof.cycle;

      this.recordAudit({
        tenantId: t.id,
        category: 'billing',
        action: 'billing.plan.change',
        resource: 'subscription:' + t.slug,
        summary: 'Updated subscription for ' + t.name + ' to ' + newPlan + ' (' + prof.cycle + ', ' + targetSeats + ' seats, $' + finalMrr + '/mo).',
        diff: { before: prev, after: { plan: t.plan, cycle: prof.cycle, mrr: t.mrr, seatLimit: t.seatLimit } }
      });
      notify();
      return t;
    },

    updateBillingProfile: function (tenantId, patch) {
      var t = this.getTenant(tenantId || this.getActiveTenant().id);
      if (!t) return null;
      var prof = this.getBillingProfile(t.id);
      var before = Object.assign({}, prof);
      Object.assign(prof, patch || {});
      this.recordAudit({
        tenantId: t.id,
        category: 'billing',
        action: 'billing.profile.update',
        resource: 'billing:' + t.slug,
        summary: 'Updated billing contact and payment details for ' + t.name + '.',
        diff: { before: before, after: Object.assign({}, prof) }
      });
      notify();
      return prof;
    },

    markInvoicePaid: function (invoiceId) {
      var inv = state.invoices.find(function (i) { return i.id === invoiceId; });
      if (!inv || inv.status === 'Paid') return inv;
      inv.status = 'Paid';
      this.recordAudit({
        tenantId: inv.tenantId,
        category: 'billing',
        action: 'billing.invoice.paid',
        resource: 'invoice:' + inv.number,
        summary: 'Settled open invoice ' + inv.number + ' ($' + inv.amount + ').',
        diff: { before: { status: 'Open' }, after: { status: 'Paid', amount: inv.amount } }
      });
      notify();
      return inv;
    },

    /* API Keys & Webhooks */
    createApiKey: function (data) {
      var tenant = this.getActiveTenant();
      var rawToken = 'sk_' + (data.env === 'prod' ? 'live' : 'test') + '_' +
        Math.random().toString(36).slice(2, 10) + Math.random().toString(36).slice(2, 12);
      var prefix = rawToken.slice(0, 12) + '...' + rawToken.slice(-4);
      var key = {
        id: uid('key'),
        tenantId: tenant.id,
        name: (data.name || 'Scoped API Key').trim(),
        prefix: prefix,
        env: data.env || state.activeEnv || 'prod',
        scopes: (data.scopes && data.scopes.length) ? data.scopes.slice() : ['read'],
        createdAt: nowIso().slice(0, 10),
        lastUsed: 'Never',
        expiresAt: data.expiresAt || '2027-11-29',
        status: 'Active'
      };
      state.apiKeys.unshift(key);
      this.recordAudit({
        tenantId: tenant.id,
        env: key.env,
        category: 'settings',
        action: 'api_key.create',
        resource: 'key:' + key.prefix,
        summary: 'Issued scoped API key "' + key.name + '" (' + key.scopes.join(', ') + ').',
        diff: { before: null, after: { name: key.name, prefix: key.prefix, scopes: key.scopes, env: key.env } }
      });
      notify();
      return { key: key, rawSecret: rawToken };
    },

    revokeApiKey: function (keyId) {
      var k = state.apiKeys.find(function (x) { return x.id === keyId; });
      if (!k || k.status === 'Revoked') return k;
      k.status = 'Revoked';
      this.recordAudit({
        tenantId: k.tenantId,
        env: k.env,
        category: 'settings',
        action: 'api_key.revoke',
        resource: 'key:' + k.prefix,
        summary: 'Revoked API key "' + k.name + '" (' + k.prefix + ').',
        diff: { before: { status: 'Active' }, after: { status: 'Revoked' } }
      });
      notify();
      return k;
    },

    createWebhook: function (data) {
      var tenant = this.getActiveTenant();
      var secret = 'whsec_' + tenant.slug.slice(0, 2) + '_' + Math.random().toString(36).slice(2, 12);
      var wh = {
        id: uid('wh'),
        tenantId: tenant.id,
        url: (data.url || '').trim(),
        description: (data.description || 'Custom event subscription').trim(),
        events: (data.events && data.events.length) ? data.events.slice() : ['rbac.permission.update'],
        secretPrefix: secret.slice(0, 13) + '...' + secret.slice(-4),
        status: 'Active',
        successRate: 100.0
      };
      state.webhooks.unshift(wh);
      var chk = state.onboardingChecklist.items.find(function (i) { return i.id === 'chk_webhook'; });
      if (chk) chk.done = true;
      this.recordAudit({
        tenantId: tenant.id,
        category: 'settings',
        action: 'webhook.create',
        resource: 'webhook:' + wh.id,
        summary: 'Registered webhook endpoint ' + wh.url + ' (' + wh.events.length + ' topics).',
        diff: { before: null, after: { url: wh.url, events: wh.events } }
      });
      notify();
      return { webhook: wh, rawSecret: secret };
    },

    toggleWebhook: function (webhookId) {
      var wh = state.webhooks.find(function (x) { return x.id === webhookId; });
      if (!wh) return null;
      var before = wh.status;
      wh.status = wh.status === 'Active' ? 'Paused' : 'Active';
      this.recordAudit({
        tenantId: wh.tenantId,
        category: 'settings',
        action: 'webhook.status.toggle',
        resource: 'webhook:' + wh.id,
        summary: (wh.status === 'Active' ? 'Resumed ' : 'Paused ') + 'webhook endpoint ' + wh.url + '.',
        diff: { before: { status: before }, after: { status: wh.status } }
      });
      notify();
      return wh;
    },

    rotateWebhookSecret: function (webhookId) {
      var wh = state.webhooks.find(function (x) { return x.id === webhookId; });
      if (!wh) return null;
      var oldPrefix = wh.secretPrefix;
      var secret = 'whsec_' + Math.random().toString(36).slice(2, 14);
      wh.secretPrefix = secret.slice(0, 13) + '...' + secret.slice(-4);
      this.recordAudit({
        tenantId: wh.tenantId,
        category: 'settings',
        action: 'webhook.secret.rotate',
        resource: 'webhook:' + wh.id,
        summary: 'Rotated HMAC signing secret for webhook ' + wh.url + '.',
        diff: { before: { secretPrefix: oldPrefix }, after: { secretPrefix: wh.secretPrefix } }
      });
      notify();
      return { webhook: wh, rawSecret: secret };
    },

    sendTestWebhook: function (webhookId) {
      var wh = state.webhooks.find(function (x) { return x.id === webhookId; });
      if (!wh) return null;
      var del = {
        id: uid('del'),
        webhookId: wh.id,
        tenantId: wh.tenantId,
        event: wh.events[0] || 'ping.test',
        statusCode: 200,
        latencyMs: 62 + Math.floor(Math.random() * 58),
        timestamp: nowIso(),
        payload: { event: wh.events[0] || 'ping.test', test: true, webhookId: wh.id, emittedAt: nowIso() },
        responseBody: '{"ok":true,"received":true}'
      };
      state.webhookDeliveries.unshift(del);
      notify();
      return del;
    },

    replayWebhookDelivery: function (deliveryId) {
      var orig = state.webhookDeliveries.find(function (d) { return d.id === deliveryId; });
      if (!orig) return null;
      var replayed = {
        id: uid('del'),
        webhookId: orig.webhookId,
        tenantId: orig.tenantId,
        event: orig.event,
        statusCode: 200,
        latencyMs: 78 + Math.floor(Math.random() * 45),
        timestamp: nowIso(),
        payload: Object.assign({}, orig.payload, { replayedFrom: orig.id }),
        responseBody: '{"ok":true,"replayed":true,"original_id":"' + orig.id + '"}'
      };
      state.webhookDeliveries.unshift(replayed);
      this.recordAudit({
        tenantId: orig.tenantId,
        category: 'settings',
        action: 'webhook.delivery.replay',
        resource: 'delivery:' + orig.id,
        summary: 'Replayed webhook delivery ' + orig.id + ' (' + orig.event + ') — received HTTP 200.',
        diff: { before: { deliveryId: orig.id, statusCode: orig.statusCode }, after: { deliveryId: replayed.id, statusCode: 200 } }
      });
      notify();
      return replayed;
    },

    /* Integrations & SCIM Directory Sync */
    updateIntegration: function (integrationId, status, configPatch) {
      var item = state.integrations.find(function (x) { return x.id === integrationId; });
      if (!item) return null;
      var prev = { status: item.status, config: Object.assign({}, item.config) };
      item.status = status;
      if (configPatch) Object.assign(item.config, configPatch);
      item.config.lastSync = status === 'Connected' ? 'Just now' : 'Disconnected';
      this.recordAudit({
        category: 'settings',
        action: status === 'Connected' ? 'integration.connect' : 'integration.disconnect',
        resource: 'integration:' + item.id,
        summary: (status === 'Connected' ? 'Connected ' : 'Disconnected ') + item.name + ' integration.',
        diff: { before: prev, after: { status: item.status, config: Object.assign({}, item.config) } }
      });
      notify();
      return item;
    },

    addScimMapping: function (data) {
      var mapping = {
        id: uid('scim'),
        provider: data.provider || 'SAML & SCIM Identity Sync',
        externalGroup: (data.externalGroup || 'idp:custom-group').trim(),
        roleId: data.roleId || 'role_release_eng',
        syncedUsers: Number(data.syncedUsers) || 1,
        active: true
      };
      state.scimMappings.unshift(mapping);
      this.recordAudit({
        category: 'rbac',
        action: 'scim.mapping.create',
        resource: 'scim:' + mapping.externalGroup,
        summary: 'Mapped SCIM group "' + mapping.externalGroup + '" to role "' + this.getRole(mapping.roleId).name + '".',
        diff: { before: null, after: mapping }
      });
      notify();
      return mapping;
    },

    toggleScimMapping: function (id) {
      var m = state.scimMappings.find(function (x) { return x.id === id; });
      if (!m) return null;
      m.active = !m.active;
      notify();
      return m;
    },

    deleteScimMapping: function (id) {
      var m = state.scimMappings.find(function (x) { return x.id === id; });
      if (!m) return;
      state.scimMappings = state.scimMappings.filter(function (x) { return x.id !== id; });
      this.recordAudit({
        category: 'rbac',
        action: 'scim.mapping.delete',
        resource: 'scim:' + m.externalGroup,
        summary: 'Removed SCIM directory mapping for "' + m.externalGroup + '".',
        diff: { before: m, after: { deleted: true } }
      });
      notify();
    },

    /* Alerts & Threshold Rules */
    createAlertRule: function (data) {
      var rule = {
        id: uid('rule'),
        name: (data.name || 'Custom Threshold Rule').trim(),
        metric: data.metric || 'API Quota Utilization',
        operator: data.operator || '>',
        threshold: (data.threshold || '85%').trim(),
        window: data.window || '15 min',
        severity: data.severity || 'Warning',
        channels: (data.channels && data.channels.length) ? data.channels.slice() : ['in_app'],
        enabled: true
      };
      state.alertRules.unshift(rule);
      var chk = state.onboardingChecklist.items.find(function (i) { return i.id === 'chk_alert'; });
      if (chk) chk.done = true;
      this.recordAudit({
        category: 'settings',
        action: 'alert.rule.create',
        resource: 'alert_rule:' + rule.id,
        summary: 'Created alert rule "' + rule.name + '" (' + rule.metric + ' ' + rule.operator + ' ' + rule.threshold + ').',
        diff: { before: null, after: rule }
      });
      notify();
      return rule;
    },

    toggleAlertRule: function (ruleId) {
      var r = state.alertRules.find(function (x) { return x.id === ruleId; });
      if (!r) return null;
      r.enabled = !r.enabled;
      this.recordAudit({
        category: 'settings',
        action: 'alert.rule.toggle',
        resource: 'alert_rule:' + r.id,
        summary: (r.enabled ? 'Enabled ' : 'Paused ') + 'alert rule "' + r.name + '".',
        diff: { before: { enabled: !r.enabled }, after: { enabled: r.enabled } }
      });
      notify();
      return r;
    },

    triggerTestAlert: function (ruleId) {
      var r = state.alertRules.find(function (x) { return x.id === ruleId; });
      if (!r) return null;
      var t = this.getActiveTenant();
      var item = {
        id: uid('al'),
        ruleId: r.id,
        tenantId: t.id,
        severity: r.severity,
        title: '[Test] ' + r.name + ' triggered on ' + t.name,
        detail: 'Simulated threshold breach: ' + r.metric + ' ' + r.operator + ' ' + r.threshold + ' (' + r.window + ').',
        triggeredAt: nowIso(),
        status: 'Open',
        channelCount: r.channels.length
      };
      state.alertHistory.unshift(item);
      state.notifications.unshift({
        id: uid('not'),
        category: 'Security',
        title: item.title,
        detail: item.detail,
        timestamp: item.triggeredAt,
        read: false,
        targetRoute: 'alerts',
        tenantId: t.id
      });
      notify();
      return item;
    },

    updateAlertStatus: function (alertId, nextStatus) {
      var al = state.alertHistory.find(function (x) { return x.id === alertId; });
      if (!al || al.status === nextStatus) return al;
      var prev = al.status;
      al.status = nextStatus;
      this.recordAudit({
        tenantId: al.tenantId,
        category: 'settings',
        action: 'alert.status.update',
        resource: 'alert:' + al.id,
        summary: 'Marked alert "' + al.title + '" as ' + nextStatus + '.',
        diff: { before: { status: prev }, after: { status: nextStatus } }
      });
      notify();
      return al;
    },

    toggleRoutingChannel: function (topicKey, channelKey) {
      if (!state.routingMatrix[topicKey]) return;
      state.routingMatrix[topicKey][channelKey] = !state.routingMatrix[topicKey][channelKey];
      notify();
    },

    /* Notifications, Sessions, Checklist & Saved Views */
    markNotificationRead: function (id) {
      var n = state.notifications.find(function (x) { return x.id === id; });
      if (n) {
        n.read = true;
        notify();
      }
    },

    markAllNotificationsRead: function () {
      state.notifications.forEach(function (n) { n.read = true; });
      notify();
    },

    revokeSession: function (sessionId) {
      var s = state.operatorSessions.find(function (x) { return x.id === sessionId; });
      if (!s || s.current) return;
      state.operatorSessions = state.operatorSessions.filter(function (x) { return x.id !== sessionId; });
      this.recordAudit({
        category: 'rbac',
        action: 'operator.session.revoke',
        resource: 'session:' + s.id,
        summary: 'Revoked operator session on ' + s.device + ' (' + s.ip + ').',
        diff: { before: s, after: { revoked: true } }
      });
      notify();
    },

    toggleChecklistItem: function (itemId) {
      var item = state.onboardingChecklist.items.find(function (i) { return i.id === itemId; });
      if (item) {
        item.done = !item.done;
        notify();
      }
    },

    dismissChecklist: function () {
      state.onboardingChecklist.dismissed = true;
      notify();
    },

    saveFilterView: function (scope, name, filters) {
      if (!state.savedViews[scope]) state.savedViews[scope] = [];
      var item = { id: uid('sv'), name: (name || 'Saved View').trim(), filters: Object.assign({}, filters) };
      state.savedViews[scope].unshift(item);
      notify();
      return item;
    },

    deleteFilterView: function (scope, id) {
      if (!state.savedViews[scope]) return;
      state.savedViews[scope] = state.savedViews[scope].filter(function (x) { return x.id !== id; });
      notify();
    }
  };

  global.LoamStore = LoamStore;
  global.LOAM_VIEWS = global.LOAM_VIEWS || {};
})(window);
