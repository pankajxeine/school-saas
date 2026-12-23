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
        return '${st.applications.length}';
      case '/tenants':
        return '${st.tenants.length}';
      case '/clients':
        return '${st.clients.length}';
      case '/users':
        return '${st.users.where((u) => u.status != "deleted").length}';
      case '/signin':
        return '${st.sessions.where((s) => !s.revoked).length}';
      case '/workflows':
        return '${st.workflows.length}';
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
                        '${state.signedInUser!} · ${state.signedInRole ?? "Admin"}',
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
                                child: Text('${a.name} · ${a.kind.name}', overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 13.5, fontWeight: FontWeight.w600)),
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
