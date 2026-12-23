#!/usr/bin/env node
/* Generates both /auth_server_flutter/ on disk and /js/auth_server_flutter_files.js manifest */
import fs from 'node:fs';
import path from 'node:path';
import { addAuthBloc } from './auth_bloc.mjs';
import { addAuthWidgets } from './auth_widgets.mjs';
import { addAuthCoreScreens } from './auth_screens_core.mjs';
import { addAuthSecurityScreens } from './auth_screens_security.mjs';
import { addAuthWorkflowsScreen } from './auth_workflows_screen.mjs';
import { generateAuthModuleFiles } from './auth_pages_generator.mjs';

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
  flutter_bloc: ^8.1.6
  bloc: ^8.1.4
  equatable: ^2.0.5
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

Stylish monochrome Steel-Teal Flutter 3.27+ application powered by the **BLoC pattern** (\`flutter_bloc\`), adaptive **right slide-over sheets** (desktop/tablet) and **bottom sheets** (mobile), modeled on \`auth_schema\` v4 plus an interactive visual Workflow Builder.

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
  <meta name="theme-color" content="#1B4E6B">
  <title>Keyline Auth — Identity Server</title>
  <link rel="manifest" href="manifest.json">
</head>
<body style="background:#F5F7FA;margin:0;">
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

add('lib/theme/auth_theme.dart', 'Core & BLoC', 'dart', 'Monochrome Steel-Teal Material 3 light & dark themes using CardThemeData, DialogThemeData & TabBarThemeData (Flutter 3.27+)', `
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
  static const Color info = Color(0xFF1B4E6B);
}

class AuthTheme {
  const AuthTheme._();

  static ThemeData light() {
    final scheme = ColorScheme.fromSeed(
      seedColor: AuthPalette.accentLight,
      brightness: Brightness.light,
      primary: AuthPalette.accentLight,
      secondary: AuthPalette.accentLight,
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
      dialogTheme: DialogThemeData(
        backgroundColor: AuthPalette.surfaceLight,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
      ),
      tabBarTheme: const TabBarThemeData(
        labelColor: AuthPalette.accentLight,
        indicatorColor: AuthPalette.accentLight,
      ),
      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        fillColor: const Color(0xFFF8FAFC),
        border: OutlineInputBorder(borderRadius: BorderRadius.circular(6), borderSide: const BorderSide(color: AuthPalette.borderLight)),
        enabledBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(6), borderSide: const BorderSide(color: AuthPalette.borderLight)),
        focusedBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(6), borderSide: const BorderSide(color: AuthPalette.accentLight, width: 1.5)),
        contentPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 11),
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
      secondary: AuthPalette.accentDark,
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
      dialogTheme: DialogThemeData(
        backgroundColor: AuthPalette.surfaceDark,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
      ),
      tabBarTheme: const TabBarThemeData(
        labelColor: AuthPalette.accentDark,
        indicatorColor: AuthPalette.accentDark,
      ),
      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        fillColor: const Color(0xFF0E151D),
        border: OutlineInputBorder(borderRadius: BorderRadius.circular(6), borderSide: const BorderSide(color: AuthPalette.borderDark)),
        enabledBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(6), borderSide: const BorderSide(color: AuthPalette.borderDark)),
        focusedBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(6), borderSide: const BorderSide(color: AuthPalette.accentDark, width: 1.5)),
        contentPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 11),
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

/* ---------- BLoC State Layer (replaces ChangeNotifier) ---------- */
addAuthBloc(add);

/* ---------- Modular Widgets & 15 Screens ---------- */
addAuthWidgets(add);
addAuthCoreScreens(add);
addAuthSecurityScreens(add);
addAuthWorkflowsScreen(add);

/* ---------- Authentication Flow (Login / Forgot Password / Forgot Username) ---------- */
for (const af of generateAuthModuleFiles({
  prefix: 'AuthApp',
  group: 'Auth',
  appTitle: 'Keyline Auth',
  appSubtitle: 'Multi-Tenant OAuth 2.0 & OIDC Control Plane',
  featureBullets: [
    'Centralized applications, tenants, domains & upstream SSO federation.',
    'OAuth client profiles, Resource APIs, MFA factors & key rotation.',
    'Visual policy workflow builder with dry-run simulator & audit logs.',
  ],
  brandIcon: 'Icons.shield_outlined',
  demoUsername: 'keyline.admin',
  demoEmail: 'admin@keyline.io',
  demoPassword: 'Keyline@2026',
  demoDisplayName: 'Elena Vance',
  demoRole: 'Platform Super Admin',
  themeImport: '../theme/auth_theme.dart',
  paletteMode: 'auth',
})) {
  add(af.path, af.group, af.lang, af.summary, af.content);
}

/* ---------- App Entrypoint ---------- */
add('lib/main.dart', 'Core & State', 'dart', 'App entrypoint wiring AuthBloc, monochrome Steel-Teal theme & all 15 responsive screens', `
import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import 'auth/auth_gate.dart';
import 'bloc/auth_bloc.dart';
import 'bloc/auth_event.dart';
import 'bloc/auth_state.dart';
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
import 'theme/auth_theme.dart';
import 'widgets/adaptive_auth_shell.dart';
import 'widgets/splash_screen.dart';

void main() {
  WidgetsFlutterBinding.ensureInitialized();
  runApp(const KeylineAuthApp());
}

class KeylineAuthApp extends StatelessWidget {
  const KeylineAuthApp({super.key});

  Widget _screen(String route) {
    switch (route) {
      case '/applications':
        return const ApplicationsScreen();
      case '/tenants':
        return const TenantsScreen();
      case '/domains':
        return const DomainsScreen();
      case '/sso':
        return const SsoScreen();
      case '/clients':
        return const ClientsScreen();
      case '/apis':
        return const ApisScreen();
      case '/oidc':
        return const OidcConfigScreen();
      case '/users':
        return const UsersScreen();
      case '/mfa':
        return const MfaCredentialsScreen();
      case '/signin':
        return const SessionsScreen();
      case '/operators':
        return const OperatorsScreen();
      case '/keys':
        return const KeysScreen();
      case '/workflows':
        return const WorkflowsScreen();
      case '/events':
        return const EventsSchemaScreen();
      default:
        return const OverviewScreen();
    }
  }

  @override
  Widget build(BuildContext context) {
    return BlocProvider<AuthBloc>(
      create: (_) => AuthBloc(),
      child: BlocBuilder<AuthBloc, AuthState>(
        buildWhen: (prev, curr) =>
            prev.themeMode != curr.themeMode ||
            prev.activeRoute != curr.activeRoute ||
            prev.isAuthenticated != curr.isAuthenticated,
        builder: (context, state) {
          return MaterialApp(
            title: 'Keyline Auth Server',
            debugShowCheckedModeBanner: false,
            themeMode: state.themeMode,
            theme: AuthTheme.light(),
            darkTheme: AuthTheme.dark(),
            home: AuthSplashGate(
              child: AuthAppAuthGate(
                isAuthenticated: state.isAuthenticated,
                onAuthenticated: (session) => context.read<AuthBloc>().add(
                      AuthSignedIn(
                        displayName: session.displayName,
                        email: session.email,
                        role: session.role,
                      ),
                    ),
                child: AdaptiveAuthShell(
                  child: _screen(state.activeRoute),
                ),
              ),
            ),
          );
        },
      ),
    );
  }
}
`);

/* ---------- Dart Unit Tests ---------- */
add('test/auth_rules_test.dart', 'Tests', 'dart', 'Unit tests for AuthRules domain logic and AuthBloc state transitions', `
import 'package:auth_server_flutter/bloc/auth_bloc.dart';
import 'package:auth_server_flutter/bloc/auth_event.dart';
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

  test('AuthBloc registers apps, guards platform tenants and runs workflows', () async {
    final bloc = AuthBloc();
    addTearDown(bloc.close);

    final initialApps = bloc.state.applications.length;
    bloc.add(const ApplicationCreated(name: 'HR Suite', slug: 'hr-suite', tenantMode: TenantMode.single));
    await Future<void>.delayed(Duration.zero);
    expect(bloc.state.applications.length, initialApps + 1);
    expect(bloc.state.isErrorNotice, isFalse);

    bloc.add(const TenantCreated(appId: 'app-platform', slug: 'bad-tenant', name: 'Bad Tenant'));
    await Future<void>.delayed(Duration.zero);
    expect(bloc.state.isErrorNotice, isTrue);

    final wfId = bloc.state.workflows.first.id;
    bloc.add(WorkflowSimulationExecuted(wfId: wfId, payload: const {'mfa_enrolled': false, 'role': 'operator'}));
    await Future<void>.delayed(Duration.zero);
    expect(bloc.state.lastWorkflowRun, isNotNull);

    expect(bloc.state.isAuthenticated, isFalse);
    bloc.add(const AuthSignedIn(displayName: 'Elena Vance', email: 'admin@keyline.io', role: 'Platform Super Admin'));
    await Future<void>.delayed(Duration.zero);
    expect(bloc.state.isAuthenticated, isTrue);
    expect(bloc.state.activeRoute, '/overview');
    bloc.add(const AuthSignedOut());
    await Future<void>.delayed(Duration.zero);
    expect(bloc.state.isAuthenticated, isFalse);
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
