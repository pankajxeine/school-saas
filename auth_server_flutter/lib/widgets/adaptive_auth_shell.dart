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
        return '${controller.applications.length}';
      case '/tenants':
        return '${controller.tenants.length}';
      case '/clients':
        return '${controller.clients.length}';
      case '/users':
        return '${controller.users.where((u) => u.status != "deleted").length}';
      case '/signin':
        return '${controller.sessions.where((s) => !s.revoked).length}';
      case '/workflows':
        return '${controller.workflows.length}';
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
                            child: Text('${a.name} · ${a.kind.name}', overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 13.5, fontWeight: FontWeight.w600)),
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
