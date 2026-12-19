import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:saas_admin_flutter/state/workspace_controller.dart';
import 'package:shared_preferences/shared_preferences.dart';

void main() {
  test('WorkspaceController toggles and persists Light/Dark ThemeMode', () async {
    SharedPreferences.setMockInitialValues({});
    final prefs = await SharedPreferences.getInstance();
    final ctrl = WorkspaceController(prefs);

    expect(ctrl.themeMode, ThemeMode.light);
    ctrl.toggleTheme();
    expect(ctrl.themeMode, ThemeMode.dark);
    expect(prefs.getString('flutter.m3.theme'), 'dark');
  });

  test('WorkspaceController switches active tenant and toggles flag', () async {
    SharedPreferences.setMockInitialValues({});
    final prefs = await SharedPreferences.getInstance();
    final ctrl = WorkspaceController(prefs);

    ctrl.selectTenant('org_beta');
    expect(ctrl.activeTenant.id, 'org_beta');

    final firstFlag = ctrl.flags.first;
    ctrl.toggleFlagProd(firstFlag.key);
    expect(ctrl.flags.first.prodEnabled, !firstFlag.prodEnabled);
    expect(ctrl.audits.first.action, 'flag.env.toggle');
  });

  test('WorkspaceController tracks recent menu visits and notifications', () async {
    SharedPreferences.setMockInitialValues({});
    final prefs = await SharedPreferences.getInstance();
    final ctrl = WorkspaceController(prefs);

    ctrl.recordRoute('/audit');
    expect(ctrl.recentRoutes.first, '/audit');
    expect(ctrl.recentRoutes.length <= 5, isTrue);

    expect(ctrl.unreadCount > 0, isTrue);
    ctrl.markAllNotificationsRead();
    expect(ctrl.unreadCount, 0);
  });
}
