import 'package:flutter/material.dart';
import 'screens/apis_screen.dart';
import 'screens/applications_screen.dart';
import 'screens/clients_screen.dart';
import 'screens/domains_screen.dart';
import 'screens/events_schema_screen.dart';
import 'screens/keys_screen.dart';
import 'screens/mfa_credentials_screen.dart';
import 'screens/oidc_config_screen.dart';
import 'screens/operators_screen.dart';
import 'screens/overview_screen.dart';
import 'screens/sessions_screen.dart';
import 'screens/sso_screen.dart';
import 'screens/tenants_screen.dart';
import 'screens/users_screen.dart';
import 'screens/workflows_screen.dart';
import 'state/auth_controller.dart';
import 'theme/auth_theme.dart';
import 'widgets/adaptive_auth_shell.dart';

void main() {
  WidgetsFlutterBinding.ensureInitialized();
  runApp(const KeylineAuthApp());
}

class KeylineAuthApp extends StatefulWidget {
  const KeylineAuthApp({super.key});

  @override
  State<KeylineAuthApp> createState() => _KeylineAuthAppState();
}

class _KeylineAuthAppState extends State<KeylineAuthApp> {
  final AuthController _controller = AuthController();

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  Widget _screen() {
    switch (_controller.activeRoute) {
      case '/applications':
        return ApplicationsScreen(controller: _controller);
      case '/tenants':
        return TenantsScreen(controller: _controller);
      case '/domains':
        return DomainsScreen(controller: _controller);
      case '/sso':
        return SsoScreen(controller: _controller);
      case '/clients':
        return ClientsScreen(controller: _controller);
      case '/apis':
        return ApisScreen(controller: _controller);
      case '/oidc':
        return OidcConfigScreen(controller: _controller);
      case '/users':
        return UsersScreen(controller: _controller);
      case '/mfa':
        return MfaCredentialsScreen(controller: _controller);
      case '/signin':
        return SessionsScreen(controller: _controller);
      case '/operators':
        return OperatorsScreen(controller: _controller);
      case '/keys':
        return KeysScreen(controller: _controller);
      case '/workflows':
        return WorkflowsScreen(controller: _controller);
      case '/events':
        return EventsSchemaScreen(controller: _controller);
      default:
        return OverviewScreen(controller: _controller);
    }
  }

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: _controller,
      builder: (context, _) {
        return MaterialApp(
          title: 'Keyline Auth Server',
          debugShowCheckedModeBanner: false,
          themeMode: _controller.themeMode,
          theme: AuthTheme.light(),
          darkTheme: AuthTheme.dark(),
          home: AdaptiveAuthShell(
            controller: _controller,
            child: _screen(),
          ),
        );
      },
    );
  }
}
