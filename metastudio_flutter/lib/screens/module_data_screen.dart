import 'package:flutter/material.dart';
import '../data/meta_api_client.dart';
import '../engine/meta_engine.dart';
import '../theme/meta_theme.dart';
import '../widgets/meta_form_dialog.dart';

class ModuleDataScreen extends StatefulWidget {
  const ModuleDataScreen({super.key, required this.client});
  final MetaApiClient client;

  @override
  State<ModuleDataScreen> createState() => _ModuleDataScreenState();
}

class _ModuleDataScreenState extends State<ModuleDataScreen> {
  String _search = '';
  bool _cardsMode = false;
  final Map<String, String> _filters = {};

  @override
  Widget build(BuildContext context) {
    final schema = widget.client.activeSchema;
    if (schema.isEmpty) return const Center(child: CircularProgressIndicator());

    final table = schema['table'].toString();
    final pk = (schema['primaryKey'] ?? 'id').toString();
    final allRows = widget.client.records[table] ?? const [];
    final lookupMaps = widget.client.buildLookupMaps(schema);
    final quickFields = ((schema['search'] as Map?)?['quickSearch'] as List?)?.cast<String>() ?? const [];
    final filterDefs = ((schema['search'] as Map?)?['filters'] as List?)?.cast<Map<String, dynamic>>() ?? const [];

    final filtered = allRows.where((row) {
      if (_search.trim().isNotEmpty) {
        final q = _search.trim().toLowerCase();
        final hit = quickFields.any((f) {
          final v = (row[f] ?? '').toString().toLowerCase();
          final lv = (lookupMaps[f]?[row[f]?.toString()] ?? '').toLowerCase();
          return v.contains(q) || lv.contains(q);
        });
        if (!hit) return false;
      }
      for (final fd in filterDefs) {
        final key = fd['field'].toString();
        final fv = _filters[key];
        if (fv != null && fv.isNotEmpty) {
          if (!MetaEngine.evaluateCondition({'field': key, 'op': 'eq', 'value': fv}, row)) return false;
        }
      }
      return true;
    }).toList();

    final stats = MetaEngine.computeStatistics(schema, allRows, filtered.length);
    final tableStates = MetaEngine.evaluateFieldRules(schema, const {}, 'table', widget.client.permissions);
    final cols = ((schema['fields'] as List?) ?? const [])
        .cast<Map<String, dynamic>>()
        .where((f) => tableStates[f['name']]?.visible == true)
        .toList();
    final isMobile = MediaQuery.sizeOf(context).width < 760;
    final showCards = _cardsMode || isMobile;

    return ListView(
      padding: const EdgeInsets.all(20),
      children: [
        Wrap(
          alignment: WrapAlignment.spaceBetween,
          crossAxisAlignment: WrapCrossAlignment.center,
          runSpacing: 12,
          children: [
            Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text((schema['title'] ?? 'Module').toString(), style: const TextStyle(fontSize: 22, fontWeight: FontWeight.w700)),
                Text((schema['description'] ?? '').toString(), style: const TextStyle(fontSize: 12.5, color: MetaColors.inkMuted)),
              ],
            ),
            FilledButton.icon(
              onPressed: () => showDialog(
                context: context,
                builder: (_) => MetaFormDialog(client: widget.client, schema: schema, mode: 'create'),
              ),
              icon: const Icon(Icons.add, size: 18),
              label: Text('New ${schema['title']}'),
            ),
          ],
        ),
        const SizedBox(height: 16),
        Wrap(
          spacing: 12,
          runSpacing: 12,
          children: stats.map((st) => SizedBox(
            width: isMobile ? (MediaQuery.sizeOf(context).width - 52) / 2 : 190,
            child: Card(
              child: Padding(
                padding: const EdgeInsets.all(14),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(st.label, style: const TextStyle(fontSize: 12, color: MetaColors.inkMuted)),
                    const SizedBox(height: 4),
                    Text('${st.value}', style: TextStyle(fontSize: 24, fontWeight: FontWeight.w700, color: MetaColors.toneColor(st.color))),
                    Text(st.source, style: const TextStyle(fontSize: 10.5, color: MetaColors.inkMuted), overflow: TextOverflow.ellipsis),
                  ],
                ),
              ),
            ),
          )).toList(),
        ),
        const SizedBox(height: 16),
        Card(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Padding(
                padding: const EdgeInsets.all(12),
                child: Wrap(
                  spacing: 8,
                  runSpacing: 8,
                  crossAxisAlignment: WrapCrossAlignment.center,
                  children: [
                    SizedBox(
                      width: isMobile ? double.infinity : 260,
                      child: TextField(
                        decoration: InputDecoration(
                          prefixIcon: const Icon(Icons.search, size: 18),
                          hintText: 'Search ${schema['title']}...',
                        ),
                        onChanged: (v) => setState(() => _search = v),
                      ),
                    ),
                    ...filterDefs.map((fd) {
                      final key = fd['field'].toString();
                      final isRef = fd['widget'] == 'reference';
                      final items = isRef
                          ? (lookupMaps[key] ?? const {}).entries.map((e) => DropdownMenuItem(value: e.key, child: Text(e.value))).toList()
                          : ((fd['options'] as List?) ?? const []).map((o) {
                              final m = o as Map<String, dynamic>;
                              return DropdownMenuItem(value: m['value'].toString(), child: Text((m['label'] ?? m['value']).toString()));
                            }).toList();
                      return SizedBox(
                        width: isMobile ? double.infinity : 155,
                        child: DropdownButtonFormField<String>(
                          initialValue: _filters[key]?.isNotEmpty == true ? _filters[key] : null,
                          decoration: InputDecoration(labelText: (fd['label'] ?? key).toString()),
                          items: [const DropdownMenuItem(value: '', child: Text('All')), ...items],
                          onChanged: (v) => setState(() => _filters[key] = v ?? ''),
                        ),
                      );
                    }),
                    if (!isMobile)
                      SegmentedButton<bool>(
                        segments: const [
                          ButtonSegment(value: false, label: Text('Table')),
                          ButtonSegment(value: true, label: Text('Cards')),
                        ],
                        selected: {_cardsMode},
                        onSelectionChanged: (s) => setState(() => _cardsMode = s.first),
                      ),
                  ],
                ),
              ),
              const Divider(height: 1),
              if (showCards)
                Padding(
                  padding: const EdgeInsets.all(12),
                  child: Wrap(
                    spacing: 12,
                    runSpacing: 12,
                    children: filtered.map((row) {
                      final cond = MetaEngine.evaluateConditionalViews(schema, row);
                      return Container(
                        width: isMobile ? double.infinity : 300,
                        padding: const EdgeInsets.all(14),
                        decoration: BoxDecoration(
                          color: MetaColors.rowTint(cond.rowTone),
                          borderRadius: BorderRadius.circular(8),
                          border: Border.all(color: MetaColors.border),
                        ),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text((row['name'] ?? row['record_code'] ?? '').toString(), style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 15)),
                            const SizedBox(height: 4),
                            Text((row['description'] ?? '').toString(), style: const TextStyle(fontSize: 12.5, color: MetaColors.inkSecondary)),
                            const SizedBox(height: 8),
                            Row(
                              mainAxisAlignment: MainAxisAlignment.end,
                              children: [
                                TextButton(
                                  onPressed: () => showDialog(
                                    context: context,
                                    builder: (_) => MetaFormDialog(client: widget.client, schema: schema, mode: 'edit', existing: row),
                                  ),
                                  child: const Text('Edit'),
                                ),
                                TextButton(
                                  onPressed: () async {
                                    final res = await widget.client.execute(schema, 'delete', id: row[pk]?.toString());
                                    if (!context.mounted) return;
                                    if (!res.ok) {
                                      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(res.error ?? 'Delete blocked.')));
                                    }
                                  },
                                  child: const Text('Delete', style: TextStyle(color: MetaColors.danger)),
                                ),
                              ],
                            ),
                          ],
                        ),
                      );
                    }).toList(),
                  ),
                )
              else
                SingleChildScrollView(
                  scrollDirection: Axis.horizontal,
                  child: DataTable(
                    columns: [
                      ...cols.map((f) => DataColumn(label: Text(((f['ui'] as Map?)?['label'] ?? f['label'] ?? f['name']).toString()))),
                      const DataColumn(label: Text('Actions')),
                    ],
                    rows: filtered.map((row) {
                      final cond = MetaEngine.evaluateConditionalViews(schema, row);
                      return DataRow(
                        color: WidgetStateProperty.all(MetaColors.rowTint(cond.rowTone)),
                        cells: [
                          ...cols.map((f) {
                            final fn = f['name'].toString();
                            final cellCond = cond.cells[fn];
                            final val = lookupMaps[fn]?[row[fn]?.toString()] ??
                                MetaEngine.applyMasking(row[fn], (f['security'] as Map?)?['masking'] as Map<String, dynamic>?);
                            final text = '${cellCond?.prefix ?? ''}$val${cellCond?.suffix ?? ''}';
                            return DataCell(Text(
                              text,
                              style: TextStyle(
                                fontSize: 12.5,
                                color: cellCond != null ? MetaColors.toneColor(cellCond.style) : MetaColors.ink,
                                fontWeight: cellCond != null ? FontWeight.w600 : FontWeight.w400,
                              ),
                            ));
                          }),
                          DataCell(Row(
                            children: [
                              TextButton(
                                onPressed: () => showDialog(
                                  context: context,
                                  builder: (_) => MetaFormDialog(client: widget.client, schema: schema, mode: 'edit', existing: row),
                                ),
                                child: const Text('Edit'),
                              ),
                              TextButton(
                                onPressed: () async {
                                  final res = await widget.client.execute(schema, 'delete', id: row[pk]?.toString());
                                  if (!context.mounted) return;
                                  if (!res.ok) {
                                    ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(res.error ?? 'Delete blocked.')));
                                  }
                                },
                                child: const Text('Delete', style: TextStyle(color: MetaColors.danger)),
                              ),
                            ],
                          )),
                        ],
                      );
                    }).toList(),
                  ),
                ),
            ],
          ),
        ),
      ],
    );
  }
}
