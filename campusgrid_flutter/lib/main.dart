import 'package:flutter/material.dart';
import 'auth/auth_gate.dart';
import 'screens/academics_screen.dart';
import 'screens/admissions_screen.dart';
import 'screens/alumni_screen.dart';
import 'screens/attendance_screen.dart';
import 'screens/canteen_screen.dart';
import 'screens/comms_events_screen.dart';
import 'screens/dashboard_screen.dart';
import 'screens/discipline_screen.dart';
import 'screens/events_screen.dart';
import 'screens/exams_screen.dart';
import 'screens/finance_screen.dart';
import 'screens/health_screen.dart';
import 'screens/hostel_screen.dart';
import 'screens/iam_schema_screen.dart';
import 'screens/inventory_screen.dart';
import 'screens/library_screen.dart';
import 'screens/lms_screen.dart';
import 'screens/partners_screen.dart';
import 'screens/schema_explorer_screen.dart';
import 'screens/staff_hr_screen.dart';
import 'screens/students_screen.dart';
import 'screens/timetable_screen.dart';
import 'screens/transport_screen.dart';
import 'screens/visitor_screen.dart';
import 'state/school_controller.dart';
import 'theme/campus_theme.dart';
import 'widgets/adaptive_school_shell.dart';
import 'widgets/splash_screen.dart';

void main() {
  WidgetsFlutterBinding.ensureInitialized();
  runApp(const CampusGridApp());
}

class CampusGridApp extends StatefulWidget {
  const CampusGridApp({super.key});

  @override
  State<CampusGridApp> createState() => _CampusGridAppState();
}

class _CampusGridAppState extends State<CampusGridApp> {
  final SchoolController _controller = SchoolController();
  String _route = '/dashboard';
  bool _authenticated = false;

  @override
  void initState() {
    super.initState();
    _controller.initialize();
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  Widget _buildScreen() {
    switch (_route) {
      case '/dashboard':
        return DashboardScreen(controller: _controller, onNavigate: _go);
      case '/students':
        return StudentsScreen(controller: _controller);
      case '/admissions':
        return AdmissionsScreen(controller: _controller);
      case '/academic':
        return AcademicsScreen(controller: _controller);
      case '/timetable':
        return TimetableScreen(controller: _controller);
      case '/attendance':
        return AttendanceScreen(controller: _controller);
      case '/exams':
        return ExamsScreen(controller: _controller);
      case '/lms':
        return LmsScreen(controller: _controller);
      case '/finance':
        return FinanceScreen(controller: _controller);
      case '/canteen':
        return CanteenScreen(controller: _controller);
      case '/library':
        return LibraryScreen(controller: _controller);
      case '/transport':
        return TransportScreen(controller: _controller);
      case '/hostel':
        return HostelScreen(controller: _controller);
      case '/inventory':
        return InventoryScreen(controller: _controller);
      case '/health':
        return HealthScreen(controller: _controller);
      case '/discipline':
        return DisciplineScreen(controller: _controller);
      case '/visitor':
        return VisitorScreen(controller: _controller);
      case '/events':
        return EventsScreen(controller: _controller);
      case '/comms':
        return CommsEventsScreen(controller: _controller);
      case '/hr':
        return StaffHrScreen(controller: _controller);
      case '/alumni':
        return AlumniScreen(controller: _controller);
      case '/partners':
        return PartnersScreen(controller: _controller);
      case '/iam':
        return IamSchemaScreen(controller: _controller);
      case '/schema':
        return SchemaExplorerScreen(controller: _controller);
      default:
        return DashboardScreen(controller: _controller, onNavigate: _go);
    }
  }

  void _go(String route) {
    setState(() => _route = route);
  }

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: _controller,
      builder: (context, _) {
        return MaterialApp(
          title: 'CampusGrid — School SaaS',
          debugShowCheckedModeBanner: false,
          theme: CampusTheme.light(),
          darkTheme: CampusTheme.dark(),
          themeMode: _controller.themeMode,
          home: CampusSplashGate(
            ready: _controller.loaded,
            child: CampusAuthGate(
              isAuthenticated: _authenticated,
              onAuthenticated: (_) => setState(() {
                _authenticated = true;
                _route = '/dashboard';
              }),
              child: AdaptiveSchoolShell(
                controller: _controller,
                currentRoute: _route,
                onSelectRoute: _go,
                onSignOut: () => setState(() {
                  _authenticated = false;
                  _route = '/dashboard';
                }),
                body: _buildScreen(),
              ),
            ),
          ),
        );
      },
    );
  }
}
