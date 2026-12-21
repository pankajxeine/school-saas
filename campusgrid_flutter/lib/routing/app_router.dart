import 'package:flutter/material.dart';

class SchoolRouteMeta {
  const SchoolRouteMeta({
    required this.path,
    required this.group,
    required this.title,
    required this.shortLabel,
    required this.icon,
    required this.roles,
    this.badge,
  });

  final String path;
  final String group;
  final String title;
  final String shortLabel;
  final IconData icon;
  final List<String> roles;
  final String? badge;
}

class AppRouter {
  const AppRouter._();

  static const List<String> groupOrder = [
    'Workspace',
    'Academics',
    'Operations',
    'Student Life',
    'Community & System',
  ];

  static const List<SchoolRouteMeta> routes = [
    SchoolRouteMeta(path: '/dashboard', group: 'Workspace', title: 'Dashboard', shortLabel: 'Home', icon: Icons.dashboard_outlined, roles: ['staff', 'teacher', 'parent', 'student']),

    SchoolRouteMeta(path: '/students', group: 'Academics', title: 'Students & SIS', shortLabel: 'Students', icon: Icons.people_outline, roles: ['staff', 'teacher', 'parent']),
    SchoolRouteMeta(path: '/admissions', group: 'Academics', title: 'Admissions', shortLabel: 'Admit', icon: Icons.person_add_outlined, roles: ['staff']),
    SchoolRouteMeta(path: '/academic', group: 'Academics', title: 'Offerings', shortLabel: 'Courses', icon: Icons.menu_book_outlined, roles: ['staff', 'teacher', 'student']),
    SchoolRouteMeta(path: '/timetable', group: 'Academics', title: 'Timetable', shortLabel: 'Schedule', icon: Icons.calendar_view_week_outlined, roles: ['staff', 'teacher', 'parent', 'student']),
    SchoolRouteMeta(path: '/attendance', group: 'Academics', title: 'Attendance', shortLabel: 'Attend', icon: Icons.fact_check_outlined, roles: ['staff', 'teacher', 'parent', 'student']),
    SchoolRouteMeta(path: '/exams', group: 'Academics', title: 'Exams & GPA', shortLabel: 'Exams', icon: Icons.workspace_premium_outlined, roles: ['staff', 'teacher', 'parent', 'student']),
    SchoolRouteMeta(path: '/lms', group: 'Academics', title: 'LMS & Work', shortLabel: 'LMS', icon: Icons.assignment_outlined, roles: ['staff', 'teacher', 'parent', 'student']),

    SchoolRouteMeta(path: '/finance', group: 'Operations', title: 'Fees & Finance', shortLabel: 'Fees', icon: Icons.account_balance_wallet_outlined, roles: ['staff', 'parent', 'student']),
    SchoolRouteMeta(path: '/canteen', group: 'Operations', title: 'Canteen & Allergy', shortLabel: 'Canteen', icon: Icons.restaurant_outlined, roles: ['staff', 'teacher', 'parent', 'student']),
    SchoolRouteMeta(path: '/library', group: 'Operations', title: 'Library', shortLabel: 'Library', icon: Icons.local_library_outlined, roles: ['staff', 'teacher', 'student']),
    SchoolRouteMeta(path: '/transport', group: 'Operations', title: 'Transport', shortLabel: 'Fleet', icon: Icons.directions_bus_outlined, roles: ['staff', 'parent']),
    SchoolRouteMeta(path: '/hostel', group: 'Operations', title: 'Hostel & Outpass', shortLabel: 'Hostel', icon: Icons.home_work_outlined, roles: ['staff', 'parent', 'student']),
    SchoolRouteMeta(path: '/inventory', group: 'Operations', title: 'Inventory', shortLabel: 'Stock', icon: Icons.inventory_2_outlined, roles: ['staff']),

    SchoolRouteMeta(path: '/health', group: 'Student Life', title: 'Clinic & Health', shortLabel: 'Health', icon: Icons.medical_services_outlined, roles: ['staff', 'parent']),
    SchoolRouteMeta(path: '/discipline', group: 'Student Life', title: 'Merits & Houses', shortLabel: 'Merits', icon: Icons.military_tech_outlined, roles: ['staff', 'teacher', 'parent', 'student']),
    SchoolRouteMeta(path: '/visitor', group: 'Student Life', title: 'Visitors & Gate', shortLabel: 'Gate', icon: Icons.security_outlined, roles: ['staff', 'parent']),
    SchoolRouteMeta(path: '/events', group: 'Student Life', title: 'Events & PTM', shortLabel: 'Events', icon: Icons.event_outlined, roles: ['staff', 'teacher', 'parent', 'student']),

    SchoolRouteMeta(path: '/comms', group: 'Community & System', title: 'Notices', shortLabel: 'Notices', icon: Icons.campaign_outlined, roles: ['staff', 'teacher', 'parent', 'student']),
    SchoolRouteMeta(path: '/hr', group: 'Community & System', title: 'HR & Payroll', shortLabel: 'Staff', icon: Icons.badge_outlined, roles: ['staff', 'teacher']),
    SchoolRouteMeta(path: '/alumni', group: 'Community & System', title: 'Alumni', shortLabel: 'Alumni', icon: Icons.groups_outlined, roles: ['staff', 'student']),
    SchoolRouteMeta(path: '/partners', group: 'Community & System', title: 'Placements', shortLabel: 'Careers', icon: Icons.work_outline, roles: ['staff', 'student']),
    SchoolRouteMeta(path: '/iam', group: 'Community & System', title: 'IAM & Audit', shortLabel: 'Audit', icon: Icons.admin_panel_settings_outlined, roles: ['staff']),
    SchoolRouteMeta(path: '/schema', group: 'Community & System', title: 'Schema Explorer', shortLabel: 'Schema', icon: Icons.storage_outlined, roles: ['staff', 'teacher', 'parent', 'student']),
  ];

  static List<SchoolRouteMeta> routesForPersona(String personaName) {
    return routes.where((r) => r.roles.contains(personaName)).toList();
  }

  static SchoolRouteMeta byPath(String path) {
    return routes.firstWhere((r) => r.path == path, orElse: () => routes.first);
  }
}
