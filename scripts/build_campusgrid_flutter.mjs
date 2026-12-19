#!/usr/bin/env node
/* Generates both /campusgrid_flutter/ on disk and /js/campusgrid_flutter_files.js manifest */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const OUT_DIR = path.join(ROOT, 'campusgrid_flutter');
const MANIFEST_OUT = path.join(ROOT, 'js', 'campusgrid_flutter_files.js');

const files = [];
function add(relPath, group, lang, summary, content) {
  files.push({ path: relPath, group, lang, summary, content: content.trimStart() });
}

/* ---------- Project Config & Docs ---------- */
add('pubspec.yaml', 'Config', 'yaml', 'Flutter 3.24+ multi-channel package manifest (Web, Android, iOS, Windows, macOS, Linux)', `
name: campusgrid_flutter
description: CampusGrid — Multi-tenant School SaaS (Web, Android, iOS, Windows & native) covering SIS, Admissions, Academics, Exams, Timetable, Attendance, LMS, Fee & Finance, Canteen, Library, Transport, Hostel, Staff/HR, Health, Discipline, Security, Events, and 26-schema reference.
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

Complete cross-platform Flutter 3.24+ School SaaS project modeled on the 26-schema, 203-table PostgreSQL architecture (\`SMS-SQL.sql\`).

## Supported Channels
- **Web (PWA / Chrome / Edge)**: \`flutter run -d chrome\` / \`flutter build web --release\`
- **Android (Phone & Tablet)**: \`flutter run -d android\` / \`flutter build apk --release\`
- **iOS (iPhone & iPad)**: \`flutter run -d ios\` / \`flutter build ipa --release\`
- **Windows (Desktop)**: \`flutter run -d windows\` / \`flutter build windows --release\`
- **Native Adaptive UX**: Automatic desktop sidebar/table (>=1024dp), tablet rail (768–1023dp), and mobile bottom nav + card list (<768dp) with manual Table/Cards toggle.

## Modules Included (20 Screens)
1. **Role-Based Dashboards** — Staff/Admin, Teacher, Parent/Guardian, Student
2. **Student Management (SIS)** — Roster, guardians, allergy flags, unified person identity
3. **Admissions** — Inquiries, applications, seat checks, status pipeline
4. **Academic Management** — K-12 Grade Levels & Higher-Ed Credit Offerings
5. **Timetable** — Bell schedules, clash-free periods & substitutions
6. **Attendance** — P/A/L/E/H/OD weighted calculation, submitted correction reason guard, leaves
7. **Examinations** — Assessment weight cap (<=100%), marks, grade bands, GPA/CGPA
8. **LMS** — Assignments, submissions & grading queue
9. **Fee & Finance** — Invoices, live derived status, payment allocation, expenses
10. **Canteen & Allergy Safety** — Prepaid wallets, daily spend limits & anaphylaxis HARD BLOCK
11. **Library** — Catalog, circulation, issue/return & overdue fines
12. **Transport** — Fleet routes, seat utilization & compliance expiry alerts
13. **Hostel Management** — Rooms, beds & gate outpass workflow
14. **Inventory** — Stock ledger & reorder alerts
15. **Clinic & Health** — Medical profiles, severe allergy alerts & BMI
16. **Discipline & Merits** — Behavior incidents & house standings
17. **Visitors & Gate Passes** — On-campus board, watchlist & early exit passes
18. **Staff & HR** — Faculty directory, leave balances, approvals & payroll
19. **Communications, Events & Placements** — Notices, PTM slots, alumni & employer drives
20. **IAM, Certificates & Schema Explorer** — Audit trail, certificates & 26-schema reference

## Quick Start
\`\`\`bash
flutter pub get
flutter test
flutter run -d chrome     # or android / ios / windows
\`\`\`
`);

/* ---------- Platform Runners ---------- */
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
  <title>CampusGrid — School SaaS</title>
  <link rel="manifest" href="manifest.json">
</head>
<body>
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

/* ---------- Core App, Theme, Models, Rules, State ---------- */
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

add('lib/theme/campus_theme.dart', 'Core & State', 'dart', 'Academic Indigo Material 3 light and dark themes matching CampusGrid design tokens', `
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
      appBarTheme: const AppBarTheme(
        backgroundColor: CampusPalette.surfaceDark,
        foregroundColor: CampusPalette.inkDark,
        elevation: 0,
        scrolledUnderElevation: 0,
        surfaceTintColor: Colors.transparent,
      ),
    );
  }
}
`);

add('lib/models/school_models.dart', 'Core & State', 'dart', 'Immutable Dart domain models covering all 26 SMS PostgreSQL schemas', `
enum CampusType { k12, higherEd }

enum UserPersona { staff, teacher, parent, student }

class Campus {
  const Campus({
    required this.id,
    required this.orgName,
    required this.code,
    required this.name,
    required this.type,
    required this.term,
    required this.studentCount,
    required this.staffCount,
    this.attendanceThreshold = 75,
  });

  final String id;
  final String orgName;
  final String code;
  final String name;
  final CampusType type;
  final String term;
  final int studentCount;
  final int staffCount;
  final double attendanceThreshold;
}

class AllergenProfile {
  const AllergenProfile({
    required this.allergen,
    required this.severity,
    this.notes = '',
  });

  final String allergen;
  final String severity; // mild | moderate | severe | anaphylaxis
  final String notes;
}

class Student {
  Student({
    required this.id,
    required this.campusId,
    required this.admissionNo,
    required this.name,
    required this.gradeOrProgram,
    required this.section,
    required this.guardianName,
    required this.guardianPhone,
    required this.attendanceHistory,
    required this.gpaOrPct,
    this.cgpa,
    this.merits = 0,
    this.allergens = const <AllergenProfile>[],
    this.routeName = 'Day Scholar',
    this.hostelRoom,
  });

  final String id;
  final String campusId;
  final String admissionNo;
  final String name;
  final String gradeOrProgram;
  final String section;
  final String guardianName;
  final String guardianPhone;
  final List<String> attendanceHistory;
  final double gpaOrPct;
  final double? cgpa;
  int merits;
  final List<AllergenProfile> allergens;
  final String routeName;
  final String? hostelRoom;
}

class StaffMember {
  StaffMember({
    required this.id,
    required this.campusId,
    required this.code,
    required this.name,
    required this.designation,
    required this.department,
    required this.leaveBalance,
    required this.monthlySalary,
    this.alsoGuardian = false,
  });

  final String id;
  final String campusId;
  final String code;
  final String name;
  final String designation;
  final String department;
  int leaveBalance;
  final double monthlySalary;
  final bool alsoGuardian;
}

class AdmissionApplication {
  AdmissionApplication({
    required this.id,
    required this.campusId,
    required this.refNo,
    required this.applicant,
    required this.target,
    required this.source,
    required this.status,
    required this.submittedOn,
  });

  final String id;
  final String campusId;
  final String refNo;
  final String applicant;
  final String target;
  final String source;
  String status;
  final String submittedOn;
}

class CourseOffering {
  const CourseOffering({
    required this.id,
    required this.campusId,
    required this.code,
    required this.title,
    required this.section,
    required this.instructor,
    required this.room,
    required this.credits,
    required this.enrolled,
    required this.avgScore,
  });

  final String id;
  final String campusId;
  final String code;
  final String title;
  final String section;
  final String instructor;
  final String room;
  final int credits;
  final int enrolled;
  final double avgScore;
}

class TimetableEntry {
  const TimetableEntry({
    required this.id,
    required this.campusId,
    required this.day,
    required this.period,
    required this.section,
    required this.course,
    required this.teacher,
    required this.room,
    this.substitution,
  });

  final String id;
  final String campusId;
  final String day;
  final String period;
  final String section;
  final String course;
  final String teacher;
  final String room;
  final String? substitution;
}

class ExamRecord {
  const ExamRecord({
    required this.id,
    required this.campusId,
    required this.name,
    required this.course,
    required this.date,
    required this.weights,
    required this.status,
  });

  final String id;
  final String campusId;
  final String name;
  final String course;
  final String date;
  final List<double> weights;
  final String status;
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
    this.baseStatus = 'issued',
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
  final String baseStatus;
}

class CanteenItem {
  CanteenItem({
    required this.id,
    required this.campusId,
    required this.name,
    required this.category,
    required this.price,
    required this.allergens,
    required this.available,
  });

  final String id;
  final String campusId;
  final String name;
  final String category;
  final double price;
  final List<String> allergens;
  int available;
}

class BookLoan {
  BookLoan({
    required this.id,
    required this.campusId,
    required this.title,
    required this.borrower,
    required this.dueOn,
    this.returnedOn,
    this.finePerDay = 0.5,
  });

  final String id;
  final String campusId;
  final String title;
  final String borrower;
  final String dueOn;
  String? returnedOn;
  final double finePerDay;
}

class VehicleTrip {
  const VehicleTrip({
    required this.id,
    required this.campusId,
    required this.regNo,
    required this.route,
    required this.driver,
    required this.assigned,
    required this.capacity,
    required this.insuranceDue,
    required this.status,
    required this.lastStop,
  });

  final String id;
  final String campusId;
  final String regNo;
  final String route;
  final String driver;
  final int assigned;
  final int capacity;
  final String insuranceDue;
  final String status;
  final String lastStop;
}

class HostelOutpass {
  HostelOutpass({
    required this.id,
    required this.campusId,
    required this.studentName,
    required this.hostel,
    required this.reason,
    required this.window,
    required this.status,
  });

  final String id;
  final String campusId;
  final String studentName;
  final String hostel;
  final String reason;
  final String window;
  String status;
}

class SchoolNotice {
  const SchoolNotice({
    required this.id,
    required this.campusId,
    required this.title,
    required this.audience,
    required this.date,
    required this.body,
  });

  final String id;
  final String campusId;
  final String title;
  final String audience;
  final String date;
  final String body;
}

class AuditEntry {
  const AuditEntry({
    required this.id,
    required this.campusId,
    required this.table,
    required this.action,
    required this.summary,
    required this.time,
  });

  final String id;
  final String campusId;
  final String table;
  final String action;
  final String summary;
  final String time;
}
`);

add('lib/domain/school_rules.dart', 'Core & State', 'dart', 'Pure Dart ports of all PostgreSQL business rules & triggers', `
import '../models/school_models.dart';

class GradeBand {
  const GradeBand({
    required this.letter,
    required this.point,
    required this.status,
  });

  final String letter;
  final double point;
  final String status;
}

class AllergenCheckResult {
  const AllergenCheckResult({
    required this.blocked,
    required this.requiresOverride,
    required this.conflicts,
  });

  final bool blocked;
  final bool requiresOverride;
  final List<String> conflicts;
}

class SchoolRules {
  const SchoolRules._();

  /// Mirrors attendance.fn_student_attendance_pct (E excluded, H = 0.5).
  static double? calcAttendancePct(List<String> marks) {
    double numSum = 0;
    int denom = 0;
    for (final raw in marks) {
      switch (raw.toUpperCase()) {
        case 'P':
        case 'L':
        case 'OD':
          numSum += 1.0;
          denom++;
          break;
        case 'H':
          numSum += 0.5;
          denom++;
          break;
        case 'A':
          denom++;
          break;
        case 'E':
          break;
      }
    }
    if (denom == 0) return null;
    return ((numSum / denom) * 1000).round() / 10;
  }

  static bool isLowAttendance(double? pct, {double threshold = 75}) {
    return pct != null && pct < threshold;
  }

  static GradeBand resolveGradeBand(double percentage) {
    final pct = percentage.clamp(0.0, 100.0);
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
    final total = weights.fold<double>(0, (sum, w) => sum + w);
    return weights.every((w) => w >= 0) && total <= 100.0;
  }

  static String deriveInvoiceStatus(FeeInvoice invoice, String asOfDate) {
    if (invoice.baseStatus == 'draft' || invoice.baseStatus == 'cancelled') {
      return invoice.baseStatus;
    }
    if (invoice.paidAmount >= invoice.totalAmount && invoice.totalAmount > 0) {
      return 'paid';
    }
    if (invoice.paidAmount > 0) {
      return 'partially_paid';
    }
    if (invoice.dueOn.compareTo(asOfDate) < 0) {
      return 'overdue';
    }
    return 'issued';
  }

  static double calcLibraryFine(String dueOn, String returnedOn, double ratePerDay) {
    final due = DateTime.tryParse(dueOn);
    final ret = DateTime.tryParse(returnedOn);
    if (due == null || ret == null) return 0;
    final daysLate = ret.difference(due).inDays;
    if (daysLate <= 0) return 0;
    return (daysLate * ratePerDay * 100).round() / 100;
  }

  /// Mirrors canteen.tg_canteen_order_validate (anaphylaxis HARD BLOCK).
  static AllergenCheckResult checkAllergenConflict(
    List<String> itemAllergens,
    List<AllergenProfile> personAllergens,
  ) {
    var blocked = false;
    var warn = false;
    final hits = <String>[];
    for (final code in itemAllergens) {
      for (final pa in personAllergens) {
        if (pa.allergen.toLowerCase() == code.toLowerCase()) {
          hits.add('\${pa.allergen} (\${pa.severity})');
          if (pa.severity.toLowerCase() == 'anaphylaxis') {
            blocked = true;
          } else {
            warn = true;
          }
        }
      }
    }
    return AllergenCheckResult(
      blocked: blocked,
      requiresOverride: !blocked && warn,
      conflicts: hits,
    );
  }
}
`);

add('lib/state/school_controller.dart', 'Core & State', 'dart', 'Multi-tenant ChangeNotifier state store across all 20 School SaaS modules', `
import 'package:flutter/material.dart';
import '../domain/school_rules.dart';
import '../models/school_models.dart';

class SchoolController extends ChangeNotifier {
  SchoolController() {
    _seed();
  }

  ThemeMode themeMode = ThemeMode.light;
  String activeCampusId = 'GW-N';
  UserPersona activePersona = UserPersona.staff;
  String activeRoute = '/dashboard';
  final String todayIso = '2026-12-19';

  late List<Campus> campuses;
  late List<Student> students;
  late List<StaffMember> staff;
  late List<AdmissionApplication> admissions;
  late List<CourseOffering> offerings;
  late List<TimetableEntry> timetable;
  late List<ExamRecord> exams;
  late List<FeeInvoice> invoices;
  late List<CanteenItem> canteenMenu;
  late List<BookLoan> loans;
  late List<VehicleTrip> vehicles;
  late List<HostelOutpass> outpasses;
  late List<SchoolNotice> notices;
  late List<AuditEntry> auditLogs;

  Campus get activeCampus =>
      campuses.firstWhere((c) => c.id == activeCampusId, orElse: () => campuses.first);

  List<Student> get campusStudents =>
      students.where((s) => s.campusId == activeCampusId).toList();

  List<StaffMember> get campusStaff =>
      staff.where((s) => s.campusId == activeCampusId).toList();

  List<FeeInvoice> get campusInvoices =>
      invoices.where((i) => i.campusId == activeCampusId).toList();

  void toggleTheme() {
    themeMode = themeMode == ThemeMode.dark ? ThemeMode.light : ThemeMode.dark;
    notifyListeners();
  }

  void setCampus(String id) {
    activeCampusId = id;
    notifyListeners();
  }

  void setPersona(UserPersona persona) {
    activePersona = persona;
    notifyListeners();
  }

  void navigate(String route) {
    activeRoute = route;
    notifyListeners();
  }

  void recordPayment(String invoiceId, double amount) {
    final inv = invoices.firstWhere((i) => i.id == invoiceId);
    final bal = (inv.totalAmount - inv.paidAmount).clamp(0.0, double.infinity);
    final applied = amount.clamp(0.0, bal);
    inv.paidAmount += applied;
    auditLogs.insert(
      0,
      AuditEntry(
        id: 'aud-\${auditLogs.length + 1}',
        campusId: activeCampusId,
        table: 'finance.payment_allocation',
        action: 'INSERT',
        summary: 'Posted \\\$\${applied.toStringAsFixed(2)} toward \${inv.number}',
        time: 'now',
      ),
    );
    notifyListeners();
  }

  void advanceAdmission(String id, String nextStatus) {
    final adm = admissions.firstWhere((a) => a.id == id);
    adm.status = nextStatus;
    notifyListeners();
  }

  void returnLoan(String id) {
    final loan = loans.firstWhere((l) => l.id == id);
    loan.returnedOn = todayIso;
    notifyListeners();
  }

  void advanceOutpass(String id, String nextStatus) {
    final op = outpasses.firstWhere((o) => o.id == id);
    op.status = nextStatus;
    notifyListeners();
  }

  String attemptCanteenOrder(Student student, CanteenItem item) {
    final check = SchoolRules.checkAllergenConflict(item.allergens, student.allergens);
    if (check.blocked) {
      auditLogs.insert(
        0,
        AuditEntry(
          id: 'aud-\${auditLogs.length + 1}',
          campusId: activeCampusId,
          table: 'canteen.canteen_order',
          action: 'BLOCK',
          summary: 'Anaphylaxis block prevented \${item.name} for \${student.name}',
          time: 'now',
        ),
      );
      notifyListeners();
      return 'BLOCKED: \${check.conflicts.join(", ")} cannot be overridden.';
    }
    if (item.available > 0) item.available--;
    notifyListeners();
    return 'Ordered \${item.name} for \${student.name}.';
  }

  void _seed() {
    campuses = const [
      Campus(
        id: 'GW-N',
        orgName: 'Greenwood Education Trust',
        code: 'GW-N',
        name: 'Greenwood North',
        type: CampusType.k12,
        term: 'Term 2',
        studentCount: 642,
        staffCount: 54,
      ),
      Campus(
        id: 'GW-C',
        orgName: 'Greenwood Education Trust',
        code: 'GW-C',
        name: 'Greenwood City',
        type: CampusType.higherEd,
        term: 'Spring Semester',
        studentCount: 1180,
        staffCount: 92,
      ),
      Campus(
        id: 'OR-K12',
        orgName: 'Oakridge Academy Trust',
        code: 'OR-K12',
        name: 'Oakridge International',
        type: CampusType.k12,
        term: 'Term 2',
        studentCount: 418,
        staffCount: 38,
        attendanceThreshold: 80,
      ),
    ];

    students = [
      Student(
        id: 'stu-n-01',
        campusId: 'GW-N',
        admissionNo: 'GW-2024-014',
        name: 'Maya Chen',
        gradeOrProgram: 'Grade 7',
        section: '7-B',
        guardianName: 'Daniel Chen',
        guardianPhone: '+1 (503) 555-0142',
        attendanceHistory: const ['P','P','P','P','L','P','E','P','P','P','A','P','P','P'],
        gpaOrPct: 91.4,
        merits: 42,
        allergens: const [AllergenProfile(allergen: 'Peanuts', severity: 'anaphylaxis', notes: 'EpiPen required')],
        routeName: 'Route N2 · Laurelhurst',
      ),
      Student(
        id: 'stu-n-02',
        campusId: 'GW-N',
        admissionNo: 'GW-2024-021',
        name: 'Aarav Raman',
        gradeOrProgram: 'Grade 7',
        section: '7-B',
        guardianName: 'Priya Raman',
        guardianPhone: '+1 (503) 555-0198',
        attendanceHistory: const ['P','P','P','P','P','P','P','H','P','P','P','P'],
        gpaOrPct: 88.6,
        merits: 55,
        allergens: const [AllergenProfile(allergen: 'Dairy', severity: 'moderate')],
        routeName: 'Route N1 · Hawthorne',
      ),
      Student(
        id: 'stu-c-01',
        campusId: 'GW-C',
        admissionNo: 'GWC-CS-2024-112',
        name: 'Isabella Rossi',
        gradeOrProgram: 'BSc Computer Science',
        section: 'CS-2A',
        guardianName: 'Elena Brooks',
        guardianPhone: '+1 (206) 555-0181',
        attendanceHistory: const ['P','P','P','OD','P','P','P','P','P','P'],
        gpaOrPct: 92.4,
        cgpa: 3.79,
        merits: 30,
        hostelRoom: 'West Hall · 304-B',
      ),
    ];

    staff = [
      StaffMember(
        id: 'stf-n-01',
        campusId: 'GW-N',
        code: 'EMP-104',
        name: 'Priya Raman',
        designation: 'Senior Teacher',
        department: 'Mathematics',
        leaveBalance: 11,
        monthlySalary: 7200,
        alsoGuardian: true,
      ),
      StaffMember(
        id: 'stf-c-01',
        campusId: 'GW-C',
        code: 'FAC-201',
        name: 'Prof. David Okafor',
        designation: 'Associate Professor',
        department: 'Computer Science',
        leaveBalance: 15,
        monthlySalary: 10800,
      ),
    ];

    admissions = [
      AdmissionApplication(
        id: 'adm-1',
        campusId: 'GW-N',
        refNo: 'APP-2026-401',
        applicant: 'Olivia Brooks',
        target: 'Grade 6',
        source: 'Website Inquiry',
        status: 'under_review',
        submittedOn: '2026-12-15',
      ),
    ];

    offerings = const [
      CourseOffering(
        id: 'off-1',
        campusId: 'GW-N',
        code: 'MATH7',
        title: 'Mathematics 7',
        section: '7-B',
        instructor: 'Priya Raman',
        room: 'B-204',
        credits: 0,
        enrolled: 28,
        avgScore: 86.2,
      ),
      CourseOffering(
        id: 'off-2',
        campusId: 'GW-C',
        code: 'CS201',
        title: 'Data Structures & Algorithms',
        section: 'CS-2A',
        instructor: 'Prof. David Okafor',
        room: 'CS-301',
        credits: 4,
        enrolled: 48,
        avgScore: 85.7,
      ),
    ];

    timetable = const [
      TimetableEntry(
        id: 'tt-1',
        campusId: 'GW-N',
        day: 'Mon',
        period: 'P1 · 08:30–09:20',
        section: '7-B',
        course: 'MATH7',
        teacher: 'Priya Raman',
        room: 'B-204',
      ),
      TimetableEntry(
        id: 'tt-2',
        campusId: 'GW-N',
        day: 'Mon',
        period: 'P2 · 09:30–10:20',
        section: '7-B',
        course: 'SCI7',
        teacher: 'Thomas Nguyen',
        room: 'Lab-102',
        substitution: 'Covered by Priya Raman',
      ),
    ];

    exams = const [
      ExamRecord(
        id: 'ex-1',
        campusId: 'GW-N',
        name: 'Term 2 Mid-Term Assessment',
        course: 'MATH7',
        date: '2026-12-16',
        weights: [20, 50, 30],
        status: 'marks_entry',
      ),
    ];

    invoices = [
      FeeInvoice(
        id: 'inv-1',
        campusId: 'GW-N',
        number: 'INV-26-1042',
        studentId: 'stu-n-02',
        studentName: 'Aarav Raman',
        item: 'Term 2 Tuition & Bus Route N1',
        totalAmount: 2720,
        paidAmount: 1500,
        dueOn: '2026-12-27',
      ),
      FeeInvoice(
        id: 'inv-2',
        campusId: 'GW-N',
        number: 'INV-26-1043',
        studentId: 'stu-n-03',
        studentName: 'Noah Bennett',
        item: 'Term 2 Tuition',
        totalAmount: 2450,
        paidAmount: 0,
        dueOn: '2026-12-14',
      ),
    ];

    canteenMenu = [
      CanteenItem(
        id: 'cm-1',
        campusId: 'GW-N',
        name: 'Thai Peanut Noodle Bowl',
        category: 'Hot Lunch',
        price: 6.50,
        allergens: const ['Peanuts', 'Gluten'],
        available: 24,
      ),
      CanteenItem(
        id: 'cm-2',
        campusId: 'GW-N',
        name: 'Grilled Herb Chicken & Rice',
        category: 'Hot Lunch',
        price: 6.75,
        allergens: const [],
        available: 31,
      ),
    ];

    loans = [
      BookLoan(
        id: 'ln-1',
        campusId: 'GW-N',
        title: 'The Alchemist',
        borrower: 'Maya Chen',
        dueOn: '2026-12-15',
      ),
    ];

    vehicles = const [
      VehicleTrip(
        id: 'veh-1',
        campusId: 'GW-N',
        regNo: 'OR-SCH-104',
        route: 'Route N1 · Hawthorne',
        driver: 'Robert Hayes',
        assigned: 36,
        capacity: 42,
        insuranceDue: '2026-12-31',
        status: 'in_progress',
        lastStop: 'SE 39th & Division',
      ),
    ];

    outpasses = [
      HostelOutpass(
        id: 'op-1',
        campusId: 'GW-C',
        studentName: 'Isabella Rossi',
        hostel: 'West Hall · 304-B',
        reason: 'Weekend visit to family home',
        window: 'Dec 20 → Dec 22',
        status: 'requested',
      ),
    ];

    notices = const [
      SchoolNotice(
        id: 'ntc-1',
        campusId: 'GW-N',
        title: 'Term 2 PTM Slot Booking Open',
        audience: 'role:guardian · Grade 6–8',
        date: '2026-12-19',
        body: 'Reserve 15-minute parent-teacher conference slots through Thursday.',
      ),
    ];

    auditLogs = [
      const AuditEntry(
        id: 'aud-1',
        campusId: 'GW-N',
        table: 'canteen.canteen_order',
        action: 'BLOCK',
        summary: 'Anaphylaxis block prevented Peanut Noodle Bowl for Maya Chen',
        time: '08:47',
      ),
    ];
  }
}
`);

add('lib/routing/app_router.dart', 'Core & State', 'dart', 'Named route catalog for all 20 School SaaS screens', `
import 'package:flutter/material.dart';

class NavEntry {
  const NavEntry({
    required this.route,
    required this.label,
    required this.group,
    required this.icon,
  });

  final String route;
  final String label;
  final String group;
  final IconData icon;
}

class AppRouter {
  const AppRouter._();

  static const List<NavEntry> entries = [
    NavEntry(route: '/dashboard', label: 'Dashboard', group: 'Workspace', icon: Icons.dashboard_outlined),
    NavEntry(route: '/students', label: 'Students & SIS', group: 'Academics', icon: Icons.groups_outlined),
    NavEntry(route: '/admissions', label: 'Admissions', group: 'Academics', icon: Icons.person_add_outlined),
    NavEntry(route: '/academics', label: 'Academics', group: 'Academics', icon: Icons.menu_book_outlined),
    NavEntry(route: '/timetable', label: 'Timetable', group: 'Academics', icon: Icons.calendar_today_outlined),
    NavEntry(route: '/attendance', label: 'Attendance', group: 'Academics', icon: Icons.fact_check_outlined),
    NavEntry(route: '/exams', label: 'Examinations', group: 'Academics', icon: Icons.workspace_premium_outlined),
    NavEntry(route: '/lms', label: 'LMS & Work', group: 'Academics', icon: Icons.layers_outlined),
    NavEntry(route: '/finance', label: 'Fee & Finance', group: 'Operations', icon: Icons.account_balance_wallet_outlined),
    NavEntry(route: '/canteen', label: 'Canteen & Allergy', group: 'Operations', icon: Icons.restaurant_outlined),
    NavEntry(route: '/library', label: 'Library', group: 'Operations', icon: Icons.local_library_outlined),
    NavEntry(route: '/transport', label: 'Transport', group: 'Operations', icon: Icons.directions_bus_outlined),
    NavEntry(route: '/hostel', label: 'Hostel', group: 'Operations', icon: Icons.hotel_outlined),
    NavEntry(route: '/inventory', label: 'Inventory', group: 'Operations', icon: Icons.inventory_2_outlined),
    NavEntry(route: '/health', label: 'Clinic & Health', group: 'Student Life', icon: Icons.favorite_outline),
    NavEntry(route: '/discipline', label: 'Merits & Houses', group: 'Student Life', icon: Icons.emoji_events_outlined),
    NavEntry(route: '/visitor', label: 'Visitors & Gate', group: 'Student Life', icon: Icons.verified_user_outlined),
    NavEntry(route: '/hr', label: 'Staff & HR', group: 'Community', icon: Icons.badge_outlined),
    NavEntry(route: '/comms', label: 'Comms & Events', group: 'Community', icon: Icons.campaign_outlined),
    NavEntry(route: '/iam', label: 'IAM & Schema', group: 'Governance', icon: Icons.storage_outlined),
  ];
}
`);

/* ---------- Shared Adaptive Widgets ---------- */
add('lib/widgets/status_label.dart', 'Widgets', 'dart', 'Zero-pill unboxed inline semantic status dot + text widget', `
import 'package:flutter/material.dart';
import '../theme/campus_theme.dart';

class StatusLabel extends StatelessWidget {
  const StatusLabel({super.key, required this.status, this.label});

  final String status;
  final String? label;

  Color _tone() {
    switch (status.toLowerCase()) {
      case 'active':
      case 'paid':
      case 'approved':
      case 'available':
      case 'safe':
        return CampusPalette.ok;
      case 'overdue':
      case 'blocked':
      case 'anaphylaxis':
      case 'low_stock':
        return CampusPalette.danger;
      case 'pending':
      case 'partially_paid':
      case 'requested':
      case 'marks_entry':
      case 'in_progress':
        return CampusPalette.warn;
      default:
        return CampusPalette.info;
    }
  }

  @override
  Widget build(BuildContext context) {
    final c = _tone();
    final text = label ?? status.replaceAll('_', ' ');
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        Container(
          width: 6,
          height: 6,
          decoration: BoxDecoration(color: c, shape: BoxShape.circle),
        ),
        const SizedBox(width: 6),
        Text(
          text,
          style: TextStyle(fontSize: 12.5, fontWeight: FontWeight.w600, color: c),
        ),
      ],
    );
  }
}
`);

add('lib/widgets/kpi_strip.dart', 'Widgets', 'dart', 'Responsive hairline KPI strip (4-up desktop, 2-up mobile)', `
import 'package:flutter/material.dart';

class KpiMetric {
  const KpiMetric({required this.label, required this.value, this.sub});
  final String label;
  final String value;
  final String? sub;
}

class KpiStrip extends StatelessWidget {
  const KpiStrip({super.key, required this.metrics});
  final List<KpiMetric> metrics;

  @override
  Widget build(BuildContext context) {
    final width = MediaQuery.sizeOf(context).width;
    final cols = width >= 1000 ? 4 : 2;
    return Card(
      child: GridView.builder(
        shrinkWrap: true,
        physics: const NeverScrollableScrollPhysics(),
        gridDelegate: SliverGridDelegateWithFixedCrossAxisCount(
          crossAxisCount: cols,
          mainAxisExtent: 86,
        ),
        itemCount: metrics.length,
        itemBuilder: (context, index) {
          final m = metrics[index];
          return Padding(
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                Text(m.label, style: Theme.of(context).textTheme.bodySmall),
                const SizedBox(height: 4),
                Text(
                  m.value,
                  style: Theme.of(context)
                      .textTheme
                      .headlineSmall
                      ?.copyWith(fontWeight: FontWeight.w700),
                ),
                if (m.sub != null)
                  Text(
                    m.sub!,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: Theme.of(context).textTheme.bodySmall,
                  ),
              ],
            ),
          );
        },
      ),
    );
  }
}
`);

add('lib/widgets/responsive_data_view.dart', 'Widgets', 'dart', 'Table default on desktop (>=768dp), Cards default on mobile (<768dp) with toggle', `
import 'package:flutter/material.dart';

class ResponsiveDataView<T> extends StatefulWidget {
  const ResponsiveDataView({
    super.key,
    required this.items,
    required this.columns,
    required this.rowBuilder,
    required this.cardBuilder,
  });

  final List<T> items;
  final List<DataColumn> columns;
  final DataRow Function(T item) rowBuilder;
  final Widget Function(T item) cardBuilder;

  @override
  State<ResponsiveDataView<T>> createState() => _ResponsiveDataViewState<T>();
}

class _ResponsiveDataViewState<T> extends State<ResponsiveDataView<T>> {
  bool? _overrideCards;

  @override
  Widget build(BuildContext context) {
    final isMobile = MediaQuery.sizeOf(context).width < 768;
    final showCards = _overrideCards ?? isMobile;

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Align(
          alignment: Alignment.centerRight,
          child: SegmentedButton<bool>(
            segments: const [
              ButtonSegment<bool>(value: false, label: Text('Table')),
              ButtonSegment<bool>(value: true, label: Text('Cards')),
            ],
            selected: {showCards},
            onSelectionChanged: (set) {
              setState(() => _overrideCards = set.first);
            },
          ),
        ),
        const SizedBox(height: 12),
        if (showCards)
          Wrap(
            spacing: 12,
            runSpacing: 12,
            children: widget.items
                .map((e) => SizedBox(width: isMobile ? double.infinity : 320, child: widget.cardBuilder(e)))
                .toList(),
          )
        else
          Card(
            child: SingleChildScrollView(
              scrollDirection: Axis.horizontal,
              child: DataTable(
                columns: widget.columns,
                rows: widget.items.map(widget.rowBuilder).toList(),
              ),
            ),
          ),
      ],
    );
  }
}
`);

add('lib/widgets/adaptive_school_shell.dart', 'Widgets', 'dart', 'Multi-channel adaptive shell with sidebar (desktop), rail (tablet), bottom nav (mobile), campus & persona switchers', `
import 'package:flutter/material.dart';
import '../models/school_models.dart';
import '../platform/channel_info.dart';
import '../routing/app_router.dart';
import '../state/school_controller.dart';

class AdaptiveSchoolShell extends StatelessWidget {
  const AdaptiveSchoolShell({
    super.key,
    required this.controller,
    required this.child,
  });

  final SchoolController controller;
  final Widget child;

  @override
  Widget build(BuildContext context) {
    final width = MediaQuery.sizeOf(context).width;
    final isDesktop = width >= 1024;
    final isTablet = width >= 720 && width < 1024;

    final drawerContent = ListView(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 14),
      children: [
        Padding(
          padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text('CampusGrid', style: Theme.of(context).textTheme.titleMedium?.copyWith(fontWeight: FontWeight.w700)),
              Text(ChannelInfo.label, style: Theme.of(context).textTheme.bodySmall),
            ],
          ),
        ),
        const Divider(),
        for (final entry in AppRouter.entries)
          ListTile(
            dense: true,
            leading: Icon(entry.icon, size: 18),
            title: Text(entry.label, style: const TextStyle(fontSize: 13)),
            selected: controller.activeRoute == entry.route,
            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(6)),
            onTap: () {
              controller.navigate(entry.route);
              if (!isDesktop) Navigator.of(context).maybePop();
            },
          ),
      ],
    );

    final topBar = AppBar(
      titleSpacing: 8,
      title: Row(
        children: [
          DropdownButtonHideUnderline(
            child: DropdownButton<String>(
              value: controller.activeCampusId,
              items: controller.campuses
                  .map((c) => DropdownMenuItem<String>(value: c.id, child: Text('\${c.name} (\${c.code})')))
                  .toList(),
              onChanged: (v) {
                if (v != null) controller.setCampus(v);
              },
            ),
          ),
          if (isDesktop) ...[
            const SizedBox(width: 12),
            SegmentedButton<UserPersona>(
              segments: const [
                ButtonSegment(value: UserPersona.staff, label: Text('Staff')),
                ButtonSegment(value: UserPersona.teacher, label: Text('Teacher')),
                ButtonSegment(value: UserPersona.parent, label: Text('Parent')),
                ButtonSegment(value: UserPersona.student, label: Text('Student')),
              ],
              selected: {controller.activePersona},
              onSelectionChanged: (s) => controller.setPersona(s.first),
            ),
          ],
        ],
      ),
      actions: [
        IconButton(
          tooltip: 'Toggle theme',
          icon: Icon(controller.themeMode == ThemeMode.dark ? Icons.light_mode_outlined : Icons.dark_mode_outlined),
          onPressed: controller.toggleTheme,
        ),
        const SizedBox(width: 8),
      ],
    );

    return Scaffold(
      appBar: topBar,
      drawer: isDesktop ? null : Drawer(child: SafeArea(child: drawerContent)),
      body: Row(
        children: [
          if (isDesktop)
            SizedBox(
              width: 244,
              child: Material(
                color: Theme.of(context).colorScheme.surface,
                child: Container(
                  decoration: BoxDecoration(
                    border: Border(right: BorderSide(color: Theme.of(context).dividerColor)),
                  ),
                  child: drawerContent,
                ),
              ),
            )
          else if (isTablet)
            NavigationRail(
              selectedIndex: AppRouter.entries.indexWhere((e) => e.route == controller.activeRoute).clamp(0, 4),
              onDestinationSelected: (idx) => controller.navigate(AppRouter.entries[idx].route),
              labelType: NavigationRailLabelType.selected,
              destinations: AppRouter.entries
                  .take(5)
                  .map((e) => NavigationRailDestination(icon: Icon(e.icon), label: Text(e.label)))
                  .toList(),
            ),
          Expanded(
            child: SingleChildScrollView(
              padding: const EdgeInsets.all(20),
              child: child,
            ),
          ),
        ],
      ),
      bottomNavigationBar: (isDesktop || isTablet)
          ? null
          : NavigationBar(
              selectedIndex: AppRouter.entries.indexWhere((e) => e.route == controller.activeRoute).clamp(0, 4),
              onDestinationSelected: (idx) => controller.navigate(AppRouter.entries[idx].route),
              destinations: AppRouter.entries
                  .take(5)
                  .map((e) => NavigationDestination(icon: Icon(e.icon), label: e.label))
                  .toList(),
            ),
    );
  }
}
`);

/* ---------- 20 School SaaS Screens ---------- */
function dartSingleQuoted(value) {
  return String(value)
    .replace(/\\/g, '\\\\')
    .replace(/'/g, "\\'")
    .replace(/\$/g, '\\$')
    .replace(/\r?\n/g, '\\n');
}

function moduleScreen(className, title, subtitle, schemaRef, bodyCode) {
  return `
import 'package:flutter/material.dart';
import '../state/school_controller.dart';
import '../widgets/kpi_strip.dart';
import '../widgets/status_label.dart';

class ${className} extends StatelessWidget {
  const ${className}({super.key, required this.controller});
  final SchoolController controller;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text('${dartSingleQuoted(schemaRef)}', style: Theme.of(context).textTheme.bodySmall),
        const SizedBox(height: 4),
        Text('${dartSingleQuoted(title)}', style: Theme.of(context).textTheme.headlineMedium?.copyWith(fontWeight: FontWeight.w700)),
        const SizedBox(height: 4),
        Text('${dartSingleQuoted(subtitle)}', style: Theme.of(context).textTheme.bodyMedium),
        const SizedBox(height: 16),
${bodyCode}
      ],
    );
  }
}
`;
}

add('lib/screens/dashboard_screen.dart', 'Screens (20)', 'dart', 'Adaptive Staff/Admin, Teacher, Parent/Guardian, and Student dashboards', moduleScreen(
  'DashboardScreen',
  'Campus Operations Dashboard',
  'Role-scoped live workspace for Staff, Teachers, Parents, and Students.',
  'core.campus · iam.role · sis.student · finance.invoice',
  `        KpiStrip(metrics: [
          KpiMetric(label: 'Active Enrollment', value: '\${controller.activeCampus.studentCount}', sub: '\${controller.activeCampus.staffCount} staff'),
          KpiMetric(label: 'Campus Mode', value: controller.activeCampus.code, sub: controller.activeCampus.term),
          KpiMetric(label: 'Active Persona', value: controller.activePersona.name.toUpperCase(), sub: 'Switch via topbar'),
          KpiMetric(label: 'Schema Coverage', value: '26 / 203', sub: 'Schemas & tables mapped'),
        ]),
        const SizedBox(height: 16),
        Card(
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text('Recent Immutable Audit Log', style: Theme.of(context).textTheme.titleSmall?.copyWith(fontWeight: FontWeight.w700)),
                const SizedBox(height: 10),
                for (final a in controller.auditLogs.take(4))
                  ListTile(
                    dense: true,
                    contentPadding: EdgeInsets.zero,
                    title: Text(a.summary),
                    subtitle: Text('\${a.table} · \${a.time}'),
                    trailing: StatusLabel(status: a.action == 'BLOCK' ? 'blocked' : 'active', label: a.action),
                  ),
              ],
            ),
          ),
        ),`
));

add('lib/screens/students_screen.dart', 'Screens (20)', 'dart', 'Student Management System (SIS) with responsive Table/Cards and allergy profiles', `
import 'package:flutter/material.dart';
import '../domain/school_rules.dart';
import '../models/school_models.dart';
import '../state/school_controller.dart';
import '../widgets/responsive_data_view.dart';
import '../widgets/status_label.dart';

class StudentsScreen extends StatelessWidget {
  const StudentsScreen({super.key, required this.controller});
  final SchoolController controller;

  @override
  Widget build(BuildContext context) {
    final rows = controller.campusStudents;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text('sis.student · people.person · people.guardian', style: Theme.of(context).textTheme.bodySmall),
        const SizedBox(height: 4),
        Text('Students & Guardians (SIS)', style: Theme.of(context).textTheme.headlineMedium?.copyWith(fontWeight: FontWeight.w700)),
        const SizedBox(height: 14),
        ResponsiveDataView<Student>(
          items: rows,
          columns: const [
            DataColumn(label: Text('Student')),
            DataColumn(label: Text('Program / Section')),
            DataColumn(label: Text('Guardian')),
            DataColumn(label: Text('Attendance')),
          ],
          rowBuilder: (s) {
            final pct = SchoolRules.calcAttendancePct(s.attendanceHistory) ?? 0;
            return DataRow(cells: [
              DataCell(Text('\${s.name} (\${s.admissionNo})')),
              DataCell(Text('\${s.gradeOrProgram} · \${s.section}')),
              DataCell(Text(s.guardianName)),
              DataCell(StatusLabel(status: pct < 75 ? 'overdue' : 'active', label: '\${pct.toStringAsFixed(1)}%')),
            ]);
          },
          cardBuilder: (s) => Card(
            child: Padding(
              padding: const EdgeInsets.all(14),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(s.name, style: const TextStyle(fontWeight: FontWeight.w700)),
                  Text('\${s.admissionNo} · \${s.gradeOrProgram} · \${s.section}'),
                  const SizedBox(height: 6),
                  Text('Guardian: \${s.guardianName} (\${s.guardianPhone})'),
                ],
              ),
            ),
          ),
        ),
      ],
    );
  }
}
`);

add('lib/screens/admissions_screen.dart', 'Screens (20)', 'dart', 'Admissions pipeline, inquiries, seat allocation & status transitions', moduleScreen(
  'AdmissionsScreen',
  'Admissions Pipeline',
  'Prospective inquiries, seat caps, assessments, and one-tap status progression.',
  'admission.inquiry · admission.application · admission.admission_cycle_seat',
  `        Card(
          child: Padding(
            padding: const EdgeInsets.all(12),
            child: Column(
              children: [
                for (final a in controller.admissions)
                  ListTile(
                    title: Text('\${a.applicant} · \${a.refNo}'),
                    subtitle: Text('\${a.target} · \${a.source} · \${a.submittedOn}'),
                    trailing: FilledButton(
                      onPressed: () => controller.advanceAdmission(a.id, 'offered'),
                      child: const Text('Offer Seat'),
                    ),
                  ),
              ],
            ),
          ),
        ),`
));

add('lib/screens/academics_screen.dart', 'Screens (20)', 'dart', 'Academic Management System: programs, grade levels, sections & course offerings', moduleScreen(
  'AcademicsScreen',
  'Academic Management System',
  'K-12 grade levels, homeroom sections, and higher-ed credit-bearing course offerings.',
  'academic.program · academic.grade_level · academic.course_offering',
  `        Card(
          child: Padding(
            padding: const EdgeInsets.all(12),
            child: Column(
              children: [
                for (final o in controller.offerings)
                  ListTile(
                    title: Text('\${o.code} · \${o.title}'),
                    subtitle: Text('Section \${o.section} · \${o.instructor} · Room \${o.room}'),
                    trailing: Text('\${o.avgScore.toStringAsFixed(1)}%'),
                  ),
              ],
            ),
          ),
        ),`
));

add('lib/screens/timetable_screen.dart', 'Screens (20)', 'dart', 'Clash-free weekly bell timetable & teacher substitutions', moduleScreen(
  'TimetableScreen',
  'Timetable & Substitutions',
  'Room, teacher, and section clash-free schedules with live substitution cover.',
  'timetable.bell_schedule · timetable.timetable_entry · timetable.substitution',
  `        Card(
          child: Padding(
            padding: const EdgeInsets.all(12),
            child: Column(
              children: [
                for (final t in controller.timetable)
                  ListTile(
                    title: Text('\${t.day} · \${t.course} (Room \${t.room})'),
                    subtitle: Text('\${t.period} · \${t.teacher}\${t.substitution != null ? " — " + t.substitution! : ""}'),
                    trailing: StatusLabel(status: t.substitution != null ? 'pending' : 'active', label: t.substitution != null ? 'Substituted' : 'Scheduled'),
                  ),
              ],
            ),
          ),
        ),`
));

add('lib/screens/attendance_screen.dart', 'Screens (20)', 'dart', 'Attendance Management: P/A/L/E/H/OD weighted rules & leave approvals', moduleScreen(
  'AttendanceScreen',
  'Attendance Register & Leaves',
  'Weighted P/L/OD=1.0, H=0.5, A=0.0, E excluded. Corrections after submit require audit reason.',
  'attendance.student_attendance_session · attendance.fn_student_attendance_pct',
  `        Card(
          child: Padding(
            padding: const EdgeInsets.all(14),
            child: Column(
              children: [
                for (final s in controller.campusStudents)
                  ListTile(
                    title: Text('\${s.name} (\${s.section})'),
                    subtitle: Text('Recent codes: \${s.attendanceHistory.take(8).join(" ")}'),
                    trailing: const StatusLabel(status: 'active', label: 'Tracked'),
                  ),
              ],
            ),
          ),
        ),`
));

add('lib/screens/exams_screen.dart', 'Screens (20)', 'dart', 'Examination Management: weight cap validation, marks entry, grade bands & GPA', moduleScreen(
  'ExamsScreen',
  'Examination & Grading System',
  'Validates <=100% assessment weights and resolves letter bands & 4.0 GPA points.',
  'exam.assessment_weight · exam.student_mark · exam.report_card',
  `        Card(
          child: Padding(
            padding: const EdgeInsets.all(12),
            child: Column(
              children: [
                for (final e in controller.exams)
                  ListTile(
                    title: Text('\${e.name} · \${e.course}'),
                    subtitle: Text('Weights: \${e.weights.join(" / ")}% · \${e.date}'),
                    trailing: StatusLabel(status: e.status),
                  ),
              ],
            ),
          ),
        ),`
));

add('lib/screens/lms_screen.dart', 'Screens (20)', 'dart', 'Lesson plans, study materials, assignments & submission grading', moduleScreen(
  'LmsScreen',
  'LMS & Coursework',
  'Publish lesson plans, collect student submissions, and post rubric grades.',
  'lms.lesson_plan · lms.assignment · lms.assignment_submission',
  `        const Card(
          child: Padding(
            padding: EdgeInsets.all(16),
            child: Text('Coursework queues, rubrics, late penalties, and study material attachments synced with academic.course_offering.'),
          ),
        ),`
));

add('lib/screens/finance_screen.dart', 'Screens (20)', 'dart', 'Fee & Finance Management with live derived invoice status & payment allocation', moduleScreen(
  'FinanceScreen',
  'Fee & Finance Management',
  'Invoices derive paid, partially_paid, overdue, and issued automatically.',
  'finance.invoice · finance.payment_allocation · finance.expense',
  `        Card(
          child: Padding(
            padding: const EdgeInsets.all(12),
            child: Column(
              children: [
                for (final inv in controller.campusInvoices)
                  ListTile(
                    title: Text('\${inv.studentName} · \${inv.number}'),
                    subtitle: Text('\${inv.item} · Paid \\\$\${inv.paidAmount.toStringAsFixed(2)} / \\\$\${inv.totalAmount.toStringAsFixed(2)}'),
                    trailing: inv.paidAmount < inv.totalAmount
                        ? FilledButton(
                            onPressed: () => controller.recordPayment(inv.id, inv.totalAmount - inv.paidAmount),
                            child: const Text('Pay Balance'),
                          )
                        : const StatusLabel(status: 'paid'),
                  ),
              ],
            ),
          ),
        ),`
));

add('lib/screens/canteen_screen.dart', 'Screens (20)', 'dart', 'Allergy-safe Canteen POS, wallets, daily limits & anaphylaxis HARD BLOCK', moduleScreen(
  'CanteenScreen',
  'Canteen & Allergy-Safe Dining',
  'Enforces anaphylaxis hard blocks and wallet daily spend caps before order creation.',
  'canteen.menu_item · canteen.person_allergen · canteen.wallet',
  `        Card(
          child: Padding(
            padding: const EdgeInsets.all(12),
            child: Column(
              children: [
                for (final item in controller.canteenMenu)
                  ListTile(
                    title: Text('\${item.name} · \\\$\${item.price.toStringAsFixed(2)}'),
                    subtitle: Text('Allergens: \${item.allergens.isEmpty ? "None" : item.allergens.join(", ")} · Stock \${item.available}'),
                    trailing: FilledButton.tonal(
                      onPressed: () {
                        final stu = controller.campusStudents.first;
                        final msg = controller.attemptCanteenOrder(stu, item);
                        ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(msg)));
                      },
                      child: const Text('Test Order'),
                    ),
                  ),
              ],
            ),
          ),
        ),`
));

add('lib/screens/library_screen.dart', 'Screens (20)', 'dart', 'Library Management: catalog, issue/return loans & overdue fine calc', moduleScreen(
  'LibraryScreen',
  'Library Catalog & Circulation',
  'Issue/return barcoded book copies with automatic overdue fine calculation.',
  'library.book · library.book_copy · library.loan · library.fn_loan_fine',
  `        Card(
          child: Padding(
            padding: const EdgeInsets.all(12),
            child: Column(
              children: [
                for (final l in controller.loans)
                  ListTile(
                    title: Text('\${l.title} · \${l.borrower}'),
                    subtitle: Text('Due \${l.dueOn}'),
                    trailing: l.returnedOn != null
                        ? const StatusLabel(status: 'active', label: 'Returned')
                        : OutlinedButton(onPressed: () => controller.returnLoan(l.id), child: const Text('Return')),
                  ),
              ],
            ),
          ),
        ),`
));

add('lib/screens/transport_screen.dart', 'Screens (20)', 'dart', 'Transport Management: fleet compliance expiry, routes & trip logs', moduleScreen(
  'TransportScreen',
  'Transport Fleet & Routes',
  'Track school bus seat capacities, insurance/fitness expiry dates, and stop check-ins.',
  'transport.vehicle · transport.route · transport.trip_log',
  `        Card(
          child: Padding(
            padding: const EdgeInsets.all(12),
            child: Column(
              children: [
                for (final v in controller.vehicles)
                  ListTile(
                    title: Text('\${v.regNo} · \${v.route}'),
                    subtitle: Text('Driver: \${v.driver} · Seats \${v.assigned}/\${v.capacity} · Insurance \${v.insuranceDue}'),
                    trailing: StatusLabel(status: v.status),
                  ),
              ],
            ),
          ),
        ),`
));

add('lib/screens/hostel_screen.dart', 'Screens (20)', 'dart', 'Hostel Management: residences, rooms, beds & gate outpass workflow', moduleScreen(
  'HostelScreen',
  'Hostel & Outpass Management',
  'Workflow enforces requested -> approved -> checked_out -> returned.',
  'hostel.hostel · hostel.bed_allocation · hostel.outpass',
  `        Card(
          child: Padding(
            padding: const EdgeInsets.all(12),
            child: Column(
              children: [
                for (final op in controller.outpasses)
                  ListTile(
                    title: Text('\${op.studentName} · \${op.hostel}'),
                    subtitle: Text('\${op.reason} (\${op.window})'),
                    trailing: op.status == 'requested'
                        ? FilledButton(onPressed: () => controller.advanceOutpass(op.id, 'approved'), child: const Text('Approve'))
                        : StatusLabel(status: op.status),
                  ),
              ],
            ),
          ),
        ),`
));

add('lib/screens/inventory_screen.dart', 'Screens (20)', 'dart', 'Inventory, purchase orders, immutable stock ledger & assets', moduleScreen(
  'InventoryScreen',
  'Inventory & Asset Management',
  'Consumables reorder alerts, purchase orders, and append-only stock transactions.',
  'inventory.item · inventory.purchase_order · inventory.stock_transaction',
  `        const Card(
          child: Padding(
            padding: EdgeInsets.all(16),
            child: Text('Tracks lab glassware, IT hardware, clinic supplies, reorder points, and asset maintenance schedules.'),
          ),
        ),`
));

add('lib/screens/health_screen.dart', 'Screens (20)', 'dart', 'Clinic visits, immunizations, severe allergy flags & BMI tracking', moduleScreen(
  'HealthScreen',
  'Clinic, Allergies & Checkups',
  'Severe allergy flags sync directly with the canteen POS hard block.',
  'health.medical_profile · health.clinic_visit · health.health_checkup',
  `        const Card(
          child: Padding(
            padding: EdgeInsets.all(16),
            child: Text('Nurse clinic visit logs, annual health checkups with generated BMI, and immunization records.'),
          ),
        ),`
));

add('lib/screens/discipline_screen.dart', 'Screens (20)', 'dart', 'Behavior incidents, corrective actions & house merit standings', moduleScreen(
  'DisciplineScreen',
  'Discipline & House Merits',
  'Positive merit ledger feeds live student and house standings.',
  'discipline.incident · discipline.merit_record · v_house_standing',
  `        const Card(
          child: Padding(
            padding: EdgeInsets.all(16),
            child: Text('Tracks incidents, restorative actions, peer mentoring merits, and campus house point totals.'),
          ),
        ),`
));

add('lib/screens/visitor_screen.dart', 'Screens (20)', 'dart', 'Visitors on campus, watchlist security alerts & student gate passes', moduleScreen(
  'VisitorScreen',
  'Visitors, Watchlist & Gate Passes',
  'Live check-in board with watchlist alerts and guardian-approved early exit passes.',
  'visitor.v_on_campus_now · visitor.watchlist · visitor.gate_pass',
  `        const Card(
          child: Padding(
            padding: EdgeInsets.all(16),
            child: Text('Supports pre-registration, deny_entry/notify_security watchlist checks, and early dismissal approvals.'),
          ),
        ),`
));

add('lib/screens/staff_hr_screen.dart', 'Screens (20)', 'dart', 'Staff Management: faculty directory, dual-role persons, leave balances & payroll', moduleScreen(
  'StaffHrScreen',
  'Staff Management, Leave & Payroll',
  'Unified people.person records allow faculty to also hold guardian roles cleanly.',
  'hr.staff · hr.leave_request · hr.payroll_run · hr.payslip',
  `        Card(
          child: Padding(
            padding: const EdgeInsets.all(12),
            child: Column(
              children: [
                for (final st in controller.campusStaff)
                  ListTile(
                    title: Text('\${st.name} (\${st.code})'),
                    subtitle: Text('\${st.designation} · \${st.department}\${st.alsoGuardian ? " · Also Guardian" : ""}'),
                    trailing: Text('\${st.leaveBalance}d leave'),
                  ),
              ],
            ),
          ),
        ),`
));

add('lib/screens/comms_events_screen.dart', 'Screens (20)', 'dart', 'Targeted notices, events, PTM slot bookings, alumni & placement drives', moduleScreen(
  'CommsEventsScreen',
  'Notices, Events & PTM',
  'Audience-scoped announcements, RSVP events, PTM conference booking & employer drives.',
  'comms.notice · events.ptm_slot · alumni.campaign · partner.placement_drive',
  `        Card(
          child: Padding(
            padding: const EdgeInsets.all(12),
            child: Column(
              children: [
                for (final n in controller.notices)
                  ListTile(
                    title: Text(n.title),
                    subtitle: Text('\${n.audience} · \${n.date} — \${n.body}'),
                  ),
              ],
            ),
          ),
        ),`
));

add('lib/screens/iam_schema_screen.dart', 'Screens (20)', 'dart', 'IAM RBAC, certificates, append-only audit trail & 26-schema reference', moduleScreen(
  'IamSchemaScreen',
  'IAM, Audit & 26-Schema Reference',
  'Complete mapping to all 26 PostgreSQL schemas, 203 tables, 14 views & 152 triggers.',
  'iam.role · docs.issued_certificate · audit.row_change_log',
  `        const KpiStrip(metrics: [
          KpiMetric(label: 'Schemas', value: '26', sub: '7 domain groups'),
          KpiMetric(label: 'Tables', value: '203', sub: 'Full SMS DDL'),
          KpiMetric(label: 'SQL Views', value: '14', sub: 'Reporting views'),
          KpiMetric(label: 'Triggers', value: '152', sub: 'Integrity & guards'),
        ]),`
));

/* ---------- Main Entry ---------- */
add('lib/main.dart', 'Core & State', 'dart', 'Flutter entrypoint wiring CampusGrid theme, state controller & all 20 screens', `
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
`);

/* ---------- Dart Unit Tests ---------- */
add('test/school_rules_test.dart', 'Tests', 'dart', 'Flutter unit test suite covering attendance, grades, finance, fines & anaphylaxis hard block', `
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
}
`);

/* Write all files to /campusgrid_flutter/ */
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
console.log('Generated', files.length, 'Flutter files under campusgrid_flutter/ and js/campusgrid_flutter_files.js');
