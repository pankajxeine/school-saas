import 'package:flutter/material.dart';
import 'screens/daily_track_screen.dart';
import 'screens/goals_screen.dart';
import 'screens/health_screen.dart';
import 'screens/nutrition_screen.dart';
import 'screens/overview_screen.dart';
import 'screens/trainees_screen.dart';
import 'screens/trainers_screen.dart';
import 'screens/training_screen.dart';
import 'state/fitness_controller.dart';
import 'theme/auric_theme.dart';
import 'widgets/adaptive_auric_shell.dart';

void main() {
  WidgetsFlutterBinding.ensureInitialized();
  runApp(const AuricAthleticsApp());
}

class AuricAthleticsApp extends StatefulWidget {
  const AuricAthleticsApp({super.key});

  @override
  State<AuricAthleticsApp> createState() => _AuricAthleticsAppState();
}

class _AuricAthleticsAppState extends State<AuricAthleticsApp> {
  final FitnessController _controller = FitnessController();

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  Widget _buildScreen() {
    switch (_controller.activeIndex) {
      case 1:
        return TrainersScreen(controller: _controller);
      case 2:
        return TraineesScreen(controller: _controller);
      case 3:
        return TrainingScreen(controller: _controller);
      case 4:
        return DailyTrackScreen(controller: _controller);
      case 5:
        return GoalsScreen(controller: _controller);
      case 6:
        return NutritionScreen(controller: _controller);
      case 7:
        return HealthScreen(controller: _controller);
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
          title: 'Auric Athletics',
          debugShowCheckedModeBanner: false,
          themeMode: ThemeMode.dark,
          darkTheme: AuricTheme.dark(),
          theme: AuricTheme.dark(),
          home: AdaptiveAuricShell(
            controller: _controller,
            child: _buildScreen(),
          ),
        );
      },
    );
  }
}
