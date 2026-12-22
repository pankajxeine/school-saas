import 'package:flutter/material.dart';

class AuthPageHeader extends StatelessWidget {
  const AuthPageHeader({
    super.key,
    required this.title,
    required this.subtitle,
    this.schemaRef,
    this.icon,
    this.actions = const [],
  });

  final String title;
  final String subtitle;
  final String? schemaRef;
  final IconData? icon;
  final List<Widget> actions;

  @override
  Widget build(BuildContext context) {
    final primary = Theme.of(context).colorScheme.primary;
    final tt = Theme.of(context).textTheme;
    return Wrap(
      spacing: 14,
      runSpacing: 12,
      alignment: WrapAlignment.spaceBetween,
      crossAxisAlignment: WrapCrossAlignment.center,
      children: [
        ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 680),
          child: Row(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              if (icon != null) ...[
                Container(
                  width: 40,
                  height: 40,
                  decoration: BoxDecoration(
                    color: primary.withValues(alpha: 0.10),
                    borderRadius: BorderRadius.circular(8),
                    border: Border.all(color: primary.withValues(alpha: 0.24)),
                  ),
                  child: Icon(icon, size: 20, color: primary),
                ),
                const SizedBox(width: 12),
              ],
              Flexible(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    if (schemaRef != null) ...[
                      Text(
                        schemaRef!,
                        style: TextStyle(fontSize: 11.5, fontWeight: FontWeight.w600, color: primary, fontFamily: 'monospace'),
                      ),
                      const SizedBox(height: 2),
                    ],
                    Text(title, style: tt.headlineSmall?.copyWith(fontWeight: FontWeight.w700, letterSpacing: -0.4)),
                    const SizedBox(height: 3),
                    Text(subtitle, style: tt.bodyMedium?.copyWith(color: Theme.of(context).colorScheme.onSurfaceVariant, height: 1.4)),
                  ],
                ),
              ),
            ],
          ),
        ),
        if (actions.isNotEmpty)
          Wrap(
            spacing: 10,
            runSpacing: 8,
            children: actions,
          ),
      ],
    );
  }
}

class AuthHeroCard extends StatelessWidget {
  const AuthHeroCard({
    super.key,
    required this.kicker,
    required this.title,
    required this.subtitle,
    required this.primaryLabel,
    required this.onPrimary,
    this.secondaryLabel,
    this.onSecondary,
    this.tertiaryLabel,
    this.onTertiary,
    this.badges = const [],
  });

  final String kicker;
  final String title;
  final String subtitle;
  final String primaryLabel;
  final VoidCallback onPrimary;
  final String? secondaryLabel;
  final VoidCallback? onSecondary;
  final String? tertiaryLabel;
  final VoidCallback? onTertiary;
  final List<String> badges;

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final bg = isDark ? const Color(0xFF13222F) : const Color(0xFF1B4E6B);
    final border = isDark ? const Color(0xFF284357) : const Color(0xFF143C53);
    return Container(
      decoration: BoxDecoration(
        color: bg,
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: border),
      ),
      padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 24),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              const Icon(Icons.shield_outlined, size: 15, color: Color(0xFFBBD7E6)),
              const SizedBox(width: 7),
              Flexible(
                child: Text(
                  kicker,
                  style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w700, color: Color(0xFFBBD7E6), letterSpacing: 0.7),
                ),
              ),
            ],
          ),
          const SizedBox(height: 10),
          ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 660),
            child: Text(
              title,
              style: const TextStyle(fontSize: 28, fontWeight: FontWeight.w700, color: Colors.white, height: 1.12, letterSpacing: -0.5),
            ),
          ),
          const SizedBox(height: 8),
          ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 620),
            child: Text(
              subtitle,
              style: TextStyle(fontSize: 13.5, color: Colors.white.withValues(alpha: 0.86), height: 1.48),
            ),
          ),
          const SizedBox(height: 18),
          Wrap(
            spacing: 10,
            runSpacing: 8,
            children: [
              FilledButton.icon(
                style: FilledButton.styleFrom(
                  backgroundColor: Colors.white,
                  foregroundColor: const Color(0xFF143C53),
                  padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 11),
                ),
                onPressed: onPrimary,
                icon: const Icon(Icons.account_tree_outlined, size: 17),
                label: Text(primaryLabel, style: const TextStyle(fontWeight: FontWeight.w700)),
              ),
              if (secondaryLabel != null && onSecondary != null)
                OutlinedButton.icon(
                  style: OutlinedButton.styleFrom(
                    foregroundColor: Colors.white,
                    side: BorderSide(color: Colors.white.withValues(alpha: 0.42)),
                    padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 11),
                  ),
                  onPressed: onSecondary,
                  icon: const Icon(Icons.verified_user_outlined, size: 16),
                  label: Text(secondaryLabel!, style: const TextStyle(fontWeight: FontWeight.w600)),
                ),
              if (tertiaryLabel != null && onTertiary != null)
                TextButton.icon(
                  style: TextButton.styleFrom(
                    foregroundColor: const Color(0xFFD5E7F1),
                    padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 11),
                  ),
                  onPressed: onTertiary,
                  icon: const Icon(Icons.tune_rounded, size: 16),
                  label: Text(tertiaryLabel!, style: const TextStyle(fontWeight: FontWeight.w600)),
                ),
            ],
          ),
          if (badges.isNotEmpty) ...[
            const SizedBox(height: 16),
            Wrap(
              spacing: 14,
              runSpacing: 6,
              children: badges.map((b) => Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Container(width: 5, height: 5, decoration: const BoxDecoration(color: Color(0xFF93C5DF), shape: BoxShape.circle)),
                      const SizedBox(width: 6),
                      Text(b, style: TextStyle(fontSize: 11.5, color: Colors.white.withValues(alpha: 0.84), fontWeight: FontWeight.w500)),
                    ],
                  )).toList(),
            ),
          ],
        ],
      ),
    );
  }
}

class AuthStatItem {
  const AuthStatItem({
    required this.label,
    required this.value,
    required this.sub,
    required this.icon,
    this.statusColor,
    this.onTap,
  });

  final String label;
  final String value;
  final String sub;
  final IconData icon;
  final Color? statusColor;
  final VoidCallback? onTap;
}

class AuthStatsGrid extends StatelessWidget {
  const AuthStatsGrid({super.key, required this.items});
  final List<AuthStatItem> items;

  @override
  Widget build(BuildContext context) {
    return LayoutBuilder(
      builder: (context, c) {
        final cols = c.maxWidth >= 980 ? 4 : (c.maxWidth >= 560 ? 2 : 1);
        final w = (c.maxWidth - (cols - 1) * 12) / cols;
        return Wrap(
          spacing: 12,
          runSpacing: 12,
          children: items.map((item) => SizedBox(
                width: w,
                child: _StatTile(item: item),
              )).toList(),
        );
      },
    );
  }
}

class _StatTile extends StatelessWidget {
  const _StatTile({required this.item});
  final AuthStatItem item;

  @override
  Widget build(BuildContext context) {
    final accent = item.statusColor ?? Theme.of(context).colorScheme.primary;
    return Material(
      color: Colors.transparent,
      child: InkWell(
        borderRadius: BorderRadius.circular(8),
        onTap: item.onTap,
        child: Container(
          padding: const EdgeInsets.all(16),
          decoration: BoxDecoration(
            color: Theme.of(context).colorScheme.surface,
            borderRadius: BorderRadius.circular(8),
            border: Border.all(color: Theme.of(context).dividerColor),
          ),
          child: Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Container(
                width: 38,
                height: 38,
                decoration: BoxDecoration(
                  color: accent.withValues(alpha: 0.09),
                  borderRadius: BorderRadius.circular(7),
                  border: Border.all(color: accent.withValues(alpha: 0.22)),
                ),
                child: Icon(item.icon, size: 19, color: accent),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      item.label,
                      style: TextStyle(fontSize: 12, fontWeight: FontWeight.w500, color: Theme.of(context).colorScheme.onSurfaceVariant),
                    ),
                    const SizedBox(height: 3),
                    Text(
                      item.value,
                      style: const TextStyle(fontSize: 23, fontWeight: FontWeight.w700, letterSpacing: -0.5, fontFeatures: [FontFeature.tabularFigures()]),
                    ),
                    const SizedBox(height: 2),
                    Text(
                      item.sub,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: TextStyle(fontSize: 11.2, color: item.statusColor ?? Theme.of(context).colorScheme.onSurfaceVariant, fontWeight: FontWeight.w500),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class AuthSectionCard extends StatelessWidget {
  const AuthSectionCard({
    super.key,
    required this.title,
    this.subtitle,
    this.icon,
    this.trailing,
    required this.child,
    this.padding = const EdgeInsets.all(16),
  });

  final String title;
  final String? subtitle;
  final IconData? icon;
  final Widget? trailing;
  final Widget child;
  final EdgeInsetsGeometry padding;

  @override
  Widget build(BuildContext context) {
    final div = Theme.of(context).dividerColor;
    final primary = Theme.of(context).colorScheme.primary;
    return Card(
      clipBehavior: Clip.antiAlias,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
            decoration: BoxDecoration(
              border: Border(bottom: BorderSide(color: div)),
            ),
            child: Wrap(
              spacing: 12,
              runSpacing: 8,
              alignment: WrapAlignment.spaceBetween,
              crossAxisAlignment: WrapCrossAlignment.center,
              children: [
                Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    if (icon != null) ...[
                      Icon(icon, size: 17, color: primary),
                      const SizedBox(width: 8),
                    ],
                    Flexible(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(title, style: const TextStyle(fontSize: 14.5, fontWeight: FontWeight.w700)),
                          if (subtitle != null)
                            Text(
                              subtitle!,
                              style: TextStyle(fontSize: 11.5, color: Theme.of(context).colorScheme.onSurfaceVariant),
                            ),
                        ],
                      ),
                    ),
                  ],
                ),
                if (trailing != null) trailing!,
              ],
            ),
          ),
          Padding(padding: padding, child: child),
        ],
      ),
    );
  }
}

class AuthKvRow extends StatelessWidget {
  const AuthKvRow({super.key, required this.label, required this.value, this.mono = false, this.valueColor});
  final String label;
  final String value;
  final bool mono;
  final Color? valueColor;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(vertical: 9),
      decoration: BoxDecoration(border: Border(bottom: BorderSide(color: Theme.of(context).dividerColor.withValues(alpha: 0.6)))),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          SizedBox(
            width: 155,
            child: Text(label, style: TextStyle(fontSize: 12.2, color: Theme.of(context).colorScheme.onSurfaceVariant)),
          ),
          Expanded(
            child: Text(
              value,
              style: TextStyle(
                fontSize: 12.5,
                fontWeight: FontWeight.w600,
                fontFamily: mono ? 'monospace' : null,
                color: valueColor,
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class AuthFilterBar extends StatelessWidget {
  const AuthFilterBar({
    super.key,
    required this.tabs,
    required this.selected,
    required this.onSelected,
  });

  final List<String> tabs;
  final String selected;
  final ValueChanged<String> onSelected;

  @override
  Widget build(BuildContext context) {
    final primary = Theme.of(context).colorScheme.primary;
    return SingleChildScrollView(
      scrollDirection: Axis.horizontal,
      child: Row(
        children: tabs.map((t) {
          final active = t == selected;
          return Padding(
            padding: const EdgeInsets.only(right: 8),
            child: InkWell(
              borderRadius: BorderRadius.circular(7),
              onTap: () => onSelected(t),
              child: AnimatedContainer(
                duration: const Duration(milliseconds: 140),
                padding: const EdgeInsets.symmetric(horizontal: 13, vertical: 7.5),
                decoration: BoxDecoration(
                  color: active ? primary : Theme.of(context).colorScheme.surface,
                  borderRadius: BorderRadius.circular(7),
                  border: Border.all(color: active ? primary : Theme.of(context).dividerColor),
                ),
                child: Text(
                  t,
                  style: TextStyle(
                    fontSize: 12.5,
                    fontWeight: FontWeight.w600,
                    color: active ? Theme.of(context).colorScheme.onPrimary : Theme.of(context).colorScheme.onSurfaceVariant,
                  ),
                ),
              ),
            ),
          );
        }).toList(),
      ),
    );
  }
}

class AuthMiniBarChart extends StatelessWidget {
  const AuthMiniBarChart({super.key, required this.labels, required this.values});
  final List<String> labels;
  final List<int> values;

  @override
  Widget build(BuildContext context) {
    final primary = Theme.of(context).colorScheme.primary;
    final peak = values.fold<int>(1, (m, v) => v > m ? v : m);
    return SizedBox(
      height: 150,
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.end,
        children: List.generate(labels.length, (i) {
          final v = values[i];
          final factor = (v / peak).clamp(0.10, 1.0).toDouble();
          return Expanded(
            child: Padding(
              padding: const EdgeInsets.symmetric(horizontal: 6),
              child: Column(
                mainAxisAlignment: MainAxisAlignment.end,
                children: [
                  Text(
                    '$v',
                    style: TextStyle(fontSize: 11.5, fontWeight: FontWeight.w700, color: primary, fontFeatures: const [FontFeature.tabularFigures()]),
                  ),
                  const SizedBox(height: 6),
                  Flexible(
                    child: FractionallySizedBox(
                      heightFactor: factor,
                      widthFactor: 0.68,
                      child: Container(
                        decoration: BoxDecoration(
                          color: primary.withValues(alpha: i % 2 == 0 ? 0.90 : 0.56),
                          borderRadius: const BorderRadius.vertical(top: Radius.circular(5), bottom: Radius.circular(2)),
                        ),
                      ),
                    ),
                  ),
                  const SizedBox(height: 8),
                  Text(
                    labels[i],
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: TextStyle(fontSize: 11, fontWeight: FontWeight.w500, color: Theme.of(context).colorScheme.onSurfaceVariant),
                  ),
                ],
              ),
            ),
          );
        }),
      ),
    );
  }
}
