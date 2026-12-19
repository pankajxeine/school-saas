import 'package:flutter/material.dart';

enum DataViewLayout { auto, table, cards }

class ResponsiveDataView<T> extends StatelessWidget {
  const ResponsiveDataView({
    super.key,
    required this.items,
    required this.layout,
    required this.columns,
    required this.rowBuilder,
    required this.cardBuilder,
    this.breakpoint = 768,
    this.emptyText = 'No records match your filters.',
  });

  final List<T> items;
  final DataViewLayout layout;
  final List<DataColumn> columns;
  final DataRow Function(T item) rowBuilder;
  final Widget Function(BuildContext context, T item) cardBuilder;
  final double breakpoint;
  final String emptyText;

  bool resolveTable(double width) {
    if (layout == DataViewLayout.table) return true;
    if (layout == DataViewLayout.cards) return false;
    return width >= breakpoint;
  }

  @override
  Widget build(BuildContext context) {
    if (items.isEmpty) {
      return Card(
        child: Padding(
          padding: const EdgeInsets.all(32),
          child: Center(child: Text(emptyText)),
        ),
      );
    }

    return LayoutBuilder(
      builder: (context, constraints) {
        if (resolveTable(constraints.maxWidth)) {
          return Card(
            clipBehavior: Clip.antiAlias,
            child: SingleChildScrollView(
              scrollDirection: Axis.horizontal,
              child: ConstrainedBox(
                constraints: BoxConstraints(minWidth: constraints.maxWidth),
                child: DataTable(
                  columns: columns,
                  rows: [for (final item in items) rowBuilder(item)],
                ),
              ),
            ),
          );
        }

        return Column(
          children: [
            for (var i = 0; i < items.length; i++) ...[
              cardBuilder(context, items[i]),
              if (i < items.length - 1) const SizedBox(height: 12),
            ],
          ],
        );
      },
    );
  }
}

class LayoutModeToggle extends StatelessWidget {
  const LayoutModeToggle({super.key, required this.value, required this.onChanged});
  final DataViewLayout value;
  final ValueChanged<DataViewLayout> onChanged;

  @override
  Widget build(BuildContext context) {
    final isNarrow = MediaQuery.sizeOf(context).width < 768;
    final effective = value == DataViewLayout.auto
        ? (isNarrow ? DataViewLayout.cards : DataViewLayout.table)
        : value;
    return SegmentedButton<DataViewLayout>(
      showSelectedIcon: false,
      segments: const [
        ButtonSegment(value: DataViewLayout.table, icon: Icon(Icons.table_rows_outlined, size: 18), label: Text('Table')),
        ButtonSegment(value: DataViewLayout.cards, icon: Icon(Icons.grid_view_rounded, size: 18), label: Text('Cards')),
      ],
      selected: {effective},
      onSelectionChanged: (s) => onChanged(s.first),
    );
  }
}
