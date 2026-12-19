import 'package:flutter/material.dart';

class NavEntry {
  const NavEntry({
    required this.route,
    required this.label,
    required this.group,
    required this.icon,
  });

  final String route;
  final String label;
  final String group;
  final IconData icon;
}

class AppRouter {
  const AppRouter._();

  static const List<NavEntry> entries = [
    NavEntry(route: '/dashboard', label: 'Dashboard', group: 'Workspace', icon: Icons.dashboard_outlined),
    NavEntry(route: '/students', label: 'Students & SIS', group: 'Academics', icon: Icons.groups_outlined),
    NavEntry(route: '/admissions', label: 'Admissions', group: 'Academics', icon: Icons.person_add_outlined),
    NavEntry(route: '/academics', label: 'Academics', group: 'Academics', icon: Icons.menu_book_outlined),
    NavEntry(route: '/timetable', label: 'Timetable', group: 'Academics', icon: Icons.calendar_today_outlined),
    NavEntry(route: '/attendance', label: 'Attendance', group: 'Academics', icon: Icons.fact_check_outlined),
    NavEntry(route: '/exams', label: 'Examinations', group: 'Academics', icon: Icons.workspace_premium_outlined),
    NavEntry(route: '/lms', label: 'LMS & Work', group: 'Academics', icon: Icons.layers_outlined),
    NavEntry(route: '/finance', label: 'Fee & Finance', group: 'Operations', icon: Icons.account_balance_wallet_outlined),
    NavEntry(route: '/canteen', label: 'Canteen & Allergy', group: 'Operations', icon: Icons.restaurant_outlined),
    NavEntry(route: '/library', label: 'Library', group: 'Operations', icon: Icons.local_library_outlined),
    NavEntry(route: '/transport', label: 'Transport', group: 'Operations', icon: Icons.directions_bus_outlined),
    NavEntry(route: '/hostel', label: 'Hostel', group: 'Operations', icon: Icons.hotel_outlined),
    NavEntry(route: '/inventory', label: 'Inventory', group: 'Operations', icon: Icons.inventory_2_outlined),
    NavEntry(route: '/health', label: 'Clinic & Health', group: 'Student Life', icon: Icons.favorite_outline),
    NavEntry(route: '/discipline', label: 'Merits & Houses', group: 'Student Life', icon: Icons.emoji_events_outlined),
    NavEntry(route: '/visitor', label: 'Visitors & Gate', group: 'Student Life', icon: Icons.verified_user_outlined),
    NavEntry(route: '/hr', label: 'Staff & HR', group: 'Community', icon: Icons.badge_outlined),
    NavEntry(route: '/comms', label: 'Comms & Events', group: 'Community', icon: Icons.campaign_outlined),
    NavEntry(route: '/iam', label: 'IAM & Schema', group: 'Governance', icon: Icons.storage_outlined),
  ];
}
