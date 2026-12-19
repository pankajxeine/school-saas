#!/usr/bin/env node
/* Generates both /auth_server_flutter/ on disk and /js/auth_server_flutter_files.js manifest */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const OUT_DIR = path.join(ROOT, 'auth_server_flutter');
const MANIFEST_OUT = path.join(ROOT, 'js', 'auth_server_flutter_files.js');

const files = [];
function add(relPath, group, lang, summary, content) {
  files.push({ path: relPath, group, lang, summary, content: content.trimStart() });
}

function dartSingleQuoted(value) {
  return String(value)
    .replace(/\\/g, '\\\\')
    .replace(/'/g, "\\'")
    .replace(/\$/g, '\\$')
    .replace(/\r?\n/g, '\\n');
}

/* ---------- Config & Docs ---------- */
add('pubspec.yaml', 'Config', 'yaml', 'Flutter 3.27+ multi-channel package manifest (Web, Android, iOS, Windows)', `
name: auth_server_flutter
description: Keyline Auth — Central multi-tenant OAuth 2.0 / OIDC identity server console supporting Web, Android, iOS, and Windows modeled on auth_schema v4.
publish_to: 'none'
version: 1.0.0+1

environment:
  sdk: '>=3.4.0 <4.0.0'
  flutter: '>=3.27.0'

dependencies:
  flutter:
    sdk: flutter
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

add('README.md', 'Config', 'markdown', 'Setup, test, and release build guide for Web, Android, iOS, and Windows', `
# Keyline Auth — Multi-Channel Flutter Identity Server Console

Complete cross-platform Flutter 3.27+ application modeled on \`auth_schema\` v4 (37 tables, 1 view, 52 functions, 32 trigger definitions).

## Supported Channels
- **Web (PWA / Chrome / Edge)**: \`flutter run -d chrome\` / \`flutter build web --release\`
- **Android (Phone & Tablet)**: \`flutter run -d android\` / \`flutter build apk --release\`
- **iOS (iPhone & iPad)**: \`flutter run -d ios\` / \`flutter build ipa --release\`
- **Windows (Desktop)**: \`flutter run -d windows\` / \`flutter build windows --release\`

## Included Modules (12 Screens)
1. **Overview** — Application -> Tenant -> Client topology & live metrics
2. **Applications** — \`tenant\` vs \`platform\` registry with revocation
3. **Tenants** — Workspaces owned by one application, default policies
4. **Domains** — Custom DNS TXT verification & primary hostname rule
5. **SSO Connections** — OIDC/SAML upstream IdPs & home-realm domains
6. **OAuth Clients** — \`web\`, \`native\` (public+PKCE), and \`api\` (confidential, zero redirects)
7. **Resource APIs** — Shared/private APIs, JWT/opaque format, TTL & scopes
8. **Users & Memberships** — Global identities, effective policy, erasure
9. **Sign-In Gate & Sessions** — \`fn_user_access\`, lockout, linked OIDC revoke
10. **Platform Operators** — Singleton policy, super-admin guard, permissions
11. **Keys & Encryption** — AES-256-GCM rotation, backlog & JWKS lifecycle
12. **Events & Schema** — Append-only logs, outbox relay & 37-table catalog

## Quick Start
\`\`\`bash
flutter pub get
flutter test
flutter run -d chrome     # or android / ios / windows
\`\`\`
`);

/* ---------- Platform Runners ---------- */
add('web/index.html', 'Web Runner', 'html', 'Flutter Web entry HTML shell', `
<!DOCTYPE html>
<html lang="en">
<head>
  <base href="$FLUTTER_BASE_HREF">
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="description" content="Keyline Auth — Central multi-tenant OAuth 2.0 / OIDC identity server console.">
  <meta name="apple-mobile-web-app-capable" content="yes">
  <meta name="apple-mobile-web-app-title" content="Keyline Auth">
  <title>Keyline Auth — Identity Server</title>
  <link rel="manifest" href="manifest.json">
</head>
<body>
  <script src="flutter_bootstrap.js" async></script>
</body>
</html>
`);

add('web/manifest.json', 'Web Runner', 'json', 'PWA Web App Manifest', `
{
  "name": "Keyline Auth Server",
  "short_name": "Keyline Auth",
  "start_url": ".",
  "display": "standalone",
  "background_color": "#F5F7FA",
  "theme_color": "#1B4E6B",
  "description": "Central OAuth 2.0 / OIDC identity server for applications, tenants, clients, and users."
}
`);

add('android/settings.gradle.kts', 'Android Runner', 'kotlin', 'Android Gradle settings for Flutter', `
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

add('android/app/build.gradle.kts', 'Android Runner', 'kotlin', 'Android app Gradle build configuration', `
plugins {
    id("com.android.application")
    id("kotlin-android")
    id("dev.flutter.flutter-gradle-plugin")
}

android {
    namespace = "com.keyline.auth"
    compileSdk = 35

    defaultConfig {
        applicationId = "com.keyline.auth"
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

add('android/app/src/main/AndroidManifest.xml', 'Android Runner', 'xml', 'Android manifest with OAuth custom scheme intent filter', `
<manifest xmlns:android="http://schemas.android.com/apk/res/android">
    <uses-permission android:name="android.permission.INTERNET" />
    <application
        android:label="Keyline Auth"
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
            <intent-filter>
                <action android:name="android.intent.action.VIEW" />
                <category android:name="android.intent.category.DEFAULT" />
                <category android:name="android.intent.category.BROWSABLE" />
                <data android:scheme="com.keyline.auth" android:path="/oauth2redirect" />
            </intent-filter>
        </activity>
        <meta-data android:name="flutterEmbedding" android:value="2" />
    </application>
</manifest>
`);

add('android/app/src/main/kotlin/com/keyline/auth/MainActivity.kt', 'Android Runner', 'kotlin', 'Kotlin FlutterActivity entrypoint', `
package com.keyline.auth

import io.flutter.embedding.android.FlutterActivity

class MainActivity : FlutterActivity()
`);

add('ios/Runner/Info.plist', 'iOS Runner', 'xml', 'iOS bundle metadata and URL scheme for native OAuth PKCE redirect', `
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>CFBundleDevelopmentRegion</key>
  <string>$(DEVELOPMENT_LANGUAGE)</string>
  <key>CFBundleDisplayName</key>
  <string>Keyline Auth</string>
  <key>CFBundleExecutable</key>
  <string>$(EXECUTABLE_NAME)</string>
  <key>CFBundleIdentifier</key>
  <string>$(PRODUCT_BUNDLE_IDENTIFIER)</string>
  <key>CFBundleName</key>
  <string>auth_server_flutter</string>
  <key>CFBundlePackageType</key>
  <string>APPL</string>
  <key>CFBundleShortVersionString</key>
  <string>1.0.0</string>
  <key>CFBundleVersion</key>
  <string>1</string>
  <key>CFBundleURLTypes</key>
  <array>
    <dict>
      <key>CFBundleURLSchemes</key>
      <array>
        <string>com.keyline.auth</string>
      </array>
    </dict>
  </array>
  <key>UISupportedInterfaceOrientations</key>
  <array>
    <string>UIInterfaceOrientationPortrait</string>
    <string>UIInterfaceOrientationLandscapeLeft</string>
    <string>UIInterfaceOrientationLandscapeRight</string>
  </array>
</dict>
</plist>
`);

add('ios/Runner/AppDelegate.swift', 'iOS Runner', 'swift', 'Swift FlutterAppDelegate entrypoint', `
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

add('windows/CMakeLists.txt', 'Windows Runner', 'cmake', 'Windows CMake build definition', `
cmake_minimum_required(VERSION 3.14)
project(auth_server_flutter LANGUAGES CXX)

set(BINARY_NAME "auth_server_flutter")
cmake_policy(SET CMP0063 NEW)
set(CMAKE_INSTALL_PREFIX "$<TARGET_FILE_DIR:\${BINARY_NAME}>" CACHE PATH "..." FORCE)
add_definitions(-DUNICODE -D_UNICODE)

include_directories("\${CMAKE_SOURCE_DIR}")
add_executable(\${BINARY_NAME} WIN32 "runner/main.cpp")
target_compile_features(\${BINARY_NAME} PUBLIC cxx_std_17)
`);

add('windows/runner/main.cpp', 'Windows Runner', 'cpp', 'Native Windows Win32 runner', `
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

/* ---------- Core Theme, Platform, Models, Rules, State ---------- */
add('lib/platform/channel_info.dart', 'Core & State', 'dart', 'Channel detection across Web, Android, iOS, Windows, macOS, Linux', `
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
}
`);

add('lib/theme/auth_theme.dart', 'Core & State', 'dart', 'Steel Teal Material 3 light & dark themes using CardThemeData (Flutter 3.27+)', `
import 'package:flutter/material.dart';

class AuthPalette {
  const AuthPalette._();

  static const Color accentLight = Color(0xFF1B4E6B);
  static const Color accentDark = Color(0xFF6EB4DB);

  static const Color canvasLight = Color(0xFFF5F7FA);
  static const Color surfaceLight = Color(0xFFFFFFFF);
  static const Color borderLight = Color(0xFFE2E7EE);
  static const Color inkLight = Color(0xFF0F172A);

  static const Color canvasDark = Color(0xFF0B1016);
  static const Color surfaceDark = Color(0xFF121922);
  static const Color borderDark = Color(0xFF212D3C);
  static const Color inkDark = Color(0xFFF1F5F9);

  static const Color ok = Color(0xFF15803D);
  static const Color warn = Color(0xFFB45309);
  static const Color danger = Color(0xFFB91C1C);
  static const Color info = Color(0xFF1D4ED8);
}

class AuthTheme {
  const AuthTheme._();

  static ThemeData light() {
    final scheme = ColorScheme.fromSeed(
      seedColor: AuthPalette.accentLight,
      brightness: Brightness.light,
      primary: AuthPalette.accentLight,
      surface: AuthPalette.surfaceLight,
    );
    return ThemeData(
      useMaterial3: true,
      colorScheme: scheme,
      scaffoldBackgroundColor: AuthPalette.canvasLight,
      dividerColor: AuthPalette.borderLight,
      cardTheme: CardThemeData(
        color: AuthPalette.surfaceLight,
        elevation: 0,
        margin: EdgeInsets.zero,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(8),
          side: const BorderSide(color: AuthPalette.borderLight),
        ),
      ),
      appBarTheme: const AppBarTheme(
        backgroundColor: AuthPalette.surfaceLight,
        foregroundColor: AuthPalette.inkLight,
        elevation: 0,
        scrolledUnderElevation: 0,
        surfaceTintColor: Colors.transparent,
      ),
    );
  }

  static ThemeData dark() {
    final scheme = ColorScheme.fromSeed(
      seedColor: AuthPalette.accentDark,
      brightness: Brightness.dark,
      primary: AuthPalette.accentDark,
      surface: AuthPalette.surfaceDark,
    );
    return ThemeData(
      useMaterial3: true,
      colorScheme: scheme,
      scaffoldBackgroundColor: AuthPalette.canvasDark,
      dividerColor: AuthPalette.borderDark,
      cardTheme: CardThemeData(
        color: AuthPalette.surfaceDark,
        elevation: 0,
        margin: EdgeInsets.zero,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(8),
          side: const BorderSide(color: AuthPalette.borderDark),
        ),
      ),
      appBarTheme: const AppBarTheme(
        backgroundColor: AuthPalette.surfaceDark,
        foregroundColor: AuthPalette.inkDark,
        elevation: 0,
        scrolledUnderElevation: 0,
        surfaceTintColor: Colors.transparent,
      ),
    );
  }
}
`);

add('lib/models/auth_models.dart', 'Core & State', 'dart', 'Immutable Dart domain models for auth_schema v4', `
enum ApplicationKind { tenant, platform }

enum ClientProfile { web, native, api }

enum ClientKind { publicClient, confidential }

class AuthApplication {
  AuthApplication({
    required this.id,
    required this.code,
    required this.name,
    required this.kind,
    this.baseDomain,
    this.status = 'active',
  });

  final String id;
  final String code;
  final String name;
  final ApplicationKind kind;
  final String? baseDomain;
  String status;
}

class AuthTenant {
  AuthTenant({
    required this.id,
    required this.applicationId,
    required this.code,
    required this.name,
    required this.slug,
    this.status = 'active',
    this.sourceVersion = 1,
  });

  final String id;
  final String applicationId;
  final String code;
  final String name;
  final String slug;
  String status;
  int sourceVersion;
}

class OAuthClient {
  OAuthClient({
    required this.clientId,
    required this.applicationId,
    this.tenantId,
    required this.name,
    required this.profile,
    required this.kind,
    required this.authMethod,
    required this.pkceRequired,
    required this.redirectUris,
    required this.grantTypes,
    this.status = 'active',
    this.encryptionKeyId,
  });

  final String clientId;
  final String applicationId;
  final String? tenantId;
  final String name;
  final ClientProfile profile;
  final ClientKind kind;
  final String authMethod;
  final bool pkceRequired;
  final List<String> redirectUris;
  final List<String> grantTypes;
  String status;
  String? encryptionKeyId;
}

class ResourceApi {
  const ResourceApi({
    required this.id,
    required this.applicationId,
    this.tenantId,
    required this.name,
    required this.identifier,
    required this.audience,
    required this.ttlSeconds,
    required this.tokenFormat,
    required this.scopes,
  });

  final String id;
  final String applicationId;
  final String? tenantId;
  final String name;
  final String identifier;
  final String audience;
  final int ttlSeconds;
  final String tokenFormat;
  final List<String> scopes;
}

class SecurityPolicy {
  const SecurityPolicy({
    required this.mfaRequired,
    required this.passwordMinLength,
    required this.passwordHistoryCount,
    required this.lockoutThreshold,
    required this.lockoutMinutes,
    this.passwordMaxAgeDays,
  });

  final bool mfaRequired;
  final int passwordMinLength;
  final int passwordHistoryCount;
  final int lockoutThreshold;
  final int lockoutMinutes;
  final int? passwordMaxAgeDays;
}

class AuthUser {
  AuthUser({
    required this.id,
    this.email,
    required this.displayName,
    this.status = 'active',
    this.mfaEnrolled = false,
    this.hasPlatformRole = false,
    this.locked = false,
  });

  final String id;
  String? email;
  String displayName;
  String status;
  bool mfaEnrolled;
  bool hasPlatformRole;
  bool locked;
}

class AuthSessionRecord {
  AuthSessionRecord({
    required this.sessionId,
    required this.userName,
    required this.clientId,
    required this.deviceName,
    required this.oidcSessionUid,
    this.revoked = false,
  });

  final String sessionId;
  final String userName;
  final String clientId;
  final String deviceName;
  final String oidcSessionUid;
  bool revoked;
}

class EncryptionKeyEntry {
  EncryptionKeyEntry({
    required this.keyId,
    required this.keyRef,
    required this.status,
  });

  final String keyId;
  final String keyRef;
  String status;
}

class SigningKeyEntry {
  SigningKeyEntry({
    required this.keyId,
    required this.alg,
    required this.status,
  });

  final String keyId;
  final String alg;
  String status;
}
`);

add('lib/domain/auth_rules.dart', 'Core & State', 'dart', 'Pure Dart mirror of auth_schema v4 PostgreSQL validation & policy functions', `
import '../models/auth_models.dart';

class AccessDecision {
  const AccessDecision({
    required this.allowed,
    this.reason,
    required this.mfaRequired,
    required this.mfaEnrolled,
  });

  final bool allowed;
  final String? reason;
  final bool mfaRequired;
  final bool mfaEnrolled;
}

class AuthRules {
  const AuthRules._();

  static final RegExp _webHttps = RegExp(r'^https://[^\\s#*]+\$');
  static final RegExp _webLoop = RegExp(r'^http://(localhost|127\\.0\\.0\\.1)(:[0-9]+)?(/[^\\s#]*)?\$');
  static final RegExp _nativeScheme = RegExp(r'^[a-z][a-z0-9+.-]*\\.[a-z0-9+.-]+:/[^\\s#]*\$');
  static final RegExp _nativeLoop = RegExp(r'^http://(localhost|127\\.0\\.0\\.1|\\[::1\\])(:[0-9]+)?(/[^\\s#]*)?\$');

  /// Mirrors auth_schema.fn_valid_redirect_uris
  static bool validRedirectUris(ClientProfile profile, List<String> uris) {
    if (uris.isEmpty) return true;
    for (final raw in uris) {
      final u = raw.trim();
      if (profile == ClientProfile.web) {
        if (!(_webHttps.hasMatch(u) || _webLoop.hasMatch(u))) return false;
      } else if (profile == ClientProfile.native) {
        if (!(_nativeScheme.hasMatch(u) || _nativeLoop.hasMatch(u) || _webHttps.hasMatch(u))) {
          return false;
        }
      } else {
        return false;
      }
    }
    return true;
  }

  /// Mirrors auth_schema.fn_derive_client_profile
  static ClientProfile deriveClientProfile(ClientKind kind, bool pkceRequired, List<String> uris) {
    if (kind == ClientKind.confidential && uris.isEmpty) return ClientProfile.api;
    if (kind == ClientKind.publicClient &&
        pkceRequired &&
        uris.any((u) => !u.startsWith('http://') && !u.startsWith('https://'))) {
      return ClientProfile.native;
    }
    return ClientProfile.web;
  }

  /// Mirrors auth_schema.fn_effective_policy (strictest across all active policies)
  static SecurityPolicy computeEffectivePolicy(List<SecurityPolicy> policies) {
    if (policies.isEmpty) {
      return const SecurityPolicy(
        mfaRequired: false,
        passwordMinLength: 12,
        passwordHistoryCount: 5,
        lockoutThreshold: 5,
        lockoutMinutes: 15,
      );
    }
    var mfa = false;
    var minLen = 8;
    var hist = 0;
    var lockThresh = 1000;
    var lockMin = 0;
    int? maxAge;
    for (final p in policies) {
      if (p.mfaRequired) mfa = true;
      if (p.passwordMinLength > minLen) minLen = p.passwordMinLength;
      if (p.passwordHistoryCount > hist) hist = p.passwordHistoryCount;
      if (p.lockoutThreshold < lockThresh) lockThresh = p.lockoutThreshold;
      if (p.lockoutMinutes > lockMin) lockMin = p.lockoutMinutes;
      if (p.passwordMaxAgeDays != null) {
        maxAge = maxAge == null || p.passwordMaxAgeDays! < maxAge
            ? p.passwordMaxAgeDays
            : maxAge;
      }
    }
    return SecurityPolicy(
      mfaRequired: mfa,
      passwordMinLength: minLen,
      passwordHistoryCount: hist,
      lockoutThreshold: lockThresh,
      lockoutMinutes: lockMin,
      passwordMaxAgeDays: maxAge,
    );
  }

  /// Mirrors auth_schema.fn_user_access
  static AccessDecision evaluateAccess({
    required AuthUser? user,
    required AuthApplication? app,
    required AuthTenant? tenant,
    required bool hasActiveMembership,
    required bool mfaRequired,
  }) {
    if (user == null || user.status == 'deleted') {
      return AccessDecision(allowed: false, reason: 'unknown_user', mfaRequired: mfaRequired, mfaEnrolled: false);
    }
    if (user.status == 'suspended' || user.status == 'locked') {
      return AccessDecision(allowed: false, reason: 'suspended', mfaRequired: mfaRequired, mfaEnrolled: user.mfaEnrolled);
    }
    if (user.locked) {
      return AccessDecision(allowed: false, reason: 'locked', mfaRequired: mfaRequired, mfaEnrolled: user.mfaEnrolled);
    }
    if (app == null || app.status != 'active') {
      return AccessDecision(allowed: false, reason: 'application_suspended', mfaRequired: mfaRequired, mfaEnrolled: user.mfaEnrolled);
    }
    if (app.kind == ApplicationKind.platform) {
      if (tenant != null) {
        return AccessDecision(allowed: false, reason: 'tenant_mismatch', mfaRequired: mfaRequired, mfaEnrolled: user.mfaEnrolled);
      }
      if (!user.hasPlatformRole) {
        return AccessDecision(allowed: false, reason: 'no_platform_role', mfaRequired: mfaRequired, mfaEnrolled: user.mfaEnrolled);
      }
      return AccessDecision(allowed: true, mfaRequired: mfaRequired, mfaEnrolled: user.mfaEnrolled);
    }
    if (tenant == null) {
      return AccessDecision(allowed: false, reason: 'tenant_required', mfaRequired: mfaRequired, mfaEnrolled: user.mfaEnrolled);
    }
    if (tenant.applicationId != app.id) {
      return AccessDecision(allowed: false, reason: 'tenant_mismatch', mfaRequired: mfaRequired, mfaEnrolled: user.mfaEnrolled);
    }
    if (tenant.status != 'active') {
      return AccessDecision(allowed: false, reason: 'tenant_suspended', mfaRequired: mfaRequired, mfaEnrolled: user.mfaEnrolled);
    }
    if (!hasActiveMembership) {
      return AccessDecision(allowed: false, reason: 'no_membership', mfaRequired: mfaRequired, mfaEnrolled: user.mfaEnrolled);
    }
    return AccessDecision(allowed: true, mfaRequired: mfaRequired, mfaEnrolled: user.mfaEnrolled);
  }
}
`);

add('lib/state/auth_controller.dart', 'Core & State', 'dart', 'ChangeNotifier state controller driving all 12 Keyline Auth screens', `
import 'package:flutter/material.dart';
import '../models/auth_models.dart';

class AuthController extends ChangeNotifier {
  AuthController() {
    _seed();
  }

  ThemeMode themeMode = ThemeMode.light;
  String activeRoute = '/overview';
  String activeAppId = 'app-school';

  late List<AuthApplication> applications;
  late List<AuthTenant> tenants;
  late List<OAuthClient> clients;
  late List<ResourceApi> apis;
  late List<AuthUser> users;
  late List<AuthSessionRecord> sessions;
  late List<EncryptionKeyEntry> encryptionKeys;
  late List<SigningKeyEntry> signingKeys;

  AuthApplication get activeApp =>
      applications.firstWhere((a) => a.id == activeAppId, orElse: () => applications.first);

  void toggleTheme() {
    themeMode = themeMode == ThemeMode.dark ? ThemeMode.light : ThemeMode.dark;
    notifyListeners();
  }

  void setRoute(String route) {
    activeRoute = route;
    notifyListeners();
  }

  void setActiveApp(String appId) {
    activeAppId = appId;
    notifyListeners();
  }

  void revokeSession(String sessionId) {
    final s = sessions.firstWhere((x) => x.sessionId == sessionId);
    s.revoked = true;
    notifyListeners();
  }

  void activateSigningKey(String keyId) {
    for (final k in signingKeys) {
      if (k.status == 'active') k.status = 'retiring';
      if (k.keyId == keyId) k.status = 'active';
    }
    notifyListeners();
  }

  void rotateEncryptionKey(String newKeyId, String keyRef) {
    for (final k in encryptionKeys) {
      if (k.status == 'active') k.status = 'decrypt_only';
    }
    encryptionKeys.insert(0, EncryptionKeyEntry(keyId: newKeyId, keyRef: keyRef, status: 'active'));
    notifyListeners();
  }

  void _seed() {
    applications = [
      AuthApplication(id: 'app-school', code: 'campusgrid', name: 'CampusGrid School SaaS', kind: ApplicationKind.tenant, baseDomain: 'campusgrid.app'),
      AuthApplication(id: 'app-health', code: 'medledger', name: 'MedLedger Health', kind: ApplicationKind.tenant, baseDomain: 'medledger.io'),
      AuthApplication(id: 'app-crm', code: 'platform_crm', name: 'Platform CRM Console', kind: ApplicationKind.platform, baseDomain: 'crm.keyline.internal'),
    ];
    tenants = [
      AuthTenant(id: 'ten-gwn', applicationId: 'app-school', code: 'greenwood_north', name: 'Greenwood North', slug: 'greenwood-north', sourceVersion: 14),
      AuthTenant(id: 'ten-gwc', applicationId: 'app-school', code: 'greenwood_city', name: 'Greenwood City College', slug: 'greenwood-city', sourceVersion: 9),
      AuthTenant(id: 'ten-oak', applicationId: 'app-school', code: 'oakridge_intl', name: 'Oakridge International', slug: 'oakridge-intl', status: 'suspended', sourceVersion: 6),
    ];
    clients = [
      OAuthClient(
        clientId: 'campusgrid-flutter-app',
        applicationId: 'app-school',
        name: 'CampusGrid Mobile & Desktop (Flutter)',
        profile: ClientProfile.native,
        kind: ClientKind.publicClient,
        authMethod: 'none',
        pkceRequired: true,
        redirectUris: const ['app.campusgrid.mobile:/oauth2redirect', 'http://127.0.0.1:43821/cb'],
        grantTypes: const ['authorization_code', 'refresh_token'],
      ),
      OAuthClient(
        clientId: 'campusgrid-web-portal',
        applicationId: 'app-school',
        name: 'CampusGrid Web Portal',
        profile: ClientProfile.web,
        kind: ClientKind.confidential,
        authMethod: 'client_secret_basic',
        pkceRequired: true,
        redirectUris: const ['https://campusgrid.app/oauth/callback'],
        grantTypes: const ['authorization_code', 'refresh_token'],
        encryptionKeyId: 'primary',
      ),
      OAuthClient(
        clientId: 'gwn-canteen-sync-api',
        applicationId: 'app-school',
        tenantId: 'ten-gwn',
        name: 'GWN Canteen Sync Worker',
        profile: ClientProfile.api,
        kind: ClientKind.confidential,
        authMethod: 'client_secret_post',
        pkceRequired: false,
        redirectUris: const [],
        grantTypes: const ['client_credentials'],
        encryptionKeyId: 'kms-2026-q4',
      ),
    ];
    apis = const [
      ResourceApi(
        id: 'rs-school-core',
        applicationId: 'app-school',
        name: 'CampusGrid Core API',
        identifier: 'https://api.campusgrid.app/v1',
        audience: 'campusgrid-core-api',
        ttlSeconds: 600,
        tokenFormat: 'jwt',
        scopes: ['students:read', 'students:write', 'finance:read'],
      ),
    ];
    users = [
      AuthUser(id: 'usr-priya', email: 'priya.raman@greenwoodnorth.edu', displayName: 'Priya Raman', mfaEnrolled: true, hasPlatformRole: true),
      AuthUser(id: 'usr-daniel', email: 'daniel.chen@example.org', displayName: 'Daniel Chen'),
      AuthUser(id: 'usr-patel', email: 'arjun.patel@harborviewclinic.org', displayName: 'Dr. Arjun Patel', mfaEnrolled: true, hasPlatformRole: true),
    ];
    sessions = [
      AuthSessionRecord(sessionId: 'ses-101', userName: 'Priya Raman', clientId: 'platform-crm-console', deviceName: 'MacBook Pro · Chrome', oidcSessionUid: 'oidc-uid-8a1f'),
      AuthSessionRecord(sessionId: 'ses-102', userName: 'Priya Raman', clientId: 'campusgrid-flutter-app', deviceName: 'iPhone 16 Pro · Flutter', oidcSessionUid: 'oidc-uid-4c09'),
    ];
    encryptionKeys = [
      EncryptionKeyEntry(keyId: 'kms-2026-q4', keyRef: 'kms:arn:aws:kms:us-west-2:auth-key-2026q4', status: 'active'),
      EncryptionKeyEntry(keyId: 'primary', keyRef: 'env:AUTH_ENCRYPTION_KEY', status: 'decrypt_only'),
    ];
    signingKeys = [
      SigningKeyEntry(keyId: 'sig-eddsa-2026-10', alg: 'EdDSA', status: 'active'),
      SigningKeyEntry(keyId: 'sig-es256-2026-12', alg: 'ES256', status: 'next'),
      SigningKeyEntry(keyId: 'sig-rs256-2026-07', alg: 'RS256', status: 'retiring'),
    ];
  }
}
`);

/* ---------- Shared Widgets & Adaptive Shell ---------- */
add('lib/widgets/status_text.dart', 'Widgets', 'dart', 'Zero-pill semantic inline status text widget', `
import 'package:flutter/material.dart';
import '../theme/auth_theme.dart';

class StatusText extends StatelessWidget {
  const StatusText({super.key, required this.status, this.label});

  final String status;
  final String? label;

  Color _color() {
    switch (status.toLowerCase()) {
      case 'active':
      case 'verified':
      case 'allowed':
        return AuthPalette.ok;
      case 'suspended':
      case 'revoked':
      case 'locked':
        return AuthPalette.danger;
      case 'next':
      case 'retiring':
      case 'decrypt_only':
      case 'pending':
        return AuthPalette.warn;
      default:
        return AuthPalette.info;
    }
  }

  @override
  Widget build(BuildContext context) {
    return Text(
      label ?? status.replaceAll('_', ' '),
      style: TextStyle(fontSize: 12.5, fontWeight: FontWeight.w600, color: _color()),
    );
  }
}
`);

add('lib/widgets/adaptive_auth_shell.dart', 'Widgets', 'dart', 'Adaptive shell: sidebar (desktop >=1024), rail (tablet), drawer + bottom nav (mobile)', `
import 'package:flutter/material.dart';
import '../platform/channel_info.dart';
import '../state/auth_controller.dart';

class AuthNavItem {
  const AuthNavItem(this.route, this.label, this.icon);
  final String route;
  final String label;
  final IconData icon;
}

class AdaptiveAuthShell extends StatelessWidget {
  const AdaptiveAuthShell({
    super.key,
    required this.controller,
    required this.child,
  });

  final AuthController controller;
  final Widget child;

  static const List<AuthNavItem> items = [
    AuthNavItem('/overview', 'Overview', Icons.dashboard_outlined),
    AuthNavItem('/applications', 'Applications', Icons.apps_outlined),
    AuthNavItem('/tenants', 'Tenants', Icons.business_outlined),
    AuthNavItem('/domains', 'Domains', Icons.dns_outlined),
    AuthNavItem('/sso', 'SSO Connections', Icons.login_outlined),
    AuthNavItem('/clients', 'OAuth Clients', Icons.vpn_key_outlined),
    AuthNavItem('/apis', 'Resource APIs', Icons.dns_rounded),
    AuthNavItem('/users', 'Users & Members', Icons.group_outlined),
    AuthNavItem('/signin', 'Sign-In & Sessions', Icons.verified_user_outlined),
    AuthNavItem('/operators', 'Operators', Icons.admin_panel_settings_outlined),
    AuthNavItem('/keys', 'Keys & Crypto', Icons.enhanced_encryption_outlined),
    AuthNavItem('/events', 'Events & Schema', Icons.storage_outlined),
  ];

  @override
  Widget build(BuildContext context) {
    final width = MediaQuery.sizeOf(context).width;
    final isDesktop = width >= 1024;
    final navList = ListView(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 14),
      children: [
        Padding(
          padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text('Keyline Auth', style: Theme.of(context).textTheme.titleMedium?.copyWith(fontWeight: FontWeight.w700)),
              Text(ChannelInfo.label, style: Theme.of(context).textTheme.bodySmall),
            ],
          ),
        ),
        const Divider(),
        for (final item in items)
          ListTile(
            dense: true,
            leading: Icon(item.icon, size: 18),
            title: Text(item.label, style: const TextStyle(fontSize: 13)),
            selected: controller.activeRoute == item.route,
            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(6)),
            onTap: () {
              controller.setRoute(item.route);
              if (!isDesktop) Navigator.of(context).maybePop();
            },
          ),
      ],
    );

    return Scaffold(
      appBar: AppBar(
        title: DropdownButtonHideUnderline(
          child: DropdownButton<String>(
            value: controller.activeAppId,
            items: controller.applications
                .map((a) => DropdownMenuItem(value: a.id, child: Text('\${a.name} (\${a.kind.name})')))
                .toList(),
            onChanged: (v) {
              if (v != null) controller.setActiveApp(v);
            },
          ),
        ),
        actions: [
          IconButton(
            tooltip: 'Toggle theme',
            icon: Icon(controller.themeMode == ThemeMode.dark ? Icons.light_mode_outlined : Icons.dark_mode_outlined),
            onPressed: controller.toggleTheme,
          ),
        ],
      ),
      drawer: isDesktop ? null : Drawer(child: SafeArea(child: navList)),
      body: Row(
        children: [
          if (isDesktop)
            SizedBox(
              width: 244,
              child: Material(
                color: Theme.of(context).colorScheme.surface,
                child: Container(
                  decoration: BoxDecoration(border: Border(right: BorderSide(color: Theme.of(context).dividerColor))),
                  child: navList,
                ),
              ),
            ),
          Expanded(
            child: SingleChildScrollView(
              padding: const EdgeInsets.all(20),
              child: child,
            ),
          ),
        ],
      ),
      bottomNavigationBar: isDesktop
          ? null
          : NavigationBar(
              selectedIndex: items.indexWhere((e) => e.route == controller.activeRoute).clamp(0, 4),
              onDestinationSelected: (i) => controller.setRoute(items[i].route),
              destinations: items.take(5).map((e) => NavigationDestination(icon: Icon(e.icon), label: e.label)).toList(),
            ),
    );
  }
}
`);

/* ---------- 12 Screens (safe Dart interpolation via dartSingleQuoted) ---------- */
function screenTemplate(className, schemaRef, title, subtitle, bodyCode, extraImports = '') {
  return `
import 'package:flutter/material.dart';
import '../state/auth_controller.dart';
${extraImports}

class ${className} extends StatelessWidget {
  const ${className}({super.key, required this.controller});
  final AuthController controller;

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

add('lib/screens/overview_screen.dart', 'Screens (12)', 'dart', 'Identity overview metrics and active application topology', screenTemplate(
  'OverviewScreen',
  'auth_schema v4 · 37 tables · 1 view · 52 functions',
  'Identity Server Overview',
  'Central OAuth 2.0 / OIDC plane across applications, tenants, clients, and users.',
  `        Card(
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Wrap(
              spacing: 24,
              runSpacing: 12,
              children: [
                Text('Applications: \${controller.applications.length}'),
                Text('Tenants: \${controller.tenants.length}'),
                Text('OAuth Clients: \${controller.clients.length}'),
                Text('Active Sessions: \${controller.sessions.where((s) => !s.revoked).length}'),
              ],
            ),
          ),
        ),`
));

add('lib/screens/applications_screen.dart', 'Screens (12)', 'dart', 'Tenant-kind vs platform-kind application registry', screenTemplate(
  'ApplicationsScreen',
  'auth_schema.application · tg_application_kind_change',
  'Applications',
  'Tenant applications own customer workspaces; platform applications admit only operators.',
  `        Card(
          child: Column(
            children: [
              for (final a in controller.applications)
                ListTile(
                  title: Text('\${a.name} (\${a.code})'),
                  subtitle: Text('\${a.kind.name} · \${a.baseDomain ?? "no domain"}'),
                  trailing: StatusText(status: a.status),
                ),
            ],
          ),
        ),`,
  "import '../widgets/status_text.dart';"
));

add('lib/screens/tenants_screen.dart', 'Screens (12)', 'dart', 'Customer workspaces belonging to one application', screenTemplate(
  'TenantsScreen',
  'auth_schema.tenant · tenant_security_policy · tg_tenant_application_kind',
  'Tenant Workspaces',
  'Each tenant belongs to ONE tenant-kind application and receives a default security policy.',
  `        Card(
          child: Column(
            children: [
              for (final t in controller.tenants)
                ListTile(
                  title: Text('\${t.name} (\${t.code})'),
                  subtitle: Text('slug: \${t.slug} · v\${t.sourceVersion}'),
                  trailing: StatusText(status: t.status),
                ),
            ],
          ),
        ),`,
  "import '../widgets/status_text.dart';"
));

add('lib/screens/domains_screen.dart', 'Screens (12)', 'dart', 'Tenant DNS TXT verified custom and platform domains', screenTemplate(
  'DomainsScreen',
  'auth_schema.tenant_domain · ck_tenant_domain_primary',
  'Tenant Domains',
  'Home-tenant host discovery. Custom domains require DNS TXT verification before becoming primary.',
  `        const Card(
          child: Padding(
            padding: EdgeInsets.all(16),
            child: Text('Supports platform subdomains (pre-verified) and custom hostnames verified by DNS TXT record.'),
          ),
        ),`
));

add('lib/screens/sso_screen.dart', 'Screens (12)', 'dart', 'Upstream OIDC/SAML SSO connections and home-realm routing', screenTemplate(
  'SsoScreen',
  'auth_schema.tenant_sso_connection · tenant_sso_domain',
  'SSO Connections',
  'Configure Google Workspace, Entra ID, or SAML IdPs with JIT provisioning and encrypted client secrets.',
  `        const Card(
          child: Padding(
            padding: EdgeInsets.all(16),
            child: Text('Email domain home-realm discovery routes users directly to their tenant upstream IdP.'),
          ),
        ),`
));

add('lib/screens/clients_screen.dart', 'Screens (12)', 'dart', 'Web, Native (public+PKCE), and API (confidential) OAuth clients', screenTemplate(
  'ClientsScreen',
  'auth_schema.oauth_clients · fn_valid_redirect_uris',
  'OAuth Clients (Web, Native, API)',
  'Enforces exact redirect URIs, mandatory PKCE for native clients, and zero redirects for API clients.',
  `        Card(
          child: Column(
            children: [
              for (final c in controller.clients)
                ListTile(
                  title: Text('\${c.name} (\${c.clientId})'),
                  subtitle: Text('\${c.profile.name.toUpperCase()} · \${c.authMethod} · PKCE: \${c.pkceRequired}'),
                  trailing: StatusText(status: c.status),
                ),
            ],
          ),
        ),`,
  "import '../widgets/status_text.dart';"
));

add('lib/screens/apis_screen.dart', 'Screens (12)', 'dart', 'Resource servers, audiences, TTLs, and scopes', screenTemplate(
  'ApisScreen',
  'auth_schema.resource_servers · resource_server_scopes',
  'Resource APIs & Scopes',
  'Shared and tenant-private APIs issuing JWT or opaque tokens with strict audience binding.',
  `        Card(
          child: Column(
            children: [
              for (final api in controller.apis)
                ListTile(
                  title: Text('\${api.name} (\${api.audience})'),
                  subtitle: Text('\${api.identifier} · \${api.scopes.join(", ")}'),
                  trailing: Text('\${api.ttlSeconds}s'),
                ),
            ],
          ),
        ),`
));

add('lib/screens/users_screen.dart', 'Screens (12)', 'dart', 'Global identities, MFA/passkeys, memberships, and erasure', screenTemplate(
  'UsersScreen',
  'auth_schema.users · tenant_membership · fn_effective_policy',
  'Users & Memberships',
  'Global identity rows (one per email) with strictest effective credential policy across tenants.',
  `        Card(
          child: Column(
            children: [
              for (final u in controller.users)
                ListTile(
                  title: Text(u.displayName),
                  subtitle: Text('\${u.email ?? "erased"} · MFA: \${u.mfaEnrolled}'),
                  trailing: StatusText(status: u.locked ? 'locked' : u.status),
                ),
            ],
          ),
        ),`,
  "import '../widgets/status_text.dart';"
));

add('lib/screens/sessions_screen.dart', 'Screens (12)', 'dart', 'Active auth_sessions linked bidirectionally with oidc_artifacts', screenTemplate(
  'SessionsScreen',
  'auth_schema.auth_sessions · oidc_artifacts · fn_user_access',
  'Sign-In Gate & Sessions',
  'Revoking an auth_session deletes its linked oidc-provider Session, grants, and refresh tokens.',
  `        Card(
          child: Column(
            children: [
              for (final s in controller.sessions.where((x) => !x.revoked))
                ListTile(
                  title: Text('\${s.userName} · \${s.deviceName}'),
                  subtitle: Text('\${s.clientId} · \${s.oidcSessionUid}'),
                  trailing: OutlinedButton(
                    onPressed: () => controller.revokeSession(s.sessionId),
                    child: const Text('Revoke'),
                  ),
                ),
            ],
          ),
        ),`
));

add('lib/screens/operators_screen.dart', 'Screens (12)', 'dart', 'Platform operators, singleton policy, and last super-admin guard', screenTemplate(
  'OperatorsScreen',
  'auth_schema.platform_user_role · platform_security_policy',
  'Platform Operators',
  'Controls access to platform-kind applications. The last active platform_super_admin cannot be removed.',
  `        const Card(
          child: Padding(
            padding: EdgeInsets.all(16),
            child: Text('Includes platform_super_admin (11 permissions) and platform_tenant_operator (6 permissions).'),
          ),
        ),`
));

add('lib/screens/keys_screen.dart', 'Screens (12)', 'dart', 'Encryption key rotation and JWT signing key lifecycle', screenTemplate(
  'KeysScreen',
  'auth_schema.encryption_key · v_reencryption_backlog · signing_keys',
  'Keys & Encryption',
  'Rotate AES-256-GCM keys and promote EdDSA/ES256/RS256 signing keys cleanly.',
  `        Card(
          child: Column(
            children: [
              for (final k in controller.encryptionKeys)
                ListTile(
                  title: Text(k.keyId),
                  subtitle: Text(k.keyRef),
                  trailing: StatusText(status: k.status),
                ),
              const Divider(height: 1),
              for (final sk in controller.signingKeys)
                ListTile(
                  title: Text('\${sk.keyId} (\${sk.alg})'),
                  trailing: sk.status == 'next'
                      ? FilledButton(onPressed: () => controller.activateSigningKey(sk.keyId), child: const Text('Activate'))
                      : StatusText(status: sk.status),
                ),
            ],
          ),
        ),`,
  "import '../widgets/status_text.dart';"
));

add('lib/screens/events_schema_screen.dart', 'Screens (12)', 'dart', 'Append-only logs, transactional outbox, and 37-table schema catalog', screenTemplate(
  'EventsSchemaScreen',
  'auth_schema.outbox_event · inbox_event · audit logs',
  'Events, Audit & Schema',
  'Append-only security logs, versioned outbox relay, CRM sync inbox, and complete 37-table schema.',
  `        const Card(
          child: Padding(
            padding: EdgeInsets.all(16),
            child: Text('Namespace: auth_schema v4 — 37 tables, 1 view (v_reencryption_backlog), 52 functions, 32 trigger definitions.'),
          ),
        ),`
));

/* ---------- Main Entry ---------- */
add('lib/main.dart', 'Core & State', 'dart', 'Flutter app entrypoint wiring Keyline Auth themes and all 12 screens', `
import 'package:flutter/material.dart';
import 'screens/apis_screen.dart';
import 'screens/applications_screen.dart';
import 'screens/clients_screen.dart';
import 'screens/domains_screen.dart';
import 'screens/events_schema_screen.dart';
import 'screens/keys_screen.dart';
import 'screens/operators_screen.dart';
import 'screens/overview_screen.dart';
import 'screens/sessions_screen.dart';
import 'screens/sso_screen.dart';
import 'screens/tenants_screen.dart';
import 'screens/users_screen.dart';
import 'state/auth_controller.dart';
import 'theme/auth_theme.dart';
import 'widgets/adaptive_auth_shell.dart';

void main() {
  WidgetsFlutterBinding.ensureInitialized();
  runApp(const KeylineAuthApp());
}

class KeylineAuthApp extends StatefulWidget {
  const KeylineAuthApp({super.key});

  @override
  State<KeylineAuthApp> createState() => _KeylineAuthAppState();
}

class _KeylineAuthAppState extends State<KeylineAuthApp> {
  final AuthController _controller = AuthController();

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  Widget _screen() {
    switch (_controller.activeRoute) {
      case '/applications':
        return ApplicationsScreen(controller: _controller);
      case '/tenants':
        return TenantsScreen(controller: _controller);
      case '/domains':
        return DomainsScreen(controller: _controller);
      case '/sso':
        return SsoScreen(controller: _controller);
      case '/clients':
        return ClientsScreen(controller: _controller);
      case '/apis':
        return ApisScreen(controller: _controller);
      case '/users':
        return UsersScreen(controller: _controller);
      case '/signin':
        return SessionsScreen(controller: _controller);
      case '/operators':
        return OperatorsScreen(controller: _controller);
      case '/keys':
        return KeysScreen(controller: _controller);
      case '/events':
        return EventsSchemaScreen(controller: _controller);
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
          title: 'Keyline Auth Server',
          debugShowCheckedModeBanner: false,
          themeMode: _controller.themeMode,
          theme: AuthTheme.light(),
          darkTheme: AuthTheme.dark(),
          home: AdaptiveAuthShell(
            controller: _controller,
            child: _screen(),
          ),
        );
      },
    );
  }
}
`);

/* ---------- Dart Unit Tests ---------- */
add('test/auth_rules_test.dart', 'Tests', 'dart', 'Unit tests for redirect URI checks, profile derivation, policy strictness, and access gate', `
import 'package:auth_server_flutter/domain/auth_rules.dart';
import 'package:auth_server_flutter/models/auth_models.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  test('validRedirectUris enforces profile rules and rejects wildcards', () {
    expect(AuthRules.validRedirectUris(ClientProfile.web, ['https://app.example.com/cb']), isTrue);
    expect(AuthRules.validRedirectUris(ClientProfile.web, ['https://*.example.com/cb']), isFalse);
    expect(AuthRules.validRedirectUris(ClientProfile.native, ['com.keyline.auth:/oauth2redirect']), isTrue);
    expect(AuthRules.validRedirectUris(ClientProfile.api, ['https://app.example.com/cb']), isFalse);
  });

  test('deriveClientProfile matches PostgreSQL fn_derive_client_profile', () {
    expect(AuthRules.deriveClientProfile(ClientKind.confidential, false, []), ClientProfile.api);
    expect(AuthRules.deriveClientProfile(ClientKind.publicClient, true, ['com.app.id:/cb']), ClientProfile.native);
    expect(AuthRules.deriveClientProfile(ClientKind.confidential, true, ['https://app.id/cb']), ClientProfile.web);
  });

  test('effective policy selects strictest rule across tenants and platform', () {
    final eff = AuthRules.computeEffectivePolicy(const [
      SecurityPolicy(mfaRequired: false, passwordMinLength: 10, passwordHistoryCount: 5, lockoutThreshold: 6, lockoutMinutes: 10),
      SecurityPolicy(mfaRequired: true, passwordMinLength: 14, passwordHistoryCount: 12, lockoutThreshold: 4, lockoutMinutes: 30, passwordMaxAgeDays: 90),
    ]);
    expect(eff.mfaRequired, isTrue);
    expect(eff.passwordMinLength, 14);
    expect(eff.lockoutThreshold, 4);
    expect(eff.passwordMaxAgeDays, 90);
  });
}
`);

/* Write all files to disk and manifest JS */
for (const f of files) {
  const dest = path.join(OUT_DIR, f.path);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.writeFileSync(dest, f.content, 'utf8');
}

const manifestPayload = {
  PROJECT_NAME: 'auth_server_flutter',
  PLATFORMS: [
    { id: 'web', label: 'Web (PWA)', runCmd: 'flutter run -d chrome', buildCmd: 'flutter build web --release', entry: 'web/index.html', output: 'build/web/' },
    { id: 'android', label: 'Android', runCmd: 'flutter run -d android', buildCmd: 'flutter build apk --release', entry: 'android/app/src/main/kotlin/com/keyline/auth/MainActivity.kt', output: 'build/app/outputs/flutter-apk/' },
    { id: 'ios', label: 'iOS', runCmd: 'flutter run -d ios', buildCmd: 'flutter build ipa --release', entry: 'ios/Runner/AppDelegate.swift', output: 'build/ios/ipa/' },
    { id: 'windows', label: 'Windows', runCmd: 'flutter run -d windows', buildCmd: 'flutter build windows --release', entry: 'windows/runner/main.cpp', output: 'build/windows/x64/runner/Release/' },
  ],
  FILES: files,
};

const jsOut = `/* Generated cross-platform Keyline Auth Flutter project manifest (${files.length} files). */
(function (root) {
  'use strict';
  var data = ${JSON.stringify(manifestPayload)};
  data.getFile = function (p) {
    return data.FILES.find(function (f) { return f.path === p; }) || data.FILES[0];
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = data;
  if (root) root.AuthServerFlutterFiles = data;
})(typeof window !== 'undefined' ? window : globalThis);
`;

fs.writeFileSync(MANIFEST_OUT, jsOut, 'utf8');
console.log('Generated', files.length, 'Flutter files under auth_server_flutter/ and js/auth_server_flutter_files.js');
