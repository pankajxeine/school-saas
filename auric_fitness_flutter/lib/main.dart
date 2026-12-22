import 'package:flutter/material.dart';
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
          home: !_controller.loaded
              ? Scaffold(
                  body: Container(
                    decoration: const BoxDecoration(
                      gradient: RadialGradient(
                        center: Alignment(0, -0.2),
                        radius: 0.9,
                        colors: [Color(0xFF1A150D), AuricColors.canvas],
                      ),
                    ),
                    child: Center(
                      child: Column(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Container(
                            width: 48,
                            height: 48,
                            decoration: BoxDecoration(
                              gradient: AuricGradients.goldMetal,
                              borderRadius: BorderRadius.circular(12),
                            ),
                            alignment: Alignment.center,
                            child: const Text(
                              'A',
                              style: TextStyle(fontSize: 26, fontWeight: FontWeight.w800, color: AuricColors.inkInverse, letterSpacing: -0.5),
                            ),
                          ),
                          const SizedBox(height: 18),
                          const Text(
                            'AURIC ATHLETICS',
                            style: TextStyle(fontSize: 16, fontWeight: FontWeight.w700, letterSpacing: 4.2, color: AuricColors.goldInk),
                          ),
                          const SizedBox(height: 6),
                          const Text(
                            'Private Performance Studio',
                            style: TextStyle(fontSize: 12.5, color: AuricColors.inkMuted, letterSpacing: 0.6),
                          ),
                          const SizedBox(height: 22),
                          const SizedBox(
                            width: 140,
                            child: LinearProgressIndicator(
                              minHeight: 2,
                              backgroundColor: AuricColors.border,
                              valueColor: AlwaysStoppedAnimation<Color>(AuricColors.gold),
                            ),
                          ),
                        ],
                      ),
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
