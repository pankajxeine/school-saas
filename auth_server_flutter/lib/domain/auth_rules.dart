import '../models/auth_models.dart';

class AccessDecision {
  const AccessDecision({
    required this.allowed,
    required this.code,
    required this.detail,
  });

  final bool allowed;
  final String code;
  final String detail;
}

class AuthRules {
  const AuthRules._();

  static bool validRedirectUris(ClientProfile profile, List<String> uris) {
    if (profile == ClientProfile.api) return uris.isEmpty;
    if (uris.isEmpty) return false;
    for (final raw in uris) {
      final u = raw.trim();
      if (u.isEmpty || u.contains('*') || u.contains('#')) return false;
      final parsed = Uri.tryParse(u);
      if (parsed == null || parsed.scheme.isEmpty) return false;
      if (profile == ClientProfile.web) {
        final isHttps = parsed.scheme == 'https';
        final isLoopback = parsed.scheme == 'http' && (parsed.host == 'localhost' || parsed.host == '127.0.0.1');
        if (!isHttps && !isLoopback) return false;
      }
      if (profile == ClientProfile.native) {
        final isLoopback = parsed.scheme == 'http' && (parsed.host == '127.0.0.1' || parsed.host == 'localhost');
        final isCustom = parsed.scheme != 'http' && parsed.scheme != 'https';
        if (!isLoopback && !isCustom) return false;
      }
    }
    return true;
  }

  static ClientProfile deriveClientProfile(ClientKind kind, bool pkce, List<String> redirectUris) {
    if (kind == ClientKind.confidential && redirectUris.isEmpty) return ClientProfile.api;
    if (kind == ClientKind.publicClient || pkce && redirectUris.any((u) => !u.startsWith('https://'))) {
      return ClientProfile.native;
    }
    return ClientProfile.web;
  }

  static SecurityPolicy computeEffectivePolicy(List<SecurityPolicy> policies) {
    if (policies.isEmpty) {
      return const SecurityPolicy(
        mfaRequired: false,
        passwordMinLength: 10,
        passwordHistoryCount: 5,
        lockoutThreshold: 5,
        lockoutMinutes: 15,
      );
    }
    bool mfa = false;
    int minLen = 8;
    int hist = 0;
    int lockT = 999;
    int lockM = 1;
    int? maxAge;
    int idle = 9999;
    int maxH = 9999;
    for (final p in policies) {
      if (p.mfaRequired) mfa = true;
      if (p.passwordMinLength > minLen) minLen = p.passwordMinLength;
      if (p.passwordHistoryCount > hist) hist = p.passwordHistoryCount;
      if (p.lockoutThreshold < lockT) lockT = p.lockoutThreshold;
      if (p.lockoutMinutes > lockM) lockM = p.lockoutMinutes;
      if (p.passwordMaxAgeDays != null) {
        maxAge = maxAge == null ? p.passwordMaxAgeDays : (p.passwordMaxAgeDays! < maxAge ? p.passwordMaxAgeDays : maxAge);
      }
      if (p.sessionIdleMinutes < idle) idle = p.sessionIdleMinutes;
      if (p.sessionMaxHours < maxH) maxH = p.sessionMaxHours;
    }
    return SecurityPolicy(
      mfaRequired: mfa,
      passwordMinLength: minLen,
      passwordHistoryCount: hist,
      lockoutThreshold: lockT == 999 ? 5 : lockT,
      lockoutMinutes: lockM,
      passwordMaxAgeDays: maxAge,
      sessionIdleMinutes: idle == 9999 ? 30 : idle,
      sessionMaxHours: maxH == 9999 ? 24 : maxH,
    );
  }

  static AccessDecision evaluateAccess({
    required AuthUser user,
    required AuthApplication app,
    AuthTenant? tenant,
    required bool hasActiveMembership,
    required SecurityPolicy effectivePolicy,
  }) {
    if (user.status != 'active') {
      return const AccessDecision(allowed: false, code: 'user_inactive', detail: 'User account is suspended or erased.');
    }
    if (user.locked) {
      return const AccessDecision(allowed: false, code: 'account_locked', detail: 'Too many failed attempts; unlock required.');
    }
    if (app.status != 'active') {
      return const AccessDecision(allowed: false, code: 'app_suspended', detail: 'Target application is suspended.');
    }
    if (app.kind == ApplicationKind.platform && !user.hasPlatformRole) {
      return const AccessDecision(allowed: false, code: 'operator_only', detail: 'Platform applications allow operators only.');
    }
    if (tenant != null) {
      if (tenant.status != 'active') {
        return const AccessDecision(allowed: false, code: 'tenant_suspended', detail: 'Tenant workspace is suspended.');
      }
      if (!hasActiveMembership && !user.hasPlatformRole) {
        return const AccessDecision(allowed: false, code: 'no_membership', detail: 'No active tenant membership found.');
      }
    }
    if (effectivePolicy.mfaRequired && !user.mfaEnrolled) {
      return const AccessDecision(allowed: false, code: 'mfa_required', detail: 'Strictest effective policy requires MFA enrollment.');
    }
    return const AccessDecision(allowed: true, code: 'access_granted', detail: 'All application, tenant, lockout & MFA checks passed.');
  }

  static List<ReencryptionBacklogItem> computeReencryptionBacklog({
    required List<EncryptionKeyEntry> keys,
    required List<TenantSsoConnection> ssoConnections,
    required List<OAuthClient> clients,
    required List<SigningKeyEntry> signingKeys,
  }) {
    final keyStatusMap = <String, String>{for (final k in keys) k.keyId: k.status};
    final out = <ReencryptionBacklogItem>[];

    void tally(String tableName, Iterable<String?> ids) {
      final counts = <String, int>{};
      for (final id in ids) {
        if (id == null) continue;
        final st = keyStatusMap[id] ?? 'unknown';
        if (st != 'active') counts[id] = (counts[id] ?? 0) + 1;
      }
      counts.forEach((kId, count) {
        out.add(ReencryptionBacklogItem(
          tableName: tableName,
          encryptionKeyId: kId,
          keyStatus: keyStatusMap[kId] ?? 'unknown',
          rowCount: count,
        ));
      });
    }

    tally('tenant_sso_connections', ssoConnections.map((s) => s.encryptionKeyId));
    tally('oauth_clients', clients.map((c) => c.encryptionKeyId));
    tally('signing_keys', signingKeys.map((s) => s.encryptionKeyId));
    return out;
  }

  static List<String> validateWorkflow(AuthWorkflow wf) {
    final issues = <String>[];
    if (wf.name.trim().isEmpty) issues.add('Workflow name is required.');
    final triggers = wf.nodes.where((n) => n.type == 'trigger').toList();
    if (triggers.isEmpty) issues.add('Workflow must have a trigger node.');
    if (wf.edges.isEmpty && wf.nodes.length > 1) issues.add('Add edges to connect workflow nodes.');

    /* Cycle detection using DFS */
    final adj = <String, List<String>>{};
    for (final e in wf.edges) {
      adj.putIfAbsent(e.from, () => []).add(e.to);
    }
    final visiting = <String>{};
    final visited = <String>{};
    bool hasCycle(String id) {
      if (visiting.contains(id)) return true;
      if (visited.contains(id)) return false;
      visiting.add(id);
      for (final nxt in (adj[id] ?? const <String>[])) {
        if (hasCycle(nxt)) return true;
      }
      visiting.remove(id);
      visited.add(id);
      return false;
    }

    for (final n in wf.nodes) {
      if (hasCycle(n.id)) {
        issues.add('Cycle detected in workflow graph.');
        break;
      }
    }
    return issues;
  }

  static bool _evalCondition(WorkflowNode node, Map<String, dynamic> payload) {
    if (node.field.isEmpty) return true;
    final actual = payload[node.field];
    final targetRaw = node.compareValue;
    final actualStr = actual == null ? '' : actual.toString();
    final aNum = num.tryParse(actualStr);
    final tNum = num.tryParse(targetRaw);

    switch (node.op) {
      case 'neq':
        return actualStr.toLowerCase() != targetRaw.toLowerCase();
      case 'gt':
        return aNum != null && tNum != null && aNum > tNum;
      case 'gte':
        return aNum != null && tNum != null && aNum >= tNum;
      case 'lt':
        return aNum != null && tNum != null && aNum < tNum;
      case 'lte':
        return aNum != null && tNum != null && aNum <= tNum;
      default:
        return actualStr.toLowerCase() == targetRaw.toLowerCase();
    }
  }

  static WorkflowRunResult simulateWorkflow(AuthWorkflow wf, Map<String, dynamic> payload) {
    final nodeMap = <String, WorkflowNode>{for (final n in wf.nodes) n.id: n};
    final nodeStatuses = <String, String>{};
    final edgeStatuses = <String, String>{for (final e in wf.edges) e.id: 'skipped'};
    final steps = <WorkflowStepTrace>[];
    bool blocked = false;
    String summary = 'Completed cleanly — all guard checks passed.';

    final trigger = wf.nodes.firstWhere((n) => n.type == 'trigger', orElse: () => wf.nodes.first);
    WorkflowNode? cur = trigger;
    final guard = <String>{};

    while (cur != null && !guard.contains(cur.id)) {
      guard.add(cur.id);
      if (cur.type == 'condition') {
        final matched = _evalCondition(cur, payload);
        nodeStatuses[cur.id] = 'ran';
        steps.add(WorkflowStepTrace(
          nodeId: cur.id,
          nodeType: cur.type,
          label: cur.label,
          detail: '${cur.field} ${cur.op} ${cur.compareValue} => ${matched ? "YES" : "NO"}',
        ));
        final desiredPort = matched ? 'yes' : 'no';
        WorkflowEdge? outEdge;
        for (final e in wf.edges) {
          if (e.from == cur.id && e.port == desiredPort) {
            outEdge = e;
            break;
          }
        }
        if (outEdge == null) break;
        edgeStatuses[outEdge.id] = 'active';
        cur = nodeMap[outEdge.to];
        continue;
      }

      if (cur.type == 'block') {
        blocked = true;
        nodeStatuses[cur.id] = 'blocked';
        summary = cur.subtitle.isNotEmpty ? cur.subtitle : cur.label;
        steps.add(WorkflowStepTrace(nodeId: cur.id, nodeType: cur.type, label: cur.label, detail: 'ABORTED: $summary'));
        break;
      }

      nodeStatuses[cur.id] = 'ran';
      steps.add(WorkflowStepTrace(
        nodeId: cur.id,
        nodeType: cur.type,
        label: cur.label,
        detail: cur.subtitle.isNotEmpty ? cur.subtitle : 'executed',
      ));

      WorkflowEdge? nextEdge;
      for (final e in wf.edges) {
        if (e.from == cur.id) {
          nextEdge = e;
          break;
        }
      }
      if (nextEdge == null) break;
      edgeStatuses[nextEdge.id] = 'active';
      cur = nodeMap[nextEdge.to];
    }

    final now = DateTime.now();
    final ts = '${now.hour.toString().padLeft(2, "0")}:${now.minute.toString().padLeft(2, "0")}:${now.second.toString().padLeft(2, "0")}';
    return WorkflowRunResult(
      workflowId: wf.id,
      workflowName: wf.name,
      blocked: blocked,
      summary: summary,
      steps: steps,
      nodeStatuses: nodeStatuses,
      edgeStatuses: edgeStatuses,
      timestamp: ts,
    );
  }

  static void autoLayoutWorkflow(AuthWorkflow wf) {
    if (wf.nodes.isEmpty) return;
    final trigger = wf.nodes.firstWhere((n) => n.type == 'trigger', orElse: () => wf.nodes.first);
    final depth = <String, int>{trigger.id: 0};
    final queue = <String>[trigger.id];
    while (queue.isNotEmpty) {
      final cur = queue.removeAt(0);
      final d = depth[cur] ?? 0;
      for (final e in wf.edges.where((x) => x.from == cur)) {
        if (!depth.containsKey(e.to)) {
          depth[e.to] = d + 1;
          queue.add(e.to);
        }
      }
    }
    final cols = <int, List<WorkflowNode>>{};
    for (final n in wf.nodes) {
      final col = depth[n.id] ?? 1;
      cols.putIfAbsent(col, () => []).add(n);
    }
    cols.forEach((col, nodes) {
      for (var i = 0; i < nodes.length; i++) {
        nodes[i].x = 46.0 + col * 270.0;
        nodes[i].y = nodes.length == 1 ? 140.0 : (54.0 + i * 140.0);
      }
    });
  }
}
