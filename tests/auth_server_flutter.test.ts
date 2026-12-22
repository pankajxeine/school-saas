import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import vm from 'node:vm';

interface ProjectFile {
  path: string;
  group: string;
  lang: string;
  summary: string;
  content: string;
}

interface AuthServerFlutterApi {
  PROJECT_NAME: string;
  PLATFORMS: Array<{ id: string; label: string; runCmd: string; buildCmd: string }>;
  FILES: ProjectFile[];
}

interface ZipExportApi {
  crc32: (bytes: Uint8Array) => number;
  buildZipBytes: (entries: Array<{ path: string; content: string }>, opts?: { rootFolder?: string }) => Uint8Array;
}

function loadGlobals() {
  const sandbox: Record<string, unknown> = {};
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  sandbox.TextEncoder = TextEncoder;
  vm.runInNewContext(readFileSync(resolve('js/auth_server_flutter_files.js'), 'utf-8'), sandbox);
  vm.runInNewContext(readFileSync(resolve('js/zip_export.js'), 'utf-8'), sandbox);
  return {
    project: sandbox.AuthServerFlutterFiles as AuthServerFlutterApi,
    zip: sandbox.ZipExport as ZipExportApi,
  };
}

test('auth_server_flutter manifest includes Web, Android, iOS, and Windows runners plus new E2E modules', () => {
  const { project } = loadGlobals();
  const ids = Array.from(project.PLATFORMS.map((p) => p.id)).sort();
  assert.deepEqual(ids, ['android', 'ios', 'web', 'windows']);

  const paths = new Set(project.FILES.map((f) => f.path));
  const required = [
    'pubspec.yaml',
    'analysis_options.yaml',
    'README.md',
    'web/index.html',
    'web/manifest.json',
    'android/settings.gradle.kts',
    'android/app/build.gradle.kts',
    'android/app/src/main/AndroidManifest.xml',
    'android/app/src/main/kotlin/com/keyline/auth/MainActivity.kt',
    'ios/Runner/Info.plist',
    'ios/Runner/AppDelegate.swift',
    'windows/CMakeLists.txt',
    'windows/runner/main.cpp',
    'lib/main.dart',
    'lib/theme/auth_theme.dart',
    'lib/models/auth_models.dart',
    'lib/domain/auth_rules.dart',
    'lib/state/auth_controller.dart',
    'lib/platform/channel_info.dart',
    'lib/widgets/adaptive_auth_shell.dart',
    'lib/widgets/status_text.dart',
    'lib/widgets/auth_ui.dart',
    'lib/widgets/auth_dialogs.dart',
    'lib/screens/oidc_config_screen.dart',
    'lib/screens/mfa_credentials_screen.dart',
    'lib/screens/workflows_screen.dart',
    'test/auth_rules_test.dart',
  ];

  for (const rel of required) {
    assert.ok(paths.has(rel), `Missing manifest entry: ${rel}`);
    assert.ok(existsSync(resolve('auth_server_flutter', rel)), `Missing file on disk: auth_server_flutter/${rel}`);
  }
});

test('all 15 Auth Server Flutter screens exist, match disk, and use Flutter 3.27+ safe Dart with clean imports', () => {
  const { project } = loadGlobals();
  const screens = project.FILES.filter((f) => f.path.startsWith('lib/screens/'));
  assert.equal(screens.length, 15);

  const modelSymbols = [
    'ApplicationKind', 'ClientProfile', 'ClientKind', 'AuthApplication',
    'AuthTenant', 'TenantDomain', 'TenantSsoConnection', 'SecurityPolicy',
    'OAuthClient', 'ResourceApi', 'OidcConfig', 'AuthUser', 'UserCredential',
    'UserMfaFactor', 'TenantMembership', 'PlatformOperatorRole',
    'AuthSessionRecord', 'LoginAttemptRecord', 'EncryptionKeyEntry',
    'SigningKeyEntry', 'ReencryptionBacklogItem', 'SecurityEventLog',
    'OutboxEventLog', 'WorkflowNode', 'WorkflowEdge', 'AuthWorkflow',
    'WorkflowStepTrace', 'WorkflowRunResult',
  ];

  for (const f of project.FILES) {
    assert.equal(
      readFileSync(resolve('auth_server_flutter', f.path), 'utf-8'),
      f.content,
      `Disk file drifted from manifest for ${f.path}`
    );
    if (!f.path.endsWith('.dart')) continue;

    let depth = 0;
    for (const ch of f.content) {
      if (ch === '{') depth++;
      if (ch === '}') depth--;
      assert.ok(depth >= 0, `Unmatched closing brace in ${f.path}`);
    }
    assert.equal(depth, 0, `Unclosed brace in ${f.path}`);
    assert.doesNotMatch(f.content, /\$(schemaRef|title|subtitle)\b/, `Uninterpolated JS variable leaked into ${f.path}`);
    assert.doesNotMatch(f.content, /\b(CardTheme|DialogTheme|TabBarTheme)\s*\(/, `Use *ThemeData(...) instead of deprecated class in ${f.path}`);
    assert.doesNotMatch(f.content, /\.withOpacity\s*\(/, `Use .withValues(alpha: ...) instead of deprecated .withOpacity in ${f.path}`);
    assert.doesNotMatch(f.content, /\\\$\{/, `Unexpected escaped interpolation in ${f.path}`);
    assert.doesNotMatch(f.content, /\.clamp\([^)]+\)(?!\s*\.(?:toInt|toDouble)\(\))/, `Missing .toInt()/.toDouble() after .clamp(...) in ${f.path}`);

    // Unclosed single-line Dart string guard (ignores multiline triple quotes and comments)
    const lines = f.content.split(/\r?\n/);
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (line.trimStart().startsWith('//') || line.includes("'''") || line.includes('"""')) continue;
      let inSingle = false;
      let inDouble = false;
      for (let j = 0; j < line.length; j++) {
        const ch = line[j];
        if (ch === '\\') { j++; continue; }
        if (ch === "'" && !inDouble) inSingle = !inSingle;
        else if (ch === '"' && !inSingle) inDouble = !inDouble;
      }
      assert.equal(inSingle || inDouble, false, `Unclosed single-line string in ${f.path}:${i + 1}: ${line}`);
    }

    // Cross-file import check for auth_models.dart, auth_rules.dart, auth_dialogs.dart, auth_ui.dart, status_text.dart
    if (f.path.startsWith('lib/') && f.path !== 'lib/models/auth_models.dart') {
      const usedModel = modelSymbols.find((sym) => new RegExp(`\\b${sym}\\b`).test(f.content));
      if (usedModel) {
        assert.match(f.content, /auth_models\.dart/, `${f.path} references ${usedModel} without importing auth_models.dart`);
      }
    }
    if (f.path.startsWith('lib/screens/')) {
      if (/\bAuthRules\b|\bAccessDecision\b/.test(f.content)) {
        assert.match(f.content, /auth_rules\.dart/, `${f.path} missing import for auth_rules.dart`);
      }
      if (/\bAuthDialogs\b/.test(f.content)) {
        assert.match(f.content, /auth_dialogs\.dart/, `${f.path} missing import for auth_dialogs.dart`);
      }
      if (/\b(AuthPageHeader|AuthHeroCard|AuthStatsGrid|AuthSectionCard|AuthKvRow|AuthFilterBar|AuthMiniBarChart)\b/.test(f.content)) {
        assert.match(f.content, /auth_ui\.dart/, `${f.path} missing import for auth_ui.dart`);
      }
      if (/\b(StatusText|AuthTagPill)\b/.test(f.content)) {
        assert.match(f.content, /status_text\.dart/, `${f.path} missing import for status_text.dart`);
      }
    }
  }

  const themeFile = project.FILES.find((f) => f.path === 'lib/theme/auth_theme.dart');
  assert.ok(themeFile);
  assert.equal((themeFile.content.match(/\bCardThemeData\(/g) || []).length, 2);
  assert.equal((themeFile.content.match(/\bDialogThemeData\(/g) || []).length, 2);
  assert.equal((themeFile.content.match(/\bTabBarThemeData\(/g) || []).length, 2);

  const wfFile = project.FILES.find((f) => f.path === 'lib/screens/workflows_screen.dart');
  assert.ok(wfFile);
  assert.match(wfFile.content, /_WorkflowEdgesPainter/);
  assert.match(wfFile.content, /cubicTo/);
  assert.match(wfFile.content, /Run Dry-Run/);

  const pubspec = project.FILES.find((f) => f.path === 'pubspec.yaml');
  assert.ok(pubspec);
  assert.match(pubspec.content, /flutter:\s*['"]?>=3\.27\.0['"]?/);
});

test('auth_server_flutter builds a valid PKZip archive matching all entries', () => {
  const { project, zip } = loadGlobals();
  const bytes = zip.buildZipBytes(project.FILES, { rootFolder: project.PROJECT_NAME });
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  assert.equal(dv.getUint32(0, true), 0x04034B50);
  const eocdOffset = bytes.length - 22;
  assert.equal(dv.getUint32(eocdOffset, true), 0x06054B50);
  assert.equal(dv.getUint16(eocdOffset + 8, true), project.FILES.length);
  assert.equal(dv.getUint16(eocdOffset + 10, true), project.FILES.length);
});
