import 'package:flutter/material.dart';
import 'auth/auth_gate.dart';
import 'models/fitness_models.dart';
import 'screens/daily_track_screen.dart';
import 'screens/exercise_library_screen.dart';
import 'screens/goals_screen.dart';
import 'screens/health_screen.dart';
import 'screens/nutrition_screen.dart';
import 'screens/overview_screen.dart';
import 'screens/programs_screen.dart';
import 'screens/records_screen.dart';
import 'screens/trainee_detail_screen.dart';
import 'screens/trainees_screen.dart';
import 'screens/trainer_detail_screen.dart';
import 'screens/trainers_screen.dart';
import 'screens/training_screen.dart';
import 'state/fitness_controller.dart';
import 'theme/auric_theme.dart';
import 'widgets/adaptive_auric_shell.dart';
import 'widgets/splash_screen.dart';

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
  bool _authenticated = false;
  TrainerProfile? _inspectedTrainer;
  TraineeProfile? _inspectedTrainee;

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

  void _go(int idx) => setState(() {
        _index = idx;
        _inspectedTrainer = null;
        _inspectedTrainee = null;
      });

  void _inspectTrainer(TrainerProfile t) => setState(() {
        _index = 1;
        _inspectedTrainer = t;
        _inspectedTrainee = null;
      });

  void _inspectTrainee(TraineeProfile tr) => setState(() {
        _index = 2;
        _inspectedTrainee = tr;
      });

  Widget _screen() {
    if (_inspectedTrainee != null) {
      return TraineeDetailScreen(
        controller: _controller,
        trainee: _inspectedTrainee!,
        onBack: () => setState(() {
          _inspectedTrainee = null;
          if (_inspectedTrainer != null) _index = 1;
        }),
        onOpenTrack: () => _go(4),
      );
    }
    if (_inspectedTrainer != null) {
      return TrainerDetailScreen(
        controller: _controller,
        trainer: _inspectedTrainer!,
        onBack: () => setState(() => _inspectedTrainer = null),
        onOpenTrack: () => _go(4),
        onInspectTrainee: _inspectTrainee,
      );
    }
    return switch (_index) {
      0 => OverviewScreen(controller: _controller, onNavigate: _go),
      1 => TrainersScreen(
          controller: _controller,
          onOpenTrack: () => _go(4),
          onInspectTrainer: _inspectTrainer,
        ),
      2 => TraineesScreen(
          controller: _controller,
          onInspectTrainee: _inspectTrainee,
        ),
      3 => TrainingScreen(controller: _controller),
      4 => DailyTrackScreen(
          controller: _controller,
          onOpenLibrary: () => _go(5),
          onOpenPrograms: () => _go(6),
        ),
      5 => ExerciseLibraryScreen(controller: _controller, onOpenTrack: () => _go(4)),
      6 => ProgramsScreen(controller: _controller, onOpenTrack: () => _go(4)),
      7 => RecordsScreen(controller: _controller),
      8 => GoalsScreen(controller: _controller),
      9 => NutritionScreen(controller: _controller),
      10 => HealthScreen(controller: _controller),
      _ => OverviewScreen(controller: _controller, onNavigate: _go),
    };
  }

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
          home: AuricSplashGate(
            ready: _controller.loaded,
            child: AuricAuthGate(
              isAuthenticated: _authenticated,
              onAuthenticated: (_) => setState(() {
                _authenticated = true;
                _index = 0;
                _inspectedTrainer = null;
                _inspectedTrainee = null;
              }),
              child: AdaptiveAuricShell(
                controller: _controller,
                currentIndex: _index,
                onSelect: _go,
                onSignOut: () => setState(() {
                  _authenticated = false;
                  _index = 0;
                  _inspectedTrainer = null;
                  _inspectedTrainee = null;
                }),
                body: _screen(),
              ),
            ),
          ),
        );
      },
    );
  }
}
