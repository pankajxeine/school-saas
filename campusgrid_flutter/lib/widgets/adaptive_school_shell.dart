import 'package:flutter/material.dart';
import '../models/school_models.dart';
import '../platform/channel_info.dart';
import '../routing/app_router.dart';
import '../state/school_controller.dart';
import 'action_dialogs.dart';

class AdaptiveSchoolShell extends StatelessWidget {
  const AdaptiveSchoolShell({
    super.key,
    required this.controller,
    required this.currentRoute,
    required this.onSelectRoute,
    required this.body,
    this.onSignOut,
  });

  final SchoolController controller;
  final String currentRoute;
  final ValueChanged<String> onSelectRoute;
  final Widget body;
  final VoidCallback? onSignOut;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final width = MediaQuery.sizeOf(context).width;
    final isDesktop = width >= 1040;
    final isTablet = width >= 720 && width < 1040;
    final visibleRoutes = AppRouter.routesForPersona(controller.activePersona.name);
    final current = AppRouter.byPath(currentRoute);

    final topActions = <Widget>[
      IconButton(
        tooltip: 'Quick Search',
        icon: const Icon(Icons.search),
        onPressed: () => ActionDialogs.showQuickSearchDialog(context, controller, onSelectRoute),
      ),
      Stack(
        alignment: Alignment.center,
        children: [
          IconButton(
            tooltip: 'Notifications',
            icon: const Icon(Icons.notifications_outlined),
            onPressed: () => ActionDialogs.showNotificationsDialog(context, controller, onSelectRoute),
          ),
          if (controller.unreadNotificationCount > 0)
            Positioned(
              right: 8,
              top: 8,
              child: Container(
                padding: const EdgeInsets.symmetric(horizontal: 5, vertical: 1),
                decoration: BoxDecoration(
                  color: const Color(0xFFB4232C),
                  borderRadius: BorderRadius.circular(10),
                ),
                child: Text(
                  '${controller.unreadNotificationCount}',
                  style: const TextStyle(color: Colors.white, fontSize: 10, fontWeight: FontWeight.w700),
                ),
              ),
            ),
        ],
      ),
      if (width >= 600) ...[
        const SizedBox(width: 4),
        _campusDropdown(context, theme),
        const SizedBox(width: 8),
        _personaDropdown(context, theme),
      ],
      IconButton(
        tooltip: 'Toggle Theme',
        icon: Icon(controller.themeMode == ThemeMode.dark ? Icons.light_mode_outlined : Icons.dark_mode_outlined),
        onPressed: controller.toggleTheme,
      ),
      if (onSignOut != null)
        IconButton(
          tooltip: 'Sign Out',
          icon: const Icon(Icons.logout_rounded, size: 19),
          onPressed: onSignOut,
        ),
      const SizedBox(width: 6),
    ];

    if (isDesktop) {
      return Scaffold(
        body: Row(
          children: [
            Container(
              width: 248,
              decoration: BoxDecoration(
                color: theme.colorScheme.surface,
                border: Border(right: BorderSide(color: theme.dividerColor)),
              ),
              child: Column(
                children: [
                  _brandHeader(theme),
                  const Divider(height: 1),
                  Expanded(child: _groupedNavList(context, visibleRoutes)),
                  const Divider(height: 1),
                  _personaFooter(theme),
                ],
              ),
            ),
            Expanded(
              child: Column(
                children: [
                  Container(
                    height: 60,
                    padding: const EdgeInsets.symmetric(horizontal: 20),
                    decoration: BoxDecoration(
                      color: theme.colorScheme.surface,
                      border: Border(bottom: BorderSide(color: theme.dividerColor)),
                    ),
                    child: Row(
                      children: [
                        Expanded(
                          child: Column(
                            mainAxisAlignment: MainAxisAlignment.center,
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                current.title,
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: theme.textTheme.titleMedium?.copyWith(fontWeight: FontWeight.w700),
                              ),
                              Text(
                                '${controller.activeCampus.name} · ${controller.activeCampus.academicYear} · ${ChannelInfo.label}',
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: theme.textTheme.bodySmall?.copyWith(
                                  fontSize: 11,
                                  color: theme.colorScheme.onSurface.withValues(alpha: 0.6),
                                ),
                              ),
                            ],
                          ),
                        ),
                        ...topActions,
                      ],
                    ),
                  ),
                  Expanded(child: body),
                ],
              ),
            ),
          ],
        ),
      );
    }

    if (isTablet) {
      final railItems = visibleRoutes.take(8).toList();
      final selIdx = railItems.indexWhere((r) => r.path == currentRoute);
      return Scaffold(
        appBar: AppBar(
          title: Text(current.title, style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 16)),
          actions: topActions,
          bottom: PreferredSize(
            preferredSize: const Size.fromHeight(1),
            child: Divider(height: 1, color: theme.dividerColor),
          ),
        ),
        drawer: Drawer(
          child: SafeArea(
            child: Column(
              children: [
                _brandHeader(theme),
                const Divider(height: 1),
                Expanded(child: _groupedNavList(context, visibleRoutes, closeDrawer: true)),
                const Divider(height: 1),
                _personaFooter(theme),
              ],
            ),
          ),
        ),
        body: Row(
          children: [
            NavigationRail(
              selectedIndex: selIdx >= 0 ? selIdx : 0,
              labelType: NavigationRailLabelType.all,
              onDestinationSelected: (idx) => onSelectRoute(railItems[idx].path),
              destinations: railItems
                  .map(
                    (r) => NavigationRailDestination(
                      icon: Icon(r.icon),
                      label: Text(r.shortLabel, style: const TextStyle(fontSize: 11)),
                    ),
                  )
                  .toList(),
            ),
            const VerticalDivider(width: 1),
            Expanded(child: body),
          ],
        ),
      );
    }

    final mobileTabs = <SchoolRouteMeta>[
      AppRouter.byPath('/dashboard'),
      AppRouter.byPath(visibleRoutes.any((r) => r.path == '/students') ? '/students' : '/timetable'),
      AppRouter.byPath('/attendance'),
      AppRouter.byPath(visibleRoutes.any((r) => r.path == '/finance') ? '/finance' : '/exams'),
      AppRouter.byPath('/canteen'),
    ];
    final tabIdx = mobileTabs.indexWhere((r) => r.path == currentRoute);

    return Scaffold(
      appBar: AppBar(
        title: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(current.title, style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 16)),
            Text(
              '${controller.activeCampus.code} · ${controller.activePersonaLabel}',
              style: theme.textTheme.labelSmall?.copyWith(
                color: theme.colorScheme.onSurface.withValues(alpha: 0.62),
              ),
            ),
          ],
        ),
        actions: topActions,
        bottom: PreferredSize(
          preferredSize: const Size.fromHeight(1),
          child: Divider(height: 1, color: theme.dividerColor),
        ),
      ),
      drawer: Drawer(
        child: SafeArea(
          child: Column(
            children: [
              _brandHeader(theme),
              Padding(
                padding: const EdgeInsets.fromLTRB(14, 8, 14, 10),
                child: Column(
                  children: [
                    _campusDropdown(context, theme, fullWidth: true),
                    const SizedBox(height: 8),
                    _personaDropdown(context, theme, fullWidth: true),
                  ],
                ),
              ),
              const Divider(height: 1),
              Expanded(child: _groupedNavList(context, visibleRoutes, closeDrawer: true)),
              const Divider(height: 1),
              _personaFooter(theme),
            ],
          ),
        ),
      ),
      body: body,
      bottomNavigationBar: NavigationBar(
        selectedIndex: tabIdx >= 0 ? tabIdx : 0,
        onDestinationSelected: (idx) => onSelectRoute(mobileTabs[idx].path),
        destinations: mobileTabs
            .map(
              (r) => NavigationDestination(
                icon: Icon(r.icon),
                label: r.shortLabel,
              ),
            )
            .toList(),
      ),
    );
  }

  Widget _brandHeader(ThemeData theme) {
    return Container(
      height: 60,
      padding: const EdgeInsets.symmetric(horizontal: 16),
      alignment: Alignment.centerLeft,
      child: Row(
        children: [
          Container(
            width: 30,
            height: 30,
            decoration: BoxDecoration(
              color: theme.colorScheme.primary,
              borderRadius: BorderRadius.circular(6),
            ),
            child: const Icon(Icons.school_rounded, color: Colors.white, size: 18),
          ),
          const SizedBox(width: 10),
          Expanded(
            child: Column(
              mainAxisAlignment: MainAxisAlignment.center,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  'CampusGrid',
                  style: theme.textTheme.titleSmall?.copyWith(fontWeight: FontWeight.w800),
                ),
                Text(
                  'School SaaS · ${controller.activeCampus.type.toUpperCase()}',
                  style: theme.textTheme.labelSmall?.copyWith(
                    fontSize: 10,
                    color: theme.colorScheme.onSurface.withValues(alpha: 0.6),
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _groupedNavList(
    BuildContext context,
    List<SchoolRouteMeta> visibleRoutes, {
    bool closeDrawer = false,
  }) {
    final theme = Theme.of(context);
    final groups = AppRouter.groupOrder;

    return ListView(
      padding: const EdgeInsets.symmetric(vertical: 8, horizontal: 10),
      children: [
        for (final grp in groups) ...[
          if (visibleRoutes.any((r) => r.group == grp)) ...[
            Padding(
              padding: const EdgeInsets.fromLTRB(10, 12, 10, 4),
              child: Text(
                grp.toUpperCase(),
                style: theme.textTheme.labelSmall?.copyWith(
                  fontSize: 10,
                  fontWeight: FontWeight.w700,
                  letterSpacing: 0.7,
                  color: theme.colorScheme.onSurface.withValues(alpha: 0.5),
                ),
              ),
            ),
            ...visibleRoutes.where((r) => r.group == grp).map((r) {
              final selected = r.path == currentRoute;
              final badge = r.path == '/schema'
                  ? '${controller.totalTables}'
                  : (r.badge != null ? r.badge! : null);
              return Padding(
                padding: const EdgeInsets.only(bottom: 2),
                child: ListTile(
                  dense: true,
                  visualDensity: const VisualDensity(vertical: -2),
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(6)),
                  selected: selected,
                  selectedTileColor: theme.colorScheme.primary.withValues(alpha: 0.1),
                  leading: Icon(
                    r.icon,
                    size: 18,
                    color: selected
                        ? theme.colorScheme.primary
                        : theme.colorScheme.onSurface.withValues(alpha: 0.68),
                  ),
                  title: Text(
                    r.title,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: TextStyle(
                      fontSize: 13,
                      fontWeight: selected ? FontWeight.w700 : FontWeight.w500,
                      color: selected ? theme.colorScheme.primary : theme.colorScheme.onSurface,
                    ),
                  ),
                  trailing: badge != null
                      ? Text(
                          badge,
                          style: theme.textTheme.labelSmall?.copyWith(
                            fontFeatures: const [FontFeature.tabularFigures()],
                            color: theme.colorScheme.onSurface.withValues(alpha: 0.55),
                          ),
                        )
                      : null,
                  onTap: () {
                    if (closeDrawer) Navigator.of(context).pop();
                    onSelectRoute(r.path);
                  },
                ),
              );
            }),
          ],
        ],
      ],
    );
  }

  Widget _campusDropdown(BuildContext context, ThemeData theme, {bool fullWidth = false}) {
    return Container(
      width: fullWidth ? double.infinity : null,
      padding: const EdgeInsets.symmetric(horizontal: 10),
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(6),
        border: Border.all(color: theme.dividerColor),
      ),
      child: DropdownButtonHideUnderline(
        child: DropdownButton<String>(
          value: controller.activeCampusId,
          isDense: true,
          isExpanded: fullWidth,
          icon: const Icon(Icons.unfold_more, size: 16),
          style: theme.textTheme.bodySmall?.copyWith(fontWeight: FontWeight.w600),
          items: controller.campuses
              .map(
                (c) => DropdownMenuItem(
                  value: c.id,
                  child: Text('${c.code} · ${c.name}', overflow: TextOverflow.ellipsis),
                ),
              )
              .toList(),
          onChanged: (v) {
            if (v != null) controller.setCampus(v);
          },
        ),
      ),
    );
  }

  Widget _personaDropdown(BuildContext context, ThemeData theme, {bool fullWidth = false}) {
    return Container(
      width: fullWidth ? double.infinity : null,
      padding: const EdgeInsets.symmetric(horizontal: 10),
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(6),
        border: Border.all(color: theme.dividerColor),
      ),
      child: DropdownButtonHideUnderline(
        child: DropdownButton<CampusPersona>(
          value: controller.activePersona,
          isDense: true,
          isExpanded: fullWidth,
          icon: const Icon(Icons.unfold_more, size: 16),
          style: theme.textTheme.bodySmall?.copyWith(fontWeight: FontWeight.w600),
          items: const [
            DropdownMenuItem(value: CampusPersona.staff, child: Text('Role: Staff / Admin')),
            DropdownMenuItem(value: CampusPersona.teacher, child: Text('Role: Teacher')),
            DropdownMenuItem(value: CampusPersona.parent, child: Text('Role: Parent / Guardian')),
            DropdownMenuItem(value: CampusPersona.student, child: Text('Role: Student')),
          ],
          onChanged: (v) {
            if (v != null) controller.setPersona(v);
          },
        ),
      ),
    );
  }

  Widget _personaFooter(ThemeData theme) {
    final p = controller.currentPersonaProfile;
    return Padding(
      padding: const EdgeInsets.all(12),
      child: Row(
        children: [
          CircleAvatar(
            radius: 16,
            backgroundColor: theme.colorScheme.primary.withValues(alpha: 0.14),
            child: Text(
              p.name.isNotEmpty ? p.name[0] : 'U',
              style: TextStyle(color: theme.colorScheme.primary, fontWeight: FontWeight.w700, fontSize: 13),
            ),
          ),
          const SizedBox(width: 10),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  p.name,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: theme.textTheme.bodySmall?.copyWith(fontWeight: FontWeight.w700),
                ),
                Text(
                  p.title,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: theme.textTheme.labelSmall?.copyWith(
                    fontSize: 11,
                    color: theme.colorScheme.onSurface.withValues(alpha: 0.6),
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}
