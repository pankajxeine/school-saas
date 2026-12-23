/* Keyline Auth Flutter — Monochrome Steel-Teal UI kit, adaptive right/bottom sheets & BLoC shell. */
export function addAuthWidgets(add) {
  add('lib/widgets/status_text.dart', 'Widgets', 'dart', 'Restrained Steel-Teal status indicator and neutral tag pill widgets', `
import 'package:flutter/material.dart';
import '../theme/auth_theme.dart';

class StatusText extends StatelessWidget {
  const StatusText({super.key, required this.status, this.label, this.compact = false});

  final String status;
  final String? label;
  final bool compact;

  Color _color(BuildContext context) {
    switch (status.toLowerCase()) {
      case 'active':
      case 'verified':
      case 'allowed':
      case 'succeeded':
      case 'enabled':
      case 'published':
      case 'enrolled':
      case 'clear':
      case 'ok':
        return AuthPalette.ok;
      case 'suspended':
      case 'revoked':
      case 'locked':
      case 'blocked':
      case 'deleted':
      case 'denied':
      case 'error':
      case 'retired':
      case 'critical':
        return AuthPalette.danger;
      case 'next':
      case 'retiring':
      case 'decrypt_only':
      case 'pending':
      case 'unverified':
      case 'warn':
      case 'warning':
      case 'optional':
        return AuthPalette.warn;
      default:
        return Theme.of(context).colorScheme.primary;
    }
  }

  @override
  Widget build(BuildContext context) {
    final c = _color(context);
    final txt = label ?? status.replaceAll('_', ' ');
    return Container(
      padding: EdgeInsets.symmetric(horizontal: compact ? 7 : 9, vertical: compact ? 3 : 4),
      decoration: BoxDecoration(
        color: c.withValues(alpha: 0.10),
        borderRadius: BorderRadius.circular(6),
        border: Border.all(color: c.withValues(alpha: 0.28)),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Container(
            width: 6,
            height: 6,
            decoration: BoxDecoration(color: c, shape: BoxShape.circle),
          ),
          const SizedBox(width: 5),
          Text(
            txt,
            style: TextStyle(
              fontSize: compact ? 10.5 : 11.5,
              fontWeight: FontWeight.w600,
              color: c,
              height: 1.1,
            ),
          ),
        ],
      ),
    );
  }
}

class AuthTagPill extends StatelessWidget {
  const AuthTagPill({super.key, required this.label, this.color, this.icon});

  final String label;
  final Color? color;
  final IconData? icon;

  @override
  Widget build(BuildContext context) {
    final c = color ?? Theme.of(context).colorScheme.onSurfaceVariant;
    final bg = color != null
        ? c.withValues(alpha: 0.09)
        : Theme.of(context).colorScheme.surfaceContainerHighest.withValues(alpha: 0.55);
    final border = color != null
        ? c.withValues(alpha: 0.25)
        : Theme.of(context).dividerColor;
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3.5),
      decoration: BoxDecoration(
        color: bg,
        borderRadius: BorderRadius.circular(5),
        border: Border.all(color: border),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          if (icon != null) ...[
            Icon(icon, size: 12, color: c),
            const SizedBox(width: 4),
          ],
          Text(
            label,
            style: TextStyle(fontSize: 11, fontWeight: FontWeight.w600, color: c, height: 1.1),
          ),
        ],
      ),
    );
  }
}
`);

  add('lib/widgets/auth_ui.dart', 'Widgets', 'dart', 'Monochrome Steel-Teal page header, hero card, KPI stat cards, section cards, filter tabs & mini bar chart', `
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
                    '\$v',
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
`);

  add('lib/widgets/auth_sheets.dart', 'Widgets', 'dart', 'Adaptive right slide-over sheet (desktop/tablet) and modal bottom sheet (mobile) replacing all dialogs, dispatching AuthBloc events', `
import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import '../bloc/auth_bloc.dart';
import '../bloc/auth_event.dart';
import '../bloc/auth_state.dart';
import '../domain/auth_rules.dart';
import '../models/auth_models.dart';
import '../theme/auth_theme.dart';
import 'status_text.dart';

/// Opens a right-hand slide-over drawer sheet on desktop/tablet (>=720px)
/// and a modal bottom sheet on mobile (<720px).
Future<T?> showAuthAdaptiveSheet<T>({
  required BuildContext context,
  required String title,
  String? subtitle,
  IconData? icon,
  required Widget Function(BuildContext sheetCtx) bodyBuilder,
  double desktopWidth = 480,
}) {
  final isMobile = MediaQuery.sizeOf(context).width < 720;
  final primary = Theme.of(context).colorScheme.primary;

  Widget buildSheetFrame(BuildContext sheetCtx, {required bool bottom}) {
    final surface = Theme.of(sheetCtx).colorScheme.surface;
    final div = Theme.of(sheetCtx).dividerColor;
    final maxH = MediaQuery.sizeOf(sheetCtx).height * (bottom ? 0.92 : 1.0);
    return Material(
      color: surface,
      elevation: 16,
      shape: bottom
          ? const RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(16)))
          : Border(left: BorderSide(color: div)),
      clipBehavior: Clip.antiAlias,
      child: ConstrainedBox(
        constraints: BoxConstraints(
          maxHeight: maxH,
          maxWidth: bottom ? double.infinity : desktopWidth,
          minWidth: bottom ? double.infinity : desktopWidth,
        ),
        child: SafeArea(
          top: !bottom,
          child: Padding(
            padding: EdgeInsets.only(bottom: bottom ? MediaQuery.viewInsetsOf(sheetCtx).bottom : 0),
            child: Column(
              mainAxisSize: bottom ? MainAxisSize.min : MainAxisSize.max,
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                if (bottom)
                  Center(
                    child: Container(
                      margin: const EdgeInsets.only(top: 10, bottom: 4),
                      width: 38,
                      height: 4,
                      decoration: BoxDecoration(
                        color: div,
                        borderRadius: BorderRadius.circular(2),
                      ),
                    ),
                  ),
                Container(
                  padding: const EdgeInsets.fromLTRB(20, 14, 12, 14),
                  decoration: BoxDecoration(border: Border(bottom: BorderSide(color: div))),
                  child: Row(
                    children: [
                      if (icon != null) ...[
                        Container(
                          width: 34,
                          height: 34,
                          decoration: BoxDecoration(
                            color: primary.withValues(alpha: 0.10),
                            borderRadius: BorderRadius.circular(7),
                          ),
                          child: Icon(icon, size: 18, color: primary),
                        ),
                        const SizedBox(width: 11),
                      ],
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(title, style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w700)),
                            if (subtitle != null)
                              Text(
                                subtitle,
                                style: TextStyle(fontSize: 12, color: Theme.of(sheetCtx).colorScheme.onSurfaceVariant),
                              ),
                          ],
                        ),
                      ),
                      IconButton(
                        tooltip: 'Close',
                        icon: const Icon(Icons.close_rounded, size: 20),
                        onPressed: () => Navigator.of(sheetCtx).pop(),
                      ),
                    ],
                  ),
                ),
                Flexible(
                  fit: bottom ? FlexFit.loose : FlexFit.tight,
                  child: SingleChildScrollView(
                    padding: const EdgeInsets.all(20),
                    child: bodyBuilder(sheetCtx),
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }

  if (isMobile) {
    return showModalBottomSheet<T>(
      context: context,
      isScrollControlled: true,
      useSafeArea: true,
      backgroundColor: Colors.transparent,
      builder: (sheetCtx) => buildSheetFrame(sheetCtx, bottom: true),
    );
  }

  return showGeneralDialog<T>(
    context: context,
    barrierDismissible: true,
    barrierLabel: 'Dismiss sheet',
    barrierColor: Colors.black.withValues(alpha: 0.36),
    transitionDuration: const Duration(milliseconds: 220),
    pageBuilder: (sheetCtx, _, __) => Align(
      alignment: Alignment.centerRight,
      child: buildSheetFrame(sheetCtx, bottom: false),
    ),
    transitionBuilder: (_, anim, __, child) {
      final curved = CurvedAnimation(parent: anim, curve: Curves.easeOutCubic);
      return SlideTransition(
        position: Tween<Offset>(begin: const Offset(1, 0), end: Offset.zero).animate(curved),
        child: child,
      );
    },
  );
}

class AuthSheets {
  const AuthSheets._();

  static Widget _footer(BuildContext ctx, String submitLabel, VoidCallback onSubmit) {
    return Padding(
      padding: const EdgeInsets.only(top: 20),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.end,
        children: [
          OutlinedButton(onPressed: () => Navigator.of(ctx).pop(), child: const Text('Cancel')),
          const SizedBox(width: 10),
          FilledButton(onPressed: onSubmit, child: Text(submitLabel)),
        ],
      ),
    );
  }

  static Widget _errorBanner(String msg) {
    return Container(
      width: double.infinity,
      margin: const EdgeInsets.only(bottom: 12),
      padding: const EdgeInsets.all(10),
      decoration: BoxDecoration(
        color: AuthPalette.danger.withValues(alpha: 0.09),
        borderRadius: BorderRadius.circular(6),
        border: Border.all(color: AuthPalette.danger.withValues(alpha: 0.35)),
      ),
      child: Text(msg, style: const TextStyle(fontSize: 12, color: AuthPalette.danger, fontWeight: FontWeight.w500)),
    );
  }

  static void showNewApplication(BuildContext context) {
    final bloc = context.read<AuthBloc>();
    final codeCtrl = TextEditingController();
    final nameCtrl = TextEditingController();
    final domCtrl = TextEditingController();
    final descCtrl = TextEditingController();
    ApplicationKind kind = ApplicationKind.tenant;

    showAuthAdaptiveSheet<void>(
      context: context,
      title: 'Register Application',
      subtitle: 'auth_schema.applications',
      icon: Icons.apps_rounded,
      bodyBuilder: (ctx) => StatefulBuilder(
        builder: (ctx, setState) => Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            TextField(controller: codeCtrl, decoration: const InputDecoration(labelText: 'Application Code (snake_case)', hintText: 'billing_portal')),
            const SizedBox(height: 12),
            DropdownButtonFormField<ApplicationKind>(
              initialValue: kind,
              decoration: const InputDecoration(labelText: 'Application Kind'),
              items: const [
                DropdownMenuItem(value: ApplicationKind.tenant, child: Text('tenant (customer workspaces)')),
                DropdownMenuItem(value: ApplicationKind.platform, child: Text('platform (operators only, zero tenants)')),
              ],
              onChanged: (v) {
                if (v != null) setState(() => kind = v);
              },
            ),
            const SizedBox(height: 12),
            TextField(controller: nameCtrl, decoration: const InputDecoration(labelText: 'Display Name')),
            const SizedBox(height: 12),
            TextField(controller: domCtrl, decoration: const InputDecoration(labelText: 'Base Domain', hintText: 'billing.example.com')),
            const SizedBox(height: 12),
            TextField(controller: descCtrl, maxLines: 2, decoration: const InputDecoration(labelText: 'Description')),
            _footer(ctx, 'Create Application', () {
              if (codeCtrl.text.trim().isEmpty || nameCtrl.text.trim().isEmpty) return;
              bloc.add(ApplicationCreated(
                code: codeCtrl.text.trim(),
                name: nameCtrl.text.trim(),
                kind: kind,
                baseDomain: domCtrl.text.trim().isEmpty ? null : domCtrl.text.trim(),
                description: descCtrl.text.trim(),
              ));
              Navigator.of(ctx).pop();
            }),
          ],
        ),
      ),
    );
  }

  static void showNewTenant(BuildContext context) {
    final bloc = context.read<AuthBloc>();
    final st = bloc.state;
    final nameCtrl = TextEditingController();
    final codeCtrl = TextEditingController();
    final slugCtrl = TextEditingController();
    String appId = st.applications.firstWhere((a) => a.kind == ApplicationKind.tenant, orElse: () => st.applications.first).id;
    String? err;

    showAuthAdaptiveSheet<void>(
      context: context,
      title: 'Create Tenant Workspace',
      subtitle: 'auth_schema.tenants',
      icon: Icons.add_business_rounded,
      bodyBuilder: (ctx) => StatefulBuilder(
        builder: (ctx, setState) => Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            if (err != null) _errorBanner(err!),
            DropdownButtonFormField<String>(
              initialValue: appId,
              decoration: const InputDecoration(labelText: 'Parent Application'),
              items: st.applications.map((a) => DropdownMenuItem(value: a.id, child: Text('\${a.name} [\${a.kind.name}]'))).toList(),
              onChanged: (v) {
                if (v != null) setState(() => appId = v);
              },
            ),
            const SizedBox(height: 12),
            TextField(controller: nameCtrl, decoration: const InputDecoration(labelText: 'Tenant Name')),
            const SizedBox(height: 12),
            TextField(controller: codeCtrl, decoration: const InputDecoration(labelText: 'Tenant Code', hintText: 'westside_prep')),
            const SizedBox(height: 12),
            TextField(controller: slugCtrl, decoration: const InputDecoration(labelText: 'Slug', hintText: 'westside-prep')),
            _footer(ctx, 'Create Tenant', () {
              final app = st.applications.firstWhere((a) => a.id == appId);
              if (app.kind == ApplicationKind.platform) {
                setState(() => err = 'Trigger trg_tenants_require_tenant_app rejected: cannot create tenants under a platform application.');
                return;
              }
              if (nameCtrl.text.trim().isEmpty || codeCtrl.text.trim().isEmpty || slugCtrl.text.trim().isEmpty) {
                setState(() => err = 'Name, code, and slug are required.');
                return;
              }
              bloc.add(TenantCreated(
                applicationId: appId,
                name: nameCtrl.text.trim(),
                code: codeCtrl.text.trim(),
                slug: slugCtrl.text.trim(),
              ));
              Navigator.of(ctx).pop();
            }),
          ],
        ),
      ),
    );
  }

  static void showEditTenantPolicy(BuildContext context, AuthTenant tenant) {
    final bloc = context.read<AuthBloc>();
    final p = bloc.state.policyForTenant(tenant.id);
    bool mfaReq = p.mfaRequired;
    final minLenCtrl = TextEditingController(text: '\${p.passwordMinLength}');
    final histCtrl = TextEditingController(text: '\${p.passwordHistoryCount}');
    final lockCtrl = TextEditingController(text: '\${p.lockoutThreshold}');
    final lockMinCtrl = TextEditingController(text: '\${p.lockoutMinutes}');
    final idleCtrl = TextEditingController(text: '\${p.sessionIdleMinutes}');
    final maxHCtrl = TextEditingController(text: '\${p.sessionMaxHours}');
    final methods = Set<String>.from(p.allowedLoginMethods);

    showAuthAdaptiveSheet<void>(
      context: context,
      title: 'Security Policy · \${tenant.name}',
      subtitle: 'tenant_security_policies',
      icon: Icons.tune_rounded,
      bodyBuilder: (ctx) => StatefulBuilder(
        builder: (ctx, setState) => Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            SwitchListTile(
              contentPadding: EdgeInsets.zero,
              title: const Text('Require MFA for all sign-ins'),
              value: mfaReq,
              onChanged: (v) => setState(() => mfaReq = v),
            ),
            const SizedBox(height: 8),
            const Text('Allowed Login Methods', style: TextStyle(fontSize: 12, fontWeight: FontWeight.w600)),
            const SizedBox(height: 6),
            Wrap(
              spacing: 6,
              runSpacing: 6,
              children: const ['password', 'passkey', 'sso', 'email_otp'].map((m) {
                final on = methods.contains(m);
                return FilterChip(
                  label: Text(m),
                  selected: on,
                  onSelected: (sel) => setState(() {
                    if (sel) {
                      methods.add(m);
                    } else if (methods.length > 1) {
                      methods.remove(m);
                    }
                  }),
                );
              }).toList(),
            ),
            const SizedBox(height: 12),
            Row(children: [
              Expanded(child: TextField(controller: minLenCtrl, keyboardType: TextInputType.number, decoration: const InputDecoration(labelText: 'Min Password'))),
              const SizedBox(width: 10),
              Expanded(child: TextField(controller: histCtrl, keyboardType: TextInputType.number, decoration: const InputDecoration(labelText: 'History Count'))),
            ]),
            const SizedBox(height: 12),
            Row(children: [
              Expanded(child: TextField(controller: lockCtrl, keyboardType: TextInputType.number, decoration: const InputDecoration(labelText: 'Lockout Fails'))),
              const SizedBox(width: 10),
              Expanded(child: TextField(controller: lockMinCtrl, keyboardType: TextInputType.number, decoration: const InputDecoration(labelText: 'Lockout Min'))),
            ]),
            const SizedBox(height: 12),
            Row(children: [
              Expanded(child: TextField(controller: idleCtrl, keyboardType: TextInputType.number, decoration: const InputDecoration(labelText: 'Session Idle (m)'))),
              const SizedBox(width: 10),
              Expanded(child: TextField(controller: maxHCtrl, keyboardType: TextInputType.number, decoration: const InputDecoration(labelText: 'Session Max (h)'))),
            ]),
            _footer(ctx, 'Save Policy', () {
              bloc.add(TenantPolicyUpdated(
                tenant.id,
                SecurityPolicy(
                  mfaRequired: mfaReq,
                  passwordMinLength: (int.tryParse(minLenCtrl.text) ?? 12).clamp(8, 128).toInt(),
                  passwordHistoryCount: (int.tryParse(histCtrl.text) ?? 5).clamp(0, 24).toInt(),
                  lockoutThreshold: (int.tryParse(lockCtrl.text) ?? 5).clamp(3, 20).toInt(),
                  lockoutMinutes: (int.tryParse(lockMinCtrl.text) ?? 15).clamp(1, 1440).toInt(),
                  sessionIdleMinutes: (int.tryParse(idleCtrl.text) ?? 30).clamp(5, 1440).toInt(),
                  sessionMaxHours: (int.tryParse(maxHCtrl.text) ?? 24).clamp(1, 720).toInt(),
                  allowedLoginMethods: methods.toList(),
                ),
              ));
              Navigator.of(ctx).pop();
            }),
          ],
        ),
      ),
    );
  }

  static void showNewDomain(BuildContext context) {
    final bloc = context.read<AuthBloc>();
    final st = bloc.state;
    final hostCtrl = TextEditingController();
    String tenantId = st.tenants.first.id;
    String domainType = 'custom';

    showAuthAdaptiveSheet<void>(
      context: context,
      title: 'Add Tenant Domain',
      subtitle: 'auth_schema.tenant_domains',
      icon: Icons.dns_rounded,
      bodyBuilder: (ctx) => StatefulBuilder(
        builder: (ctx, setState) => Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            DropdownButtonFormField<String>(
              initialValue: tenantId,
              decoration: const InputDecoration(labelText: 'Tenant'),
              items: st.tenants.map((t) => DropdownMenuItem(value: t.id, child: Text(t.name))).toList(),
              onChanged: (v) {
                if (v != null) setState(() => tenantId = v);
              },
            ),
            const SizedBox(height: 12),
            TextField(controller: hostCtrl, decoration: const InputDecoration(labelText: 'Hostname', hintText: 'sso.academy.edu')),
            const SizedBox(height: 12),
            DropdownButtonFormField<String>(
              initialValue: domainType,
              decoration: const InputDecoration(labelText: 'Domain Type'),
              items: const [
                DropdownMenuItem(value: 'custom', child: Text('custom (requires DNS TXT verify)')),
                DropdownMenuItem(value: 'platform', child: Text('platform (pre-verified)')),
              ],
              onChanged: (v) {
                if (v != null) setState(() => domainType = v);
              },
            ),
            _footer(ctx, 'Add Domain', () {
              if (hostCtrl.text.trim().isEmpty) return;
              bloc.add(DomainAdded(tenantId: tenantId, hostname: hostCtrl.text.trim(), domainType: domainType));
              Navigator.of(ctx).pop();
            }),
          ],
        ),
      ),
    );
  }

  static void showNewSso(BuildContext context) {
    final bloc = context.read<AuthBloc>();
    final st = bloc.state;
    final nameCtrl = TextEditingController();
    final issuerCtrl = TextEditingController(text: 'https://accounts.google.com');
    final domCtrl = TextEditingController(text: 'academy.edu');
    String tenantId = st.tenants.first.id;
    String protocol = 'oidc';

    showAuthAdaptiveSheet<void>(
      context: context,
      title: 'Add Upstream SSO Connection',
      subtitle: 'tenant_sso_connections',
      icon: Icons.hub_rounded,
      bodyBuilder: (ctx) => StatefulBuilder(
        builder: (ctx, setState) => Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            DropdownButtonFormField<String>(
              initialValue: tenantId,
              decoration: const InputDecoration(labelText: 'Tenant'),
              items: st.tenants.map((t) => DropdownMenuItem(value: t.id, child: Text(t.name))).toList(),
              onChanged: (v) {
                if (v != null) setState(() => tenantId = v);
              },
            ),
            const SizedBox(height: 12),
            TextField(controller: nameCtrl, decoration: const InputDecoration(labelText: 'Display Name', hintText: 'Google Workspace SSO')),
            const SizedBox(height: 12),
            DropdownButtonFormField<String>(
              initialValue: protocol,
              decoration: const InputDecoration(labelText: 'Protocol'),
              items: const [
                DropdownMenuItem(value: 'oidc', child: Text('OIDC (OpenID Connect)')),
                DropdownMenuItem(value: 'saml', child: Text('SAML 2.0')),
              ],
              onChanged: (v) {
                if (v != null) setState(() => protocol = v);
              },
            ),
            const SizedBox(height: 12),
            TextField(controller: issuerCtrl, decoration: const InputDecoration(labelText: 'Issuer / Entity ID')),
            const SizedBox(height: 12),
            TextField(controller: domCtrl, decoration: const InputDecoration(labelText: 'Home-Realm Email Domains (comma separated)')),
            _footer(ctx, 'Save Connection', () {
              if (nameCtrl.text.trim().isEmpty) return;
              bloc.add(SsoConnectionAdded(
                tenantId: tenantId,
                displayName: nameCtrl.text.trim(),
                protocol: protocol,
                issuer: issuerCtrl.text.trim(),
                emailDomains: domCtrl.text.split(',').map((e) => e.trim()).where((e) => e.isNotEmpty).toList(),
              ));
              Navigator.of(ctx).pop();
            }),
          ],
        ),
      ),
    );
  }

  static void showNewClient(BuildContext context) {
    final bloc = context.read<AuthBloc>();
    final st = bloc.state;
    final idCtrl = TextEditingController();
    final nameCtrl = TextEditingController();
    final redirCtrl = TextEditingController(text: 'com.keyline.auth:/oauth2redirect, http://127.0.0.1:43821/cb');
    final grantCtrl = TextEditingController(text: 'authorization_code, refresh_token');
    ClientProfile profile = ClientProfile.native;
    ClientKind kind = ClientKind.publicClient;
    String authMethod = 'none';
    bool pkce = true;
    String appId = st.activeAppId;
    String tenantId = '';
    String? err;

    showAuthAdaptiveSheet<void>(
      context: context,
      title: 'Create OAuth Client',
      subtitle: 'oauth_clients · fn_valid_redirect_uris',
      icon: Icons.vpn_key_rounded,
      desktopWidth: 520,
      bodyBuilder: (ctx) => StatefulBuilder(
        builder: (ctx, setState) => Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            if (err != null) _errorBanner(err!),
            Row(children: [
              Expanded(
                child: DropdownButtonFormField<ClientProfile>(
                  initialValue: profile,
                  decoration: const InputDecoration(labelText: 'Profile'),
                  items: const [
                    DropdownMenuItem(value: ClientProfile.native, child: Text('native (Flutter)')),
                    DropdownMenuItem(value: ClientProfile.web, child: Text('web (Browser)')),
                    DropdownMenuItem(value: ClientProfile.api, child: Text('api (M2M)')),
                  ],
                  onChanged: (p) {
                    if (p == null) return;
                    setState(() {
                      profile = p;
                      if (p == ClientProfile.native) {
                        kind = ClientKind.publicClient;
                        authMethod = 'none';
                        pkce = true;
                        redirCtrl.text = 'com.keyline.auth:/oauth2redirect, http://127.0.0.1:43821/cb';
                        grantCtrl.text = 'authorization_code, refresh_token';
                      } else if (p == ClientProfile.web) {
                        kind = ClientKind.confidential;
                        authMethod = 'client_secret_basic';
                        pkce = true;
                        redirCtrl.text = 'https://app.example.com/oauth/callback';
                        grantCtrl.text = 'authorization_code, refresh_token';
                      } else {
                        kind = ClientKind.confidential;
                        authMethod = 'client_secret_post';
                        pkce = false;
                        redirCtrl.text = '';
                        grantCtrl.text = 'client_credentials';
                      }
                    });
                  },
                ),
              ),
              const SizedBox(width: 10),
              Expanded(
                child: DropdownButtonFormField<ClientKind>(
                  initialValue: kind,
                  decoration: const InputDecoration(labelText: 'Kind'),
                  items: const [
                    DropdownMenuItem(value: ClientKind.publicClient, child: Text('public')),
                    DropdownMenuItem(value: ClientKind.confidential, child: Text('confidential')),
                  ],
                  onChanged: (v) {
                    if (v != null) setState(() => kind = v);
                  },
                ),
              ),
            ]),
            const SizedBox(height: 12),
            Row(children: [
              Expanded(child: TextField(controller: idCtrl, decoration: const InputDecoration(labelText: 'client_id', hintText: 'acme-mobile'))),
              const SizedBox(width: 10),
              Expanded(child: TextField(controller: nameCtrl, decoration: const InputDecoration(labelText: 'Display Name'))),
            ]),
            const SizedBox(height: 12),
            Row(children: [
              Expanded(
                child: DropdownButtonFormField<String>(
                  initialValue: appId,
                  decoration: const InputDecoration(labelText: 'Application'),
                  items: st.applications.map((a) => DropdownMenuItem(value: a.id, child: Text(a.name, overflow: TextOverflow.ellipsis))).toList(),
                  onChanged: (v) {
                    if (v != null) setState(() => appId = v);
                  },
                ),
              ),
              const SizedBox(width: 10),
              Expanded(
                child: DropdownButtonFormField<String>(
                  initialValue: tenantId,
                  decoration: const InputDecoration(labelText: 'Tenant Scope'),
                  items: [
                    const DropdownMenuItem(value: '', child: Text('Shared (all tenants)')),
                    ...st.tenants.map((t) => DropdownMenuItem(value: t.id, child: Text(t.name, overflow: TextOverflow.ellipsis))),
                  ],
                  onChanged: (v) {
                    if (v != null) setState(() => tenantId = v);
                  },
                ),
              ),
            ]),
            const SizedBox(height: 12),
            SwitchListTile(
              contentPadding: EdgeInsets.zero,
              title: const Text('Require PKCE (S256)'),
              value: pkce,
              onChanged: (v) => setState(() => pkce = v),
            ),
            TextField(controller: redirCtrl, decoration: const InputDecoration(labelText: 'Redirect URIs (comma separated; empty for api)')),
            const SizedBox(height: 12),
            TextField(controller: grantCtrl, decoration: const InputDecoration(labelText: 'Grant Types (comma separated)')),
            _footer(ctx, 'Validate & Create', () {
              final uris = redirCtrl.text.split(',').map((e) => e.trim()).where((e) => e.isNotEmpty).toList();
              final grants = grantCtrl.text.split(',').map((e) => e.trim()).where((e) => e.isNotEmpty).toList();
              if (!AuthRules.validRedirectUris(profile, uris)) {
                setState(() => err = 'Redirect URIs violate fn_valid_redirect_uris for \${profile.name} profile (no wildcards; API must be empty).');
                return;
              }
              if (idCtrl.text.trim().isEmpty || nameCtrl.text.trim().isEmpty) {
                setState(() => err = 'client_id and name are required.');
                return;
              }
              bloc.add(ClientCreated(
                clientId: idCtrl.text.trim(),
                name: nameCtrl.text.trim(),
                applicationId: appId,
                tenantId: tenantId.isEmpty ? null : tenantId,
                profile: profile,
                kind: kind,
                authMethod: authMethod,
                pkceRequired: pkce,
                redirectUris: uris,
                grantTypes: grants,
              ));
              Navigator.of(ctx).pop();
            }),
          ],
        ),
      ),
    );
  }

  static void showInspectClient(BuildContext context, OAuthClient initialClient) {
    final bloc = context.read<AuthBloc>();
    String selectedApi = bloc.state.apis.isNotEmpty ? bloc.state.apis.first.id : '';

    showAuthAdaptiveSheet<void>(
      context: context,
      title: initialClient.name,
      subtitle: 'client_id: \${initialClient.clientId}',
      icon: Icons.vpn_key_outlined,
      desktopWidth: 500,
      bodyBuilder: (ctx) => BlocBuilder<AuthBloc, AuthState>(
        bloc: bloc,
        builder: (ctx, st) {
          final c = st.clients.firstWhere((x) => x.clientId == initialClient.clientId, orElse: () => initialClient);
          return StatefulBuilder(
            builder: (ctx, setState) => Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Wrap(
                  spacing: 8,
                  runSpacing: 6,
                  children: [
                    AuthTagPill(label: c.profile.name.toUpperCase()),
                    AuthTagPill(label: c.kind.name),
                    AuthTagPill(label: c.authMethod),
                    if (c.pkceRequired) const AuthTagPill(label: 'PKCE S256', color: AuthPalette.ok),
                    StatusText(status: c.status, compact: true),
                  ],
                ),
                const SizedBox(height: 14),
                Text('Key ID: \${c.encryptionKeyId ?? "none (public client)"}', style: const TextStyle(fontFamily: 'monospace', fontSize: 12)),
                const Divider(height: 24),
                const Text('Redirect URIs', style: TextStyle(fontWeight: FontWeight.w700, fontSize: 12.5)),
                const SizedBox(height: 6),
                Text(
                  c.redirectUris.isEmpty ? 'None (API / M2M profile)' : c.redirectUris.join('\\n'),
                  style: const TextStyle(fontFamily: 'monospace', fontSize: 11.8),
                ),
                const Divider(height: 24),
                Text('Linked Resource APIs (\${c.linkedApiIds.length})', style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 12.5)),
                const SizedBox(height: 8),
                for (final aid in c.linkedApiIds)
                  Padding(
                    padding: const EdgeInsets.only(bottom: 6),
                    child: Row(
                      children: [
                        Icon(Icons.link, size: 15, color: Theme.of(ctx).colorScheme.primary),
                        const SizedBox(width: 6),
                        Expanded(child: Text(st.apiLabel(aid), style: const TextStyle(fontSize: 12.5))),
                      ],
                    ),
                  ),
                if (st.apis.isNotEmpty) ...[
                  const SizedBox(height: 14),
                  Row(
                    children: [
                      Expanded(
                        child: DropdownButtonFormField<String>(
                          initialValue: selectedApi,
                          decoration: const InputDecoration(labelText: 'Link Resource API'),
                          items: st.apis.map((a) => DropdownMenuItem(value: a.id, child: Text(a.name, overflow: TextOverflow.ellipsis))).toList(),
                          onChanged: (v) {
                            if (v != null) setState(() => selectedApi = v);
                          },
                        ),
                      ),
                      const SizedBox(width: 8),
                      FilledButton(
                        onPressed: () => bloc.add(ClientApiLinked(c.clientId, selectedApi)),
                        child: const Text('Link'),
                      ),
                    ],
                  ),
                ],
                const SizedBox(height: 20),
                Align(
                  alignment: Alignment.centerRight,
                  child: FilledButton(onPressed: () => Navigator.of(ctx).pop(), child: const Text('Done')),
                ),
              ],
            ),
          );
        },
      ),
    );
  }

  static void showNewApi(BuildContext context) {
    final bloc = context.read<AuthBloc>();
    final st = bloc.state;
    final nameCtrl = TextEditingController();
    final idCtrl = TextEditingController(text: 'https://api.example.com/v1');
    final audCtrl = TextEditingController();
    final ttlCtrl = TextEditingController(text: '600');
    final scopesCtrl = TextEditingController(text: 'read, write');
    String fmt = 'jwt';
    String appId = st.activeAppId;

    showAuthAdaptiveSheet<void>(
      context: context,
      title: 'Register Resource API',
      subtitle: 'resource_apis · api_scopes',
      icon: Icons.cloud_done_rounded,
      bodyBuilder: (ctx) => StatefulBuilder(
        builder: (ctx, setState) => Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            TextField(controller: nameCtrl, decoration: const InputDecoration(labelText: 'API Name')),
            const SizedBox(height: 12),
            TextField(controller: idCtrl, decoration: const InputDecoration(labelText: 'Resource Identifier')),
            const SizedBox(height: 12),
            Row(children: [
              Expanded(child: TextField(controller: audCtrl, decoration: const InputDecoration(labelText: 'Audience (aud)'))),
              const SizedBox(width: 10),
              Expanded(
                child: DropdownButtonFormField<String>(
                  initialValue: fmt,
                  decoration: const InputDecoration(labelText: 'Format'),
                  items: const [
                    DropdownMenuItem(value: 'jwt', child: Text('JWT')),
                    DropdownMenuItem(value: 'opaque', child: Text('Opaque')),
                  ],
                  onChanged: (v) {
                    if (v != null) setState(() => fmt = v);
                  },
                ),
              ),
            ]),
            const SizedBox(height: 12),
            DropdownButtonFormField<String>(
              initialValue: appId,
              decoration: const InputDecoration(labelText: 'Application'),
              items: st.applications.map((a) => DropdownMenuItem(value: a.id, child: Text(a.name))).toList(),
              onChanged: (v) {
                if (v != null) setState(() => appId = v);
              },
            ),
            const SizedBox(height: 12),
            Row(children: [
              Expanded(child: TextField(controller: ttlCtrl, keyboardType: TextInputType.number, decoration: const InputDecoration(labelText: 'TTL (sec)'))),
              const SizedBox(width: 10),
              Expanded(child: TextField(controller: scopesCtrl, decoration: const InputDecoration(labelText: 'Scopes (comma)'))),
            ]),
            _footer(ctx, 'Create API', () {
              if (nameCtrl.text.trim().isEmpty || audCtrl.text.trim().isEmpty) return;
              bloc.add(ApiCreated(
                applicationId: appId,
                name: nameCtrl.text.trim(),
                identifier: idCtrl.text.trim(),
                audience: audCtrl.text.trim(),
                tokenFormat: fmt,
                ttlSeconds: int.tryParse(ttlCtrl.text) ?? 600,
                scopes: scopesCtrl.text.split(',').map((e) => e.trim()).where((e) => e.isNotEmpty).toList(),
              ));
              Navigator.of(ctx).pop();
            }),
          ],
        ),
      ),
    );
  }

  static void showAddScope(BuildContext context, ResourceApi api) {
    final bloc = context.read<AuthBloc>();
    final ctrl = TextEditingController();
    showAuthAdaptiveSheet<void>(
      context: context,
      title: 'Add Scope · \${api.name}',
      subtitle: 'api_scopes',
      icon: Icons.checklist_rounded,
      bodyBuilder: (ctx) => Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          TextField(controller: ctrl, decoration: const InputDecoration(labelText: 'Scope Code', hintText: 'invoices:write')),
          _footer(ctx, 'Add Scope', () {
            final s = ctrl.text.trim();
            if (s.isNotEmpty) bloc.add(ApiScopeAdded(api.id, s));
            Navigator.of(ctx).pop();
          }),
        ],
      ),
    );
  }

  static void showNewUser(BuildContext context) {
    final bloc = context.read<AuthBloc>();
    final st = bloc.state;
    final nameCtrl = TextEditingController();
    final emailCtrl = TextEditingController();
    String tenantId = '';
    bool mfa = false;

    showAuthAdaptiveSheet<void>(
      context: context,
      title: 'Create Global Identity',
      subtitle: 'auth_schema.users',
      icon: Icons.person_add_rounded,
      bodyBuilder: (ctx) => StatefulBuilder(
        builder: (ctx, setState) => Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            TextField(controller: nameCtrl, decoration: const InputDecoration(labelText: 'Display Name')),
            const SizedBox(height: 12),
            TextField(controller: emailCtrl, decoration: const InputDecoration(labelText: 'Normalized Email')),
            const SizedBox(height: 12),
            DropdownButtonFormField<String>(
              initialValue: tenantId,
              decoration: const InputDecoration(labelText: 'Initial Tenant Membership'),
              items: [
                const DropdownMenuItem(value: '', child: Text('None (global identity only)')),
                ...st.tenants.map((t) => DropdownMenuItem(value: t.id, child: Text(t.name))),
              ],
              onChanged: (v) {
                if (v != null) setState(() => tenantId = v);
              },
            ),
            SwitchListTile(
              contentPadding: EdgeInsets.zero,
              title: const Text('Pre-enroll TOTP MFA Factor'),
              value: mfa,
              onChanged: (v) => setState(() => mfa = v),
            ),
            _footer(ctx, 'Create User', () {
              if (nameCtrl.text.trim().isEmpty || emailCtrl.text.trim().isEmpty) return;
              bloc.add(UserCreated(
                displayName: nameCtrl.text.trim(),
                email: emailCtrl.text.trim().toLowerCase(),
                initialTenantId: tenantId.isEmpty ? null : tenantId,
                enrollMfa: mfa,
              ));
              Navigator.of(ctx).pop();
            }),
          ],
        ),
      ),
    );
  }

  static void showAddMembership(BuildContext context) {
    final bloc = context.read<AuthBloc>();
    final st = bloc.state;
    final activeUsers = st.users.where((u) => u.status != 'deleted').toList();
    String userId = activeUsers.isNotEmpty ? activeUsers.first.id : '';
    String tenantId = st.tenants.isNotEmpty ? st.tenants.first.id : '';
    bool isDefault = false;

    showAuthAdaptiveSheet<void>(
      context: context,
      title: 'Assign Tenant Membership',
      subtitle: 'tenant_memberships',
      icon: Icons.badge_rounded,
      bodyBuilder: (ctx) => StatefulBuilder(
        builder: (ctx, setState) => Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            DropdownButtonFormField<String>(
              initialValue: userId,
              decoration: const InputDecoration(labelText: 'User'),
              items: activeUsers.map((u) => DropdownMenuItem(value: u.id, child: Text(u.displayName))).toList(),
              onChanged: (v) {
                if (v != null) setState(() => userId = v);
              },
            ),
            const SizedBox(height: 12),
            DropdownButtonFormField<String>(
              initialValue: tenantId,
              decoration: const InputDecoration(labelText: 'Tenant'),
              items: st.tenants.map((t) => DropdownMenuItem(value: t.id, child: Text(t.name))).toList(),
              onChanged: (v) {
                if (v != null) setState(() => tenantId = v);
              },
            ),
            SwitchListTile(
              contentPadding: EdgeInsets.zero,
              title: const Text('Set as default workspace'),
              value: isDefault,
              onChanged: (v) => setState(() => isDefault = v),
            ),
            _footer(ctx, 'Assign Membership', () {
              if (userId.isEmpty || tenantId.isEmpty) return;
              bloc.add(MembershipAdded(userId: userId, tenantId: tenantId, isDefault: isDefault));
              Navigator.of(ctx).pop();
            }),
          ],
        ),
      ),
    );
  }

  static void showEnrollMfa(BuildContext context) {
    final bloc = context.read<AuthBloc>();
    final st = bloc.state;
    final activeUsers = st.users.where((u) => u.status != 'deleted').toList();
    String userId = activeUsers.isNotEmpty ? activeUsers.first.id : '';
    String factorType = 'totp';
    final labelCtrl = TextEditingController(text: '1Password Authenticator');

    showAuthAdaptiveSheet<void>(
      context: context,
      title: 'Enroll MFA Factor',
      subtitle: 'user_mfa_factors',
      icon: Icons.fingerprint_rounded,
      bodyBuilder: (ctx) => StatefulBuilder(
        builder: (ctx, setState) => Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            DropdownButtonFormField<String>(
              initialValue: userId,
              decoration: const InputDecoration(labelText: 'User'),
              items: activeUsers.map((u) => DropdownMenuItem(value: u.id, child: Text(u.displayName))).toList(),
              onChanged: (v) {
                if (v != null) setState(() => userId = v);
              },
            ),
            const SizedBox(height: 12),
            DropdownButtonFormField<String>(
              initialValue: factorType,
              decoration: const InputDecoration(labelText: 'Factor Type'),
              items: const [
                DropdownMenuItem(value: 'totp', child: Text('TOTP Authenticator App')),
                DropdownMenuItem(value: 'passkey', child: Text('WebAuthn / Passkey')),
                DropdownMenuItem(value: 'recovery_codes', child: Text('Single-Use Recovery Codes')),
              ],
              onChanged: (v) {
                if (v != null) setState(() => factorType = v);
              },
            ),
            const SizedBox(height: 12),
            TextField(controller: labelCtrl, decoration: const InputDecoration(labelText: 'Device / Factor Label')),
            _footer(ctx, 'Enroll Factor', () {
              if (labelCtrl.text.trim().isEmpty) return;
              bloc.add(MfaFactorEnrolled(userId: userId, factorType: factorType, label: labelCtrl.text.trim()));
              Navigator.of(ctx).pop();
            }),
          ],
        ),
      ),
    );
  }

  static void showRotateEncryptionKey(BuildContext context) {
    final bloc = context.read<AuthBloc>();
    final idCtrl = TextEditingController(text: 'kms-2027-q1');
    final refCtrl = TextEditingController(text: 'kms:arn:aws:kms:us-west-2:auth-key-2027q1');
    showAuthAdaptiveSheet<void>(
      context: context,
      title: 'Rotate Encryption Key',
      subtitle: 'encryption_keys (AES-256-GCM)',
      icon: Icons.enhanced_encryption_rounded,
      bodyBuilder: (ctx) => Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          TextField(controller: idCtrl, decoration: const InputDecoration(labelText: 'New key_id')),
          const SizedBox(height: 12),
          TextField(controller: refCtrl, decoration: const InputDecoration(labelText: 'KMS / Vault Reference')),
          _footer(ctx, 'Rotate Key', () {
            if (idCtrl.text.trim().isEmpty) return;
            bloc.add(EncryptionKeyRotated(idCtrl.text.trim(), refCtrl.text.trim()));
            Navigator.of(ctx).pop();
          }),
        ],
      ),
    );
  }

  static void showGrantOperator(BuildContext context) {
    final bloc = context.read<AuthBloc>();
    final st = bloc.state;
    final activeUsers = st.users.where((u) => u.status == 'active').toList();
    String userId = activeUsers.isNotEmpty ? activeUsers.first.id : '';
    String roleCode = 'platform_tenant_operator';
    final reasonCtrl = TextEditingController(text: 'On-call tenant support');

    showAuthAdaptiveSheet<void>(
      context: context,
      title: 'Grant Platform Operator Role',
      subtitle: 'platform_user_roles',
      icon: Icons.admin_panel_settings_rounded,
      bodyBuilder: (ctx) => StatefulBuilder(
        builder: (ctx, setState) => Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            DropdownButtonFormField<String>(
              initialValue: userId,
              decoration: const InputDecoration(labelText: 'User'),
              items: activeUsers.map((u) => DropdownMenuItem(value: u.id, child: Text(u.displayName))).toList(),
              onChanged: (v) {
                if (v != null) setState(() => userId = v);
              },
            ),
            const SizedBox(height: 12),
            DropdownButtonFormField<String>(
              initialValue: roleCode,
              decoration: const InputDecoration(labelText: 'Role Code'),
              items: const [
                DropdownMenuItem(value: 'platform_super_admin', child: Text('platform_super_admin (11 perms)')),
                DropdownMenuItem(value: 'platform_tenant_operator', child: Text('platform_tenant_operator (6 perms)')),
              ],
              onChanged: (v) {
                if (v != null) setState(() => roleCode = v);
              },
            ),
            const SizedBox(height: 12),
            TextField(controller: reasonCtrl, decoration: const InputDecoration(labelText: 'Grant Reason')),
            _footer(ctx, 'Grant Role', () {
              bloc.add(OperatorRoleGranted(userId: userId, roleCode: roleCode, reason: reasonCtrl.text.trim()));
              Navigator.of(ctx).pop();
            }),
          ],
        ),
      ),
    );
  }

  static void showNewWorkflow(BuildContext context) {
    final bloc = context.read<AuthBloc>();
    final nameCtrl = TextEditingController();
    final descCtrl = TextEditingController();
    String entity = 'auth_sessions';
    String eventName = 'beforeCreate';

    showAuthAdaptiveSheet<void>(
      context: context,
      title: 'Create Automation Workflow',
      subtitle: 'auth_schema · policy trigger graph',
      icon: Icons.account_tree_rounded,
      bodyBuilder: (ctx) => StatefulBuilder(
        builder: (ctx, setState) => Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            TextField(controller: nameCtrl, decoration: const InputDecoration(labelText: 'Workflow Name')),
            const SizedBox(height: 12),
            TextField(controller: descCtrl, maxLines: 2, decoration: const InputDecoration(labelText: 'Description')),
            const SizedBox(height: 12),
            DropdownButtonFormField<String>(
              initialValue: entity,
              decoration: const InputDecoration(labelText: 'Target Auth Entity'),
              items: const ['auth_sessions', 'login_attempts', 'tenants', 'oauth_clients', 'encryption_keys', 'users', 'tenant_memberships']
                  .map((e) => DropdownMenuItem(value: e, child: Text(e)))
                  .toList(),
              onChanged: (v) {
                if (v != null) setState(() => entity = v);
              },
            ),
            const SizedBox(height: 12),
            DropdownButtonFormField<String>(
              initialValue: eventName,
              decoration: const InputDecoration(labelText: 'CRUD / Auth Event'),
              items: const ['beforeCreate', 'afterCreate', 'beforeUpdate', 'afterUpdate', 'beforeDelete', 'afterDelete']
                  .map((e) => DropdownMenuItem(value: e, child: Text(e)))
                  .toList(),
              onChanged: (v) {
                if (v != null) setState(() => eventName = v);
              },
            ),
            _footer(ctx, 'Create Workflow', () {
              if (nameCtrl.text.trim().isEmpty) return;
              bloc.add(WorkflowCreated(
                name: nameCtrl.text.trim(),
                description: descCtrl.text.trim(),
                entity: entity,
                eventName: eventName,
              ));
              Navigator.of(ctx).pop();
            }),
          ],
        ),
      ),
    );
  }
}
`);

  add('lib/widgets/adaptive_auth_shell.dart', 'Widgets', 'dart', 'Monochrome Steel-Teal grouped adaptive shell driven by AuthBloc & AuthState', `
import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import '../bloc/auth_bloc.dart';
import '../bloc/auth_event.dart';
import '../bloc/auth_state.dart';
import '../platform/channel_info.dart';
import '../theme/auth_theme.dart';

class AuthNavItem {
  const AuthNavItem(this.route, this.group, this.label, this.shortLabel, this.icon);
  final String route;
  final String group;
  final String label;
  final String shortLabel;
  final IconData icon;
}

class AdaptiveAuthShell extends StatelessWidget {
  const AdaptiveAuthShell({
    super.key,
    required this.child,
  });

  final Widget child;

  static const List<AuthNavItem> items = [
    AuthNavItem('/overview', 'Identity Plane', 'Overview', 'Home', Icons.dashboard_outlined),
    AuthNavItem('/applications', 'Identity Plane', 'Applications', 'Apps', Icons.apps_outlined),
    AuthNavItem('/tenants', 'Identity Plane', 'Tenants & Policy', 'Tenants', Icons.business_outlined),
    AuthNavItem('/domains', 'Identity Plane', 'Domains (DNS)', 'Domains', Icons.dns_outlined),
    AuthNavItem('/sso', 'Identity Plane', 'SSO Connections', 'SSO', Icons.hub_outlined),
    AuthNavItem('/clients', 'OAuth & OIDC', 'OAuth Clients', 'Clients', Icons.vpn_key_outlined),
    AuthNavItem('/apis', 'OAuth & OIDC', 'Resource APIs', 'APIs', Icons.cloud_done_outlined),
    AuthNavItem('/oidc', 'OAuth & OIDC', 'OIDC Configuration', 'OIDC', Icons.tune_outlined),
    AuthNavItem('/users', 'Users & Security', 'Users & Members', 'Users', Icons.group_outlined),
    AuthNavItem('/mfa', 'Users & Security', 'Credentials & MFA', 'MFA', Icons.fingerprint_outlined),
    AuthNavItem('/signin', 'Users & Security', 'Sign-In & Sessions', 'Sessions', Icons.verified_user_outlined),
    AuthNavItem('/operators', 'Users & Security', 'Operators & RBAC', 'Operators', Icons.admin_panel_settings_outlined),
    AuthNavItem('/keys', 'Users & Security', 'Keys & Encryption', 'Keys', Icons.enhanced_encryption_outlined),
    AuthNavItem('/workflows', 'Automation & Ops', 'Workflows Builder', 'Flows', Icons.account_tree_outlined),
    AuthNavItem('/events', 'Automation & Ops', 'Events & Schema', 'Logs', Icons.storage_outlined),
  ];

  static const _groups = ['Identity Plane', 'OAuth & OIDC', 'Users & Security', 'Automation & Ops'];

  String? _countFor(AuthState st, String route) {
    switch (route) {
      case '/applications':
        return '\${st.applications.length}';
      case '/tenants':
        return '\${st.tenants.length}';
      case '/clients':
        return '\${st.clients.length}';
      case '/users':
        return '\${st.users.where((u) => u.status != "deleted").length}';
      case '/signin':
        return '\${st.sessions.where((s) => !s.revoked).length}';
      case '/workflows':
        return '\${st.workflows.length}';
      default:
        return null;
    }
  }

  @override
  Widget build(BuildContext context) {
    return BlocConsumer<AuthBloc, AuthState>(
      listenWhen: (prev, curr) => curr.noticeMessage != null && curr.noticeMessage != prev.noticeMessage,
      listener: (context, state) {
        final msg = state.noticeMessage;
        if (msg == null) return;
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text(msg),
            backgroundColor: state.isErrorNotice ? AuthPalette.danger : null,
          ),
        );
        context.read<AuthBloc>().add(const AuthNoticeCleared());
      },
      builder: (context, state) {
        final bloc = context.read<AuthBloc>();
        final width = MediaQuery.sizeOf(context).width;
        final isDesktop = width >= 1080;
        final isTablet = width >= 720 && width < 1080;
        final activeItem = items.firstWhere((e) => e.route == state.activeRoute, orElse: () => items.first);
        final primary = Theme.of(context).colorScheme.primary;
        final isDark = Theme.of(context).brightness == Brightness.dark;

        final navList = Column(
          children: [
            Padding(
              padding: const EdgeInsets.fromLTRB(16, 16, 16, 12),
              child: Row(
                children: [
                  Container(
                    width: 34,
                    height: 34,
                    decoration: BoxDecoration(
                      color: primary,
                      borderRadius: BorderRadius.circular(8),
                    ),
                    child: Icon(Icons.shield_outlined, color: Theme.of(context).colorScheme.onPrimary, size: 19),
                  ),
                  const SizedBox(width: 10),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        const Text('Keyline Auth', style: TextStyle(fontSize: 15, fontWeight: FontWeight.w700, letterSpacing: -0.2)),
                        Text(ChannelInfo.label, style: TextStyle(fontSize: 11, color: Theme.of(context).colorScheme.onSurfaceVariant)),
                      ],
                    ),
                  ),
                ],
              ),
            ),
            const Divider(height: 1),
            Expanded(
              child: ListView(
                padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 8),
                children: [
                  for (final g in _groups) ...[
                    Padding(
                      padding: const EdgeInsets.fromLTRB(10, 12, 10, 5),
                      child: Text(
                        g.toUpperCase(),
                        style: TextStyle(
                          fontSize: 10,
                          fontWeight: FontWeight.w700,
                          letterSpacing: 1.0,
                          color: Theme.of(context).colorScheme.onSurfaceVariant.withValues(alpha: 0.72),
                        ),
                      ),
                    ),
                    ...items.where((it) => it.group == g).map((item) {
                      final selected = state.activeRoute == item.route;
                      final count = _countFor(state, item.route);
                      return Padding(
                        padding: const EdgeInsets.only(bottom: 2),
                        child: InkWell(
                          borderRadius: BorderRadius.circular(7),
                          onTap: () {
                            bloc.add(AuthRouteChanged(item.route));
                            if (!isDesktop) Navigator.of(context).maybePop();
                          },
                          child: Container(
                            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 8),
                            decoration: BoxDecoration(
                              color: selected ? primary.withValues(alpha: isDark ? 0.20 : 0.10) : Colors.transparent,
                              borderRadius: BorderRadius.circular(7),
                              border: Border.all(
                                color: selected ? primary.withValues(alpha: 0.30) : Colors.transparent,
                              ),
                            ),
                            child: Row(
                              children: [
                                Icon(item.icon, size: 17, color: selected ? primary : Theme.of(context).colorScheme.onSurfaceVariant),
                                const SizedBox(width: 10),
                                Expanded(
                                  child: Text(
                                    item.label,
                                    overflow: TextOverflow.ellipsis,
                                    style: TextStyle(
                                      fontSize: 12.8,
                                      fontWeight: selected ? FontWeight.w700 : FontWeight.w500,
                                      color: selected ? primary : Theme.of(context).colorScheme.onSurface,
                                    ),
                                  ),
                                ),
                                if (count != null)
                                  Container(
                                    padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 1.5),
                                    decoration: BoxDecoration(
                                      color: selected
                                          ? primary.withValues(alpha: 0.18)
                                          : Theme.of(context).dividerColor.withValues(alpha: 0.5),
                                      borderRadius: BorderRadius.circular(6),
                                    ),
                                    child: Text(
                                      count,
                                      style: TextStyle(
                                        fontSize: 10.5,
                                        fontWeight: FontWeight.w600,
                                        color: selected ? primary : Theme.of(context).colorScheme.onSurfaceVariant,
                                        fontFeatures: const [FontFeature.tabularFigures()],
                                      ),
                                    ),
                                  ),
                              ],
                            ),
                          ),
                        ),
                      );
                    }),
                  ],
                ],
              ),
            ),
            const Divider(height: 1),
            Padding(
              padding: const EdgeInsets.all(12),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  if (state.signedInUser != null)
                    Padding(
                      padding: const EdgeInsets.only(bottom: 8, left: 4, right: 4),
                      child: Text(
                        '\${state.signedInUser!} · \${state.signedInRole ?? "Admin"}',
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: const TextStyle(fontSize: 11.5, fontWeight: FontWeight.w600),
                      ),
                    ),
                  OutlinedButton.icon(
                    onPressed: () => bloc.add(const AuthDemoReset()),
                    icon: const Icon(Icons.restore_rounded, size: 16),
                    label: const Text('Reset Demo Data', style: TextStyle(fontSize: 12)),
                  ),
                  const SizedBox(height: 6),
                  TextButton.icon(
                    onPressed: () => bloc.add(const AuthSignedOut()),
                    icon: const Icon(Icons.logout_rounded, size: 16),
                    label: const Text('Sign Out', style: TextStyle(fontSize: 12)),
                  ),
                ],
              ),
            ),
          ],
        );

        const mobileRoutes = ['/overview', '/clients', '/users', '/workflows', '/keys'];
        final mobileIdx = mobileRoutes.indexOf(state.activeRoute);

        return Scaffold(
          appBar: AppBar(
            titleSpacing: isDesktop ? 20 : 4,
            title: Row(
              children: [
                Flexible(
                  child: DropdownButtonHideUnderline(
                    child: DropdownButton<String>(
                      value: state.activeAppId,
                      isDense: true,
                      items: state.applications
                          .map((a) => DropdownMenuItem(
                                value: a.id,
                                child: Text('\${a.name} · \${a.kind.name}', overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 13.5, fontWeight: FontWeight.w600)),
                              ))
                          .toList(),
                      onChanged: (v) {
                        if (v != null) bloc.add(AuthActiveAppChanged(v));
                      },
                    ),
                  ),
                ),
                if (isDesktop) ...[
                  const SizedBox(width: 14),
                  Container(width: 1, height: 18, color: Theme.of(context).dividerColor),
                  const SizedBox(width: 14),
                  Icon(activeItem.icon, size: 16, color: primary),
                  const SizedBox(width: 6),
                  Text(activeItem.label, style: TextStyle(fontSize: 13.5, fontWeight: FontWeight.w700, color: primary)),
                ],
              ],
            ),
            actions: [
              if (isDesktop)
                Padding(
                  padding: const EdgeInsets.only(right: 6),
                  child: OutlinedButton.icon(
                    onPressed: () => bloc.add(const AuthRouteChanged('/workflows')),
                    icon: const Icon(Icons.account_tree_outlined, size: 15),
                    label: const Text('Workflows', style: TextStyle(fontSize: 12)),
                  ),
                ),
              IconButton(
                tooltip: 'Toggle light / dark theme',
                icon: Icon(state.themeMode == ThemeMode.dark ? Icons.light_mode_outlined : Icons.dark_mode_outlined),
                onPressed: () => bloc.add(const AuthThemeToggled()),
              ),
              IconButton(
                tooltip: 'Sign out',
                icon: const Icon(Icons.logout_rounded, size: 19),
                onPressed: () => bloc.add(const AuthSignedOut()),
              ),
              const SizedBox(width: 6),
            ],
            bottom: PreferredSize(preferredSize: const Size.fromHeight(1), child: Divider(height: 1, color: Theme.of(context).dividerColor)),
          ),
          drawer: isDesktop ? null : Drawer(child: SafeArea(child: navList)),
          body: Row(
            children: [
              if (isDesktop)
                Container(
                  width: 252,
                  decoration: BoxDecoration(
                    color: Theme.of(context).colorScheme.surface,
                    border: Border(right: BorderSide(color: Theme.of(context).dividerColor)),
                  ),
                  child: navList,
                )
              else if (isTablet)
                NavigationRail(
                  selectedIndex: items.indexWhere((e) => e.route == state.activeRoute).clamp(0, 5).toInt(),
                  onDestinationSelected: (i) => bloc.add(AuthRouteChanged(items[i].route)),
                  labelType: NavigationRailLabelType.all,
                  destinations: items.take(6).map((e) => NavigationRailDestination(icon: Icon(e.icon), label: Text(e.shortLabel))).toList(),
                ),
              Expanded(child: child),
            ],
          ),
          bottomNavigationBar: (!isDesktop && !isTablet)
              ? NavigationBar(
                  selectedIndex: mobileIdx >= 0 ? mobileIdx : 0,
                  onDestinationSelected: (i) => bloc.add(AuthRouteChanged(mobileRoutes[i])),
                  destinations: mobileRoutes.map((r) {
                    final it = items.firstWhere((e) => e.route == r);
                    return NavigationDestination(icon: Icon(it.icon), label: it.shortLabel);
                  }).toList(),
                )
              : null,
        );
      },
    );
  }
}
`);

  add('lib/widgets/splash_screen.dart', 'Widgets', 'dart', 'Monochrome Steel-Teal animated splash screen shown on launch before entering Keyline Auth shell', `
import 'dart:async';
import 'package:flutter/material.dart';
import '../theme/auth_theme.dart';

class AuthSplashGate extends StatefulWidget {
  const AuthSplashGate({
    super.key,
    required this.child,
    this.minDuration = const Duration(milliseconds: 1400),
  });

  final Widget child;
  final Duration minDuration;

  @override
  State<AuthSplashGate> createState() => _AuthSplashGateState();
}

class _AuthSplashGateState extends State<AuthSplashGate> with SingleTickerProviderStateMixin {
  late final AnimationController _anim;
  late final Animation<double> _fade;
  late final Animation<double> _scale;
  Timer? _timer;
  bool _showSplash = true;

  @override
  void initState() {
    super.initState();
    _anim = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 780),
    )..forward();
    _fade = CurvedAnimation(parent: _anim, curve: Curves.easeOutCubic);
    _scale = Tween<double>(begin: 0.90, end: 1.0).animate(
      CurvedAnimation(parent: _anim, curve: Curves.easeOutBack),
    );
    _timer = Timer(widget.minDuration, () {
      if (mounted) setState(() => _showSplash = false);
    });
  }

  @override
  void dispose() {
    _timer?.cancel();
    _anim.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final bg = isDark ? AuthPalette.canvasDark : AuthPalette.canvasLight;
    final surface = isDark ? AuthPalette.surfaceDark : AuthPalette.surfaceLight;
    final border = isDark ? AuthPalette.borderDark : AuthPalette.borderLight;
    final accent = isDark ? AuthPalette.accentDark : AuthPalette.accentLight;
    final ink = isDark ? AuthPalette.inkDark : AuthPalette.inkLight;
    final muted = isDark ? const Color(0xFF94A3B8) : const Color(0xFF64748B);

    return AnimatedSwitcher(
      duration: const Duration(milliseconds: 420),
      switchInCurve: Curves.easeOut,
      switchOutCurve: Curves.easeIn,
      child: _showSplash
          ? Scaffold(
              key: const ValueKey('keyline_splash'),
              backgroundColor: bg,
              body: SafeArea(
                child: Center(
                  child: FadeTransition(
                    opacity: _fade,
                    child: ScaleTransition(
                      scale: _scale,
                      child: ConstrainedBox(
                        constraints: const BoxConstraints(maxWidth: 360),
                        child: Padding(
                          padding: const EdgeInsets.symmetric(horizontal: 28),
                          child: Column(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              Container(
                                width: 68,
                                height: 68,
                                decoration: BoxDecoration(
                                  color: surface,
                                  borderRadius: BorderRadius.circular(18),
                                  border: Border.all(color: accent.withValues(alpha: 0.35), width: 1.5),
                                  boxShadow: [
                                    BoxShadow(
                                      color: accent.withValues(alpha: isDark ? 0.18 : 0.10),
                                      blurRadius: 24,
                                      offset: const Offset(0, 10),
                                    ),
                                  ],
                                ),
                                child: Center(
                                  child: Icon(Icons.shield_outlined, size: 34, color: accent),
                                ),
                              ),
                              const SizedBox(height: 22),
                              Text(
                                'KEYLINE AUTH',
                                textAlign: TextAlign.center,
                                style: TextStyle(
                                  fontSize: 20,
                                  fontWeight: FontWeight.w800,
                                  letterSpacing: 3.2,
                                  color: ink,
                                ),
                              ),
                              const SizedBox(height: 8),
                              Text(
                                'Multi-Tenant OAuth 2.0 & OIDC Control Plane',
                                textAlign: TextAlign.center,
                                style: TextStyle(fontSize: 12.5, color: muted, height: 1.4),
                              ),
                              const SizedBox(height: 28),
                              ClipRRect(
                                borderRadius: BorderRadius.circular(4),
                                child: SizedBox(
                                  width: 168,
                                  height: 3,
                                  child: LinearProgressIndicator(
                                    backgroundColor: border,
                                    valueColor: AlwaysStoppedAnimation<Color>(accent),
                                  ),
                                ),
                              ),
                              const SizedBox(height: 12),
                              Text(
                                'Initializing identity plane...',
                                style: TextStyle(fontSize: 11.5, color: muted, letterSpacing: 0.3),
                              ),
                            ],
                          ),
                        ),
                      ),
                    ),
                  ),
                ),
              ),
            )
          : KeyedSubtree(
              key: const ValueKey('keyline_app'),
              child: widget.child,
            ),
    );
  }
}
`);
}
