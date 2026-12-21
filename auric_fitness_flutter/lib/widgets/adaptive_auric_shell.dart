import 'package:flutter/material.dart';
import '../state/fitness_controller.dart';
import '../theme/auric_theme.dart';

class AdaptiveAuricShell extends StatelessWidget {
  const AdaptiveAuricShell({
    super.key,
    required this.controller,
    required this.child,
  });

  final FitnessController controller;
  final Widget child;

  static const _destinations = [
    (label: 'Overview', icon: Icons.dashboard_outlined),
    (label: 'Trainers', icon: Icons.person_outline),
    (label: 'Trainees', icon: Icons.groups_outlined),
    (label: 'Training', icon: Icons.fitness_center),
    (label: 'Track', icon: Icons.calendar_today_outlined),
    (label: 'Goals', icon: Icons.track_changes),
    (label: 'Nutrition', icon: Icons.local_fire_department_outlined),
    (label: 'Health', icon: Icons.favorite_outline),
  ];

  @override
  Widget build(BuildContext context) {
    final isWide = MediaQuery.of(context).size.width >= 820;
    if (isWide) {
      return Scaffold(
        body: Row(
          children: [
            NavigationRail(
              backgroundColor: AuricColors.sidebar,
              selectedIndex: controller.activeIndex,
              onDestinationSelected: controller.setTab,
              labelType: NavigationRailLabelType.all,
              selectedIconTheme: const IconThemeData(color: AuricColors.gold),
              selectedLabelTextStyle: const TextStyle(color: AuricColors.goldInk, fontWeight: FontWeight.w600),
              destinations: _destinations
                  .map((d) => NavigationRailDestination(icon: Icon(d.icon), label: Text(d.label)))
                  .toList(),
            ),
            const VerticalDivider(width: 1, color: AuricColors.border),
            Expanded(child: SafeArea(child: child)),
          ],
        ),
      );
    }

    return Scaffold(
      appBar: AppBar(
        backgroundColor: AuricColors.sidebar,
        title: const Text('AURIC ATHLETICS', style: TextStyle(fontWeight: FontWeight.w700, letterSpacing: 1.2)),
      ),
      body: SafeArea(child: child),
      bottomNavigationBar: NavigationBar(
        backgroundColor: AuricColors.sidebar,
        selectedIndex: controller.activeIndex > 4 ? 0 : controller.activeIndex,
        onDestinationSelected: controller.setTab,
        destinations: _destinations
            .take(5)
            .map((d) => NavigationDestination(icon: Icon(d.icon), label: d.label))
            .toList(),
      ),
    );
  }
}
