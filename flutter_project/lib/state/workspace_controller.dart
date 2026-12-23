import 'package:flutter/material.dart';
import 'package:shared_preferences/shared_preferences.dart';

import '../data/seed_data.dart';
import '../models/workspace_models.dart';

class WorkspaceController extends ChangeNotifier {
  WorkspaceController(this._prefs) {
    final savedTheme = _prefs.getString(_themeKey);
    _themeMode = savedTheme == 'dark' ? ThemeMode.dark : ThemeMode.light;
    _sidebarCollapsed = _prefs.getBool(_railKey) ?? false;
    _flags = List<FeatureFlagItem>.from(SeedData.flags);
    _audits = List<AuditEvent>.from(SeedData.audits);
    _applications = List<AppRecord>.from(SeedData.applications);
    _notifications = List<AppNotification>.from(SeedData.notifications);
    _activeTenantId = _prefs.getString(_tenantKey) ?? SeedData.tenants.first.id;
    _recentRoutes = _prefs.getStringList(_recentKey) ??
        const ['/overview', '/applications', '/users', '/tenants'];
  }

  static const String _themeKey = 'flutter.m3.theme';
  static const String _railKey = 'flutter.m3.rail_collapsed';
  static const String _tenantKey = 'flutter.m3.active_tenant';
  static const String _recentKey = 'flutter.m3.recent_routes';

  final SharedPreferences _prefs;
  late ThemeMode _themeMode;
  late bool _sidebarCollapsed;
  late String _activeTenantId;
  late List<String> _recentRoutes;
  late List<FeatureFlagItem> _flags;
  late List<AuditEvent> _audits;
  late List<AppRecord> _applications;
  late List<AppNotification> _notifications;
  bool _isAuthenticated = false;
  String? _signedInName;
  String? _signedInEmail;
  String? _signedInRole;

  ThemeMode get themeMode => _themeMode;
  bool get sidebarCollapsed => _sidebarCollapsed;
  bool get isAuthenticated => _isAuthenticated;
  String? get signedInName => _signedInName;
  String? get signedInEmail => _signedInEmail;
  String? get signedInRole => _signedInRole;
  List<Tenant> get tenants => SeedData.tenants;
  List<AppRecord> get applications => List.unmodifiable(_applications);
  List<GlobalUser> get allUsers => SeedData.globalUsers;
  List<AppNotification> get notifications => List.unmodifiable(_notifications);
  int get unreadCount => _notifications.where((n) => !n.read).length;
  List<String> get recentRoutes => List.unmodifiable(_recentRoutes);
  List<FeatureFlagItem> get flags => List.unmodifiable(_flags);
  List<AuditEvent> get audits => List.unmodifiable(_audits);
  List<TeamMember> get members => SeedData.members;

  Tenant get activeTenant => SeedData.tenants.firstWhere(
        (t) => t.id == _activeTenantId,
        orElse: () => SeedData.tenants.first,
      );

  Tenant? findTenant(String id) {
    for (final t in SeedData.tenants) {
      if (t.id == id) return t;
    }
    return null;
  }

  void toggleTheme() {
    _themeMode = _themeMode == ThemeMode.dark ? ThemeMode.light : ThemeMode.dark;
    _prefs.setString(_themeKey, _themeMode == ThemeMode.dark ? 'dark' : 'light');
    notifyListeners();
  }

  void signIn({
    required String displayName,
    required String email,
    required String role,
  }) {
    _isAuthenticated = true;
    _signedInName = displayName;
    _signedInEmail = email;
    _signedInRole = role;
    notifyListeners();
  }

  void signOut() {
    _isAuthenticated = false;
    _signedInName = null;
    _signedInEmail = null;
    _signedInRole = null;
    notifyListeners();
  }

  void toggleRail() {
    _sidebarCollapsed = !_sidebarCollapsed;
    _prefs.setBool(_railKey, _sidebarCollapsed);
    notifyListeners();
  }

  void selectTenant(String id) {
    if (_activeTenantId == id) return;
    _activeTenantId = id;
    _prefs.setString(_tenantKey, id);
    notifyListeners();
  }

  void recordRoute(String path) {
    if (path.isEmpty || path == '/') return;
    if (_recentRoutes.isNotEmpty && _recentRoutes.first == path) return;
    final updated = [path, ..._recentRoutes.where((r) => r != path)];
    _recentRoutes = updated.take(5).toList();
    _prefs.setStringList(_recentKey, _recentRoutes);
    notifyListeners();
  }

  void markAllNotificationsRead() {
    _notifications = _notifications.map((n) => n.copyWith(read: true)).toList();
    notifyListeners();
  }

  void addApplication(AppRecord app) {
    _applications = [app, ..._applications];
    _audits.insert(
      0,
      AuditEvent(
        id: 'aud_${DateTime.now().millisecondsSinceEpoch}',
        actor: 'Maren Lindqvist',
        action: 'app.register',
        summary: 'Registered application ${app.name} (${app.platform}).',
        outcome: 'success',
        timestamp: 'Just now',
        environment: app.env,
      ),
    );
    notifyListeners();
  }

  void toggleFlagProd(String key) {
    final idx = _flags.indexWhere((f) => f.key == key);
    if (idx == -1) return;
    final updated = _flags[idx].copyWith(prodEnabled: !_flags[idx].prodEnabled);
    _flags[idx] = updated;
    _audits.insert(
      0,
      AuditEvent(
        id: 'aud_${DateTime.now().millisecondsSinceEpoch}',
        actor: 'Maren Lindqvist',
        action: 'flag.env.toggle',
        summary: '${updated.prodEnabled ? 'Enabled' : 'Disabled'} ${updated.key} in PROD.',
        outcome: 'success',
        timestamp: 'Just now',
        environment: 'prod',
      ),
    );
    notifyListeners();
  }

  void updateFlagRollout(String key, int percent) {
    final idx = _flags.indexWhere((f) => f.key == key);
    if (idx == -1) return;
    _flags[idx] = _flags[idx].copyWith(rolloutPercent: percent.clamp(0, 100));
    notifyListeners();
  }
}
