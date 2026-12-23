import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:provider/provider.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'routing/app_router.dart';
import 'state/workspace_controller.dart';
import 'theme/app_theme.dart';
import 'widgets/splash_screen.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  final prefs = await SharedPreferences.getInstance();
  final controller = WorkspaceController(prefs);
  final router = AppRouter.createRouter(controller);

  runApp(
    ChangeNotifierProvider.value(
      value: controller,
      child: SaasAdminApp(router: router),
    ),
  );
}

class SaasAdminApp extends StatelessWidget {
  const SaasAdminApp({super.key, required this.router});

  final GoRouter router;

  @override
  Widget build(BuildContext context) {
    final themeMode = context.select<WorkspaceController, ThemeMode>((c) => c.themeMode);
    return MaterialApp.router(
      title: 'SaaS Admin & Workspace',
      debugShowCheckedModeBanner: false,
      theme: AppTheme.light(),
      darkTheme: AppTheme.dark(),
      themeMode: themeMode,
      routerConfig: router,
      builder: (context, child) => WorkspaceSplashGate(
        child: child ?? const SizedBox.shrink(),
      ),
    );
  }
}
