import 'package:flutter/material.dart';

class StatusLabel extends StatelessWidget {
  const StatusLabel(this.text, {super.key, this.isError = false, this.isSuccess = false});

  final String text;
  final bool isError;
  final bool isSuccess;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final color = isError
        ? scheme.error
        : isSuccess
            ? const Color(0xFF146C2E)
            : scheme.onSurfaceVariant;
    return Text(
      text,
      style: TextStyle(fontSize: 12, fontWeight: FontWeight.w600, color: color),
    );
  }
}
