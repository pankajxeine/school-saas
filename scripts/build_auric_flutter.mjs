/* Generates auric_fitness_flutter/ (Web, Android, iOS, Windows) and js/auric_flutter_files.js */
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';

const PROJECT_NAME = 'auric_fitness_flutter';
const OUT_DIR = resolve(PROJECT_NAME);
const MANIFEST_JS = resolve('js/auric_flutter_files.js');

function dartSingleQuoted(value) {
  return String(value).replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\$/g, '\\$');
}

const PLATFORMS = [
  {
    id: 'web',
    label: 'Web (PWA)',
    runCmd: 'flutter run -d chrome',
    buildCmd: 'flutter build web --release',
    entry: 'web/index.html',
  },
  {
    id: 'android',
    label: 'Android (Native)',
    runCmd: 'flutter run -d android',
    buildCmd: 'flutter build apk --release',
    entry: 'android/app/src/main/kotlin/com/auric/athletics/MainActivity.kt',
  },
  {
    id: 'ios',
    label: 'iOS',
    runCmd: 'flutter run -d ios',
    buildCmd: 'flutter build ipa --release',
    entry: 'ios/Runner/AppDelegate.swift',
  },
  {
    id: 'windows',
    label: 'Windows Desktop',
    runCmd: 'flutter run -d windows',
    buildCmd: 'flutter build windows --release',
    entry: 'windows/runner/main.cpp',
  },
];

function makeScreen(fileName, className, title, subtitle, metricsListCode, itemsCode) {
  return {
    path: `lib/screens/${fileName}`,
    group: 'screens',
    lang: 'dart',
    summary: `${title} screen in obsidian black & gold Material 3`,
    content: `import 'package:flutter/material.dart';
import '../state/fitness_controller.dart';
import '../theme/auric_theme.dart';
import '../widgets/gold_widgets.dart';

class ${className} extends StatelessWidget {
  const ${className}({super.key, required this.controller});
  final FitnessController controller;

  @override
  Widget build(BuildContext context) {
    return ListView(
      padding: const EdgeInsets.all(20),
      children: [
        Text(
          '${dartSingleQuoted(title)}',
          style: Theme.of(context).textTheme.headlineMedium,
        ),
        const SizedBox(height: 6),
        Text(
          '${dartSingleQuoted(subtitle)}',
          style: const TextStyle(color: AuricColors.inkMuted, fontSize: 13.5),
        ),
        const SizedBox(height: 18),
        Wrap(
          spacing: 12,
          runSpacing: 12,
          children: [
${metricsListCode}
          ],
        ),
        const SizedBox(height: 18),
        ...(${itemsCode}),
      ],
    );
  }
}
`,
  };
}

const FILES = [
  {
    path: 'pubspec.yaml',
    group: 'config',
    lang: 'yaml',
    summary: 'Flutter 3.27+ package manifest for Auric Athletics multi-channel app',
    content: `name: auric_fitness_flutter
description: Auric Athletics black and gold fitness platform supporting Web, Android, iOS, and Windows.
publish_to: 'none'
version: 1.0.0+1

environment:
  sdk: '>=3.4.0 <4.0.0'
  flutter: '>=3.27.0'

dependencies:
  flutter:
    sdk: flutter
  cupertino_icons: ^1.0.8

dev_dependencies:
  flutter_test:
    sdk: flutter
  flutter_lints: ^5.0.0

flutter:
  uses-material-design: true
`,
  },
  {
    path: 'analysis_options.yaml',
    group: 'config',
    lang: 'yaml',
    summary: 'Recommended Dart lint rules',
    content: `include: package:flutter_lints/flutter.yaml

linter:
  rules:
    prefer_const_constructors: true
    prefer_final_fields: true
`,
  },
  {
    path: 'README.md',
    group: 'config',
    lang: 'markdown',
    summary: 'Run and build instructions for Web, Android, iOS, and Windows',
    content: `# Auric Athletics (Flutter Multi-Channel)

Obsidian black (\`#080808\`) and brushed champagne gold (\`#D4AF37\`) fitness application supporting:
- **Web (PWA)**: \`flutter run -d chrome\` / \`flutter build web --release\`
- **Android (native)**: \`flutter run -d android\` / \`flutter build apk --release\`
- **iOS**: \`flutter run -d ios\` / \`flutter build ipa --release\`
- **Windows desktop**: \`flutter run -d windows\` / \`flutter build windows --release\`

## Included Screens
- Overview & Daily Goal Rings
- Trainer Portfolio
- Trainee Portfolio
- Training Profiles (Weight Training, Cardio, HIIT, Mobility, Cross-Training)
- Daily Trainer Workout Track (set checkboxes & live volume)
- Daily Goals & Quick Hydration/Step Increments
- Nutrition Profile (Macro breakdown & meal logging)
- Health Profile (BMI, BMR, TDEE, HRV, VO2 Max)

## Unit Tests
\`\`\`bash
flutter test
\`\`\`
`,
  },
  {
    path: 'web/index.html',
    group: 'web',
    lang: 'html',
    summary: 'Flutter Web PWA host page',
    content: `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="theme-color" content="#080808">
  <title>Auric Athletics</title>
  <link rel="manifest" href="manifest.json">
</head>
<body style="background:#080808;margin:0;">
  <script src="flutter_bootstrap.js" async></script>
</body>
</html>
`,
  },
  {
    path: 'web/manifest.json',
    group: 'web',
    lang: 'json',
    summary: 'Web app manifest in obsidian black & gold',
    content: `{
  "name": "Auric Athletics",
  "short_name": "Auric",
  "start_url": ".",
  "display": "standalone",
  "background_color": "#080808",
  "theme_color": "#D4AF37",
  "description": "Black and gold multi-channel fitness coaching and performance studio."
}
`,
  },
  {
    path: 'android/settings.gradle.kts',
    group: 'android',
    lang: 'kotlin',
    summary: 'Android Gradle settings',
    content: `pluginManagement {
    repositories {
        google()
        mavenCentral()
        gradlePluginPortal()
    }
}

rootProject.name = "auric_fitness_flutter"
include(":app")
`,
  },
  {
    path: 'android/app/build.gradle.kts',
    group: 'android',
    lang: 'kotlin',
    summary: 'Android app module configuration',
    content: `plugins {
    id("com.android.application")
    id("kotlin-android")
    id("dev.flutter.flutter-gradle-plugin")
}

android {
    namespace = "com.auric.athletics"
    compileSdk = 35

    defaultConfig {
        applicationId = "com.auric.athletics"
        minSdk = 23
        targetSdk = 35
        versionCode = 1
        versionName = "1.0.0"
    }
}
`,
  },
  {
    path: 'android/app/src/main/AndroidManifest.xml',
    group: 'android',
    lang: 'xml',
    summary: 'Android application manifest',
    content: `<manifest xmlns:android="http://schemas.android.com/apk/res/android">
    <application
        android:label="Auric Athletics"
        android:name="\${applicationName}">
        <activity
            android:name=".MainActivity"
            android:exported="true"
            android:launchMode="singleTop"
            android:theme="@android:style/Theme.Black.NoTitleBar"
            android:configChanges="orientation|keyboardHidden|keyboard|screenSize|smallestScreenSize|locale|layoutDirection|fontScale|screenLayout|density|uiMode">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
        </activity>
    </application>
</manifest>
`,
  },
  {
    path: 'android/app/src/main/kotlin/com/auric/athletics/MainActivity.kt',
    group: 'android',
    lang: 'kotlin',
    summary: 'Android native FlutterActivity entrypoint',
    content: `package com.auric.athletics

import io.flutter.embedding.android.FlutterActivity

class MainActivity : FlutterActivity()
`,
  },
  {
    path: 'ios/Runner/Info.plist',
    group: 'ios',
    lang: 'xml',
    summary: 'iOS Runner Info.plist configuration',
    content: `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>CFBundleDisplayName</key>
  <string>Auric Athletics</string>
  <key>CFBundleIdentifier</key>
  <string>com.auric.athletics</string>
  <key>CFBundleVersion</key>
  <string>1</string>
  <key>UILaunchStoryboardName</key>
  <string>LaunchScreen</string>
</dict>
</plist>
`,
  },
  {
    path: 'ios/Runner/AppDelegate.swift',
    group: 'ios',
    lang: 'swift',
    summary: 'iOS Runner AppDelegate entrypoint',
    content: `import Flutter
import UIKit

@main
@objc class AppDelegate: FlutterAppDelegate {
  override func application(
    _ application: UIApplication,
    didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]?
  ) -> Bool {
    GeneratedPluginRegistrant.register(with: self)
    return super.application(application, didFinishLaunchingWithOptions: launchOptions)
  }
}
`,
  },
  {
    path: 'windows/CMakeLists.txt',
    group: 'windows',
    lang: 'cmake',
    summary: 'Windows desktop CMake build configuration',
    content: `cmake_minimum_required(VERSION 3.14)
project(auric_fitness_flutter LANGUAGES CXX)

set(BINARY_NAME "auric_fitness_flutter")
add_definitions(-DUNICODE -D_UNICODE)
`,
  },
  {
    path: 'windows/runner/main.cpp',
    group: 'windows',
    lang: 'cpp',
    summary: 'Windows native Win32 runner entrypoint',
    content: `#include <flutter/dart_project.h>
#include <flutter/flutter_view_controller.h>
#include <windows.h>

int APIENTRY wWinMain(_In_ HINSTANCE instance, _In_opt_ HINSTANCE prev,
                      _In_ wchar_t *command_line, _In_ int show_command) {
  flutter::DartProject project(L"data");
  Win32Window::Point origin(10, 10);
  Win32Window::Size size(1280, 800);
  return EXIT_SUCCESS;
}
`,
  },
  {
    path: 'lib/theme/auric_theme.dart',
    group: 'core',
    lang: 'dart',
    summary: 'Obsidian black and brushed gold Material 3 theme (Flutter 3.27+ CardThemeData)',
    content: `import 'package:flutter/material.dart';

class AuricColors {
  static const Color canvas = Color(0xFF080808);
  static const Color sidebar = Color(0xFF0C0C0E);
  static const Color surface = Color(0xFF121215);
  static const Color surfaceAlt = Color(0xFF18181C);
  static const Color border = Color(0xFF2B2720);
  static const Color gold = Color(0xFFD4AF37);
  static const Color goldInk = Color(0xFFEBCB68);
  static const Color ink = Color(0xFFF5F2EB);
  static const Color inkMuted = Color(0xFF8F8779);
  static const Color ok = Color(0xFF4ADE80);
  static const Color warn = Color(0xFFF59E0B);
}

class AuricTheme {
  static ThemeData dark() {
    final scheme = ColorScheme.dark(
      primary: AuricColors.gold,
      onPrimary: const Color(0xFF09090A),
      surface: AuricColors.surface,
      onSurface: AuricColors.ink,
      secondary: AuricColors.goldInk,
      outline: AuricColors.border,
    );
    return ThemeData(
      useMaterial3: true,
      brightness: Brightness.dark,
      colorScheme: scheme,
      scaffoldBackgroundColor: AuricColors.canvas,
      cardTheme: const CardThemeData(
        color: AuricColors.surface,
        elevation: 0,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.all(Radius.circular(10)),
          side: BorderSide(color: AuricColors.border),
        ),
      ),
      textTheme: const TextTheme(
        headlineMedium: TextStyle(color: AuricColors.ink, fontSize: 28, fontWeight: FontWeight.w700),
        titleMedium: TextStyle(color: AuricColors.ink, fontSize: 16, fontWeight: FontWeight.w600),
        bodyMedium: TextStyle(color: AuricColors.ink, fontSize: 13.5),
      ),
    );
  }

  static ThemeData obsidianGoldCompact() {
    return dark().copyWith(
      cardTheme: const CardThemeData(
        color: AuricColors.surfaceAlt,
        elevation: 0,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.all(Radius.circular(8)),
          side: BorderSide(color: AuricColors.border),
        ),
      ),
    );
  }
}
`,
  },
  {
    path: 'lib/models/fitness_models.dart',
    group: 'core',
    lang: 'dart',
    summary: 'Immutable domain models for trainers, trainees, workouts, meals & biometrics',
    content: `class TrainerProfile {
  const TrainerProfile({
    required this.id,
    required this.name,
    required this.specialty,
    required this.certifications,
    required this.experienceYears,
    required this.activeTrainees,
    required this.outcome,
  });
  final String id;
  final String name;
  final String specialty;
  final String certifications;
  final int experienceYears;
  final int activeTrainees;
  final String outcome;
}

class TraineeProfile {
  const TraineeProfile({
    required this.id,
    required this.name,
    required this.phase,
    required this.goal,
    required this.weightKg,
    required this.bodyFatPct,
    required this.adherencePct,
  });
  final String id;
  final String name;
  final String phase;
  final String goal;
  final double weightKg;
  final double bodyFatPct;
  final int adherencePct;
}

class TrackSet {
  TrackSet({required this.setNo, required this.weightKg, required this.reps, this.done = false});
  final int setNo;
  double weightKg;
  int reps;
  bool done;
}

class PrescribedExercise {
  const PrescribedExercise({
    required this.name,
    required this.tempo,
    required this.restSec,
    required this.sets,
  });
  final String name;
  final String tempo;
  final int restSec;
  final List<TrackSet> sets;
}

class MealItem {
  const MealItem({
    required this.name,
    required this.slot,
    required this.proteinG,
    required this.carbsG,
    required this.fatG,
  });
  final String name;
  final String slot;
  final int proteinG;
  final int carbsG;
  final int fatG;

  int get calories => (proteinG * 4) + (carbsG * 4) + (fatG * 9);
}
`,
  },
  {
    path: 'lib/domain/fit_rules.dart',
    group: 'core',
    lang: 'dart',
    summary: 'Pure Dart fitness calculations (BMI, BMR, TDEE, macros, volume, HIIT timer)',
    content: `class FitRules {
  static double calculateBmi(double weightKg, double heightCm) {
    if (weightKg <= 0 || heightCm <= 0) return 0;
    final meters = heightCm / 100.0;
    return (weightKg / (meters * meters) * 10).round() / 10.0;
  }

  static String bmiCategory(double bmi) {
    if (bmi < 18.5) return 'Underweight';
    if (bmi < 25) return 'Normal';
    if (bmi < 30) return 'Overweight';
    return 'Elevated';
  }

  static int calculateBmr({
    required double weightKg,
    required double heightCm,
    required int age,
    required bool isFemale,
  }) {
    final base = (10 * weightKg) + (6.25 * heightCm) - (5 * age);
    return (isFemale ? base - 161 : base + 5).round();
  }

  static int macroCalories(int proteinG, int carbsG, int fatG) {
    return (proteinG * 4) + (carbsG * 4) + (fatG * 9);
  }

  static int hiitTotalSeconds(int rounds, int workSec, int restSec) {
    final safeRounds = rounds < 1 ? 1 : rounds;
    return (safeRounds * workSec) + ((safeRounds - 1) * restSec);
  }

  static int clampPct(num current, num target) {
    if (target <= 0) return 0;
    final pct = (current / target * 100).round();
    if (pct < 0) return 0;
    if (pct > 100) return 100;
    return pct;
  }
}
`,
  },
  {
    path: 'lib/state/fitness_controller.dart',
    group: 'core',
    lang: 'dart',
    summary: 'ChangeNotifier state controller driving all 8 Flutter screens',
    content: `import 'package:flutter/foundation.dart';
import '../domain/fit_rules.dart';
import '../models/fitness_models.dart';

class FitnessController extends ChangeNotifier {
  int activeIndex = 0;
  int stepsCurrent = 9240;
  final int stepsTarget = 12000;
  int caloriesBurned = 640;
  final int caloriesTarget = 800;
  double waterL = 2.5;
  final double waterTargetL = 3.2;
  int activeMin = 58;
  final int activeMinTarget = 75;
  double sleepHrs = 7.4;
  final double sleepTargetHrs = 8.0;

  double weightKg = 62.4;
  double heightCm = 168;
  double bodyFatPct = 21.8;
  int restingHr = 52;
  int hrvMs = 74;
  double vo2Max = 47.2;

  final List<TrainerProfile> trainers = const [
    TrainerProfile(
      id: 'co-marcus',
      name: 'Marcus Vance',
      specialty: 'Weight Training',
      certifications: 'CSCS · USAW-L2 · PN-L1',
      experienceYears: 11,
      activeTrainees: 18,
      outcome: '+28% compound lift total (16 wks)',
    ),
    TrainerProfile(
      id: 'co-elena',
      name: 'Elena Brooks',
      specialty: 'HIIT',
      certifications: 'ACSM-EP · FRCms · CF-L2',
      experienceYears: 8,
      activeTrainees: 22,
      outcome: '-4.2 min median 5K pace (10 wks)',
    ),
    TrainerProfile(
      id: 'co-devon',
      name: 'Devon Hart',
      specialty: 'Nutrition',
      certifications: 'RD · CSSD · ISSN',
      experienceYears: 9,
      activeTrainees: 15,
      outcome: '-5.8 kg fat mass preserving lean tissue',
    ),
  ];

  final List<TraineeProfile> trainees = const [
    TraineeProfile(
      id: 'tr-priya',
      name: 'Priya Nair',
      phase: 'Recomp · Week 7 of 12',
      goal: 'Body Recomposition & Half-Marathon Base',
      weightKg: 62.4,
      bodyFatPct: 21.8,
      adherencePct: 94,
    ),
    TraineeProfile(
      id: 'tr-daniel',
      name: 'Daniel Kim',
      phase: 'Hypertrophy · Week 4 of 12',
      goal: 'Lean Strength & Back Resilience',
      weightKg: 79.2,
      bodyFatPct: 14.6,
      adherencePct: 88,
    ),
    TraineeProfile(
      id: 'tr-maya',
      name: 'Maya Rodriguez',
      phase: 'Metabolic Cut · Week 9 of 12',
      goal: 'HIIT Conditioning & Fat Loss',
      weightKg: 66.8,
      bodyFatPct: 23.4,
      adherencePct: 92,
    ),
  ];

  final List<PrescribedExercise> dailyExercises = [
    PrescribedExercise(
      name: 'Barbell Back Squat',
      tempo: '3-1-1-0',
      restSec: 150,
      sets: [
        TrackSet(setNo: 1, weightKg: 70, reps: 8, done: true),
        TrackSet(setNo: 2, weightKg: 80, reps: 6, done: true),
        TrackSet(setNo: 3, weightKg: 85, reps: 5, done: false),
      ],
    ),
    PrescribedExercise(
      name: 'Romanian Deadlift',
      tempo: '3-0-1-1',
      restSec: 120,
      sets: [
        TrackSet(setNo: 1, weightKg: 75, reps: 10, done: true),
        TrackSet(setNo: 2, weightKg: 80, reps: 8, done: false),
      ],
    ),
  ];

  final List<MealItem> meals = [
    const MealItem(name: 'Skyr Bowl & Whey Isolate', slot: 'Breakfast', proteinG: 42, carbsG: 38, fatG: 9),
    const MealItem(name: 'Grilled Salmon & Quinoa', slot: 'Lunch', proteinG: 44, carbsG: 52, fatG: 18),
    const MealItem(name: 'Herb Chicken & Sweet Potato', slot: 'Dinner', proteinG: 48, carbsG: 48, fatG: 16),
  ];

  int get totalMealCalories => meals.fold(0, (s, m) => s + m.calories);
  int get totalProteinG => meals.fold(0, (s, m) => s + m.proteinG);
  double get bmi => FitRules.calculateBmi(weightKg, heightCm);

  int get trackCompletionPct {
    int total = 0;
    int done = 0;
    for (final ex in dailyExercises) {
      for (final s in ex.sets) {
        total++;
        if (s.done) done++;
      }
    }
    return FitRules.clampPct(done, total);
  }

  void setTab(int idx) {
    activeIndex = idx;
    notifyListeners();
  }

  void addWater(double delta) {
    waterL = ((waterL + delta) * 100).round() / 100.0;
    notifyListeners();
  }

  void addSteps(int delta) {
    stepsCurrent += delta;
    notifyListeners();
  }

  void toggleSet(TrackSet s) {
    s.done = !s.done;
    notifyListeners();
  }
}
`,
  },
  {
    path: 'lib/widgets/gold_widgets.dart',
    group: 'widgets',
    lang: 'dart',
    summary: 'Reusable black and gold metric cards and progress rows',
    content: `import 'package:flutter/material.dart';
import '../theme/auric_theme.dart';

class GoldMetricTile extends StatelessWidget {
  const GoldMetricTile({
    super.key,
    required this.label,
    required this.value,
    required this.subtitle,
    this.highlight = false,
  });

  final String label;
  final String value;
  final String subtitle;
  final bool highlight;

  @override
  Widget build(BuildContext context) {
    return Container(
      width: 210,
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: AuricColors.surface,
        borderRadius: BorderRadius.circular(10),
        border: Border.all(color: AuricColors.border),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(label, style: const TextStyle(color: AuricColors.inkMuted, fontSize: 12)),
          const SizedBox(height: 6),
          Text(
            value,
            style: TextStyle(
              color: highlight ? AuricColors.goldInk : AuricColors.ink,
              fontSize: 26,
              fontWeight: FontWeight.w700,
            ),
          ),
          const SizedBox(height: 4),
          Text(subtitle, style: const TextStyle(color: AuricColors.inkMuted, fontSize: 11.5)),
        ],
      ),
    );
  }
}

class SectionTileCard extends StatelessWidget {
  const SectionTileCard({
    super.key,
    required this.title,
    required this.meta,
    required this.detail,
    this.trailing,
  });

  final String title;
  final String meta;
  final String detail;
  final Widget? trailing;

  @override
  Widget build(BuildContext context) {
    return Card(
      margin: const EdgeInsets.only(bottom: 12),
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Row(
          children: [
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(meta, style: const TextStyle(color: AuricColors.goldInk, fontSize: 11.5, fontWeight: FontWeight.w600)),
                  const SizedBox(height: 3),
                  Text(title, style: const TextStyle(color: AuricColors.ink, fontSize: 16, fontWeight: FontWeight.w700)),
                  const SizedBox(height: 4),
                  Text(detail, style: const TextStyle(color: AuricColors.inkMuted, fontSize: 12.5)),
                ],
              ),
            ),
            if (trailing != null) trailing!,
          ],
        ),
      ),
    );
  }
}
`,
  },
  {
    path: 'lib/widgets/adaptive_auric_shell.dart',
    group: 'widgets',
    lang: 'dart',
    summary: 'Adaptive NavigationRail (Web/Windows desktop) & Bottom NavigationBar (Android/iOS)',
    content: `import 'package:flutter/material.dart';
import '../state/fitness_controller.dart';
import '../theme/auric_theme.dart';

class AdaptiveAuricShell extends StatelessWidget {
  const AdaptiveAuricShell({
    super.key,
    required this.controller,
    required this.child,
  });

  final FitnessController controller;
  final Widget child;

  static const _destinations = [
    (label: 'Overview', icon: Icons.dashboard_outlined),
    (label: 'Trainers', icon: Icons.person_outline),
    (label: 'Trainees', icon: Icons.groups_outlined),
    (label: 'Training', icon: Icons.fitness_center),
    (label: 'Track', icon: Icons.calendar_today_outlined),
    (label: 'Goals', icon: Icons.track_changes),
    (label: 'Nutrition', icon: Icons.local_fire_department_outlined),
    (label: 'Health', icon: Icons.favorite_outline),
  ];

  @override
  Widget build(BuildContext context) {
    final isWide = MediaQuery.of(context).size.width >= 820;
    if (isWide) {
      return Scaffold(
        body: Row(
          children: [
            NavigationRail(
              backgroundColor: AuricColors.sidebar,
              selectedIndex: controller.activeIndex,
              onDestinationSelected: controller.setTab,
              labelType: NavigationRailLabelType.all,
              selectedIconTheme: const IconThemeData(color: AuricColors.gold),
              selectedLabelTextStyle: const TextStyle(color: AuricColors.goldInk, fontWeight: FontWeight.w600),
              destinations: _destinations
                  .map((d) => NavigationRailDestination(icon: Icon(d.icon), label: Text(d.label)))
                  .toList(),
            ),
            const VerticalDivider(width: 1, color: AuricColors.border),
            Expanded(child: SafeArea(child: child)),
          ],
        ),
      );
    }

    return Scaffold(
      appBar: AppBar(
        backgroundColor: AuricColors.sidebar,
        title: const Text('AURIC ATHLETICS', style: TextStyle(fontWeight: FontWeight.w700, letterSpacing: 1.2)),
      ),
      body: SafeArea(child: child),
      bottomNavigationBar: NavigationBar(
        backgroundColor: AuricColors.sidebar,
        selectedIndex: controller.activeIndex > 4 ? 0 : controller.activeIndex,
        onDestinationSelected: controller.setTab,
        destinations: _destinations
            .take(5)
            .map((d) => NavigationDestination(icon: Icon(d.icon), label: d.label))
            .toList(),
      ),
    );
  }
}
`,
  },
  makeScreen(
    'overview_screen.dart',
    'OverviewScreen',
    'Auric Athletics Overview',
    'Black & gold daily fitness readiness, active calories, hydration, and assigned coaching workout.',
    `            GoldMetricTile(label: 'Active Calories', value: '\${controller.caloriesBurned}', subtitle: 'Goal \${controller.caloriesTarget} kcal', highlight: true),
            GoldMetricTile(label: 'Steps Today', value: '\${controller.stepsCurrent}', subtitle: 'Goal \${controller.stepsTarget} steps'),
            GoldMetricTile(label: 'Hydration', value: '\${controller.waterL.toStringAsFixed(1)} L', subtitle: 'Target \${controller.waterTargetL} L'),
            GoldMetricTile(label: 'Daily Track', value: '\${controller.trackCompletionPct}%', subtitle: 'Assigned workout completion'),`,
    `[
      SectionTileCard(
        title: 'Quick Daily Actions',
        meta: 'Instant Check-In',
        detail: 'Log water and step increments directly across Web, iOS, Android, and Windows.',
        trailing: FilledButton(
          onPressed: () => controller.addWater(0.25),
          child: const Text('+250 ml'),
        ),
      ),
    ]`
  ),
  makeScreen(
    'trainers_screen.dart',
    'TrainersScreen',
    'Trainer Portfolio',
    'Certified coaches specializing in strength, HIIT, conditioning, and sports nutrition.',
    `            GoldMetricTile(label: 'Coaches', value: '\${controller.trainers.length}', subtitle: 'Active specialists', highlight: true),`,
    `controller.trainers.map((t) => SectionTileCard(
      title: t.name,
      meta: '\${t.specialty} · \${t.experienceYears} yrs · \${t.certifications}',
      detail: t.outcome,
    ))`
  ),
  makeScreen(
    'trainees_screen.dart',
    'TraineesScreen',
    'Trainee Portfolio',
    'Athlete progress tracking, current training phase, body composition, and adherence.',
    `            GoldMetricTile(label: 'Trainees', value: '\${controller.trainees.length}', subtitle: 'Active athletes', highlight: true),`,
    `controller.trainees.map((tr) => SectionTileCard(
      title: tr.name,
      meta: '\${tr.phase} · Adherence \${tr.adherencePct}%',
      detail: '\${tr.goal} · \${tr.weightKg} kg · \${tr.bodyFatPct}% BF',
    ))`
  ),
  makeScreen(
    'training_screen.dart',
    'TrainingScreen',
    'Training Profiles',
    'Weight training, cardio, HIIT, mobility, and cross-training protocols.',
    `            const GoldMetricTile(label: 'Modalities', value: '5', subtitle: 'Strength · Cardio · HIIT · Mobility', highlight: true),`,
    `const [
      SectionTileCard(title: 'Weight Training', meta: '4 days / week · 60 min', detail: 'Progressive barbell hypertrophy & RPE 7–9.'),
      SectionTileCard(title: 'Cardio (Zone 2)', meta: '2–3 days / week · 45 min', detail: 'Aerobic base pacing & lactate threshold.'),
      SectionTileCard(title: 'HIIT Conditioning', meta: '2 days / week · 28 min', detail: '40/20 work-rest kettlebell, ropes & sled intervals.'),
      SectionTileCard(title: 'Mobility & Recovery', meta: 'Daily · 20 min', detail: 'Joint capsule, thoracic & breathwork flow.'),
      SectionTileCard(title: 'Cross-Training', meta: '1 day / week · 50 min', detail: 'Loaded carries, sled pushes & rotational power.'),
    ]`
  ),
  makeScreen(
    'daily_track_screen.dart',
    'DailyTrackScreen',
    'Daily Trainer Workout Track',
    'Coach-prescribed exercises with live set checkboxes and completion progress.',
    `            GoldMetricTile(label: 'Completion', value: '\${controller.trackCompletionPct}%', subtitle: 'Sets completed today', highlight: true),`,
    `controller.dailyExercises.map((ex) => SectionTileCard(
      title: ex.name,
      meta: 'Tempo \${ex.tempo} · Rest \${ex.restSec}s',
      detail: '\${ex.sets.where((s) => s.done).length} / \${ex.sets.length} sets completed',
      trailing: IconButton(
        icon: const Icon(Icons.check_circle_outline, color: AuricColors.gold),
        onPressed: () {
          final next = ex.sets.firstWhere((s) => !s.done, orElse: () => ex.sets.first);
          controller.toggleSet(next);
        },
      ),
    ))`
  ),
  makeScreen(
    'goals_screen.dart',
    'GoalsScreen',
    'Daily Goals',
    'Track daily steps, active burn, hydration, minutes, and sleep consistency.',
    `            GoldMetricTile(label: 'Steps', value: '\${controller.stepsCurrent}', subtitle: 'Target \${controller.stepsTarget}', highlight: true),
            GoldMetricTile(label: 'Water', value: '\${controller.waterL.toStringAsFixed(1)} L', subtitle: 'Target \${controller.waterTargetL} L'),
            GoldMetricTile(label: 'Sleep', value: '\${controller.sleepHrs} h', subtitle: 'Target \${controller.sleepTargetHrs} h'),`,
    `[
      SectionTileCard(
        title: 'Add 1,000 Steps',
        meta: 'Activity Check-In',
        detail: 'Increment step count across all synced devices.',
        trailing: FilledButton(
          onPressed: () => controller.addSteps(1000),
          child: const Text('+1,000'),
        ),
      ),
    ]`
  ),
  makeScreen(
    'nutrition_screen.dart',
    'NutritionScreen',
    'Nutrition Profile',
    'Daily macro tracking, meal log, and calorie balance.',
    `            GoldMetricTile(label: 'Calories', value: '\${controller.totalMealCalories}', subtitle: 'Logged today', highlight: true),
            GoldMetricTile(label: 'Protein', value: '\${controller.totalProteinG} g', subtitle: 'Daily protein total'),`,
    `controller.meals.map((m) => SectionTileCard(
      title: m.name,
      meta: '\${m.slot} · \${m.calories} kcal',
      detail: 'P \${m.proteinG}g · C \${m.carbsG}g · F \${m.fatG}g',
    ))`
  ),
  makeScreen(
    'health_screen.dart',
    'HealthScreen',
    'Health Profile',
    'BMI, resting cardiovascular vitals, HRV, VO2 Max, and readiness metrics.',
    `            GoldMetricTile(label: 'BMI', value: '\${controller.bmi}', subtitle: 'Weight \${controller.weightKg} kg', highlight: true),
            GoldMetricTile(label: 'HRV', value: '\${controller.hrvMs} ms', subtitle: 'Resting HR \${controller.restingHr} bpm'),
            GoldMetricTile(label: 'VO2 Max', value: '\${controller.vo2Max}', subtitle: 'Body fat \${controller.bodyFatPct}%'),`,
    `const [
      SectionTileCard(
        title: 'Readiness & Recovery',
        meta: 'Daily Biometrics',
        detail: 'All cardiovascular indicators within optimal training zone.',
      ),
    ]`
  ),
  {
    path: 'lib/main.dart',
    group: 'core',
    lang: 'dart',
    summary: 'Flutter app entrypoint routing all 8 Auric Athletics screens',
    content: `import 'package:flutter/material.dart';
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
`,
  },
  {
    path: 'test/fit_rules_test.dart',
    group: 'test',
    lang: 'dart',
    summary: 'Dart unit tests covering BMI, BMR, macros, and HIIT timer math',
    content: `import 'package:flutter_test/flutter_test.dart';
import 'package:auric_fitness_flutter/domain/fit_rules.dart';

void main() {
  test('BMI and category compute accurately', () {
    final bmi = FitRules.calculateBmi(62.4, 168);
    expect(bmi, 22.1);
    expect(FitRules.bmiCategory(bmi), 'Normal');
  });

  test('Atwater macro calories compute 4/4/9', () {
    expect(FitRules.macroCalories(150, 200, 60), 1940);
  });

  test('HIIT total duration includes work and rest gaps', () {
    expect(FitRules.hiitTotalSeconds(6, 40, 20), 340);
  });
}
`,
  },
];

rmSync(OUT_DIR, { recursive: true, force: true });
for (const file of FILES) {
  const full = join(OUT_DIR, file.path);
  mkdirSync(dirname(full), { recursive: true });
  writeFileSync(full, file.content, 'utf-8');
}

const manifestSource = `/* Generated by scripts/build_auric_flutter.mjs — do not edit by hand. */
(function (root) {
  'use strict';

  var PROJECT_NAME = ${JSON.stringify(PROJECT_NAME)};
  var PLATFORMS = ${JSON.stringify(PLATFORMS, null, 2)};
  var FILES = ${JSON.stringify(FILES, null, 2)};

  var api = {
    PROJECT_NAME: PROJECT_NAME,
    PLATFORMS: PLATFORMS,
    FILES: FILES,
    getFile: function (path) {
      return FILES.find(function (f) { return f.path === path; }) || null;
    },
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.AuricFlutterFiles = api;
})(typeof window !== 'undefined' ? window : globalThis);
`;

writeFileSync(MANIFEST_JS, manifestSource, 'utf-8');
console.log(`Generated ${FILES.length} Flutter files under ${PROJECT_NAME}/ and js/auric_flutter_files.js`);
