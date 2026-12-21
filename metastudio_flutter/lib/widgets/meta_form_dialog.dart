import 'package:flutter/material.dart';
import '../data/meta_api_client.dart';
import '../engine/meta_engine.dart';
import '../theme/meta_theme.dart';

class MetaFormDialog extends StatefulWidget {
  const MetaFormDialog({
    super.key,
    required this.client,
    required this.schema,
    required this.mode,
    this.existing,
  });

  final MetaApiClient client;
  final Map<String, dynamic> schema;
  final String mode;
  final Map<String, dynamic>? existing;

  @override
  State<MetaFormDialog> createState() => _MetaFormDialogState();
}

class _MetaFormDialogState extends State<MetaFormDialog> {
  late Map<String, dynamic> _draft;
  bool _showErrors = false;
  bool _saving = false;

  @override
  void initState() {
    super.initState();
    _draft = {};
    if (widget.mode == 'edit' && widget.existing != null) {
      _draft = Map<String, dynamic>.from(widget.existing!);
    } else {
      for (final raw in (widget.schema['fields'] as List? ?? const [])) {
        final f = raw as Map<String, dynamic>;
        final name = f['name'].toString();
        _draft[name] = f['default'] ?? (f['type'] == 'boolean' ? false : '');
      }
    }
  }

  Future<void> _submit() async {
    setState(() => _showErrors = true);
    final tbl = widget.schema['table'].toString();
    final check = MetaEngine.validateRecord(
      widget.schema,
      _draft,
      widget.mode,
      widget.client.permissions,
      widget.client.records[tbl] ?? const [],
    );
    if (!check.ok) return;

    setState(() => _saving = true);
    final pk = (widget.schema['primaryKey'] ?? 'id').toString();
    final res = await widget.client.execute(
      widget.schema,
      widget.mode == 'create' ? 'create' : 'update',
      id: widget.existing?[pk]?.toString(),
      body: check.record,
    );
    if (!mounted) return;
    setState(() => _saving = false);
    if (res.ok) {
      Navigator.pop(context, true);
    } else {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(res.error ?? 'Save failed.')),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    final tbl = widget.schema['table'].toString();
    final eval = MetaEngine.validateRecord(
      widget.schema,
      _draft,
      widget.mode,
      widget.client.permissions,
      widget.client.records[tbl] ?? const [],
    );
    final lookupMaps = widget.client.buildLookupMaps(widget.schema);
    final fields = (widget.schema['fields'] as List? ?? const []).cast<Map<String, dynamic>>();

    return AlertDialog(
      title: Text('${widget.mode == 'create' ? 'Create' : 'Edit'} ${widget.schema['title']}'),
      content: SizedBox(
        width: 540,
        child: SingleChildScrollView(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            mainAxisSize: MainAxisSize.min,
            children: [
              if (_showErrors && eval.businessErrors.isNotEmpty)
                Container(
                  margin: const EdgeInsets.only(bottom: 12),
                  padding: const EdgeInsets.all(10),
                  decoration: BoxDecoration(
                    color: MetaColors.dangerSoft,
                    borderRadius: BorderRadius.circular(6),
                    border: Border.all(color: MetaColors.danger.withValues(alpha: 0.3)),
                  ),
                  child: Text(eval.businessErrors.join('\n'), style: const TextStyle(color: MetaColors.danger, fontSize: 12.5)),
                ),
              if (eval.businessWarnings.isNotEmpty)
                Container(
                  margin: const EdgeInsets.only(bottom: 12),
                  padding: const EdgeInsets.all(10),
                  decoration: BoxDecoration(
                    color: MetaColors.warnSoft,
                    borderRadius: BorderRadius.circular(6),
                    border: Border.all(color: MetaColors.warn.withValues(alpha: 0.3)),
                  ),
                  child: Text(eval.businessWarnings.join('\n'), style: const TextStyle(color: MetaColors.warn, fontSize: 12.5)),
                ),
              ...fields.where((f) => eval.fieldStates[f['name']]?.visible == true).map((f) {
                final name = f['name'].toString();
                final st = eval.fieldStates[name]!;
                final label = ((f['ui'] as Map?)?['label'] ?? f['label'] ?? name).toString() + (st.required ? ' *' : '');
                final errText = (_showErrors && eval.fieldErrors[name]?.isNotEmpty == true)
                    ? eval.fieldErrors[name]!.first
                    : null;
                final widgetType = (f['widget'] ?? 'text').toString();

                if (widgetType == 'switch' || f['type'] == 'boolean') {
                  final checked = (st.derivedValue ?? _draft[name]) == true;
                  return SwitchListTile(
                    contentPadding: EdgeInsets.zero,
                    title: Text(label, style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w600)),
                    subtitle: st.helperText.isNotEmpty ? Text(st.helperText, style: const TextStyle(fontSize: 11.5)) : null,
                    value: checked,
                    onChanged: st.readOnly ? null : (v) => setState(() => _draft[name] = v),
                  );
                }

                if (widgetType == 'select') {
                  final opts = (f['options'] as List? ?? const []).cast<Map<String, dynamic>>();
                  final cur = _draft[name]?.toString();
                  return Padding(
                    padding: const EdgeInsets.only(bottom: 12),
                    child: DropdownButtonFormField<String>(
                      initialValue: opts.any((o) => o['value'].toString() == cur) ? cur : null,
                      decoration: InputDecoration(labelText: label, errorText: errText, helperText: st.helperText.isNotEmpty ? st.helperText : null),
                      items: opts.map((o) => DropdownMenuItem(value: o['value'].toString(), child: Text((o['label'] ?? o['value']).toString()))).toList(),
                      onChanged: st.readOnly ? null : (v) => setState(() => _draft[name] = v ?? ''),
                    ),
                  );
                }

                if (widgetType == 'reference') {
                  final opts = lookupMaps[name] ?? const {};
                  final cur = _draft[name]?.toString();
                  return Padding(
                    padding: const EdgeInsets.only(bottom: 12),
                    child: DropdownButtonFormField<String>(
                      initialValue: opts.containsKey(cur) ? cur : null,
                      decoration: InputDecoration(labelText: label, errorText: errText, helperText: st.helperText.isNotEmpty ? st.helperText : null),
                      items: opts.entries.map((e) => DropdownMenuItem(value: e.key, child: Text(e.value))).toList(),
                      onChanged: st.readOnly ? null : (v) => setState(() => _draft[name] = v ?? ''),
                    ),
                  );
                }

                return Padding(
                  padding: const EdgeInsets.only(bottom: 12),
                  child: TextFormField(
                    initialValue: (_draft[name] ?? '').toString(),
                    readOnly: st.readOnly,
                    maxLines: widgetType == 'textarea' ? 3 : 1,
                    keyboardType: (widgetType == 'number' || f['type'] == 'integer') ? TextInputType.number : TextInputType.text,
                    decoration: InputDecoration(labelText: label, errorText: errText, helperText: st.helperText.isNotEmpty ? st.helperText : null),
                    onChanged: (v) {
                      setState(() {
                        _draft[name] = (f['type'] == 'integer' || f['type'] == 'number') ? (num.tryParse(v) ?? '') : v;
                      });
                    },
                  ),
                );
              }),
            ],
          ),
        ),
      ),
      actions: [
        TextButton(onPressed: () => Navigator.pop(context), child: const Text('Cancel')),
        FilledButton(
          onPressed: _saving ? null : _submit,
          child: Text(widget.mode == 'create' ? 'Create Record' : 'Save Changes'),
        ),
      ],
    );
  }
}
