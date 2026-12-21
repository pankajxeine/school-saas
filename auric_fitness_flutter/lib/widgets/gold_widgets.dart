import 'package:flutter/material.dart';
import '../theme/auric_theme.dart';

class GoldMetricTile extends StatelessWidget {
  const GoldMetricTile({
    super.key,
    required this.label,
    required this.value,
    required this.subtitle,
    this.highlight = false,
  });

  final String label;
  final String value;
  final String subtitle;
  final bool highlight;

  @override
  Widget build(BuildContext context) {
    return Container(
      width: 210,
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: AuricColors.surface,
        borderRadius: BorderRadius.circular(10),
        border: Border.all(color: AuricColors.border),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(label, style: const TextStyle(color: AuricColors.inkMuted, fontSize: 12)),
          const SizedBox(height: 6),
          Text(
            value,
            style: TextStyle(
              color: highlight ? AuricColors.goldInk : AuricColors.ink,
              fontSize: 26,
              fontWeight: FontWeight.w700,
            ),
          ),
          const SizedBox(height: 4),
          Text(subtitle, style: const TextStyle(color: AuricColors.inkMuted, fontSize: 11.5)),
        ],
      ),
    );
  }
}

class SectionTileCard extends StatelessWidget {
  const SectionTileCard({
    super.key,
    required this.title,
    required this.meta,
    required this.detail,
    this.trailing,
  });

  final String title;
  final String meta;
  final String detail;
  final Widget? trailing;

  @override
  Widget build(BuildContext context) {
    return Card(
      margin: const EdgeInsets.only(bottom: 12),
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Row(
          children: [
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(meta, style: const TextStyle(color: AuricColors.goldInk, fontSize: 11.5, fontWeight: FontWeight.w600)),
                  const SizedBox(height: 3),
                  Text(title, style: const TextStyle(color: AuricColors.ink, fontSize: 16, fontWeight: FontWeight.w700)),
                  const SizedBox(height: 4),
                  Text(detail, style: const TextStyle(color: AuricColors.inkMuted, fontSize: 12.5)),
                ],
              ),
            ),
            if (trailing != null) trailing!,
          ],
        ),
      ),
    );
  }
}
