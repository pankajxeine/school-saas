import 'package:flutter/material.dart';
import '../theme/campus_theme.dart';

class StatusLabel extends StatelessWidget {
  const StatusLabel({super.key, required this.status, this.label});

  final String status;
  final String? label;

  Color _tone() {
    switch (status.toLowerCase()) {
      case 'active':
      case 'paid':
      case 'approved':
      case 'available':
      case 'safe':
        return CampusPalette.ok;
      case 'overdue':
      case 'blocked':
      case 'anaphylaxis':
      case 'low_stock':
        return CampusPalette.danger;
      case 'pending':
      case 'partially_paid':
      case 'requested':
      case 'marks_entry':
      case 'in_progress':
        return CampusPalette.warn;
      default:
        return CampusPalette.info;
    }
  }

  @override
  Widget build(BuildContext context) {
    final c = _tone();
    final text = label ?? status.replaceAll('_', ' ');
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        Container(
          width: 6,
          height: 6,
          decoration: BoxDecoration(color: c, shape: BoxShape.circle),
        ),
        const SizedBox(width: 6),
        Text(
          text,
          style: TextStyle(fontSize: 12.5, fontWeight: FontWeight.w600, color: c),
        ),
      ],
    );
  }
}
