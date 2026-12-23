import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:go_router/go_router.dart';
import 'package:provider/provider.dart';

import '../state/workspace_controller.dart';
import 'workspace_top_bar.dart';

class NavDestinationItem {
  const NavDestinationItem(this.path, this.label, this.icon, this.group);
  final String path;
  final String label;
  final IconData icon;
  final String group;
}

const List<NavDestinationItem> kNavDestinations = [
  NavDestinationItem('/overview', 'Overview', Icons.grid_view_rounded, 'Workspace'),
  NavDestinationItem('/analytics', 'Analytics', Icons.bar_chart_rounded, 'Workspace'),
  NavDestinationItem('/tenants', 'Organizations', Icons.business_rounded, 'Workspace'),
  NavDestinationItem('/applications', 'Applications', Icons.apps_rounded, 'Workspace'),
  NavDestinationItem('/billing', 'Billing', Icons.credit_card_rounded, 'Workspace'),
  NavDestinationItem('/flags', 'Feature Flags', Icons.flag_rounded, 'Delivery'),
  NavDestinationItem('/developers', 'API & Webhooks', Icons.code_rounded, 'Delivery'),
  NavDestinationItem('/integrations', 'Integrations', Icons.extension_rounded, 'Delivery'),
  NavDestinationItem('/users', 'All Users', Icons.people_alt_rounded, 'Governance'),
  NavDestinationItem('/rbac', 'Users & Access', Icons.group_rounded, 'Governance'),
  NavDestinationItem('/audit', 'Audit Log', Icons.shield_outlined, 'Governance'),
  NavDestinationItem('/alerts', 'Alerts & Rules', Icons.notifications_outlined, 'Governance'),
  NavDestinationItem('/settings', 'Settings', Icons.settings_outlined, 'System'),
];

class AdaptiveShell extends StatefulWidget {
  const AdaptiveShell({super.key, required this.location, required this.child});

  final String location;
  final Widget child;

  @override
  State<AdaptiveShell> createState() => _AdaptiveShellState();
}

class _AdaptiveShellState extends State<AdaptiveShell> {
  @override
  void initState() {
    super.initState();
    _trackRoute();
  }

  @override
  void didUpdateWidget(covariant AdaptiveShell oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.location != widget.location) _trackRoute();
  }

  void _trackRoute() {
    final path = widget.location;
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (!mounted) return;
      context.read<WorkspaceController>().recordRoute(path);
    });
  }

  @override
  Widget build(BuildContext context) {
    final ctrl = context.watch<WorkspaceController>();
    final width = MediaQuery.sizeOf(context).width;
    final isDesktop = width >= 1080;
    final isTablet = width >= 720 && width < 1080;
    final rawIdx = kNavDestinations.indexWhere((d) => d.path == widget.location);
    final selectedIdx = rawIdx < 0 ? 0 : rawIdx;

    final pageColumn = Column(
      children: [
        WorkspaceTopBar(location: widget.location, compact: !isDesktop && !isTablet),
        const Divider(height: 1),
        Expanded(
          child: Shortcuts(
            shortcuts: const {
              SingleActivator(LogicalKeyboardKey.backslash, control: true): VoidCallbackIntent(_noop),
            },
            child: widget.child,
          ),
        ),
      ],
    );

    if (isDesktop && !ctrl.sidebarCollapsed) {
      return Scaffold(
        body: Row(
          children: [
            SizedBox(
              width: 268,
              child: _WorkspaceDrawer(selectedIdx: selectedIdx),
            ),
            const VerticalDivider(width: 1),
            Expanded(child: SafeArea(left: false, child: pageColumn)),
          ],
        ),
      );
    }

    if (isDesktop || isTablet) {
      return Scaffold(
        body: Row(
          children: [
            NavigationRail(
              selectedIndex: selectedIdx > 5 ? 0 : selectedIdx,
              onDestinationSelected: (i) => context.go(kNavDestinations[i].path),
              labelType: NavigationRailLabelType.none,
              leading: IconButton(
                tooltip: ctrl.sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar',
                onPressed: ctrl.toggleRail,
                icon: const Icon(Icons.menu_open_rounded),
              ),
              destinations: [
                for (final d in kNavDestinations.take(6))
                  NavigationRailDestination(icon: Icon(d.icon), label: Text(d.label)),
              ],
            ),
            const VerticalDivider(width: 1),
            Expanded(child: SafeArea(left: false, child: pageColumn)),
          ],
        ),
      );
    }

    const mobilePaths = ['/overview', '/applications', '/users', '/tenants', '/settings'];
    final rawMob = mobilePaths.indexOf(widget.location);
    final mobIdx = rawMob < 0 ? 0 : rawMob;
    return Scaffold(
      appBar: AppBar(
        title: Text(kNavDestinations[selectedIdx].label),
        actions: [
          IconButton(
            tooltip: 'Toggle theme',
            onPressed: ctrl.toggleTheme,
            icon: Icon(ctrl.themeMode == ThemeMode.dark ? Icons.light_mode_outlined : Icons.dark_mode_outlined),
          ),
          IconButton(
            tooltip: 'Sign out',
            onPressed: ctrl.signOut,
            icon: const Icon(Icons.logout_rounded, size: 19),
          ),
        ],
      ),
      drawer: Drawer(child: _WorkspaceDrawer(selectedIdx: selectedIdx)),
      body: SafeArea(child: pageColumn),
      bottomNavigationBar: NavigationBar(
        selectedIndex: mobIdx,
        onDestinationSelected: (i) => context.go(mobilePaths[i]),
        destinations: const [
          NavigationDestination(icon: Icon(Icons.grid_view_rounded), label: 'Overview'),
          NavigationDestination(icon: Icon(Icons.apps_rounded), label: 'Apps'),
          NavigationDestination(icon: Icon(Icons.people_alt_rounded), label: 'Users'),
          NavigationDestination(icon: Icon(Icons.business_rounded), label: 'Orgs'),
          NavigationDestination(icon: Icon(Icons.settings_outlined), label: 'Settings'),
        ],
      ),
    );
  }

  static void _noop() {}
}

class _WorkspaceDrawer extends StatelessWidget {
  const _WorkspaceDrawer({required this.selectedIdx});
  final int selectedIdx;

  @override
  Widget build(BuildContext context) {
    final ctrl = context.watch<WorkspaceController>();
    final scheme = Theme.of(context).colorScheme;
    return NavigationDrawer(
      selectedIndex: selectedIdx,
      onDestinationSelected: (i) {
        Navigator.of(context).maybePop();
        context.go(kNavDestinations[i].path);
      },
      children: [
        Padding(
          padding: const EdgeInsets.fromLTRB(20, 20, 12, 12),
          child: Row(
            children: [
              Container(
                width: 30,
                height: 30,
                decoration: BoxDecoration(
                  color: scheme.primaryContainer,
                  borderRadius: BorderRadius.circular(9),
                ),
                child: Icon(Icons.flutter_dash, size: 18, color: scheme.primary),
              ),
              const SizedBox(width: 10),
              const Expanded(child: Text('Workspace', style: TextStyle(fontSize: 16, fontWeight: FontWeight.w700))),
              IconButton(
                tooltip: 'Collapse rail',
                onPressed: ctrl.toggleRail,
                icon: const Icon(Icons.dock_rounded, size: 19),
              ),
            ],
          ),
        ),
        for (final dest in kNavDestinations)
          NavigationDrawerDestination(icon: Icon(dest.icon, size: 20), label: Text(dest.label)),
      ],
    );
  }
}
