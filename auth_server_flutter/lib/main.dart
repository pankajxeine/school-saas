import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import 'auth/auth_gate.dart';
import 'bloc/auth_bloc.dart';
import 'bloc/auth_event.dart';
import 'bloc/auth_state.dart';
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
import 'theme/auth_theme.dart';
import 'widgets/adaptive_auth_shell.dart';
import 'widgets/splash_screen.dart';

void main() {
  WidgetsFlutterBinding.ensureInitialized();
  runApp(const KeylineAuthApp());
}

class KeylineAuthApp extends StatelessWidget {
  const KeylineAuthApp({super.key});

  Widget _screen(String route) {
    switch (route) {
      case '/applications':
        return const ApplicationsScreen();
      case '/tenants':
        return const TenantsScreen();
      case '/domains':
        return const DomainsScreen();
      case '/sso':
        return const SsoScreen();
      case '/clients':
        return const ClientsScreen();
      case '/apis':
        return const ApisScreen();
      case '/oidc':
        return const OidcConfigScreen();
      case '/users':
        return const UsersScreen();
      case '/mfa':
        return const MfaCredentialsScreen();
      case '/signin':
        return const SessionsScreen();
      case '/operators':
        return const OperatorsScreen();
      case '/keys':
        return const KeysScreen();
      case '/workflows':
        return const WorkflowsScreen();
      case '/events':
        return const EventsSchemaScreen();
      default:
        return const OverviewScreen();
    }
  }

  @override
  Widget build(BuildContext context) {
    return BlocProvider<AuthBloc>(
      create: (_) => AuthBloc(),
      child: BlocBuilder<AuthBloc, AuthState>(
        buildWhen: (prev, curr) =>
            prev.themeMode != curr.themeMode ||
            prev.activeRoute != curr.activeRoute ||
            prev.isAuthenticated != curr.isAuthenticated,
        builder: (context, state) {
          return MaterialApp(
            title: 'Keyline Auth Server',
            debugShowCheckedModeBanner: false,
            themeMode: state.themeMode,
            theme: AuthTheme.light(),
            darkTheme: AuthTheme.dark(),
            home: AuthSplashGate(
              child: AuthAppAuthGate(
                isAuthenticated: state.isAuthenticated,
                onAuthenticated: (session) => context.read<AuthBloc>().add(
                      AuthSignedIn(
                        displayName: session.displayName,
                        email: session.email,
                        role: session.role,
                      ),
                    ),
                child: AdaptiveAuthShell(
                  child: _screen(state.activeRoute),
                ),
              ),
            ),
          );
        },
      ),
    );
  }
}
