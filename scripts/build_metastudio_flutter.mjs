/* Generates metastudio_flutter/ (Web, Android, iOS, Windows) and js/metastudio_flutter_files.js */
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import vm from 'node:vm';
import { generateAuthModuleFiles } from './auth_pages_generator.mjs';

const PROJECT_NAME = 'metastudio_flutter';
const OUT_DIR = resolve(PROJECT_NAME);
const MANIFEST_JS = resolve('js/metastudio_flutter_files.js');

// Load authoritative schemas & seeds from js/meta_schemas.js
const schemaCtx = { window: {}, globalThis: {} };
vm.createContext(schemaCtx);
vm.runInContext(readFileSync('js/meta_schemas.js', 'utf8'), schemaCtx);
const { ENHANCED_MODULE_SCHEMA, APPLICATION_SCHEMA } = schemaCtx.window.MetaSchemas;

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
    entry: 'android/app/src/main/kotlin/com/metastudio/app/MainActivity.kt',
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

const FILES = [
  {
    path: 'pubspec.yaml',
    group: 'config',
    lang: 'yaml',
    summary: 'Flutter dependencies, SDK constraints, and bundled JSON schema assets',
    content: `name: metastudio_flutter
description: Generic metadata-driven CRUD engine, dynamic widget renderer, and schema editor for Web, Android, iOS, and Windows.
publish_to: 'none'
version: 1.0.0+1

environment:
  sdk: '>=3.4.0 <4.0.0'

dependencies:
  flutter:
    sdk: flutter
  http: ^1.2.2

dev_dependencies:
  flutter_test:
    sdk: flutter
  flutter_lints: ^4.0.0

flutter:
  uses-material-design: true
  assets:
    - assets/schemas/module_meta.json
    - assets/schemas/application_meta.json
`,
  },
  {
    path: 'analysis_options.yaml',
    group: 'config',
    lang: 'yaml',
    summary: 'Flutter lint configuration',
    content: `include: package:flutter_lints/flutter.yaml

linter:
  rules:
    prefer_const_constructors: true
    prefer_single_quotes: true
`,
  },
  {
    path: 'README.md',
    group: 'docs',
    lang: 'markdown',
    summary: 'Multi-channel setup and build guide for Web, Android, iOS, and Windows',
    content: `# MetaStudio Flutter

Metadata-driven CRUD engine, generic widget renderer, dynamic form validation, business rules, conditional data views, visual + raw JSON schema editor, and pluggable REST API inspector targeting **Web, Android (native), iOS, and Windows Desktop**.

## Quick Start

\`\`\`bash
flutter pub get
flutter test
flutter run -d chrome     # Web
flutter run -d android    # Android (native)
flutter run -d ios        # iOS
flutter run -d windows    # Windows Desktop
\`\`\`

## Architecture

- \`lib/engine/meta_engine.dart\` — Pure condition evaluator, validation rules, dynamic field rules, business rules (\`beforeSave\` / \`beforeDelete\`), conditional view styling, masking, API URL builder, filter/sort/pagination, and statistics engine.
- \`lib/data/meta_api_client.dart\` — Pluggable REST adapter supporting both Local REST (in-memory preloaded with sample Applications & Modules) and External HTTP Base URL (\`http\` package with Bearer token).
- \`lib/widgets/\` — 100% metadata-driven KPI strip, search/filter bar, adaptive Table/Cards list, dynamic Create/Edit form dialog, Detail view dialog, and responsive shell.
- \`lib/screens/\` — Generic Module Data view, Metadata Editor (visual tabs + Raw JSON live hot-reload), and API & Permissions Inspector.
- \`assets/schemas/\` — Enhanced \`module_meta.json\` v2.0 and companion \`application_meta.json\` schemas.
`,
  },
  {
    path: 'assets/schemas/module_meta.json',
    group: 'assets',
    lang: 'json',
    summary: 'Enhanced Module v2.0 metadata schema (compatible with module_meta_9a92ca88.json)',
    content: JSON.stringify(ENHANCED_MODULE_SCHEMA, null, 2) + '\n',
  },
  {
    path: 'assets/schemas/application_meta.json',
    group: 'assets',
    lang: 'json',
    summary: 'Companion Application metadata schema serving /catalog_application lookup',
    content: JSON.stringify(APPLICATION_SCHEMA, null, 2) + '\n',
  },
  {
    path: 'web/index.html',
    group: 'web',
    lang: 'html',
    summary: 'Flutter Web HTML entrypoint',
    content: `<!DOCTYPE html>
<html lang="en">
<head>
  <base href="$FLUTTER_BASE_HREF">
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="description" content="MetaStudio metadata-driven CRUD and schema engine">
  <meta name="theme-color" content="#1D4ED8">
  <link rel="manifest" href="manifest.json">
  <title>MetaStudio</title>
</head>
<body style="background:#F5F6F8;margin:0;">
  <script src="flutter_bootstrap.js" async></script>
</body>
</html>
`,
  },
  {
    path: 'web/manifest.json',
    group: 'web',
    lang: 'json',
    summary: 'Web PWA manifest',
    content: JSON.stringify(
      {
        name: 'MetaStudio',
        short_name: 'MetaStudio',
        start_url: '.',
        display: 'standalone',
        background_color: '#F5F6F8',
        theme_color: '#1D4ED8',
        description: 'Metadata-driven CRUD engine and schema editor.',
      },
      null,
      2
    ) + '\n',
  },
  {
    path: 'android/settings.gradle.kts',
    group: 'android',
    lang: 'kotlin',
    summary: 'Android Gradle plugin setup',
    content: `pluginManagement {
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
    id("com.android.application") version "8.6.0" apply false
    id("org.jetbrains.kotlin.android") version "2.0.21" apply false
}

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
    namespace = "com.metastudio.app"
    compileSdk = flutter.compileSdkVersion

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    kotlinOptions {
        jvmTarget = "17"
    }

    defaultConfig {
        applicationId = "com.metastudio.app"
        minSdk = 24
        targetSdk = flutter.targetSdkVersion
        versionCode = flutter.versionCode
        versionName = flutter.versionName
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
`,
  },
  {
    path: 'android/app/src/main/AndroidManifest.xml',
    group: 'android',
    lang: 'xml',
    summary: 'Android application manifest with Internet permission for REST APIs',
    content: `<manifest xmlns:android="http://schemas.android.com/apk/res/android">
    <uses-permission android:name="android.permission.INTERNET" />
    <application
        android:label="MetaStudio"
        android:name="\${applicationName}"
        android:icon="@mipmap/ic_launcher">
        <activity
            android:name=".MainActivity"
            android:exported="true"
            android:launchMode="singleTop"
            android:theme="@style/LaunchTheme"
            android:configChanges="orientation|keyboardHidden|keyboard|screenSize|smallestScreenSize|locale|layoutDirection|fontScale|screenLayout|density|uiMode"
            android:hardwareAccelerated="true"
            android:windowSoftInputMode="adjustResize">
            <intent-filter>
                <action android:name="android.intent.action.MAIN"/>
                <category android:name="android.intent.category.LAUNCHER"/>
            </intent-filter>
        </activity>
        <meta-data android:name="flutterEmbedding" android:value="2" />
    </application>
</manifest>
`,
  },
  {
    path: 'android/app/src/main/kotlin/com/metastudio/app/MainActivity.kt',
    group: 'android',
    lang: 'kotlin',
    summary: 'Android native FlutterActivity entrypoint',
    content: `package com.metastudio.app

import io.flutter.embedding.android.FlutterActivity

class MainActivity : FlutterActivity()
`,
  },
  {
    path: 'ios/Runner/Info.plist',
    group: 'ios',
    lang: 'xml',
    summary: 'iOS Runner configuration plist',
    content: `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>CFBundleDevelopmentRegion</key>
  <string>$(DEVELOPMENT_LANGUAGE)</string>
  <key>CFBundleDisplayName</key>
  <string>MetaStudio</string>
  <key>CFBundleExecutable</key>
  <string>$(EXECUTABLE_NAME)</string>
  <key>CFBundleIdentifier</key>
  <string>$(PRODUCT_BUNDLE_IDENTIFIER)</string>
  <key>CFBundleName</key>
  <string>metastudio_flutter</string>
  <key>CFBundlePackageType</key>
  <string>APPL</string>
  <key>CFBundleShortVersionString</key>
  <string>$(FLUTTER_BUILD_NAME)</string>
  <key>CFBundleVersion</key>
  <string>$(FLUTTER_BUILD_NUMBER)</string>
  <key>LSRequiresIPhoneOS</key>
  <true/>
  <key>UISupportedInterfaceOrientations</key>
  <array>
    <string>UIInterfaceOrientationPortrait</string>
    <string>UIInterfaceOrientationLandscapeLeft</string>
    <string>UIInterfaceOrientationLandscapeRight</string>
  </array>
</dict>
</plist>
`,
  },
  {
    path: 'ios/Runner/AppDelegate.swift',
    group: 'ios',
    lang: 'swift',
    summary: 'iOS AppDelegate entrypoint',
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
    summary: 'Windows Desktop CMake configuration',
    content: `cmake_minimum_required(VERSION 3.14)
project(metastudio_flutter LANGUAGES CXX)

set(BINARY_NAME "metastudio_flutter")

cmake_policy(SET CMP0063 NEW)
set(CMAKE_INSTALL_RPATH "$ORIGIN/lib")

if(FLUTTER_TARGET_PLATFORM_SYSROOT)
  set(CMAKE_SYSROOT \${FLUTTER_TARGET_PLATFORM_SYSROOT})
endif()

include(flutter/generated_plugins.cmake)
add_subdirectory(flutter)
add_subdirectory(runner)
`,
  },
  {
    path: 'windows/runner/main.cpp',
    group: 'windows',
    lang: 'cpp',
    summary: 'Windows Desktop Win32 entrypoint',
    content: `#include <flutter/dart_project.h>
#include <flutter/flutter_view_controller.h>
#include <windows.h>

#include "flutter_window.h"
#include "utils.h"

int APIENTRY wWinMain(_In_ HINSTANCE instance, _In_opt_ HINSTANCE prev,
                      _In_ wchar_t *command_line, _In_ int show_command) {
  if (!::AttachConsole(ATTACH_PARENT_PROCESS) && ::IsDebuggerPresent()) {
    CreateAndAttachConsole();
  }
  ::CoInitializeEx(nullptr, COINIT_APARTMENTTHREADED);

  flutter::DartProject project(L"data");
  project.set_dart_entrypoint_arguments(GetCommandLineArguments());

  FlutterWindow window(project);
  Win32Window::Point origin(10, 10);
  Win32Window::Size size(1440, 900);
  if (!window.Create(L"MetaStudio", origin, size)) {
    return EXIT_FAILURE;
  }
  window.SetQuitOnClose(true);

  ::MSG msg;
  while (::GetMessage(&msg, nullptr, 0, 0)) {
    ::TranslateMessage(&msg);
    ::DispatchMessage(&msg);
  }

  ::CoUninitialize();
  return EXIT_SUCCESS;
}
`,
  },
  {
    path: 'lib/theme/meta_theme.dart',
    group: 'theme',
    lang: 'dart',
    summary: 'Architectural light slate & deep cobalt Material 3 theme (Flutter 3.27+ safe)',
    content: `import 'package:flutter/material.dart';

class MetaColors {
  static const canvas = Color(0xFFF5F6F8);
  static const surface = Color(0xFFFFFFFF);
  static const surfaceAlt = Color(0xFFF9FAFB);
  static const codeBg = Color(0xFF0F172A);
  static const codeInk = Color(0xFFE2E8F0);

  static const ink = Color(0xFF0F172A);
  static const inkSecondary = Color(0xFF334155);
  static const inkMuted = Color(0xFF64748B);

  static const border = Color(0xFFE2E8F0);
  static const borderStrong = Color(0xFFCBD5E1);

  static const accent = Color(0xFF1D4ED8);
  static const accentSoft = Color(0xFFEFF6FF);
  static const ok = Color(0xFF047857);
  static const okSoft = Color(0xFFF6FDF9);
  static const warn = Color(0xFFB45309);
  static const warnSoft = Color(0xFFFFFDF5);
  static const danger = Color(0xFFB91C1C);
  static const dangerSoft = Color(0xFFFEF2F2);
  static const info = Color(0xFF0369A1);

  static Color toneColor(String? tone) {
    switch (tone) {
      case 'ok':
        return ok;
      case 'warn':
        return warn;
      case 'danger':
        return danger;
      case 'info':
        return info;
      case 'accent':
        return accent;
      default:
        return inkMuted;
    }
  }

  static Color rowTint(String? tone) {
    switch (tone) {
      case 'accent':
        return const Color(0xFFF8FBFF);
      case 'ok':
        return okSoft;
      case 'warn':
        return warnSoft;
      case 'danger':
        return dangerSoft;
      case 'muted':
        return const Color(0xFFF8FAFC);
      default:
        return surface;
    }
  }
}

class MetaTheme {
  static ThemeData light() {
    final colorScheme = ColorScheme.fromSeed(
      seedColor: MetaColors.accent,
      brightness: Brightness.light,
      surface: MetaColors.surface,
    );

    return ThemeData(
      useMaterial3: true,
      colorScheme: colorScheme,
      scaffoldBackgroundColor: MetaColors.canvas,
      dividerColor: MetaColors.border,
      appBarTheme: const AppBarTheme(
        backgroundColor: MetaColors.surface,
        foregroundColor: MetaColors.ink,
        elevation: 0,
        scrolledUnderElevation: 0,
        surfaceTintColor: Colors.transparent,
      ),
      cardTheme: CardThemeData(
        color: MetaColors.surface,
        elevation: 0,
        margin: EdgeInsets.zero,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(8),
          side: const BorderSide(color: MetaColors.border),
        ),
      ),
      dialogTheme: DialogThemeData(
        backgroundColor: MetaColors.surface,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(10),
          side: const BorderSide(color: MetaColors.border),
        ),
      ),
      tabBarTheme: const TabBarThemeData(
        labelColor: MetaColors.accent,
        unselectedLabelColor: MetaColors.inkMuted,
        indicatorColor: MetaColors.accent,
      ),
      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        fillColor: MetaColors.surface,
        isDense: true,
        contentPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
        border: OutlineInputBorder(
          borderRadius: BorderRadius.circular(6),
          borderSide: const BorderSide(color: MetaColors.borderStrong),
        ),
        enabledBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(6),
          borderSide: const BorderSide(color: MetaColors.borderStrong),
        ),
        focusedBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(6),
          borderSide: const BorderSide(color: MetaColors.accent, width: 1.5),
        ),
      ),
    );
  }
}
`,
  },
  {
    path: 'lib/engine/meta_engine.dart',
    group: 'engine',
    lang: 'dart',
    summary: 'Pure Dart metadata engine: conditions, validation, field rules, business rules, masking, API builder, filtering, and statistics',
    content: `import 'dart:math';

class FieldRuleState {
  FieldRuleState({
    required this.visible,
    required this.required,
    required this.readOnly,
    this.derivedValue,
    this.customError,
    this.helperText = '',
  });

  bool visible;
  bool required;
  bool readOnly;
  dynamic derivedValue;
  String? customError;
  String helperText;
}

class RuleResult {
  RuleResult({
    required this.ok,
    required this.fieldStates,
    required this.fieldErrors,
    required this.businessErrors,
    required this.businessWarnings,
    required this.record,
  });

  final bool ok;
  final Map<String, FieldRuleState> fieldStates;
  final Map<String, List<String>> fieldErrors;
  final List<String> businessErrors;
  final List<String> businessWarnings;
  final Map<String, dynamic> record;
}

class ConditionalCellStyle {
  const ConditionalCellStyle({
    required this.style,
    this.prefix = '',
    this.suffix = '',
    this.hidden = false,
  });

  final String style;
  final String prefix;
  final String suffix;
  final bool hidden;
}

class ConditionalViewResult {
  const ConditionalViewResult({
    this.rowTone,
    required this.rowLabels,
    required this.cells,
  });

  final String? rowTone;
  final List<Map<String, String>> rowLabels;
  final Map<String, ConditionalCellStyle> cells;
}

class StatMetric {
  const StatMetric({
    required this.label,
    required this.value,
    required this.source,
    required this.color,
  });

  final String label;
  final int value;
  final String source;
  final String color;
}

class MetaEngine {
  static final RegExp _uuidRe = RegExp(
    r'^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\$',
    caseSensitive: false,
  );
  static final RegExp _emailRe = RegExp(r'^[^\\s@]+@[^\\s@]+\\.[^\\s@]+\$');

  static bool isEmpty(dynamic v) {
    if (v == null) return true;
    if (v is String) return v.trim().isEmpty;
    if (v is List) return v.isEmpty;
    return false;
  }

  static num? toNum(dynamic v) {
    if (v is num) return v;
    if (v is String && v.trim().isNotEmpty) return num.tryParse(v.trim());
    return null;
  }

  static bool evaluateCondition(Map<String, dynamic>? cond, Map<String, dynamic> record) {
    if (cond == null || cond.isEmpty) return true;
    if (cond['all'] is List) {
      return (cond['all'] as List)
          .every((sub) => evaluateCondition(sub as Map<String, dynamic>, record));
    }
    if (cond['any'] is List) {
      return (cond['any'] as List)
          .any((sub) => evaluateCondition(sub as Map<String, dynamic>, record));
    }
    if (cond['not'] is Map<String, dynamic>) {
      return !evaluateCondition(cond['not'] as Map<String, dynamic>, record);
    }

    final actual = record[cond['field']];
    final target = cond['value'];
    final op = (cond['op'] ?? 'eq').toString();

    switch (op) {
      case 'eq':
        return actual == target || (actual != null && actual.toString() == target.toString());
      case 'neq':
        return !(actual == target || (actual != null && actual.toString() == target.toString()));
      case 'gt':
        final a = toNum(actual);
        final t = toNum(target);
        return a != null && t != null && a > t;
      case 'gte':
        final a = toNum(actual);
        final t = toNum(target);
        return a != null && t != null && a >= t;
      case 'lt':
        final a = toNum(actual);
        final t = toNum(target);
        return a != null && t != null && a < t;
      case 'lte':
        final a = toNum(actual);
        final t = toNum(target);
        return a != null && t != null && a <= t;
      case 'contains':
        return (actual ?? '').toString().toLowerCase().contains((target ?? '').toString().toLowerCase());
      case 'in':
        return target is List && target.any((v) => v.toString() == actual?.toString());
      case 'isEmpty':
        return isEmpty(actual);
      case 'notEmpty':
        return !isEmpty(actual);
      case 'isTrue':
        return actual == true || actual == 'true';
      case 'isFalse':
        return actual == false || actual == 'false' || actual == null;
      default:
        return false;
    }
  }

  static bool hasPermission(List<String> granted, String? requiredPerm) {
    if (requiredPerm == null || requiredPerm.isEmpty) return true;
    return granted.contains('*') || granted.contains(requiredPerm);
  }

  static Map<String, dynamic>? getApiOp(Map<String, dynamic> schema, String operation) {
    final apis = (schema['api'] as List?) ?? const [];
    for (final raw in apis) {
      final op = raw as Map<String, dynamic>;
      if (op['operation'] == operation) return op;
    }
    return null;
  }

  static String resolveApiPath(
    Map<String, dynamic> schema,
    String operation, {
    String? id,
    Map<String, String>? query,
  }) {
    final op = getApiOp(schema, operation);
    if (op == null) return '';
    var path = (op['path'] ?? '').toString();
    final pk = (schema['primaryKey'] ?? 'id').toString();
    if (id != null) {
      path = path.replaceAll('{$pk}', Uri.encodeComponent(id));
    }
    if (query != null && query.isNotEmpty) {
      final q = query.entries
          .where((e) => e.value.isNotEmpty)
          .map((e) => '\${Uri.encodeComponent(e.key)}=\${Uri.encodeComponent(e.value)}')
          .join('&');
      if (q.isNotEmpty) path = '$path?$q';
    }
    return path;
  }

  static String applyTransform(String value, String transform) {
    switch (transform) {
      case 'trim':
        return value.trim();
      case 'upper':
        return value.toUpperCase();
      case 'lower':
        return value.toLowerCase();
      case 'upperSnake':
        return value
            .trim()
            .replaceAll(RegExp(r'[^a-zA-Z0-9]+'), '_')
            .replaceAll(RegExp(r'^_+|_+\$'), '')
            .toUpperCase();
      default:
        return value;
    }
  }

  static String applyMasking(dynamic raw, Map<String, dynamic>? masking) {
    if (raw == null) return '';
    final s = raw.toString();
    if (s.isEmpty || masking == null || masking['enabled'] != true) return s;
    final strategy = (masking['strategy'] ?? 'none').toString();
    switch (strategy) {
      case 'full':
        return '••••••••';
      case 'last4':
        return s.length <= 4 ? s : '••••\${s.substring(s.length - 4)}';
      case 'partial':
        if (s.length <= 4) return '\${s[0]}•••';
        return '\${s.substring(0, 2)}••••\${s.substring(s.length - 2)}';
      default:
        return s;
    }
  }

  static Map<String, FieldRuleState> evaluateFieldRules(
    Map<String, dynamic> schema,
    Map<String, dynamic> record,
    String mode,
    List<String> permissions,
  ) {
    final fields = (schema['fields'] as List?) ?? const [];
    final out = <String, FieldRuleState>{};

    for (final raw in fields) {
      final f = raw as Map<String, dynamic>;
      final name = f['name'].toString();
      final vis = (f['visibility'] as Map<String, dynamic>?) ?? const {};
      final ui = (f['ui'] as Map<String, dynamic>?) ?? const {};
      final sec = (f['security'] as Map<String, dynamic>?) ?? const {};
      final perms = (sec['permissions'] as Map<String, dynamic>?) ?? const {};

      final showList = (vis['show'] as List?)?.cast<String>() ?? const ['create', 'edit', 'table', 'detail'];
      final reqList = (vis['required'] as List?)?.cast<String>() ?? const [];
      final roList = (vis['readOnly'] as List?)?.cast<String>() ?? const [];

      var visible = ui['hidden'] != true && showList.contains(mode);
      var required = reqList.contains(mode);
      var readOnly = roList.contains(mode);
      dynamic derivedValue;
      String? customError;
      var helperText = (ui['helperText'] ?? '').toString();

      if (mode == 'table' || mode == 'detail') {
        if (!hasPermission(permissions, perms['read']?.toString())) visible = false;
      } else if (mode == 'create') {
        if (!hasPermission(permissions, perms['create']?.toString())) readOnly = true;
      } else if (mode == 'edit') {
        if (!hasPermission(permissions, perms['update']?.toString())) readOnly = true;
      }

      final rules = (f['rules'] as List?) ?? const [];
      for (final rRaw in rules) {
        final r = rRaw as Map<String, dynamic>;
        if (r['enabled'] == false) continue;
        if (!evaluateCondition(r['when'] as Map<String, dynamic>?, record)) continue;
        final actions = (r['actions'] as List?) ?? const [];
        for (final aRaw in actions) {
          final a = aRaw as Map<String, dynamic>;
          switch (a['action']?.toString()) {
            case 'show':
              visible = true;
              break;
            case 'hide':
              visible = false;
              break;
            case 'require':
              required = true;
              break;
            case 'optional':
              required = false;
              break;
            case 'readOnly':
              readOnly = true;
              break;
            case 'editable':
              readOnly = false;
              break;
            case 'setValue':
              derivedValue = a['value'];
              break;
            case 'setError':
              customError = (a['message'] ?? 'Invalid value.').toString();
              break;
            case 'setHelper':
              helperText = (a['message'] ?? '').toString();
              break;
          }
        }
      }

      out[name] = FieldRuleState(
        visible: visible,
        required: visible ? required : false,
        readOnly: readOnly,
        derivedValue: derivedValue,
        customError: visible ? customError : null,
        helperText: helperText,
      );
    }
    return out;
  }

  static RuleResult validateRecord(
    Map<String, dynamic> schema,
    Map<String, dynamic> input,
    String mode,
    List<String> permissions,
    List<Map<String, dynamic>> existing,
  ) {
    final working = Map<String, dynamic>.from(input);
    final states = evaluateFieldRules(schema, working, mode, permissions);

    states.forEach((name, st) {
      if (st.derivedValue != null) working[name] = st.derivedValue;
    });

    final fieldErrors = <String, List<String>>{};
    final fields = (schema['fields'] as List?) ?? const [];
    for (final raw in fields) {
      final f = raw as Map<String, dynamic>;
      final name = f['name'].toString();
      final label = ((f['ui'] as Map?)?['label'] ?? f['label'] ?? name).toString();
      final st = states[name]!;
      if (!st.visible || (st.readOnly && mode == 'create')) continue;

      final errs = <String>[];
      final val = working[name];
      final vRules = (f['validationRules'] as List?) ?? const [];
      final isReq = st.required || vRules.any((r) => (r as Map)['type'] == 'required');

      if (st.customError != null) {
        errs.add(st.customError!);
      } else if (isReq && isEmpty(val) && f['type'] != 'boolean') {
        errs.add('$label is required.');
      } else if (!isEmpty(val)) {
        for (final vrRaw in vRules) {
          final vr = vrRaw as Map<String, dynamic>;
          final msg = vr['message']?.toString();
          switch (vr['type']?.toString()) {
            case 'minLength':
              if (val.toString().trim().length < (toNum(vr['value']) ?? 0)) {
                errs.add(msg ?? '$label must be at least \${vr['value']} characters.');
              }
              break;
            case 'maxLength':
              if (val.toString().length > (toNum(vr['value']) ?? 99999)) {
                errs.add(msg ?? '$label must be at most \${vr['value']} characters.');
              }
              break;
            case 'min':
              final n = toNum(val);
              final m = toNum(vr['value']);
              if (n != null && m != null && n < m) errs.add(msg ?? '$label must be at least $m.');
              break;
            case 'max':
              final n = toNum(val);
              final m = toNum(vr['value']);
              if (n != null && m != null && n > m) errs.add(msg ?? '$label must be at most $m.');
              break;
            case 'pattern':
              if (!RegExp(vr['value'].toString()).hasMatch(val.toString())) {
                errs.add(msg ?? '$label does not match required format.');
              }
              break;
            case 'format':
              final fmt = vr['value']?.toString();
              if (fmt == 'uuid' && !_uuidRe.hasMatch(val.toString())) {
                errs.add(msg ?? '$label must be a valid UUID.');
              } else if (fmt == 'email' && !_emailRe.hasMatch(val.toString())) {
                errs.add(msg ?? '$label must be a valid email.');
              }
              break;
          }
        }
      }
      if (errs.isNotEmpty) fieldErrors[name] = errs;
    }

    final bizErrors = <String>[];
    final bizWarnings = <String>[];
    final pk = (schema['primaryKey'] ?? 'id').toString();
    final bizRules = (schema['businessRules'] as List?) ?? const [];

    for (final brRaw in bizRules) {
      final br = brRaw as Map<String, dynamic>;
      if (br['enabled'] == false) continue;
      if ((br['trigger'] ?? 'beforeSave') != 'beforeSave') continue;
      if (!evaluateCondition(br['when'] as Map<String, dynamic>?, working)) continue;

      if (br['type'] == 'transform' && br['field'] != null && br['transform'] != null) {
        final fn = br['field'].toString();
        working[fn] = applyTransform((working[fn] ?? '').toString(), br['transform'].toString());
        continue;
      }
      if (br['type'] == 'unique' && br['field'] != null) {
        final fn = br['field'].toString();
        final dup = existing.any((r) =>
            r[pk]?.toString() != working[pk]?.toString() &&
            (r[fn] ?? '').toString().toLowerCase() == (working[fn] ?? '').toString().toLowerCase());
        if (dup) bizErrors.add((br['message'] ?? '$fn must be unique.').toString());
        continue;
      }
      final sev = (br['severity'] ?? 'error').toString();
      final msg = (br['message'] ?? br['name'] ?? 'Rule triggered.').toString();
      if (sev == 'warning') {
        bizWarnings.add(msg);
      } else if (sev == 'error') {
        bizErrors.add(msg);
      }
    }

    return RuleResult(
      ok: fieldErrors.isEmpty && bizErrors.isEmpty,
      fieldStates: states,
      fieldErrors: fieldErrors,
      businessErrors: bizErrors,
      businessWarnings: bizWarnings,
      record: working,
    );
  }

  static List<String> checkDeleteRules(Map<String, dynamic> schema, Map<String, dynamic> record) {
    final errs = <String>[];
    final rules = (schema['businessRules'] as List?) ?? const [];
    for (final raw in rules) {
      final br = raw as Map<String, dynamic>;
      if (br['enabled'] == false || br['trigger'] != 'beforeDelete') continue;
      if (evaluateCondition(br['when'] as Map<String, dynamic>?, record)) {
        errs.add((br['message'] ?? 'Delete blocked by business rule.').toString());
      }
    }
    return errs;
  }

  static ConditionalViewResult evaluateConditionalViews(
    Map<String, dynamic> schema,
    Map<String, dynamic> record,
  ) {
    String? rowTone;
    final rowLabels = <Map<String, String>>[];
    final cells = <String, ConditionalCellStyle>{};
    final list = (schema['conditionalViews'] as List?) ?? const [];

    for (final raw in list) {
      final cv = raw as Map<String, dynamic>;
      if (cv['enabled'] == false) continue;
      if (!evaluateCondition(cv['when'] as Map<String, dynamic>?, record)) continue;

      final target = (cv['target'] ?? 'row').toString();
      final style = (cv['style'] ?? 'muted').toString();
      if (target == 'row') {
        rowTone ??= style;
        if (cv['label'] != null && cv['label'].toString().isNotEmpty) {
          rowLabels.add({'label': cv['label'].toString(), 'style': style});
        }
      } else if (target == 'cell' && cv['field'] != null) {
        cells[cv['field'].toString()] = ConditionalCellStyle(
          style: style,
          prefix: (cv['prefix'] ?? '').toString(),
          suffix: (cv['suffix'] ?? '').toString(),
          hidden: cv['display'] == 'hide',
        );
      }
    }

    return ConditionalViewResult(rowTone: rowTone, rowLabels: rowLabels, cells: cells);
  }

  static List<StatMetric> computeStatistics(
    Map<String, dynamic> schema,
    List<Map<String, dynamic>> allRows,
    int filteredTotal,
  ) {
    final stats = ((schema['presentation'] as Map?)?['statistics'] as List?) ?? const [];
    final out = <StatMetric>[];
    for (final raw in stats) {
      final s = raw as Map<String, dynamic>;
      final src = (s['source'] ?? 'pagination.total').toString();
      var value = 0;

      if (src == 'pagination.total') {
        value = filteredTotal;
      } else if (src.startsWith('count(') && src.endsWith(')')) {
        final expr = src.substring(6, src.length - 1).trim();
        final m = RegExp(r'^([a-zA-Z0-9_]+)\\s*(==|!=)\\s*(.+)\$').firstMatch(expr);
        if (m != null) {
          final field = m.group(1)!;
          final op = m.group(2) == '==' ? 'eq' : 'neq';
          final rawVal = m.group(3)!.trim();
          final parsed = rawVal == 'true' ? true : (rawVal == 'false' ? false : rawVal);
          value = allRows.where((r) => evaluateCondition({'field': field, 'op': op, 'value': parsed}, r)).length;
        }
      } else if (src.startsWith('distinct(') && src.endsWith(')')) {
        final df = src.substring(9, src.length - 1).trim();
        value = allRows.map((r) => r[df]?.toString() ?? '').where((e) => e.isNotEmpty).toSet().length;
      }

      out.add(StatMetric(
        label: (s['label'] ?? src).toString(),
        value: value,
        source: src,
        color: (s['color'] ?? 'primary').toString(),
      ));
    }
    return out;
  }

  static List<String> validateSchema(Map<String, dynamic> schema) {
    final errs = <String>[];
    for (final k in const ['entity', 'title', 'table', 'primaryKey']) {
      if (schema[k] == null || schema[k].toString().trim().isEmpty) {
        errs.add('Missing required property "\$k".');
      }
    }
    if (schema['api'] is! List || (schema['api'] as List).isEmpty) {
      errs.add('"api" must be a non-empty list.');
    }
    if (schema['fields'] is! List || (schema['fields'] as List).isEmpty) {
      errs.add('"fields" must be a non-empty list.');
    }
    return errs;
  }

  static String makeUuid() {
    final rng = Random();
    String hex(int n) => List.generate(n, (_) => rng.nextInt(16).toRadixString(16)).join();
    return '\${hex(8)}-\${hex(4)}-4\${hex(3)}-a\${hex(3)}-\${hex(12)}';
  }
}
`,
  },
  {
    path: 'lib/data/meta_api_client.dart',
    group: 'data',
    lang: 'dart',
    summary: 'Pluggable REST API client (Local REST Adapter + External HTTP API) with live RBAC and request logging',
    content: `import 'dart:convert';
import 'package:flutter/foundation.dart';
import 'package:flutter/services.dart';
import 'package:http/http.dart' as http;
import '../engine/meta_engine.dart';

class ApiLogEntry {
  ApiLogEntry({
    required this.method,
    required this.path,
    required this.operation,
    required this.status,
    required this.durationMs,
    this.detail = '',
    this.isError = false,
  });

  final String method;
  final String path;
  final String operation;
  final int status;
  final int durationMs;
  final String detail;
  final bool isError;
}

class ApiResponse {
  ApiResponse({required this.ok, required this.status, this.data, this.error});

  final bool ok;
  final int status;
  final dynamic data;
  final String? error;
}

class MetaApiClient extends ChangeNotifier {
  final Map<String, Map<String, dynamic>> schemas = {};
  final Map<String, List<Map<String, dynamic>>> records = {};
  final List<ApiLogEntry> logs = [];
  final List<String> permissions = [
    'catalog_module.operation.list',
    'catalog_module.operation.create',
    'catalog_module.operation.detail',
    'catalog_module.operation.update',
    'catalog_module.operation.delete',
    'catalog_application.operation.list',
    'catalog_application.operation.create',
    'catalog_application.operation.detail',
    'catalog_application.operation.update',
    'catalog_application.operation.delete',
    'module.read',
    'module.create',
    'module.update',
  ];

  String activeTable = 'catalog_module';
  String apiMode = 'local'; // 'local' | 'remote'
  String remoteBaseUrl = '';
  String bearerToken = '';
  int activeNavIndex = 0; // 0=Data, 1=Editor, 2=API
  bool loaded = false;

  Map<String, dynamic> get activeSchema => schemas[activeTable] ?? {};

  Future<void> initialize() async {
    if (loaded) return;
    final modRaw = await rootBundle.loadString('assets/schemas/module_meta.json');
    final appRaw = await rootBundle.loadString('assets/schemas/application_meta.json');
    schemas['catalog_module'] = jsonDecode(modRaw) as Map<String, dynamic>;
    schemas['catalog_application'] = jsonDecode(appRaw) as Map<String, dynamic>;
    _seedData();
    loaded = true;
    notifyListeners();
  }

  void _seedData() {
    records['catalog_application'] = [
      {
        'application_id': '11111111-1111-4111-8111-111111111101',
        'record_code': 'APP-0001',
        'app_code': 'IDENTITY_SUITE',
        'name': 'Keyline Identity Suite',
        'environment': 'production',
        'owner_email': 'iam-platform@acme.io',
        'description': 'Central authentication, OAuth2/OIDC clients, and RBAC directory.',
        'is_active': true,
      },
      {
        'application_id': '11111111-1111-4111-8111-111111111102',
        'record_code': 'APP-0002',
        'app_code': 'CAMPUS_ERP',
        'name': 'CampusGrid Education ERP',
        'environment': 'production',
        'owner_email': 'edu-eng@acme.io',
        'description': 'Multi-tenant school SaaS platform.',
        'is_active': true,
      },
      {
        'application_id': '11111111-1111-4111-8111-111111111103',
        'record_code': 'APP-0003',
        'app_code': 'REVENUE_HUB',
        'name': 'LedgerFlow Billing Hub',
        'environment': 'staging',
        'owner_email': 'billing@acme.io',
        'description': 'Subscription billing, invoices, and usage metering.',
        'is_active': true,
      },
    ];

    records['catalog_module'] = [
      {
        'module_id': '22222222-2222-4222-8222-222222222201',
        'record_code': 'MOD-0001',
        'application_id': '11111111-1111-4111-8111-111111111101',
        'module_code': 'AUTH_TENANT',
        'name': 'Tenant Directory',
        'description': 'Provision isolated tenants, domains, and lifecycle state.',
        'category': 'Core',
        'is_core': true,
        'is_active': true,
        'sort_order': 1,
      },
      {
        'module_id': '22222222-2222-4222-8222-222222222202',
        'record_code': 'MOD-0002',
        'application_id': '11111111-1111-4111-8111-111111111101',
        'module_code': 'OAUTH_CLIENTS',
        'name': 'OAuth Clients & Keys',
        'description': 'Manage web, native, and API OAuth clients and signing keys.',
        'category': 'Security',
        'is_core': true,
        'is_active': true,
        'sort_order': 2,
      },
      {
        'module_id': '22222222-2222-4222-8222-222222222203',
        'record_code': 'MOD-0003',
        'application_id': '11111111-1111-4111-8111-111111111103',
        'module_code': 'SUB_BILLING',
        'name': 'Subscription Billing',
        'description': 'Recurring plans, seat invoices, and prorations.',
        'category': 'Billing',
        'is_core': false,
        'is_active': true,
        'sort_order': 12,
      },
      {
        'module_id': '22222222-2222-4222-8222-222222222204',
        'record_code': 'MOD-0004',
        'application_id': '11111111-1111-4111-8111-111111111102',
        'module_code': 'WEBHOOK_SYNC',
        'name': 'Webhook Dispatcher',
        'description': 'Outbound signed event deliveries with retry queues.',
        'category': 'Integrations',
        'is_core': false,
        'is_active': false,
        'sort_order': 40,
      },
    ];
  }

  void setActiveTable(String table) {
    if (schemas.containsKey(table)) {
      activeTable = table;
      activeNavIndex = 0;
      notifyListeners();
    }
  }

  void setNavIndex(int idx) {
    activeNavIndex = idx;
    notifyListeners();
  }

  void setConnection({String? mode, String? baseUrl, String? token}) {
    if (mode != null) apiMode = mode;
    if (baseUrl != null) remoteBaseUrl = baseUrl.trim();
    if (token != null) bearerToken = token.trim();
    notifyListeners();
  }

  void togglePermission(String perm, bool enabled) {
    if (enabled && !permissions.contains(perm)) permissions.add(perm);
    if (!enabled) permissions.remove(perm);
    notifyListeners();
  }

  String? applySchema(Map<String, dynamic> schema) {
    final errs = MetaEngine.validateSchema(schema);
    if (errs.isNotEmpty) return errs.first;
    final table = schema['table'].toString();
    schemas[table] = schema;
    records.putIfAbsent(table, () => []);
    activeTable = table;
    notifyListeners();
    return null;
  }

  Map<String, Map<String, String>> buildLookupMaps(Map<String, dynamic> schema) {
    final maps = <String, Map<String, String>>{};
    final fields = (schema['fields'] as List?) ?? const [];
    for (final raw in fields) {
      final f = raw as Map<String, dynamic>;
      if (f['widget'] != 'reference') continue;
      final ref = f['reference'] as Map<String, dynamic>?;
      final lookup = ref?['lookup'] as Map<String, dynamic>?;
      final tbl = ref?['table']?.toString();
      if (tbl == null || lookup == null) continue;
      final vf = (lookup['valueField'] ?? 'id').toString();
      final df = (lookup['displayField'] ?? 'name').toString();
      final map = <String, String>{};
      for (final row in records[tbl] ?? const []) {
        map[row[vf].toString()] = (row[df] ?? row[vf]).toString();
      }
      maps[f['name'].toString()] = map;
    }
    return maps;
  }

  Future<ApiResponse> execute(
    Map<String, dynamic> schema,
    String operation, {
    String? id,
    Map<String, dynamic>? body,
  }) async {
    final sw = Stopwatch()..start();
    final op = MetaEngine.getApiOp(schema, operation);
    if (op == null || op['enabled'] == false) {
      return ApiResponse(ok: false, status: 400, error: 'Operation "$operation" unavailable.');
    }

    final perm = op['permission']?.toString();
    final path = MetaEngine.resolveApiPath(schema, operation, id: id);
    final method = (op['method'] ?? 'GET').toString().toUpperCase();

    if (!MetaEngine.hasPermission(permissions, perm)) {
      logs.insert(0, ApiLogEntry(
        method: method,
        path: path,
        operation: operation,
        status: 403,
        durationMs: sw.elapsedMilliseconds,
        detail: 'Missing permission: $perm',
        isError: true,
      ));
      notifyListeners();
      return ApiResponse(ok: false, status: 403, error: 'Permission denied: $perm');
    }

    if (apiMode == 'remote' && remoteBaseUrl.isNotEmpty) {
      try {
        final uri = Uri.parse('\${remoteBaseUrl.replaceAll(RegExp(r'/+\$'), '')}$path');
        final headers = <String, String>{'Accept': 'application/json', 'Content-Type': 'application/json'};
        if (bearerToken.isNotEmpty) headers['Authorization'] = 'Bearer $bearerToken';
        late http.Response res;
        if (method == 'POST') {
          res = await http.post(uri, headers: headers, body: jsonEncode(body ?? {}));
        } else if (method == 'PUT') {
          res = await http.put(uri, headers: headers, body: jsonEncode(body ?? {}));
        } else if (method == 'DELETE') {
          res = await http.delete(uri, headers: headers);
        } else {
          res = await http.get(uri, headers: headers);
        }
        logs.insert(0, ApiLogEntry(
          method: method,
          path: uri.toString(),
          operation: operation,
          status: res.statusCode,
          durationMs: sw.elapsedMilliseconds,
          detail: 'remote',
          isError: res.statusCode >= 400,
        ));
        notifyListeners();
        return ApiResponse(
          ok: res.statusCode >= 200 && res.statusCode < 300,
          status: res.statusCode,
          data: res.body.isNotEmpty ? jsonDecode(res.body) : null,
          error: res.statusCode >= 400 ? 'HTTP \${res.statusCode}' : null,
        );
      } catch (e) {
        logs.insert(0, ApiLogEntry(
          method: method,
          path: path,
          operation: operation,
          status: 0,
          durationMs: sw.elapsedMilliseconds,
          detail: e.toString(),
          isError: true,
        ));
        notifyListeners();
        return ApiResponse(ok: false, status: 0, error: e.toString());
      }
    }

    final table = schema['table'].toString();
    final pk = (schema['primaryKey'] ?? 'id').toString();
    final rows = records.putIfAbsent(table, () => []);

    if (operation == 'create') {
      final check = MetaEngine.validateRecord(schema, body ?? {}, 'create', permissions, rows);
      if (!check.ok) {
        final msg = check.businessErrors.isNotEmpty
            ? check.businessErrors.first
            : 'Validation failed.';
        logs.insert(0, ApiLogEntry(method: method, path: path, operation: operation, status: 422, durationMs: sw.elapsedMilliseconds, detail: msg, isError: true));
        notifyListeners();
        return ApiResponse(ok: false, status: 422, error: msg);
      }
      final created = Map<String, dynamic>.from(check.record);
      created[pk] ??= MetaEngine.makeUuid();
      created['record_code'] ??= '\${table == 'catalog_module' ? 'MOD' : 'APP'}-\${(rows.length + 1).toString().padLeft(4, '0')}';
      rows.insert(0, created);
      logs.insert(0, ApiLogEntry(method: method, path: path, operation: operation, status: 201, durationMs: sw.elapsedMilliseconds, detail: 'local'));
      notifyListeners();
      return ApiResponse(ok: true, status: 201, data: created);
    }

    if (operation == 'update') {
      final idx = rows.indexWhere((r) => r[pk]?.toString() == id);
      if (idx == -1) return ApiResponse(ok: false, status: 404, error: 'Record not found.');
      final merged = {...rows[idx], ...(body ?? {})};
      final check = MetaEngine.validateRecord(schema, merged, 'edit', permissions, rows);
      if (!check.ok) {
        final msg = check.businessErrors.isNotEmpty ? check.businessErrors.first : 'Validation failed.';
        logs.insert(0, ApiLogEntry(method: method, path: path, operation: operation, status: 422, durationMs: sw.elapsedMilliseconds, detail: msg, isError: true));
        notifyListeners();
        return ApiResponse(ok: false, status: 422, error: msg);
      }
      rows[idx] = check.record;
      logs.insert(0, ApiLogEntry(method: method, path: path, operation: operation, status: 200, durationMs: sw.elapsedMilliseconds, detail: 'local'));
      notifyListeners();
      return ApiResponse(ok: true, status: 200, data: check.record);
    }

    if (operation == 'delete') {
      final idx = rows.indexWhere((r) => r[pk]?.toString() == id);
      if (idx == -1) return ApiResponse(ok: false, status: 404, error: 'Record not found.');
      final delErrs = MetaEngine.checkDeleteRules(schema, rows[idx]);
      if (delErrs.isNotEmpty) {
        logs.insert(0, ApiLogEntry(method: method, path: path, operation: operation, status: 409, durationMs: sw.elapsedMilliseconds, detail: delErrs.first, isError: true));
        notifyListeners();
        return ApiResponse(ok: false, status: 409, error: delErrs.first);
      }
      rows.removeAt(idx);
      logs.insert(0, ApiLogEntry(method: method, path: path, operation: operation, status: 200, durationMs: sw.elapsedMilliseconds, detail: 'local'));
      notifyListeners();
      return ApiResponse(ok: true, status: 200);
    }

    logs.insert(0, ApiLogEntry(method: method, path: path, operation: operation, status: 200, durationMs: sw.elapsedMilliseconds, detail: 'local'));
    return ApiResponse(ok: true, status: 200, data: List<Map<String, dynamic>>.from(rows));
  }

  void clearLogs() {
    logs.clear();
    notifyListeners();
  }
}
`,
  },
  {
    path: 'lib/widgets/adaptive_meta_shell.dart',
    group: 'widgets',
    lang: 'dart',
    summary: 'Responsive shell switching between desktop NavigationRail/Sidebar (Web, Windows) and mobile Bottom NavigationBar (Android, iOS)',
    content: `import 'package:flutter/material.dart';
import '../data/meta_api_client.dart';
import '../theme/meta_theme.dart';

class AdaptiveMetaShell extends StatelessWidget {
  const AdaptiveMetaShell({
    super.key,
    required this.client,
    required this.child,
    this.onSignOut,
  });

  final MetaApiClient client;
  final Widget child;
  final VoidCallback? onSignOut;

  @override
  Widget build(BuildContext context) {
    final isWide = MediaQuery.sizeOf(context).width >= 880;
    final title = client.activeNavIndex == 1
        ? 'Metadata Editor'
        : (client.activeNavIndex == 2
            ? 'API & Permissions'
            : (client.activeSchema['title'] ?? 'Module').toString());

    if (isWide) {
      return Scaffold(
        body: Row(
          children: [
            Container(
              width: 240,
              decoration: const BoxDecoration(
                color: MetaColors.surface,
                border: Border(right: BorderSide(color: MetaColors.border)),
              ),
              child: _SidebarContent(client: client),
            ),
            Expanded(
              child: Column(
                children: [
                  Container(
                    height: 54,
                    padding: const EdgeInsets.symmetric(horizontal: 20),
                    decoration: const BoxDecoration(
                      color: MetaColors.surface,
                      border: Border(bottom: BorderSide(color: MetaColors.border)),
                    ),
                    child: Row(
                      children: [
                        Text('MetaStudio / ', style: const TextStyle(color: MetaColors.inkMuted, fontSize: 13)),
                        Text(title, style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 13)),
                        const Spacer(),
                        Text(
                          client.apiMode == 'remote' ? 'Remote API' : 'Local REST',
                          style: const TextStyle(color: MetaColors.inkMuted, fontSize: 12),
                        ),
                        if (onSignOut != null) ...[
                          const SizedBox(width: 10),
                          IconButton(
                            tooltip: 'Sign Out',
                            icon: const Icon(Icons.logout_rounded, size: 18),
                            onPressed: onSignOut,
                          ),
                        ],
                      ],
                    ),
                  ),
                  Expanded(child: child),
                ],
              ),
            ),
          ],
        ),
      );
    }

    return Scaffold(
      appBar: AppBar(
        title: Text(title, style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w700)),
        actions: [
          if (onSignOut != null)
            IconButton(
              tooltip: 'Sign Out',
              icon: const Icon(Icons.logout_rounded, size: 19),
              onPressed: onSignOut,
            ),
        ],
        bottom: const PreferredSize(
          preferredSize: Size.fromHeight(1),
          child: Divider(height: 1),
        ),
      ),
      drawer: Drawer(
        backgroundColor: MetaColors.surface,
        child: SafeArea(child: _SidebarContent(client: client, closeDrawer: true)),
      ),
      body: child,
      bottomNavigationBar: NavigationBar(
        backgroundColor: MetaColors.surface,
        selectedIndex: client.activeNavIndex,
        onDestinationSelected: client.setNavIndex,
        destinations: const [
          NavigationDestination(icon: Icon(Icons.table_rows_outlined), label: 'Data'),
          NavigationDestination(icon: Icon(Icons.code_outlined), label: 'Editor'),
          NavigationDestination(icon: Icon(Icons.terminal_outlined), label: 'API'),
        ],
      ),
    );
  }
}

class _SidebarContent extends StatelessWidget {
  const _SidebarContent({required this.client, this.closeDrawer = false});
  final MetaApiClient client;
  final bool closeDrawer;

  @override
  Widget build(BuildContext context) {
    return ListView(
      padding: const EdgeInsets.all(12),
      children: [
        const Padding(
          padding: EdgeInsets.symmetric(horizontal: 8, vertical: 10),
          child: Row(
            children: [
              Icon(Icons.layers, color: MetaColors.accent, size: 22),
              SizedBox(width: 8),
              Text('MetaStudio', style: TextStyle(fontWeight: FontWeight.w700, fontSize: 16)),
            ],
          ),
        ),
        const Divider(),
        const Padding(
          padding: EdgeInsets.fromLTRB(8, 12, 8, 6),
          child: Text('Metadata Entities', style: TextStyle(fontSize: 11, fontWeight: FontWeight.w600, color: MetaColors.inkMuted)),
        ),
        ...client.schemas.entries.map((e) {
          final selected = client.activeNavIndex == 0 && client.activeTable == e.key;
          return ListTile(
            dense: true,
            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(6)),
            selected: selected,
            selectedTileColor: MetaColors.accentSoft,
            leading: Icon(e.key == 'catalog_application' ? Icons.apps_outlined : Icons.storage_outlined, size: 18),
            title: Text((e.value['title'] ?? e.key).toString(), style: const TextStyle(fontSize: 13)),
            trailing: Text('\${(client.records[e.key] ?? const []).length}', style: const TextStyle(fontSize: 11, color: MetaColors.inkMuted)),
            onTap: () {
              client.setActiveTable(e.key);
              if (closeDrawer) Navigator.pop(context);
            },
          );
        }),
        const Padding(
          padding: EdgeInsets.fromLTRB(8, 16, 8, 6),
          child: Text('Engine Tools', style: TextStyle(fontSize: 11, fontWeight: FontWeight.w600, color: MetaColors.inkMuted)),
        ),
        ListTile(
          dense: true,
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(6)),
          selected: client.activeNavIndex == 1,
          selectedTileColor: MetaColors.accentSoft,
          leading: const Icon(Icons.code_outlined, size: 18),
          title: const Text('Metadata Editor', style: TextStyle(fontSize: 13)),
          onTap: () {
            client.setNavIndex(1);
            if (closeDrawer) Navigator.pop(context);
          },
        ),
        ListTile(
          dense: true,
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(6)),
          selected: client.activeNavIndex == 2,
          selectedTileColor: MetaColors.accentSoft,
          leading: const Icon(Icons.terminal_outlined, size: 18),
          title: const Text('API & Permissions', style: TextStyle(fontSize: 13)),
          onTap: () {
            client.setNavIndex(2);
            if (closeDrawer) Navigator.pop(context);
          },
        ),
      ],
    );
  }
}
`,
  },
  {
    path: 'lib/widgets/meta_form_dialog.dart',
    group: 'widgets',
    lang: 'dart',
    summary: 'Generic metadata-driven Create/Edit form dialog with live field rules and business rule feedback',
    content: `import 'package:flutter/material.dart';
import '../data/meta_api_client.dart';
import '../engine/meta_engine.dart';
import '../theme/meta_theme.dart';

class MetaFormDialog extends StatefulWidget {
  const MetaFormDialog({
    super.key,
    required this.client,
    required this.schema,
    required this.mode,
    this.existing,
  });

  final MetaApiClient client;
  final Map<String, dynamic> schema;
  final String mode;
  final Map<String, dynamic>? existing;

  @override
  State<MetaFormDialog> createState() => _MetaFormDialogState();
}

class _MetaFormDialogState extends State<MetaFormDialog> {
  late Map<String, dynamic> _draft;
  bool _showErrors = false;
  bool _saving = false;

  @override
  void initState() {
    super.initState();
    _draft = {};
    if (widget.mode == 'edit' && widget.existing != null) {
      _draft = Map<String, dynamic>.from(widget.existing!);
    } else {
      for (final raw in (widget.schema['fields'] as List? ?? const [])) {
        final f = raw as Map<String, dynamic>;
        final name = f['name'].toString();
        _draft[name] = f['default'] ?? (f['type'] == 'boolean' ? false : '');
      }
    }
  }

  Future<void> _submit() async {
    setState(() => _showErrors = true);
    final tbl = widget.schema['table'].toString();
    final check = MetaEngine.validateRecord(
      widget.schema,
      _draft,
      widget.mode,
      widget.client.permissions,
      widget.client.records[tbl] ?? const [],
    );
    if (!check.ok) return;

    setState(() => _saving = true);
    final pk = (widget.schema['primaryKey'] ?? 'id').toString();
    final res = await widget.client.execute(
      widget.schema,
      widget.mode == 'create' ? 'create' : 'update',
      id: widget.existing?[pk]?.toString(),
      body: check.record,
    );
    if (!mounted) return;
    setState(() => _saving = false);
    if (res.ok) {
      Navigator.pop(context, true);
    } else {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(res.error ?? 'Save failed.')),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    final tbl = widget.schema['table'].toString();
    final eval = MetaEngine.validateRecord(
      widget.schema,
      _draft,
      widget.mode,
      widget.client.permissions,
      widget.client.records[tbl] ?? const [],
    );
    final lookupMaps = widget.client.buildLookupMaps(widget.schema);
    final fields = (widget.schema['fields'] as List? ?? const []).cast<Map<String, dynamic>>();

    return AlertDialog(
      title: Text('\${widget.mode == 'create' ? 'Create' : 'Edit'} \${widget.schema['title']}'),
      content: SizedBox(
        width: 540,
        child: SingleChildScrollView(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            mainAxisSize: MainAxisSize.min,
            children: [
              if (_showErrors && eval.businessErrors.isNotEmpty)
                Container(
                  margin: const EdgeInsets.only(bottom: 12),
                  padding: const EdgeInsets.all(10),
                  decoration: BoxDecoration(
                    color: MetaColors.dangerSoft,
                    borderRadius: BorderRadius.circular(6),
                    border: Border.all(color: MetaColors.danger.withValues(alpha: 0.3)),
                  ),
                  child: Text(eval.businessErrors.join('\\n'), style: const TextStyle(color: MetaColors.danger, fontSize: 12.5)),
                ),
              if (eval.businessWarnings.isNotEmpty)
                Container(
                  margin: const EdgeInsets.only(bottom: 12),
                  padding: const EdgeInsets.all(10),
                  decoration: BoxDecoration(
                    color: MetaColors.warnSoft,
                    borderRadius: BorderRadius.circular(6),
                    border: Border.all(color: MetaColors.warn.withValues(alpha: 0.3)),
                  ),
                  child: Text(eval.businessWarnings.join('\\n'), style: const TextStyle(color: MetaColors.warn, fontSize: 12.5)),
                ),
              ...fields.where((f) => eval.fieldStates[f['name']]?.visible == true).map((f) {
                final name = f['name'].toString();
                final st = eval.fieldStates[name]!;
                final label = ((f['ui'] as Map?)?['label'] ?? f['label'] ?? name).toString() + (st.required ? ' *' : '');
                final errText = (_showErrors && eval.fieldErrors[name]?.isNotEmpty == true)
                    ? eval.fieldErrors[name]!.first
                    : null;
                final widgetType = (f['widget'] ?? 'text').toString();

                if (widgetType == 'switch' || f['type'] == 'boolean') {
                  final checked = (st.derivedValue ?? _draft[name]) == true;
                  return SwitchListTile(
                    contentPadding: EdgeInsets.zero,
                    title: Text(label, style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w600)),
                    subtitle: st.helperText.isNotEmpty ? Text(st.helperText, style: const TextStyle(fontSize: 11.5)) : null,
                    value: checked,
                    onChanged: st.readOnly ? null : (v) => setState(() => _draft[name] = v),
                  );
                }

                if (widgetType == 'select') {
                  final opts = (f['options'] as List? ?? const []).cast<Map<String, dynamic>>();
                  final cur = _draft[name]?.toString();
                  return Padding(
                    padding: const EdgeInsets.only(bottom: 12),
                    child: DropdownButtonFormField<String>(
                      initialValue: opts.any((o) => o['value'].toString() == cur) ? cur : null,
                      decoration: InputDecoration(labelText: label, errorText: errText, helperText: st.helperText.isNotEmpty ? st.helperText : null),
                      items: opts.map((o) => DropdownMenuItem(value: o['value'].toString(), child: Text((o['label'] ?? o['value']).toString()))).toList(),
                      onChanged: st.readOnly ? null : (v) => setState(() => _draft[name] = v ?? ''),
                    ),
                  );
                }

                if (widgetType == 'reference') {
                  final opts = lookupMaps[name] ?? const {};
                  final cur = _draft[name]?.toString();
                  return Padding(
                    padding: const EdgeInsets.only(bottom: 12),
                    child: DropdownButtonFormField<String>(
                      initialValue: opts.containsKey(cur) ? cur : null,
                      decoration: InputDecoration(labelText: label, errorText: errText, helperText: st.helperText.isNotEmpty ? st.helperText : null),
                      items: opts.entries.map((e) => DropdownMenuItem(value: e.key, child: Text(e.value))).toList(),
                      onChanged: st.readOnly ? null : (v) => setState(() => _draft[name] = v ?? ''),
                    ),
                  );
                }

                return Padding(
                  padding: const EdgeInsets.only(bottom: 12),
                  child: TextFormField(
                    initialValue: (_draft[name] ?? '').toString(),
                    readOnly: st.readOnly,
                    maxLines: widgetType == 'textarea' ? 3 : 1,
                    keyboardType: (widgetType == 'number' || f['type'] == 'integer') ? TextInputType.number : TextInputType.text,
                    decoration: InputDecoration(labelText: label, errorText: errText, helperText: st.helperText.isNotEmpty ? st.helperText : null),
                    onChanged: (v) {
                      setState(() {
                        _draft[name] = (f['type'] == 'integer' || f['type'] == 'number') ? (num.tryParse(v) ?? '') : v;
                      });
                    },
                  ),
                );
              }),
            ],
          ),
        ),
      ),
      actions: [
        TextButton(onPressed: () => Navigator.pop(context), child: const Text('Cancel')),
        FilledButton(
          onPressed: _saving ? null : _submit,
          child: Text(widget.mode == 'create' ? 'Create Record' : 'Save Changes'),
        ),
      ],
    );
  }
}
`,
  },
  {
    path: 'lib/screens/module_data_screen.dart',
    group: 'screens',
    lang: 'dart',
    summary: 'Metadata-driven CRUD list view (Table on desktop / Cards on mobile) with search, dynamic filters, stats, and conditional row styling',
    content: `import 'package:flutter/material.dart';
import '../data/meta_api_client.dart';
import '../engine/meta_engine.dart';
import '../theme/meta_theme.dart';
import '../widgets/meta_form_dialog.dart';

class ModuleDataScreen extends StatefulWidget {
  const ModuleDataScreen({super.key, required this.client});
  final MetaApiClient client;

  @override
  State<ModuleDataScreen> createState() => _ModuleDataScreenState();
}

class _ModuleDataScreenState extends State<ModuleDataScreen> {
  String _search = '';
  bool _cardsMode = false;
  final Map<String, String> _filters = {};

  @override
  Widget build(BuildContext context) {
    final schema = widget.client.activeSchema;
    if (schema.isEmpty) return const Center(child: CircularProgressIndicator());

    final table = schema['table'].toString();
    final pk = (schema['primaryKey'] ?? 'id').toString();
    final allRows = widget.client.records[table] ?? const [];
    final lookupMaps = widget.client.buildLookupMaps(schema);
    final quickFields = ((schema['search'] as Map?)?['quickSearch'] as List?)?.cast<String>() ?? const [];
    final filterDefs = ((schema['search'] as Map?)?['filters'] as List?)?.cast<Map<String, dynamic>>() ?? const [];

    final filtered = allRows.where((row) {
      if (_search.trim().isNotEmpty) {
        final q = _search.trim().toLowerCase();
        final hit = quickFields.any((f) {
          final v = (row[f] ?? '').toString().toLowerCase();
          final lv = (lookupMaps[f]?[row[f]?.toString()] ?? '').toLowerCase();
          return v.contains(q) || lv.contains(q);
        });
        if (!hit) return false;
      }
      for (final fd in filterDefs) {
        final key = fd['field'].toString();
        final fv = _filters[key];
        if (fv != null && fv.isNotEmpty) {
          if (!MetaEngine.evaluateCondition({'field': key, 'op': 'eq', 'value': fv}, row)) return false;
        }
      }
      return true;
    }).toList();

    final stats = MetaEngine.computeStatistics(schema, allRows, filtered.length);
    final tableStates = MetaEngine.evaluateFieldRules(schema, const {}, 'table', widget.client.permissions);
    final cols = ((schema['fields'] as List?) ?? const [])
        .cast<Map<String, dynamic>>()
        .where((f) => tableStates[f['name']]?.visible == true)
        .toList();
    final isMobile = MediaQuery.sizeOf(context).width < 760;
    final showCards = _cardsMode || isMobile;

    return ListView(
      padding: const EdgeInsets.all(20),
      children: [
        Wrap(
          alignment: WrapAlignment.spaceBetween,
          crossAxisAlignment: WrapCrossAlignment.center,
          runSpacing: 12,
          children: [
            Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text((schema['title'] ?? 'Module').toString(), style: const TextStyle(fontSize: 22, fontWeight: FontWeight.w700)),
                Text((schema['description'] ?? '').toString(), style: const TextStyle(fontSize: 12.5, color: MetaColors.inkMuted)),
              ],
            ),
            FilledButton.icon(
              onPressed: () => showDialog(
                context: context,
                builder: (_) => MetaFormDialog(client: widget.client, schema: schema, mode: 'create'),
              ),
              icon: const Icon(Icons.add, size: 18),
              label: Text('New \${schema['title']}'),
            ),
          ],
        ),
        const SizedBox(height: 16),
        Wrap(
          spacing: 12,
          runSpacing: 12,
          children: stats.map((st) => SizedBox(
            width: isMobile ? (MediaQuery.sizeOf(context).width - 52) / 2 : 190,
            child: Card(
              child: Padding(
                padding: const EdgeInsets.all(14),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(st.label, style: const TextStyle(fontSize: 12, color: MetaColors.inkMuted)),
                    const SizedBox(height: 4),
                    Text('\${st.value}', style: TextStyle(fontSize: 24, fontWeight: FontWeight.w700, color: MetaColors.toneColor(st.color))),
                    Text(st.source, style: const TextStyle(fontSize: 10.5, color: MetaColors.inkMuted), overflow: TextOverflow.ellipsis),
                  ],
                ),
              ),
            ),
          )).toList(),
        ),
        const SizedBox(height: 16),
        Card(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Padding(
                padding: const EdgeInsets.all(12),
                child: Wrap(
                  spacing: 8,
                  runSpacing: 8,
                  crossAxisAlignment: WrapCrossAlignment.center,
                  children: [
                    SizedBox(
                      width: isMobile ? double.infinity : 260,
                      child: TextField(
                        decoration: InputDecoration(
                          prefixIcon: const Icon(Icons.search, size: 18),
                          hintText: 'Search \${schema['title']}...',
                        ),
                        onChanged: (v) => setState(() => _search = v),
                      ),
                    ),
                    ...filterDefs.map((fd) {
                      final key = fd['field'].toString();
                      final isRef = fd['widget'] == 'reference';
                      final items = isRef
                          ? (lookupMaps[key] ?? const {}).entries.map((e) => DropdownMenuItem(value: e.key, child: Text(e.value))).toList()
                          : ((fd['options'] as List?) ?? const []).map((o) {
                              final m = o as Map<String, dynamic>;
                              return DropdownMenuItem(value: m['value'].toString(), child: Text((m['label'] ?? m['value']).toString()));
                            }).toList();
                      return SizedBox(
                        width: isMobile ? double.infinity : 155,
                        child: DropdownButtonFormField<String>(
                          initialValue: _filters[key]?.isNotEmpty == true ? _filters[key] : null,
                          decoration: InputDecoration(labelText: (fd['label'] ?? key).toString()),
                          items: [const DropdownMenuItem(value: '', child: Text('All')), ...items],
                          onChanged: (v) => setState(() => _filters[key] = v ?? ''),
                        ),
                      );
                    }),
                    if (!isMobile)
                      SegmentedButton<bool>(
                        segments: const [
                          ButtonSegment(value: false, label: Text('Table')),
                          ButtonSegment(value: true, label: Text('Cards')),
                        ],
                        selected: {_cardsMode},
                        onSelectionChanged: (s) => setState(() => _cardsMode = s.first),
                      ),
                  ],
                ),
              ),
              const Divider(height: 1),
              if (showCards)
                Padding(
                  padding: const EdgeInsets.all(12),
                  child: Wrap(
                    spacing: 12,
                    runSpacing: 12,
                    children: filtered.map((row) {
                      final cond = MetaEngine.evaluateConditionalViews(schema, row);
                      return Container(
                        width: isMobile ? double.infinity : 300,
                        padding: const EdgeInsets.all(14),
                        decoration: BoxDecoration(
                          color: MetaColors.rowTint(cond.rowTone),
                          borderRadius: BorderRadius.circular(8),
                          border: Border.all(color: MetaColors.border),
                        ),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text((row['name'] ?? row['record_code'] ?? '').toString(), style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 15)),
                            const SizedBox(height: 4),
                            Text((row['description'] ?? '').toString(), style: const TextStyle(fontSize: 12.5, color: MetaColors.inkSecondary)),
                            const SizedBox(height: 8),
                            Row(
                              mainAxisAlignment: MainAxisAlignment.end,
                              children: [
                                TextButton(
                                  onPressed: () => showDialog(
                                    context: context,
                                    builder: (_) => MetaFormDialog(client: widget.client, schema: schema, mode: 'edit', existing: row),
                                  ),
                                  child: const Text('Edit'),
                                ),
                                TextButton(
                                  onPressed: () async {
                                    final res = await widget.client.execute(schema, 'delete', id: row[pk]?.toString());
                                    if (!context.mounted) return;
                                    if (!res.ok) {
                                      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(res.error ?? 'Delete blocked.')));
                                    }
                                  },
                                  child: const Text('Delete', style: TextStyle(color: MetaColors.danger)),
                                ),
                              ],
                            ),
                          ],
                        ),
                      );
                    }).toList(),
                  ),
                )
              else
                SingleChildScrollView(
                  scrollDirection: Axis.horizontal,
                  child: DataTable(
                    columns: [
                      ...cols.map((f) => DataColumn(label: Text(((f['ui'] as Map?)?['label'] ?? f['label'] ?? f['name']).toString()))),
                      const DataColumn(label: Text('Actions')),
                    ],
                    rows: filtered.map((row) {
                      final cond = MetaEngine.evaluateConditionalViews(schema, row);
                      return DataRow(
                        color: WidgetStateProperty.all(MetaColors.rowTint(cond.rowTone)),
                        cells: [
                          ...cols.map((f) {
                            final fn = f['name'].toString();
                            final cellCond = cond.cells[fn];
                            final val = lookupMaps[fn]?[row[fn]?.toString()] ??
                                MetaEngine.applyMasking(row[fn], (f['security'] as Map?)?['masking'] as Map<String, dynamic>?);
                            final text = '\${cellCond?.prefix ?? ''}$val\${cellCond?.suffix ?? ''}';
                            return DataCell(Text(
                              text,
                              style: TextStyle(
                                fontSize: 12.5,
                                color: cellCond != null ? MetaColors.toneColor(cellCond.style) : MetaColors.ink,
                                fontWeight: cellCond != null ? FontWeight.w600 : FontWeight.w400,
                              ),
                            ));
                          }),
                          DataCell(Row(
                            children: [
                              TextButton(
                                onPressed: () => showDialog(
                                  context: context,
                                  builder: (_) => MetaFormDialog(client: widget.client, schema: schema, mode: 'edit', existing: row),
                                ),
                                child: const Text('Edit'),
                              ),
                              TextButton(
                                onPressed: () async {
                                  final res = await widget.client.execute(schema, 'delete', id: row[pk]?.toString());
                                  if (!context.mounted) return;
                                  if (!res.ok) {
                                    ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(res.error ?? 'Delete blocked.')));
                                  }
                                },
                                child: const Text('Delete', style: TextStyle(color: MetaColors.danger)),
                              ),
                            ],
                          )),
                        ],
                      );
                    }).toList(),
                  ),
                ),
            ],
          ),
        ),
      ],
    );
  }
}
`,
  },
  {
    path: 'lib/screens/metadata_editor_screen.dart',
    group: 'screens',
    lang: 'dart',
    summary: 'Raw JSON & visual metadata schema editor with live validation and hot-reload apply',
    content: `import 'dart:convert';
import 'package:flutter/material.dart';
import '../data/meta_api_client.dart';
import '../theme/meta_theme.dart';

class MetadataEditorScreen extends StatefulWidget {
  const MetadataEditorScreen({super.key, required this.client});
  final MetaApiClient client;

  @override
  State<MetadataEditorScreen> createState() => _MetadataEditorScreenState();
}

class _MetadataEditorScreenState extends State<MetadataEditorScreen> {
  late TextEditingController _jsonCtrl;
  String? _error;

  @override
  void initState() {
    super.initState();
    _jsonCtrl = TextEditingController(
      text: const JsonEncoder.withIndent('  ').convert(widget.client.activeSchema),
    );
  }

  @override
  void dispose() {
    _jsonCtrl.dispose();
    super.dispose();
  }

  void _apply() {
    try {
      final parsed = jsonDecode(_jsonCtrl.text) as Map<String, dynamic>;
      final err = widget.client.applySchema(parsed);
      setState(() => _error = err);
      if (err == null && mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Applied schema for \${parsed['title']}')),
        );
      }
    } catch (e) {
      setState(() => _error = 'Invalid JSON: $e');
    }
  }

  @override
  Widget build(BuildContext context) {
    return ListView(
      padding: const EdgeInsets.all(20),
      children: [
        Wrap(
          alignment: WrapAlignment.spaceBetween,
          crossAxisAlignment: WrapCrossAlignment.center,
          runSpacing: 12,
          children: [
            const Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text('Metadata Editor', style: TextStyle(fontSize: 22, fontWeight: FontWeight.w700)),
                Text('Edit fields, validation rules, business rules, and conditional views in JSON.', style: TextStyle(fontSize: 12.5, color: MetaColors.inkMuted)),
              ],
            ),
            FilledButton(onPressed: _apply, child: const Text('Apply Schema')),
          ],
        ),
        const SizedBox(height: 16),
        if (_error != null)
          Container(
            margin: const EdgeInsets.only(bottom: 12),
            padding: const EdgeInsets.all(10),
            decoration: BoxDecoration(
              color: MetaColors.dangerSoft,
              borderRadius: BorderRadius.circular(6),
            ),
            child: Text(_error!, style: const TextStyle(color: MetaColors.danger, fontSize: 12.5)),
          ),
        Container(
          decoration: BoxDecoration(
            color: MetaColors.codeBg,
            borderRadius: BorderRadius.circular(8),
          ),
          padding: const EdgeInsets.all(12),
          child: TextField(
            controller: _jsonCtrl,
            maxLines: 26,
            style: const TextStyle(color: MetaColors.codeInk, fontFamily: 'monospace', fontSize: 12),
            decoration: const InputDecoration(
              border: InputBorder.none,
              enabledBorder: InputBorder.none,
              focusedBorder: InputBorder.none,
              fillColor: MetaColors.codeBg,
              filled: true,
            ),
          ),
        ),
      ],
    );
  }
}
`,
  },
  {
    path: 'lib/screens/api_inspector_screen.dart',
    group: 'screens',
    lang: 'dart',
    summary: 'API connection mode switcher, RBAC permission toggles, and live request log inspector',
    content: `import 'package:flutter/material.dart';
import '../data/meta_api_client.dart';
import '../theme/meta_theme.dart';

class ApiInspectorScreen extends StatefulWidget {
  const ApiInspectorScreen({super.key, required this.client});
  final MetaApiClient client;

  @override
  State<ApiInspectorScreen> createState() => _ApiInspectorScreenState();
}

class _ApiInspectorScreenState extends State<ApiInspectorScreen> {
  late TextEditingController _urlCtrl;
  late TextEditingController _tokenCtrl;

  @override
  void initState() {
    super.initState();
    _urlCtrl = TextEditingController(text: widget.client.remoteBaseUrl);
    _tokenCtrl = TextEditingController(text: widget.client.bearerToken);
  }

  @override
  void dispose() {
    _urlCtrl.dispose();
    _tokenCtrl.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final schema = widget.client.activeSchema;
    final perms = ((schema['api'] as List?) ?? const [])
        .map((e) => (e as Map)['permission']?.toString())
        .whereType<String>()
        .toList();

    return ListView(
      padding: const EdgeInsets.all(20),
      children: [
        const Text('API & Permissions', style: TextStyle(fontSize: 22, fontWeight: FontWeight.w700)),
        const SizedBox(height: 4),
        const Text('Switch between Local REST and a live backend URL, toggle RBAC permissions, and inspect requests.', style: TextStyle(fontSize: 12.5, color: MetaColors.inkMuted)),
        const SizedBox(height: 16),
        Card(
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                SegmentedButton<String>(
                  segments: const [
                    ButtonSegment(value: 'local', label: Text('Local REST')),
                    ButtonSegment(value: 'remote', label: Text('External HTTP')),
                  ],
                  selected: {widget.client.apiMode},
                  onSelectionChanged: (s) => widget.client.setConnection(mode: s.first),
                ),
                const SizedBox(height: 12),
                TextField(controller: _urlCtrl, decoration: const InputDecoration(labelText: 'Base URL', hintText: 'https://api.example.com/v1')),
                const SizedBox(height: 10),
                TextField(controller: _tokenCtrl, obscureText: true, decoration: const InputDecoration(labelText: 'Bearer Token')),
                const SizedBox(height: 12),
                FilledButton(
                  onPressed: () {
                    widget.client.setConnection(baseUrl: _urlCtrl.text, token: _tokenCtrl.text);
                    ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('API settings saved.')));
                  },
                  child: const Text('Save Connection'),
                ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 16),
        Card(
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text('Operation Permissions', style: TextStyle(fontWeight: FontWeight.w700, fontSize: 14)),
                const SizedBox(height: 8),
                ...perms.map((p) => SwitchListTile(
                  dense: true,
                  contentPadding: EdgeInsets.zero,
                  title: Text(p, style: const TextStyle(fontSize: 12.5, fontFamily: 'monospace')),
                  value: widget.client.permissions.contains(p),
                  onChanged: (v) => widget.client.togglePermission(p, v),
                )),
              ],
            ),
          ),
        ),
        const SizedBox(height: 16),
        Card(
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    Text('Request Log (\${widget.client.logs.length})', style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 14)),
                    const Spacer(),
                    TextButton(onPressed: widget.client.clearLogs, child: const Text('Clear')),
                  ],
                ),
                ...widget.client.logs.take(12).map((l) => ListTile(
                  dense: true,
                  contentPadding: EdgeInsets.zero,
                  leading: Text(l.method, style: const TextStyle(fontWeight: FontWeight.w700, fontFamily: 'monospace')),
                  title: Text(l.path, style: const TextStyle(fontSize: 12, fontFamily: 'monospace')),
                  trailing: Text('\${l.status}', style: TextStyle(fontWeight: FontWeight.w700, color: l.isError ? MetaColors.danger : MetaColors.ok)),
                )),
              ],
            ),
          ),
        ),
      ],
    );
  }
}
`,
  },
  {
    path: 'lib/widgets/splash_screen.dart',
    group: 'widgets',
    lang: 'dart',
    summary: 'Animated MetaStudio cobalt-blue splash screen waiting for metadata schema load',
    content: `import 'dart:async';
import 'package:flutter/material.dart';
import '../theme/meta_theme.dart';

class MetaSplashGate extends StatefulWidget {
  const MetaSplashGate({
    super.key,
    required this.ready,
    required this.child,
    this.minDuration = const Duration(milliseconds: 1400),
  });

  final bool ready;
  final Widget child;
  final Duration minDuration;

  @override
  State<MetaSplashGate> createState() => _MetaSplashGateState();
}

class _MetaSplashGateState extends State<MetaSplashGate> with SingleTickerProviderStateMixin {
  late final AnimationController _anim;
  late final Animation<double> _fade;
  late final Animation<double> _scale;
  Timer? _timer;
  bool _minElapsed = false;

  @override
  void initState() {
    super.initState();
    _anim = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 760),
    )..forward();
    _fade = CurvedAnimation(parent: _anim, curve: Curves.easeOutCubic);
    _scale = Tween<double>(begin: 0.90, end: 1.0).animate(
      CurvedAnimation(parent: _anim, curve: Curves.easeOutBack),
    );
    _timer = Timer(widget.minDuration, () {
      if (mounted) setState(() => _minElapsed = true);
    });
  }

  @override
  void dispose() {
    _timer?.cancel();
    _anim.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final showSplash = !(_minElapsed && widget.ready);

    return AnimatedSwitcher(
      duration: const Duration(milliseconds: 420),
      switchInCurve: Curves.easeOut,
      switchOutCurve: Curves.easeIn,
      child: showSplash
          ? Scaffold(
              key: const ValueKey('metastudio_splash'),
              backgroundColor: MetaColors.canvas,
              body: SafeArea(
                child: Center(
                  child: FadeTransition(
                    opacity: _fade,
                    child: ScaleTransition(
                      scale: _scale,
                      child: ConstrainedBox(
                        constraints: const BoxConstraints(maxWidth: 360),
                        child: Padding(
                          padding: const EdgeInsets.symmetric(horizontal: 28),
                          child: Column(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              Container(
                                width: 68,
                                height: 68,
                                decoration: BoxDecoration(
                                  color: MetaColors.surface,
                                  borderRadius: BorderRadius.circular(18),
                                  border: Border.all(color: MetaColors.accent.withValues(alpha: 0.32), width: 1.5),
                                  boxShadow: [
                                    BoxShadow(
                                      color: MetaColors.accent.withValues(alpha: 0.12),
                                      blurRadius: 24,
                                      offset: const Offset(0, 10),
                                    ),
                                  ],
                                ),
                                child: const Center(
                                  child: Icon(Icons.schema_outlined, size: 34, color: MetaColors.accent),
                                ),
                              ),
                              const SizedBox(height: 22),
                              const Text(
                                'MetaStudio',
                                textAlign: TextAlign.center,
                                style: TextStyle(
                                  fontSize: 24,
                                  fontWeight: FontWeight.w800,
                                  letterSpacing: 0.3,
                                  color: MetaColors.ink,
                                ),
                              ),
                              const SizedBox(height: 6),
                              const Text(
                                'Metadata-Driven CRUD & Schema Engine',
                                textAlign: TextAlign.center,
                                style: TextStyle(fontSize: 12.5, color: MetaColors.inkMuted, height: 1.4),
                              ),
                              const SizedBox(height: 28),
                              ClipRRect(
                                borderRadius: BorderRadius.circular(4),
                                child: const SizedBox(
                                  width: 168,
                                  height: 3,
                                  child: LinearProgressIndicator(
                                    backgroundColor: MetaColors.border,
                                    valueColor: AlwaysStoppedAnimation<Color>(MetaColors.accent),
                                  ),
                                ),
                              ),
                              const SizedBox(height: 12),
                              Text(
                                widget.ready ? 'Launching studio...' : 'Loading module schemas...',
                                style: const TextStyle(fontSize: 11.5, color: MetaColors.inkMuted, letterSpacing: 0.2),
                              ),
                            ],
                          ),
                        ),
                      ),
                    ),
                  ),
                ),
              ),
            )
          : KeyedSubtree(
              key: const ValueKey('metastudio_app'),
              child: widget.child,
            ),
    );
  }
}
`,
  },
  ...generateAuthModuleFiles({
    prefix: 'Meta',
    group: 'auth',
    appTitle: 'MetaStudio',
    appSubtitle: 'Metadata-Driven CRUD & Schema Engine',
    featureBullets: [
      'Dynamic forms, tables, masking & conditional views from JSON.',
      'Live metadata editor with rule validation & field transforms.',
      'Integrated REST API inspector, request logs & permission flags.',
    ],
    brandIcon: 'Icons.schema_outlined',
    demoUsername: 'meta.admin',
    demoEmail: 'architect@metastudio.dev',
    demoPassword: 'Meta@2026',
    demoDisplayName: 'Rohan Mehta',
    demoRole: 'Schema Architect',
    themeImport: '../theme/meta_theme.dart',
    paletteMode: 'meta',
  }),
  {
    path: 'lib/main.dart',
    group: 'entry',
    lang: 'dart',
    summary: 'Flutter app entrypoint routing Splash, Auth Gate, Data, Metadata Editor, and API Inspector',
    content: `import 'package:flutter/material.dart';
import 'auth/auth_gate.dart';
import 'data/meta_api_client.dart';
import 'screens/api_inspector_screen.dart';
import 'screens/metadata_editor_screen.dart';
import 'screens/module_data_screen.dart';
import 'theme/meta_theme.dart';
import 'widgets/adaptive_meta_shell.dart';
import 'widgets/splash_screen.dart';

void main() {
  WidgetsFlutterBinding.ensureInitialized();
  runApp(const MetaStudioApp());
}

class MetaStudioApp extends StatefulWidget {
  const MetaStudioApp({super.key});

  @override
  State<MetaStudioApp> createState() => _MetaStudioAppState();
}

class _MetaStudioAppState extends State<MetaStudioApp> {
  final MetaApiClient _client = MetaApiClient();
  bool _authenticated = false;

  @override
  void initState() {
    super.initState();
    _client.initialize();
  }

  @override
  void dispose() {
    _client.dispose();
    super.dispose();
  }

  Widget _buildBody() {
    if (!_client.loaded) {
      return const Center(child: CircularProgressIndicator());
    }
    switch (_client.activeNavIndex) {
      case 1:
        return MetadataEditorScreen(client: _client);
      case 2:
        return ApiInspectorScreen(client: _client);
      default:
        return ModuleDataScreen(client: _client);
    }
  }

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: _client,
      builder: (context, _) {
        return MaterialApp(
          title: 'MetaStudio',
          debugShowCheckedModeBanner: false,
          theme: MetaTheme.light(),
          home: MetaSplashGate(
            ready: _client.loaded,
            child: MetaAuthGate(
              isAuthenticated: _authenticated,
              onAuthenticated: (_) {
                _client.setNavIndex(0);
                setState(() => _authenticated = true);
              },
              child: AdaptiveMetaShell(
                client: _client,
                onSignOut: () {
                  _client.setNavIndex(0);
                  setState(() => _authenticated = false);
                },
                child: _buildBody(),
              ),
            ),
          ),
        );
      },
    );
  }
}
`,
  },
  {
    path: 'test/meta_engine_test.dart',
    group: 'test',
    lang: 'dart',
    summary: 'Dart unit tests covering condition evaluation, transforms, masking, and conditional views',
    content: `import 'package:flutter_test/flutter_test.dart';
import 'package:metastudio_flutter/engine/meta_engine.dart';

void main() {
  test('evaluateCondition handles scalar and compound checks', () {
    final rec = {'is_core': true, 'is_active': false, 'sort_order': 2};
    expect(MetaEngine.evaluateCondition({'field': 'is_core', 'op': 'isTrue'}, rec), isTrue);
    expect(MetaEngine.evaluateCondition({'field': 'sort_order', 'op': 'lte', 'value': 5}, rec), isTrue);
    expect(
      MetaEngine.evaluateCondition({
        'all': [
          {'field': 'is_core', 'op': 'isTrue'},
          {'field': 'is_active', 'op': 'isFalse'},
        ],
      }, rec),
      isTrue,
    );
  });

  test('applyTransform normalizes module codes to UPPER_SNAKE_CASE', () {
    expect(MetaEngine.applyTransform('my custom module', 'upperSnake'), 'MY_CUSTOM_MODULE');
  });

  test('applyMasking hides sensitive identifiers', () {
    expect(
      MetaEngine.applyMasking('22222222-2222-4222-8222-222222222201', {'enabled': true, 'strategy': 'last4'}),
      '••••2201',
    );
  });
}
`,
  },
];

// Write disk project
rmSync(OUT_DIR, { recursive: true, force: true });
for (const f of FILES) {
  const dest = join(OUT_DIR, f.path);
  mkdirSync(dirname(dest), { recursive: true });
  writeFileSync(dest, f.content, 'utf8');
}

// Write JS manifest for browser ZIP exporter & code viewer
const manifestSrc = `/* Generated by scripts/build_metastudio_flutter.mjs — do not edit by hand. */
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
  if (root) root.MetaStudioFlutterFiles = api;
})(typeof window !== 'undefined' ? window : globalThis);
`;
writeFileSync(MANIFEST_JS, manifestSrc, 'utf8');
console.log(`Generated ${PROJECT_NAME}/ (${FILES.length} files) and js/metastudio_flutter_files.js`);
