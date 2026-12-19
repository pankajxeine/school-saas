import 'package:flutter/material.dart';
import '../models/school_models.dart';
import '../platform/channel_info.dart';
import '../routing/app_router.dart';
import '../state/school_controller.dart';

class AdaptiveSchoolShell extends StatelessWidget {
  const AdaptiveSchoolShell({
    super.key,
    required this.controller,
    required this.child,
  });

  final SchoolController controller;
  final Widget child;

  @override
  Widget build(BuildContext context) {
    final width = MediaQuery.sizeOf(context).width;
    final isDesktop = width >= 1024;
    final isTablet = width >= 720 && width < 1024;

    final drawerContent = ListView(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 14),
      children: [
        Padding(
          padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text('CampusGrid', style: Theme.of(context).textTheme.titleMedium?.copyWith(fontWeight: FontWeight.w700)),
              Text(ChannelInfo.label, style: Theme.of(context).textTheme.bodySmall),
            ],
          ),
        ),
        const Divider(),
        for (final entry in AppRouter.entries)
          ListTile(
            dense: true,
            leading: Icon(entry.icon, size: 18),
            title: Text(entry.label, style: const TextStyle(fontSize: 13)),
            selected: controller.activeRoute == entry.route,
            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(6)),
            onTap: () {
              controller.navigate(entry.route);
              if (!isDesktop) Navigator.of(context).maybePop();
            },
          ),
      ],
    );

    final topBar = AppBar(
      titleSpacing: 8,
      title: Row(
        children: [
          DropdownButtonHideUnderline(
            child: DropdownButton<String>(
              value: controller.activeCampusId,
              items: controller.campuses
                  .map((c) => DropdownMenuItem<String>(value: c.id, child: Text('${c.name} (${c.code})')))
                  .toList(),
              onChanged: (v) {
                if (v != null) controller.setCampus(v);
              },
            ),
          ),
          if (isDesktop) ...[
            const SizedBox(width: 12),
            SegmentedButton<UserPersona>(
              segments: const [
                ButtonSegment(value: UserPersona.staff, label: Text('Staff')),
                ButtonSegment(value: UserPersona.teacher, label: Text('Teacher')),
                ButtonSegment(value: UserPersona.parent, label: Text('Parent')),
                ButtonSegment(value: UserPersona.student, label: Text('Student')),
              ],
              selected: {controller.activePersona},
              onSelectionChanged: (s) => controller.setPersona(s.first),
            ),
          ],
        ],
      ),
      actions: [
        IconButton(
          tooltip: 'Toggle theme',
          icon: Icon(controller.themeMode == ThemeMode.dark ? Icons.light_mode_outlined : Icons.dark_mode_outlined),
          onPressed: controller.toggleTheme,
        ),
        const SizedBox(width: 8),
      ],
    );

    return Scaffold(
      appBar: topBar,
      drawer: isDesktop ? null : Drawer(child: SafeArea(child: drawerContent)),
      body: Row(
        children: [
          if (isDesktop)
            SizedBox(
              width: 244,
              child: Material(
                color: Theme.of(context).colorScheme.surface,
                child: Container(
                  decoration: BoxDecoration(
                    border: Border(right: BorderSide(color: Theme.of(context).dividerColor)),
                  ),
                  child: drawerContent,
                ),
              ),
            )
          else if (isTablet)
            NavigationRail(
              selectedIndex: AppRouter.entries.indexWhere((e) => e.route == controller.activeRoute).clamp(0, 4),
              onDestinationSelected: (idx) => controller.navigate(AppRouter.entries[idx].route),
              labelType: NavigationRailLabelType.selected,
              destinations: AppRouter.entries
                  .take(5)
                  .map((e) => NavigationRailDestination(icon: Icon(e.icon), label: Text(e.label)))
                  .toList(),
            ),
          Expanded(
            child: SingleChildScrollView(
              padding: const EdgeInsets.all(20),
              child: child,
            ),
          ),
        ],
      ),
      bottomNavigationBar: (isDesktop || isTablet)
          ? null
          : NavigationBar(
              selectedIndex: AppRouter.entries.indexWhere((e) => e.route == controller.activeRoute).clamp(0, 4),
              onDestinationSelected: (idx) => controller.navigate(AppRouter.entries[idx].route),
              destinations: AppRouter.entries
                  .take(5)
                  .map((e) => NavigationDestination(icon: Icon(e.icon), label: e.label))
                  .toList(),
            ),
    );
  }
}
