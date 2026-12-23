import 'package:auth_server_flutter/bloc/auth_bloc.dart';
import 'package:auth_server_flutter/bloc/auth_event.dart';
import 'package:auth_server_flutter/domain/auth_rules.dart';
import 'package:auth_server_flutter/models/auth_models.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  test('validRedirectUris enforces profile rules and rejects wildcards', () {
    expect(AuthRules.validRedirectUris(ClientProfile.web, ['https://app.example.com/cb']), isTrue);
    expect(AuthRules.validRedirectUris(ClientProfile.web, ['https://*.example.com/cb']), isFalse);
    expect(AuthRules.validRedirectUris(ClientProfile.native, ['com.keyline.auth:/oauth2redirect']), isTrue);
    expect(AuthRules.validRedirectUris(ClientProfile.api, ['https://app.example.com/cb']), isFalse);
  });

  test('deriveClientProfile matches PostgreSQL fn_derive_client_profile', () {
    expect(AuthRules.deriveClientProfile(ClientKind.confidential, false, []), ClientProfile.api);
    expect(AuthRules.deriveClientProfile(ClientKind.publicClient, true, ['com.app.id:/cb']), ClientProfile.native);
    expect(AuthRules.deriveClientProfile(ClientKind.confidential, true, ['https://app.id/cb']), ClientProfile.web);
  });

  test('effective policy selects strictest rule across tenants and platform', () {
    final eff = AuthRules.computeEffectivePolicy(const [
      SecurityPolicy(mfaRequired: false, passwordMinLength: 10, passwordHistoryCount: 5, lockoutThreshold: 6, lockoutMinutes: 10),
      SecurityPolicy(mfaRequired: true, passwordMinLength: 14, passwordHistoryCount: 12, lockoutThreshold: 4, lockoutMinutes: 30, passwordMaxAgeDays: 90),
    ]);
    expect(eff.mfaRequired, isTrue);
    expect(eff.passwordMinLength, 14);
    expect(eff.lockoutThreshold, 4);
    expect(eff.passwordMaxAgeDays, 90);
  });

  test('workflow validator detects cycles and simulator blocks policy violations', () {
    final wf = AuthWorkflow(
      id: 'wf-test',
      name: 'MFA Guard',
      description: 'Block operator without MFA',
      entity: 'auth_sessions',
      event: 'beforeCreate',
      nodes: [
        WorkflowNode(id: 't1', type: 'trigger', label: 'Start', subtitle: '', x: 0, y: 0),
        WorkflowNode(id: 'c1', type: 'condition', label: 'No MFA?', subtitle: '', x: 200, y: 0, field: 'mfa_enrolled', op: 'eq', compareValue: 'false'),
        WorkflowNode(id: 'b1', type: 'block', label: 'Block', subtitle: 'MFA required', x: 400, y: 0),
      ],
      edges: [
        WorkflowEdge(id: 'e1', from: 't1', to: 'c1', port: 'next'),
        WorkflowEdge(id: 'e2', from: 'c1', to: 'b1', port: 'yes'),
      ],
    );
    expect(AuthRules.validateWorkflow(wf), isEmpty);
    final blockedRun = AuthRules.simulateWorkflow(wf, {'mfa_enrolled': false});
    expect(blockedRun.blocked, isTrue);

    wf.edges.add(WorkflowEdge(id: 'e3', from: 'b1', to: 'c1', port: 'next'));
    expect(AuthRules.validateWorkflow(wf), isNotEmpty);
  });

  test('AuthBloc registers apps, guards platform tenants and runs workflows', () async {
    final bloc = AuthBloc();
    addTearDown(bloc.close);

    final initialApps = bloc.state.applications.length;
    bloc.add(const ApplicationCreated(name: 'HR Suite', slug: 'hr-suite', tenantMode: TenantMode.single));
    await Future<void>.delayed(Duration.zero);
    expect(bloc.state.applications.length, initialApps + 1);
    expect(bloc.state.isErrorNotice, isFalse);

    bloc.add(const TenantCreated(appId: 'app-platform', slug: 'bad-tenant', name: 'Bad Tenant'));
    await Future<void>.delayed(Duration.zero);
    expect(bloc.state.isErrorNotice, isTrue);

    final wfId = bloc.state.workflows.first.id;
    bloc.add(WorkflowSimulationExecuted(wfId: wfId, payload: const {'mfa_enrolled': false, 'role': 'operator'}));
    await Future<void>.delayed(Duration.zero);
    expect(bloc.state.lastWorkflowRun, isNotNull);

    expect(bloc.state.isAuthenticated, isFalse);
    bloc.add(const AuthSignedIn(displayName: 'Elena Vance', email: 'admin@keyline.io', role: 'Platform Super Admin'));
    await Future<void>.delayed(Duration.zero);
    expect(bloc.state.isAuthenticated, isTrue);
    expect(bloc.state.activeRoute, '/overview');
    bloc.add(const AuthSignedOut());
    await Future<void>.delayed(Duration.zero);
    expect(bloc.state.isAuthenticated, isFalse);
  });
}
