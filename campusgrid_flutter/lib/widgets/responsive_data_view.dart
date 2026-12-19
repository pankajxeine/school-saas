import 'package:flutter/material.dart';

class ResponsiveDataView<T> extends StatefulWidget {
  const ResponsiveDataView({
    super.key,
    required this.items,
    required this.columns,
    required this.rowBuilder,
    required this.cardBuilder,
  });

  final List<T> items;
  final List<DataColumn> columns;
  final DataRow Function(T item) rowBuilder;
  final Widget Function(T item) cardBuilder;

  @override
  State<ResponsiveDataView<T>> createState() => _ResponsiveDataViewState<T>();
}

class _ResponsiveDataViewState<T> extends State<ResponsiveDataView<T>> {
  bool? _overrideCards;

  @override
  Widget build(BuildContext context) {
    final isMobile = MediaQuery.sizeOf(context).width < 768;
    final showCards = _overrideCards ?? isMobile;

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Align(
          alignment: Alignment.centerRight,
          child: SegmentedButton<bool>(
            segments: const [
              ButtonSegment<bool>(value: false, label: Text('Table')),
              ButtonSegment<bool>(value: true, label: Text('Cards')),
            ],
            selected: {showCards},
            onSelectionChanged: (set) {
              setState(() => _overrideCards = set.first);
            },
          ),
        ),
        const SizedBox(height: 12),
        if (showCards)
          Wrap(
            spacing: 12,
            runSpacing: 12,
            children: widget.items
                .map((e) => SizedBox(width: isMobile ? double.infinity : 320, child: widget.cardBuilder(e)))
                .toList(),
          )
        else
          Card(
            child: SingleChildScrollView(
              scrollDirection: Axis.horizontal,
              child: DataTable(
                columns: widget.columns,
                rows: widget.items.map(widget.rowBuilder).toList(),
              ),
            ),
          ),
      ],
    );
  }
}
