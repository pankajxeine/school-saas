import 'dart:math';

class FieldRuleState {
  FieldRuleState({
    required this.visible,
    required this.required,
    required this.readOnly,
    this.derivedValue,
    this.customError,
    this.helperText = '',
  });

  bool visible;
  bool required;
  bool readOnly;
  dynamic derivedValue;
  String? customError;
  String helperText;
}

class RuleResult {
  RuleResult({
    required this.ok,
    required this.fieldStates,
    required this.fieldErrors,
    required this.businessErrors,
    required this.businessWarnings,
    required this.record,
  });

  final bool ok;
  final Map<String, FieldRuleState> fieldStates;
  final Map<String, List<String>> fieldErrors;
  final List<String> businessErrors;
  final List<String> businessWarnings;
  final Map<String, dynamic> record;
}

class ConditionalCellStyle {
  const ConditionalCellStyle({
    required this.style,
    this.prefix = '',
    this.suffix = '',
    this.hidden = false,
  });

  final String style;
  final String prefix;
  final String suffix;
  final bool hidden;
}

class ConditionalViewResult {
  const ConditionalViewResult({
    this.rowTone,
    required this.rowLabels,
    required this.cells,
  });

  final String? rowTone;
  final List<Map<String, String>> rowLabels;
  final Map<String, ConditionalCellStyle> cells;
}

class StatMetric {
  const StatMetric({
    required this.label,
    required this.value,
    required this.source,
    required this.color,
  });

  final String label;
  final int value;
  final String source;
  final String color;
}

class MetaEngine {
  static final RegExp _uuidRe = RegExp(
    r'^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$',
    caseSensitive: false,
  );
  static final RegExp _emailRe = RegExp(r'^[^\s@]+@[^\s@]+\.[^\s@]+$');

  static bool isEmpty(dynamic v) {
    if (v == null) return true;
    if (v is String) return v.trim().isEmpty;
    if (v is List) return v.isEmpty;
    return false;
  }

  static num? toNum(dynamic v) {
    if (v is num) return v;
    if (v is String && v.trim().isNotEmpty) return num.tryParse(v.trim());
    return null;
  }

  static bool evaluateCondition(Map<String, dynamic>? cond, Map<String, dynamic> record) {
    if (cond == null || cond.isEmpty) return true;
    if (cond['all'] is List) {
      return (cond['all'] as List)
          .every((sub) => evaluateCondition(sub as Map<String, dynamic>, record));
    }
    if (cond['any'] is List) {
      return (cond['any'] as List)
          .any((sub) => evaluateCondition(sub as Map<String, dynamic>, record));
    }
    if (cond['not'] is Map<String, dynamic>) {
      return !evaluateCondition(cond['not'] as Map<String, dynamic>, record);
    }

    final actual = record[cond['field']];
    final target = cond['value'];
    final op = (cond['op'] ?? 'eq').toString();

    switch (op) {
      case 'eq':
        return actual == target || (actual != null && actual.toString() == target.toString());
      case 'neq':
        return !(actual == target || (actual != null && actual.toString() == target.toString()));
      case 'gt':
        final a = toNum(actual);
        final t = toNum(target);
        return a != null && t != null && a > t;
      case 'gte':
        final a = toNum(actual);
        final t = toNum(target);
        return a != null && t != null && a >= t;
      case 'lt':
        final a = toNum(actual);
        final t = toNum(target);
        return a != null && t != null && a < t;
      case 'lte':
        final a = toNum(actual);
        final t = toNum(target);
        return a != null && t != null && a <= t;
      case 'contains':
        return (actual ?? '').toString().toLowerCase().contains((target ?? '').toString().toLowerCase());
      case 'in':
        return target is List && target.any((v) => v.toString() == actual?.toString());
      case 'isEmpty':
        return isEmpty(actual);
      case 'notEmpty':
        return !isEmpty(actual);
      case 'isTrue':
        return actual == true || actual == 'true';
      case 'isFalse':
        return actual == false || actual == 'false' || actual == null;
      default:
        return false;
    }
  }

  static bool hasPermission(List<String> granted, String? requiredPerm) {
    if (requiredPerm == null || requiredPerm.isEmpty) return true;
    return granted.contains('*') || granted.contains(requiredPerm);
  }

  static Map<String, dynamic>? getApiOp(Map<String, dynamic> schema, String operation) {
    final apis = (schema['api'] as List?) ?? const [];
    for (final raw in apis) {
      final op = raw as Map<String, dynamic>;
      if (op['operation'] == operation) return op;
    }
    return null;
  }

  static String resolveApiPath(
    Map<String, dynamic> schema,
    String operation, {
    String? id,
    Map<String, String>? query,
  }) {
    final op = getApiOp(schema, operation);
    if (op == null) return '';
    var path = (op['path'] ?? '').toString();
    final pk = (schema['primaryKey'] ?? 'id').toString();
    if (id != null) {
      path = path.replaceAll('{$pk}', Uri.encodeComponent(id));
    }
    if (query != null && query.isNotEmpty) {
      final q = query.entries
          .where((e) => e.value.isNotEmpty)
          .map((e) => '${Uri.encodeComponent(e.key)}=${Uri.encodeComponent(e.value)}')
          .join('&');
      if (q.isNotEmpty) path = '$path?$q';
    }
    return path;
  }

  static String applyTransform(String value, String transform) {
    switch (transform) {
      case 'trim':
        return value.trim();
      case 'upper':
        return value.toUpperCase();
      case 'lower':
        return value.toLowerCase();
      case 'upperSnake':
        return value
            .trim()
            .replaceAll(RegExp(r'[^a-zA-Z0-9]+'), '_')
            .replaceAll(RegExp(r'^_+|_+$'), '')
            .toUpperCase();
      default:
        return value;
    }
  }

  static String applyMasking(dynamic raw, Map<String, dynamic>? masking) {
    if (raw == null) return '';
    final s = raw.toString();
    if (s.isEmpty || masking == null || masking['enabled'] != true) return s;
    final strategy = (masking['strategy'] ?? 'none').toString();
    switch (strategy) {
      case 'full':
        return '••••••••';
      case 'last4':
        return s.length <= 4 ? s : '••••${s.substring(s.length - 4)}';
      case 'partial':
        if (s.length <= 4) return '${s[0]}•••';
        return '${s.substring(0, 2)}••••${s.substring(s.length - 2)}';
      default:
        return s;
    }
  }

  static Map<String, FieldRuleState> evaluateFieldRules(
    Map<String, dynamic> schema,
    Map<String, dynamic> record,
    String mode,
    List<String> permissions,
  ) {
    final fields = (schema['fields'] as List?) ?? const [];
    final out = <String, FieldRuleState>{};

    for (final raw in fields) {
      final f = raw as Map<String, dynamic>;
      final name = f['name'].toString();
      final vis = (f['visibility'] as Map<String, dynamic>?) ?? const {};
      final ui = (f['ui'] as Map<String, dynamic>?) ?? const {};
      final sec = (f['security'] as Map<String, dynamic>?) ?? const {};
      final perms = (sec['permissions'] as Map<String, dynamic>?) ?? const {};

      final showList = (vis['show'] as List?)?.cast<String>() ?? const ['create', 'edit', 'table', 'detail'];
      final reqList = (vis['required'] as List?)?.cast<String>() ?? const [];
      final roList = (vis['readOnly'] as List?)?.cast<String>() ?? const [];

      var visible = ui['hidden'] != true && showList.contains(mode);
      var required = reqList.contains(mode);
      var readOnly = roList.contains(mode);
      dynamic derivedValue;
      String? customError;
      var helperText = (ui['helperText'] ?? '').toString();

      if (mode == 'table' || mode == 'detail') {
        if (!hasPermission(permissions, perms['read']?.toString())) visible = false;
      } else if (mode == 'create') {
        if (!hasPermission(permissions, perms['create']?.toString())) readOnly = true;
      } else if (mode == 'edit') {
        if (!hasPermission(permissions, perms['update']?.toString())) readOnly = true;
      }

      final rules = (f['rules'] as List?) ?? const [];
      for (final rRaw in rules) {
        final r = rRaw as Map<String, dynamic>;
        if (r['enabled'] == false) continue;
        if (!evaluateCondition(r['when'] as Map<String, dynamic>?, record)) continue;
        final actions = (r['actions'] as List?) ?? const [];
        for (final aRaw in actions) {
          final a = aRaw as Map<String, dynamic>;
          switch (a['action']?.toString()) {
            case 'show':
              visible = true;
              break;
            case 'hide':
              visible = false;
              break;
            case 'require':
              required = true;
              break;
            case 'optional':
              required = false;
              break;
            case 'readOnly':
              readOnly = true;
              break;
            case 'editable':
              readOnly = false;
              break;
            case 'setValue':
              derivedValue = a['value'];
              break;
            case 'setError':
              customError = (a['message'] ?? 'Invalid value.').toString();
              break;
            case 'setHelper':
              helperText = (a['message'] ?? '').toString();
              break;
          }
        }
      }

      out[name] = FieldRuleState(
        visible: visible,
        required: visible ? required : false,
        readOnly: readOnly,
        derivedValue: derivedValue,
        customError: visible ? customError : null,
        helperText: helperText,
      );
    }
    return out;
  }

  static RuleResult validateRecord(
    Map<String, dynamic> schema,
    Map<String, dynamic> input,
    String mode,
    List<String> permissions,
    List<Map<String, dynamic>> existing,
  ) {
    final working = Map<String, dynamic>.from(input);
    final states = evaluateFieldRules(schema, working, mode, permissions);

    states.forEach((name, st) {
      if (st.derivedValue != null) working[name] = st.derivedValue;
    });

    final fieldErrors = <String, List<String>>{};
    final fields = (schema['fields'] as List?) ?? const [];
    for (final raw in fields) {
      final f = raw as Map<String, dynamic>;
      final name = f['name'].toString();
      final label = ((f['ui'] as Map?)?['label'] ?? f['label'] ?? name).toString();
      final st = states[name]!;
      if (!st.visible || (st.readOnly && mode == 'create')) continue;

      final errs = <String>[];
      final val = working[name];
      final vRules = (f['validationRules'] as List?) ?? const [];
      final isReq = st.required || vRules.any((r) => (r as Map)['type'] == 'required');

      if (st.customError != null) {
        errs.add(st.customError!);
      } else if (isReq && isEmpty(val) && f['type'] != 'boolean') {
        errs.add('$label is required.');
      } else if (!isEmpty(val)) {
        for (final vrRaw in vRules) {
          final vr = vrRaw as Map<String, dynamic>;
          final msg = vr['message']?.toString();
          switch (vr['type']?.toString()) {
            case 'minLength':
              if (val.toString().trim().length < (toNum(vr['value']) ?? 0)) {
                errs.add(msg ?? '$label must be at least ${vr['value']} characters.');
              }
              break;
            case 'maxLength':
              if (val.toString().length > (toNum(vr['value']) ?? 99999)) {
                errs.add(msg ?? '$label must be at most ${vr['value']} characters.');
              }
              break;
            case 'min':
              final n = toNum(val);
              final m = toNum(vr['value']);
              if (n != null && m != null && n < m) errs.add(msg ?? '$label must be at least $m.');
              break;
            case 'max':
              final n = toNum(val);
              final m = toNum(vr['value']);
              if (n != null && m != null && n > m) errs.add(msg ?? '$label must be at most $m.');
              break;
            case 'pattern':
              if (!RegExp(vr['value'].toString()).hasMatch(val.toString())) {
                errs.add(msg ?? '$label does not match required format.');
              }
              break;
            case 'format':
              final fmt = vr['value']?.toString();
              if (fmt == 'uuid' && !_uuidRe.hasMatch(val.toString())) {
                errs.add(msg ?? '$label must be a valid UUID.');
              } else if (fmt == 'email' && !_emailRe.hasMatch(val.toString())) {
                errs.add(msg ?? '$label must be a valid email.');
              }
              break;
          }
        }
      }
      if (errs.isNotEmpty) fieldErrors[name] = errs;
    }

    final bizErrors = <String>[];
    final bizWarnings = <String>[];
    final pk = (schema['primaryKey'] ?? 'id').toString();
    final bizRules = (schema['businessRules'] as List?) ?? const [];

    for (final brRaw in bizRules) {
      final br = brRaw as Map<String, dynamic>;
      if (br['enabled'] == false) continue;
      if ((br['trigger'] ?? 'beforeSave') != 'beforeSave') continue;
      if (!evaluateCondition(br['when'] as Map<String, dynamic>?, working)) continue;

      if (br['type'] == 'transform' && br['field'] != null && br['transform'] != null) {
        final fn = br['field'].toString();
        working[fn] = applyTransform((working[fn] ?? '').toString(), br['transform'].toString());
        continue;
      }
      if (br['type'] == 'unique' && br['field'] != null) {
        final fn = br['field'].toString();
        final dup = existing.any((r) =>
            r[pk]?.toString() != working[pk]?.toString() &&
            (r[fn] ?? '').toString().toLowerCase() == (working[fn] ?? '').toString().toLowerCase());
        if (dup) bizErrors.add((br['message'] ?? '$fn must be unique.').toString());
        continue;
      }
      final sev = (br['severity'] ?? 'error').toString();
      final msg = (br['message'] ?? br['name'] ?? 'Rule triggered.').toString();
      if (sev == 'warning') {
        bizWarnings.add(msg);
      } else if (sev == 'error') {
        bizErrors.add(msg);
      }
    }

    return RuleResult(
      ok: fieldErrors.isEmpty && bizErrors.isEmpty,
      fieldStates: states,
      fieldErrors: fieldErrors,
      businessErrors: bizErrors,
      businessWarnings: bizWarnings,
      record: working,
    );
  }

  static List<String> checkDeleteRules(Map<String, dynamic> schema, Map<String, dynamic> record) {
    final errs = <String>[];
    final rules = (schema['businessRules'] as List?) ?? const [];
    for (final raw in rules) {
      final br = raw as Map<String, dynamic>;
      if (br['enabled'] == false || br['trigger'] != 'beforeDelete') continue;
      if (evaluateCondition(br['when'] as Map<String, dynamic>?, record)) {
        errs.add((br['message'] ?? 'Delete blocked by business rule.').toString());
      }
    }
    return errs;
  }

  static ConditionalViewResult evaluateConditionalViews(
    Map<String, dynamic> schema,
    Map<String, dynamic> record,
  ) {
    String? rowTone;
    final rowLabels = <Map<String, String>>[];
    final cells = <String, ConditionalCellStyle>{};
    final list = (schema['conditionalViews'] as List?) ?? const [];

    for (final raw in list) {
      final cv = raw as Map<String, dynamic>;
      if (cv['enabled'] == false) continue;
      if (!evaluateCondition(cv['when'] as Map<String, dynamic>?, record)) continue;

      final target = (cv['target'] ?? 'row').toString();
      final style = (cv['style'] ?? 'muted').toString();
      if (target == 'row') {
        rowTone ??= style;
        if (cv['label'] != null && cv['label'].toString().isNotEmpty) {
          rowLabels.add({'label': cv['label'].toString(), 'style': style});
        }
      } else if (target == 'cell' && cv['field'] != null) {
        cells[cv['field'].toString()] = ConditionalCellStyle(
          style: style,
          prefix: (cv['prefix'] ?? '').toString(),
          suffix: (cv['suffix'] ?? '').toString(),
          hidden: cv['display'] == 'hide',
        );
      }
    }

    return ConditionalViewResult(rowTone: rowTone, rowLabels: rowLabels, cells: cells);
  }

  static List<StatMetric> computeStatistics(
    Map<String, dynamic> schema,
    List<Map<String, dynamic>> allRows,
    int filteredTotal,
  ) {
    final stats = ((schema['presentation'] as Map?)?['statistics'] as List?) ?? const [];
    final out = <StatMetric>[];
    for (final raw in stats) {
      final s = raw as Map<String, dynamic>;
      final src = (s['source'] ?? 'pagination.total').toString();
      var value = 0;

      if (src == 'pagination.total') {
        value = filteredTotal;
      } else if (src.startsWith('count(') && src.endsWith(')')) {
        final expr = src.substring(6, src.length - 1).trim();
        final m = RegExp(r'^([a-zA-Z0-9_]+)\s*(==|!=)\s*(.+)$').firstMatch(expr);
        if (m != null) {
          final field = m.group(1)!;
          final op = m.group(2) == '==' ? 'eq' : 'neq';
          final rawVal = m.group(3)!.trim();
          final parsed = rawVal == 'true' ? true : (rawVal == 'false' ? false : rawVal);
          value = allRows.where((r) => evaluateCondition({'field': field, 'op': op, 'value': parsed}, r)).length;
        }
      } else if (src.startsWith('distinct(') && src.endsWith(')')) {
        final df = src.substring(9, src.length - 1).trim();
        value = allRows.map((r) => r[df]?.toString() ?? '').where((e) => e.isNotEmpty).toSet().length;
      }

      out.add(StatMetric(
        label: (s['label'] ?? src).toString(),
        value: value,
        source: src,
        color: (s['color'] ?? 'primary').toString(),
      ));
    }
    return out;
  }

  static List<String> validateSchema(Map<String, dynamic> schema) {
    final errs = <String>[];
    for (final k in const ['entity', 'title', 'table', 'primaryKey']) {
      if (schema[k] == null || schema[k].toString().trim().isEmpty) {
        errs.add('Missing required property "$k".');
      }
    }
    if (schema['api'] is! List || (schema['api'] as List).isEmpty) {
      errs.add('"api" must be a non-empty list.');
    }
    if (schema['fields'] is! List || (schema['fields'] as List).isEmpty) {
      errs.add('"fields" must be a non-empty list.');
    }
    return errs;
  }

  static String makeUuid() {
    final rng = Random();
    String hex(int n) => List.generate(n, (_) => rng.nextInt(16).toRadixString(16)).join();
    return '${hex(8)}-${hex(4)}-4${hex(3)}-a${hex(3)}-${hex(12)}';
  }
}
