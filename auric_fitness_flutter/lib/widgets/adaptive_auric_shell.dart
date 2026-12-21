import 'package:flutter/material.dart';
import '../state/fitness_controller.dart';
import '../theme/auric_theme.dart';
import 'auric_dialogs.dart';

class _NavItem {
  const _NavItem({required this.index, required this.group, required this.label, required this.shortLabel, required this.icon});
  final int index;
  final String group;
  final String label;
  final String shortLabel;
  final IconData icon;
}

class AdaptiveAuricShell extends StatelessWidget {
  const AdaptiveAuricShell({
    super.key,
    required this.controller,
    required this.currentIndex,
    required this.onSelect,
    required this.body,
  });

  final FitnessController controller;
  final int currentIndex;
  final ValueChanged<int> onSelect;
  final Widget body;

  static const _items = [
    _NavItem(index: 0, group: 'Studio', label: 'Overview', shortLabel: 'Home', icon: Icons.dashboard_outlined),
    _NavItem(index: 1, group: 'Studio', label: 'Trainer Portfolio', shortLabel: 'Coaches', icon: Icons.badge_outlined),
    _NavItem(index: 2, group: 'Studio', label: 'Trainee Portfolio', shortLabel: 'Athletes', icon: Icons.groups_outlined),
    _NavItem(index: 3, group: 'Training', label: 'Training Profiles', shortLabel: 'Training', icon: Icons.fitness_center_outlined),
    _NavItem(index: 4, group: 'Training', label: 'Daily Workout Track', shortLabel: 'Track', icon: Icons.calendar_today_outlined),
    _NavItem(index: 5, group: 'Training', label: 'Daily Goals', shortLabel: 'Goals', icon: Icons.track_changes_outlined),
    _NavItem(index: 6, group: 'Body & Recovery', label: 'Nutrition Profile', shortLabel: 'Nutrition', icon: Icons.local_fire_department_outlined),
    _NavItem(index: 7, group: 'Body & Recovery', label: 'Health Profile', shortLabel: 'Health', icon: Icons.favorite_outline),
  ];

  static const _groups = ['Studio', 'Training', 'Body & Recovery'];

  String? _countFor(int idx) => switch (idx) {
        1 => '${controller.trainers.length}',
        2 => '${controller.trainees.length}',
        3 => '${controller.workouts.length}',
        _ => null,
      };

  @override
  Widget build(BuildContext context) {
    final width = MediaQuery.sizeOf(context).width;
    final activeItem = _items[currentIndex.clamp(0, _items.length - 1).toInt()];

    if (width >= 1040) {
      return Scaffold(
        body: Row(
          children: [
            Container(
              width: 252,
              decoration: const BoxDecoration(
                color: AuricColors.sidebar,
                border: Border(right: BorderSide(color: AuricColors.border)),
              ),
              child: Column(
                children: [
                  _brand(),
                  const Divider(height: 1),
                  Expanded(child: _navList(context)),
                  const Divider(height: 1),
                  Padding(
                    padding: const EdgeInsets.all(14),
                    child: OutlinedButton.icon(
                      onPressed: () {
                        controller.resetDemo();
                        ScaffoldMessenger.of(context).showSnackBar(
                          const SnackBar(content: Text('Demo fitness data restored from bundled JSON.')),
                        );
                      },
                      icon: const Icon(Icons.restore, size: 16),
                      label: const Text('Reset Demo Data'),
                    ),
                  ),
                ],
              ),
            ),
            Expanded(
              child: Column(
                children: [
                  Container(
                    height: 60,
                    padding: const EdgeInsets.symmetric(horizontal: 22),
                    decoration: const BoxDecoration(
                      color: AuricColors.sidebar,
                      border: Border(bottom: BorderSide(color: AuricColors.border)),
                    ),
                    child: Row(
                      children: [
                        Expanded(
                          child: Text(
                            'Auric Athletics  /  ${activeItem.label}',
                            overflow: TextOverflow.ellipsis,
                            style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w700, color: AuricColors.ink),
                          ),
                        ),
                        Text(
                          'Active: ${controller.activeTrainee.name}',
                          style: const TextStyle(fontSize: 12, color: AuricColors.inkSecondary),
                        ),
                        const SizedBox(width: 14),
                        FilledButton.icon(
                          onPressed: () => AuricDialogs.showLogWorkout(context, controller),
                          icon: const Icon(Icons.add, size: 17),
                          label: const Text('Log Workout'),
                        ),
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

    if (width >= 720) {
      return Scaffold(
        appBar: AppBar(
          title: Text(activeItem.label, style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w700)),
          actions: [
            Padding(
              padding: const EdgeInsets.only(right: 12),
              child: FilledButton.icon(
                onPressed: () => AuricDialogs.showLogWorkout(context, controller),
                icon: const Icon(Icons.add, size: 16),
                label: const Text('Log Workout'),
              ),
            ),
          ],
          bottom: const PreferredSize(preferredSize: Size.fromHeight(1), child: Divider(height: 1)),
        ),
        body: Row(
          children: [
            NavigationRail(
              backgroundColor: AuricColors.sidebar,
              selectedIndex: currentIndex,
              labelType: NavigationRailLabelType.all,
              onDestinationSelected: onSelect,
              destinations: _items
                  .map((i) => NavigationRailDestination(icon: Icon(i.icon), label: Text(i.shortLabel, style: const TextStyle(fontSize: 11))))
                  .toList(),
            ),
            const VerticalDivider(width: 1),
            Expanded(child: body),
          ],
        ),
      );
    }

    const mobileIndices = [0, 1, 4, 5, 6];
    final mIdx = mobileIndices.indexOf(currentIndex);

    return Scaffold(
      appBar: AppBar(
        title: Text(activeItem.label, style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w700)),
        actions: [
          IconButton(
            tooltip: 'Log Workout',
            onPressed: () => AuricDialogs.showLogWorkout(context, controller),
            icon: const Icon(Icons.add_circle_outline, color: AuricColors.gold),
          ),
        ],
        bottom: const PreferredSize(preferredSize: Size.fromHeight(1), child: Divider(height: 1)),
      ),
      drawer: Drawer(
        backgroundColor: AuricColors.sidebar,
        child: SafeArea(
          child: Column(
            children: [
              _brand(),
              const Divider(height: 1),
              Expanded(child: _navList(context, closeDrawer: true)),
            ],
          ),
        ),
      ),
      body: body,
      bottomNavigationBar: NavigationBar(
        backgroundColor: AuricColors.sidebar,
        indicatorColor: AuricColors.goldSoft,
        selectedIndex: mIdx >= 0 ? mIdx : 0,
        onDestinationSelected: (idx) => onSelect(mobileIndices[idx]),
        destinations: mobileIndices.map((idx) {
          final it = _items[idx];
          return NavigationDestination(icon: Icon(it.icon), label: it.shortLabel);
        }).toList(),
      ),
    );
  }

  Widget _brand() {
    return Container(
      height: 60,
      padding: const EdgeInsets.symmetric(horizontal: 18),
      alignment: Alignment.centerLeft,
      child: Row(
        children: [
          Container(
            width: 30,
            height: 30,
            decoration: BoxDecoration(
              gradient: const LinearGradient(colors: [AuricColors.goldHover, AuricColors.goldDeep]),
              borderRadius: BorderRadius.circular(7),
            ),
            child: const Icon(Icons.bolt_rounded, color: AuricColors.inkInverse, size: 19),
          ),
          const SizedBox(width: 10),
          const Text(
            'AURIC ATHLETICS',
            style: TextStyle(fontSize: 13.5, fontWeight: FontWeight.w800, letterSpacing: 1.4, color: AuricColors.goldInk),
          ),
        ],
      ),
    );
  }

  Widget _navList(BuildContext context, {bool closeDrawer = false}) {
    return ListView(
      padding: const EdgeInsets.symmetric(vertical: 10, horizontal: 10),
      children: [
        for (final g in _groups) ...[
          Padding(
            padding: const EdgeInsets.fromLTRB(12, 12, 12, 6),
            child: Text(
              g.toUpperCase(),
              style: const TextStyle(fontSize: 10, fontWeight: FontWeight.w700, letterSpacing: 1.0, color: AuricColors.inkMuted),
            ),
          ),
          ..._items.where((i) => i.group == g).map((it) {
            final selected = it.index == currentIndex;
            final count = _countFor(it.index);
            return Padding(
              padding: const EdgeInsets.only(bottom: 3),
              child: ListTile(
                dense: true,
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(8)),
                selected: selected,
                selectedTileColor: AuricColors.goldSoft,
                leading: Icon(it.icon, size: 18, color: selected ? AuricColors.gold : AuricColors.inkSecondary),
                title: Text(
                  it.label,
                  style: TextStyle(
                    fontSize: 13,
                    fontWeight: selected ? FontWeight.w700 : FontWeight.w500,
                    color: selected ? AuricColors.goldInk : AuricColors.inkSecondary,
                  ),
                ),
                trailing: count != null
                    ? Text(count, style: const TextStyle(fontSize: 11.5, color: AuricColors.inkMuted, fontFeatures: [FontFeature.tabularFigures()]))
                    : null,
                onTap: () {
                  if (closeDrawer) Navigator.of(context).pop();
                  onSelect(it.index);
                },
              ),
            );
          }),
        ],
      ],
    );
  }
}
