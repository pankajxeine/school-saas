import 'package:flutter/material.dart';
import '../state/fitness_controller.dart';
import '../theme/auric_theme.dart';
import 'auric_dialogs.dart';
import 'gold_widgets.dart';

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
    this.onSignOut,
  });

  final FitnessController controller;
  final int currentIndex;
  final ValueChanged<int> onSelect;
  final Widget body;
  final VoidCallback? onSignOut;

  static const _items = [
    _NavItem(index: 0, group: 'Studio', label: 'Overview', shortLabel: 'Home', icon: Icons.dashboard_outlined),
    _NavItem(index: 1, group: 'Studio', label: 'Coaching Faculty', shortLabel: 'Coaches', icon: Icons.badge_outlined),
    _NavItem(index: 2, group: 'Studio', label: 'Athlete Roster', shortLabel: 'Athletes', icon: Icons.groups_outlined),
    _NavItem(index: 3, group: 'Training', label: 'Training Profiles', shortLabel: 'Training', icon: Icons.fitness_center_outlined),
    _NavItem(index: 4, group: 'Training', label: 'Daily Workout Track', shortLabel: 'Track', icon: Icons.calendar_today_outlined),
    _NavItem(index: 5, group: 'Training', label: 'Exercise Library', shortLabel: 'Library', icon: Icons.menu_book_outlined),
    _NavItem(index: 6, group: 'Training', label: 'Weekly Programs', shortLabel: 'Programs', icon: Icons.view_week_outlined),
    _NavItem(index: 7, group: 'Training', label: 'PRs & 1RM Lab', shortLabel: '1RM Lab', icon: Icons.emoji_events_outlined),
    _NavItem(index: 8, group: 'Wellness', label: 'Daily Goals', shortLabel: 'Goals', icon: Icons.track_changes_outlined),
    _NavItem(index: 9, group: 'Wellness', label: 'Nutrition Profile', shortLabel: 'Nutrition', icon: Icons.local_fire_department_outlined),
    _NavItem(index: 10, group: 'Wellness', label: 'Health & Biometrics', shortLabel: 'Health', icon: Icons.favorite_outline),
  ];

  static const _groups = ['Studio', 'Training', 'Wellness'];

  String? _countFor(int idx) => switch (idx) {
        1 => '${controller.trainers.length}',
        2 => '${controller.trainees.length}',
        3 => '${controller.workouts.length}',
        6 => '${controller.programs.length}',
        _ => null,
      };

  @override
  Widget build(BuildContext context) {
    final width = MediaQuery.sizeOf(context).width;
    final activeItem = _items[currentIndex.clamp(0, _items.length - 1).toInt()];

    if (width >= 1040) {
      final active = controller.activeTrainee;
      return Scaffold(
        body: Row(
          children: [
            Container(
              width: 262,
              decoration: const BoxDecoration(
                color: AuricColors.sidebar,
                border: Border(right: BorderSide(color: AuricColors.borderSubtle)),
              ),
              child: Column(
                children: [
                  _brand(),
                  const Divider(height: 1),
                  Expanded(child: _navList(context)),
                  const Divider(height: 1),
                  Padding(
                    padding: const EdgeInsets.fromLTRB(14, 14, 14, 16),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: [
                        Row(
                          children: [
                            AuricAvatarBadge(
                              name: active.name,
                              size: 38,
                              photoAsset: AuricAssets.portraitForTrainee(active.id),
                            ),
                            const SizedBox(width: 10),
                            Expanded(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text(
                                    active.name,
                                    maxLines: 1,
                                    overflow: TextOverflow.ellipsis,
                                    style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w700, color: AuricColors.ink),
                                  ),
                                  Text(
                                    '${active.streakDays}-day streak · ${active.adherencePct}% adherence',
                                    maxLines: 1,
                                    overflow: TextOverflow.ellipsis,
                                    style: const TextStyle(fontSize: 11, color: AuricColors.inkMuted),
                                  ),
                                ],
                              ),
                            ),
                          ],
                        ),
                        const SizedBox(height: 12),
                        OutlinedButton.icon(
                          onPressed: () {
                            controller.resetDemo();
                            ScaffoldMessenger.of(context).showSnackBar(
                              const SnackBar(content: Text('Studio demo data restored from bundled JSON.')),
                            );
                          },
                          icon: const Icon(Icons.restore, size: 15),
                          label: const Text('Reset Demo Data'),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ),
            Expanded(
              child: Column(
                children: [
                  Container(
                    height: 64,
                    padding: const EdgeInsets.symmetric(horizontal: 26),
                    decoration: const BoxDecoration(
                      color: Color(0xEB0A0A0D),
                      border: Border(bottom: BorderSide(color: AuricColors.borderSubtle)),
                    ),
                    child: Row(
                      children: [
                        Expanded(
                          child: Row(
                            children: [
                              const Text(
                                'Auric Studio',
                                style: TextStyle(fontSize: 13, color: AuricColors.inkMuted, fontWeight: FontWeight.w500),
                              ),
                              const Padding(
                                padding: EdgeInsets.symmetric(horizontal: 9),
                                child: Text('/', style: TextStyle(fontSize: 13, color: AuricColors.borderStrong)),
                              ),
                              Flexible(
                                child: Text(
                                  activeItem.label,
                                  overflow: TextOverflow.ellipsis,
                                  style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w700, color: AuricColors.ink),
                                ),
                              ),
                            ],
                          ),
                        ),
                        FilledButton.icon(
                          onPressed: () => AuricDialogs.showLogWorkout(context, controller),
                          icon: const Icon(Icons.add, size: 17),
                          label: const Text('Log Workout'),
                        ),
                        if (onSignOut != null) ...[
                          const SizedBox(width: 8),
                          IconButton(
                            tooltip: 'Sign Out',
                            onPressed: onSignOut,
                            icon: const Icon(Icons.logout_rounded, size: 19, color: AuricColors.inkSecondary),
                          ),
                        ],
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
              padding: const EdgeInsets.only(right: 8),
              child: FilledButton.icon(
                onPressed: () => AuricDialogs.showLogWorkout(context, controller),
                icon: const Icon(Icons.add, size: 16),
                label: const Text('Log Workout'),
              ),
            ),
            if (onSignOut != null)
              IconButton(
                tooltip: 'Sign Out',
                onPressed: onSignOut,
                icon: const Icon(Icons.logout_rounded, size: 19),
              ),
          ],
          bottom: const PreferredSize(preferredSize: Size.fromHeight(1), child: Divider(height: 1)),
        ),
        body: Row(
          children: [
            NavigationRail(
              backgroundColor: AuricColors.sidebar,
              selectedIndex: currentIndex,
              indicatorColor: AuricColors.goldSoft,
              selectedIconTheme: const IconThemeData(color: AuricColors.gold),
              selectedLabelTextStyle: const TextStyle(color: AuricColors.goldInk, fontSize: 11, fontWeight: FontWeight.w700),
              unselectedLabelTextStyle: const TextStyle(color: AuricColors.inkMuted, fontSize: 11),
              labelType: NavigationRailLabelType.all,
              onDestinationSelected: onSelect,
              destinations: _items
                  .map((i) => NavigationRailDestination(icon: Icon(i.icon), label: Text(i.shortLabel)))
                  .toList(),
            ),
            const VerticalDivider(width: 1),
            Expanded(child: body),
          ],
        ),
      );
    }

    const mobileIndices = [0, 4, 5, 6, 8];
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
          if (onSignOut != null)
            IconButton(
              tooltip: 'Sign Out',
              onPressed: onSignOut,
              icon: const Icon(Icons.logout_rounded, size: 19),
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
      height: 64,
      padding: const EdgeInsets.symmetric(horizontal: 18),
      alignment: Alignment.centerLeft,
      child: const Row(
        children: [
          AuricMonogramLogo(size: 32),
          SizedBox(width: 12),
          Column(
            mainAxisAlignment: MainAxisAlignment.center,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                'AURIC',
                style: TextStyle(fontSize: 15, fontWeight: FontWeight.w800, letterSpacing: 2.8, color: AuricColors.ink, height: 1.0),
              ),
              SizedBox(height: 2),
              Text(
                'ATHLETICS',
                style: TextStyle(fontSize: 9.5, fontWeight: FontWeight.w600, letterSpacing: 2.6, color: AuricColors.goldInk, height: 1.0),
              ),
            ],
          ),
        ],
      ),
    );
  }

  Widget _navList(BuildContext context, {bool closeDrawer = false}) {
    return ListView(
      padding: const EdgeInsets.symmetric(vertical: 12, horizontal: 12),
      children: [
        for (final g in _groups) ...[
          Padding(
            padding: const EdgeInsets.fromLTRB(12, 14, 12, 6),
            child: Text(
              g,
              style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w600, letterSpacing: 0.4, color: AuricColors.inkMuted),
            ),
          ),
          ..._items.where((i) => i.group == g).map((it) {
            final selected = it.index == currentIndex;
            final count = _countFor(it.index);
            return Padding(
              padding: const EdgeInsets.only(bottom: 3),
              child: InkWell(
                borderRadius: BorderRadius.circular(8),
                onTap: () {
                  if (closeDrawer) Navigator.of(context).pop();
                  onSelect(it.index);
                },
                child: AnimatedContainer(
                  duration: const Duration(milliseconds: 160),
                  padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
                  decoration: BoxDecoration(
                    color: selected ? AuricColors.goldSoft : Colors.transparent,
                    borderRadius: BorderRadius.circular(8),
                    border: Border.all(
                      color: selected ? AuricColors.goldBorder.withValues(alpha: 0.55) : Colors.transparent,
                    ),
                  ),
                  child: Row(
                    children: [
                      Icon(
                        it.icon,
                        size: 18,
                        color: selected ? AuricColors.goldBright : AuricColors.inkSecondary,
                      ),
                      const SizedBox(width: 11),
                      Expanded(
                        child: Text(
                          it.label,
                          overflow: TextOverflow.ellipsis,
                          style: TextStyle(
                            fontSize: 13,
                            fontWeight: selected ? FontWeight.w700 : FontWeight.w500,
                            color: selected ? AuricColors.goldInk : AuricColors.inkSecondary,
                          ),
                        ),
                      ),
                      if (count != null)
                        Text(
                          count,
                          style: TextStyle(
                            fontSize: 11.5,
                            color: selected ? AuricColors.goldInk : AuricColors.inkMuted,
                            fontFeatures: const [FontFeature.tabularFigures()],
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
    );
  }
}
