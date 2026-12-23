import 'package:go_router/go_router.dart';

import '../auth/forgot_password_page.dart';
import '../auth/forgot_username_page.dart';
import '../auth/login_page.dart';
import '../screens/alerts_screen.dart';
import '../screens/analytics_screen.dart';
import '../screens/applications_screen.dart';
import '../screens/audit_screen.dart';
import '../screens/billing_screen.dart';
import '../screens/developers_screen.dart';
import '../screens/flags_screen.dart';
import '../screens/integrations_screen.dart';
import '../screens/landing_screen.dart';
import '../screens/overview_screen.dart';
import '../screens/rbac_screen.dart';
import '../screens/settings_screen.dart';
import '../screens/tenants_screen.dart';
import '../screens/users_screen.dart';
import '../state/workspace_controller.dart';
import '../widgets/adaptive_shell.dart';

abstract final class AppRouter {
  static GoRouter createRouter(WorkspaceController controller) {
    return GoRouter(
      initialLocation: '/login',
      refreshListenable: controller,
      redirect: (context, state) {
        final path = state.uri.path;
        final isAuthRoute =
            path == '/login' || path == '/forgot-password' || path == '/forgot-username';
        if (!controller.isAuthenticated && !isAuthRoute) {
          return '/login';
        }
        if (controller.isAuthenticated && isAuthRoute) {
          return '/overview';
        }
        return null;
      },
      routes: [
        GoRoute(
          path: '/login',
          builder: (context, state) => WorkspaceLoginPage(
            prefilledUsername: state.uri.queryParameters['username'],
            onAuthenticated: (session) {
              controller.signIn(
                displayName: session.displayName,
                email: session.email,
                role: session.role,
              );
              context.go('/overview');
            },
            onForgotPassword: () => context.go('/forgot-password'),
            onForgotUsername: () => context.go('/forgot-username'),
          ),
        ),
        GoRoute(
          path: '/forgot-password',
          builder: (context, _) => WorkspaceForgotPasswordPage(
            onBackToLogin: () => context.go('/login'),
          ),
        ),
        GoRoute(
          path: '/forgot-username',
          builder: (context, _) => WorkspaceForgotUsernamePage(
            onBackToLogin: (username) {
              if (username != null && username.isNotEmpty) {
                context.go('/login?username=${Uri.encodeComponent(username)}');
              } else {
                context.go('/login');
              }
            },
          ),
        ),
        GoRoute(path: '/', builder: (_, __) => const LandingScreen()),
        ShellRoute(
          builder: (context, state, child) => AdaptiveShell(
            location: state.uri.path,
            child: child,
          ),
          routes: [
            GoRoute(path: '/overview', builder: (_, __) => const OverviewScreen()),
            GoRoute(path: '/analytics', builder: (_, __) => const AnalyticsScreen()),
            GoRoute(path: '/tenants', builder: (_, __) => const TenantsScreen()),
            GoRoute(path: '/applications', builder: (_, __) => const ApplicationsScreen()),
            GoRoute(path: '/users', builder: (_, __) => const UsersScreen()),
            GoRoute(path: '/billing', builder: (_, __) => const BillingScreen()),
            GoRoute(path: '/flags', builder: (_, __) => const FlagsScreen()),
            GoRoute(path: '/developers', builder: (_, __) => const DevelopersScreen()),
            GoRoute(path: '/integrations', builder: (_, __) => const IntegrationsScreen()),
            GoRoute(path: '/rbac', builder: (_, __) => const RbacScreen()),
            GoRoute(path: '/audit', builder: (_, __) => const AuditScreen()),
            GoRoute(path: '/alerts', builder: (_, __) => const AlertsScreen()),
            GoRoute(path: '/settings', builder: (_, __) => const SettingsScreen()),
          ],
        ),
      ],
    );
  }
}
