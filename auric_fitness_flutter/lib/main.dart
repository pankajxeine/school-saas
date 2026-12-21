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
  int _index = 0;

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

  void _go(int idx) => setState(() => _index = idx);

  Widget _screen() => switch (_index) {
        0 => OverviewScreen(controller: _controller, onNavigate: _go),
        1 => TrainersScreen(controller: _controller, onOpenTrack: () => _go(4)),
        2 => TraineesScreen(controller: _controller),
        3 => TrainingScreen(controller: _controller),
        4 => DailyTrackScreen(controller: _controller),
        5 => GoalsScreen(controller: _controller),
        6 => NutritionScreen(controller: _controller),
        7 => HealthScreen(controller: _controller),
        _ => OverviewScreen(controller: _controller, onNavigate: _go),
      };

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: _controller,
      builder: (context, _) {
        return MaterialApp(
          title: 'Auric Athletics',
          debugShowCheckedModeBanner: false,
          theme: AuricTheme.dark(),
          darkTheme: AuricTheme.dark(),
          themeMode: ThemeMode.dark,
          home: !_controller.loaded
              ? const Scaffold(
                  body: Center(
                    child: Column(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        CircularProgressIndicator(color: AuricColors.gold),
                        SizedBox(height: 14),
                        Text('Loading Auric Athletics...', style: TextStyle(color: AuricColors.goldInk, fontWeight: FontWeight.w600)),
                      ],
                    ),
                  ),
                )
              : AdaptiveAuricShell(
                  controller: _controller,
                  currentIndex: _index,
                  onSelect: _go,
                  body: _screen(),
                ),
        );
      },
    );
  }
}
