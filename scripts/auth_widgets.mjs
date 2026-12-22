/* Keyline Auth Flutter — Multi-color UI kit, hero/stat cards, dialogs & adaptive shell. */
export function addAuthWidgets(add) {
  add('lib/widgets/status_text.dart', 'Widgets', 'dart', 'Multi-color semantic status indicator and category badge widgets', `
import 'package:flutter/material.dart';
import '../theme/auth_theme.dart';

class StatusText extends StatelessWidget {
  const StatusText({super.key, required this.status, this.label, this.compact = false});

  final String status;
  final String? label;
  final bool compact;

  Color _color() {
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
        return AuthPalette.emerald;
      case 'suspended':
      case 'revoked':
      case 'locked':
      case 'blocked':
      case 'deleted':
      case 'denied':
      case 'error':
      case 'retired':
      case 'critical':
        return AuthPalette.rose;
      case 'next':
      case 'retiring':
      case 'decrypt_only':
      case 'pending':
      case 'unverified':
      case 'warn':
      case 'warning':
      case 'optional':
        return AuthPalette.amber;
      case 'tenant':
      case 'web':
      case 'oidc':
        return AuthPalette.sky;
      case 'platform':
      case 'native':
      case 'passkey':
      case 'mfa':
        return AuthPalette.violet;
      case 'api':
      case 'saml':
        return AuthPalette.teal;
      default:
        return AuthPalette.indigo;
    }
  }

  @override
  Widget build(BuildContext context) {
    final c = _color();
    final txt = label ?? status.replaceAll('_', ' ');
    return Container(
      padding: EdgeInsets.symmetric(horizontal: compact ? 7 : 9, vertical: compact ? 3 : 4),
      decoration: BoxDecoration(
        color: c.withValues(alpha: 0.13),
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: c.withValues(alpha: 0.32)),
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
              fontWeight: FontWeight.w700,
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
  const AuthTagPill({super.key, required this.label, required this.color, this.icon});

  final String label;
  final Color color;
  final IconData? icon;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3.5),
      decoration: BoxDecoration(
        color: color.withValues(alpha: 0.12),
        borderRadius: BorderRadius.circular(6),
        border: Border.all(color: color.withValues(alpha: 0.28)),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          if (icon != null) ...[
            Icon(icon, size: 12, color: color),
            const SizedBox(width: 4),
          ],
          Text(
            label,
            style: TextStyle(fontSize: 11, fontWeight: FontWeight.w700, color: color, height: 1.1),
          ),
        ],
      ),
    );
  }
}
`);

  add('lib/widgets/auth_ui.dart', 'Widgets', 'dart', 'Multi-color hero banner, icon stat cards, section cards, filter tabs & mini charts', `
import 'package:flutter/material.dart';
import '../theme/auth_theme.dart';

class AuthPageHeader extends StatelessWidget {
  const AuthPageHeader({
    super.key,
    required this.title,
    required this.subtitle,
    this.schemaRef,
    this.accent = AuthPalette.indigo,
    this.icon,
    this.actions = const [],
  });

  final String title;
  final String subtitle;
  final String? schemaRef;
  final Color accent;
  final IconData? icon;
  final List<Widget> actions;

  @override
  Widget build(BuildContext context) {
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
                  width: 42,
                  height: 42,
                  decoration: BoxDecoration(
                    gradient: LinearGradient(
                      colors: [accent, accent.withValues(alpha: 0.72)],
                      begin: Alignment.topLeft,
                      end: Alignment.bottomRight,
                    ),
                    borderRadius: BorderRadius.circular(11),
                    boxShadow: [
                      BoxShadow(color: accent.withValues(alpha: 0.28), blurRadius: 12, offset: const Offset(0, 4)),
                    ],
                  ),
                  child: Icon(icon, size: 21, color: Colors.white),
                ),
                const SizedBox(width: 14),
              ],
              Flexible(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    if (schemaRef != null) ...[
                      Text(
                        schemaRef!,
                        style: TextStyle(fontSize: 11.5, fontWeight: FontWeight.w600, color: accent, fontFamily: 'monospace'),
                      ),
                      const SizedBox(height: 2),
                    ],
                    Text(title, style: tt.headlineSmall?.copyWith(fontWeight: FontWeight.w800, letterSpacing: -0.5)),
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
    this.gradient = AuthPalette.heroIndigoViolet,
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
  final LinearGradient gradient;

  @override
  Widget build(BuildContext context) {
    return ClipRRect(
      borderRadius: BorderRadius.circular(18),
      child: Container(
        decoration: BoxDecoration(
          gradient: gradient,
          borderRadius: BorderRadius.circular(18),
          boxShadow: [
            BoxShadow(
              color: AuthPalette.indigo.withValues(alpha: 0.25),
              blurRadius: 24,
              offset: const Offset(0, 10),
            ),
          ],
        ),
        child: Stack(
          children: [
            Positioned(
              right: -46,
              top: -46,
              child: Container(
                width: 210,
                height: 210,
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  color: Colors.white.withValues(alpha: 0.08),
                ),
              ),
            ),
            Positioned(
              right: 82,
              bottom: -70,
              child: Container(
                width: 170,
                height: 170,
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  color: AuthPalette.cyan.withValues(alpha: 0.16),
                ),
              ),
            ),
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 26, vertical: 26),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      const Icon(Icons.shield_outlined, size: 15, color: Color(0xFFE0E7FF)),
                      const SizedBox(width: 7),
                      Flexible(
                        child: Text(
                          kicker,
                          style: const TextStyle(fontSize: 11.5, fontWeight: FontWeight.w700, color: Color(0xFFE0E7FF), letterSpacing: 0.7),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 12),
                  ConstrainedBox(
                    constraints: const BoxConstraints(maxWidth: 660),
                    child: Text(
                      title,
                      style: const TextStyle(fontSize: 30, fontWeight: FontWeight.w800, color: Colors.white, height: 1.08, letterSpacing: -0.7),
                    ),
                  ),
                  const SizedBox(height: 10),
                  ConstrainedBox(
                    constraints: const BoxConstraints(maxWidth: 620),
                    child: Text(
                      subtitle,
                      style: TextStyle(fontSize: 13.8, color: Colors.white.withValues(alpha: 0.88), height: 1.48),
                    ),
                  ),
                  const SizedBox(height: 20),
                  Wrap(
                    spacing: 10,
                    runSpacing: 8,
                    children: [
                      FilledButton.icon(
                        style: FilledButton.styleFrom(
                          backgroundColor: Colors.white,
                          foregroundColor: AuthPalette.indigoDeep,
                          padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 12),
                        ),
                        onPressed: onPrimary,
                        icon: const Icon(Icons.bolt, size: 17),
                        label: Text(primaryLabel, style: const TextStyle(fontWeight: FontWeight.w700)),
                      ),
                      if (secondaryLabel != null && onSecondary != null)
                        OutlinedButton.icon(
                          style: OutlinedButton.styleFrom(
                            foregroundColor: Colors.white,
                            side: BorderSide(color: Colors.white.withValues(alpha: 0.45)),
                            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
                          ),
                          onPressed: onSecondary,
                          icon: const Icon(Icons.account_tree_outlined, size: 16),
                          label: Text(secondaryLabel!, style: const TextStyle(fontWeight: FontWeight.w600)),
                        ),
                      if (tertiaryLabel != null && onTertiary != null)
                        TextButton.icon(
                          style: TextButton.styleFrom(
                            foregroundColor: const Color(0xFFE0E7FF),
                            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 12),
                          ),
                          onPressed: onTertiary,
                          icon: const Icon(Icons.verified_user_outlined, size: 16),
                          label: Text(tertiaryLabel!, style: const TextStyle(fontWeight: FontWeight.w600)),
                        ),
                    ],
                  ),
                  if (badges.isNotEmpty) ...[
                    const SizedBox(height: 18),
                    Wrap(
                      spacing: 14,
                      runSpacing: 6,
                      children: badges.map((b) => Row(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              Container(width: 5, height: 5, decoration: const BoxDecoration(color: Color(0xFF67E8F9), shape: BoxShape.circle)),
                              const SizedBox(width: 6),
                              Text(b, style: TextStyle(fontSize: 11.5, color: Colors.white.withValues(alpha: 0.82), fontWeight: FontWeight.w600)),
                            ],
                          )).toList(),
                    ),
                  ],
                ],
              ),
            ),
          ],
        ),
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
    required this.color,
    this.onTap,
  });

  final String label;
  final String value;
  final String sub;
  final IconData icon;
  final Color color;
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
        final w = (c.maxWidth - (cols - 1) * 14) / cols;
        return Wrap(
          spacing: 14,
          runSpacing: 14,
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
    final isDark = Theme.of(context).brightness == Brightness.dark;
    return Material(
      color: Colors.transparent,
      child: InkWell(
        borderRadius: BorderRadius.circular(14),
        onTap: item.onTap,
        child: Container(
          padding: const EdgeInsets.all(18),
          decoration: BoxDecoration(
            color: Theme.of(context).colorScheme.surface,
            borderRadius: BorderRadius.circular(14),
            border: Border.all(
              color: isDark ? item.color.withValues(alpha: 0.28) : Theme.of(context).dividerColor,
            ),
            gradient: LinearGradient(
              begin: Alignment.topLeft,
              end: Alignment.bottomRight,
              colors: [
                item.color.withValues(alpha: isDark ? 0.14 : 0.06),
                Theme.of(context).colorScheme.surface,
              ],
            ),
          ),
          child: Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Container(
                width: 42,
                height: 42,
                decoration: BoxDecoration(
                  color: item.color.withValues(alpha: 0.15),
                  borderRadius: BorderRadius.circular(10),
                  border: Border.all(color: item.color.withValues(alpha: 0.3)),
                ),
                child: Icon(item.icon, size: 20, color: item.color),
              ),
              const SizedBox(width: 13),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      item.label,
                      style: TextStyle(fontSize: 12, fontWeight: FontWeight.w600, color: Theme.of(context).colorScheme.onSurfaceVariant),
                    ),
                    const SizedBox(height: 3),
                    Text(
                      item.value,
                      style: const TextStyle(fontSize: 25, fontWeight: FontWeight.w800, letterSpacing: -0.6, fontFeatures: [FontFeature.tabularFigures()]),
                    ),
                    const SizedBox(height: 3),
                    Text(
                      item.sub,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: TextStyle(fontSize: 11.5, color: item.color, fontWeight: FontWeight.w600),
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
    this.accent = AuthPalette.indigo,
    this.trailing,
    required this.child,
    this.padding = const EdgeInsets.all(18),
  });

  final String title;
  final String? subtitle;
  final IconData? icon;
  final Color accent;
  final Widget? trailing;
  final Widget child;
  final EdgeInsetsGeometry padding;

  @override
  Widget build(BuildContext context) {
    final div = Theme.of(context).dividerColor;
    return Card(
      clipBehavior: Clip.antiAlias,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 14),
            decoration: BoxDecoration(
              border: Border(bottom: BorderSide(color: div)),
              gradient: LinearGradient(
                colors: [accent.withValues(alpha: 0.08), Colors.transparent],
                begin: Alignment.centerLeft,
                end: Alignment.centerRight,
              ),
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
                      Icon(icon, size: 18, color: accent),
                      const SizedBox(width: 9),
                    ],
                    Flexible(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(title, style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w700)),
                          if (subtitle != null)
                            Text(
                              subtitle!,
                              style: TextStyle(fontSize: 11.8, color: Theme.of(context).colorScheme.onSurfaceVariant),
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
    this.accent = AuthPalette.indigo,
  });

  final List<String> tabs;
  final String selected;
  final ValueChanged<String> onSelected;
  final Color accent;

  @override
  Widget build(BuildContext context) {
    return SingleChildScrollView(
      scrollDirection: Axis.horizontal,
      child: Row(
        children: tabs.map((t) {
          final active = t == selected;
          return Padding(
            padding: const EdgeInsets.only(right: 8),
            child: InkWell(
              borderRadius: BorderRadius.circular(10),
              onTap: () => onSelected(t),
              child: AnimatedContainer(
                duration: const Duration(milliseconds: 160),
                padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
                decoration: BoxDecoration(
                  color: active ? accent : Theme.of(context).colorScheme.surface,
                  borderRadius: BorderRadius.circular(10),
                  border: Border.all(color: active ? accent : Theme.of(context).dividerColor),
                  boxShadow: active
                      ? [BoxShadow(color: accent.withValues(alpha: 0.25), blurRadius: 10, offset: const Offset(0, 3))]
                      : null,
                ),
                child: Text(
                  t,
                  style: TextStyle(
                    fontSize: 12.5,
                    fontWeight: FontWeight.w700,
                    color: active ? Colors.white : Theme.of(context).colorScheme.onSurfaceVariant,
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
  const AuthMiniBarChart({super.key, required this.labels, required this.values, required this.colors});
  final List<String> labels;
  final List<int> values;
  final List<Color> colors;

  @override
  Widget build(BuildContext context) {
    final peak = values.fold<int>(1, (m, v) => v > m ? v : m);
    return SizedBox(
      height: 150,
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.end,
        children: List.generate(labels.length, (i) {
          final v = values[i];
          final c = colors[i % colors.length];
          final factor = (v / peak).clamp(0.12, 1.0).toDouble();
          return Expanded(
            child: Padding(
              padding: const EdgeInsets.symmetric(horizontal: 6),
              child: Column(
                mainAxisAlignment: MainAxisAlignment.end,
                children: [
                  Text(
                    '\$v',
                    style: TextStyle(fontSize: 11.5, fontWeight: FontWeight.w800, color: c, fontFeatures: const [FontFeature.tabularFigures()]),
                  ),
                  const SizedBox(height: 6),
                  Flexible(
                    child: FractionallySizedBox(
                      heightFactor: factor,
                      widthFactor: 0.72,
                      child: Container(
                        decoration: BoxDecoration(
                          gradient: LinearGradient(
                            begin: Alignment.topCenter,
                            end: Alignment.bottomCenter,
                            colors: [c, c.withValues(alpha: 0.45)],
                          ),
                          borderRadius: const BorderRadius.vertical(top: Radius.circular(8), bottom: Radius.circular(3)),
                        ),
                      ),
                    ),
                  ),
                  const SizedBox(height: 8),
                  Text(
                    labels[i],
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: TextStyle(fontSize: 11, fontWeight: FontWeight.w600, color: Theme.of(context).colorScheme.onSurfaceVariant),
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

  add('lib/widgets/auth_dialogs.dart', 'Widgets', 'dart', 'Complete interactive E2E CRUD modal dialogs for applications, tenants, domains, SSO, clients, APIs, users, MFA, memberships, operators, keys & workflows', `
import 'package:flutter/material.dart';
import '../domain/auth_rules.dart';
import '../models/auth_models.dart';
import '../state/auth_controller.dart';
import '../theme/auth_theme.dart';
import 'status_text.dart';

class AuthDialogs {
  const AuthDialogs._();

  static void showNewApplication(BuildContext context, AuthController ctrl) {
    final codeCtrl = TextEditingController();
    final nameCtrl = TextEditingController();
    final domCtrl = TextEditingController();
    final descCtrl = TextEditingController();
    ApplicationKind kind = ApplicationKind.tenant;

    showDialog<void>(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setState) => AlertDialog(
          title: const Text('Register Application'),
          content: SizedBox(
            width: 440,
            child: SingleChildScrollView(
              child: Column(
                mainAxisSize: MainAxisSize.min,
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
                ],
              ),
            ),
          ),
          actions: [
            TextButton(onPressed: () => Navigator.of(ctx).pop(), child: const Text('Cancel')),
            FilledButton(
              onPressed: () {
                if (codeCtrl.text.trim().isEmpty || nameCtrl.text.trim().isEmpty) return;
                ctrl.createApplication(
                  code: codeCtrl.text.trim(),
                  name: nameCtrl.text.trim(),
                  kind: kind,
                  baseDomain: domCtrl.text.trim().isEmpty ? null : domCtrl.text.trim(),
                  description: descCtrl.text.trim(),
                );
                Navigator.of(ctx).pop();
              },
              child: const Text('Create Application'),
            ),
          ],
        ),
      ),
    );
  }

  static void showNewTenant(BuildContext context, AuthController ctrl) {
    final nameCtrl = TextEditingController();
    final codeCtrl = TextEditingController();
    final slugCtrl = TextEditingController();
    String appId = ctrl.applications.firstWhere((a) => a.kind == ApplicationKind.tenant, orElse: () => ctrl.applications.first).id;
    String? err;

    showDialog<void>(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setState) => AlertDialog(
          title: const Text('Create Tenant Workspace'),
          content: SizedBox(
            width: 440,
            child: SingleChildScrollView(
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  if (err != null)
                    Container(
                      margin: const EdgeInsets.only(bottom: 12),
                      padding: const EdgeInsets.all(10),
                      decoration: BoxDecoration(
                        color: AuthPalette.rose.withValues(alpha: 0.12),
                        borderRadius: BorderRadius.circular(8),
                        border: Border.all(color: AuthPalette.rose.withValues(alpha: 0.4)),
                      ),
                      child: Text(err!, style: const TextStyle(fontSize: 12, color: AuthPalette.rose)),
                    ),
                  DropdownButtonFormField<String>(
                    initialValue: appId,
                    decoration: const InputDecoration(labelText: 'Parent Application'),
                    items: ctrl.applications.map((a) => DropdownMenuItem(value: a.id, child: Text('\${a.name} [\${a.kind.name}]'))).toList(),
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
                ],
              ),
            ),
          ),
          actions: [
            TextButton(onPressed: () => Navigator.of(ctx).pop(), child: const Text('Cancel')),
            FilledButton(
              onPressed: () {
                final res = ctrl.createTenant(
                  applicationId: appId,
                  name: nameCtrl.text.trim(),
                  code: codeCtrl.text.trim(),
                  slug: slugCtrl.text.trim(),
                );
                if (res != null) {
                  setState(() => err = res);
                } else {
                  Navigator.of(ctx).pop();
                }
              },
              child: const Text('Create Tenant'),
            ),
          ],
        ),
      ),
    );
  }

  static void showEditTenantPolicy(BuildContext context, AuthController ctrl, AuthTenant tenant) {
    final p = ctrl.policyForTenant(tenant.id);
    bool mfaReq = p.mfaRequired;
    final minLenCtrl = TextEditingController(text: '\${p.passwordMinLength}');
    final histCtrl = TextEditingController(text: '\${p.passwordHistoryCount}');
    final lockCtrl = TextEditingController(text: '\${p.lockoutThreshold}');
    final lockMinCtrl = TextEditingController(text: '\${p.lockoutMinutes}');
    final idleCtrl = TextEditingController(text: '\${p.sessionIdleMinutes}');
    final maxHCtrl = TextEditingController(text: '\${p.sessionMaxHours}');
    final methods = Set<String>.from(p.allowedLoginMethods);

    showDialog<void>(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setState) => AlertDialog(
          title: Text('Security Policy · \${tenant.name}'),
          content: SizedBox(
            width: 460,
            child: SingleChildScrollView(
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.start,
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
                ],
              ),
            ),
          ),
          actions: [
            TextButton(onPressed: () => Navigator.of(ctx).pop(), child: const Text('Cancel')),
            FilledButton(
              onPressed: () {
                ctrl.updateTenantPolicy(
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
                );
                Navigator.of(ctx).pop();
              },
              child: const Text('Save Policy'),
            ),
          ],
        ),
      ),
    );
  }

  static void showNewDomain(BuildContext context, AuthController ctrl) {
    final hostCtrl = TextEditingController();
    String tenantId = ctrl.tenants.first.id;
    String domainType = 'custom';

    showDialog<void>(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setState) => AlertDialog(
          title: const Text('Add Tenant Domain'),
          content: SizedBox(
            width: 420,
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                DropdownButtonFormField<String>(
                  initialValue: tenantId,
                  decoration: const InputDecoration(labelText: 'Tenant'),
                  items: ctrl.tenants.map((t) => DropdownMenuItem(value: t.id, child: Text(t.name))).toList(),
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
              ],
            ),
          ),
          actions: [
            TextButton(onPressed: () => Navigator.of(ctx).pop(), child: const Text('Cancel')),
            FilledButton(
              onPressed: () {
                if (hostCtrl.text.trim().isEmpty) return;
                ctrl.addDomain(tenantId: tenantId, hostname: hostCtrl.text.trim(), domainType: domainType);
                Navigator.of(ctx).pop();
              },
              child: const Text('Add Domain'),
            ),
          ],
        ),
      ),
    );
  }

  static void showNewSso(BuildContext context, AuthController ctrl) {
    final nameCtrl = TextEditingController();
    final issuerCtrl = TextEditingController(text: 'https://accounts.google.com');
    final domCtrl = TextEditingController(text: 'academy.edu');
    String tenantId = ctrl.tenants.first.id;
    String protocol = 'oidc';

    showDialog<void>(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setState) => AlertDialog(
          title: const Text('Add Upstream SSO Connection'),
          content: SizedBox(
            width: 440,
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                DropdownButtonFormField<String>(
                  initialValue: tenantId,
                  decoration: const InputDecoration(labelText: 'Tenant'),
                  items: ctrl.tenants.map((t) => DropdownMenuItem(value: t.id, child: Text(t.name))).toList(),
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
              ],
            ),
          ),
          actions: [
            TextButton(onPressed: () => Navigator.of(ctx).pop(), child: const Text('Cancel')),
            FilledButton(
              onPressed: () {
                if (nameCtrl.text.trim().isEmpty) return;
                ctrl.addSsoConnection(
                  tenantId: tenantId,
                  displayName: nameCtrl.text.trim(),
                  protocol: protocol,
                  issuer: issuerCtrl.text.trim(),
                  emailDomains: domCtrl.text.split(',').map((e) => e.trim()).where((e) => e.isNotEmpty).toList(),
                );
                Navigator.of(ctx).pop();
              },
              child: const Text('Save Connection'),
            ),
          ],
        ),
      ),
    );
  }

  static void showNewClient(BuildContext context, AuthController ctrl) {
    final idCtrl = TextEditingController();
    final nameCtrl = TextEditingController();
    final redirCtrl = TextEditingController(text: 'com.keyline.auth:/oauth2redirect, http://127.0.0.1:43821/cb');
    final grantCtrl = TextEditingController(text: 'authorization_code, refresh_token');
    ClientProfile profile = ClientProfile.native;
    ClientKind kind = ClientKind.publicClient;
    String authMethod = 'none';
    bool pkce = true;
    String appId = ctrl.activeAppId;
    String tenantId = '';
    String? err;

    showDialog<void>(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setState) => AlertDialog(
          title: const Text('Create OAuth Client'),
          content: SizedBox(
            width: 480,
            child: SingleChildScrollView(
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  if (err != null)
                    Container(
                      margin: const EdgeInsets.only(bottom: 12),
                      padding: const EdgeInsets.all(10),
                      decoration: BoxDecoration(
                        color: AuthPalette.rose.withValues(alpha: 0.12),
                        borderRadius: BorderRadius.circular(8),
                        border: Border.all(color: AuthPalette.rose.withValues(alpha: 0.4)),
                      ),
                      child: Text(err!, style: const TextStyle(fontSize: 12, color: AuthPalette.rose)),
                    ),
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
                        items: ctrl.applications.map((a) => DropdownMenuItem(value: a.id, child: Text(a.name, overflow: TextOverflow.ellipsis))).toList(),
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
                          ...ctrl.tenants.map((t) => DropdownMenuItem(value: t.id, child: Text(t.name, overflow: TextOverflow.ellipsis))),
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
                ],
              ),
            ),
          ),
          actions: [
            TextButton(onPressed: () => Navigator.of(ctx).pop(), child: const Text('Cancel')),
            FilledButton(
              onPressed: () {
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
                ctrl.createClient(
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
                );
                Navigator.of(ctx).pop();
              },
              child: const Text('Validate & Create'),
            ),
          ],
        ),
      ),
    );
  }

  static void showInspectClient(BuildContext context, AuthController ctrl, OAuthClient c) {
    String selectedApi = ctrl.apis.isNotEmpty ? ctrl.apis.first.id : '';
    showDialog<void>(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setState) => AlertDialog(
          title: Row(
            children: [
              const Icon(Icons.vpn_key_outlined, color: AuthPalette.sky),
              const SizedBox(width: 10),
              Expanded(child: Text(c.name)),
              StatusText(status: c.status, compact: true),
            ],
          ),
          content: SizedBox(
            width: 480,
            child: SingleChildScrollView(
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text('client_id: \${c.clientId}', style: const TextStyle(fontFamily: 'monospace', fontSize: 12.5, fontWeight: FontWeight.w700)),
                  const SizedBox(height: 6),
                  Text('Profile: \${c.profile.name.toUpperCase()} · Kind: \${c.kind.name} · Auth: \${c.authMethod}'),
                  Text('PKCE Required: \${c.pkceRequired} · Key ID: \${c.encryptionKeyId ?? "none"}'),
                  const Divider(height: 20),
                  const Text('Redirect URIs', style: TextStyle(fontWeight: FontWeight.w700, fontSize: 12.5)),
                  const SizedBox(height: 4),
                  Text(c.redirectUris.isEmpty ? 'None (API / M2M profile)' : c.redirectUris.join('\\n'), style: const TextStyle(fontFamily: 'monospace', fontSize: 11.5)),
                  const Divider(height: 20),
                  Text('Linked Resource APIs (\${c.linkedApiIds.length})', style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 12.5)),
                  const SizedBox(height: 6),
                  for (final aid in c.linkedApiIds)
                    Padding(
                      padding: const EdgeInsets.only(bottom: 4),
                      child: Row(
                        children: [
                          const Icon(Icons.link, size: 15, color: AuthPalette.teal),
                          const SizedBox(width: 6),
                          Expanded(child: Text(ctrl.apiLabel(aid), style: const TextStyle(fontSize: 12))),
                        ],
                      ),
                    ),
                  if (ctrl.apis.isNotEmpty) ...[
                    const SizedBox(height: 10),
                    Row(
                      children: [
                        Expanded(
                          child: DropdownButtonFormField<String>(
                            initialValue: selectedApi,
                            decoration: const InputDecoration(labelText: 'Link Resource API'),
                            items: ctrl.apis.map((a) => DropdownMenuItem(value: a.id, child: Text(a.name, overflow: TextOverflow.ellipsis))).toList(),
                            onChanged: (v) {
                              if (v != null) setState(() => selectedApi = v);
                            },
                          ),
                        ),
                        const SizedBox(width: 8),
                        FilledButton(
                          onPressed: () {
                            ctrl.linkClientApi(c.clientId, selectedApi);
                            setState(() {});
                          },
                          child: const Text('Link'),
                        ),
                      ],
                    ),
                  ],
                ],
              ),
            ),
          ),
          actions: [
            FilledButton(onPressed: () => Navigator.of(ctx).pop(), child: const Text('Done')),
          ],
        ),
      ),
    );
  }

  static void showNewApi(BuildContext context, AuthController ctrl) {
    final nameCtrl = TextEditingController();
    final idCtrl = TextEditingController(text: 'https://api.example.com/v1');
    final audCtrl = TextEditingController();
    final ttlCtrl = TextEditingController(text: '600');
    final scopesCtrl = TextEditingController(text: 'read, write');
    String fmt = 'jwt';
    String appId = ctrl.activeAppId;

    showDialog<void>(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setState) => AlertDialog(
          title: const Text('Register Resource API'),
          content: SizedBox(
            width: 440,
            child: SingleChildScrollView(
              child: Column(
                mainAxisSize: MainAxisSize.min,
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
                    items: ctrl.applications.map((a) => DropdownMenuItem(value: a.id, child: Text(a.name))).toList(),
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
                ],
              ),
            ),
          ),
          actions: [
            TextButton(onPressed: () => Navigator.of(ctx).pop(), child: const Text('Cancel')),
            FilledButton(
              onPressed: () {
                if (nameCtrl.text.trim().isEmpty || audCtrl.text.trim().isEmpty) return;
                ctrl.createApi(
                  applicationId: appId,
                  name: nameCtrl.text.trim(),
                  identifier: idCtrl.text.trim(),
                  audience: audCtrl.text.trim(),
                  tokenFormat: fmt,
                  ttlSeconds: int.tryParse(ttlCtrl.text) ?? 600,
                  scopes: scopesCtrl.text.split(',').map((e) => e.trim()).where((e) => e.isNotEmpty).toList(),
                );
                Navigator.of(ctx).pop();
              },
              child: const Text('Create API'),
            ),
          ],
        ),
      ),
    );
  }

  static void showNewUser(BuildContext context, AuthController ctrl) {
    final nameCtrl = TextEditingController();
    final emailCtrl = TextEditingController();
    String tenantId = '';
    bool mfa = false;

    showDialog<void>(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setState) => AlertDialog(
          title: const Text('Create Global Identity'),
          content: SizedBox(
            width: 440,
            child: Column(
              mainAxisSize: MainAxisSize.min,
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
                    ...ctrl.tenants.map((t) => DropdownMenuItem(value: t.id, child: Text(t.name))),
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
              ],
            ),
          ),
          actions: [
            TextButton(onPressed: () => Navigator.of(ctx).pop(), child: const Text('Cancel')),
            FilledButton(
              onPressed: () {
                if (nameCtrl.text.trim().isEmpty || emailCtrl.text.trim().isEmpty) return;
                ctrl.createUser(
                  displayName: nameCtrl.text.trim(),
                  email: emailCtrl.text.trim().toLowerCase(),
                  initialTenantId: tenantId.isEmpty ? null : tenantId,
                  enrollMfa: mfa,
                );
                Navigator.of(ctx).pop();
              },
              child: const Text('Create User'),
            ),
          ],
        ),
      ),
    );
  }

  static void showAddMembership(BuildContext context, AuthController ctrl) {
    final activeUsers = ctrl.users.where((u) => u.status != 'deleted').toList();
    String userId = activeUsers.isNotEmpty ? activeUsers.first.id : '';
    String tenantId = ctrl.tenants.isNotEmpty ? ctrl.tenants.first.id : '';
    bool isDefault = false;

    showDialog<void>(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setState) => AlertDialog(
          title: const Text('Assign Tenant Membership'),
          content: SizedBox(
            width: 420,
            child: Column(
              mainAxisSize: MainAxisSize.min,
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
                  items: ctrl.tenants.map((t) => DropdownMenuItem(value: t.id, child: Text(t.name))).toList(),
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
              ],
            ),
          ),
          actions: [
            TextButton(onPressed: () => Navigator.of(ctx).pop(), child: const Text('Cancel')),
            FilledButton(
              onPressed: () {
                if (userId.isEmpty || tenantId.isEmpty) return;
                ctrl.addMembership(userId: userId, tenantId: tenantId, isDefault: isDefault);
                Navigator.of(ctx).pop();
              },
              child: const Text('Assign'),
            ),
          ],
        ),
      ),
    );
  }

  static void showEnrollMfa(BuildContext context, AuthController ctrl) {
    final activeUsers = ctrl.users.where((u) => u.status != 'deleted').toList();
    String userId = activeUsers.isNotEmpty ? activeUsers.first.id : '';
    String factorType = 'totp';
    final labelCtrl = TextEditingController(text: '1Password Authenticator');

    showDialog<void>(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setState) => AlertDialog(
          title: const Text('Enroll MFA Factor'),
          content: SizedBox(
            width: 420,
            child: Column(
              mainAxisSize: MainAxisSize.min,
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
              ],
            ),
          ),
          actions: [
            TextButton(onPressed: () => Navigator.of(ctx).pop(), child: const Text('Cancel')),
            FilledButton(
              onPressed: () {
                ctrl.enrollMfaFactor(userId: userId, factorType: factorType, label: labelCtrl.text.trim());
                Navigator.of(ctx).pop();
              },
              child: const Text('Enroll Factor'),
            ),
          ],
        ),
      ),
    );
  }

  static void showRotateEncryptionKey(BuildContext context, AuthController ctrl) {
    final idCtrl = TextEditingController(text: 'kms-2027-q1');
    final refCtrl = TextEditingController(text: 'kms:arn:aws:kms:us-west-2:auth-key-2027q1');
    showDialog<void>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Rotate Encryption Key'),
        content: SizedBox(
          width: 440,
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              TextField(controller: idCtrl, decoration: const InputDecoration(labelText: 'New key_id')),
              const SizedBox(height: 12),
              TextField(controller: refCtrl, decoration: const InputDecoration(labelText: 'KMS / Vault Reference')),
            ],
          ),
        ),
        actions: [
          TextButton(onPressed: () => Navigator.of(ctx).pop(), child: const Text('Cancel')),
          FilledButton(
            onPressed: () {
              if (idCtrl.text.trim().isEmpty) return;
              ctrl.rotateEncryptionKey(idCtrl.text.trim(), refCtrl.text.trim());
              Navigator.of(ctx).pop();
            },
            child: const Text('Rotate Key'),
          ),
        ],
      ),
    );
  }

  static void showGrantOperator(BuildContext context, AuthController ctrl) {
    final activeUsers = ctrl.users.where((u) => u.status == 'active').toList();
    String userId = activeUsers.isNotEmpty ? activeUsers.first.id : '';
    String roleCode = 'platform_tenant_operator';
    final reasonCtrl = TextEditingController(text: 'On-call tenant support');

    showDialog<void>(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setState) => AlertDialog(
          title: const Text('Grant Platform Operator Role'),
          content: SizedBox(
            width: 420,
            child: Column(
              mainAxisSize: MainAxisSize.min,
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
              ],
            ),
          ),
          actions: [
            TextButton(onPressed: () => Navigator.of(ctx).pop(), child: const Text('Cancel')),
            FilledButton(
              onPressed: () {
                ctrl.grantOperatorRole(userId: userId, roleCode: roleCode, reason: reasonCtrl.text.trim());
                Navigator.of(ctx).pop();
              },
              child: const Text('Grant Role'),
            ),
          ],
        ),
      ),
    );
  }
}
`);

  add('lib/widgets/adaptive_auth_shell.dart', 'Widgets', 'dart', 'Multi-color grouped adaptive shell: sidebar (desktop), rail (tablet), drawer + bottom nav (mobile)', `
import 'package:flutter/material.dart';
import '../platform/channel_info.dart';
import '../state/auth_controller.dart';
import '../theme/auth_theme.dart';

class AuthNavItem {
  const AuthNavItem(this.route, this.group, this.label, this.shortLabel, this.icon, this.color);
  final String route;
  final String group;
  final String label;
  final String shortLabel;
  final IconData icon;
  final Color color;
}

class AdaptiveAuthShell extends StatelessWidget {
  const AdaptiveAuthShell({
    super.key,
    required this.controller,
    required this.child,
  });

  final AuthController controller;
  final Widget child;

  static const List<AuthNavItem> items = [
    AuthNavItem('/overview', 'Identity Plane', 'Overview', 'Home', Icons.dashboard_rounded, AuthPalette.indigo),
    AuthNavItem('/applications', 'Identity Plane', 'Applications', 'Apps', Icons.apps_rounded, AuthPalette.sky),
    AuthNavItem('/tenants', 'Identity Plane', 'Tenants & Policy', 'Tenants', Icons.business_rounded, AuthPalette.teal),
    AuthNavItem('/domains', 'Identity Plane', 'Domains (DNS)', 'Domains', Icons.dns_rounded, AuthPalette.cyan),
    AuthNavItem('/sso', 'Identity Plane', 'SSO Connections', 'SSO', Icons.hub_rounded, AuthPalette.violet),
    AuthNavItem('/clients', 'OAuth & OIDC', 'OAuth Clients', 'Clients', Icons.vpn_key_rounded, AuthPalette.sky),
    AuthNavItem('/apis', 'OAuth & OIDC', 'Resource APIs', 'APIs', Icons.cloud_done_rounded, AuthPalette.teal),
    AuthNavItem('/oidc', 'OAuth & OIDC', 'OIDC Configuration', 'OIDC', Icons.tune_rounded, AuthPalette.indigo),
    AuthNavItem('/users', 'Users & Security', 'Users & Members', 'Users', Icons.group_rounded, AuthPalette.emerald),
    AuthNavItem('/mfa', 'Users & Security', 'Credentials & MFA', 'MFA', Icons.fingerprint_rounded, AuthPalette.violet),
    AuthNavItem('/signin', 'Users & Security', 'Sign-In & Sessions', 'Sessions', Icons.verified_user_rounded, AuthPalette.emerald),
    AuthNavItem('/operators', 'Users & Security', 'Operators & RBAC', 'Operators', Icons.admin_panel_settings_rounded, AuthPalette.amber),
    AuthNavItem('/keys', 'Users & Security', 'Keys & Encryption', 'Keys', Icons.enhanced_encryption_rounded, AuthPalette.rose),
    AuthNavItem('/workflows', 'Automation & Ops', 'Workflows Builder', 'Flows', Icons.account_tree_rounded, AuthPalette.violet),
    AuthNavItem('/events', 'Automation & Ops', 'Events & Schema', 'Logs', Icons.storage_rounded, AuthPalette.cyan),
  ];

  static const _groups = ['Identity Plane', 'OAuth & OIDC', 'Users & Security', 'Automation & Ops'];

  String? _countFor(String route) {
    switch (route) {
      case '/applications':
        return '\${controller.applications.length}';
      case '/tenants':
        return '\${controller.tenants.length}';
      case '/clients':
        return '\${controller.clients.length}';
      case '/users':
        return '\${controller.users.where((u) => u.status != "deleted").length}';
      case '/signin':
        return '\${controller.sessions.where((s) => !s.revoked).length}';
      case '/workflows':
        return '\${controller.workflows.length}';
      default:
        return null;
    }
  }

  @override
  Widget build(BuildContext context) {
    final width = MediaQuery.sizeOf(context).width;
    final isDesktop = width >= 1080;
    final isTablet = width >= 720 && width < 1080;
    final activeItem = items.firstWhere((e) => e.route == controller.activeRoute, orElse: () => items.first);
    final isDark = Theme.of(context).brightness == Brightness.dark;

    final navList = Column(
      children: [
        Padding(
          padding: const EdgeInsets.fromLTRB(16, 16, 16, 12),
          child: Row(
            children: [
              Container(
                width: 36,
                height: 36,
                decoration: BoxDecoration(
                  gradient: AuthPalette.heroIndigoViolet,
                  borderRadius: BorderRadius.circular(10),
                  boxShadow: [BoxShadow(color: AuthPalette.indigo.withValues(alpha: 0.3), blurRadius: 10, offset: const Offset(0, 4))],
                ),
                child: const Icon(Icons.shield_rounded, color: Colors.white, size: 20),
              ),
              const SizedBox(width: 11),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    const Text('Keyline Auth', style: TextStyle(fontSize: 15.5, fontWeight: FontWeight.w800, letterSpacing: -0.3)),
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
                      color: Theme.of(context).colorScheme.onSurfaceVariant.withValues(alpha: 0.75),
                    ),
                  ),
                ),
                ...items.where((it) => it.group == g).map((item) {
                  final selected = controller.activeRoute == item.route;
                  final count = _countFor(item.route);
                  return Padding(
                    padding: const EdgeInsets.only(bottom: 2.5),
                    child: InkWell(
                      borderRadius: BorderRadius.circular(9),
                      onTap: () {
                        controller.setRoute(item.route);
                        if (!isDesktop) Navigator.of(context).maybePop();
                      },
                      child: AnimatedContainer(
                        duration: const Duration(milliseconds: 150),
                        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 8.5),
                        decoration: BoxDecoration(
                          color: selected ? item.color.withValues(alpha: isDark ? 0.2 : 0.12) : Colors.transparent,
                          borderRadius: BorderRadius.circular(9),
                          border: Border.all(
                            color: selected ? item.color.withValues(alpha: 0.35) : Colors.transparent,
                          ),
                        ),
                        child: Row(
                          children: [
                            Icon(item.icon, size: 17.5, color: selected ? item.color : Theme.of(context).colorScheme.onSurfaceVariant),
                            const SizedBox(width: 10),
                            Expanded(
                              child: Text(
                                item.label,
                                overflow: TextOverflow.ellipsis,
                                style: TextStyle(
                                  fontSize: 12.8,
                                  fontWeight: selected ? FontWeight.w700 : FontWeight.w500,
                                  color: selected ? (isDark ? Colors.white : item.color) : Theme.of(context).colorScheme.onSurface,
                                ),
                              ),
                            ),
                            if (count != null)
                              Container(
                                padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 1.5),
                                decoration: BoxDecoration(
                                  color: selected ? item.color.withValues(alpha: 0.22) : Theme.of(context).dividerColor.withValues(alpha: 0.5),
                                  borderRadius: BorderRadius.circular(8),
                                ),
                                child: Text(
                                  count,
                                  style: TextStyle(
                                    fontSize: 10.5,
                                    fontWeight: FontWeight.w700,
                                    color: selected ? item.color : Theme.of(context).colorScheme.onSurfaceVariant,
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
          child: SizedBox(
            width: double.infinity,
            child: OutlinedButton.icon(
              onPressed: () {
                controller.resetDemo();
                ScaffoldMessenger.of(context).showSnackBar(
                  const SnackBar(content: Text('Auth server demo data restored.')),
                );
              },
              icon: const Icon(Icons.restore_rounded, size: 16),
              label: const Text('Reset Demo Data', style: TextStyle(fontSize: 12)),
            ),
          ),
        ),
      ],
    );

    const mobileRoutes = ['/overview', '/clients', '/users', '/workflows', '/keys'];
    final mobileIdx = mobileRoutes.indexOf(controller.activeRoute);

    return Scaffold(
      appBar: AppBar(
        titleSpacing: isDesktop ? 20 : 4,
        title: Row(
          children: [
            Flexible(
              child: DropdownButtonHideUnderline(
                child: DropdownButton<String>(
                  value: controller.activeAppId,
                  isDense: true,
                  items: controller.applications
                      .map((a) => DropdownMenuItem(
                            value: a.id,
                            child: Text('\${a.name} · \${a.kind.name}', overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 13.5, fontWeight: FontWeight.w600)),
                          ))
                      .toList(),
                  onChanged: (v) {
                    if (v != null) controller.setActiveApp(v);
                  },
                ),
              ),
            ),
            if (isDesktop) ...[
              const SizedBox(width: 14),
              Container(width: 1, height: 18, color: Theme.of(context).dividerColor),
              const SizedBox(width: 14),
              Icon(activeItem.icon, size: 16, color: activeItem.color),
              const SizedBox(width: 6),
              Text(activeItem.label, style: TextStyle(fontSize: 13.5, fontWeight: FontWeight.w700, color: activeItem.color)),
            ],
          ],
        ),
        actions: [
          if (isDesktop)
            Padding(
              padding: const EdgeInsets.only(right: 6),
              child: OutlinedButton.icon(
                onPressed: () => controller.setRoute('/workflows'),
                icon: const Icon(Icons.account_tree_rounded, size: 15, color: AuthPalette.violet),
                label: const Text('Workflows', style: TextStyle(fontSize: 12)),
              ),
            ),
          IconButton(
            tooltip: 'Toggle light / dark theme',
            icon: Icon(controller.themeMode == ThemeMode.dark ? Icons.light_mode_rounded : Icons.dark_mode_rounded),
            onPressed: controller.toggleTheme,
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
              selectedIndex: items.indexWhere((e) => e.route == controller.activeRoute).clamp(0, 5).toInt(),
              onDestinationSelected: (i) => controller.setRoute(items[i].route),
              labelType: NavigationRailLabelType.all,
              destinations: items.take(6).map((e) => NavigationRailDestination(icon: Icon(e.icon, color: e.color), label: Text(e.shortLabel))).toList(),
            ),
          Expanded(child: child),
        ],
      ),
      bottomNavigationBar: (!isDesktop && !isTablet)
          ? NavigationBar(
              selectedIndex: mobileIdx >= 0 ? mobileIdx : 0,
              onDestinationSelected: (i) => controller.setRoute(mobileRoutes[i]),
              destinations: mobileRoutes.map((r) {
                final it = items.firstWhere((e) => e.route == r);
                return NavigationDestination(icon: Icon(it.icon, color: it.color), label: it.shortLabel);
              }).toList(),
            )
          : null,
    );
  }
}
`);
}
