#!/usr/bin/env node
/* Single-source-of-truth generator for /campusgrid_flutter/ AND /js/campusgrid_flutter_files.js */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { addCampusGridWidgets } from './campusgrid_widgets.mjs';
import { addCampusGridCoreScreens } from './campusgrid_screens_core.mjs';
import { addCampusGridCampusScreens } from './campusgrid_screens_campus.mjs';
import { generateAuthModuleFiles } from './auth_pages_generator.mjs';

const ROOT = process.cwd();
const OUT_DIR = path.join(ROOT, 'campusgrid_flutter');
const MANIFEST_OUT = path.join(ROOT, 'js', 'campusgrid_flutter_files.js');

/* Load real web preview seed & 26-schema catalog directly via Node vm */
function loadPreviewData() {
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
  vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'js', 'school_rules.js'), 'utf8'), ctx);
  vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'js', 'school_store.js'), 'utf8'), ctx);
  vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'js', 'school_schema_catalog.js'), 'utf8'), ctx);
  const state = JSON.parse(JSON.stringify(ctx.SchoolStore.getState()));
  state.today = ctx.SchoolStore.TODAY;
  const cat = ctx.SchoolSchemaCatalog;
  const catalog = {
    totalSchemas: cat.totalSchemas,
    totalTables: cat.totalTables,
    totalViews: cat.totalViews,
    totalFunctions: cat.totalFunctions,
    schemas: JSON.parse(JSON.stringify(cat.schemas)),
  };
  return { state, catalog };
}

const { state: seedState, catalog: schemaCatalog } = loadPreviewData();

const files = [];
function add(relPath, group, lang, summary, content) {
  files.push({ path: relPath, group, lang, summary, content: content.trimStart() });
}

/* ---------- Project Config & Docs ---------- */
add('pubspec.yaml', 'Config', 'yaml', 'Flutter 3.27+ multi-channel package manifest with bundled seed & schema assets', `
name: campusgrid_flutter
description: CampusGrid — Multi-tenant School SaaS (Web, Android, iOS, Windows & native) with 1:1 preview parity across 4 persona dashboards, charts, dialogs, 24 screens, real seed dataset, and 26-schema/203-table explorer.
publish_to: 'none'
version: 1.0.0+1

environment:
  sdk: '>=3.4.0 <4.0.0'
  flutter: '>=3.27.0'

dependencies:
  flutter:
    sdk: flutter
  intl: ^0.19.0
  shared_preferences: ^2.3.2
  collection: ^1.18.0

dev_dependencies:
  flutter_test:
    sdk: flutter
  flutter_lints: ^4.0.0

flutter:
  uses-material-design: true
  assets:
    - assets/data/
`);

add('analysis_options.yaml', 'Config', 'yaml', 'Strict Dart static analyzer lint configuration', `
include: package:flutter_lints/flutter.yaml

analyzer:
  language:
    strict-casts: true
    strict-inference: true

linter:
  rules:
    - prefer_const_constructors
    - prefer_final_locals
    - avoid_print
    - use_super_parameters
`);

add('README.md', 'Config', 'markdown', 'Setup, run, and build guide for Web, Android, iOS, and Windows', `
# CampusGrid School SaaS — Multi-Channel Flutter App

Complete cross-platform Flutter 3.27+ School SaaS project matching the CampusGrid web preview 1:1, backed by the bundled real seed dataset (\`assets/data/school_seed.json\`) and the 26-schema, 203-table PostgreSQL catalog (\`assets/data/schema_catalog.json\`).

## Supported Channels
- **Web (PWA / Chrome / Edge)**: \`flutter run -d chrome\` / \`flutter build web --release\`
- **Android (Phone & Tablet)**: \`flutter run -d android\` / \`flutter build apk --release\`
- **iOS (iPhone & iPad)**: \`flutter run -d ios\` / \`flutter build ipa --release\`
- **Windows (Desktop)**: \`flutter run -d windows\` / \`flutter build windows --release\`

## Highlights (1:1 Preview Parity)
- **Role-Aware Adaptive Shell**: Grouped sidebar (desktop), NavigationRail (tablet), Drawer + NavigationBar (mobile), campus switcher (\`GW-N\`, \`GW-C\`, \`OR-K12\`), persona switcher (\`Staff\`, \`Teacher\`, \`Parent\`, \`Student\`), global Quick Search dialog, Notifications bell with unread badge, and light/dark theme toggle.
- **4 Persona Dashboards**: Staff/Admin (Fee Aging donut chart, Attendance snapshot bars, Approvals Queue, Compliance Watch, Audit log), Teacher (unified dual-role identity banner, LMS grading queue, Class Average bars, Teaching Schedule, PTM slots), Parent/Guardian (child switcher, allergy guard banner, Pay Invoice, Wallet Top-Up, Leave Request dialog, Report Card, PTM booking), Student (Assignments submit, Schedule, Grades, Library fines / Higher-Ed placement drives).
- **24 Interactive Screens**: Full responsive Table/Cards views with live search, modal dialogs, charts, and stateful mutations across Students, Admissions, Academics, Timetable, Attendance, Exams & GPA, LMS, Finance, Canteen & Allergy Safety, Library, Transport, Hostel, Inventory, Health & BMI, Discipline & House Standings, Visitors & Gate Passes, Events & PTM, Notices, Staff/HR, Alumni, Placements, IAM/Certificates/Audit, and the 26-schema / 203-table Schema Explorer.

## Quick Start
\`\`\`bash
flutter pub get
flutter test
flutter run -d chrome     # or android / ios / windows
\`\`\`
`);

/* ---------- Bundled JSON Assets (Real Web Preview Parity) ---------- */
add('assets/data/school_seed.json', 'Assets', 'json', 'Bundled multi-campus CampusGrid demo dataset (3 campuses, 12 students, 9 staff, all module records)', JSON.stringify(seedState, null, 2) + '\n');
add('assets/data/schema_catalog.json', 'Assets', 'json', 'Bundled 26-schema, 203-table, 14-view, 152-function PostgreSQL architecture catalog', JSON.stringify(schemaCatalog, null, 2) + '\n');

/* ---------- Platform Runners (Web, Android, iOS, Windows) ---------- */
add('web/index.html', 'Web Runner', 'html', 'Flutter Web entry HTML shell with PWA metadata', `
<!DOCTYPE html>
<html lang="en">
<head>
  <base href="$FLUTTER_BASE_HREF">
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="description" content="CampusGrid — Multi-tenant School SaaS built with Flutter for Web, Android, iOS, and Windows.">
  <meta name="apple-mobile-web-app-capable" content="yes">
  <meta name="apple-mobile-web-app-title" content="CampusGrid">
  <meta name="theme-color" content="#2B4C7E">
  <title>CampusGrid — School SaaS</title>
  <link rel="manifest" href="manifest.json">
</head>
<body style="background:#F6F7F9;margin:0;">
  <script src="flutter_bootstrap.js" async></script>
</body>
</html>
`);

add('web/manifest.json', 'Web Runner', 'json', 'Web App Manifest for installable PWA deployment', `
{
  "name": "CampusGrid School SaaS",
  "short_name": "CampusGrid",
  "start_url": ".",
  "display": "standalone",
  "background_color": "#F6F7F9",
  "theme_color": "#2B4C7E",
  "description": "Multi-tenant School SaaS for Staff, Teachers, Parents, and Students."
}
`);

add('android/settings.gradle.kts', 'Android Runner', 'kotlin', 'Android Gradle settings for Flutter embedding', `
pluginManagement {
    val flutterSdkPath = run {
        val properties = java.util.Properties()
        file("local.properties").inputStream().use { properties.load(it) }
        val flutterSdkPath = properties.getProperty("flutter.sdk")
        require(flutterSdkPath != null) { "flutter.sdk not set in local.properties" }
        flutterSdkPath
    }
    includeBuild("$flutterSdkPath/packages/flutter_tools/gradle")
    repositories {
        google()
        mavenCentral()
        gradlePluginPortal()
    }
}

plugins {
    id("dev.flutter.flutter-plugin-loader") version "1.0.0"
    id("com.android.application") version "8.5.2" apply false
    id("org.jetbrains.kotlin.android") version "2.0.20" apply false
}

include(":app")
`);

add('android/app/build.gradle.kts', 'Android Runner', 'kotlin', 'Android app Gradle build config (SDK 35, Kotlin 2.0)', `
plugins {
    id("com.android.application")
    id("kotlin-android")
    id("dev.flutter.flutter-gradle-plugin")
}

android {
    namespace = "com.campusgrid.app"
    compileSdk = 35

    defaultConfig {
        applicationId = "com.campusgrid.app"
        minSdk = 23
        targetSdk = 35
        versionCode = 1
        versionName = "1.0.0"
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    kotlinOptions {
        jvmTarget = "17"
    }

    buildTypes {
        release {
            signingConfig = signingConfigs.getByName("debug")
        }
    }
}

flutter {
    source = "../.."
}
`);

add('android/app/src/main/AndroidManifest.xml', 'Android Runner', 'xml', 'Android application manifest with internet permission', `
<manifest xmlns:android="http://schemas.android.com/apk/res/android">
    <uses-permission android:name="android.permission.INTERNET" />
    <application
        android:label="CampusGrid"
        android:name="\${applicationName}"
        android:enableOnBackInvokedCallback="true">
        <activity
            android:name=".MainActivity"
            android:exported="true"
            android:launchMode="singleTop"
            android:theme="@android:style/Theme.Light.NoTitleBar"
            android:configChanges="orientation|keyboardHidden|keyboard|screenSize|smallestScreenSize|locale|layoutDirection|fontScale|screenLayout|density|uiMode"
            android:hardwareAccelerated="true"
            android:windowSoftInputMode="adjustResize">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
        </activity>
        <meta-data android:name="flutterEmbedding" android:value="2" />
    </application>
</manifest>
`);

add('android/app/src/main/kotlin/com/campusgrid/app/MainActivity.kt', 'Android Runner', 'kotlin', 'Kotlin FlutterActivity entrypoint for Android', `
package com.campusgrid.app

import io.flutter.embedding.android.FlutterActivity

class MainActivity : FlutterActivity()
`);

add('ios/Runner/Info.plist', 'iOS Runner', 'xml', 'iOS bundle metadata, orientations, and display name', `
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>CFBundleDevelopmentRegion</key>
  <string>$(DEVELOPMENT_LANGUAGE)</string>
  <key>CFBundleDisplayName</key>
  <string>CampusGrid</string>
  <key>CFBundleExecutable</key>
  <string>$(EXECUTABLE_NAME)</string>
  <key>CFBundleIdentifier</key>
  <string>$(PRODUCT_BUNDLE_IDENTIFIER)</string>
  <key>CFBundleName</key>
  <string>campusgrid_flutter</string>
  <key>CFBundlePackageType</key>
  <string>APPL</string>
  <key>CFBundleShortVersionString</key>
  <string>1.0.0</string>
  <key>CFBundleVersion</key>
  <string>1</string>
  <key>UISupportedInterfaceOrientations</key>
  <array>
    <string>UIInterfaceOrientationPortrait</string>
    <string>UIInterfaceOrientationLandscapeLeft</string>
    <string>UIInterfaceOrientationLandscapeRight</string>
  </array>
  <key>UISupportedInterfaceOrientations~ipad</key>
  <array>
    <string>UIInterfaceOrientationPortrait</string>
    <string>UIInterfaceOrientationPortraitUpsideDown</string>
    <string>UIInterfaceOrientationLandscapeLeft</string>
    <string>UIInterfaceOrientationLandscapeRight</string>
  </array>
</dict>
</plist>
`);

add('ios/Runner/AppDelegate.swift', 'iOS Runner', 'swift', 'Swift FlutterAppDelegate entrypoint for iOS/iPadOS', `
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

add('windows/CMakeLists.txt', 'Windows Runner', 'cmake', 'Windows CMake build definition for native Win32 executable', `
cmake_minimum_required(VERSION 3.14)
project(campusgrid_flutter LANGUAGES CXX)

set(BINARY_NAME "campusgrid_flutter")
cmake_policy(SET CMP0063 NEW)

set(CMAKE_INSTALL_PREFIX "$<TARGET_FILE_DIR:\${BINARY_NAME}>" CACHE PATH "..." FORCE)
add_definitions(-DUNICODE -D_UNICODE)

include_directories("\${CMAKE_SOURCE_DIR}")
add_executable(\${BINARY_NAME} WIN32 "runner/main.cpp")
target_compile_features(\${BINARY_NAME} PUBLIC cxx_std_17)
`);

add('windows/runner/main.cpp', 'Windows Runner', 'cpp', 'Native Windows Win32 host runner for CampusGrid desktop', `
#include <windows.h>

int APIENTRY wWinMain(
    _In_ HINSTANCE instance,
    _In_opt_ HINSTANCE prev,
    _In_ wchar_t* command_line,
    _In_ int show_command) {
  // Attach Flutter engine & window host (generated via flutter create .)
  return EXIT_SUCCESS;
}
`);

add('windows/runner/runner.exe.manifest', 'Windows Runner', 'xml', 'Windows DPI-aware application manifest', `
<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<assembly xmlns="urn:schemas-microsoft-com:asm.v1" manifestVersion="1.0">
  <application xmlns="urn:schemas-microsoft-com:asm.v3">
    <windowsSettings>
      <dpiAwareness xmlns="http://schemas.microsoft.com/SMI/2016/WindowsSettings">PerMonitorV2</dpiAwareness>
    </windowsSettings>
  </application>
</assembly>
`);

/* ---------- Core Platform, Theme, Models, Rules, State, Router ---------- */
add('lib/platform/channel_info.dart', 'Core & State', 'dart', 'Adaptive platform detection across Web, Android, iOS, Windows, macOS, Linux', `
import 'package:flutter/foundation.dart';

enum ChannelKind { web, android, ios, windows, macos, linux, unknown }

class ChannelInfo {
  const ChannelInfo._();

  static ChannelKind get current {
    if (kIsWeb) return ChannelKind.web;
    switch (defaultTargetPlatform) {
      case TargetPlatform.android:
        return ChannelKind.android;
      case TargetPlatform.iOS:
        return ChannelKind.ios;
      case TargetPlatform.windows:
        return ChannelKind.windows;
      case TargetPlatform.macOS:
        return ChannelKind.macos;
      case TargetPlatform.linux:
        return ChannelKind.linux;
      case TargetPlatform.fuchsia:
        return ChannelKind.unknown;
    }
  }

  static String get label {
    switch (current) {
      case ChannelKind.web:
        return 'Web (PWA)';
      case ChannelKind.android:
        return 'Android Native';
      case ChannelKind.ios:
        return 'iOS Native';
      case ChannelKind.windows:
        return 'Windows Desktop';
      case ChannelKind.macos:
        return 'macOS Desktop';
      case ChannelKind.linux:
        return 'Linux Desktop';
      case ChannelKind.unknown:
        return 'Native';
    }
  }

  static bool get isDesktopLike =>
      current == ChannelKind.web ||
      current == ChannelKind.windows ||
      current == ChannelKind.macos ||
      current == ChannelKind.linux;
}
`);

add('lib/theme/campus_theme.dart', 'Core & State', 'dart', 'Academic Indigo Material 3 light & dark themes (Flutter 3.27+ safe APIs)', `
import 'package:flutter/material.dart';

class CampusPalette {
  const CampusPalette._();

  static const Color accentLight = Color(0xFF2B4C7E);
  static const Color accentDark = Color(0xFF7BA3E0);

  static const Color canvasLight = Color(0xFFF6F7F9);
  static const Color surfaceLight = Color(0xFFFFFFFF);
  static const Color borderLight = Color(0xFFE2E6EC);
  static const Color inkLight = Color(0xFF111827);
  static const Color mutedLight = Color(0xFF667085);

  static const Color canvasDark = Color(0xFF0D1117);
  static const Color surfaceDark = Color(0xFF141B24);
  static const Color borderDark = Color(0xFF243040);
  static const Color inkDark = Color(0xFFF2F5F8);
  static const Color mutedDark = Color(0xFF8492A6);

  static const Color ok = Color(0xFF156F4B);
  static const Color warn = Color(0xFF9A5B13);
  static const Color danger = Color(0xFFB4232C);
  static const Color info = Color(0xFF2B568A);
}

class CampusTheme {
  const CampusTheme._();

  static ThemeData light() {
    final scheme = ColorScheme.fromSeed(
      seedColor: CampusPalette.accentLight,
      brightness: Brightness.light,
      primary: CampusPalette.accentLight,
      surface: CampusPalette.surfaceLight,
    );
    return ThemeData(
      useMaterial3: true,
      colorScheme: scheme,
      scaffoldBackgroundColor: CampusPalette.canvasLight,
      dividerColor: CampusPalette.borderLight,
      cardTheme: CardThemeData(
        color: CampusPalette.surfaceLight,
        elevation: 0,
        margin: EdgeInsets.zero,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(8),
          side: const BorderSide(color: CampusPalette.borderLight),
        ),
      ),
      dialogTheme: DialogThemeData(
        backgroundColor: CampusPalette.surfaceLight,
        surfaceTintColor: Colors.transparent,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(10),
          side: const BorderSide(color: CampusPalette.borderLight),
        ),
      ),
      tabBarTheme: const TabBarThemeData(
        labelColor: CampusPalette.accentLight,
        unselectedLabelColor: CampusPalette.mutedLight,
        indicatorColor: CampusPalette.accentLight,
      ),
      appBarTheme: const AppBarTheme(
        backgroundColor: CampusPalette.surfaceLight,
        foregroundColor: CampusPalette.inkLight,
        elevation: 0,
        scrolledUnderElevation: 0,
        surfaceTintColor: Colors.transparent,
      ),
      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        fillColor: CampusPalette.surfaceLight,
        isDense: true,
        contentPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
        border: OutlineInputBorder(
          borderRadius: BorderRadius.circular(6),
          borderSide: const BorderSide(color: CampusPalette.borderLight),
        ),
        enabledBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(6),
          borderSide: const BorderSide(color: CampusPalette.borderLight),
        ),
      ),
    );
  }

  static ThemeData dark() {
    final scheme = ColorScheme.fromSeed(
      seedColor: CampusPalette.accentDark,
      brightness: Brightness.dark,
      primary: CampusPalette.accentDark,
      surface: CampusPalette.surfaceDark,
    );
    return ThemeData(
      useMaterial3: true,
      colorScheme: scheme,
      scaffoldBackgroundColor: CampusPalette.canvasDark,
      dividerColor: CampusPalette.borderDark,
      cardTheme: CardThemeData(
        color: CampusPalette.surfaceDark,
        elevation: 0,
        margin: EdgeInsets.zero,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(8),
          side: const BorderSide(color: CampusPalette.borderDark),
        ),
      ),
      dialogTheme: DialogThemeData(
        backgroundColor: CampusPalette.surfaceDark,
        surfaceTintColor: Colors.transparent,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(10),
          side: const BorderSide(color: CampusPalette.borderDark),
        ),
      ),
      tabBarTheme: const TabBarThemeData(
        labelColor: CampusPalette.accentDark,
        unselectedLabelColor: CampusPalette.mutedDark,
        indicatorColor: CampusPalette.accentDark,
      ),
      appBarTheme: const AppBarTheme(
        backgroundColor: CampusPalette.surfaceDark,
        foregroundColor: CampusPalette.inkDark,
        elevation: 0,
        scrolledUnderElevation: 0,
        surfaceTintColor: Colors.transparent,
      ),
      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        fillColor: CampusPalette.surfaceDark,
        isDense: true,
        contentPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
        border: OutlineInputBorder(
          borderRadius: BorderRadius.circular(6),
          borderSide: const BorderSide(color: CampusPalette.borderDark),
        ),
        enabledBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(6),
          borderSide: const BorderSide(color: CampusPalette.borderDark),
        ),
      ),
    );
  }
}
`);

add('lib/models/school_models.dart', 'Core & State', 'dart', 'Complete typed Dart domain models with JSON parsing covering all 26 SMS schemas', `
enum CampusPersona { staff, teacher, parent, student }

double _d(Object? v, [double fallback = 0]) {
  if (v is num) return v.toDouble();
  return double.tryParse(v?.toString() ?? '') ?? fallback;
}

int _i(Object? v, [int fallback = 0]) {
  if (v is int) return v;
  if (v is num) return v.toInt();
  return int.tryParse(v?.toString() ?? '') ?? fallback;
}

String _s(Object? v, [String fallback = '']) => v?.toString() ?? fallback;

List<String> _strList(Object? v) {
  if (v is List) return v.map((e) => e.toString()).toList();
  return const [];
}

class CampusTenant {
  const CampusTenant({
    required this.id,
    required this.orgId,
    required this.code,
    required this.name,
    required this.type,
    required this.city,
    required this.academicYear,
    required this.term,
    required this.studentCount,
    required this.staffCount,
    required this.attendanceThreshold,
    required this.address,
  });

  final String id;
  final String orgId;
  final String code;
  final String name;
  final String type;
  final String city;
  final String academicYear;
  final String term;
  final int studentCount;
  final int staffCount;
  final double attendanceThreshold;
  final String address;

  bool get isHigherEd => type == 'higher_ed';

  factory CampusTenant.fromJson(Map<String, dynamic> j) => CampusTenant(
        id: _s(j['id']),
        orgId: _s(j['orgId']),
        code: _s(j['code']),
        name: _s(j['name']),
        type: _s(j['type'], 'k12'),
        city: _s(j['city']),
        academicYear: _s(j['academicYear']),
        term: _s(j['term']),
        studentCount: _i(j['studentCount']),
        staffCount: _i(j['staffCount']),
        attendanceThreshold: _d(j['attendanceThreshold'], 75),
        address: _s(j['address']),
      );
}

class PersonaProfile {
  const PersonaProfile({
    required this.personId,
    required this.name,
    required this.title,
    required this.email,
    this.staffId = '',
    this.studentId = '',
    this.childIds = const [],
    this.roles = const [],
    this.dualRoleNote = '',
  });

  final String personId;
  final String name;
  final String title;
  final String email;
  final String staffId;
  final String studentId;
  final List<String> childIds;
  final List<String> roles;
  final String dualRoleNote;

  factory PersonaProfile.fromJson(Map<String, dynamic> j) => PersonaProfile(
        personId: _s(j['personId']),
        name: _s(j['name']),
        title: _s(j['title']),
        email: _s(j['email']),
        staffId: _s(j['staffId']),
        studentId: _s(j['studentId']),
        childIds: _strList(j['childIds']),
        roles: _strList(j['roles']),
        dualRoleNote: _s(j['dualRoleNote']),
      );
}

class HouseRecord {
  const HouseRecord({required this.id, required this.campusId, required this.name, required this.color});
  final String id;
  final String campusId;
  final String name;
  final String color;

  factory HouseRecord.fromJson(Map<String, dynamic> j) => HouseRecord(
        id: _s(j['id']),
        campusId: _s(j['campusId']),
        name: _s(j['name']),
        color: _s(j['color'], '#2B4C7E'),
      );
}

class AllergenProfile {
  const AllergenProfile({required this.allergen, required this.severity, this.notes = ''});
  final String allergen;
  final String severity;
  final String notes;

  factory AllergenProfile.fromJson(Map<String, dynamic> j) => AllergenProfile(
        allergen: _s(j['allergen']),
        severity: _s(j['severity'], 'mild'),
        notes: _s(j['notes']),
      );
}

class StudentRecord {
  StudentRecord({
    required this.id,
    required this.campusId,
    required this.personId,
    required this.admissionNo,
    required this.name,
    required this.gradeOrProgram,
    required this.section,
    required this.houseId,
    required this.status,
    required this.attendanceHistory,
    required this.gpaOrPct,
    required this.cgpa,
    required this.merits,
    required this.guardianName,
    required this.guardianPhone,
    required this.email,
    required this.bloodGroup,
    required this.dob,
    required this.allergens,
    this.routeName = '',
    this.busStop = '',
    this.hostelRoom = '',
  });

  final String id;
  final String campusId;
  final String personId;
  final String admissionNo;
  final String name;
  final String gradeOrProgram;
  final String section;
  final String houseId;
  final String status;
  final List<String> attendanceHistory;
  final double gpaOrPct;
  final double cgpa;
  int merits;
  final String guardianName;
  final String guardianPhone;
  final String email;
  final String bloodGroup;
  final String dob;
  final List<AllergenProfile> allergens;
  final String routeName;
  final String busStop;
  final String hostelRoom;

  bool get hasAnaphylaxis => allergens.any((a) => a.severity.toLowerCase() == 'anaphylaxis');

  factory StudentRecord.fromJson(Map<String, dynamic> j) => StudentRecord(
        id: _s(j['id']),
        campusId: _s(j['campusId']),
        personId: _s(j['personId']),
        admissionNo: _s(j['admissionNo']),
        name: _s(j['name']),
        gradeOrProgram: _s(j['gradeOrProgram']),
        section: _s(j['section']),
        houseId: _s(j['houseId']),
        status: _s(j['status'], 'active'),
        attendanceHistory: _strList(j['attendanceHistory']),
        gpaOrPct: _d(j['gpaOrPct']),
        cgpa: _d(j['cgpa']),
        merits: _i(j['merits']),
        guardianName: _s(j['guardianName']),
        guardianPhone: _s(j['guardianPhone']),
        email: _s(j['email']),
        bloodGroup: _s(j['bloodGroup'], 'O+'),
        dob: _s(j['dob']),
        allergens: (j['allergens'] as List? ?? const [])
            .map((e) => AllergenProfile.fromJson(Map<String, dynamic>.from(e as Map)))
            .toList(),
        routeName: _s(j['routeName']),
        busStop: _s(j['busStop']),
        hostelRoom: _s(j['hostelRoom']),
      );
}

class StaffRecord {
  StaffRecord({
    required this.id,
    required this.campusId,
    required this.code,
    required this.name,
    required this.designation,
    required this.department,
    required this.type,
    required this.status,
    required this.salary,
    required this.leaveBalance,
    required this.email,
    required this.alsoGuardian,
  });

  final String id;
  final String campusId;
  final String code;
  final String name;
  final String designation;
  final String department;
  final String type;
  final String status;
  final double salary;
  int leaveBalance;
  final String email;
  final bool alsoGuardian;

  factory StaffRecord.fromJson(Map<String, dynamic> j) => StaffRecord(
        id: _s(j['id']),
        campusId: _s(j['campusId']),
        code: _s(j['code']),
        name: _s(j['name']),
        designation: _s(j['designation']),
        department: _s(j['department']),
        type: _s(j['type']),
        status: _s(j['status'], 'active'),
        salary: _d(j['salary']),
        leaveBalance: _i(j['leaveBalance']),
        email: _s(j['email']),
        alsoGuardian: j['alsoGuardian'] == true,
      );
}

class OfferingRecord {
  const OfferingRecord({
    required this.id,
    required this.campusId,
    required this.code,
    required this.title,
    required this.section,
    required this.instructorId,
    required this.instructor,
    required this.room,
    required this.credits,
    required this.enrolled,
    required this.schedule,
    required this.status,
    required this.avgScore,
  });

  final String id;
  final String campusId;
  final String code;
  final String title;
  final String section;
  final String instructorId;
  final String instructor;
  final String room;
  final int credits;
  final int enrolled;
  final String schedule;
  final String status;
  final double avgScore;

  factory OfferingRecord.fromJson(Map<String, dynamic> j) => OfferingRecord(
        id: _s(j['id']),
        campusId: _s(j['campusId']),
        code: _s(j['code']),
        title: _s(j['title']),
        section: _s(j['section']),
        instructorId: _s(j['instructorId']),
        instructor: _s(j['instructor']),
        room: _s(j['room']),
        credits: _i(j['credits']),
        enrolled: _i(j['enrolled']),
        schedule: _s(j['schedule']),
        status: _s(j['status'], 'active'),
        avgScore: _d(j['avgScore']),
      );
}

class TimetableSlot {
  const TimetableSlot({
    required this.id,
    required this.campusId,
    required this.day,
    required this.period,
    required this.section,
    required this.course,
    required this.teacher,
    required this.room,
    required this.substitution,
  });

  final String id;
  final String campusId;
  final String day;
  final String period;
  final String section;
  final String course;
  final String teacher;
  final String room;
  final bool substitution;

  factory TimetableSlot.fromJson(Map<String, dynamic> j) => TimetableSlot(
        id: _s(j['id']),
        campusId: _s(j['campusId']),
        day: _s(j['day']),
        period: _s(j['period']),
        section: _s(j['section']),
        course: _s(j['course']),
        teacher: _s(j['teacher']),
        room: _s(j['room']),
        substitution: j['substitution'] == true,
      );
}

class AttendanceEntry {
  AttendanceEntry({required this.studentId, required this.code, this.reason = ''});
  final String studentId;
  String code;
  String reason;

  factory AttendanceEntry.fromJson(Map<String, dynamic> j) => AttendanceEntry(
        studentId: _s(j['studentId']),
        code: _s(j['code'], 'P'),
        reason: _s(j['reason']),
      );
}

class AttendanceSession {
  AttendanceSession({
    required this.id,
    required this.campusId,
    required this.section,
    required this.course,
    required this.date,
    required this.period,
    required this.status,
    required this.takenBy,
    required this.entries,
  });

  final String id;
  final String campusId;
  final String section;
  final String course;
  final String date;
  final String period;
  String status;
  final String takenBy;
  final List<AttendanceEntry> entries;

  factory AttendanceSession.fromJson(Map<String, dynamic> j) => AttendanceSession(
        id: _s(j['id']),
        campusId: _s(j['campusId']),
        section: _s(j['section']),
        course: _s(j['course']),
        date: _s(j['date']),
        period: _s(j['period']),
        status: _s(j['status'], 'open'),
        takenBy: _s(j['takenBy']),
        entries: (j['entries'] as List? ?? const [])
            .map((e) => AttendanceEntry.fromJson(Map<String, dynamic>.from(e as Map)))
            .toList(),
      );
}

class StudentLeaveRecord {
  StudentLeaveRecord({
    required this.id,
    required this.campusId,
    required this.studentId,
    required this.studentName,
    required this.from,
    required this.to,
    required this.reason,
    required this.status,
  });

  final String id;
  final String campusId;
  final String studentId;
  final String studentName;
  final String from;
  final String to;
  final String reason;
  String status;

  factory StudentLeaveRecord.fromJson(Map<String, dynamic> j) => StudentLeaveRecord(
        id: _s(j['id']),
        campusId: _s(j['campusId']),
        studentId: _s(j['studentId']),
        studentName: _s(j['studentName']),
        from: _s(j['from']),
        to: _s(j['to']),
        reason: _s(j['reason']),
        status: _s(j['status'], 'pending'),
      );
}

class StaffLeaveRecord {
  StaffLeaveRecord({
    required this.id,
    required this.campusId,
    required this.staffId,
    required this.staffName,
    required this.type,
    required this.from,
    required this.to,
    required this.days,
    required this.status,
    required this.note,
  });

  final String id;
  final String campusId;
  final String staffId;
  final String staffName;
  final String type;
  final String from;
  final String to;
  final int days;
  String status;
  final String note;

  factory StaffLeaveRecord.fromJson(Map<String, dynamic> j) => StaffLeaveRecord(
        id: _s(j['id']),
        campusId: _s(j['campusId']),
        staffId: _s(j['staffId']),
        staffName: _s(j['staffName']),
        type: _s(j['type']),
        from: _s(j['from']),
        to: _s(j['to']),
        days: _i(j['days'], 1),
        status: _s(j['status'], 'pending'),
        note: _s(j['note']),
      );
}

class AssignmentRecord {
  AssignmentRecord({
    required this.id,
    required this.campusId,
    required this.course,
    required this.section,
    required this.title,
    required this.dueOn,
    required this.maxPoints,
    required this.submittedCount,
    required this.totalCount,
    required this.status,
  });

  final String id;
  final String campusId;
  final String course;
  final String section;
  final String title;
  final String dueOn;
  final int maxPoints;
  int submittedCount;
  final int totalCount;
  final String status;

  factory AssignmentRecord.fromJson(Map<String, dynamic> j) => AssignmentRecord(
        id: _s(j['id']),
        campusId: _s(j['campusId']),
        course: _s(j['course']),
        section: _s(j['section']),
        title: _s(j['title']),
        dueOn: _s(j['dueOn']),
        maxPoints: _i(j['maxPoints'], 100),
        submittedCount: _i(j['submittedCount']),
        totalCount: _i(j['totalCount'], 1),
        status: _s(j['status'], 'open'),
      );
}

class SubmissionRecord {
  SubmissionRecord({
    required this.id,
    required this.campusId,
    required this.assignmentId,
    required this.studentId,
    required this.studentName,
    required this.submittedAt,
    required this.status,
    required this.maxPoints,
    this.score,
    this.feedback = '',
  });

  final String id;
  final String campusId;
  final String assignmentId;
  final String studentId;
  final String studentName;
  final String submittedAt;
  String status;
  final int maxPoints;
  double? score;
  String feedback;

  factory SubmissionRecord.fromJson(Map<String, dynamic> j) => SubmissionRecord(
        id: _s(j['id']),
        campusId: _s(j['campusId']),
        assignmentId: _s(j['assignmentId']),
        studentId: _s(j['studentId']),
        studentName: _s(j['studentName']),
        submittedAt: _s(j['submittedAt']),
        status: _s(j['status'], 'submitted'),
        maxPoints: _i(j['maxPoints'], 100),
        score: j['score'] == null ? null : _d(j['score']),
        feedback: _s(j['feedback']),
      );
}

class ExamWeight {
  const ExamWeight({required this.label, required this.weight});
  final String label;
  final double weight;
}

class ExamPlan {
  const ExamPlan({
    required this.id,
    required this.campusId,
    required this.name,
    required this.course,
    required this.weights,
    required this.status,
    required this.date,
  });

  final String id;
  final String campusId;
  final String name;
  final String course;
  final List<ExamWeight> weights;
  final String status;
  final String date;

  factory ExamPlan.fromJson(Map<String, dynamic> j) {
    final raw = j['weights'];
    final list = <ExamWeight>[];
    if (raw is List) {
      for (final e in raw) {
        if (e is Map) {
          list.add(ExamWeight(label: _s(e['label'] ?? e['name'], 'Part'), weight: _d(e['weight'])));
        }
      }
    }
    return ExamPlan(
      id: _s(j['id']),
      campusId: _s(j['campusId']),
      name: _s(j['name']),
      course: _s(j['course']),
      weights: list,
      status: _s(j['status'], 'scheduled'),
      date: _s(j['date']),
    );
  }
}

class CourseResultRecord {
  const CourseResultRecord({
    required this.id,
    required this.campusId,
    required this.studentId,
    required this.course,
    required this.title,
    required this.credits,
    required this.percentage,
    required this.status,
  });

  final String id;
  final String campusId;
  final String studentId;
  final String course;
  final String title;
  final int credits;
  final double percentage;
  final String status;

  factory CourseResultRecord.fromJson(Map<String, dynamic> j) => CourseResultRecord(
        id: _s(j['id']),
        campusId: _s(j['campusId']),
        studentId: _s(j['studentId']),
        course: _s(j['course']),
        title: _s(j['title']),
        credits: _i(j['credits'], 3),
        percentage: _d(j['percentage']),
        status: _s(j['status'], 'published'),
      );
}

class AdmissionRecord {
  AdmissionRecord({
    required this.id,
    required this.campusId,
    required this.refNo,
    required this.applicant,
    required this.target,
    required this.source,
    required this.status,
    required this.submittedOn,
    required this.score,
  });

  final String id;
  final String campusId;
  final String refNo;
  final String applicant;
  final String target;
  final String source;
  String status;
  final String submittedOn;
  final int score;

  factory AdmissionRecord.fromJson(Map<String, dynamic> j) => AdmissionRecord(
        id: _s(j['id']),
        campusId: _s(j['campusId']),
        refNo: _s(j['refNo']),
        applicant: _s(j['applicant']),
        target: _s(j['target']),
        source: _s(j['source']),
        status: _s(j['status'], 'inquiry'),
        submittedOn: _s(j['submittedOn']),
        score: _i(j['score']),
      );
}

class FeeInvoice {
  FeeInvoice({
    required this.id,
    required this.campusId,
    required this.number,
    required this.studentId,
    required this.studentName,
    required this.item,
    required this.totalAmount,
    required this.paidAmount,
    required this.dueOn,
    this.status = 'issued',
  });

  final String id;
  final String campusId;
  final String number;
  final String studentId;
  final String studentName;
  final String item;
  final double totalAmount;
  double paidAmount;
  final String dueOn;
  String status;

  factory FeeInvoice.fromJson(Map<String, dynamic> j) => FeeInvoice(
        id: _s(j['id']),
        campusId: _s(j['campusId']),
        number: _s(j['number']),
        studentId: _s(j['studentId']),
        studentName: _s(j['studentName']),
        item: _s(j['item']),
        totalAmount: _d(j['totalAmount']),
        paidAmount: _d(j['paidAmount']),
        dueOn: _s(j['dueOn']),
        status: _s(j['status'], 'issued'),
      );
}

class ExpenseRecord {
  const ExpenseRecord({
    required this.id,
    required this.campusId,
    required this.ref,
    required this.category,
    required this.vendor,
    required this.amount,
    required this.date,
    required this.status,
  });

  final String id;
  final String campusId;
  final String ref;
  final String category;
  final String vendor;
  final double amount;
  final String date;
  final String status;

  factory ExpenseRecord.fromJson(Map<String, dynamic> j) => ExpenseRecord(
        id: _s(j['id']),
        campusId: _s(j['campusId']),
        ref: _s(j['ref']),
        category: _s(j['category']),
        vendor: _s(j['vendor']),
        amount: _d(j['amount']),
        date: _s(j['date']),
        status: _s(j['status']),
      );
}

class CanteenItem {
  const CanteenItem({
    required this.id,
    required this.campusId,
    required this.name,
    required this.category,
    required this.price,
    required this.calories,
    required this.allergens,
  });

  final String id;
  final String campusId;
  final String name;
  final String category;
  final double price;
  final int calories;
  final List<String> allergens;

  factory CanteenItem.fromJson(Map<String, dynamic> j) => CanteenItem(
        id: _s(j['id']),
        campusId: _s(j['campusId']),
        name: _s(j['name']),
        category: _s(j['category']),
        price: _d(j['price']),
        calories: _i(j['calories']),
        allergens: _strList(j['allergens']),
      );
}

class CanteenWallet {
  CanteenWallet({
    required this.id,
    required this.campusId,
    required this.studentId,
    required this.studentName,
    required this.balance,
    required this.dailyLimit,
    required this.spentToday,
    required this.status,
  });

  final String id;
  final String campusId;
  final String studentId;
  final String studentName;
  double balance;
  final double dailyLimit;
  double spentToday;
  final String status;

  factory CanteenWallet.fromJson(Map<String, dynamic> j) => CanteenWallet(
        id: _s(j['id']),
        campusId: _s(j['campusId']),
        studentId: _s(j['studentId']),
        studentName: _s(j['studentName']),
        balance: _d(j['balance']),
        dailyLimit: _d(j['dailyLimit'], 25),
        spentToday: _d(j['spentToday']),
        status: _s(j['status'], 'active'),
      );
}

class CanteenOrderRecord {
  const CanteenOrderRecord({
    required this.id,
    required this.campusId,
    required this.studentId,
    required this.studentName,
    required this.itemName,
    required this.amount,
    required this.channel,
    required this.status,
    required this.orderedAt,
    this.note = '',
  });

  final String id;
  final String campusId;
  final String studentId;
  final String studentName;
  final String itemName;
  final double amount;
  final String channel;
  final String status;
  final String orderedAt;
  final String note;

  factory CanteenOrderRecord.fromJson(Map<String, dynamic> j) => CanteenOrderRecord(
        id: _s(j['id']),
        campusId: _s(j['campusId']),
        studentId: _s(j['studentId']),
        studentName: _s(j['studentName']),
        itemName: _s(j['itemName']),
        amount: _d(j['amount']),
        channel: _s(j['channel'], 'POS'),
        status: _s(j['status'], 'completed'),
        orderedAt: _s(j['orderedAt']),
        note: _s(j['note']),
      );
}

class LibraryBook {
  LibraryBook({
    required this.id,
    required this.campusId,
    required this.isbn,
    required this.title,
    required this.author,
    required this.category,
    required this.totalCopies,
    required this.available,
  });

  final String id;
  final String campusId;
  final String isbn;
  final String title;
  final String author;
  final String category;
  final int totalCopies;
  int available;

  factory LibraryBook.fromJson(Map<String, dynamic> j) => LibraryBook(
        id: _s(j['id']),
        campusId: _s(j['campusId']),
        isbn: _s(j['isbn']),
        title: _s(j['title']),
        author: _s(j['author']),
        category: _s(j['category']),
        totalCopies: _i(j['totalCopies'], 1),
        available: _i(j['available']),
      );
}

class BookLoan {
  BookLoan({
    required this.id,
    required this.campusId,
    required this.bookId,
    required this.title,
    required this.studentId,
    required this.borrower,
    required this.issuedOn,
    required this.dueOn,
    this.returnedOn,
    this.finePerDay = 0.5,
  });

  final String id;
  final String campusId;
  final String bookId;
  final String title;
  final String studentId;
  final String borrower;
  final String issuedOn;
  final String dueOn;
  String? returnedOn;
  final double finePerDay;

  bool get isReturned => returnedOn != null && returnedOn!.isNotEmpty;

  factory BookLoan.fromJson(Map<String, dynamic> j) => BookLoan(
        id: _s(j['id']),
        campusId: _s(j['campusId']),
        bookId: _s(j['bookId']),
        title: _s(j['title']),
        studentId: _s(j['studentId']),
        borrower: _s(j['borrower']),
        issuedOn: _s(j['issuedOn']),
        dueOn: _s(j['dueOn']),
        returnedOn: j['returnedOn']?.toString(),
        finePerDay: _d(j['finePerDay'], 0.5),
      );
}

class VehicleRecord {
  const VehicleRecord({
    required this.id,
    required this.campusId,
    required this.regNo,
    required this.route,
    required this.driver,
    required this.capacity,
    required this.assigned,
    required this.insuranceDue,
    required this.status,
    required this.lastStop,
  });

  final String id;
  final String campusId;
  final String regNo;
  final String route;
  final String driver;
  final int capacity;
  final int assigned;
  final String insuranceDue;
  final String status;
  final String lastStop;

  int get daysToInsuranceExpiry {
    final due = DateTime.tryParse(insuranceDue);
    final ref = DateTime.tryParse('2026-12-21');
    if (due == null || ref == null) return 999;
    return due.difference(ref).inDays;
  }

  factory VehicleRecord.fromJson(Map<String, dynamic> j) => VehicleRecord(
        id: _s(j['id']),
        campusId: _s(j['campusId']),
        regNo: _s(j['regNo']),
        route: _s(j['route']),
        driver: _s(j['driver']),
        capacity: _i(j['capacity']),
        assigned: _i(j['assigned']),
        insuranceDue: _s(j['insuranceDue']),
        status: _s(j['status'], 'active'),
        lastStop: _s(j['lastStop']),
      );
}

class OutpassRecord {
  OutpassRecord({
    required this.id,
    required this.campusId,
    required this.studentId,
    required this.studentName,
    required this.hostel,
    required this.reason,
    required this.departOn,
    required this.returnOn,
    required this.status,
  });

  final String id;
  final String campusId;
  final String studentId;
  final String studentName;
  final String hostel;
  final String reason;
  final String departOn;
  final String returnOn;
  String status;

  factory OutpassRecord.fromJson(Map<String, dynamic> j) => OutpassRecord(
        id: _s(j['id']),
        campusId: _s(j['campusId']),
        studentId: _s(j['studentId']),
        studentName: _s(j['studentName']),
        hostel: _s(j['hostel']),
        reason: _s(j['reason']),
        departOn: _s(j['departOn']),
        returnOn: _s(j['returnOn']),
        status: _s(j['status'], 'requested'),
      );
}

class InventoryItem {
  const InventoryItem({
    required this.id,
    required this.campusId,
    required this.sku,
    required this.name,
    required this.category,
    required this.onHand,
    required this.reorderAt,
    required this.unit,
    required this.status,
  });

  final String id;
  final String campusId;
  final String sku;
  final String name;
  final String category;
  final int onHand;
  final int reorderAt;
  final String unit;
  final String status;

  factory InventoryItem.fromJson(Map<String, dynamic> j) => InventoryItem(
        id: _s(j['id']),
        campusId: _s(j['campusId']),
        sku: _s(j['sku']),
        name: _s(j['name']),
        category: _s(j['category']),
        onHand: _i(j['onHand']),
        reorderAt: _i(j['reorderAt']),
        unit: _s(j['unit']),
        status: _s(j['status']),
      );
}

class ClinicVisit {
  const ClinicVisit({
    required this.id,
    required this.campusId,
    required this.studentId,
    required this.studentName,
    required this.date,
    required this.complaint,
    required this.action,
    required this.weightKg,
    required this.heightCm,
    required this.severeFlag,
  });

  final String id;
  final String campusId;
  final String studentId;
  final String studentName;
  final String date;
  final String complaint;
  final String action;
  final double weightKg;
  final double heightCm;
  final bool severeFlag;

  factory ClinicVisit.fromJson(Map<String, dynamic> j) => ClinicVisit(
        id: _s(j['id']),
        campusId: _s(j['campusId']),
        studentId: _s(j['studentId']),
        studentName: _s(j['studentName']),
        date: _s(j['date']),
        complaint: _s(j['complaint']),
        action: _s(j['action']),
        weightKg: _d(j['weightKg']),
        heightCm: _d(j['heightCm']),
        severeFlag: j['severeFlag'] == true,
      );
}

class DisciplineRecord {
  const DisciplineRecord({
    required this.id,
    required this.campusId,
    required this.studentId,
    required this.studentName,
    required this.kind,
    required this.category,
    required this.points,
    required this.date,
    required this.status,
    required this.note,
  });

  final String id;
  final String campusId;
  final String studentId;
  final String studentName;
  final String kind;
  final String category;
  final int points;
  final String date;
  final String status;
  final String note;

  factory DisciplineRecord.fromJson(Map<String, dynamic> j) => DisciplineRecord(
        id: _s(j['id']),
        campusId: _s(j['campusId']),
        studentId: _s(j['studentId']),
        studentName: _s(j['studentName']),
        kind: _s(j['kind']),
        category: _s(j['category']),
        points: _i(j['points']),
        date: _s(j['date']),
        status: _s(j['status']),
        note: _s(j['note']),
      );
}

class GatePassRecord {
  GatePassRecord({
    required this.id,
    required this.campusId,
    required this.studentId,
    required this.studentName,
    required this.guardian,
    required this.reason,
    required this.exitAt,
    required this.status,
  });

  final String id;
  final String campusId;
  final String studentId;
  final String studentName;
  final String guardian;
  final String reason;
  final String exitAt;
  String status;

  factory GatePassRecord.fromJson(Map<String, dynamic> j) => GatePassRecord(
        id: _s(j['id']),
        campusId: _s(j['campusId']),
        studentId: _s(j['studentId']),
        studentName: _s(j['studentName']),
        guardian: _s(j['guardian']),
        reason: _s(j['reason']),
        exitAt: _s(j['exitAt']),
        status: _s(j['status'], 'requested'),
      );
}

class VisitorRecord {
  const VisitorRecord({
    required this.id,
    required this.campusId,
    required this.name,
    required this.type,
    required this.host,
    required this.badge,
    required this.checkedInAt,
    required this.watchlist,
  });

  final String id;
  final String campusId;
  final String name;
  final String type;
  final String host;
  final String badge;
  final String checkedInAt;
  final bool watchlist;

  factory VisitorRecord.fromJson(Map<String, dynamic> j) => VisitorRecord(
        id: _s(j['id']),
        campusId: _s(j['campusId']),
        name: _s(j['name']),
        type: _s(j['type']),
        host: _s(j['host']),
        badge: _s(j['badge']),
        checkedInAt: _s(j['checkedInAt']),
        watchlist: j['watchlist'] == true,
      );
}

class EventRecord {
  const EventRecord({
    required this.id,
    required this.campusId,
    required this.title,
    required this.type,
    required this.date,
    required this.location,
    required this.rsvp,
    required this.capacity,
    required this.status,
  });

  final String id;
  final String campusId;
  final String title;
  final String type;
  final String date;
  final String location;
  final int rsvp;
  final int capacity;
  final String status;

  factory EventRecord.fromJson(Map<String, dynamic> j) => EventRecord(
        id: _s(j['id']),
        campusId: _s(j['campusId']),
        title: _s(j['title']),
        type: _s(j['type']),
        date: _s(j['date']),
        location: _s(j['location']),
        rsvp: _i(j['rsvp']),
        capacity: _i(j['capacity'], 1),
        status: _s(j['status']),
      );
}

class PtmSlotRecord {
  PtmSlotRecord({
    required this.id,
    required this.campusId,
    required this.teacher,
    required this.date,
    required this.time,
    required this.room,
    required this.status,
    required this.bookedBy,
  });

  final String id;
  final String campusId;
  final String teacher;
  final String date;
  final String time;
  final String room;
  String status;
  String bookedBy;

  factory PtmSlotRecord.fromJson(Map<String, dynamic> j) => PtmSlotRecord(
        id: _s(j['id']),
        campusId: _s(j['campusId']),
        teacher: _s(j['teacher']),
        date: _s(j['date']),
        time: _s(j['time']),
        room: _s(j['room']),
        status: _s(j['status'], 'available'),
        bookedBy: _s(j['bookedBy']),
      );
}

class NoticeRecord {
  const NoticeRecord({
    required this.id,
    required this.campusId,
    required this.title,
    required this.audience,
    required this.author,
    required this.date,
    required this.status,
    required this.body,
  });

  final String id;
  final String campusId;
  final String title;
  final String audience;
  final String author;
  final String date;
  final String status;
  final String body;

  factory NoticeRecord.fromJson(Map<String, dynamic> j) => NoticeRecord(
        id: _s(j['id']),
        campusId: _s(j['campusId']),
        title: _s(j['title']),
        audience: _s(j['audience']),
        author: _s(j['author']),
        date: _s(j['date']),
        status: _s(j['status'], 'published'),
        body: _s(j['body']),
      );
}

class AlumniRecord {
  const AlumniRecord({
    required this.id,
    required this.campusId,
    required this.name,
    required this.batch,
    required this.program,
    required this.role,
    required this.mentorAvailable,
  });

  final String id;
  final String campusId;
  final String name;
  final String batch;
  final String program;
  final String role;
  final bool mentorAvailable;

  factory AlumniRecord.fromJson(Map<String, dynamic> j) => AlumniRecord(
        id: _s(j['id']),
        campusId: _s(j['campusId']),
        name: _s(j['name']),
        batch: _s(j['batch']),
        program: _s(j['program']),
        role: _s(j['role']),
        mentorAvailable: j['mentorAvailable'] == true,
      );
}

class CampaignRecord {
  const CampaignRecord({
    required this.id,
    required this.campusId,
    required this.title,
    required this.goal,
    required this.raised,
    required this.donors,
    required this.status,
  });

  final String id;
  final String campusId;
  final String title;
  final double goal;
  final double raised;
  final int donors;
  final String status;

  factory CampaignRecord.fromJson(Map<String, dynamic> j) => CampaignRecord(
        id: _s(j['id']),
        campusId: _s(j['campusId']),
        title: _s(j['title']),
        goal: _d(j['goal']),
        raised: _d(j['raised']),
        donors: _i(j['donors']),
        status: _s(j['status']),
      );
}

class PlacementDrive {
  const PlacementDrive({
    required this.id,
    required this.campusId,
    required this.company,
    required this.role,
    required this.packageLabel,
    required this.minCgpa,
    required this.eligibleCount,
    required this.applicants,
    required this.deadline,
    required this.status,
  });

  final String id;
  final String campusId;
  final String company;
  final String role;
  final String packageLabel;
  final double minCgpa;
  final int eligibleCount;
  final int applicants;
  final String deadline;
  final String status;

  factory PlacementDrive.fromJson(Map<String, dynamic> j) => PlacementDrive(
        id: _s(j['id']),
        campusId: _s(j['campusId']),
        company: _s(j['company']),
        role: _s(j['role']),
        packageLabel: _s(j['package']),
        minCgpa: _d(j['minCgpa']),
        eligibleCount: _i(j['eligibleCount']),
        applicants: _i(j['applicants']),
        deadline: _s(j['deadline']),
        status: _s(j['status']),
      );
}

class CertificateRecord {
  CertificateRecord({
    required this.id,
    required this.campusId,
    required this.serial,
    required this.studentName,
    required this.type,
    required this.issuedOn,
    required this.status,
    required this.verifyCode,
  });

  final String id;
  final String campusId;
  final String serial;
  final String studentName;
  final String type;
  final String issuedOn;
  String status;
  final String verifyCode;

  factory CertificateRecord.fromJson(Map<String, dynamic> j) => CertificateRecord(
        id: _s(j['id']),
        campusId: _s(j['campusId']),
        serial: _s(j['serial']),
        studentName: _s(j['studentName']),
        type: _s(j['type']),
        issuedOn: _s(j['issuedOn']),
        status: _s(j['status']),
        verifyCode: _s(j['verifyCode']),
      );
}

class AuditLogRecord {
  const AuditLogRecord({
    required this.id,
    required this.campusId,
    required this.table,
    required this.action,
    required this.actor,
    required this.summary,
    required this.time,
  });

  final String id;
  final String campusId;
  final String table;
  final String action;
  final String actor;
  final String summary;
  final String time;

  factory AuditLogRecord.fromJson(Map<String, dynamic> j) => AuditLogRecord(
        id: _s(j['id']),
        campusId: _s(j['campusId']),
        table: _s(j['table']),
        action: _s(j['action']),
        actor: _s(j['actor']),
        summary: _s(j['summary']),
        time: _s(j['time']),
      );
}

class NotificationRecord {
  NotificationRecord({
    required this.id,
    required this.campusId,
    required this.title,
    required this.body,
    required this.time,
    required this.read,
    required this.route,
  });

  final String id;
  final String campusId;
  final String title;
  final String body;
  final String time;
  bool read;
  final String route;

  factory NotificationRecord.fromJson(Map<String, dynamic> j) => NotificationRecord(
        id: _s(j['id']),
        campusId: _s(j['campusId']),
        title: _s(j['title']),
        body: _s(j['body']),
        time: _s(j['time']),
        read: j['read'] == true,
        route: _s(j['route'], '/dashboard'),
      );
}

class SchemaEntry {
  const SchemaEntry({
    required this.name,
    required this.group,
    required this.title,
    required this.description,
    required this.tables,
    required this.views,
    required this.rules,
  });

  final String name;
  final String group;
  final String title;
  final String description;
  final List<String> tables;
  final List<String> views;
  final List<String> rules;

  factory SchemaEntry.fromJson(Map<String, dynamic> j) => SchemaEntry(
        name: _s(j['name']),
        group: _s(j['group']),
        title: _s(j['title']),
        description: _s(j['description']),
        tables: _strList(j['tables']),
        views: _strList(j['views']),
        rules: _strList(j['rules']),
      );
}
`);

add('lib/domain/school_rules.dart', 'Core & State', 'dart', 'Pure Dart ports of all PostgreSQL business rules & triggers (including BMI & term GPA)', `
import '../models/school_models.dart';

class GradeBand {
  const GradeBand({required this.letter, required this.point, required this.status});
  final String letter;
  final double point;
  final String status;
}

class AllergenCheckResult {
  const AllergenCheckResult({
    required this.safe,
    required this.blocked,
    required this.requiresOverride,
    required this.conflicts,
  });

  final bool safe;
  final bool blocked;
  final bool requiresOverride;
  final List<AllergenProfile> conflicts;
}

class SchoolRules {
  const SchoolRules._();

  static const Map<String, double?> attendanceWeights = {
    'P': 1.0,
    'L': 1.0,
    'OD': 1.0,
    'H': 0.5,
    'A': 0.0,
    'E': null,
  };

  static double? calcAttendancePct(List<String> marks) {
    if (marks.isEmpty) return null;
    double numerator = 0;
    double denominator = 0;
    for (final raw in marks) {
      final code = raw.toUpperCase();
      if (!attendanceWeights.containsKey(code)) continue;
      final weight = attendanceWeights[code];
      if (weight == null) continue;
      denominator += 1;
      numerator += weight;
    }
    if (denominator == 0) return null;
    return ((numerator / denominator) * 1000).round() / 10.0;
  }

  static bool isLowAttendance(double pct, {double threshold = 75}) => pct < threshold;

  static GradeBand resolveGradeBand(double percentage) {
    final pct = percentage.clamp(0, 100).toDouble();
    if (pct >= 93) return const GradeBand(letter: 'A', point: 4.0, status: 'pass');
    if (pct >= 90) return const GradeBand(letter: 'A-', point: 3.7, status: 'pass');
    if (pct >= 87) return const GradeBand(letter: 'B+', point: 3.3, status: 'pass');
    if (pct >= 83) return const GradeBand(letter: 'B', point: 3.0, status: 'pass');
    if (pct >= 80) return const GradeBand(letter: 'B-', point: 2.7, status: 'pass');
    if (pct >= 77) return const GradeBand(letter: 'C+', point: 2.3, status: 'pass');
    if (pct >= 73) return const GradeBand(letter: 'C', point: 2.0, status: 'pass');
    if (pct >= 70) return const GradeBand(letter: 'C-', point: 1.7, status: 'pass');
    if (pct >= 60) return const GradeBand(letter: 'D', point: 1.0, status: 'pass');
    return const GradeBand(letter: 'F', point: 0.0, status: 'fail');
  }

  static bool validateWeightsCap(List<double> weights) {
    double sum = 0;
    for (final w in weights) {
      if (w < 0) return false;
      sum += w;
    }
    return ((sum * 100).round() / 100.0) <= 100.0;
  }

  static double? calcTermGpa(List<({int credits, double gradePoint, String status})> results) {
    if (results.isEmpty) return null;
    double creditsSum = 0;
    double pointsSum = 0;
    for (final r in results) {
      if (r.status == 'withheld' || r.status == 'incomplete' || r.credits <= 0) continue;
      creditsSum += r.credits;
      pointsSum += r.credits * r.gradePoint;
    }
    if (creditsSum <= 0) return null;
    return ((pointsSum / creditsSum) * 100).round() / 100.0;
  }

  static String deriveInvoiceStatus(FeeInvoice invoice, String asOfIsoDate) {
    final base = invoice.status.toLowerCase();
    if (base == 'draft' || base == 'cancelled') return base;
    if (invoice.paidAmount >= invoice.totalAmount && invoice.totalAmount > 0) return 'paid';
    if (invoice.paidAmount > 0) return 'partially_paid';
    if (invoice.dueOn.isNotEmpty && invoice.dueOn.compareTo(asOfIsoDate) < 0) return 'overdue';
    return 'issued';
  }

  static double calcLibraryFine(String dueIsoDate, String returnedIsoDate, double finePerDay) {
    final due = DateTime.tryParse(dueIsoDate);
    final ret = DateTime.tryParse(returnedIsoDate);
    if (due == null || ret == null) return 0;
    final daysLate = ret.difference(due).inDays;
    if (daysLate <= 0) return 0;
    return ((daysLate * finePerDay) * 100).round() / 100.0;
  }

  static AllergenCheckResult checkAllergenConflict(
    List<String> itemAllergens,
    List<AllergenProfile> personAllergens,
  ) {
    final conflicts = <AllergenProfile>[];
    bool blocked = false;
    bool warn = false;
    for (final itemCode in itemAllergens) {
      final low = itemCode.toLowerCase();
      for (final pa in personAllergens) {
        if (pa.allergen.toLowerCase() != low) continue;
        conflicts.add(pa);
        if (pa.severity.toLowerCase() == 'anaphylaxis') {
          blocked = true;
        } else {
          warn = true;
        }
      }
    }
    return AllergenCheckResult(
      safe: conflicts.isEmpty,
      blocked: blocked,
      requiresOverride: !blocked && warn,
      conflicts: conflicts,
    );
  }

  static double? calcBmi(double weightKg, double heightCm) {
    final h = heightCm / 100.0;
    if (weightKg <= 0 || h <= 0) return null;
    return ((weightKg / (h * h)) * 10).round() / 10.0;
  }
}
`);

add('lib/routing/app_router.dart', 'Core & State', 'dart', 'Grouped, role-aware route catalog covering all 24 School SaaS screens', `
import 'package:flutter/material.dart';

class SchoolRouteMeta {
  const SchoolRouteMeta({
    required this.path,
    required this.group,
    required this.title,
    required this.shortLabel,
    required this.icon,
    required this.roles,
    this.badge,
  });

  final String path;
  final String group;
  final String title;
  final String shortLabel;
  final IconData icon;
  final List<String> roles;
  final String? badge;
}

class AppRouter {
  const AppRouter._();

  static const List<String> groupOrder = [
    'Workspace',
    'Academics',
    'Operations',
    'Student Life',
    'Community & System',
  ];

  static const List<SchoolRouteMeta> routes = [
    SchoolRouteMeta(path: '/dashboard', group: 'Workspace', title: 'Dashboard', shortLabel: 'Home', icon: Icons.dashboard_outlined, roles: ['staff', 'teacher', 'parent', 'student']),

    SchoolRouteMeta(path: '/students', group: 'Academics', title: 'Students & SIS', shortLabel: 'Students', icon: Icons.people_outline, roles: ['staff', 'teacher', 'parent']),
    SchoolRouteMeta(path: '/admissions', group: 'Academics', title: 'Admissions', shortLabel: 'Admit', icon: Icons.person_add_outlined, roles: ['staff']),
    SchoolRouteMeta(path: '/academic', group: 'Academics', title: 'Offerings', shortLabel: 'Courses', icon: Icons.menu_book_outlined, roles: ['staff', 'teacher', 'student']),
    SchoolRouteMeta(path: '/timetable', group: 'Academics', title: 'Timetable', shortLabel: 'Schedule', icon: Icons.calendar_view_week_outlined, roles: ['staff', 'teacher', 'parent', 'student']),
    SchoolRouteMeta(path: '/attendance', group: 'Academics', title: 'Attendance', shortLabel: 'Attend', icon: Icons.fact_check_outlined, roles: ['staff', 'teacher', 'parent', 'student']),
    SchoolRouteMeta(path: '/exams', group: 'Academics', title: 'Exams & GPA', shortLabel: 'Exams', icon: Icons.workspace_premium_outlined, roles: ['staff', 'teacher', 'parent', 'student']),
    SchoolRouteMeta(path: '/lms', group: 'Academics', title: 'LMS & Work', shortLabel: 'LMS', icon: Icons.assignment_outlined, roles: ['staff', 'teacher', 'parent', 'student']),

    SchoolRouteMeta(path: '/finance', group: 'Operations', title: 'Fees & Finance', shortLabel: 'Fees', icon: Icons.account_balance_wallet_outlined, roles: ['staff', 'parent', 'student']),
    SchoolRouteMeta(path: '/canteen', group: 'Operations', title: 'Canteen & Allergy', shortLabel: 'Canteen', icon: Icons.restaurant_outlined, roles: ['staff', 'teacher', 'parent', 'student']),
    SchoolRouteMeta(path: '/library', group: 'Operations', title: 'Library', shortLabel: 'Library', icon: Icons.local_library_outlined, roles: ['staff', 'teacher', 'student']),
    SchoolRouteMeta(path: '/transport', group: 'Operations', title: 'Transport', shortLabel: 'Fleet', icon: Icons.directions_bus_outlined, roles: ['staff', 'parent']),
    SchoolRouteMeta(path: '/hostel', group: 'Operations', title: 'Hostel & Outpass', shortLabel: 'Hostel', icon: Icons.home_work_outlined, roles: ['staff', 'parent', 'student']),
    SchoolRouteMeta(path: '/inventory', group: 'Operations', title: 'Inventory', shortLabel: 'Stock', icon: Icons.inventory_2_outlined, roles: ['staff']),

    SchoolRouteMeta(path: '/health', group: 'Student Life', title: 'Clinic & Health', shortLabel: 'Health', icon: Icons.medical_services_outlined, roles: ['staff', 'parent']),
    SchoolRouteMeta(path: '/discipline', group: 'Student Life', title: 'Merits & Houses', shortLabel: 'Merits', icon: Icons.military_tech_outlined, roles: ['staff', 'teacher', 'parent', 'student']),
    SchoolRouteMeta(path: '/visitor', group: 'Student Life', title: 'Visitors & Gate', shortLabel: 'Gate', icon: Icons.security_outlined, roles: ['staff', 'parent']),
    SchoolRouteMeta(path: '/events', group: 'Student Life', title: 'Events & PTM', shortLabel: 'Events', icon: Icons.event_outlined, roles: ['staff', 'teacher', 'parent', 'student']),

    SchoolRouteMeta(path: '/comms', group: 'Community & System', title: 'Notices', shortLabel: 'Notices', icon: Icons.campaign_outlined, roles: ['staff', 'teacher', 'parent', 'student']),
    SchoolRouteMeta(path: '/hr', group: 'Community & System', title: 'HR & Payroll', shortLabel: 'Staff', icon: Icons.badge_outlined, roles: ['staff', 'teacher']),
    SchoolRouteMeta(path: '/alumni', group: 'Community & System', title: 'Alumni', shortLabel: 'Alumni', icon: Icons.groups_outlined, roles: ['staff', 'student']),
    SchoolRouteMeta(path: '/partners', group: 'Community & System', title: 'Placements', shortLabel: 'Careers', icon: Icons.work_outline, roles: ['staff', 'student']),
    SchoolRouteMeta(path: '/iam', group: 'Community & System', title: 'IAM & Audit', shortLabel: 'Audit', icon: Icons.admin_panel_settings_outlined, roles: ['staff']),
    SchoolRouteMeta(path: '/schema', group: 'Community & System', title: 'Schema Explorer', shortLabel: 'Schema', icon: Icons.storage_outlined, roles: ['staff', 'teacher', 'parent', 'student']),
  ];

  static List<SchoolRouteMeta> routesForPersona(String personaName) {
    return routes.where((r) => r.roles.contains(personaName)).toList();
  }

  static SchoolRouteMeta byPath(String path) {
    return routes.firstWhere((r) => r.path == path, orElse: () => routes.first);
  }
}
`);

add('lib/state/school_controller.dart', 'Core & State', 'dart', 'Multi-tenant ChangeNotifier state store loading bundled JSON assets and handling all mutations', `
import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import '../domain/school_rules.dart';
import '../models/school_models.dart';

class SchoolController extends ChangeNotifier {
  static String todayIso = '2026-12-21';

  bool loaded = false;
  ThemeMode themeMode = ThemeMode.light;
  String activeCampusId = 'GW-N';
  CampusPersona activePersona = CampusPersona.staff;
  String selectedChildId = 'stu-n-02';

  int totalSchemas = 26;
  int totalTables = 203;
  int totalViews = 14;
  int totalFunctions = 152;
  List<SchemaEntry> schemas = [];

  Map<String, Map<String, PersonaProfile>> _personasByCampus = {};
  List<CampusTenant> campuses = [];
  List<HouseRecord> _houses = [];
  List<StudentRecord> _students = [];
  List<StaffRecord> _staff = [];
  List<OfferingRecord> _offerings = [];
  List<TimetableSlot> _timetable = [];
  List<AttendanceSession> _attendanceSessions = [];
  List<StudentLeaveRecord> _studentLeaves = [];
  List<StaffLeaveRecord> _staffLeaves = [];
  List<AssignmentRecord> _assignments = [];
  List<SubmissionRecord> _submissions = [];
  List<ExamPlan> _exams = [];
  List<CourseResultRecord> _results = [];
  List<AdmissionRecord> _admissions = [];
  List<FeeInvoice> _invoices = [];
  List<ExpenseRecord> _expenses = [];
  List<CanteenItem> _canteenMenu = [];
  List<CanteenWallet> _wallets = [];
  List<CanteenOrderRecord> _canteenOrders = [];
  List<LibraryBook> _books = [];
  List<BookLoan> _loans = [];
  List<VehicleRecord> _vehicles = [];
  List<OutpassRecord> _outpasses = [];
  List<InventoryItem> _inventory = [];
  List<ClinicVisit> _clinicVisits = [];
  List<DisciplineRecord> _discipline = [];
  List<GatePassRecord> _gatePasses = [];
  List<VisitorRecord> _visitors = [];
  List<EventRecord> _events = [];
  List<PtmSlotRecord> _ptmSlots = [];
  List<NoticeRecord> _notices = [];
  List<AlumniRecord> _alumni = [];
  List<CampaignRecord> _campaigns = [];
  List<PlacementDrive> _placements = [];
  List<CertificateRecord> _certificates = [];
  List<AuditLogRecord> _auditLogs = [];
  List<NotificationRecord> _notifications = [];

  Future<void> initialize() async {
    final seedRaw = await rootBundle.loadString('assets/data/school_seed.json');
    final catRaw = await rootBundle.loadString('assets/data/schema_catalog.json');
    _applySeedJson(jsonDecode(seedRaw) as Map<String, dynamic>);
    _applyCatalogJson(jsonDecode(catRaw) as Map<String, dynamic>);
    loaded = true;
    notifyListeners();
  }

  Future<void> resetDemo() async {
    await initialize();
  }

  void _applyCatalogJson(Map<String, dynamic> j) {
    totalSchemas = (j['totalSchemas'] as num?)?.toInt() ?? 26;
    totalTables = (j['totalTables'] as num?)?.toInt() ?? 203;
    totalViews = (j['totalViews'] as num?)?.toInt() ?? 14;
    totalFunctions = (j['totalFunctions'] as num?)?.toInt() ?? 152;
    schemas = (j['schemas'] as List? ?? const [])
        .map((e) => SchemaEntry.fromJson(Map<String, dynamic>.from(e as Map)))
        .toList();
  }

  List<T> _parseList<T>(Map<String, dynamic> j, String key, T Function(Map<String, dynamic>) fn) {
    return (j[key] as List? ?? const [])
        .map((e) => fn(Map<String, dynamic>.from(e as Map)))
        .toList();
  }

  void _applySeedJson(Map<String, dynamic> j) {
    todayIso = (j['today']?.toString() ?? '2026-12-21');
    activeCampusId = (j['activeCampusId']?.toString() ?? 'GW-N');
    selectedChildId = (j['selectedChildId']?.toString() ?? 'stu-n-02');
    campuses = _parseList(j, 'campuses', CampusTenant.fromJson);
    _houses = _parseList(j, 'houses', HouseRecord.fromJson);
    _students = _parseList(j, 'students', StudentRecord.fromJson);
    _staff = _parseList(j, 'staff', StaffRecord.fromJson);
    _offerings = _parseList(j, 'offerings', OfferingRecord.fromJson);
    _timetable = _parseList(j, 'timetable', TimetableSlot.fromJson);
    _attendanceSessions = _parseList(j, 'attendanceSessions', AttendanceSession.fromJson);
    _studentLeaves = _parseList(j, 'studentLeaves', StudentLeaveRecord.fromJson);
    _staffLeaves = _parseList(j, 'staffLeaves', StaffLeaveRecord.fromJson);
    _assignments = _parseList(j, 'assignments', AssignmentRecord.fromJson);
    _submissions = _parseList(j, 'submissions', SubmissionRecord.fromJson);
    _exams = _parseList(j, 'exams', ExamPlan.fromJson);
    _results = _parseList(j, 'courseResults', CourseResultRecord.fromJson);
    _admissions = _parseList(j, 'admissions', AdmissionRecord.fromJson);
    _invoices = _parseList(j, 'invoices', FeeInvoice.fromJson);
    _expenses = _parseList(j, 'expenses', ExpenseRecord.fromJson);
    _canteenMenu = _parseList(j, 'canteenMenu', CanteenItem.fromJson);
    _wallets = _parseList(j, 'wallets', CanteenWallet.fromJson);
    _canteenOrders = _parseList(j, 'canteenOrders', CanteenOrderRecord.fromJson);
    _books = _parseList(j, 'books', LibraryBook.fromJson);
    _loans = _parseList(j, 'loans', BookLoan.fromJson);
    _vehicles = _parseList(j, 'vehicles', VehicleRecord.fromJson);
    _outpasses = _parseList(j, 'outpasses', OutpassRecord.fromJson);
    _inventory = _parseList(j, 'inventoryItems', InventoryItem.fromJson);
    _clinicVisits = _parseList(j, 'clinicVisits', ClinicVisit.fromJson);
    _discipline = _parseList(j, 'disciplineRecords', DisciplineRecord.fromJson);
    _gatePasses = _parseList(j, 'gatePasses', GatePassRecord.fromJson);
    _visitors = _parseList(j, 'visitorsOnCampus', VisitorRecord.fromJson);
    _events = _parseList(j, 'events', EventRecord.fromJson);
    _ptmSlots = _parseList(j, 'ptmSlots', PtmSlotRecord.fromJson);
    _notices = _parseList(j, 'notices', NoticeRecord.fromJson);
    _alumni = _parseList(j, 'alumni', AlumniRecord.fromJson);
    _campaigns = _parseList(j, 'campaigns', CampaignRecord.fromJson);
    _placements = _parseList(j, 'placementDrives', PlacementDrive.fromJson);
    _certificates = _parseList(j, 'certificates', CertificateRecord.fromJson);
    _auditLogs = _parseList(j, 'auditLogs', AuditLogRecord.fromJson);
    _notifications = _parseList(j, 'notifications', NotificationRecord.fromJson);

    final rawP = j['personas'] as Map? ?? const {};
    _personasByCampus = {};
    for (final entry in rawP.entries) {
      final inner = <String, PersonaProfile>{};
      if (entry.value is Map) {
        for (final pe in (entry.value as Map).entries) {
          inner[pe.key.toString()] = PersonaProfile.fromJson(Map<String, dynamic>.from(pe.value as Map));
        }
      }
      _personasByCampus[entry.key.toString()] = inner;
    }
  }

  CampusTenant get activeCampus => campuses.firstWhere(
        (c) => c.id == activeCampusId,
        orElse: () => campuses.first,
      );

  PersonaProfile get currentPersonaProfile =>
      _personasByCampus[activeCampusId]?[activePersona.name] ??
      const PersonaProfile(personId: 'p0', name: 'Campus User', title: 'Member', email: '');

  String get activePersonaLabel => switch (activePersona) {
        CampusPersona.staff => 'Staff / Admin',
        CampusPersona.teacher => 'Teacher',
        CampusPersona.parent => 'Parent / Guardian',
        CampusPersona.student => 'Student',
      };

  List<StudentRecord> get campusStudents => _students.where((e) => e.campusId == activeCampusId).toList();
  List<HouseRecord> get campusHouses => _houses.where((e) => e.campusId == activeCampusId).toList();
  List<StaffRecord> get campusStaff => _staff.where((e) => e.campusId == activeCampusId).toList();
  List<OfferingRecord> get campusOfferings => _offerings.where((e) => e.campusId == activeCampusId).toList();
  List<TimetableSlot> get campusTimetable => _timetable.where((e) => e.campusId == activeCampusId).toList();
  List<AttendanceSession> get campusAttendanceSessions => _attendanceSessions.where((e) => e.campusId == activeCampusId).toList();
  List<StudentLeaveRecord> get campusStudentLeaves => _studentLeaves.where((e) => e.campusId == activeCampusId).toList();
  List<StaffLeaveRecord> get campusStaffLeaves => _staffLeaves.where((e) => e.campusId == activeCampusId).toList();
  List<AssignmentRecord> get campusAssignments => _assignments.where((e) => e.campusId == activeCampusId).toList();
  List<SubmissionRecord> get campusSubmissions => _submissions.where((e) => e.campusId == activeCampusId).toList();
  List<ExamPlan> get campusExams => _exams.where((e) => e.campusId == activeCampusId).toList();
  List<CourseResultRecord> get campusResults => _results.where((e) => e.campusId == activeCampusId).toList();
  List<AdmissionRecord> get campusAdmissions => _admissions.where((e) => e.campusId == activeCampusId).toList();
  List<FeeInvoice> get campusInvoices => _invoices.where((e) => e.campusId == activeCampusId).toList();
  List<ExpenseRecord> get campusExpenses => _expenses.where((e) => e.campusId == activeCampusId).toList();
  List<CanteenItem> get campusCanteenMenu => _canteenMenu.where((e) => e.campusId == activeCampusId).toList();
  List<CanteenOrderRecord> get campusCanteenOrders => _canteenOrders.where((e) => e.campusId == activeCampusId).toList();
  List<LibraryBook> get campusBooks => _books.where((e) => e.campusId == activeCampusId).toList();
  List<BookLoan> get campusLoans => _loans.where((e) => e.campusId == activeCampusId).toList();
  List<VehicleRecord> get campusVehicles => _vehicles.where((e) => e.campusId == activeCampusId).toList();
  List<OutpassRecord> get campusOutpasses => _outpasses.where((e) => e.campusId == activeCampusId).toList();
  List<InventoryItem> get campusInventory => _inventory.where((e) => e.campusId == activeCampusId).toList();
  List<ClinicVisit> get campusClinicVisits => _clinicVisits.where((e) => e.campusId == activeCampusId).toList();
  List<DisciplineRecord> get campusDiscipline => _discipline.where((e) => e.campusId == activeCampusId).toList();
  List<GatePassRecord> get campusGatePasses => _gatePasses.where((e) => e.campusId == activeCampusId).toList();
  List<VisitorRecord> get campusVisitors => _visitors.where((e) => e.campusId == activeCampusId).toList();
  List<EventRecord> get campusEvents => _events.where((e) => e.campusId == activeCampusId).toList();
  List<PtmSlotRecord> get campusPtmSlots => _ptmSlots.where((e) => e.campusId == activeCampusId).toList();
  List<NoticeRecord> get campusNotices => _notices.where((e) => e.campusId == activeCampusId).toList();
  List<AlumniRecord> get campusAlumni => _alumni.where((e) => e.campusId == activeCampusId).toList();
  List<CampaignRecord> get campusCampaigns => _campaigns.where((e) => e.campusId == activeCampusId).toList();
  List<PlacementDrive> get campusPlacements => _placements.where((e) => e.campusId == activeCampusId).toList();
  List<CertificateRecord> get campusCertificates => _certificates.where((e) => e.campusId == activeCampusId).toList();
  List<AuditLogRecord> get campusAuditLogs => _auditLogs.where((e) => e.campusId == activeCampusId).toList();
  List<NotificationRecord> get campusNotifications => _notifications.where((e) => e.campusId == activeCampusId).toList();
  int get unreadNotificationCount => campusNotifications.where((n) => !n.read).length;

  List<StudentRecord> get parentChildren {
    final ids = _personasByCampus[activeCampusId]?['parent']?.childIds ?? const [];
    final matched = campusStudents.where((s) => ids.contains(s.id)).toList();
    return matched.isNotEmpty ? matched : campusStudents.take(1).toList();
  }

  StudentRecord get selectedChild => parentChildren.firstWhere(
        (s) => s.id == selectedChildId,
        orElse: () => parentChildren.first,
      );

  StudentRecord get currentStudent {
    final sid = _personasByCampus[activeCampusId]?['student']?.studentId ?? '';
    return campusStudents.firstWhere(
      (s) => s.id == sid,
      orElse: () => campusStudents.first,
    );
  }

  HouseRecord? houseById(String id) {
    for (final h in _houses) {
      if (h.id == id) return h;
    }
    return null;
  }

  StudentRecord? studentById(String id) {
    for (final s in _students) {
      if (s.id == id) return s;
    }
    return null;
  }

  CanteenWallet? walletForStudent(String studentId) {
    for (final w in _wallets) {
      if (w.studentId == studentId) return w;
    }
    return null;
  }

  void _audit(String table, String action, String summary) {
    _auditLogs.insert(
      0,
      AuditLogRecord(
        id: 'aud-\${DateTime.now().microsecondsSinceEpoch}',
        campusId: activeCampusId,
        table: table,
        action: action,
        actor: currentPersonaProfile.name,
        summary: summary,
        time: 'Just now',
      ),
    );
  }

  void toggleTheme() {
    themeMode = themeMode == ThemeMode.dark ? ThemeMode.light : ThemeMode.dark;
    notifyListeners();
  }

  void setCampus(String campusId) {
    if (activeCampusId == campusId) return;
    activeCampusId = campusId;
    final children = parentChildren;
    if (children.isNotEmpty) selectedChildId = children.first.id;
    notifyListeners();
  }

  void setPersona(CampusPersona persona) {
    activePersona = persona;
    notifyListeners();
  }

  void setSelectedChild(String studentId) {
    selectedChildId = studentId;
    notifyListeners();
  }

  void markAttendance(String sessionId, String studentId, String code) {
    final sess = _attendanceSessions.firstWhere((s) => s.id == sessionId);
    final entry = sess.entries.firstWhere((e) => e.studentId == studentId);
    entry.code = code;
    notifyListeners();
  }

  void submitAttendanceSession(String sessionId) {
    final sess = _attendanceSessions.firstWhere((s) => s.id == sessionId);
    sess.status = 'submitted';
    _audit('attendance.session', 'UPDATE', 'Submitted register for \${sess.course} (\${sess.section})');
    notifyListeners();
  }

  void reviewStudentLeave(String leaveId, String decision) {
    final l = _studentLeaves.firstWhere((x) => x.id == leaveId);
    l.status = decision;
    _audit('attendance.student_leave', 'UPDATE', '\$decision leave for \${l.studentName}');
    notifyListeners();
  }

  void createStudentLeave(String studentId, String from, String to, String reason) {
    final stu = studentById(studentId);
    _studentLeaves.insert(
      0,
      StudentLeaveRecord(
        id: 'sl-\${DateTime.now().microsecondsSinceEpoch}',
        campusId: activeCampusId,
        studentId: studentId,
        studentName: stu?.name ?? studentId,
        from: from,
        to: to,
        reason: reason,
        status: 'pending',
      ),
    );
    _audit('attendance.student_leave', 'INSERT', 'Leave requested for \${stu?.name ?? studentId}');
    notifyListeners();
  }

  void reviewStaffLeave(String leaveId, String decision) {
    final l = _staffLeaves.firstWhere((x) => x.id == leaveId);
    l.status = decision;
    if (decision == 'approved') {
      for (final s in _staff) {
        if (s.id == l.staffId) {
          s.leaveBalance = (s.leaveBalance - l.days).clamp(0, 999);
          break;
        }
      }
    }
    _audit('hr.leave_request', 'UPDATE', '\$decision staff leave for \${l.staffName}');
    notifyListeners();
  }

  void gradeSubmission(String subId, double score, String feedback) {
    final sub = _submissions.firstWhere((s) => s.id == subId);
    sub.score = score;
    sub.feedback = feedback;
    sub.status = 'graded';
    _audit('lms.submission', 'UPDATE', 'Graded \${sub.studentName} (\${score.toStringAsFixed(0)}/\${sub.maxPoints})');
    notifyListeners();
  }

  void submitAssignment(String assignmentId, String studentId) {
    final a = _assignments.firstWhere((x) => x.id == assignmentId);
    final stu = studentById(studentId);
    a.submittedCount += 1;
    _submissions.insert(
      0,
      SubmissionRecord(
        id: 'sub-\${DateTime.now().microsecondsSinceEpoch}',
        campusId: activeCampusId,
        assignmentId: assignmentId,
        studentId: studentId,
        studentName: stu?.name ?? studentId,
        submittedAt: todayIso,
        status: 'submitted',
        maxPoints: a.maxPoints,
      ),
    );
    _audit('lms.submission', 'INSERT', '\${stu?.name ?? studentId} submitted \${a.title}');
    notifyListeners();
  }

  void recordInvoicePayment(String invoiceId, double amount) {
    final inv = _invoices.firstWhere((i) => i.id == invoiceId);
    inv.paidAmount = (inv.paidAmount + amount).clamp(0, inv.totalAmount);
    inv.status = SchoolRules.deriveInvoiceStatus(inv, todayIso);
    _audit('finance.payment', 'INSERT', 'Recorded \\$\${amount.toStringAsFixed(2)} for \${inv.number}');
    notifyListeners();
  }

  String placeCanteenOrder(String studentId, String itemId) {
    final stu = _students.firstWhere((s) => s.id == studentId);
    final item = _canteenMenu.firstWhere((i) => i.id == itemId);
    final check = SchoolRules.checkAllergenConflict(item.allergens, stu.allergens);
    if (check.blocked) {
      _canteenOrders.insert(
        0,
        CanteenOrderRecord(
          id: 'ord-\${DateTime.now().microsecondsSinceEpoch}',
          campusId: activeCampusId,
          studentId: stu.id,
          studentName: stu.name,
          itemName: item.name,
          amount: item.price,
          channel: 'POS',
          status: 'blocked',
          orderedAt: 'Just now',
          note: 'Anaphylaxis HARD BLOCK',
        ),
      );
      _audit('canteen.order', 'BLOCKED', 'Hard blocked \${item.name} for \${stu.name} (anaphylaxis)');
      notifyListeners();
      return 'BLOCKED: \${item.name} contains an anaphylaxis allergen for \${stu.name}.';
    }
    final wallet = walletForStudent(stu.id);
    if (wallet != null) {
      if (wallet.balance < item.price) return 'Insufficient wallet balance.';
      if (wallet.spentToday + item.price > wallet.dailyLimit) return 'Exceeds daily spend limit.';
      wallet.balance -= item.price;
      wallet.spentToday += item.price;
    }
    _canteenOrders.insert(
      0,
      CanteenOrderRecord(
        id: 'ord-\${DateTime.now().microsecondsSinceEpoch}',
        campusId: activeCampusId,
        studentId: stu.id,
        studentName: stu.name,
        itemName: item.name,
        amount: item.price,
        channel: 'POS',
        status: 'completed',
        orderedAt: 'Just now',
      ),
    );
    _audit('canteen.order', 'INSERT', '\${stu.name} ordered \${item.name}');
    notifyListeners();
    return 'Order placed: \${item.name} for \${stu.name}.';
  }

  void topUpWallet(String studentId, double amount) {
    final w = walletForStudent(studentId);
    if (w == null) return;
    w.balance += amount;
    _audit('canteen.wallet', 'UPDATE', 'Topped up \\$\${amount.toStringAsFixed(2)} for \${w.studentName}');
    notifyListeners();
  }

  void issueBookLoan(String bookId, String studentId) {
    final book = _books.firstWhere((b) => b.id == bookId);
    if (book.available <= 0) return;
    final stu = studentById(studentId);
    book.available -= 1;
    _loans.insert(
      0,
      BookLoan(
        id: 'ln-\${DateTime.now().microsecondsSinceEpoch}',
        campusId: activeCampusId,
        bookId: book.id,
        title: book.title,
        studentId: studentId,
        borrower: stu?.name ?? studentId,
        issuedOn: todayIso,
        dueOn: '2027-01-04',
      ),
    );
    _audit('library.loan', 'INSERT', 'Issued \${book.title} to \${stu?.name ?? studentId}');
    notifyListeners();
  }

  void returnBookLoan(String loanId) {
    final loan = _loans.firstWhere((l) => l.id == loanId);
    loan.returnedOn = todayIso;
    for (final b in _books) {
      if (b.id == loan.bookId) {
        b.available += 1;
        break;
      }
    }
    _audit('library.loan', 'UPDATE', 'Returned \${loan.title}');
    notifyListeners();
  }

  void updateOutpassStatus(String id, String status) {
    final o = _outpasses.firstWhere((x) => x.id == id);
    o.status = status;
    _audit('hostel.outpass', 'UPDATE', 'Outpass for \${o.studentName} -> \$status');
    notifyListeners();
  }

  void updateGatePassStatus(String id, String status) {
    final g = _gatePasses.firstWhere((x) => x.id == id);
    g.status = status;
    _audit('security.gate_pass', 'UPDATE', 'Gate pass for \${g.studentName} -> \$status');
    notifyListeners();
  }

  void bookPtmSlot(String slotId) {
    final p = _ptmSlots.firstWhere((x) => x.id == slotId);
    p.status = 'booked';
    p.bookedBy = currentPersonaProfile.name;
    _audit('event.ptm_slot', 'UPDATE', 'Booked PTM slot with \${p.teacher}');
    notifyListeners();
  }

  void publishNotice(String noticeTitle, String audience, String body) {
    _notices.insert(
      0,
      NoticeRecord(
        id: 'nt-\${DateTime.now().microsecondsSinceEpoch}',
        campusId: activeCampusId,
        title: noticeTitle,
        audience: audience,
        author: currentPersonaProfile.name,
        date: todayIso,
        status: 'published',
        body: body,
      ),
    );
    _audit('comms.notice', 'INSERT', 'Published notice: \$noticeTitle');
    notifyListeners();
  }

  void addAdmissionInquiry(String applicant, String target, String source) {
    _admissions.insert(
      0,
      AdmissionRecord(
        id: 'adm-\${DateTime.now().microsecondsSinceEpoch}',
        campusId: activeCampusId,
        refNo: 'ADM-2026-\${100 + _admissions.length}',
        applicant: applicant,
        target: target,
        source: source,
        status: 'inquiry',
        submittedOn: todayIso,
        score: 0,
      ),
    );
    _audit('admission.application', 'INSERT', 'New inquiry for \$applicant');
    notifyListeners();
  }

  void advanceApplicationStatus(String id, String nextStatus) {
    final a = _admissions.firstWhere((x) => x.id == id);
    a.status = nextStatus;
    _audit('admission.application', 'UPDATE', '\${a.applicant} -> \$nextStatus');
    notifyListeners();
  }

  void issueCertificate(String id) {
    final c = _certificates.firstWhere((x) => x.id == id);
    c.status = 'issued';
    _audit('doc.certificate', 'UPDATE', 'Issued \${c.serial} for \${c.studentName}');
    notifyListeners();
  }

  void addMeritRecord(String studentId, String category, int points, String note) {
    final stu = _students.firstWhere((s) => s.id == studentId);
    stu.merits += points;
    _discipline.insert(
      0,
      DisciplineRecord(
        id: 'dis-\${DateTime.now().microsecondsSinceEpoch}',
        campusId: activeCampusId,
        studentId: studentId,
        studentName: stu.name,
        kind: 'merit',
        category: category,
        points: points,
        date: todayIso,
        status: 'recorded',
        note: note,
      ),
    );
    _audit('discipline.record', 'INSERT', 'Awarded +\$points merit to \${stu.name}');
    notifyListeners();
  }

  void markAllNotificationsRead() {
    for (final n in campusNotifications) {
      n.read = true;
    }
    notifyListeners();
  }
}
`);

/* ---------- Reusable Widgets & All 24 Interactive Screens ---------- */
addCampusGridWidgets(add);
addCampusGridCoreScreens(add);
addCampusGridCampusScreens(add);

/* ---------- Authentication Flow (Login / Forgot Password / Forgot Username) ---------- */
for (const af of generateAuthModuleFiles({
  prefix: 'Campus',
  group: 'Auth',
  appTitle: 'CampusGrid',
  appSubtitle: 'Multi-Campus School Operations & SIS',
  featureBullets: [
    'Unified student profiles, attendance, grading, LMS & admissions.',
    'Finance ledgers, canteen allergy blocks, transport & hostel ops.',
    'Role-aware portals for Staff, Teachers, Parents & Students.',
  ],
  brandIcon: 'Icons.school_outlined',
  demoUsername: 'campus.admin',
  demoEmail: 'principal@campusgrid.edu',
  demoPassword: 'Campus@2026',
  demoDisplayName: 'Dr. Clara Hayes',
  demoRole: 'School Administrator',
  themeImport: '../theme/campus_theme.dart',
  paletteMode: 'campus',
})) {
  add(af.path, af.group, af.lang, af.summary, af.content);
}

/* ---------- App Entrypoint ---------- */
add('lib/main.dart', 'Core & State', 'dart', 'Flutter entrypoint wiring CampusGrid theme, splash screen, login gate & all 24 screens', `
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
`);

/* ---------- Dart Unit Tests ---------- */
add('test/school_rules_test.dart', 'Tests', 'dart', 'Flutter unit test suite covering attendance, grades, GPA, BMI, finance, fines & anaphylaxis hard block', `
import 'package:campusgrid_flutter/domain/school_rules.dart';
import 'package:campusgrid_flutter/models/school_models.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  test('attendance excludes excused and weights half-day at 0.5', () {
    expect(SchoolRules.calcAttendancePct(['P', 'L', 'OD', 'H', 'A', 'E']), 70.0);
    expect(SchoolRules.isLowAttendance(72.0, threshold: 75), isTrue);
  });

  test('assessment weights cap at 100%', () {
    expect(SchoolRules.validateWeightsCap([20, 50, 30]), isTrue);
    expect(SchoolRules.validateWeightsCap([40, 40, 30]), isFalse);
  });

  test('term GPA ignores withheld results and weights by credits', () {
    final gpa = SchoolRules.calcTermGpa([
      (credits: 4, gradePoint: 4.0, status: 'published'),
      (credits: 2, gradePoint: 3.0, status: 'published'),
      (credits: 3, gradePoint: 0.0, status: 'withheld'),
    ]);
    expect(gpa, 3.67);
  });

  test('BMI calculation handles valid and invalid inputs', () {
    expect(SchoolRules.calcBmi(70, 175), 22.9);
    expect(SchoolRules.calcBmi(0, 175), isNull);
  });

  test('invoice status derives paid, partially_paid, and overdue', () {
    final overdue = FeeInvoice(
      id: '1',
      campusId: 'GW-N',
      number: 'INV-1',
      studentId: 's1',
      studentName: 'Test',
      item: 'Tuition',
      totalAmount: 1000,
      paidAmount: 0,
      dueOn: '2026-01-01',
    );
    expect(SchoolRules.deriveInvoiceStatus(overdue, '2026-02-01'), 'overdue');
    overdue.paidAmount = 400;
    expect(SchoolRules.deriveInvoiceStatus(overdue, '2026-02-01'), 'partially_paid');
    overdue.paidAmount = 1000;
    expect(SchoolRules.deriveInvoiceStatus(overdue, '2026-02-01'), 'paid');
  });

  test('canteen hard blocks anaphylaxis allergen', () {
    final res = SchoolRules.checkAllergenConflict(
      ['Peanuts'],
      const [AllergenProfile(allergen: 'Peanuts', severity: 'anaphylaxis')],
    );
    expect(res.blocked, isTrue);
    expect(res.requiresOverride, isFalse);
  });

  test('library overdue fine calculates days * finePerDay', () {
    expect(SchoolRules.calcLibraryFine('2026-12-10', '2026-12-20', 0.5), 5.0);
    expect(SchoolRules.calcLibraryFine('2026-12-25', '2026-12-20', 0.5), 0.0);
  });
}
`);

/* Write all files cleanly to /campusgrid_flutter/ */
for (const f of files) {
  const dest = path.join(OUT_DIR, f.path);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.writeFileSync(dest, f.content, 'utf8');
}

const manifestPayload = {
  PROJECT_NAME: 'campusgrid_flutter',
  PLATFORMS: [
    { id: 'web', label: 'Web (PWA)', runCmd: 'flutter run -d chrome', buildCmd: 'flutter build web --release', entry: 'web/index.html', output: 'build/web/' },
    { id: 'android', label: 'Android', runCmd: 'flutter run -d android', buildCmd: 'flutter build apk --release', entry: 'android/app/src/main/kotlin/com/campusgrid/app/MainActivity.kt', output: 'build/app/outputs/flutter-apk/' },
    { id: 'ios', label: 'iOS', runCmd: 'flutter run -d ios', buildCmd: 'flutter build ipa --release', entry: 'ios/Runner/AppDelegate.swift', output: 'build/ios/ipa/' },
    { id: 'windows', label: 'Windows', runCmd: 'flutter run -d windows', buildCmd: 'flutter build windows --release', entry: 'windows/runner/main.cpp', output: 'build/windows/x64/runner/Release/' },
  ],
  FILES: files,
};

const jsOut = `/* Generated cross-platform CampusGrid Flutter project manifest (${files.length} files). */
(function (root) {
  'use strict';
  var data = ${JSON.stringify(manifestPayload)};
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
  if (root) root.CampusGridFlutterFiles = data;
})(typeof window !== 'undefined' ? window : globalThis);
`;

fs.writeFileSync(MANIFEST_OUT, jsOut, 'utf8');
console.log(`Generated ${files.length} Flutter files under campusgrid_flutter/ and js/campusgrid_flutter_files.js`);
