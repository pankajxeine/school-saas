import 'package:flutter/material.dart';

enum DataViewMode { table, cards }

class ResponsiveDataView<T> extends StatefulWidget {
  const ResponsiveDataView({
    super.key,
    required this.items,
    required this.columns,
    required this.rowCells,
    required this.cardBuilder,
    this.searchHint = 'Search records...',
    this.searchMatcher,
    this.emptyTitle = 'No matching records',
    this.emptySubtitle = 'Adjust your search query or filters to see records.',
    this.toolbarTrailing,
    this.onRowTap,
    this.showSearch = true,
    this.showToggle = true,
  });

  final List<T> items;
  final List<DataColumn> columns;
  final List<DataCell> Function(T item) rowCells;
  final Widget Function(BuildContext context, T item) cardBuilder;
  final String searchHint;
  final bool Function(T item, String query)? searchMatcher;
  final String emptyTitle;
  final String emptySubtitle;
  final Widget? toolbarTrailing;
  final void Function(T item)? onRowTap;
  final bool showSearch;
  final bool showToggle;

  @override
  State<ResponsiveDataView<T>> createState() => _ResponsiveDataViewState<T>();
}

class _ResponsiveDataViewState<T> extends State<ResponsiveDataView<T>> {
  DataViewMode? _overrideMode;
  String _query = '';
  final TextEditingController _searchCtrl = TextEditingController();

  @override
  void dispose() {
    _searchCtrl.dispose();
    super.dispose();
  }

  List<T> get _filtered {
    final q = _query.trim().toLowerCase();
    if (q.isEmpty || widget.searchMatcher == null) return widget.items;
    return widget.items.where((it) => widget.searchMatcher!(it, q)).toList();
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final filtered = _filtered;

    return LayoutBuilder(
      builder: (context, constraints) {
        final autoMode = constraints.maxWidth >= 768 ? DataViewMode.table : DataViewMode.cards;
        final mode = _overrideMode ?? autoMode;

        return Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            if (widget.showSearch || widget.showToggle || widget.toolbarTrailing != null)
              Padding(
                padding: const EdgeInsets.only(bottom: 12),
                child: Wrap(
                  spacing: 10,
                  runSpacing: 10,
                  crossAxisAlignment: WrapCrossAlignment.center,
                  alignment: WrapAlignment.spaceBetween,
                  children: [
                    if (widget.showSearch && widget.searchMatcher != null)
                      SizedBox(
                        width: constraints.maxWidth >= 520 ? 300 : constraints.maxWidth,
                        child: TextField(
                          controller: _searchCtrl,
                          onChanged: (v) => setState(() => _query = v),
                          decoration: InputDecoration(
                            hintText: widget.searchHint,
                            prefixIcon: const Icon(Icons.search, size: 18),
                            suffixIcon: _query.isEmpty
                                ? null
                                : IconButton(
                                    icon: const Icon(Icons.close, size: 16),
                                    onPressed: () {
                                      _searchCtrl.clear();
                                      setState(() => _query = '');
                                    },
                                  ),
                          ),
                        ),
                      ),
                    Wrap(
                      spacing: 8,
                      runSpacing: 8,
                      crossAxisAlignment: WrapCrossAlignment.center,
                      children: [
                        if (widget.toolbarTrailing != null) widget.toolbarTrailing!,
                        if (widget.showToggle)
                          SegmentedButton<DataViewMode>(
                            showSelectedIcon: false,
                            segments: const [
                              ButtonSegment(
                                value: DataViewMode.table,
                                icon: Icon(Icons.table_rows_outlined, size: 16),
                                label: Text('Table'),
                              ),
                              ButtonSegment(
                                value: DataViewMode.cards,
                                icon: Icon(Icons.grid_view_outlined, size: 16),
                                label: Text('Cards'),
                              ),
                            ],
                            selected: {mode},
                            onSelectionChanged: (sel) {
                              if (sel.isNotEmpty) {
                                setState(() => _overrideMode = sel.first);
                              }
                            },
                          ),
                      ],
                    ),
                  ],
                ),
              ),
            if (filtered.isEmpty)
              Card(
                child: Padding(
                  padding: const EdgeInsets.all(28),
                  child: Column(
                    children: [
                      Icon(
                        Icons.inbox_outlined,
                        size: 32,
                        color: theme.colorScheme.onSurface.withValues(alpha: 0.4),
                      ),
                      const SizedBox(height: 8),
                      Text(
                        widget.emptyTitle,
                        style: theme.textTheme.titleSmall?.copyWith(fontWeight: FontWeight.w600),
                      ),
                      const SizedBox(height: 4),
                      Text(
                        widget.emptySubtitle,
                        textAlign: TextAlign.center,
                        style: theme.textTheme.bodySmall?.copyWith(
                          color: theme.colorScheme.onSurface.withValues(alpha: 0.62),
                        ),
                      ),
                    ],
                  ),
                ),
              )
            else if (mode == DataViewMode.table)
              Card(
                clipBehavior: Clip.antiAlias,
                child: SingleChildScrollView(
                  scrollDirection: Axis.horizontal,
                  child: ConstrainedBox(
                    constraints: BoxConstraints(minWidth: constraints.maxWidth - 2),
                    child: DataTable(
                      headingRowHeight: 42,
                      dataRowMinHeight: 46,
                      dataRowMaxHeight: 62,
                      horizontalMargin: 16,
                      columnSpacing: 20,
                      headingRowColor: WidgetStateProperty.all(
                        theme.colorScheme.onSurface.withValues(alpha: 0.03),
                      ),
                      columns: widget.columns,
                      rows: filtered.map((item) {
                        return DataRow(
                          onSelectChanged: widget.onRowTap == null
                              ? null
                              : (_) => widget.onRowTap!(item),
                          cells: widget.rowCells(item),
                        );
                      }).toList(),
                    ),
                  ),
                ),
              )
            else
              Column(
                children: filtered
                    .map(
                      (item) => Padding(
                        padding: const EdgeInsets.only(bottom: 10),
                        child: widget.cardBuilder(context, item),
                      ),
                    )
                    .toList(),
              ),
          ],
        );
      },
    );
  }
}
