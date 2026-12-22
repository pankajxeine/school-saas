#!/usr/bin/env node
/* Single-source-of-truth generator for auric_fitness_flutter/ AND js/auric_flutter_files.js */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { addAuricExerciseCatalog } from './auric_exercise_catalog.mjs';
import { addAuricWidgets } from './auric_widgets.mjs';
import { addAuricScreens } from './auric_screens.mjs';
import { addAuricExtraScreens } from './auric_extra_screens.mjs';

const ROOT = process.cwd();
const OUT_DIR = path.join(ROOT, 'auric_fitness_flutter');
const MANIFEST_JS = path.join(ROOT, 'js', 'auric_flutter_files.js');

/* Load real web preview seed directly from FitStore via Node vm */
function loadAuricSeed() {
  const ctx = {
    window: {},
    globalThis: {},
    console,
    Date,
    Math,
    Object,
    Array,
    JSON,
    Number,
    String,
    Boolean,
    RegExp,
    localStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
  };
  ctx.window = ctx;
  ctx.globalThis = ctx;
  vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'js', 'fit_rules.js'), 'utf8'), ctx);
  vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'js', 'fit_store.js'), 'utf8'), ctx);
  const raw = JSON.parse(JSON.stringify(ctx.FitStore.getState()));
  delete raw.assets;
  return raw;
}

const seedData = loadAuricSeed();

const PLATFORMS = [
  { id: 'web', label: 'Web (PWA)', runCmd: 'flutter run -d chrome', buildCmd: 'flutter build web --release', entry: 'web/index.html' },
  { id: 'android', label: 'Android (Native)', runCmd: 'flutter run -d android', buildCmd: 'flutter build apk --release', entry: 'android/app/src/main/kotlin/com/auric/athletics/MainActivity.kt' },
  { id: 'ios', label: 'iOS', runCmd: 'flutter run -d ios', buildCmd: 'flutter build ipa --release', entry: 'ios/Runner/AppDelegate.swift' },
  { id: 'windows', label: 'Windows Desktop', runCmd: 'flutter run -d windows', buildCmd: 'flutter build windows --release', entry: 'windows/runner/main.cpp' },
];

const FILES = [];
function add(relPath, group, lang, summary, content) {
  FILES.push({ path: relPath, group, lang, summary, content: content.trimStart() });
}

function addBinary(relPath, group, summary, srcPath) {
  const buf = fs.readFileSync(srcPath);
  FILES.push({ path: relPath, group, lang: 'jpg', summary, encoding: 'base64', content: buf.toString('base64') });
}

/* ---------- Bundled Studio Photography Assets (optimized, ~143 KB total) ---------- */
const ASSETS_DIR = path.join(ROOT, 'scripts', 'auric_assets');
if (fs.existsSync(ASSETS_DIR)) {
  addBinary('assets/images/hero_studio.jpg', 'assets', 'Obsidian & gold luxury athletic studio hero photograph', path.join(ASSETS_DIR, 'hero_studio.jpg'));
  addBinary('assets/images/training_hiit.jpg', 'assets', 'Moody editorial HIIT conditioning studio backdrop', path.join(ASSETS_DIR, 'training_hiit.jpg'));
  addBinary('assets/images/trainer_marcus.jpg', 'assets', 'Head strength coach Marcus Vance studio portrait', path.join(ASSETS_DIR, 'trainer_marcus.jpg'));
  addBinary('assets/images/trainer_elena.jpg', 'assets', 'Performance & HIIT coach Elena Brooks studio portrait', path.join(ASSETS_DIR, 'trainer_elena.jpg'));
  addBinary('assets/images/trainee_priya.jpg', 'assets', 'Featured athlete Priya Nair studio portrait', path.join(ASSETS_DIR, 'trainee_priya.jpg'));
}

/* ---------- Config & Docs ---------- */
add('pubspec.yaml', 'config', 'yaml', 'Flutter 3.27+ package manifest with bundled mock JSON dataset & studio photography assets', `
name: auric_fitness_flutter
description: Auric Athletics luxury black and champagne-gold fitness platform supporting Web, Android, iOS, and Windows with studio photography and bundled mock JSON API.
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
  assets:
    - assets/data/
    - assets/images/
`);

add('analysis_options.yaml', 'config', 'yaml', 'Recommended Dart lint rules', `
include: package:flutter_lints/flutter.yaml

linter:
  rules:
    prefer_const_constructors: true
    prefer_final_fields: true
`);

add('README.md', 'config', 'markdown', 'Run and build instructions for Web, Android, iOS, and Windows', `
# Auric Athletics (Flutter Multi-Channel)

Full black (\`#080808\`) and brushed champagne gold (\`#D4AF37\`) fitness application matching the Auric Athletics web preview, backed by a bundled JSON dataset (\`assets/data/auric_seed.json\`) and async mock API layer (\`lib/services/mock_fitness_api.dart\`).

## Supported Channels
- **Web (PWA)**: \`flutter run -d chrome\` / \`flutter build web --release\`
- **Android (native)**: \`flutter run -d android\` / \`flutter build apk --release\`
- **iOS**: \`flutter run -d ios\` / \`flutter build ipa --release\`
- **Windows desktop**: \`flutter run -d windows\` / \`flutter build windows --release\`

## Complete Screens (8)
1. **Overview** — Obsidian & gold hero banner, 4 KPIs, 6 circular progress rings, today's trainer track, and 7-day brushed-gold weekly bar chart.
2. **Trainer Portfolio** — Specialty filters, coach cards, Inspect Coach modal, and Add Trainer modal.
3. **Trainee Portfolio** — Athlete cards with PRs & body composition, Set Active switcher, Inspect modal, and Add Trainee modal.
4. **Training Profiles & Fitness Track** — Live HIIT Interval Timer, modality filters, 5 training blueprints, searchable Table/Card workout log, and Log Workout modal.
5. **Daily Trainer Workout Track** — Trainee/Trainer toggle, 7-day strip, interactive set checkboxes & weight/rep steppers, live volume, Add Exercise & Sign-Off modals.
6. **Daily Goals** — Quick check-ins, 6 circular progress rings, 7-day consistency bars, and Edit Targets modal.
7. **Nutrition Profile** — Live TDEE macro presets, searchable Table/Card meal log, macro progress bars, daily supplements checklist, and Add Meal modal.
8. **Health Profile & Biometrics** — BMI, BMR, TDEE, VO2 Max, RHR, HRV, readiness, clinical notes, check-in log, and Update Biometrics modal.

## Unit Tests
\`\`\`bash
flutter test
\`\`\`
`);

/* ---------- Bundled Seed JSON ---------- */
add('assets/data/auric_seed.json', 'assets', 'json', 'Real Auric Athletics mock JSON dataset (trainers, trainees, training profiles, workouts, 7-day tracks, goals, nutrition, health)', JSON.stringify(seedData, null, 2) + '\n');

/* ---------- Platform Runners ---------- */
add('web/index.html', 'web', 'html', 'Flutter Web PWA host page', `
<!DOCTYPE html>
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
`);

add('web/manifest.json', 'web', 'json', 'Web app manifest in obsidian black & gold', `
{
  "name": "Auric Athletics",
  "short_name": "Auric",
  "start_url": ".",
  "display": "standalone",
  "background_color": "#080808",
  "theme_color": "#D4AF37",
  "description": "Black and gold multi-channel fitness coaching and performance studio."
}
`);

add('android/settings.gradle.kts', 'android', 'kotlin', 'Android Gradle settings', `
pluginManagement {
    repositories {
        google()
        mavenCentral()
        gradlePluginPortal()
    }
}

rootProject.name = "auric_fitness_flutter"
include(":app")
`);

add('android/app/build.gradle.kts', 'android', 'kotlin', 'Android app module configuration', `
plugins {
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
`);

add('android/app/src/main/AndroidManifest.xml', 'android', 'xml', 'Android application manifest', `
<manifest xmlns:android="http://schemas.android.com/apk/res/android">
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
`);

add('android/app/src/main/kotlin/com/auric/athletics/MainActivity.kt', 'android', 'kotlin', 'Android native FlutterActivity entrypoint', `
package com.auric.athletics

import io.flutter.embedding.android.FlutterActivity

class MainActivity : FlutterActivity()
`);

add('ios/Runner/Info.plist', 'ios', 'xml', 'iOS Runner Info.plist configuration', `
<?xml version="1.0" encoding="UTF-8"?>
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
`);

add('ios/Runner/AppDelegate.swift', 'ios', 'swift', 'iOS Runner AppDelegate entrypoint', `
import Flutter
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
`);

add('windows/CMakeLists.txt', 'windows', 'cmake', 'Windows desktop CMake build configuration', `
cmake_minimum_required(VERSION 3.14)
project(auric_fitness_flutter LANGUAGES CXX)

set(BINARY_NAME "auric_fitness_flutter")
add_definitions(-DUNICODE -D_UNICODE)
`);

add('windows/runner/main.cpp', 'windows', 'cpp', 'Windows native Win32 runner entrypoint', `
#include <flutter/dart_project.h>
#include <flutter/flutter_view_controller.h>
#include <windows.h>

int APIENTRY wWinMain(_In_ HINSTANCE instance, _In_opt_ HINSTANCE prev,
                      _In_ wchar_t *command_line, _In_ int show_command) {
  flutter::DartProject project(L"data");
  Win32Window::Point origin(10, 10);
  Win32Window::Size size(1280, 800);
  return EXIT_SUCCESS;
}
`);

/* ---------- Theme (Obsidian Velvet & Brushed Champagne Gold) ---------- */
add('lib/theme/auric_theme.dart', 'core', 'dart', 'Luxury obsidian velvet & brushed champagne-gold Material 3 theme, gradients & asset catalog', `
import 'package:flutter/material.dart';

class AuricAssets {
  const AuricAssets._();

  static const String heroStudio = 'assets/images/hero_studio.jpg';
  static const String trainingHiit = 'assets/images/training_hiit.jpg';
  static const String trainerMarcus = 'assets/images/trainer_marcus.jpg';
  static const String trainerElena = 'assets/images/trainer_elena.jpg';
  static const String traineePriya = 'assets/images/trainee_priya.jpg';

  static String? portraitForTrainer(String id) => switch (id) {
        'co-marcus' => trainerMarcus,
        'co-elena' => trainerElena,
        _ => null,
      };

  static String? portraitForTrainee(String id) => switch (id) {
        'tr-priya' => traineePriya,
        _ => null,
      };
}

class AuricColors {
  const AuricColors._();

  // 60% obsidian velvet canvas & deep structural surfaces
  static const Color canvas = Color(0xFF060607);
  static const Color sidebar = Color(0xFF0A0A0D);
  static const Color surface = Color(0xFF101014);
  static const Color surfaceAlt = Color(0xFF16161B);
  static const Color surfaceElevated = Color(0xFF1C1C22);

  // Subtle warm-champagne hairline borders
  static const Color border = Color(0xFF28231B);
  static const Color borderSubtle = Color(0xFF1A1814);
  static const Color borderStrong = Color(0xFF3E3524);

  // 10% brushed champagne-gold accent spectrum
  static const Color gold = Color(0xFFD8B652);
  static const Color goldHover = Color(0xFFEBD07A);
  static const Color goldBright = Color(0xFFF3DFA0);
  static const Color goldDeep = Color(0xFFA27F26);
  static const Color goldInk = Color(0xFFEDD482);
  static const Color goldSoft = Color(0x1FD8B652);
  static const Color goldGlow = Color(0x33D8B652);
  static const Color goldBorder = Color(0x52D8B652);

  // Warm alabaster ink hierarchy (high WCAG contrast on obsidian)
  static const Color ink = Color(0xFFF7F3EA);
  static const Color inkSecondary = Color(0xFFC8C0B1);
  static const Color inkMuted = Color(0xFF8C8476);
  static const Color inkInverse = Color(0xFF090806);

  // Restrained semantic state hues (always paired with text labels)
  static const Color ok = Color(0xFF4ADE80);
  static const Color warn = Color(0xFFF2B34B);
  static const Color danger = Color(0xFFF27474);
  static const Color info = Color(0xFF7CB4F0);
}

class AuricGradients {
  const AuricGradients._();

  static const LinearGradient goldMetal = LinearGradient(
    begin: Alignment.topLeft,
    end: Alignment.bottomRight,
    colors: [AuricColors.goldBright, AuricColors.gold, AuricColors.goldDeep],
  );

  static const LinearGradient goldSheen = LinearGradient(
    begin: Alignment.centerLeft,
    end: Alignment.centerRight,
    colors: [Colors.transparent, AuricColors.gold, Colors.transparent],
  );

  static const LinearGradient obsidianCard = LinearGradient(
    begin: Alignment.topLeft,
    end: Alignment.bottomRight,
    colors: [Color(0xFF141311), Color(0xFF0E0E12)],
  );

  static const LinearGradient goldTintedCard = LinearGradient(
    begin: Alignment.topLeft,
    end: Alignment.bottomRight,
    colors: [Color(0xFF1D180F), Color(0xFF101014), Color(0xFF0B0B0E)],
  );

  static const LinearGradient heroScrim = LinearGradient(
    begin: Alignment.centerLeft,
    end: Alignment.centerRight,
    stops: [0.0, 0.56, 1.0],
    colors: [Color(0xF5060607), Color(0xCC0A0908), Color(0x4A060607)],
  );

  static const LinearGradient verticalScrim = LinearGradient(
    begin: Alignment.topCenter,
    end: Alignment.bottomCenter,
    colors: [Color(0x88060607), Color(0xCC060607), Color(0xF2060607)],
  );
}

class AuricTheme {
  const AuricTheme._();

  static ThemeData dark() {
    const scheme = ColorScheme.dark(
      primary: AuricColors.gold,
      onPrimary: AuricColors.inkInverse,
      secondary: AuricColors.goldInk,
      onSecondary: AuricColors.inkInverse,
      surface: AuricColors.surface,
      onSurface: AuricColors.ink,
      error: AuricColors.danger,
      onError: AuricColors.inkInverse,
    );

    return ThemeData(
      useMaterial3: true,
      brightness: Brightness.dark,
      colorScheme: scheme,
      scaffoldBackgroundColor: AuricColors.canvas,
      dividerColor: AuricColors.borderSubtle,
      dividerTheme: const DividerThemeData(color: AuricColors.borderSubtle, thickness: 1),
      appBarTheme: const AppBarTheme(
        backgroundColor: AuricColors.sidebar,
        foregroundColor: AuricColors.ink,
        elevation: 0,
        scrolledUnderElevation: 0,
        surfaceTintColor: Colors.transparent,
      ),
      cardTheme: CardThemeData(
        color: AuricColors.surface,
        elevation: 0,
        margin: EdgeInsets.zero,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(14),
          side: const BorderSide(color: AuricColors.border),
        ),
      ),
      dialogTheme: DialogThemeData(
        backgroundColor: AuricColors.surface,
        surfaceTintColor: Colors.transparent,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(16),
          side: const BorderSide(color: AuricColors.goldBorder),
        ),
      ),
      tabBarTheme: const TabBarThemeData(
        labelColor: AuricColors.goldInk,
        unselectedLabelColor: AuricColors.inkMuted,
        indicatorColor: AuricColors.gold,
        dividerColor: AuricColors.borderSubtle,
      ),
      filledButtonTheme: FilledButtonThemeData(
        style: FilledButton.styleFrom(
          backgroundColor: AuricColors.gold,
          foregroundColor: AuricColors.inkInverse,
          disabledBackgroundColor: AuricColors.surfaceElevated,
          disabledForegroundColor: AuricColors.inkMuted,
          padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 13),
          textStyle: const TextStyle(fontWeight: FontWeight.w700, fontSize: 13, letterSpacing: 0.25),
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(8)),
        ),
      ),
      outlinedButtonTheme: OutlinedButtonThemeData(
        style: OutlinedButton.styleFrom(
          foregroundColor: AuricColors.ink,
          side: const BorderSide(color: AuricColors.borderStrong),
          padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 12),
          textStyle: const TextStyle(fontWeight: FontWeight.w600, fontSize: 13, letterSpacing: 0.15),
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(8)),
        ),
      ),
      textButtonTheme: TextButtonThemeData(
        style: TextButton.styleFrom(
          foregroundColor: AuricColors.goldInk,
          textStyle: const TextStyle(fontWeight: FontWeight.w600, fontSize: 13),
        ),
      ),
      segmentedButtonTheme: SegmentedButtonThemeData(
        style: ButtonStyle(
          backgroundColor: WidgetStateProperty.resolveWith((states) =>
              states.contains(WidgetState.selected) ? AuricColors.goldSoft : AuricColors.surface),
          foregroundColor: WidgetStateProperty.resolveWith((states) =>
              states.contains(WidgetState.selected) ? AuricColors.goldInk : AuricColors.inkSecondary),
          side: WidgetStateProperty.resolveWith((states) =>
              BorderSide(color: states.contains(WidgetState.selected) ? AuricColors.goldBorder : AuricColors.border)),
          shape: WidgetStateProperty.all(RoundedRectangleBorder(borderRadius: BorderRadius.circular(8))),
          textStyle: WidgetStateProperty.all(const TextStyle(fontSize: 12.5, fontWeight: FontWeight.w600)),
        ),
      ),
      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        fillColor: AuricColors.surfaceAlt,
        isDense: true,
        hintStyle: const TextStyle(color: AuricColors.inkMuted, fontSize: 13),
        labelStyle: const TextStyle(color: AuricColors.inkSecondary, fontSize: 13),
        contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
        border: OutlineInputBorder(
          borderRadius: BorderRadius.circular(8),
          borderSide: const BorderSide(color: AuricColors.border),
        ),
        enabledBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(8),
          borderSide: const BorderSide(color: AuricColors.border),
        ),
        focusedBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(8),
          borderSide: const BorderSide(color: AuricColors.gold, width: 1.2),
        ),
      ),
      chipTheme: ChipThemeData(
        backgroundColor: AuricColors.surfaceAlt,
        selectedColor: AuricColors.goldSoft,
        side: const BorderSide(color: AuricColors.border),
        labelStyle: const TextStyle(color: AuricColors.inkSecondary, fontSize: 12.5, fontWeight: FontWeight.w600),
        secondaryLabelStyle: const TextStyle(color: AuricColors.goldInk, fontSize: 12.5, fontWeight: FontWeight.w700),
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(8)),
      ),
      checkboxTheme: CheckboxThemeData(
        fillColor: WidgetStateProperty.resolveWith((states) =>
            states.contains(WidgetState.selected) ? AuricColors.gold : Colors.transparent),
        checkColor: WidgetStateProperty.all(AuricColors.inkInverse),
        side: const BorderSide(color: AuricColors.goldBorder, width: 1.4),
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(4)),
      ),
      snackBarTheme: SnackBarThemeData(
        backgroundColor: AuricColors.surfaceElevated,
        contentTextStyle: const TextStyle(color: AuricColors.ink, fontSize: 13),
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(10),
          side: const BorderSide(color: AuricColors.goldBorder),
        ),
        behavior: SnackBarBehavior.floating,
      ),
      tooltipTheme: TooltipThemeData(
        decoration: BoxDecoration(
          color: AuricColors.surfaceElevated,
          borderRadius: BorderRadius.circular(8),
          border: Border.all(color: AuricColors.goldBorder),
        ),
        textStyle: const TextStyle(color: AuricColors.ink, fontSize: 12),
      ),
      scrollbarTheme: ScrollbarThemeData(
        thumbColor: WidgetStateProperty.all(AuricColors.borderStrong),
        radius: const Radius.circular(6),
      ),
      textTheme: const TextTheme(
        displaySmall: TextStyle(fontSize: 34, fontWeight: FontWeight.w700, letterSpacing: -0.9, height: 1.06, color: AuricColors.ink),
        headlineMedium: TextStyle(fontSize: 27, fontWeight: FontWeight.w700, letterSpacing: -0.5, height: 1.12, color: AuricColors.ink),
        titleLarge: TextStyle(fontSize: 18, fontWeight: FontWeight.w700, letterSpacing: -0.2, color: AuricColors.ink),
        titleMedium: TextStyle(fontSize: 15, fontWeight: FontWeight.w600, letterSpacing: 0.05, color: AuricColors.ink),
        bodyMedium: TextStyle(fontSize: 13.5, height: 1.48, color: AuricColors.ink),
        bodySmall: TextStyle(fontSize: 12, height: 1.4, color: AuricColors.inkSecondary),
      ),
    );
  }

  static ThemeData lightPreview() => ThemeData(
        useMaterial3: true,
        brightness: Brightness.dark,
        scaffoldBackgroundColor: AuricColors.canvas,
        cardTheme: CardThemeData(
          color: AuricColors.surface,
          elevation: 0,
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(14),
            side: const BorderSide(color: AuricColors.border),
          ),
        ),
        dialogTheme: DialogThemeData(
          backgroundColor: AuricColors.surface,
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(16),
            side: const BorderSide(color: AuricColors.goldBorder),
          ),
        ),
        tabBarTheme: const TabBarThemeData(
          labelColor: AuricColors.goldInk,
          unselectedLabelColor: AuricColors.inkMuted,
          indicatorColor: AuricColors.gold,
        ),
      );
}
`);

/* ---------- Models ---------- */
add('lib/models/fitness_models.dart', 'core', 'dart', 'Complete immutable/mutable Dart domain models with JSON parsing for Auric Athletics', `
double _d(Object? v, [double f = 0]) => v is num ? v.toDouble() : (double.tryParse(v?.toString() ?? '') ?? f);
int _i(Object? v, [int f = 0]) => v is int ? v : (v is num ? v.toInt() : (int.tryParse(v?.toString() ?? '') ?? f));
String _s(Object? v, [String f = '']) => v?.toString() ?? f;
List<String> _sl(Object? v) => v is List ? v.map((e) => e.toString()).toList() : const [];

class TrainerProfile {
  const TrainerProfile({
    required this.id,
    required this.name,
    required this.title,
    required this.specialty,
    required this.certifications,
    required this.experienceYears,
    required this.activeTrainees,
    required this.rating,
    required this.availability,
    required this.outcome,
    required this.bio,
    required this.programs,
  });

  final String id;
  final String name;
  final String title;
  final String specialty;
  final List<String> certifications;
  final int experienceYears;
  final int activeTrainees;
  final double rating;
  final String availability;
  final String outcome;
  final String bio;
  final List<String> programs;

  factory TrainerProfile.fromJson(Map<String, dynamic> j) => TrainerProfile(
        id: _s(j['id']),
        name: _s(j['name']),
        title: _s(j['title']),
        specialty: _s(j['specialty']),
        certifications: _sl(j['certifications']),
        experienceYears: _i(j['experienceYears']),
        activeTrainees: _i(j['activeTrainees']),
        rating: _d(j['rating'], 4.9),
        availability: _s(j['availability'], 'Mon–Sat · 06:00–14:00'),
        outcome: _s(j['outcome'], 'Proven athlete progression'),
        bio: _s(j['bio']),
        programs: _sl(j['programs']),
      );
}

class TraineeProfile {
  const TraineeProfile({
    required this.id,
    required this.name,
    required this.goal,
    required this.phase,
    required this.coachId,
    required this.adherencePct,
    required this.weightKg,
    required this.weightDeltaKg,
    required this.bodyFatPct,
    required this.streakDays,
    required this.benchKg,
    required this.squatKg,
    required this.deadliftKg,
    required this.run5k,
    required this.waistCm,
    required this.chestCm,
    required this.hipCm,
    required this.armCm,
    required this.notes,
  });

  final String id;
  final String name;
  final String goal;
  final String phase;
  final String coachId;
  final int adherencePct;
  final double weightKg;
  final double weightDeltaKg;
  final double bodyFatPct;
  final int streakDays;
  final double benchKg;
  final double squatKg;
  final double deadliftKg;
  final String run5k;
  final double waistCm;
  final double chestCm;
  final double hipCm;
  final double armCm;
  final String notes;

  factory TraineeProfile.fromJson(Map<String, dynamic> j) {
    final prs = j['prs'] is Map ? Map<String, dynamic>.from(j['prs'] as Map) : const <String, dynamic>{};
    final ms = j['measurements'] is Map ? Map<String, dynamic>.from(j['measurements'] as Map) : const <String, dynamic>{};
    return TraineeProfile(
      id: _s(j['id']),
      name: _s(j['name']),
      goal: _s(j['goal']),
      phase: _s(j['phase']),
      coachId: _s(j['coachId']),
      adherencePct: _i(j['adherencePct'], 90),
      weightKg: _d(j['weightKg']),
      weightDeltaKg: _d(j['weightDeltaKg']),
      bodyFatPct: _d(j['bodyFatPct']),
      streakDays: _i(j['streakDays']),
      benchKg: _d(prs['benchKg']),
      squatKg: _d(prs['squatKg']),
      deadliftKg: _d(prs['deadliftKg']),
      run5k: _s(prs['run5k'], '24:00'),
      waistCm: _d(ms['waistCm'], 72),
      chestCm: _d(ms['chestCm'], 92),
      hipCm: _d(ms['hipCm'], 96),
      armCm: _d(ms['armCm'], 31),
      notes: _s(j['notes']),
    );
  }
}

class WeeklyVolumeBar {
  const WeeklyVolumeBar({required this.day, required this.minutes, required this.kcal, required this.label});
  final String day;
  final int minutes;
  final int kcal;
  final String label;

  factory WeeklyVolumeBar.fromJson(Map<String, dynamic> j) => WeeklyVolumeBar(
        day: _s(j['day']),
        minutes: _i(j['minutes']),
        kcal: _i(j['kcal']),
        label: _s(j['label']),
      );
}

class TrainingProfileBlueprint {
  const TrainingProfileBlueprint({
    required this.id,
    required this.modality,
    required this.title,
    required this.frequency,
    required this.avgDuration,
    required this.focus,
    required this.equipment,
    required this.targetZone,
  });

  final String id;
  final String modality;
  final String title;
  final String frequency;
  final String avgDuration;
  final String focus;
  final String equipment;
  final String targetZone;

  factory TrainingProfileBlueprint.fromJson(Map<String, dynamic> j) => TrainingProfileBlueprint(
        id: _s(j['id']),
        modality: _s(j['modality']),
        title: _s(j['title']),
        frequency: _s(j['frequency']),
        avgDuration: _s(j['avgDuration']),
        focus: _s(j['focus']),
        equipment: _s(j['equipment']),
        targetZone: _s(j['targetZone']),
      );
}

class WorkoutLog {
  const WorkoutLog({
    required this.id,
    required this.date,
    required this.title,
    required this.modality,
    required this.coachId,
    required this.durationMin,
    required this.calories,
    required this.volumeKg,
    required this.rpe,
    required this.notes,
  });

  final String id;
  final String date;
  final String title;
  final String modality;
  final String coachId;
  final int durationMin;
  final int calories;
  final double volumeKg;
  final double rpe;
  final String notes;

  factory WorkoutLog.fromJson(Map<String, dynamic> j) => WorkoutLog(
        id: _s(j['id']),
        date: _s(j['date']),
        title: _s(j['title']),
        modality: _s(j['modality']),
        coachId: _s(j['coachId']),
        durationMin: _i(j['durationMin']),
        calories: _i(j['calories']),
        volumeKg: _d(j['volumeKg']),
        rpe: _d(j['rpe'], 8.0),
        notes: _s(j['notes']),
      );
}

class ExerciseSet {
  ExerciseSet({required this.setNo, required this.weightKg, required this.reps, required this.done});
  final int setNo;
  double weightKg;
  int reps;
  bool done;

  factory ExerciseSet.fromJson(Map<String, dynamic> j) => ExerciseSet(
        setNo: _i(j['setNo'], 1),
        weightKg: _d(j['weightKg']),
        reps: _i(j['reps']),
        done: j['done'] == true,
      );
}

class TrackExercise {
  TrackExercise({
    required this.id,
    required this.name,
    required this.restSec,
    required this.tempo,
    required this.cue,
    required this.sets,
    this.catalogId = '',
    this.primaryMuscle = 'Chest',
    this.secondaryMuscles = const [],
    this.equipment = 'Barbell',
    this.alternativeIds = const [],
  });

  final String id;
  final String name;
  final int restSec;
  final String tempo;
  final String cue;
  final List<ExerciseSet> sets;
  final String catalogId;
  final String primaryMuscle;
  final List<String> secondaryMuscles;
  final String equipment;
  final List<String> alternativeIds;

  List<String> get allMuscles => [primaryMuscle, ...secondaryMuscles];

  factory TrackExercise.fromJson(Map<String, dynamic> j) => TrackExercise(
        id: _s(j['id']),
        name: _s(j['name']),
        restSec: _i(j['restSec'], 90),
        tempo: _s(j['tempo'], '3-1-1-0'),
        cue: _s(j['cue']),
        catalogId: _s(j['catalogId']),
        primaryMuscle: _s(j['primaryMuscle'], 'Chest'),
        secondaryMuscles: (j['secondaryMuscles'] as List? ?? const []).map((e) => e.toString()).toList(),
        equipment: _s(j['equipment'], 'Barbell'),
        alternativeIds: (j['alternativeIds'] as List? ?? const []).map((e) => e.toString()).toList(),
        sets: (j['sets'] as List? ?? const [])
            .map((e) => ExerciseSet.fromJson(Map<String, dynamic>.from(e as Map)))
            .toList(),
      );
}

class ProgramDay {
  const ProgramDay({
    required this.title,
    required this.modality,
    required this.targetMin,
    required this.targetMuscles,
    required this.exerciseIds,
  });

  final String title;
  final String modality;
  final int targetMin;
  final List<String> targetMuscles;
  final List<String> exerciseIds;
}

class CustomProgram {
  const CustomProgram({
    required this.id,
    required this.name,
    required this.level,
    required this.weeks,
    required this.description,
    required this.days,
  });

  final String id;
  final String name;
  final String level;
  final int weeks;
  final String description;
  final List<ProgramDay> days;
}

class DailyTrackDay {
  DailyTrackDay({
    required this.dayKey,
    required this.dow,
    required this.num,
    required this.tag,
    required this.sessionTitle,
    required this.modality,
    required this.coachId,
    required this.targetMin,
    required this.trainerCue,
    required this.feedback,
    required this.completed,
    required this.exercises,
  });

  final String dayKey;
  final String dow;
  final String num;
  final String tag;
  final String sessionTitle;
  final String modality;
  final String coachId;
  final int targetMin;
  final String trainerCue;
  String feedback;
  bool completed;
  final List<TrackExercise> exercises;

  factory DailyTrackDay.fromJson(Map<String, dynamic> j) => DailyTrackDay(
        dayKey: _s(j['dayKey']),
        dow: _s(j['dow']),
        num: _s(j['num']),
        tag: _s(j['tag']),
        sessionTitle: _s(j['sessionTitle']),
        modality: _s(j['modality']),
        coachId: _s(j['coachId']),
        targetMin: _i(j['targetMin'], 60),
        trainerCue: _s(j['trainerCue']),
        feedback: _s(j['feedback']),
        completed: j['completed'] == true,
        exercises: (j['exercises'] as List? ?? const [])
            .map((e) => TrackExercise.fromJson(Map<String, dynamic>.from(e as Map)))
            .toList(),
      );
}

class DailyGoalsModel {
  DailyGoalsModel({
    required this.stepsCurrent,
    required this.stepsTarget,
    required this.caloriesBurned,
    required this.caloriesTarget,
    required this.waterL,
    required this.waterTargetL,
    required this.proteinG,
    required this.proteinTargetG,
    required this.activeMin,
    required this.activeMinTarget,
    required this.sleepHrs,
    required this.sleepTargetHrs,
    required this.streakDays,
    required this.weeklyConsistency,
  });

  int stepsCurrent;
  int stepsTarget;
  int caloriesBurned;
  int caloriesTarget;
  double waterL;
  double waterTargetL;
  int proteinG;
  int proteinTargetG;
  int activeMin;
  int activeMinTarget;
  double sleepHrs;
  double sleepTargetHrs;
  int streakDays;
  List<int> weeklyConsistency;

  factory DailyGoalsModel.fromJson(Map<String, dynamic> j) => DailyGoalsModel(
        stepsCurrent: _i(j['stepsCurrent']),
        stepsTarget: _i(j['stepsTarget'], 10000),
        caloriesBurned: _i(j['caloriesBurned']),
        caloriesTarget: _i(j['caloriesTarget'], 750),
        waterL: _d(j['waterL']),
        waterTargetL: _d(j['waterTargetL'], 3.2),
        proteinG: _i(j['proteinG']),
        proteinTargetG: _i(j['proteinTargetG'], 155),
        activeMin: _i(j['activeMin']),
        activeMinTarget: _i(j['activeMinTarget'], 60),
        sleepHrs: _d(j['sleepHrs'], 7.4),
        sleepTargetHrs: _d(j['sleepTargetHrs'], 8.0),
        streakDays: _i(j['streakDays'], 12),
        weeklyConsistency: (j['weeklyConsistency'] as List? ?? const []).map((e) => _i(e)).toList(),
      );
}

class MealEntry {
  const MealEntry({
    required this.id,
    required this.slot,
    required this.time,
    required this.name,
    required this.proteinG,
    required this.carbsG,
    required this.fatG,
    required this.fiberG,
    required this.calories,
  });

  final String id;
  final String slot;
  final String time;
  final String name;
  final double proteinG;
  final double carbsG;
  final double fatG;
  final double fiberG;
  final int calories;

  factory MealEntry.fromJson(Map<String, dynamic> j) => MealEntry(
        id: _s(j['id']),
        slot: _s(j['slot']),
        time: _s(j['time']),
        name: _s(j['name']),
        proteinG: _d(j['proteinG']),
        carbsG: _d(j['carbsG']),
        fatG: _d(j['fatG']),
        fiberG: _d(j['fiberG']),
        calories: _i(j['calories']),
      );
}

class SupplementItem {
  SupplementItem({required this.id, required this.name, required this.dose, required this.taken});
  final String id;
  final String name;
  final String dose;
  bool taken;

  factory SupplementItem.fromJson(Map<String, dynamic> j) => SupplementItem(
        id: _s(j['id']),
        name: _s(j['name']),
        dose: _s(j['dose']),
        taken: j['taken'] == true,
      );
}

class HealthLogEntry {
  const HealthLogEntry({
    required this.date,
    required this.weightKg,
    required this.restingHr,
    required this.hrvMs,
    required this.sleepHrs,
    required this.energy,
  });

  final String date;
  final double weightKg;
  final int restingHr;
  final int hrvMs;
  final double sleepHrs;
  final String energy;

  factory HealthLogEntry.fromJson(Map<String, dynamic> j) => HealthLogEntry(
        date: _s(j['date']),
        weightKg: _d(j['weightKg']),
        restingHr: _i(j['restingHr']),
        hrvMs: _i(j['hrvMs']),
        sleepHrs: _d(j['sleepHrs']),
        energy: _s(j['energy'], 'Good'),
      );
}

class HealthProfileData {
  HealthProfileData({
    required this.sex,
    required this.age,
    required this.heightCm,
    required this.weightKg,
    required this.bodyFatPct,
    required this.activityLevel,
    required this.restingHr,
    required this.vo2Max,
    required this.hrvMs,
    required this.bloodPressure,
    required this.readinessScore,
    required this.injuries,
    required this.allergies,
    required this.logs,
  });

  String sex;
  int age;
  double heightCm;
  double weightKg;
  double bodyFatPct;
  String activityLevel;
  int restingHr;
  double vo2Max;
  int hrvMs;
  String bloodPressure;
  int readinessScore;
  String injuries;
  String allergies;
  final List<HealthLogEntry> logs;

  factory HealthProfileData.fromJson(Map<String, dynamic> j) => HealthProfileData(
        sex: _s(j['sex'], 'female'),
        age: _i(j['age'], 28),
        heightCm: _d(j['heightCm'], 168),
        weightKg: _d(j['weightKg'], 62.4),
        bodyFatPct: _d(j['bodyFatPct'], 21.8),
        activityLevel: _s(j['activityLevel'], 'high'),
        restingHr: _i(j['restingHr'], 52),
        vo2Max: _d(j['vo2Max'], 47.2),
        hrvMs: _i(j['hrvMs'], 74),
        bloodPressure: _s(j['bloodPressure'], '112 / 72'),
        readinessScore: _i(j['readinessScore'], 88),
        injuries: _s(j['injuries']),
        allergies: _s(j['allergies']),
        logs: (j['logs'] as List? ?? const [])
            .map((e) => HealthLogEntry.fromJson(Map<String, dynamic>.from(e as Map)))
            .toList(),
      );
}
`);

/* ---------- Pure Domain Rules ---------- */
add('lib/domain/fit_rules.dart', 'core', 'dart', 'Pure Dart ports of Auric Athletics fitness, macro, HIIT, BMI/BMR/TDEE & daily track math', `
import '../models/fitness_models.dart';

class BmiResult {
  const BmiResult({required this.bmi, required this.category});
  final double bmi;
  final String category;
}

class MacroPreset {
  const MacroPreset({
    required this.label,
    required this.proteinRatio,
    required this.carbRatio,
    required this.fatRatio,
    required this.kcalOffset,
  });
  final String label;
  final double proteinRatio;
  final double carbRatio;
  final double fatRatio;
  final int kcalOffset;
}

class MacroTargets {
  const MacroTargets({
    required this.calories,
    required this.proteinG,
    required this.carbsG,
    required this.fatG,
  });
  final int calories;
  final int proteinG;
  final int carbsG;
  final int fatG;
}

class MealSummary {
  const MealSummary({
    required this.calories,
    required this.proteinG,
    required this.carbsG,
    required this.fatG,
    required this.fiberG,
  });
  final int calories;
  final int proteinG;
  final int carbsG;
  final int fatG;
  final int fiberG;
}

class TrackSummary {
  const TrackSummary({
    required this.totalSets,
    required this.doneSets,
    required this.completionPct,
    required this.totalVolumeKg,
    required this.doneVolumeKg,
  });
  final int totalSets;
  final int doneSets;
  final int completionPct;
  final int totalVolumeKg;
  final int doneVolumeKg;
}

class GoalEvaluation {
  const GoalEvaluation({required this.overallPct, required this.metCount, required this.totalCount});
  final int overallPct;
  final int metCount;
  final int totalCount;
}

class FitRules {
  const FitRules._();

  static const List<String> modalities = [
    'Weight Training',
    'Cardio',
    'HIIT',
    'Mobility',
    'Cross-Training',
  ];

  static const Map<String, double> activityMultipliers = {
    'sedentary': 1.2,
    'light': 1.375,
    'moderate': 1.55,
    'high': 1.725,
    'athlete': 1.9,
  };

  static const Map<String, MacroPreset> macroPresets = {
    'lean_cut': MacroPreset(label: 'Lean Cut', proteinRatio: 0.38, carbRatio: 0.34, fatRatio: 0.28, kcalOffset: -450),
    'recomp': MacroPreset(label: 'Body Recomp', proteinRatio: 0.35, carbRatio: 0.40, fatRatio: 0.25, kcalOffset: 0),
    'lean_bulk': MacroPreset(label: 'Lean Bulk', proteinRatio: 0.28, carbRatio: 0.47, fatRatio: 0.25, kcalOffset: 300),
    'endurance': MacroPreset(label: 'Endurance', proteinRatio: 0.24, carbRatio: 0.54, fatRatio: 0.22, kcalOffset: 250),
  };

  static int clampPct(double current, double target) {
    if (target <= 0) return 0;
    return ((current / target) * 100).round().clamp(0, 100).toInt();
  }

  static BmiResult calculateBmi(double weightKg, double heightCm) {
    if (weightKg <= 0 || heightCm <= 0) return const BmiResult(bmi: 0, category: 'Invalid');
    final m = heightCm / 100.0;
    final bmi = ((weightKg / (m * m)) * 10).round() / 10.0;
    final cat = bmi < 18.5
        ? 'Underweight'
        : (bmi < 25 ? 'Normal' : (bmi < 30 ? 'Overweight' : 'Elevated'));
    return BmiResult(bmi: bmi, category: cat);
  }

  static int calculateBmr(HealthProfileData h) {
    final base = (10 * h.weightKg) + (6.25 * h.heightCm) - (5 * h.age);
    return (h.sex == 'female' ? base - 161 : base + 5).round();
  }

  static int calculateTdee(HealthProfileData h) {
    final bmr = calculateBmr(h);
    final mult = activityMultipliers[h.activityLevel] ?? 1.55;
    return (bmr * mult).round();
  }

  static int calculateMacroCalories(double proteinG, double carbsG, double fatG) =>
      ((proteinG * 4) + (carbsG * 4) + (fatG * 9)).round();

  static MacroTargets computeMacroTargets(int tdee, String presetKey) {
    final preset = macroPresets[presetKey] ?? macroPresets['recomp']!;
    final kcal = (tdee + preset.kcalOffset).clamp(1200, 6000).toInt();
    return MacroTargets(
      calories: kcal,
      proteinG: ((kcal * preset.proteinRatio) / 4).round(),
      carbsG: ((kcal * preset.carbRatio) / 4).round(),
      fatG: ((kcal * preset.fatRatio) / 9).round(),
    );
  }

  static MealSummary summarizeMeals(List<MealEntry> meals) {
    double p = 0, c = 0, f = 0, fi = 0;
    int kcal = 0;
    for (final m in meals) {
      p += m.proteinG;
      c += m.carbsG;
      f += m.fatG;
      fi += m.fiberG;
      kcal += m.calories > 0 ? m.calories : calculateMacroCalories(m.proteinG, m.carbsG, m.fatG);
    }
    return MealSummary(calories: kcal, proteinG: p.round(), carbsG: c.round(), fatG: f.round(), fiberG: fi.round());
  }

  static TrackSummary summarizeDailyTrack(List<TrackExercise> exercises) {
    int totalSets = 0, doneSets = 0;
    double totalVol = 0, doneVol = 0;
    for (final ex in exercises) {
      for (final s in ex.sets) {
        totalSets += 1;
        final vol = s.reps * s.weightKg;
        totalVol += vol;
        if (s.done) {
          doneSets += 1;
          doneVol += vol;
        }
      }
    }
    final pct = totalSets > 0 ? ((doneSets / totalSets) * 100).round() : 0;
    return TrackSummary(
      totalSets: totalSets,
      doneSets: doneSets,
      completionPct: pct,
      totalVolumeKg: totalVol.round(),
      doneVolumeKg: doneVol.round(),
    );
  }

  static int calculateHiitDurationSec(int rounds, int workSec, int restSec) {
    final r = rounds < 1 ? 1 : rounds;
    final w = workSec < 5 ? 5 : workSec;
    return (r * w) + ((r - 1) * (restSec < 0 ? 0 : restSec));
  }

  static String formatClock(int sec) {
    final s = sec < 0 ? 0 : sec;
    final m = s ~/ 60;
    final rem = s % 60;
    return '\${m.toString().padLeft(2, "0")}:\${rem.toString().padLeft(2, "0")}';
  }

  static GoalEvaluation evaluateGoals(DailyGoalsModel g, int liveProteinG) {
    final pcts = [
      clampPct(g.stepsCurrent.toDouble(), g.stepsTarget.toDouble()),
      clampPct(g.caloriesBurned.toDouble(), g.caloriesTarget.toDouble()),
      clampPct(g.waterL, g.waterTargetL),
      clampPct(liveProteinG.toDouble(), g.proteinTargetG.toDouble()),
      clampPct(g.activeMin.toDouble(), g.activeMinTarget.toDouble()),
      clampPct(g.sleepHrs, g.sleepTargetHrs),
    ];
    final met = pcts.where((p) => p >= 100).length;
    final avg = (pcts.fold<int>(0, (a, b) => a + b) / pcts.length).round();
    return GoalEvaluation(overallPct: avg, metCount: met, totalCount: pcts.length);
  }

  static double calculateEpley1rm(double weightKg, int reps) {
    if (weightKg <= 0) return 0;
    final r = reps < 1 ? 1 : reps;
    if (r == 1) return ((weightKg * 10).round()) / 10.0;
    final est = weightKg * (1.0 + (r / 30.0));
    return ((est * 10).round()) / 10.0;
  }

  static double estimateExercise1rm(TrackExercise ex) {
    double best = 0;
    for (final s in ex.sets) {
      final est = calculateEpley1rm(s.weightKg, s.reps);
      if (est > best) best = est;
    }
    return best;
  }
}
`);

/* ---------- Mock REST API Service ---------- */
add('lib/services/mock_fitness_api.dart', 'core', 'dart', 'Async mock fitness API loading bundled auric_seed.json (drop-in seam for real REST backend)', `
import 'dart:convert';
import 'package:flutter/services.dart';

class MockFitnessApi {
  const MockFitnessApi();

  /// Loads initial mock database state from bundled assets/data/auric_seed.json.
  /// Replace this body with an HTTP GET call to connect to a live backend API.
  Future<Map<String, dynamic>> fetchStudioState() async {
    final raw = await rootBundle.loadString('assets/data/auric_seed.json');
    return jsonDecode(raw) as Map<String, dynamic>;
  }
}
`);

/* ---------- State Controller ---------- */
add('lib/state/fitness_controller.dart', 'core', 'dart', 'ChangeNotifier state store backed by MockFitnessApi with full CRUD & daily track mutations', `
import 'package:flutter/foundation.dart';
import '../data/exercise_catalog.dart';
import '../domain/fit_rules.dart';
import '../models/fitness_models.dart';
import '../services/mock_fitness_api.dart';

class FitnessController extends ChangeNotifier {
  FitnessController({MockFitnessApi? api}) : _api = api ?? const MockFitnessApi();

  final MockFitnessApi _api;
  bool loaded = false;
  String roleView = 'trainee';
  String activeTraineeId = 'tr-priya';
  int activeDayIndex = 0;
  String nutritionPreset = 'recomp';
  String dietStyle = 'High-Protein Mediterranean';

  List<TrainerProfile> trainers = [];
  List<TraineeProfile> trainees = [];
  List<WeeklyVolumeBar> weeklyVolume = [];
  List<TrainingProfileBlueprint> trainingProfiles = [];
  List<WorkoutLog> workouts = [];
  List<DailyTrackDay> dailyTracks = [];
  List<MealEntry> meals = [];
  List<SupplementItem> supplements = [];
  final Set<String> trackMuscleFilters = {};
  List<CustomProgram> programs = [];

  DailyGoalsModel goals = DailyGoalsModel(
    stepsCurrent: 0,
    stepsTarget: 10000,
    caloriesBurned: 0,
    caloriesTarget: 750,
    waterL: 0,
    waterTargetL: 3.2,
    proteinG: 0,
    proteinTargetG: 155,
    activeMin: 0,
    activeMinTarget: 60,
    sleepHrs: 7.4,
    sleepTargetHrs: 8.0,
    streakDays: 12,
    weeklyConsistency: const [90, 95, 85, 100, 92, 88, 84],
  );

  HealthProfileData health = HealthProfileData(
    sex: 'female',
    age: 28,
    heightCm: 168,
    weightKg: 62.4,
    bodyFatPct: 21.8,
    activityLevel: 'high',
    restingHr: 52,
    vo2Max: 47.2,
    hrvMs: 74,
    bloodPressure: '112 / 72',
    readinessScore: 88,
    injuries: '',
    allergies: '',
    logs: [],
  );

  Future<void> initialize() async {
    final json = await _api.fetchStudioState();
    roleView = json['roleView']?.toString() ?? 'trainee';
    activeTraineeId = json['activeTraineeId']?.toString() ?? 'tr-priya';
    activeDayIndex = (json['activeDayIndex'] as num?)?.toInt() ?? 0;

    trainers = (json['trainers'] as List? ?? const [])
        .map((e) => TrainerProfile.fromJson(Map<String, dynamic>.from(e as Map)))
        .toList();
    trainees = (json['trainees'] as List? ?? const [])
        .map((e) => TraineeProfile.fromJson(Map<String, dynamic>.from(e as Map)))
        .toList();
    weeklyVolume = (json['weeklyVolume'] as List? ?? const [])
        .map((e) => WeeklyVolumeBar.fromJson(Map<String, dynamic>.from(e as Map)))
        .toList();
    trainingProfiles = (json['trainingProfiles'] as List? ?? const [])
        .map((e) => TrainingProfileBlueprint.fromJson(Map<String, dynamic>.from(e as Map)))
        .toList();
    workouts = (json['workouts'] as List? ?? const [])
        .map((e) => WorkoutLog.fromJson(Map<String, dynamic>.from(e as Map)))
        .toList();
    dailyTracks = (json['dailyTracks'] as List? ?? const [])
        .map((e) => DailyTrackDay.fromJson(Map<String, dynamic>.from(e as Map)))
        .map(_enrichDay)
        .toList();
    programs = _seedPrograms();
    if (json['dailyGoals'] is Map) {
      goals = DailyGoalsModel.fromJson(Map<String, dynamic>.from(json['dailyGoals'] as Map));
    }
    if (json['nutrition'] is Map) {
      final n = Map<String, dynamic>.from(json['nutrition'] as Map);
      nutritionPreset = n['preset']?.toString() ?? 'recomp';
      dietStyle = n['dietStyle']?.toString() ?? 'High-Protein Mediterranean';
      meals = (n['meals'] as List? ?? const [])
          .map((e) => MealEntry.fromJson(Map<String, dynamic>.from(e as Map)))
          .toList();
      supplements = (n['supplements'] as List? ?? const [])
          .map((e) => SupplementItem.fromJson(Map<String, dynamic>.from(e as Map)))
          .toList();
    }
    if (json['health'] is Map) {
      health = HealthProfileData.fromJson(Map<String, dynamic>.from(json['health'] as Map));
    }
    loaded = true;
    notifyListeners();
  }

  DailyTrackDay _enrichDay(DailyTrackDay d) {
    final enriched = d.exercises.map((ex) {
      final meta = ExerciseCatalog.inferFromName(ex.name);
      if (meta == null) return ex;
      return TrackExercise(
        id: ex.id,
        name: ex.name,
        restSec: ex.restSec,
        tempo: ex.tempo,
        cue: ex.cue.isEmpty ? meta.cue : ex.cue,
        sets: ex.sets,
        catalogId: ex.catalogId.isEmpty ? meta.id : ex.catalogId,
        primaryMuscle: meta.primaryMuscle,
        secondaryMuscles: meta.secondaryMuscles,
        equipment: meta.equipment,
        alternativeIds: meta.alternativeIds,
      );
    }).toList();
    return DailyTrackDay(
      dayKey: d.dayKey,
      dow: d.dow,
      num: d.num,
      tag: d.tag,
      sessionTitle: d.sessionTitle,
      modality: d.modality,
      coachId: d.coachId,
      targetMin: d.targetMin,
      trainerCue: d.trainerCue,
      feedback: d.feedback,
      completed: d.completed,
      exercises: enriched,
    );
  }

  List<CustomProgram> _seedPrograms() => const [
        CustomProgram(
          id: 'prog-ppl',
          name: 'Auric Push / Pull / Legs',
          level: 'Intermediate · Hypertrophy',
          weeks: 8,
          description: 'Classic high-frequency 6-day or rotating split balancing chest, back, shoulders, legs, glutes, biceps, and triceps.',
          days: [
            ProgramDay(title: 'Push Power', modality: 'Weight Training', targetMin: 65, targetMuscles: ['Chest', 'Shoulders', 'Triceps'], exerciseIds: ['ch-bench', 'ch-incline-db', 'sh-db-press', 'sh-lateral', 'tr-overhead', 'tr-pushdown']),
            ProgramDay(title: 'Pull Strength', modality: 'Weight Training', targetMin: 60, targetMuscles: ['Back', 'Biceps', 'Shoulders'], exerciseIds: ['bk-pullup', 'bk-bb-row', 'bk-cable-row', 'sh-face-pull', 'bi-bb-curl', 'bi-hammer-curl']),
            ProgramDay(title: 'Legs & Glutes', modality: 'Weight Training', targetMin: 70, targetMuscles: ['Legs', 'Glutes', 'Core'], exerciseIds: ['lg-squat', 'gl-rdl', 'gl-hip-thrust', 'lg-bulgarian', 'lg-leg-ext', 'co-hanging-raise']),
            ProgramDay(title: 'Arms & Conditioning', modality: 'Cross-Training', targetMin: 55, targetMuscles: ['Arms', 'Biceps', 'Triceps', 'Cardio'], exerciseIds: ['ar-close-bench', 'bi-incline-curl', 'tr-skull', 'bi-cable-curl', 'tr-dips', 'co-kb-swing']),
          ],
        ),
        CustomProgram(
          id: 'prog-arnold',
          name: 'Sculpt & Arms (Chest/Back + Shoulders/Arms)',
          level: 'Intermediate–Advanced',
          weeks: 6,
          description: 'Antagonist pairing maximizing arm hypertrophy with dedicated Biceps + Triceps supersets alongside Chest/Back and Lower.',
          days: [
            ProgramDay(title: 'Chest & Back Antagonist', modality: 'Weight Training', targetMin: 65, targetMuscles: ['Chest', 'Back'], exerciseIds: ['ch-incline-db', 'bk-pullup', 'ch-cable-fly', 'bk-db-row', 'ch-machine-press', 'bk-lat-pull']),
            ProgramDay(title: 'Shoulders, Biceps & Triceps', modality: 'Weight Training', targetMin: 60, targetMuscles: ['Shoulders', 'Biceps', 'Triceps', 'Arms'], exerciseIds: ['sh-ohp', 'sh-lateral', 'ar-close-bench', 'bi-bb-curl', 'tr-overhead', 'bi-hammer-curl', 'tr-pushdown']),
            ProgramDay(title: 'Lower Sculpt', modality: 'Weight Training', targetMin: 65, targetMuscles: ['Legs', 'Glutes', 'Core'], exerciseIds: ['lg-front-squat', 'gl-hip-thrust', 'gl-rdl', 'lg-ham-curl', 'co-cable-crunch']),
          ],
        ),
        CustomProgram(
          id: 'prog-upper-lower',
          name: 'Upper / Lower Athletic',
          level: 'All Levels · 4 Days/Wk',
          weeks: 12,
          description: 'Sustainable four-day block delivering balanced strength progression, joint-friendly alternatives, and core stability.',
          days: [
            ProgramDay(title: 'Upper A (Strength)', modality: 'Weight Training', targetMin: 60, targetMuscles: ['Chest', 'Back', 'Shoulders', 'Arms'], exerciseIds: ['ch-bench', 'bk-bb-row', 'sh-db-press', 'bi-bb-curl', 'tr-pushdown']),
            ProgramDay(title: 'Lower A (Quad & Glute)', modality: 'Weight Training', targetMin: 60, targetMuscles: ['Legs', 'Glutes', 'Core'], exerciseIds: ['lg-squat', 'gl-rdl', 'lg-leg-press', 'lg-leg-ext', 'co-pallof']),
            ProgramDay(title: 'Upper B (Hypertrophy)', modality: 'Cross-Training', targetMin: 55, targetMuscles: ['Chest', 'Back', 'Biceps', 'Triceps'], exerciseIds: ['ch-incline-db', 'bk-lat-pull', 'sh-face-pull', 'bi-incline-curl', 'tr-overhead']),
            ProgramDay(title: 'Lower B & Conditioning', modality: 'HIIT', targetMin: 50, targetMuscles: ['Glutes', 'Legs', 'Cardio', 'Core'], exerciseIds: ['gl-hip-thrust', 'lg-bulgarian', 'co-kb-swing', 'cd-sled', 'co-hanging-raise']),
          ],
        ),
      ];

  Future<void> resetDemo() => initialize();

  TraineeProfile get activeTrainee => trainees.firstWhere(
        (t) => t.id == activeTraineeId,
        orElse: () => trainees.first,
      );

  DailyTrackDay get activeDay =>
      dailyTracks[activeDayIndex.clamp(0, dailyTracks.length - 1).toInt()];

  String coachName(String id) {
    for (final t in trainers) {
      if (t.id == id) return t.name;
    }
    return 'Head Coach';
  }

  void setActiveTrainee(String id) {
    activeTraineeId = id;
    notifyListeners();
  }

  void setRoleView(String role) {
    roleView = role;
    notifyListeners();
  }

  void setActiveDay(int idx) {
    activeDayIndex = idx.clamp(0, dailyTracks.length - 1).toInt();
    notifyListeners();
  }

  void setMacroPreset(String presetKey) {
    nutritionPreset = presetKey;
    final tdee = FitRules.calculateTdee(health);
    final targets = FitRules.computeMacroTargets(tdee, presetKey);
    goals.proteinTargetG = targets.proteinG;
    notifyListeners();
  }

  void incrementGoal({int stepsDelta = 0, int caloriesDelta = 0, double waterDelta = 0, int activeMinDelta = 0}) {
    goals.stepsCurrent += stepsDelta;
    goals.caloriesBurned += caloriesDelta;
    goals.waterL = ((goals.waterL + waterDelta) * 100).round() / 100.0;
    goals.activeMin += activeMinDelta;
    notifyListeners();
  }

  void updateGoalTargets({
    required int stepsTarget,
    required int caloriesTarget,
    required double waterTargetL,
    required int proteinTargetG,
    required int activeMinTarget,
    required double sleepTargetHrs,
  }) {
    goals.stepsTarget = stepsTarget;
    goals.caloriesTarget = caloriesTarget;
    goals.waterTargetL = waterTargetL;
    goals.proteinTargetG = proteinTargetG;
    goals.activeMinTarget = activeMinTarget;
    goals.sleepTargetHrs = sleepTargetHrs;
    notifyListeners();
  }

  void addTrainer({
    required String name,
    required String specialty,
    required String title,
    required List<String> certifications,
    required int experienceYears,
    required String bio,
  }) {
    trainers.insert(
      0,
      TrainerProfile(
        id: 'co-\${DateTime.now().microsecondsSinceEpoch}',
        name: name,
        title: title,
        specialty: specialty,
        certifications: certifications,
        experienceYears: experienceYears,
        activeTrainees: 0,
        rating: 5.0,
        availability: 'Mon–Fri · 07:00–15:00',
        outcome: 'New Auric coaching block open',
        bio: bio,
        programs: const ['Custom 12-Wk Plan'],
      ),
    );
    notifyListeners();
  }

  void addTrainee({
    required String name,
    required String coachId,
    required String goal,
    required double weightKg,
    required double bodyFatPct,
    required double benchKg,
    required double squatKg,
  }) {
    trainees.insert(
      0,
      TraineeProfile(
        id: 'tr-\${DateTime.now().microsecondsSinceEpoch}',
        name: name,
        goal: goal,
        phase: 'Onboarding · Week 1 of 12',
        coachId: coachId,
        adherencePct: 100,
        weightKg: weightKg,
        weightDeltaKg: 0.0,
        bodyFatPct: bodyFatPct,
        streakDays: 1,
        benchKg: benchKg,
        squatKg: squatKg,
        deadliftKg: squatKg * 1.25,
        run5k: '25:00',
        waistCm: 74,
        chestCm: 94,
        hipCm: 96,
        armCm: 31,
        notes: 'Initial baseline captured.',
      ),
    );
    notifyListeners();
  }

  void addWorkout({
    required String title,
    required String modality,
    required String coachId,
    required int durationMin,
    required int calories,
    required double volumeKg,
    required String notes,
  }) {
    workouts.insert(
      0,
      WorkoutLog(
        id: 'wk-\${DateTime.now().microsecondsSinceEpoch}',
        date: '2026-12-21',
        title: title,
        modality: modality,
        coachId: coachId,
        durationMin: durationMin,
        calories: calories,
        volumeKg: volumeKg,
        rpe: 8.0,
        notes: notes,
      ),
    );
    goals.activeMin += durationMin;
    goals.caloriesBurned += calories;
    notifyListeners();
  }

  void deleteWorkout(String id) {
    workouts.removeWhere((w) => w.id == id);
    notifyListeners();
  }

  void toggleSetDone(String exId, int setNo) {
    final ex = activeDay.exercises.firstWhere((e) => e.id == exId);
    final set = ex.sets.firstWhere((s) => s.setNo == setNo);
    set.done = !set.done;
    notifyListeners();
  }

  void adjustSet(String exId, int setNo, {double weightDelta = 0, int repsDelta = 0}) {
    final ex = activeDay.exercises.firstWhere((e) => e.id == exId);
    final set = ex.sets.firstWhere((s) => s.setNo == setNo);
    set.weightKg = (set.weightKg + weightDelta).clamp(0, 500).toDouble();
    set.reps = (set.reps + repsDelta).clamp(1, 100).toInt();
    notifyListeners();
  }

  void toggleTrackMuscleFilter(String muscle) {
    if (trackMuscleFilters.contains(muscle)) {
      trackMuscleFilters.remove(muscle);
    } else {
      trackMuscleFilters.add(muscle);
    }
    notifyListeners();
  }

  void clearTrackMuscleFilter() {
    trackMuscleFilters.clear();
    notifyListeners();
  }

  void addExerciseToActiveDay({
    required String name,
    required String tempo,
    required int restSec,
    required int setsCount,
    required int reps,
    required double weightKg,
    String primaryMuscle = 'Chest',
    List<String> secondaryMuscles = const [],
    String equipment = 'Custom',
  }) {
    final sets = List.generate(
      setsCount.clamp(1, 10).toInt(),
      (i) => ExerciseSet(setNo: i + 1, weightKg: weightKg, reps: reps, done: false),
    );
    final meta = ExerciseCatalog.inferFromName(name);
    activeDay.exercises.add(
      TrackExercise(
        id: 'ex-\${DateTime.now().microsecondsSinceEpoch}',
        name: name,
        restSec: restSec,
        tempo: tempo,
        cue: meta?.cue ?? 'Maintain controlled tempo and full range of motion.',
        catalogId: meta?.id ?? '',
        primaryMuscle: primaryMuscle == 'Chest' && meta != null ? meta.primaryMuscle : primaryMuscle,
        secondaryMuscles: secondaryMuscles.isEmpty && meta != null ? meta.secondaryMuscles : secondaryMuscles,
        equipment: equipment == 'Custom' && meta != null ? meta.equipment : equipment,
        alternativeIds: meta?.alternativeIds ?? const [],
        sets: sets,
      ),
    );
    notifyListeners();
  }

  void addExerciseFromCatalog(ExerciseCatalogItem item) {
    final sets = List.generate(
      item.defaultSets.clamp(1, 8).toInt(),
      (i) => ExerciseSet(setNo: i + 1, weightKg: item.defaultWeightKg, reps: item.defaultReps, done: false),
    );
    activeDay.exercises.add(
      TrackExercise(
        id: 'ex-\${DateTime.now().microsecondsSinceEpoch}-\${item.id}',
        name: item.name,
        restSec: item.restSec,
        tempo: item.tempo,
        cue: item.cue,
        catalogId: item.id,
        primaryMuscle: item.primaryMuscle,
        secondaryMuscles: item.secondaryMuscles,
        equipment: item.equipment,
        alternativeIds: item.alternativeIds,
        sets: sets,
      ),
    );
    notifyListeners();
  }

  void swapExerciseAlternative(String exId, ExerciseCatalogItem alt) {
    final idx = activeDay.exercises.indexWhere((e) => e.id == exId);
    if (idx < 0) return;
    final old = activeDay.exercises[idx];
    final nextSets = old.sets.isNotEmpty
        ? old.sets
            .map((s) => ExerciseSet(setNo: s.setNo, weightKg: alt.defaultWeightKg, reps: s.reps, done: s.done))
            .toList()
        : List.generate(
            alt.defaultSets,
            (i) => ExerciseSet(setNo: i + 1, weightKg: alt.defaultWeightKg, reps: alt.defaultReps, done: false),
          );
    activeDay.exercises[idx] = TrackExercise(
      id: old.id,
      name: alt.name,
      restSec: alt.restSec,
      tempo: alt.tempo,
      cue: alt.cue,
      catalogId: alt.id,
      primaryMuscle: alt.primaryMuscle,
      secondaryMuscles: alt.secondaryMuscles,
      equipment: alt.equipment,
      alternativeIds: alt.alternativeIds,
      sets: nextSets,
    );
    notifyListeners();
  }

  void removeExercise(String exId) {
    activeDay.exercises.removeWhere((e) => e.id == exId);
    notifyListeners();
  }

  void moveExercise(String exId, int delta) {
    final idx = activeDay.exercises.indexWhere((e) => e.id == exId);
    if (idx < 0) return;
    final next = (idx + delta).clamp(0, activeDay.exercises.length - 1).toInt();
    if (next == idx) return;
    final item = activeDay.exercises.removeAt(idx);
    activeDay.exercises.insert(next, item);
    notifyListeners();
  }

  void addSetToExercise(String exId) {
    final ex = activeDay.exercises.firstWhere((e) => e.id == exId);
    final last = ex.sets.isNotEmpty ? ex.sets.last : ExerciseSet(setNo: 0, weightKg: 20, reps: 10, done: false);
    ex.sets.add(ExerciseSet(setNo: ex.sets.length + 1, weightKg: last.weightKg, reps: last.reps, done: false));
    notifyListeners();
  }

  void removeSetFromExercise(String exId) {
    final ex = activeDay.exercises.firstWhere((e) => e.id == exId);
    if (ex.sets.length > 1) {
      ex.sets.removeLast();
      notifyListeners();
    }
  }

  void applySplitCombo(SplitComboPreset combo, {bool replaceDay = true}) {
    final idx = activeDayIndex.clamp(0, dailyTracks.length - 1).toInt();
    final old = dailyTracks[idx];
    final built = <TrackExercise>[];
    var seq = 0;
    for (final id in combo.exerciseIds) {
      final item = ExerciseCatalog.byId(id);
      if (item == null) continue;
      seq += 1;
      built.add(
        TrackExercise(
          id: 'ex-\${DateTime.now().microsecondsSinceEpoch}-\$seq',
          name: item.name,
          restSec: item.restSec,
          tempo: item.tempo,
          cue: item.cue,
          catalogId: item.id,
          primaryMuscle: item.primaryMuscle,
          secondaryMuscles: item.secondaryMuscles,
          equipment: item.equipment,
          alternativeIds: item.alternativeIds,
          sets: List.generate(
            item.defaultSets,
            (i) => ExerciseSet(setNo: i + 1, weightKg: item.defaultWeightKg, reps: item.defaultReps, done: false),
          ),
        ),
      );
    }
    if (replaceDay) {
      dailyTracks[idx] = DailyTrackDay(
        dayKey: old.dayKey,
        dow: old.dow,
        num: old.num,
        tag: combo.targetMuscles.take(2).join('/'),
        sessionTitle: combo.name,
        modality: combo.modality,
        coachId: old.coachId,
        targetMin: combo.targetMin,
        trainerCue: combo.subtitle,
        feedback: '',
        completed: false,
        exercises: built,
      );
      trackMuscleFilters.clear();
    } else {
      old.exercises.addAll(built);
    }
    notifyListeners();
  }

  void applyProgramDayToTrack(ProgramDay day) {
    applySplitCombo(
      SplitComboPreset(
        id: 'prog-\${DateTime.now().microsecondsSinceEpoch}',
        name: day.title,
        subtitle: 'Deployed from Weekly Programs · \${day.targetMuscles.join(" + ")}',
        targetMuscles: day.targetMuscles,
        modality: day.modality,
        targetMin: day.targetMin,
        exerciseIds: day.exerciseIds,
      ),
      replaceDay: true,
    );
  }

  void createCustomProgram({
    required String name,
    required String description,
    required int weeks,
    required List<String> focusMuscles,
  }) {
    final matching = ExerciseCatalog.exercises
        .where((e) => focusMuscles.contains(e.primaryMuscle) || e.secondaryMuscles.any(focusMuscles.contains))
        .take(6)
        .map((e) => e.id)
        .toList();
    programs.insert(
      0,
      CustomProgram(
        id: 'prog-\${DateTime.now().microsecondsSinceEpoch}',
        name: name,
        level: 'Custom Studio Split',
        weeks: weeks,
        description: description,
        days: [
          ProgramDay(
            title: '\${focusMuscles.join(" + ")} Session',
            modality: 'Weight Training',
            targetMin: 60,
            targetMuscles: focusMuscles,
            exerciseIds: matching.isEmpty ? ['ch-bench', 'bk-bb-row', 'bi-bb-curl', 'tr-pushdown'] : matching,
          ),
        ],
      ),
    );
    notifyListeners();
  }

  void completeActiveDay(String feedback) {
    activeDay.completed = true;
    activeDay.feedback = feedback.isEmpty ? 'Completed as prescribed.' : feedback;
    notifyListeners();
  }

  void addMeal({
    required String name,
    required String slot,
    required double proteinG,
    required double carbsG,
    required double fatG,
    required double fiberG,
  }) {
    final kcal = FitRules.calculateMacroCalories(proteinG, carbsG, fatG);
    meals.add(
      MealEntry(
        id: 'ml-\${DateTime.now().microsecondsSinceEpoch}',
        slot: slot,
        time: '13:15',
        name: name,
        proteinG: proteinG,
        carbsG: carbsG,
        fatG: fatG,
        fiberG: fiberG,
        calories: kcal,
      ),
    );
    notifyListeners();
  }

  void deleteMeal(String id) {
    meals.removeWhere((m) => m.id == id);
    notifyListeners();
  }

  void toggleSupplement(String id) {
    final sp = supplements.firstWhere((s) => s.id == id);
    sp.taken = !sp.taken;
    notifyListeners();
  }

  void updateBiometrics({
    required double weightKg,
    required double bodyFatPct,
    required int restingHr,
    required int hrvMs,
    required double vo2Max,
    required double sleepHrs,
  }) {
    health.weightKg = weightKg;
    health.bodyFatPct = bodyFatPct;
    health.restingHr = restingHr;
    health.hrvMs = hrvMs;
    health.vo2Max = vo2Max;
    goals.sleepHrs = sleepHrs;
    health.logs.insert(
      0,
      HealthLogEntry(
        date: '2026-12-21',
        weightKg: weightKg,
        restingHr: restingHr,
        hrvMs: hrvMs,
        sleepHrs: sleepHrs,
        energy: hrvMs >= 70 ? 'High' : 'Good',
      ),
    );
    notifyListeners();
  }
}
`);

/* ---------- Catalog, Widgets & All 13 Interactive Screens ---------- */
addAuricExerciseCatalog(add);
addAuricWidgets(add);
addAuricScreens(add);
addAuricExtraScreens(add);

/* ---------- App Entrypoint ---------- */
add('lib/main.dart', 'core', 'dart', 'Flutter entrypoint loading bundled mock JSON dataset into adaptive black & gold shell with full-page inspect routes', `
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
`);

/* ---------- Dart Unit Tests ---------- */
add('test/fit_rules_test.dart', 'tests', 'dart', 'Unit tests for BMI, BMR/TDEE, Atwater macro calories, HIIT timer & daily track math', `
import 'package:auric_fitness_flutter/domain/fit_rules.dart';
import 'package:auric_fitness_flutter/models/fitness_models.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  test('BMI calculates accurately and classifies normal range', () {
    final res = FitRules.calculateBmi(62.4, 168);
    expect(res.bmi, 22.1);
    expect(res.category, 'Normal');
  });

  test('Macro calories use 4/4/9 Atwater factors', () {
    expect(FitRules.calculateMacroCalories(40, 50, 10), 450);
  });

  test('HIIT duration omits rest after final round', () {
    expect(FitRules.calculateHiitDurationSec(6, 40, 20), 340);
    expect(FitRules.formatClock(340), '05:40');
  });

  test('Daily track summarizes completed sets and volume', () {
    final summary = FitRules.summarizeDailyTrack([
      TrackExercise(
        id: 'ex-1',
        name: 'Squat',
        restSec: 120,
        tempo: '3-1-1-0',
        cue: '',
        sets: [
          ExerciseSet(setNo: 1, weightKg: 80, reps: 5, done: true),
          ExerciseSet(setNo: 2, weightKg: 80, reps: 5, done: false),
        ],
      ),
    ]);
    expect(summary.completionPct, 50);
    expect(summary.doneVolumeKg, 400);
    expect(summary.totalVolumeKg, 800);
  });

  test('Epley 1RM calculator computes single and rep maxes accurately', () {
    expect(FitRules.calculateEpley1rm(100, 1), 100.0);
    expect(FitRules.calculateEpley1rm(100, 6), 120.0);
  });
}
`);

/* Clean stale files under lib/ & assets/ only, then write all files */
fs.rmSync(OUT_DIR, { recursive: true, force: true });
for (const f of FILES) {
  const dest = path.join(OUT_DIR, f.path);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  if (f.encoding === 'base64') {
    fs.writeFileSync(dest, Buffer.from(f.content, 'base64'));
  } else {
    fs.writeFileSync(dest, f.content, 'utf8');
  }
}

const manifestObj = {
  PROJECT_NAME: 'auric_fitness_flutter',
  PLATFORMS,
  FILES,
};

const jsOut = `/* Generated cross-platform Auric Athletics Flutter manifest (${FILES.length} files). */
(function (root) {
  'use strict';
  var data = ${JSON.stringify(manifestObj)};
  data.getGroups = function () {
    var seen = {};
    var out = [];
    data.FILES.forEach(function (f) {
      if (!seen[f.group]) { seen[f.group] = true; out.push(f.group); }
    });
    return out;
  };
  data.getFile = function (p) {
    return data.FILES.find(function (f) { return f.path === p; }) || data.FILES[0];
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = data;
  if (root) root.AuricFlutterFiles = data;
})(typeof window !== 'undefined' ? window : globalThis);
`;

fs.writeFileSync(MANIFEST_JS, jsOut, 'utf8');
console.log(`Generated ${FILES.length} files under auric_fitness_flutter/ and js/auric_flutter_files.js`);
