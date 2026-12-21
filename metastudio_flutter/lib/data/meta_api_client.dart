import 'dart:convert';
import 'package:flutter/foundation.dart';
import 'package:flutter/services.dart';
import 'package:http/http.dart' as http;
import '../engine/meta_engine.dart';

class ApiLogEntry {
  ApiLogEntry({
    required this.method,
    required this.path,
    required this.operation,
    required this.status,
    required this.durationMs,
    this.detail = '',
    this.isError = false,
  });

  final String method;
  final String path;
  final String operation;
  final int status;
  final int durationMs;
  final String detail;
  final bool isError;
}

class ApiResponse {
  ApiResponse({required this.ok, required this.status, this.data, this.error});

  final bool ok;
  final int status;
  final dynamic data;
  final String? error;
}

class MetaApiClient extends ChangeNotifier {
  final Map<String, Map<String, dynamic>> schemas = {};
  final Map<String, List<Map<String, dynamic>>> records = {};
  final List<ApiLogEntry> logs = [];
  final List<String> permissions = [
    'catalog_module.operation.list',
    'catalog_module.operation.create',
    'catalog_module.operation.detail',
    'catalog_module.operation.update',
    'catalog_module.operation.delete',
    'catalog_application.operation.list',
    'catalog_application.operation.create',
    'catalog_application.operation.detail',
    'catalog_application.operation.update',
    'catalog_application.operation.delete',
    'module.read',
    'module.create',
    'module.update',
  ];

  String activeTable = 'catalog_module';
  String apiMode = 'local'; // 'local' | 'remote'
  String remoteBaseUrl = '';
  String bearerToken = '';
  int activeNavIndex = 0; // 0=Data, 1=Editor, 2=API
  bool loaded = false;

  Map<String, dynamic> get activeSchema => schemas[activeTable] ?? {};

  Future<void> initialize() async {
    if (loaded) return;
    final modRaw = await rootBundle.loadString('assets/schemas/module_meta.json');
    final appRaw = await rootBundle.loadString('assets/schemas/application_meta.json');
    schemas['catalog_module'] = jsonDecode(modRaw) as Map<String, dynamic>;
    schemas['catalog_application'] = jsonDecode(appRaw) as Map<String, dynamic>;
    _seedData();
    loaded = true;
    notifyListeners();
  }

  void _seedData() {
    records['catalog_application'] = [
      {
        'application_id': '11111111-1111-4111-8111-111111111101',
        'record_code': 'APP-0001',
        'app_code': 'IDENTITY_SUITE',
        'name': 'Keyline Identity Suite',
        'environment': 'production',
        'owner_email': 'iam-platform@acme.io',
        'description': 'Central authentication, OAuth2/OIDC clients, and RBAC directory.',
        'is_active': true,
      },
      {
        'application_id': '11111111-1111-4111-8111-111111111102',
        'record_code': 'APP-0002',
        'app_code': 'CAMPUS_ERP',
        'name': 'CampusGrid Education ERP',
        'environment': 'production',
        'owner_email': 'edu-eng@acme.io',
        'description': 'Multi-tenant school SaaS platform.',
        'is_active': true,
      },
      {
        'application_id': '11111111-1111-4111-8111-111111111103',
        'record_code': 'APP-0003',
        'app_code': 'REVENUE_HUB',
        'name': 'LedgerFlow Billing Hub',
        'environment': 'staging',
        'owner_email': 'billing@acme.io',
        'description': 'Subscription billing, invoices, and usage metering.',
        'is_active': true,
      },
    ];

    records['catalog_module'] = [
      {
        'module_id': '22222222-2222-4222-8222-222222222201',
        'record_code': 'MOD-0001',
        'application_id': '11111111-1111-4111-8111-111111111101',
        'module_code': 'AUTH_TENANT',
        'name': 'Tenant Directory',
        'description': 'Provision isolated tenants, domains, and lifecycle state.',
        'category': 'Core',
        'is_core': true,
        'is_active': true,
        'sort_order': 1,
      },
      {
        'module_id': '22222222-2222-4222-8222-222222222202',
        'record_code': 'MOD-0002',
        'application_id': '11111111-1111-4111-8111-111111111101',
        'module_code': 'OAUTH_CLIENTS',
        'name': 'OAuth Clients & Keys',
        'description': 'Manage web, native, and API OAuth clients and signing keys.',
        'category': 'Security',
        'is_core': true,
        'is_active': true,
        'sort_order': 2,
      },
      {
        'module_id': '22222222-2222-4222-8222-222222222203',
        'record_code': 'MOD-0003',
        'application_id': '11111111-1111-4111-8111-111111111103',
        'module_code': 'SUB_BILLING',
        'name': 'Subscription Billing',
        'description': 'Recurring plans, seat invoices, and prorations.',
        'category': 'Billing',
        'is_core': false,
        'is_active': true,
        'sort_order': 12,
      },
      {
        'module_id': '22222222-2222-4222-8222-222222222204',
        'record_code': 'MOD-0004',
        'application_id': '11111111-1111-4111-8111-111111111102',
        'module_code': 'WEBHOOK_SYNC',
        'name': 'Webhook Dispatcher',
        'description': 'Outbound signed event deliveries with retry queues.',
        'category': 'Integrations',
        'is_core': false,
        'is_active': false,
        'sort_order': 40,
      },
    ];
  }

  void setActiveTable(String table) {
    if (schemas.containsKey(table)) {
      activeTable = table;
      activeNavIndex = 0;
      notifyListeners();
    }
  }

  void setNavIndex(int idx) {
    activeNavIndex = idx;
    notifyListeners();
  }

  void setConnection({String? mode, String? baseUrl, String? token}) {
    if (mode != null) apiMode = mode;
    if (baseUrl != null) remoteBaseUrl = baseUrl.trim();
    if (token != null) bearerToken = token.trim();
    notifyListeners();
  }

  void togglePermission(String perm, bool enabled) {
    if (enabled && !permissions.contains(perm)) permissions.add(perm);
    if (!enabled) permissions.remove(perm);
    notifyListeners();
  }

  String? applySchema(Map<String, dynamic> schema) {
    final errs = MetaEngine.validateSchema(schema);
    if (errs.isNotEmpty) return errs.first;
    final table = schema['table'].toString();
    schemas[table] = schema;
    records.putIfAbsent(table, () => []);
    activeTable = table;
    notifyListeners();
    return null;
  }

  Map<String, Map<String, String>> buildLookupMaps(Map<String, dynamic> schema) {
    final maps = <String, Map<String, String>>{};
    final fields = (schema['fields'] as List?) ?? const [];
    for (final raw in fields) {
      final f = raw as Map<String, dynamic>;
      if (f['widget'] != 'reference') continue;
      final ref = f['reference'] as Map<String, dynamic>?;
      final lookup = ref?['lookup'] as Map<String, dynamic>?;
      final tbl = ref?['table']?.toString();
      if (tbl == null || lookup == null) continue;
      final vf = (lookup['valueField'] ?? 'id').toString();
      final df = (lookup['displayField'] ?? 'name').toString();
      final map = <String, String>{};
      for (final row in records[tbl] ?? const []) {
        map[row[vf].toString()] = (row[df] ?? row[vf]).toString();
      }
      maps[f['name'].toString()] = map;
    }
    return maps;
  }

  Future<ApiResponse> execute(
    Map<String, dynamic> schema,
    String operation, {
    String? id,
    Map<String, dynamic>? body,
  }) async {
    final sw = Stopwatch()..start();
    final op = MetaEngine.getApiOp(schema, operation);
    if (op == null || op['enabled'] == false) {
      return ApiResponse(ok: false, status: 400, error: 'Operation "$operation" unavailable.');
    }

    final perm = op['permission']?.toString();
    final path = MetaEngine.resolveApiPath(schema, operation, id: id);
    final method = (op['method'] ?? 'GET').toString().toUpperCase();

    if (!MetaEngine.hasPermission(permissions, perm)) {
      logs.insert(0, ApiLogEntry(
        method: method,
        path: path,
        operation: operation,
        status: 403,
        durationMs: sw.elapsedMilliseconds,
        detail: 'Missing permission: $perm',
        isError: true,
      ));
      notifyListeners();
      return ApiResponse(ok: false, status: 403, error: 'Permission denied: $perm');
    }

    if (apiMode == 'remote' && remoteBaseUrl.isNotEmpty) {
      try {
        final uri = Uri.parse('${remoteBaseUrl.replaceAll(RegExp(r'/+$'), '')}$path');
        final headers = <String, String>{'Accept': 'application/json', 'Content-Type': 'application/json'};
        if (bearerToken.isNotEmpty) headers['Authorization'] = 'Bearer $bearerToken';
        late http.Response res;
        if (method == 'POST') {
          res = await http.post(uri, headers: headers, body: jsonEncode(body ?? {}));
        } else if (method == 'PUT') {
          res = await http.put(uri, headers: headers, body: jsonEncode(body ?? {}));
        } else if (method == 'DELETE') {
          res = await http.delete(uri, headers: headers);
        } else {
          res = await http.get(uri, headers: headers);
        }
        logs.insert(0, ApiLogEntry(
          method: method,
          path: uri.toString(),
          operation: operation,
          status: res.statusCode,
          durationMs: sw.elapsedMilliseconds,
          detail: 'remote',
          isError: res.statusCode >= 400,
        ));
        notifyListeners();
        return ApiResponse(
          ok: res.statusCode >= 200 && res.statusCode < 300,
          status: res.statusCode,
          data: res.body.isNotEmpty ? jsonDecode(res.body) : null,
          error: res.statusCode >= 400 ? 'HTTP ${res.statusCode}' : null,
        );
      } catch (e) {
        logs.insert(0, ApiLogEntry(
          method: method,
          path: path,
          operation: operation,
          status: 0,
          durationMs: sw.elapsedMilliseconds,
          detail: e.toString(),
          isError: true,
        ));
        notifyListeners();
        return ApiResponse(ok: false, status: 0, error: e.toString());
      }
    }

    final table = schema['table'].toString();
    final pk = (schema['primaryKey'] ?? 'id').toString();
    final rows = records.putIfAbsent(table, () => []);

    if (operation == 'create') {
      final check = MetaEngine.validateRecord(schema, body ?? {}, 'create', permissions, rows);
      if (!check.ok) {
        final msg = check.businessErrors.isNotEmpty
            ? check.businessErrors.first
            : 'Validation failed.';
        logs.insert(0, ApiLogEntry(method: method, path: path, operation: operation, status: 422, durationMs: sw.elapsedMilliseconds, detail: msg, isError: true));
        notifyListeners();
        return ApiResponse(ok: false, status: 422, error: msg);
      }
      final created = Map<String, dynamic>.from(check.record);
      created[pk] ??= MetaEngine.makeUuid();
      created['record_code'] ??= '${table == 'catalog_module' ? 'MOD' : 'APP'}-${(rows.length + 1).toString().padLeft(4, '0')}';
      rows.insert(0, created);
      logs.insert(0, ApiLogEntry(method: method, path: path, operation: operation, status: 201, durationMs: sw.elapsedMilliseconds, detail: 'local'));
      notifyListeners();
      return ApiResponse(ok: true, status: 201, data: created);
    }

    if (operation == 'update') {
      final idx = rows.indexWhere((r) => r[pk]?.toString() == id);
      if (idx == -1) return ApiResponse(ok: false, status: 404, error: 'Record not found.');
      final merged = {...rows[idx], ...(body ?? {})};
      final check = MetaEngine.validateRecord(schema, merged, 'edit', permissions, rows);
      if (!check.ok) {
        final msg = check.businessErrors.isNotEmpty ? check.businessErrors.first : 'Validation failed.';
        logs.insert(0, ApiLogEntry(method: method, path: path, operation: operation, status: 422, durationMs: sw.elapsedMilliseconds, detail: msg, isError: true));
        notifyListeners();
        return ApiResponse(ok: false, status: 422, error: msg);
      }
      rows[idx] = check.record;
      logs.insert(0, ApiLogEntry(method: method, path: path, operation: operation, status: 200, durationMs: sw.elapsedMilliseconds, detail: 'local'));
      notifyListeners();
      return ApiResponse(ok: true, status: 200, data: check.record);
    }

    if (operation == 'delete') {
      final idx = rows.indexWhere((r) => r[pk]?.toString() == id);
      if (idx == -1) return ApiResponse(ok: false, status: 404, error: 'Record not found.');
      final delErrs = MetaEngine.checkDeleteRules(schema, rows[idx]);
      if (delErrs.isNotEmpty) {
        logs.insert(0, ApiLogEntry(method: method, path: path, operation: operation, status: 409, durationMs: sw.elapsedMilliseconds, detail: delErrs.first, isError: true));
        notifyListeners();
        return ApiResponse(ok: false, status: 409, error: delErrs.first);
      }
      rows.removeAt(idx);
      logs.insert(0, ApiLogEntry(method: method, path: path, operation: operation, status: 200, durationMs: sw.elapsedMilliseconds, detail: 'local'));
      notifyListeners();
      return ApiResponse(ok: true, status: 200);
    }

    logs.insert(0, ApiLogEntry(method: method, path: path, operation: operation, status: 200, durationMs: sw.elapsedMilliseconds, detail: 'local'));
    return ApiResponse(ok: true, status: 200, data: List<Map<String, dynamic>>.from(rows));
  }

  void clearLogs() {
    logs.clear();
    notifyListeners();
  }
}
