import 'package:flutter/material.dart';
import '../platform/channel_info.dart';
import '../state/auth_controller.dart';

class AuthNavItem {
  const AuthNavItem(this.route, this.label, this.icon);
  final String route;
  final String label;
  final IconData icon;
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
    AuthNavItem('/overview', 'Overview', Icons.dashboard_outlined),
    AuthNavItem('/applications', 'Applications', Icons.apps_outlined),
    AuthNavItem('/tenants', 'Tenants', Icons.business_outlined),
    AuthNavItem('/domains', 'Domains', Icons.dns_outlined),
    AuthNavItem('/sso', 'SSO Connections', Icons.login_outlined),
    AuthNavItem('/clients', 'OAuth Clients', Icons.vpn_key_outlined),
    AuthNavItem('/apis', 'Resource APIs', Icons.dns_rounded),
    AuthNavItem('/users', 'Users & Members', Icons.group_outlined),
    AuthNavItem('/signin', 'Sign-In & Sessions', Icons.verified_user_outlined),
    AuthNavItem('/operators', 'Operators', Icons.admin_panel_settings_outlined),
    AuthNavItem('/keys', 'Keys & Crypto', Icons.enhanced_encryption_outlined),
    AuthNavItem('/events', 'Events & Schema', Icons.storage_outlined),
  ];

  @override
  Widget build(BuildContext context) {
    final width = MediaQuery.sizeOf(context).width;
    final isDesktop = width >= 1024;
    final navList = ListView(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 14),
      children: [
        Padding(
          padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text('Keyline Auth', style: Theme.of(context).textTheme.titleMedium?.copyWith(fontWeight: FontWeight.w700)),
              Text(ChannelInfo.label, style: Theme.of(context).textTheme.bodySmall),
            ],
          ),
        ),
        const Divider(),
        for (final item in items)
          ListTile(
            dense: true,
            leading: Icon(item.icon, size: 18),
            title: Text(item.label, style: const TextStyle(fontSize: 13)),
            selected: controller.activeRoute == item.route,
            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(6)),
            onTap: () {
              controller.setRoute(item.route);
              if (!isDesktop) Navigator.of(context).maybePop();
            },
          ),
      ],
    );

    return Scaffold(
      appBar: AppBar(
        title: DropdownButtonHideUnderline(
          child: DropdownButton<String>(
            value: controller.activeAppId,
            items: controller.applications
                .map((a) => DropdownMenuItem(value: a.id, child: Text('${a.name} (${a.kind.name})')))
                .toList(),
            onChanged: (v) {
              if (v != null) controller.setActiveApp(v);
            },
          ),
        ),
        actions: [
          IconButton(
            tooltip: 'Toggle theme',
            icon: Icon(controller.themeMode == ThemeMode.dark ? Icons.light_mode_outlined : Icons.dark_mode_outlined),
            onPressed: controller.toggleTheme,
          ),
        ],
      ),
      drawer: isDesktop ? null : Drawer(child: SafeArea(child: navList)),
      body: Row(
        children: [
          if (isDesktop)
            SizedBox(
              width: 244,
              child: Material(
                color: Theme.of(context).colorScheme.surface,
                child: Container(
                  decoration: BoxDecoration(border: Border(right: BorderSide(color: Theme.of(context).dividerColor))),
                  child: navList,
                ),
              ),
            ),
          Expanded(
            child: SingleChildScrollView(
              padding: const EdgeInsets.all(20),
              child: child,
            ),
          ),
        ],
      ),
      bottomNavigationBar: isDesktop
          ? null
          : NavigationBar(
              selectedIndex: items.indexWhere((e) => e.route == controller.activeRoute).clamp(0, 4),
              onDestinationSelected: (i) => controller.setRoute(items[i].route),
              destinations: items.take(5).map((e) => NavigationDestination(icon: Icon(e.icon), label: e.label)).toList(),
            ),
    );
  }
}
