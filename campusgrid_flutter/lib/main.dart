import 'package:flutter/material.dart';
import 'screens/academics_screen.dart';
import 'screens/admissions_screen.dart';
import 'screens/attendance_screen.dart';
import 'screens/canteen_screen.dart';
import 'screens/comms_events_screen.dart';
import 'screens/dashboard_screen.dart';
import 'screens/discipline_screen.dart';
import 'screens/exams_screen.dart';
import 'screens/finance_screen.dart';
import 'screens/health_screen.dart';
import 'screens/hostel_screen.dart';
import 'screens/iam_schema_screen.dart';
import 'screens/inventory_screen.dart';
import 'screens/library_screen.dart';
import 'screens/lms_screen.dart';
import 'screens/staff_hr_screen.dart';
import 'screens/students_screen.dart';
import 'screens/timetable_screen.dart';
import 'screens/transport_screen.dart';
import 'screens/visitor_screen.dart';
import 'state/school_controller.dart';
import 'theme/campus_theme.dart';
import 'widgets/adaptive_school_shell.dart';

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

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  Widget _buildActiveScreen() {
    switch (_controller.activeRoute) {
      case '/students':
        return StudentsScreen(controller: _controller);
      case '/admissions':
        return AdmissionsScreen(controller: _controller);
      case '/academics':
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
      case '/hr':
        return StaffHrScreen(controller: _controller);
      case '/comms':
        return CommsEventsScreen(controller: _controller);
      case '/iam':
        return IamSchemaScreen(controller: _controller);
      default:
        return DashboardScreen(controller: _controller);
    }
  }

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: _controller,
      builder: (context, _) {
        return MaterialApp(
          title: 'CampusGrid — School SaaS',
          debugShowCheckedModeBanner: false,
          themeMode: _controller.themeMode,
          theme: CampusTheme.light(),
          darkTheme: CampusTheme.dark(),
          home: AdaptiveSchoolShell(
            controller: _controller,
            child: _buildActiveScreen(),
          ),
        );
      },
    );
  }
}
