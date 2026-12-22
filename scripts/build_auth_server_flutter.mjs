#!/usr/bin/env node
/* Generates both /auth_server_flutter/ on disk and /js/auth_server_flutter_files.js manifest */
import fs from 'node:fs';
import path from 'node:path';
import { addAuthWidgets } from './auth_widgets.mjs';
import { addAuthCoreScreens } from './auth_screens_core.mjs';
import { addAuthSecurityScreens } from './auth_screens_security.mjs';
import { addAuthWorkflowsScreen } from './auth_workflows_screen.mjs';

const ROOT = process.cwd();
const OUT_DIR = path.join(ROOT, 'auth_server_flutter');
const MANIFEST_OUT = path.join(ROOT, 'js', 'auth_server_flutter_files.js');

const files = [];
function add(relPath, group, lang, summary, content) {
  files.push({ path: relPath, group, lang, summary, content: content.trimStart() });
}

/* ---------- Config & Docs ---------- */
add('pubspec.yaml', 'Config', 'yaml', 'Flutter 3.27+ multi-channel package manifest (Web, Android, iOS, Windows)', `
name: auth_server_flutter
description: Keyline Auth — Central multi-tenant OAuth 2.0 / OIDC identity server console with visual workflows builder supporting Web, Android, iOS, and Windows modeled on auth_schema v4.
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

add('README.md', 'Config', 'markdown', 'Setup, test, and release build guide for Web, Android, iOS, and Windows (15 screens)', `
# Keyline Auth — Multi-Channel Flutter Identity Server Console

Stylish, responsive, multi-color Flutter 3.27+ application modeled on \`auth_schema\` v4 (37 tables, 1 view, 52 functions, 32 trigger definitions) plus an interactive visual Workflow Builder.

## Supported Channels
- **Web (PWA / Chrome / Edge)**: \`flutter run -d chrome\` / \`flutter build web --release\`
- **Android (Phone & Tablet)**: \`flutter run -d android\` / \`flutter build apk --release\`
- **iOS (iPhone & iPad)**: \`flutter run -d ios\` / \`flutter build ipa --release\`
- **Windows (Desktop)**: \`flutter run -d windows\` / \`flutter build windows --release\`

## Included Modules (15 Screens)
1. **Overview** — Hero banner, KPI cards, 4-step identity topology, mini bar chart & live feed
2. **Applications** — \`tenant\` vs \`platform\` registry with active context switching
3. **Tenants & Security Policies** — Workspaces, CRM versions & per-tenant policy editor
4. **Domains (DNS)** — Custom DNS TXT verification & primary hostname rule
5. **SSO Connections** — OIDC / SAML 2.0 upstream IdPs & home-realm domains
6. **OAuth Clients** — \`web\`, \`native\` (public+PKCE), and \`api\` (M2M) with secret rotation & API links
7. **Resource APIs & Scopes** — JWT/opaque token format, TTL, audience & granular scopes
8. **OIDC Configuration** — Issuer endpoints, signing algorithm, token TTL sliders & live discovery JSON
9. **Users & Memberships** — Global identities, strictest effective policy, unlock & GDPR erasure
10. **Credentials & MFA** — Argon2id passwords, WebAuthn Passkeys, TOTP & recovery codes
11. **Sign-In Gate & Sessions** — Live \`fn_user_access\` simulator, lockout & session revocation
12. **Operators & RBAC** — Singleton policy, last super-admin guard & 11-code permission matrix
13. **Keys & Encryption** — AES-256-GCM rotation, live backlog drain & JWKS signing key lifecycle
14. **Workflows Builder** — Interactive draggable node-graph, bezier YES/NO edges, inspector, dry-run & JSON
15. **Events, Outbox & Schema** — Audit stream, CRM sync relay & 37-table \`auth_schema v4\` catalog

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
  "background_color": "#0F172A",
  "theme_color": "#4F46E5",
  "description": "Central OAuth 2.0 / OIDC identity server for applications, tenants, clients, users, and workflows."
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

add('lib/theme/auth_theme.dart', 'Core & State', 'dart', 'Multi-color vibrant Material 3 light & dark themes using CardThemeData, DialogThemeData & TabBarThemeData (Flutter 3.27+)', `
import 'package:flutter/material.dart';

class AuthPalette {
  const AuthPalette._();

  static const Color indigo = Color(0xFF4F46E5);
  static const Color indigoDeep = Color(0xFF312E81);
  static const Color violet = Color(0xFF7C3AED);
  static const Color sky = Color(0xFF0284C7);
  static const Color cyan = Color(0xFF06B6D4);
  static const Color teal = Color(0xFF0D9488);
  static const Color emerald = Color(0xFF059669);
  static const Color amber = Color(0xFFD97706);
  static const Color rose = Color(0xFFE11D48);

  static const Color ok = emerald;
  static const Color warn = amber;
  static const Color danger = rose;
  static const Color info = sky;

  static const Color canvasLight = Color(0xFFF4F6FB);
  static const Color surfaceLight = Color(0xFFFFFFFF);
  static const Color borderLight = Color(0xFFE2E8F0);
  static const Color inkLight = Color(0xFF0F172A);

  static const Color canvasDark = Color(0xFF090D16);
  static const Color surfaceDark = Color(0xFF111827);
  static const Color borderDark = Color(0xFF1F2A3E);
  static const Color inkDark = Color(0xFFF1F5F9);

  static const LinearGradient heroIndigoViolet = LinearGradient(
    begin: Alignment.topLeft,
    end: Alignment.bottomRight,
    colors: [Color(0xFF312E81), Color(0xFF4F46E5), Color(0xFF7C3AED)],
  );
}

class AuthTheme {
  const AuthTheme._();

  static ThemeData light() {
    final scheme = ColorScheme.fromSeed(
      seedColor: AuthPalette.indigo,
      brightness: Brightness.light,
      primary: AuthPalette.indigo,
      secondary: AuthPalette.violet,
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
          borderRadius: BorderRadius.circular(14),
          side: const BorderSide(color: AuthPalette.borderLight),
        ),
      ),
      dialogTheme: DialogThemeData(
        backgroundColor: AuthPalette.surfaceLight,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(18)),
      ),
      tabBarTheme: const TabBarThemeData(
        labelColor: AuthPalette.indigo,
        indicatorColor: AuthPalette.indigo,
      ),
      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        fillColor: const Color(0xFFF8FAFC),
        border: OutlineInputBorder(borderRadius: BorderRadius.circular(10), borderSide: const BorderSide(color: AuthPalette.borderLight)),
        enabledBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(10), borderSide: const BorderSide(color: AuthPalette.borderLight)),
        focusedBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(10), borderSide: const BorderSide(color: AuthPalette.indigo, width: 1.6)),
        contentPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 12),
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
      seedColor: AuthPalette.indigo,
      brightness: Brightness.dark,
      primary: const Color(0xFF818CF8),
      secondary: const Color(0xFFA78BFA),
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
          borderRadius: BorderRadius.circular(14),
          side: const BorderSide(color: AuthPalette.borderDark),
        ),
      ),
      dialogTheme: DialogThemeData(
        backgroundColor: AuthPalette.surfaceDark,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(18)),
      ),
      tabBarTheme: const TabBarThemeData(
        labelColor: Color(0xFF818CF8),
        indicatorColor: Color(0xFF818CF8),
      ),
      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        fillColor: const Color(0xFF0D1422),
        border: OutlineInputBorder(borderRadius: BorderRadius.circular(10), borderSide: const BorderSide(color: AuthPalette.borderDark)),
        enabledBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(10), borderSide: const BorderSide(color: AuthPalette.borderDark)),
        focusedBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(10), borderSide: const BorderSide(color: Color(0xFF818CF8), width: 1.6)),
        contentPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 12),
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

add('lib/models/auth_models.dart', 'Core & State', 'dart', 'Complete immutable & mutable domain models for auth_schema v4 including OIDC, Credentials, MFA, Keys & Workflows', `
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
    this.description = '',
  });

  final String id;
  final String code;
  final String name;
  final ApplicationKind kind;
  final String? baseDomain;
  String status;
  final String description;
}

class AuthTenant {
  AuthTenant({
    required this.id,
    required this.applicationId,
    required this.code,
    required this.name,
    required this.slug,
    this.status = 'active',
    this.crmTenantId = 'crm-auto',
    this.sourceVersion = 1,
  });

  final String id;
  final String applicationId;
  final String code;
  final String name;
  final String slug;
  String status;
  final String crmTenantId;
  int sourceVersion;
}

class TenantDomain {
  TenantDomain({
    required this.id,
    required this.tenantId,
    required this.applicationId,
    required this.hostname,
    required this.domainType,
    this.isVerified = false,
    this.isPrimary = false,
  });

  final String id;
  final String tenantId;
  final String applicationId;
  final String hostname;
  final String domainType;
  bool isVerified;
  bool isPrimary;
}

class TenantSsoConnection {
  TenantSsoConnection({
    required this.id,
    required this.tenantId,
    required this.providerCode,
    required this.displayName,
    required this.protocol,
    required this.issuer,
    required this.emailDomains,
    required this.encryptionKeyId,
    this.enabled = true,
  });

  final String id;
  final String tenantId;
  final String providerCode;
  final String displayName;
  final String protocol;
  final String issuer;
  final List<String> emailDomains;
  String encryptionKeyId;
  bool enabled;
}

class SecurityPolicy {
  const SecurityPolicy({
    required this.mfaRequired,
    required this.passwordMinLength,
    required this.passwordHistoryCount,
    required this.lockoutThreshold,
    required this.lockoutMinutes,
    this.passwordMaxAgeDays,
    this.sessionIdleMinutes = 30,
    this.sessionMaxHours = 24,
    this.allowedLoginMethods = const ['password', 'passkey', 'sso', 'email_otp'],
  });

  final bool mfaRequired;
  final int passwordMinLength;
  final int passwordHistoryCount;
  final int lockoutThreshold;
  final int lockoutMinutes;
  final int? passwordMaxAgeDays;
  final int sessionIdleMinutes;
  final int sessionMaxHours;
  final List<String> allowedLoginMethods;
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
    List<String>? linkedApiIds,
  }) : linkedApiIds = linkedApiIds ?? [];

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
  final List<String> linkedApiIds;
}

class ResourceApi {
  ResourceApi({
    required this.id,
    required this.applicationId,
    this.tenantId,
    required this.name,
    required this.identifier,
    required this.audience,
    required this.ttlSeconds,
    required this.tokenFormat,
    List<String>? scopes,
  }) : scopes = scopes ?? [];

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

class OidcConfig {
  OidcConfig({
    required this.issuer,
    required this.authorizationEndpoint,
    required this.tokenEndpoint,
    required this.userinfoEndpoint,
    required this.jwksUri,
    required this.backchannelLogoutEnabled,
    required this.pkceEnforced,
    required this.idTokenTtlSec,
    required this.accessTokenTtlSec,
    required this.refreshTokenTtlDays,
    required this.signingAlg,
    required this.supportedGrants,
    required this.supportedResponseTypes,
    required this.corsOrigins,
  });

  String issuer;
  String authorizationEndpoint;
  String tokenEndpoint;
  String userinfoEndpoint;
  String jwksUri;
  bool backchannelLogoutEnabled;
  bool pkceEnforced;
  int idTokenTtlSec;
  int accessTokenTtlSec;
  int refreshTokenTtlDays;
  String signingAlg;
  List<String> supportedGrants;
  List<String> supportedResponseTypes;
  List<String> corsOrigins;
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
    this.failedCount = 0,
    this.version = 1,
  });

  final String id;
  String? email;
  String displayName;
  String status;
  bool mfaEnrolled;
  bool hasPlatformRole;
  bool locked;
  int failedCount;
  int version;
}

class UserCredential {
  UserCredential({
    required this.id,
    required this.userId,
    required this.type,
    required this.label,
    required this.createdAt,
    required this.lastUsedAt,
    this.status = 'active',
  });

  final String id;
  final String userId;
  final String type;
  final String label;
  final String createdAt;
  String lastUsedAt;
  String status;
}

class UserMfaFactor {
  UserMfaFactor({
    required this.id,
    required this.userId,
    required this.factorType,
    required this.label,
    this.verified = true,
    this.isPrimary = false,
    this.status = 'active',
  });

  final String id;
  final String userId;
  final String factorType;
  final String label;
  bool verified;
  bool isPrimary;
  String status;
}

class TenantMembership {
  TenantMembership({
    required this.id,
    required this.userId,
    required this.applicationId,
    required this.tenantId,
    required this.source,
    this.isDefault = false,
    this.status = 'active',
  });

  final String id;
  final String userId;
  final String applicationId;
  final String tenantId;
  final String source;
  bool isDefault;
  String status;
}

class PlatformOperatorRole {
  PlatformOperatorRole({
    required this.userId,
    required this.roleCode,
    required this.reason,
    required this.expiresAt,
  });

  final String userId;
  final String roleCode;
  final String reason;
  final String expiresAt;
}

class AuthSessionRecord {
  AuthSessionRecord({
    required this.sessionId,
    required this.userId,
    required this.userName,
    required this.applicationId,
    this.tenantId,
    required this.clientId,
    required this.deviceName,
    required this.ipAddress,
    required this.oidcSessionUid,
    required this.amr,
    this.revoked = false,
  });

  final String sessionId;
  final String userId;
  final String userName;
  final String applicationId;
  final String? tenantId;
  final String clientId;
  final String deviceName;
  final String ipAddress;
  final String oidcSessionUid;
  final List<String> amr;
  bool revoked;
}

class LoginAttemptRecord {
  LoginAttemptRecord({
    required this.email,
    required this.method,
    required this.clientId,
    required this.succeeded,
    this.failureReason,
    required this.timestamp,
  });

  final String email;
  final String method;
  final String clientId;
  final bool succeeded;
  final String? failureReason;
  final String timestamp;
}

class EncryptionKeyEntry {
  EncryptionKeyEntry({
    required this.keyId,
    required this.keyRef,
    required this.algorithm,
    required this.status,
  });

  final String keyId;
  final String keyRef;
  final String algorithm;
  String status;
}

class SigningKeyEntry {
  SigningKeyEntry({
    required this.keyId,
    required this.alg,
    required this.privateRef,
    this.encryptionKeyId,
    required this.publicJwkPreview,
    required this.status,
  });

  final String keyId;
  final String alg;
  final String privateRef;
  String? encryptionKeyId;
  final String publicJwkPreview;
  String status;
}

class ReencryptionBacklogItem {
  const ReencryptionBacklogItem({
    required this.tableName,
    required this.encryptionKeyId,
    required this.keyStatus,
    required this.rowCount,
  });

  final String tableName;
  final String encryptionKeyId;
  final String keyStatus;
  final int rowCount;
}

class SecurityEventLog {
  const SecurityEventLog({
    required this.eventType,
    required this.userLabel,
    required this.details,
    required this.occurredAt,
  });

  final String eventType;
  final String userLabel;
  final String details;
  final String occurredAt;
}

class OutboxEventLog {
  OutboxEventLog({
    required this.eventType,
    required this.aggregateType,
    required this.version,
    required this.payload,
    this.published = false,
  });

  final String eventType;
  final String aggregateType;
  final int version;
  final String payload;
  bool published;
}

/* ---------- Visual Workflow Engine Models ---------- */
class WorkflowNode {
  WorkflowNode({
    required this.id,
    required this.type,
    required this.label,
    required this.subtitle,
    required this.x,
    required this.y,
    this.field = '',
    this.op = 'eq',
    this.compareValue = '',
  });

  final String id;
  final String type;
  String label;
  String subtitle;
  double x;
  double y;
  String field;
  String op;
  String compareValue;

  Map<String, dynamic> toJson() => {
        'id': id,
        'type': type,
        'label': label,
        'subtitle': subtitle,
        'x': x.round(),
        'y': y.round(),
        if (field.isNotEmpty) 'field': field,
        if (field.isNotEmpty) 'op': op,
        if (compareValue.isNotEmpty) 'compareValue': compareValue,
      };
}

class WorkflowEdge {
  WorkflowEdge({
    required this.id,
    required this.from,
    required this.to,
    this.port = 'next',
  });

  final String id;
  final String from;
  final String to;
  final String port;

  Map<String, dynamic> toJson() => {
        'id': id,
        'from': from,
        'to': to,
        'port': port,
      };
}

class AuthWorkflow {
  AuthWorkflow({
    required this.id,
    required this.name,
    required this.description,
    required this.entity,
    required this.event,
    this.priority = 10,
    this.enabled = true,
    List<WorkflowNode>? nodes,
    List<WorkflowEdge>? edges,
  })  : nodes = nodes ?? [],
        edges = edges ?? [];

  final String id;
  String name;
  String description;
  final String entity;
  final String event;
  int priority;
  bool enabled;
  final List<WorkflowNode> nodes;
  final List<WorkflowEdge> edges;

  Map<String, dynamic> toJson() => {
        'id': id,
        'name': name,
        'description': description,
        'entity': entity,
        'event': event,
        'priority': priority,
        'enabled': enabled,
        'nodes': nodes.map((n) => n.toJson()).toList(),
        'edges': edges.map((e) => e.toJson()).toList(),
      };
}

class WorkflowStepTrace {
  const WorkflowStepTrace({
    required this.nodeId,
    required this.nodeType,
    required this.label,
    required this.detail,
  });

  final String nodeId;
  final String nodeType;
  final String label;
  final String detail;
}

class WorkflowRunResult {
  const WorkflowRunResult({
    required this.workflowId,
    required this.workflowName,
    required this.blocked,
    required this.summary,
    required this.steps,
    required this.nodeStatuses,
    required this.edgeStatuses,
    required this.timestamp,
  });

  final String workflowId;
  final String workflowName;
  final bool blocked;
  final String summary;
  final List<WorkflowStepTrace> steps;
  final Map<String, String> nodeStatuses;
  final Map<String, String> edgeStatuses;
  final String timestamp;
}
`);

add('lib/domain/auth_rules.dart', 'Core & State', 'dart', 'Pure domain validators, policy merger, sign-in gate, backlog view & visual workflow engine', `
import '../models/auth_models.dart';

class AccessDecision {
  const AccessDecision({
    required this.allowed,
    required this.code,
    required this.detail,
  });

  final bool allowed;
  final String code;
  final String detail;
}

class AuthRules {
  const AuthRules._();

  static bool validRedirectUris(ClientProfile profile, List<String> uris) {
    if (profile == ClientProfile.api) return uris.isEmpty;
    if (uris.isEmpty) return false;
    for (final raw in uris) {
      final u = raw.trim();
      if (u.isEmpty || u.contains('*') || u.contains('#')) return false;
      final parsed = Uri.tryParse(u);
      if (parsed == null || parsed.scheme.isEmpty) return false;
      if (profile == ClientProfile.web) {
        final isHttps = parsed.scheme == 'https';
        final isLoopback = parsed.scheme == 'http' && (parsed.host == 'localhost' || parsed.host == '127.0.0.1');
        if (!isHttps && !isLoopback) return false;
      }
      if (profile == ClientProfile.native) {
        final isLoopback = parsed.scheme == 'http' && (parsed.host == '127.0.0.1' || parsed.host == 'localhost');
        final isCustom = parsed.scheme != 'http' && parsed.scheme != 'https';
        if (!isLoopback && !isCustom) return false;
      }
    }
    return true;
  }

  static ClientProfile deriveClientProfile(ClientKind kind, bool pkce, List<String> redirectUris) {
    if (kind == ClientKind.confidential && redirectUris.isEmpty) return ClientProfile.api;
    if (kind == ClientKind.publicClient || pkce && redirectUris.any((u) => !u.startsWith('https://'))) {
      return ClientProfile.native;
    }
    return ClientProfile.web;
  }

  static SecurityPolicy computeEffectivePolicy(List<SecurityPolicy> policies) {
    if (policies.isEmpty) {
      return const SecurityPolicy(
        mfaRequired: false,
        passwordMinLength: 10,
        passwordHistoryCount: 5,
        lockoutThreshold: 5,
        lockoutMinutes: 15,
      );
    }
    bool mfa = false;
    int minLen = 8;
    int hist = 0;
    int lockT = 999;
    int lockM = 1;
    int? maxAge;
    int idle = 9999;
    int maxH = 9999;
    for (final p in policies) {
      if (p.mfaRequired) mfa = true;
      if (p.passwordMinLength > minLen) minLen = p.passwordMinLength;
      if (p.passwordHistoryCount > hist) hist = p.passwordHistoryCount;
      if (p.lockoutThreshold < lockT) lockT = p.lockoutThreshold;
      if (p.lockoutMinutes > lockM) lockM = p.lockoutMinutes;
      if (p.passwordMaxAgeDays != null) {
        maxAge = maxAge == null ? p.passwordMaxAgeDays : (p.passwordMaxAgeDays! < maxAge ? p.passwordMaxAgeDays : maxAge);
      }
      if (p.sessionIdleMinutes < idle) idle = p.sessionIdleMinutes;
      if (p.sessionMaxHours < maxH) maxH = p.sessionMaxHours;
    }
    return SecurityPolicy(
      mfaRequired: mfa,
      passwordMinLength: minLen,
      passwordHistoryCount: hist,
      lockoutThreshold: lockT == 999 ? 5 : lockT,
      lockoutMinutes: lockM,
      passwordMaxAgeDays: maxAge,
      sessionIdleMinutes: idle == 9999 ? 30 : idle,
      sessionMaxHours: maxH == 9999 ? 24 : maxH,
    );
  }

  static AccessDecision evaluateAccess({
    required AuthUser user,
    required AuthApplication app,
    AuthTenant? tenant,
    required bool hasActiveMembership,
    required SecurityPolicy effectivePolicy,
  }) {
    if (user.status != 'active') {
      return const AccessDecision(allowed: false, code: 'user_inactive', detail: 'User account is suspended or erased.');
    }
    if (user.locked) {
      return const AccessDecision(allowed: false, code: 'account_locked', detail: 'Too many failed attempts; unlock required.');
    }
    if (app.status != 'active') {
      return const AccessDecision(allowed: false, code: 'app_suspended', detail: 'Target application is suspended.');
    }
    if (app.kind == ApplicationKind.platform && !user.hasPlatformRole) {
      return const AccessDecision(allowed: false, code: 'operator_only', detail: 'Platform applications allow operators only.');
    }
    if (tenant != null) {
      if (tenant.status != 'active') {
        return const AccessDecision(allowed: false, code: 'tenant_suspended', detail: 'Tenant workspace is suspended.');
      }
      if (!hasActiveMembership && !user.hasPlatformRole) {
        return const AccessDecision(allowed: false, code: 'no_membership', detail: 'No active tenant membership found.');
      }
    }
    if (effectivePolicy.mfaRequired && !user.mfaEnrolled) {
      return const AccessDecision(allowed: false, code: 'mfa_required', detail: 'Strictest effective policy requires MFA enrollment.');
    }
    return const AccessDecision(allowed: true, code: 'access_granted', detail: 'All application, tenant, lockout & MFA checks passed.');
  }

  static List<ReencryptionBacklogItem> computeReencryptionBacklog({
    required List<EncryptionKeyEntry> keys,
    required List<TenantSsoConnection> ssoConnections,
    required List<OAuthClient> clients,
    required List<SigningKeyEntry> signingKeys,
  }) {
    final keyStatusMap = <String, String>{for (final k in keys) k.keyId: k.status};
    final out = <ReencryptionBacklogItem>[];

    void tally(String tableName, Iterable<String?> ids) {
      final counts = <String, int>{};
      for (final id in ids) {
        if (id == null) continue;
        final st = keyStatusMap[id] ?? 'unknown';
        if (st != 'active') counts[id] = (counts[id] ?? 0) + 1;
      }
      counts.forEach((kId, count) {
        out.add(ReencryptionBacklogItem(
          tableName: tableName,
          encryptionKeyId: kId,
          keyStatus: keyStatusMap[kId] ?? 'unknown',
          rowCount: count,
        ));
      });
    }

    tally('tenant_sso_connections', ssoConnections.map((s) => s.encryptionKeyId));
    tally('oauth_clients', clients.map((c) => c.encryptionKeyId));
    tally('signing_keys', signingKeys.map((s) => s.encryptionKeyId));
    return out;
  }

  static List<String> validateWorkflow(AuthWorkflow wf) {
    final issues = <String>[];
    if (wf.name.trim().isEmpty) issues.add('Workflow name is required.');
    final triggers = wf.nodes.where((n) => n.type == 'trigger').toList();
    if (triggers.isEmpty) issues.add('Workflow must have a trigger node.');
    if (wf.edges.isEmpty && wf.nodes.length > 1) issues.add('Add edges to connect workflow nodes.');

    /* Cycle detection using DFS */
    final adj = <String, List<String>>{};
    for (final e in wf.edges) {
      adj.putIfAbsent(e.from, () => []).add(e.to);
    }
    final visiting = <String>{};
    final visited = <String>{};
    bool hasCycle(String id) {
      if (visiting.contains(id)) return true;
      if (visited.contains(id)) return false;
      visiting.add(id);
      for (final nxt in (adj[id] ?? const <String>[])) {
        if (hasCycle(nxt)) return true;
      }
      visiting.remove(id);
      visited.add(id);
      return false;
    }

    for (final n in wf.nodes) {
      if (hasCycle(n.id)) {
        issues.add('Cycle detected in workflow graph.');
        break;
      }
    }
    return issues;
  }

  static bool _evalCondition(WorkflowNode node, Map<String, dynamic> payload) {
    if (node.field.isEmpty) return true;
    final actual = payload[node.field];
    final targetRaw = node.compareValue;
    final actualStr = actual == null ? '' : actual.toString();
    final aNum = num.tryParse(actualStr);
    final tNum = num.tryParse(targetRaw);

    switch (node.op) {
      case 'neq':
        return actualStr.toLowerCase() != targetRaw.toLowerCase();
      case 'gt':
        return aNum != null && tNum != null && aNum > tNum;
      case 'gte':
        return aNum != null && tNum != null && aNum >= tNum;
      case 'lt':
        return aNum != null && tNum != null && aNum < tNum;
      case 'lte':
        return aNum != null && tNum != null && aNum <= tNum;
      default:
        return actualStr.toLowerCase() == targetRaw.toLowerCase();
    }
  }

  static WorkflowRunResult simulateWorkflow(AuthWorkflow wf, Map<String, dynamic> payload) {
    final nodeMap = <String, WorkflowNode>{for (final n in wf.nodes) n.id: n};
    final nodeStatuses = <String, String>{};
    final edgeStatuses = <String, String>{for (final e in wf.edges) e.id: 'skipped'};
    final steps = <WorkflowStepTrace>[];
    bool blocked = false;
    String summary = 'Completed cleanly — all guard checks passed.';

    final trigger = wf.nodes.firstWhere((n) => n.type == 'trigger', orElse: () => wf.nodes.first);
    WorkflowNode? cur = trigger;
    final guard = <String>{};

    while (cur != null && !guard.contains(cur.id)) {
      guard.add(cur.id);
      if (cur.type == 'condition') {
        final matched = _evalCondition(cur, payload);
        nodeStatuses[cur.id] = 'ran';
        steps.add(WorkflowStepTrace(
          nodeId: cur.id,
          nodeType: cur.type,
          label: cur.label,
          detail: '\${cur.field} \${cur.op} \${cur.compareValue} => \${matched ? "YES" : "NO"}',
        ));
        final desiredPort = matched ? 'yes' : 'no';
        WorkflowEdge? outEdge;
        for (final e in wf.edges) {
          if (e.from == cur.id && e.port == desiredPort) {
            outEdge = e;
            break;
          }
        }
        if (outEdge == null) break;
        edgeStatuses[outEdge.id] = 'active';
        cur = nodeMap[outEdge.to];
        continue;
      }

      if (cur.type == 'block') {
        blocked = true;
        nodeStatuses[cur.id] = 'blocked';
        summary = cur.subtitle.isNotEmpty ? cur.subtitle : cur.label;
        steps.add(WorkflowStepTrace(nodeId: cur.id, nodeType: cur.type, label: cur.label, detail: 'ABORTED: \$summary'));
        break;
      }

      nodeStatuses[cur.id] = 'ran';
      steps.add(WorkflowStepTrace(
        nodeId: cur.id,
        nodeType: cur.type,
        label: cur.label,
        detail: cur.subtitle.isNotEmpty ? cur.subtitle : 'executed',
      ));

      WorkflowEdge? nextEdge;
      for (final e in wf.edges) {
        if (e.from == cur.id) {
          nextEdge = e;
          break;
        }
      }
      if (nextEdge == null) break;
      edgeStatuses[nextEdge.id] = 'active';
      cur = nodeMap[nextEdge.to];
    }

    final now = DateTime.now();
    final ts = '\${now.hour.toString().padLeft(2, "0")}:\${now.minute.toString().padLeft(2, "0")}:\${now.second.toString().padLeft(2, "0")}';
    return WorkflowRunResult(
      workflowId: wf.id,
      workflowName: wf.name,
      blocked: blocked,
      summary: summary,
      steps: steps,
      nodeStatuses: nodeStatuses,
      edgeStatuses: edgeStatuses,
      timestamp: ts,
    );
  }

  static void autoLayoutWorkflow(AuthWorkflow wf) {
    if (wf.nodes.isEmpty) return;
    final trigger = wf.nodes.firstWhere((n) => n.type == 'trigger', orElse: () => wf.nodes.first);
    final depth = <String, int>{trigger.id: 0};
    final queue = <String>[trigger.id];
    while (queue.isNotEmpty) {
      final cur = queue.removeAt(0);
      final d = depth[cur] ?? 0;
      for (final e in wf.edges.where((x) => x.from == cur)) {
        if (!depth.containsKey(e.to)) {
          depth[e.to] = d + 1;
          queue.add(e.to);
        }
      }
    }
    final cols = <int, List<WorkflowNode>>{};
    for (final n in wf.nodes) {
      final col = depth[n.id] ?? 1;
      cols.putIfAbsent(col, () => []).add(n);
    }
    cols.forEach((col, nodes) {
      for (var i = 0; i < nodes.length; i++) {
        nodes[i].x = 46.0 + col * 270.0;
        nodes[i].y = nodes.length == 1 ? 140.0 : (54.0 + i * 140.0);
      }
    });
  }
}
`);

add('lib/state/auth_controller.dart', 'Core & State', 'dart', 'Stateful ChangeNotifier controller backing all 15 Keyline Auth screens and the visual Workflow Builder', `
import 'package:flutter/material.dart';
import '../domain/auth_rules.dart';
import '../models/auth_models.dart';

class AuthController extends ChangeNotifier {
  AuthController() {
    _seed();
  }

  ThemeMode themeMode = ThemeMode.dark;
  String activeRoute = '/overview';
  String activeAppId = 'app-school';

  final List<AuthApplication> applications = [];
  final List<AuthTenant> tenants = [];
  final List<TenantDomain> domains = [];
  final List<TenantSsoConnection> ssoConnections = [];
  final Map<String, SecurityPolicy> tenantPolicies = {};
  final List<OAuthClient> clients = [];
  final List<ResourceApi> apis = [];
  late OidcConfig oidcConfig;
  final List<AuthUser> users = [];
  final List<UserCredential> credentials = [];
  final List<UserMfaFactor> mfaFactors = [];
  final List<TenantMembership> memberships = [];
  final List<PlatformOperatorRole> operatorRoles = [];
  final List<AuthSessionRecord> sessions = [];
  final List<LoginAttemptRecord> loginAttempts = [];
  final List<EncryptionKeyEntry> encryptionKeys = [];
  final List<SigningKeyEntry> signingKeys = [];
  final List<SecurityEventLog> securityEvents = [];
  final List<OutboxEventLog> outboxEvents = [];
  final List<AuthWorkflow> workflows = [];
  final List<WorkflowRunResult> workflowRuns = [];

  SecurityPolicy platformPolicy = const SecurityPolicy(
    mfaRequired: true,
    passwordMinLength: 14,
    passwordHistoryCount: 12,
    lockoutThreshold: 4,
    lockoutMinutes: 30,
    passwordMaxAgeDays: 90,
    sessionIdleMinutes: 20,
    sessionMaxHours: 12,
  );

  int _seq = 100;
  String _nextId(String prefix) => '\$prefix-\${_seq++}';
  String _stamp() {
    final now = DateTime.now();
    return '\${now.hour.toString().padLeft(2, "0")}:\${now.minute.toString().padLeft(2, "0")}:\${now.second.toString().padLeft(2, "0")}';
  }

  AuthApplication get activeApp => applications.firstWhere((a) => a.id == activeAppId, orElse: () => applications.first);

  List<ReencryptionBacklogItem> get reencryptionBacklog => AuthRules.computeReencryptionBacklog(
        keys: encryptionKeys,
        ssoConnections: ssoConnections,
        clients: clients,
        signingKeys: signingKeys,
      );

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

  void resetDemo() {
    applications.clear();
    tenants.clear();
    domains.clear();
    ssoConnections.clear();
    tenantPolicies.clear();
    clients.clear();
    apis.clear();
    users.clear();
    credentials.clear();
    mfaFactors.clear();
    memberships.clear();
    operatorRoles.clear();
    sessions.clear();
    loginAttempts.clear();
    encryptionKeys.clear();
    signingKeys.clear();
    securityEvents.clear();
    outboxEvents.clear();
    workflows.clear();
    workflowRuns.clear();
    _seed();
    activeAppId = applications.first.id;
    notifyListeners();
  }

  void _logEvent(String type, String user, String details) {
    securityEvents.insert(0, SecurityEventLog(eventType: type, userLabel: user, details: details, occurredAt: _stamp()));
  }

  void _seed() {
    applications.addAll([
      AuthApplication(
        id: 'app-school',
        code: 'school_saas',
        name: 'CampusGrid School SaaS',
        kind: ApplicationKind.tenant,
        baseDomain: 'campusgrid.app',
        description: 'Multi-tenant K-12 campus ERP, gradebooks, and guardian portals.',
      ),
      AuthApplication(
        id: 'app-crm',
        code: 'crm_cloud',
        name: 'RevenueCRM Cloud',
        kind: ApplicationKind.tenant,
        baseDomain: 'revenuecrm.io',
        description: 'B2B pipeline, billing, and customer success workspace.',
      ),
      AuthApplication(
        id: 'app-platform',
        code: 'platform_console',
        name: 'Keyline Platform Console',
        kind: ApplicationKind.platform,
        baseDomain: 'admin.keyline.io',
        description: 'Internal operator console — zero tenants allowed, mandatory MFA.',
      ),
    ]);

    tenants.addAll([
      AuthTenant(id: 'ten-oak', applicationId: 'app-school', code: 'oakridge_intl', name: 'Oakridge Intl Academy', slug: 'oakridge-intl', crmTenantId: 'crm-8821', sourceVersion: 4),
      AuthTenant(id: 'ten-west', applicationId: 'app-school', code: 'westside_prep', name: 'Westside Preparatory', slug: 'westside-prep', crmTenantId: 'crm-8834', sourceVersion: 2),
      AuthTenant(id: 'ten-hrz', applicationId: 'app-crm', code: 'horizon_rev', name: 'Horizon Revenue Corp', slug: 'horizon-rev', crmTenantId: 'crm-9102', sourceVersion: 1),
    ]);

    tenantPolicies['ten-oak'] = const SecurityPolicy(mfaRequired: true, passwordMinLength: 12, passwordHistoryCount: 8, lockoutThreshold: 5, lockoutMinutes: 15, sessionIdleMinutes: 30, sessionMaxHours: 24);
    tenantPolicies['ten-west'] = const SecurityPolicy(mfaRequired: false, passwordMinLength: 10, passwordHistoryCount: 5, lockoutThreshold: 6, lockoutMinutes: 10, sessionIdleMinutes: 45, sessionMaxHours: 48);
    tenantPolicies['ten-hrz'] = const SecurityPolicy(mfaRequired: true, passwordMinLength: 14, passwordHistoryCount: 10, lockoutThreshold: 4, lockoutMinutes: 30, sessionIdleMinutes: 20, sessionMaxHours: 12);

    domains.addAll([
      TenantDomain(id: 'dom-1', tenantId: 'ten-oak', applicationId: 'app-school', hostname: 'oakridge.campusgrid.app', domainType: 'platform', isVerified: true, isPrimary: true),
      TenantDomain(id: 'dom-2', tenantId: 'ten-oak', applicationId: 'app-school', hostname: 'sso.oakridge.edu', domainType: 'custom', isVerified: false, isPrimary: false),
      TenantDomain(id: 'dom-3', tenantId: 'ten-west', applicationId: 'app-school', hostname: 'westside.campusgrid.app', domainType: 'platform', isVerified: true, isPrimary: true),
      TenantDomain(id: 'dom-4', tenantId: 'ten-hrz', applicationId: 'app-crm', hostname: 'auth.horizonrev.com', domainType: 'custom', isVerified: true, isPrimary: true),
    ]);

    encryptionKeys.addAll([
      EncryptionKeyEntry(keyId: 'kms-2026-q4', keyRef: 'kms:arn:aws:kms:us-west-2:auth-key-2026q4', algorithm: 'AES-256-GCM', status: 'active'),
      EncryptionKeyEntry(keyId: 'kms-2025-legacy', keyRef: 'kms:arn:aws:kms:us-west-2:auth-key-2025', algorithm: 'AES-256-GCM', status: 'decrypt_only'),
    ]);

    signingKeys.addAll([
      SigningKeyEntry(keyId: 'jwks-2026-a', alg: 'RS256', privateRef: 'vault://keys/jwks-2026-a', encryptionKeyId: 'kms-2026-q4', publicJwkPreview: '{"kty":"RSA","kid":"jwks-2026-a","use":"sig","alg":"RS256"}', status: 'active'),
      SigningKeyEntry(keyId: 'jwks-2027-next', alg: 'ES256', privateRef: 'vault://keys/jwks-2027-next', encryptionKeyId: 'kms-2026-q4', publicJwkPreview: '{"kty":"EC","crv":"P-256","kid":"jwks-2027-next","alg":"ES256"}', status: 'next'),
      SigningKeyEntry(keyId: 'jwks-2025-old', alg: 'RS256', privateRef: 'vault://keys/jwks-2025-old', encryptionKeyId: 'kms-2025-legacy', publicJwkPreview: '{"kty":"RSA","kid":"jwks-2025-old","use":"sig","alg":"RS256"}', status: 'retiring'),
    ]);

    ssoConnections.addAll([
      TenantSsoConnection(id: 'sso-1', tenantId: 'ten-oak', providerCode: 'google', displayName: 'Google Workspace SSO', protocol: 'oidc', issuer: 'https://accounts.google.com', emailDomains: ['oakridge.edu'], encryptionKeyId: 'kms-2026-q4'),
      TenantSsoConnection(id: 'sso-2', tenantId: 'ten-west', providerCode: 'okta', displayName: 'Okta Workforce SAML', protocol: 'saml', issuer: 'https://westside.okta.com/sso/saml', emailDomains: ['westsideprep.org'], encryptionKeyId: 'kms-2025-legacy'),
      TenantSsoConnection(id: 'sso-3', tenantId: 'ten-hrz', providerCode: 'entra', displayName: 'Microsoft Entra ID', protocol: 'oidc', issuer: 'https://login.microsoftonline.com/common/v2.0', emailDomains: ['horizonrev.com'], encryptionKeyId: 'kms-2026-q4'),
    ]);

    apis.addAll([
      ResourceApi(id: 'api-school', applicationId: 'app-school', name: 'CampusGrid Core API', identifier: 'https://api.campusgrid.app/v2', audience: 'campusgrid-api', ttlSeconds: 600, tokenFormat: 'jwt', scopes: ['students:read', 'grades:write', 'attendance:mark']),
      ResourceApi(id: 'api-crm', applicationId: 'app-crm', name: 'RevenueCRM Billing API', identifier: 'https://api.revenuecrm.io/v1', audience: 'revenuecrm-api', ttlSeconds: 900, tokenFormat: 'jwt', scopes: ['deals:read', 'invoices:write']),
      ResourceApi(id: 'api-plat', applicationId: 'app-platform', name: 'Platform Control API', identifier: 'https://admin.keyline.io/internal', audience: 'keyline-control', ttlSeconds: 300, tokenFormat: 'opaque', scopes: ['keys:rotate', 'tenants:suspend']),
    ]);

    clients.addAll([
      OAuthClient(clientId: 'campusgrid-web', applicationId: 'app-school', name: 'CampusGrid Web Portal', profile: ClientProfile.web, kind: ClientKind.confidential, authMethod: 'client_secret_basic', pkceRequired: true, redirectUris: ['https://campusgrid.app/oauth/callback'], grantTypes: ['authorization_code', 'refresh_token'], encryptionKeyId: 'kms-2026-q4', linkedApiIds: ['api-school']),
      OAuthClient(clientId: 'campusgrid-flutter', applicationId: 'app-school', name: 'CampusGrid Flutter Native', profile: ClientProfile.native, kind: ClientKind.publicClient, authMethod: 'none', pkceRequired: true, redirectUris: ['com.keyline.auth:/oauth2redirect', 'http://127.0.0.1:43821/cb'], grantTypes: ['authorization_code', 'refresh_token'], linkedApiIds: ['api-school']),
      OAuthClient(clientId: 'crm-billing-sync', applicationId: 'app-crm', tenantId: 'ten-hrz', name: 'CRM Sync Daemon (M2M)', profile: ClientProfile.api, kind: ClientKind.confidential, authMethod: 'client_secret_post', pkceRequired: false, redirectUris: const [], grantTypes: ['client_credentials'], encryptionKeyId: 'kms-2025-legacy', linkedApiIds: ['api-crm']),
      OAuthClient(clientId: 'keyline-admin-web', applicationId: 'app-platform', name: 'Platform Admin Console', profile: ClientProfile.web, kind: ClientKind.confidential, authMethod: 'client_secret_basic', pkceRequired: true, redirectUris: ['https://admin.keyline.io/callback'], grantTypes: ['authorization_code'], encryptionKeyId: 'kms-2026-q4', linkedApiIds: ['api-plat']),
    ]);

    oidcConfig = OidcConfig(
      issuer: 'https://auth.keyline.io',
      authorizationEndpoint: 'https://auth.keyline.io/oauth2/authorize',
      tokenEndpoint: 'https://auth.keyline.io/oauth2/token',
      userinfoEndpoint: 'https://auth.keyline.io/oidc/userinfo',
      jwksUri: 'https://auth.keyline.io/.well-known/jwks.json',
      backchannelLogoutEnabled: true,
      pkceEnforced: true,
      idTokenTtlSec: 1800,
      accessTokenTtlSec: 600,
      refreshTokenTtlDays: 30,
      signingAlg: 'RS256',
      supportedGrants: ['authorization_code', 'refresh_token', 'client_credentials'],
      supportedResponseTypes: ['code'],
      corsOrigins: ['https://campusgrid.app', 'https://revenuecrm.io', 'https://admin.keyline.io'],
    );

    users.addAll([
      AuthUser(id: 'u-ops', email: 'maya.patel@keyline.io', displayName: 'Maya Patel', mfaEnrolled: true, hasPlatformRole: true, version: 3),
      AuthUser(id: 'u-op2', email: 'ops.backup@keyline.io', displayName: 'Liam OConnor', mfaEnrolled: false, hasPlatformRole: true, version: 1),
      AuthUser(id: 'u-priya', email: 'priya.nair@oakridge.edu', displayName: 'Priya Nair', mfaEnrolled: true, version: 2),
      AuthUser(id: 'u-dan', email: 'daniel.chen@westsideprep.org', displayName: 'Daniel Chen', mfaEnrolled: false, locked: true, failedCount: 6, version: 2),
      AuthUser(id: 'u-elena', email: 'elena.rossi@horizonrev.com', displayName: 'Elena Rossi', mfaEnrolled: true, version: 1),
    ]);

    memberships.addAll([
      TenantMembership(id: 'mem-1', userId: 'u-priya', applicationId: 'app-school', tenantId: 'ten-oak', source: 'sso', isDefault: true),
      TenantMembership(id: 'mem-2', userId: 'u-priya', applicationId: 'app-school', tenantId: 'ten-west', source: 'invite'),
      TenantMembership(id: 'mem-3', userId: 'u-dan', applicationId: 'app-school', tenantId: 'ten-west', source: 'signup', isDefault: true),
      TenantMembership(id: 'mem-4', userId: 'u-elena', applicationId: 'app-crm', tenantId: 'ten-hrz', source: 'crm_sync', isDefault: true),
    ]);

    operatorRoles.addAll([
      PlatformOperatorRole(userId: 'u-ops', roleCode: 'platform_super_admin', reason: 'Primary security owner', expiresAt: '2028-01-01'),
      PlatformOperatorRole(userId: 'u-op2', roleCode: 'platform_tenant_operator', reason: 'On-call rotation', expiresAt: '2027-06-30'),
    ]);

    credentials.addAll([
      UserCredential(id: 'cr-1', userId: 'u-ops', type: 'passkey', label: 'MacBook Pro Touch ID', createdAt: '2026-01-12', lastUsedAt: 'Today 08:42'),
      UserCredential(id: 'cr-2', userId: 'u-ops', type: 'password', label: 'Argon2id Password', createdAt: '2025-11-04', lastUsedAt: 'Yesterday'),
      UserCredential(id: 'cr-3', userId: 'u-priya', type: 'sso', label: 'Google Workspace Federated', createdAt: '2026-02-19', lastUsedAt: 'Today 08:15'),
      UserCredential(id: 'cr-4', userId: 'u-dan', type: 'password', label: 'Argon2id Password', createdAt: '2025-09-22', lastUsedAt: 'Today 07:58'),
      UserCredential(id: 'cr-5', userId: 'u-elena', type: 'passkey', label: 'YubiKey 5C NFC', createdAt: '2026-03-08', lastUsedAt: 'Today 08:30'),
    ]);

    mfaFactors.addAll([
      UserMfaFactor(id: 'mfa-1', userId: 'u-ops', factorType: 'passkey', label: 'MacBook Pro Touch ID', verified: true, isPrimary: true),
      UserMfaFactor(id: 'mfa-2', userId: 'u-ops', factorType: 'totp', label: '1Password TOTP Vault', verified: true),
      UserMfaFactor(id: 'mfa-3', userId: 'u-priya', factorType: 'totp', label: 'Google Authenticator', verified: true, isPrimary: true),
      UserMfaFactor(id: 'mfa-4', userId: 'u-elena', factorType: 'passkey', label: 'YubiKey 5C NFC', verified: true, isPrimary: true),
      UserMfaFactor(id: 'mfa-5', userId: 'u-elena', factorType: 'recovery_codes', label: '10 Printed Backup Codes', verified: false),
    ]);

    sessions.addAll([
      AuthSessionRecord(sessionId: 'sess-901', userId: 'u-ops', userName: 'Maya Patel', applicationId: 'app-platform', clientId: 'keyline-admin-web', deviceName: 'Chrome · Windows 11', ipAddress: '10.14.2.88', oidcSessionUid: 'sid-a84f', amr: ['pwd', 'webauthn']),
      AuthSessionRecord(sessionId: 'sess-902', userId: 'u-priya', userName: 'Priya Nair', applicationId: 'app-school', tenantId: 'ten-oak', clientId: 'campusgrid-flutter', deviceName: 'Pixel 9 · Android 15', ipAddress: '172.16.40.12', oidcSessionUid: 'sid-c32e', amr: ['sso', 'totp']),
      AuthSessionRecord(sessionId: 'sess-903', userId: 'u-elena', userName: 'Elena Rossi', applicationId: 'app-crm', tenantId: 'ten-hrz', clientId: 'crm-billing-sync', deviceName: 'iPad Pro · Safari', ipAddress: '198.51.100.7', oidcSessionUid: 'sid-e19a', amr: ['webauthn']),
    ]);

    loginAttempts.addAll([
      LoginAttemptRecord(email: 'maya.patel@keyline.io', method: 'passkey', clientId: 'keyline-admin-web', succeeded: true, timestamp: '08:42:10'),
      LoginAttemptRecord(email: 'priya.nair@oakridge.edu', method: 'sso', clientId: 'campusgrid-flutter', succeeded: true, timestamp: '08:15:44'),
      LoginAttemptRecord(email: 'daniel.chen@westsideprep.org', method: 'password', clientId: 'campusgrid-web', succeeded: false, failureReason: 'account_locked', timestamp: '07:58:02'),
      LoginAttemptRecord(email: 'ops.backup@keyline.io', method: 'password', clientId: 'keyline-admin-web', succeeded: false, failureReason: 'mfa_required', timestamp: '07:41:19'),
    ]);

    securityEvents.addAll([
      const SecurityEventLog(eventType: 'mfa_verified', userLabel: 'Maya Patel', details: 'WebAuthn Touch ID assertion verified for Platform Console', occurredAt: '08:42:10'),
      const SecurityEventLog(eventType: 'account_locked', userLabel: 'Daniel Chen', details: 'Exceeded 5 failed password attempts — locked for 15 min', occurredAt: '07:58:02'),
      const SecurityEventLog(eventType: 'key_rotated', userLabel: 'Maya Patel', details: 'Promoted kms-2026-q4 active; 3 legacy rows queued', occurredAt: '06:30:00'),
      const SecurityEventLog(eventType: 'client_linked', userLabel: 'Platform', details: 'Linked campusgrid-flutter to CampusGrid Core API', occurredAt: '05:12:41'),
    ]);

    outboxEvents.addAll([
      OutboxEventLog(eventType: 'tenant.updated', aggregateType: 'tenant', version: 4, payload: '{"slug":"oakridge-intl","mfa_required":true}', published: true),
      OutboxEventLog(eventType: 'user.locked', aggregateType: 'user', version: 2, payload: '{"email":"daniel.chen@westsideprep.org","fails":6}', published: false),
      OutboxEventLog(eventType: 'key.rotation_started', aggregateType: 'encryption_key', version: 1, payload: '{"new_key":"kms-2026-q4","backlog":3}', published: false),
    ]);

    /* 4 Seeded Visual Workflows matching the preview node-graph builder */
    workflows.addAll([
      AuthWorkflow(
        id: 'wf-mfa-guard',
        name: 'Require MFA for Platform Operators',
        description: 'Blocks any platform session creation when the operator has no verified MFA factor enrolled.',
        entity: 'auth_sessions',
        event: 'beforeCreate',
        priority: 1,
        nodes: [
          WorkflowNode(id: 'n1', type: 'trigger', label: 'Session Requested', subtitle: 'auth_sessions.beforeCreate', x: 42, y: 150),
          WorkflowNode(id: 'n2', type: 'condition', label: 'Has MFA Enrolled?', subtitle: 'mfa_enrolled == false', x: 310, y: 150, field: 'mfa_enrolled', op: 'eq', compareValue: 'false'),
          WorkflowNode(id: 'n3', type: 'block', label: 'Block Sign-In', subtitle: 'Operator MFA enrollment required', x: 590, y: 74),
          WorkflowNode(id: 'n4', type: 'auditLog', label: 'Log Verified Login', subtitle: 'Emit mfa_verified security event', x: 590, y: 230),
        ],
        edges: [
          WorkflowEdge(id: 'e1', from: 'n1', to: 'n2', port: 'next'),
          WorkflowEdge(id: 'e2', from: 'n2', to: 'n3', port: 'yes'),
          WorkflowEdge(id: 'e3', from: 'n2', to: 'n4', port: 'no'),
        ],
      ),
      AuthWorkflow(
        id: 'wf-bruteforce',
        name: 'Brute-Force Lockout & Alert',
        description: 'Automatically locks accounts after 5 failed attempts and notifies SOC webhook.',
        entity: 'login_attempts',
        event: 'afterCreate',
        priority: 2,
        nodes: [
          WorkflowNode(id: 'b1', type: 'trigger', label: 'Failed Login', subtitle: 'login_attempts.afterCreate', x: 42, y: 150),
          WorkflowNode(id: 'b2', type: 'condition', label: 'Fails >= 5?', subtitle: 'failed_count >= 5', x: 300, y: 150, field: 'failed_count', op: 'gte', compareValue: '5'),
          WorkflowNode(id: 'b3', type: 'setField', label: 'Set Locked Flag', subtitle: 'users.locked = true', x: 565, y: 74),
          WorkflowNode(id: 'b4', type: 'notify', label: 'Alert SOC Team', subtitle: 'PagerDuty + email warning', x: 825, y: 74),
          WorkflowNode(id: 'b5', type: 'auditLog', label: 'Record Attempt', subtitle: 'Append login_attempts row', x: 565, y: 230),
        ],
        edges: [
          WorkflowEdge(id: 'be1', from: 'b1', to: 'b2', port: 'next'),
          WorkflowEdge(id: 'be2', from: 'b2', to: 'b3', port: 'yes'),
          WorkflowEdge(id: 'be3', from: 'b3', to: 'b4', port: 'next'),
          WorkflowEdge(id: 'be4', from: 'b2', to: 'b5', port: 'no'),
        ],
      ),
      AuthWorkflow(
        id: 'wf-tenant-suspend',
        name: 'Tenant Suspend Session Cascade',
        description: 'Revokes tokens and triggers backchannel logout webhook whenever a tenant is suspended.',
        entity: 'tenants',
        event: 'afterUpdate',
        priority: 3,
        nodes: [
          WorkflowNode(id: 't1', type: 'trigger', label: 'Tenant Updated', subtitle: 'tenants.afterUpdate', x: 42, y: 150),
          WorkflowNode(id: 't2', type: 'condition', label: 'Status Suspended?', subtitle: 'status == suspended', x: 300, y: 150, field: 'status', op: 'eq', compareValue: 'suspended'),
          WorkflowNode(id: 't3', type: 'transform', label: 'Revoke Tokens', subtitle: 'Invalidate oidc_artifacts', x: 565, y: 74),
          WorkflowNode(id: 't4', type: 'webhook', label: 'Backchannel Logout', subtitle: 'POST /logout_token', x: 825, y: 74),
          WorkflowNode(id: 't5', type: 'auditLog', label: 'Sync CRM Outbox', subtitle: 'Emit tenant.updated event', x: 565, y: 230),
        ],
        edges: [
          WorkflowEdge(id: 'te1', from: 't1', to: 't2', port: 'next'),
          WorkflowEdge(id: 'te2', from: 't2', to: 't3', port: 'yes'),
          WorkflowEdge(id: 'te3', from: 't3', to: 't4', port: 'next'),
          WorkflowEdge(id: 'te4', from: 't2', to: 't5', port: 'no'),
        ],
      ),
      AuthWorkflow(
        id: 'wf-key-retire',
        name: 'Encryption Key Retire Guard',
        description: 'Prevents retiring an AES-256-GCM key while v_reencryption_backlog contains rows.',
        entity: 'encryption_keys',
        event: 'beforeUpdate',
        priority: 4,
        nodes: [
          WorkflowNode(id: 'k1', type: 'trigger', label: 'Retire Requested', subtitle: 'encryption_keys.beforeUpdate', x: 42, y: 150),
          WorkflowNode(id: 'k2', type: 'condition', label: 'Backlog > 0?', subtitle: 'backlog_rows > 0', x: 305, y: 150, field: 'backlog_rows', op: 'gt', compareValue: '0'),
          WorkflowNode(id: 'k3', type: 'block', label: 'Reject Retirement', subtitle: 'Re-encrypt backlog rows first', x: 580, y: 74),
          WorkflowNode(id: 'k4', type: 'auditLog', label: 'Allow Key Retire', subtitle: 'Mark status = retired', x: 580, y: 230),
        ],
        edges: [
          WorkflowEdge(id: 'ke1', from: 'k1', to: 'k2', port: 'next'),
          WorkflowEdge(id: 'ke2', from: 'k2', to: 'k3', port: 'yes'),
          WorkflowEdge(id: 'ke3', from: 'k2', to: 'k4', port: 'no'),
        ],
      ),
    ]);
  }

  /* ---------- Applications ---------- */
  void createApplication({required String code, required String name, required ApplicationKind kind, String? baseDomain, String description = ''}) {
    final app = AuthApplication(id: _nextId('app'), code: code, name: name, kind: kind, baseDomain: baseDomain, description: description);
    applications.add(app);
    _logEvent('app_created', 'Operator', 'Created \${kind.name} app \$name (\$code)');
    notifyListeners();
  }

  void setApplicationStatus(String id, String status) {
    final a = applications.firstWhere((x) => x.id == id);
    a.status = status;
    _logEvent('app_status', 'Operator', '\${a.name} set to \$status');
    notifyListeners();
  }

  /* ---------- Tenants & Policies ---------- */
  SecurityPolicy policyForTenant(String tenantId) =>
      tenantPolicies[tenantId] ??
      const SecurityPolicy(mfaRequired: false, passwordMinLength: 10, passwordHistoryCount: 5, lockoutThreshold: 5, lockoutMinutes: 15);

  String? createTenant({required String applicationId, required String name, required String code, required String slug}) {
    final app = applications.firstWhere((a) => a.id == applicationId);
    if (app.kind == ApplicationKind.platform) {
      return 'Trigger trg_tenants_require_tenant_app rejected: cannot create tenants under a platform application.';
    }
    if (name.isEmpty || code.isEmpty || slug.isEmpty) return 'Name, code, and slug are required.';
    final t = AuthTenant(id: _nextId('ten'), applicationId: applicationId, code: code, name: name, slug: slug);
    tenants.add(t);
    tenantPolicies[t.id] = const SecurityPolicy(mfaRequired: false, passwordMinLength: 12, passwordHistoryCount: 5, lockoutThreshold: 5, lockoutMinutes: 15);
    outboxEvents.insert(0, OutboxEventLog(eventType: 'tenant.created', aggregateType: 'tenant', version: 1, payload: '{"slug":"\$slug"}'));
    _logEvent('tenant_created', 'Operator', 'Created tenant \$name under \${app.name}');
    notifyListeners();
    return null;
  }

  void setTenantStatus(String id, String status) {
    final t = tenants.firstWhere((x) => x.id == id);
    t.status = status;
    t.sourceVersion++;
    if (status == 'suspended') {
      for (final s in sessions.where((s) => s.tenantId == id && !s.revoked)) {
        s.revoked = true;
      }
    }
    outboxEvents.insert(0, OutboxEventLog(eventType: 'tenant.updated', aggregateType: 'tenant', version: t.sourceVersion, payload: '{"slug":"\${t.slug}","status":"\$status"}'));
    _logEvent('tenant_status', 'Operator', 'Tenant \${t.name} set to \$status');
    notifyListeners();
  }

  void updateTenantPolicy(String tenantId, SecurityPolicy policy) {
    tenantPolicies[tenantId] = policy;
    _logEvent('policy_updated', 'Operator', 'Updated security policy for \$tenantId (MFA=\${policy.mfaRequired})');
    notifyListeners();
  }

  /* ---------- Domains ---------- */
  void addDomain({required String tenantId, required String hostname, required String domainType}) {
    final t = tenants.firstWhere((x) => x.id == tenantId);
    domains.add(TenantDomain(id: _nextId('dom'), tenantId: tenantId, applicationId: t.applicationId, hostname: hostname, domainType: domainType, isVerified: domainType == 'platform'));
    _logEvent('domain_added', 'Operator', 'Added \$hostname to \${t.name}');
    notifyListeners();
  }

  void verifyDomain(String id) {
    final d = domains.firstWhere((x) => x.id == id);
    d.isVerified = true;
    _logEvent('domain_verified', 'Operator', 'Verified DNS TXT for \${d.hostname}');
    notifyListeners();
  }

  void setPrimaryDomain(String id) {
    final d = domains.firstWhere((x) => x.id == id);
    for (final other in domains.where((x) => x.tenantId == d.tenantId)) {
      other.isPrimary = other.id == id;
    }
    _logEvent('domain_primary', 'Operator', 'Set \${d.hostname} as primary');
    notifyListeners();
  }

  /* ---------- SSO ---------- */
  void addSsoConnection({required String tenantId, required String displayName, required String protocol, required String issuer, required List<String> emailDomains}) {
    final activeKey = encryptionKeys.firstWhere((k) => k.status == 'active', orElse: () => encryptionKeys.first).keyId;
    ssoConnections.add(TenantSsoConnection(id: _nextId('sso'), tenantId: tenantId, providerCode: protocol, displayName: displayName, protocol: protocol, issuer: issuer, emailDomains: emailDomains, encryptionKeyId: activeKey));
    _logEvent('sso_added', 'Operator', 'Added \$protocol SSO \$displayName');
    notifyListeners();
  }

  void toggleSso(String id) {
    final s = ssoConnections.firstWhere((x) => x.id == id);
    s.enabled = !s.enabled;
    _logEvent('sso_toggled', 'Operator', '\${s.displayName} enabled=\${s.enabled}');
    notifyListeners();
  }

  /* ---------- Clients & APIs ---------- */
  String apiLabel(String apiId) => apis.firstWhere((a) => a.id == apiId, orElse: () => apis.first).name;

  void createClient({required String clientId, required String name, required String applicationId, String? tenantId, required ClientProfile profile, required ClientKind kind, required String authMethod, required bool pkceRequired, required List<String> redirectUris, required List<String> grantTypes}) {
    final activeKey = kind == ClientKind.confidential ? encryptionKeys.firstWhere((k) => k.status == 'active', orElse: () => encryptionKeys.first).keyId : null;
    clients.add(OAuthClient(clientId: clientId, applicationId: applicationId, tenantId: tenantId, name: name, profile: profile, kind: kind, authMethod: authMethod, pkceRequired: pkceRequired, redirectUris: redirectUris, grantTypes: grantTypes, encryptionKeyId: activeKey));
    _logEvent('client_created', 'Operator', 'Registered \${profile.name} client \$clientId');
    notifyListeners();
  }

  void setClientStatus(String clientId, String status) {
    final cl = clients.firstWhere((x) => x.clientId == clientId);
    cl.status = status;
    _logEvent('client_status', 'Operator', 'Client \$clientId set to \$status');
    notifyListeners();
  }

  String rotateClientSecret(String clientId) {
    final secret = 'kl_sec_\${DateTime.now().millisecondsSinceEpoch % 999999}';
    _logEvent('secret_rotated', 'Operator', 'Rotated secret for \$clientId');
    notifyListeners();
    return secret;
  }

  void linkClientApi(String clientId, String apiId) {
    final cl = clients.firstWhere((x) => x.clientId == clientId);
    if (!cl.linkedApiIds.contains(apiId)) {
      cl.linkedApiIds.add(apiId);
      _logEvent('client_linked', 'Operator', 'Linked \$clientId -> \$apiId');
      notifyListeners();
    }
  }

  void createApi({required String applicationId, required String name, required String identifier, required String audience, required String tokenFormat, required int ttlSeconds, required List<String> scopes}) {
    apis.add(ResourceApi(id: _nextId('api'), applicationId: applicationId, name: name, identifier: identifier, audience: audience, ttlSeconds: ttlSeconds, tokenFormat: tokenFormat, scopes: scopes));
    _logEvent('api_created', 'Operator', 'Registered resource API \$name');
    notifyListeners();
  }

  void addApiScope(String apiId, String scopeCode) {
    final a = apis.firstWhere((x) => x.id == apiId);
    if (!a.scopes.contains(scopeCode)) {
      a.scopes.add(scopeCode);
      notifyListeners();
    }
  }

  /* ---------- OIDC Config ---------- */
  void updateOidcConfig({bool? backchannelLogoutEnabled, bool? pkceEnforced, int? idTokenTtlSec, int? accessTokenTtlSec, int? refreshTokenTtlDays, String? signingAlg, List<String>? supportedGrants}) {
    if (backchannelLogoutEnabled != null) oidcConfig.backchannelLogoutEnabled = backchannelLogoutEnabled;
    if (pkceEnforced != null) oidcConfig.pkceEnforced = pkceEnforced;
    if (idTokenTtlSec != null) oidcConfig.idTokenTtlSec = idTokenTtlSec;
    if (accessTokenTtlSec != null) oidcConfig.accessTokenTtlSec = accessTokenTtlSec;
    if (refreshTokenTtlDays != null) oidcConfig.refreshTokenTtlDays = refreshTokenTtlDays;
    if (signingAlg != null) oidcConfig.signingAlg = signingAlg;
    if (supportedGrants != null) oidcConfig.supportedGrants = supportedGrants;
    _logEvent('oidc_updated', 'Operator', 'Updated OIDC discovery defaults (alg=\${oidcConfig.signingAlg})');
    notifyListeners();
  }

  /* ---------- Users, Memberships, Credentials & MFA ---------- */
  void createUser({required String displayName, required String email, String? initialTenantId, bool enrollMfa = false}) {
    final u = AuthUser(id: _nextId('u'), displayName: displayName, email: email, mfaEnrolled: enrollMfa);
    users.add(u);
    credentials.add(UserCredential(id: _nextId('cr'), userId: u.id, type: 'password', label: 'Argon2id Password', createdAt: 'Today', lastUsedAt: 'Never'));
    if (enrollMfa) {
      mfaFactors.add(UserMfaFactor(id: _nextId('mfa'), userId: u.id, factorType: 'totp', label: 'TOTP Authenticator', verified: true, isPrimary: true));
    }
    if (initialTenantId != null) {
      final t = tenants.firstWhere((x) => x.id == initialTenantId);
      memberships.add(TenantMembership(id: _nextId('mem'), userId: u.id, applicationId: t.applicationId, tenantId: t.id, source: 'admin', isDefault: true));
    }
    _logEvent('user_created', displayName, 'Created identity \$email');
    notifyListeners();
  }

  void unlockUser(String id) {
    final u = users.firstWhere((x) => x.id == id);
    u.locked = false;
    u.failedCount = 0;
    _logEvent('user_unlocked', u.displayName, 'Cleared lockout counter');
    notifyListeners();
  }

  void setUserStatus(String id, String status) {
    final u = users.firstWhere((x) => x.id == id);
    u.status = status;
    u.version++;
    _logEvent('user_status', u.displayName, 'Status changed to \$status');
    notifyListeners();
  }

  void eraseUser(String id) {
    final u = users.firstWhere((x) => x.id == id);
    u.status = 'deleted';
    u.email = null;
    u.displayName = 'Erased User';
    u.version++;
    for (final s in sessions.where((s) => s.userId == id)) {
      s.revoked = true;
    }
    _logEvent('user_erased', id, 'GDPR PII erasure completed');
    notifyListeners();
  }

  void addMembership({required String userId, required String tenantId, bool isDefault = false}) {
    final t = tenants.firstWhere((x) => x.id == tenantId);
    if (isDefault) {
      for (final m in memberships.where((m) => m.userId == userId)) {
        m.isDefault = false;
      }
    }
    memberships.add(TenantMembership(id: _nextId('mem'), userId: userId, applicationId: t.applicationId, tenantId: tenantId, source: 'admin', isDefault: isDefault));
    _logEvent('membership_added', userId, 'Assigned to \${t.name}');
    notifyListeners();
  }

  void setMembershipStatus(String id, String status) {
    final m = memberships.firstWhere((x) => x.id == id);
    m.status = status;
    notifyListeners();
  }

  void enrollMfaFactor({required String userId, required String factorType, required String label}) {
    final u = users.firstWhere((x) => x.id == userId);
    mfaFactors.insert(0, UserMfaFactor(id: _nextId('mfa'), userId: userId, factorType: factorType, label: label, verified: factorType != 'recovery_codes', isPrimary: !mfaFactors.any((f) => f.userId == userId && f.isPrimary)));
    if (factorType == 'passkey') {
      credentials.insert(0, UserCredential(id: _nextId('cr'), userId: userId, type: 'passkey', label: label, createdAt: 'Today', lastUsedAt: 'Just now'));
    }
    u.mfaEnrolled = true;
    _logEvent('mfa_enrolled', u.displayName, 'Enrolled \$factorType: \$label');
    notifyListeners();
  }

  void verifyMfaFactor(String id) {
    final f = mfaFactors.firstWhere((x) => x.id == id);
    f.verified = true;
    final u = users.firstWhere((x) => x.id == f.userId);
    u.mfaEnrolled = true;
    _logEvent('mfa_verified', u.displayName, 'Verified \${f.label}');
    notifyListeners();
  }

  void revokeMfaFactor(String id) {
    final f = mfaFactors.firstWhere((x) => x.id == id);
    f.status = 'revoked';
    final u = users.firstWhere((x) => x.id == f.userId);
    u.mfaEnrolled = mfaFactors.any((x) => x.userId == u.id && x.status == 'active' && x.verified);
    _logEvent('mfa_revoked', u.displayName, 'Revoked \${f.label}');
    notifyListeners();
  }

  void rotateCredential(String id) {
    final cr = credentials.firstWhere((x) => x.id == id);
    cr.lastUsedAt = 'Rotated \${_stamp()}';
    _logEvent('credential_rotated', cr.userId, 'Rotated \${cr.label}');
    notifyListeners();
  }

  /* ---------- Sign-In Gate & Sessions ---------- */
  AccessDecision attemptSignIn({required String userId, required String appId, String? tenantId, required String clientId, required String method, required bool factorValid}) {
    final user = users.firstWhere((x) => x.id == userId);
    final app = applications.firstWhere((x) => x.id == appId);
    final tenant = tenantId == null ? null : tenants.firstWhere((x) => x.id == tenantId);
    final hasMem = tenant == null || memberships.any((m) => m.userId == userId && m.tenantId == tenant.id && m.status == 'active');
    final policies = <SecurityPolicy>[
      if (user.hasPlatformRole) platformPolicy,
      if (tenant != null) policyForTenant(tenant.id),
    ];
    final eff = AuthRules.computeEffectivePolicy(policies);

    if (!factorValid) {
      user.failedCount++;
      if (user.failedCount >= eff.lockoutThreshold) {
        user.locked = true;
        _logEvent('account_locked', user.displayName, 'Locked after \${user.failedCount} failures');
      }
      loginAttempts.insert(0, LoginAttemptRecord(email: user.email ?? 'unknown', method: method, clientId: clientId, succeeded: false, failureReason: 'invalid_credential', timestamp: _stamp()));
      notifyListeners();
      return AccessDecision(allowed: false, code: 'invalid_credential', detail: 'Bad secret/factor (fails: \${user.failedCount}/\${eff.lockoutThreshold}).');
    }

    final d = AuthRules.evaluateAccess(user: user, app: app, tenant: tenant, hasActiveMembership: hasMem, effectivePolicy: eff);
    loginAttempts.insert(0, LoginAttemptRecord(email: user.email ?? 'unknown', method: method, clientId: clientId, succeeded: d.allowed, failureReason: d.allowed ? null : d.code, timestamp: _stamp()));
    if (d.allowed) {
      user.failedCount = 0;
      sessions.insert(0, AuthSessionRecord(sessionId: _nextId('sess'), userId: user.id, userName: user.displayName, applicationId: app.id, tenantId: tenant?.id, clientId: clientId, deviceName: 'Simulator Session', ipAddress: '127.0.0.1', oidcSessionUid: _nextId('sid'), amr: [method, if (user.mfaEnrolled) 'mfa']));
      _logEvent('session_created', user.displayName, 'Signed in via \$clientId (\$method)');
    } else {
      _logEvent('signin_blocked', user.displayName, '\${d.code}: \${d.detail}');
    }
    notifyListeners();
    return d;
  }

  void revokeSession(String sessionId) {
    final s = sessions.firstWhere((x) => x.sessionId == sessionId);
    s.revoked = true;
    _logEvent('session_revoked', s.userName, 'Revoked \$sessionId + linked OIDC tokens');
    notifyListeners();
  }

  /* ---------- Operators & RBAC ---------- */
  void updatePlatformPolicy(SecurityPolicy policy) {
    platformPolicy = policy;
    _logEvent('platform_policy_updated', 'Operator', 'Updated singleton platform policy');
    notifyListeners();
  }

  void grantOperatorRole({required String userId, required String roleCode, required String reason}) {
    operatorRoles.add(PlatformOperatorRole(userId: userId, roleCode: roleCode, reason: reason, expiresAt: '2028-01-01'));
    final u = users.firstWhere((x) => x.id == userId);
    u.hasPlatformRole = true;
    _logEvent('operator_granted', u.displayName, 'Granted \$roleCode');
    notifyListeners();
  }

  String? revokeOperatorRole(String userId, String roleCode) {
    final supers = operatorRoles.where((r) => r.roleCode == 'platform_super_admin').length;
    if (roleCode == 'platform_super_admin' && supers <= 1) {
      return 'Guard blocked: cannot revoke the last platform_super_admin.';
    }
    operatorRoles.removeWhere((r) => r.userId == userId && r.roleCode == roleCode);
    final u = users.firstWhere((x) => x.id == userId);
    u.hasPlatformRole = operatorRoles.any((r) => r.userId == userId);
    _logEvent('operator_revoked', u.displayName, 'Revoked \$roleCode');
    notifyListeners();
    return null;
  }

  /* ---------- Encryption & Signing Keys ---------- */
  void rotateEncryptionKey(String keyId, String keyRef) {
    for (final k in encryptionKeys) {
      if (k.status == 'active') k.status = 'decrypt_only';
    }
    encryptionKeys.insert(0, EncryptionKeyEntry(keyId: keyId, keyRef: keyRef, algorithm: 'AES-256-GCM', status: 'active'));
    _logEvent('key_rotated', 'Operator', 'Activated AES-256-GCM key \$keyId');
    notifyListeners();
  }

  int reencryptBacklog(String oldKeyId) {
    final activeKey = encryptionKeys.firstWhere((k) => k.status == 'active').keyId;
    var count = 0;
    for (final s in ssoConnections.where((x) => x.encryptionKeyId == oldKeyId)) {
      s.encryptionKeyId = activeKey;
      count++;
    }
    for (final cl in clients.where((x) => x.encryptionKeyId == oldKeyId)) {
      cl.encryptionKeyId = activeKey;
      count++;
    }
    for (final sk in signingKeys.where((x) => x.encryptionKeyId == oldKeyId)) {
      sk.encryptionKeyId = activeKey;
      count++;
    }
    _logEvent('reencrypted', 'Operator', 'Moved \$count rows from \$oldKeyId -> \$activeKey');
    notifyListeners();
    return count;
  }

  String? retireEncryptionKey(String keyId) {
    final rows = reencryptionBacklog.where((b) => b.encryptionKeyId == keyId).fold<int>(0, (s, b) => s + b.rowCount);
    if (rows > 0) {
      return 'Blocked: \$rows rows still encrypted under \$keyId. Re-encrypt backlog first.';
    }
    final k = encryptionKeys.firstWhere((x) => x.keyId == keyId);
    k.status = 'retired';
    _logEvent('key_retired', 'Operator', 'Retired encryption key \$keyId');
    notifyListeners();
    return null;
  }

  void addSigningKey(String keyId, String alg) {
    final activeEnc = encryptionKeys.firstWhere((k) => k.status == 'active', orElse: () => encryptionKeys.first).keyId;
    signingKeys.insert(0, SigningKeyEntry(keyId: keyId, alg: alg, privateRef: 'vault://keys/\$keyId', encryptionKeyId: activeEnc, publicJwkPreview: '{"kid":"\$keyId","alg":"\$alg","use":"sig"}', status: 'next'));
    _logEvent('jwks_staged', 'Operator', 'Staged signing key \$keyId (\$alg)');
    notifyListeners();
  }

  void activateSigningKey(String keyId) {
    for (final sk in signingKeys) {
      if (sk.status == 'active') sk.status = 'retiring';
      if (sk.keyId == keyId) sk.status = 'active';
    }
    _logEvent('jwks_activated', 'Operator', 'Promoted \$keyId to active signer');
    notifyListeners();
  }

  void retireSigningKey(String keyId) {
    final sk = signingKeys.firstWhere((x) => x.keyId == keyId);
    sk.status = 'retired';
    _logEvent('jwks_retired', 'Operator', 'Retired signing key \$keyId');
    notifyListeners();
  }

  /* ---------- Outbox & CRM Sync ---------- */
  int publishOutboxAll() {
    var count = 0;
    for (final o in outboxEvents.where((x) => !x.published)) {
      o.published = true;
      count++;
    }
    _logEvent('outbox_relayed', 'System', 'Published \$count pending outbox events');
    notifyListeners();
    return count;
  }

  void simulateCrmSync({required String messageId, required String appCode, required String code, required String name, required String slug}) {
    final app = applications.firstWhere((a) => a.code == appCode, orElse: () => applications.first);
    tenants.add(AuthTenant(id: _nextId('ten'), applicationId: app.id, code: code, name: name, slug: slug, crmTenantId: messageId));
    outboxEvents.insert(0, OutboxEventLog(eventType: 'crm.tenant_synced', aggregateType: 'tenant', version: 1, payload: '{"msg":"\$messageId","slug":"\$slug"}'));
    _logEvent('crm_sync', 'CRM Relay', 'Synced tenant \$name (\$messageId)');
    notifyListeners();
  }

  /* ---------- Workflows CRUD & Simulator ---------- */
  AuthWorkflow createWorkflow({required String name, required String description, required String entity, required String event}) {
    final wf = AuthWorkflow(
      id: _nextId('wf'),
      name: name,
      description: description,
      entity: entity,
      event: event,
      nodes: [
        WorkflowNode(id: _nextId('nd'), type: 'trigger', label: 'On \$event', subtitle: '\$entity.\$event', x: 46, y: 150),
      ],
    );
    workflows.insert(0, wf);
    _logEvent('workflow_created', 'Operator', 'Created workflow \$name');
    notifyListeners();
    return wf;
  }

  void deleteWorkflow(String id) {
    workflows.removeWhere((w) => w.id == id);
    notifyListeners();
  }

  void toggleWorkflowEnabled(String id, bool enabled) {
    final wf = workflows.firstWhere((w) => w.id == id);
    wf.enabled = enabled;
    notifyListeners();
  }

  void updateWorkflowMeta(String id, {String? name, String? description}) {
    final wf = workflows.firstWhere((w) => w.id == id);
    if (name != null) wf.name = name;
    if (description != null) wf.description = description;
    notifyListeners();
  }

  WorkflowNode addWorkflowNode(String wfId, String type, String label) {
    final wf = workflows.firstWhere((w) => w.id == wfId);
    final idx = wf.nodes.length;
    final node = WorkflowNode(
      id: _nextId('nd'),
      type: type,
      label: label,
      subtitle: type == 'condition' ? 'status == active' : 'Configure step',
      x: 120.0 + (idx % 4) * 230.0,
      y: 70.0 + ((idx ~/ 4) * 120.0),
      field: type == 'condition' ? 'status' : '',
      op: 'eq',
      compareValue: type == 'condition' ? 'active' : '',
    );
    wf.nodes.add(node);
    notifyListeners();
    return node;
  }

  void updateWorkflowNode(String wfId, String nodeId, {String? label, String? subtitle, String? field, String? op, String? compareValue}) {
    final wf = workflows.firstWhere((w) => w.id == wfId);
    final n = wf.nodes.firstWhere((x) => x.id == nodeId);
    if (label != null) n.label = label;
    if (subtitle != null) n.subtitle = subtitle;
    if (field != null) n.field = field;
    if (op != null) n.op = op;
    if (compareValue != null) n.compareValue = compareValue;
    notifyListeners();
  }

  void moveWorkflowNode(String wfId, String nodeId, double dx, double dy) {
    final wf = workflows.firstWhere((w) => w.id == wfId);
    final n = wf.nodes.firstWhere((x) => x.id == nodeId);
    n.x = (n.x + dx).clamp(16, 1800).toDouble();
    n.y = (n.y + dy).clamp(16, 900).toDouble();
    notifyListeners();
  }

  void deleteWorkflowNode(String wfId, String nodeId) {
    final wf = workflows.firstWhere((w) => w.id == wfId);
    wf.nodes.removeWhere((n) => n.id == nodeId);
    wf.edges.removeWhere((e) => e.from == nodeId || e.to == nodeId);
    notifyListeners();
  }

  void connectWorkflowEdge(String wfId, String fromId, String port, String toId) {
    final wf = workflows.firstWhere((w) => w.id == wfId);
    if (fromId == toId) return;
    wf.edges.removeWhere((e) => e.from == fromId && e.port == port);
    wf.edges.add(WorkflowEdge(id: _nextId('ed'), from: fromId, to: toId, port: port));
    notifyListeners();
  }

  void removeWorkflowEdge(String wfId, String edgeId) {
    final wf = workflows.firstWhere((w) => w.id == wfId);
    wf.edges.removeWhere((e) => e.id == edgeId);
    notifyListeners();
  }

  void autoLayoutWorkflow(String wfId) {
    final wf = workflows.firstWhere((w) => w.id == wfId);
    AuthRules.autoLayoutWorkflow(wf);
    notifyListeners();
  }

  WorkflowRunResult runWorkflowSimulation(String wfId, Map<String, dynamic> payload) {
    final wf = workflows.firstWhere((w) => w.id == wfId);
    final res = AuthRules.simulateWorkflow(wf, payload);
    workflowRuns.insert(0, res);
    _logEvent(res.blocked ? 'workflow_blocked' : 'workflow_passed', wf.name, res.summary);
    notifyListeners();
    return res;
  }
}
`);

/* ---------- Modular Widgets & 15 Screens ---------- */
addAuthWidgets(add);
addAuthCoreScreens(add);
addAuthSecurityScreens(add);
addAuthWorkflowsScreen(add);

/* ---------- App Entrypoint ---------- */
add('lib/main.dart', 'Core & State', 'dart', 'App entrypoint wiring all 15 responsive Keyline Auth screens & adaptive shell', `
import 'package:flutter/material.dart';
import 'screens/apis_screen.dart';
import 'screens/applications_screen.dart';
import 'screens/clients_screen.dart';
import 'screens/domains_screen.dart';
import 'screens/events_schema_screen.dart';
import 'screens/keys_screen.dart';
import 'screens/mfa_credentials_screen.dart';
import 'screens/oidc_config_screen.dart';
import 'screens/operators_screen.dart';
import 'screens/overview_screen.dart';
import 'screens/sessions_screen.dart';
import 'screens/sso_screen.dart';
import 'screens/tenants_screen.dart';
import 'screens/users_screen.dart';
import 'screens/workflows_screen.dart';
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
      case '/oidc':
        return OidcConfigScreen(controller: _controller);
      case '/users':
        return UsersScreen(controller: _controller);
      case '/mfa':
        return MfaCredentialsScreen(controller: _controller);
      case '/signin':
        return SessionsScreen(controller: _controller);
      case '/operators':
        return OperatorsScreen(controller: _controller);
      case '/keys':
        return KeysScreen(controller: _controller);
      case '/workflows':
        return WorkflowsScreen(controller: _controller);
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
add('test/auth_rules_test.dart', 'Tests', 'dart', 'Unit tests for redirect URI checks, profile derivation, policy strictness, access gate & workflow engine', `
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

  test('workflow validator detects cycles and simulator blocks policy violations', () {
    final wf = AuthWorkflow(
      id: 'wf-test',
      name: 'MFA Guard',
      description: 'Block operator without MFA',
      entity: 'auth_sessions',
      event: 'beforeCreate',
      nodes: [
        WorkflowNode(id: 't1', type: 'trigger', label: 'Start', subtitle: '', x: 0, y: 0),
        WorkflowNode(id: 'c1', type: 'condition', label: 'No MFA?', subtitle: '', x: 200, y: 0, field: 'mfa_enrolled', op: 'eq', compareValue: 'false'),
        WorkflowNode(id: 'b1', type: 'block', label: 'Block', subtitle: 'MFA required', x: 400, y: 0),
      ],
      edges: [
        WorkflowEdge(id: 'e1', from: 't1', to: 'c1', port: 'next'),
        WorkflowEdge(id: 'e2', from: 'c1', to: 'b1', port: 'yes'),
      ],
    );
    expect(AuthRules.validateWorkflow(wf), isEmpty);
    final blockedRun = AuthRules.simulateWorkflow(wf, {'mfa_enrolled': false});
    expect(blockedRun.blocked, isTrue);

    wf.edges.add(WorkflowEdge(id: 'e3', from: 'b1', to: 'c1', port: 'next'));
    expect(AuthRules.validateWorkflow(wf), isNotEmpty);
  });
}
`);

/* Clean target directory so stale files cannot linger */
fs.rmSync(OUT_DIR, { recursive: true, force: true });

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
