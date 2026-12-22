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

test('auth_server_flutter manifest includes runners, BLoC layer, adaptive sheets, and 15 screens', () => {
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
    'lib/bloc/auth_event.dart',
    'lib/bloc/auth_state.dart',
    'lib/bloc/auth_seed.dart',
    'lib/bloc/auth_bloc.dart',
    'lib/platform/channel_info.dart',
    'lib/widgets/adaptive_auth_shell.dart',
    'lib/widgets/status_text.dart',
    'lib/widgets/auth_ui.dart',
    'lib/widgets/auth_sheets.dart',
    'lib/widgets/splash_screen.dart',
    'lib/screens/oidc_config_screen.dart',
    'lib/screens/mfa_credentials_screen.dart',
    'lib/screens/workflows_screen.dart',
    'test/auth_rules_test.dart',
  ];

  for (const rel of required) {
    assert.ok(paths.has(rel), `Missing manifest entry: ${rel}`);
    assert.ok(existsSync(resolve('auth_server_flutter', rel)), `Missing file on disk: auth_server_flutter/${rel}`);
  }

  // Old controller & dialog files must be removed
  assert.ok(!paths.has('lib/state/auth_controller.dart'));
  assert.ok(!paths.has('lib/widgets/auth_dialogs.dart'));
  assert.ok(!existsSync(resolve('auth_server_flutter/lib/state/auth_controller.dart')));
  assert.ok(!existsSync(resolve('auth_server_flutter/lib/widgets/auth_dialogs.dart')));

  const pubspec = project.FILES.find((f) => f.path === 'pubspec.yaml');
  assert.ok(pubspec);
  assert.match(pubspec.content, /flutter_bloc:/);
  assert.match(pubspec.content, /equatable:/);
});

test('all 15 screens use BLoC, adaptive right/bottom sheets (zero showDialog), monochrome Steel-Teal, and safe Dart', () => {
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

    // Enforce zero showDialog, zero AuthController/ChangeNotifier, zero rainbow palette
    assert.doesNotMatch(f.content, /\bshowDialog\s*[<(]/, `Replace showDialog with showAuthAdaptiveSheet in ${f.path}`);
    assert.doesNotMatch(f.content, /\b(AuthController|ChangeNotifier|AuthDialogs)\b/, `Found legacy non-BLoC/dialog reference in ${f.path}`);
    assert.doesNotMatch(f.content, /\b(heroIndigoViolet|AuthPalette\.(indigo|indigoDeep|violet|sky|cyan|teal|emerald|amber|rose))\b/, `Found multi-color token in ${f.path}`);

    // Unclosed single-line Dart string guard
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

    // Cross-file import checks
    if (f.path.startsWith('lib/') && f.path !== 'lib/models/auth_models.dart') {
      const usedModel = modelSymbols.find((sym) => new RegExp(`\\b${sym}\\b`).test(f.content));
      if (usedModel) {
        assert.match(f.content, /auth_models\.dart/, `${f.path} references ${usedModel} without importing auth_models.dart`);
      }
    }
    if (f.path.startsWith('lib/screens/')) {
      assert.match(f.content, /auth_bloc\.dart/, `${f.path} must use AuthBloc`);
      assert.match(f.content, /auth_state\.dart/, `${f.path} must use AuthState`);
      if (/\bAuthRules\b|\bAccessDecision\b/.test(f.content)) {
        assert.match(f.content, /auth_rules\.dart/, `${f.path} missing import for auth_rules.dart`);
      }
      if (/\bAuthSheets\b/.test(f.content)) {
        assert.match(f.content, /auth_sheets\.dart/, `${f.path} missing import for auth_sheets.dart`);
      }
      if (/\b(AuthPageHeader|AuthHeroCard|AuthStatsGrid|AuthSectionCard|AuthKvRow|AuthFilterBar|AuthMiniBarChart)\b/.test(f.content)) {
        assert.match(f.content, /auth_ui\.dart/, `${f.path} missing import for auth_ui.dart`);
      }
      if (/\b(StatusText|AuthTagPill)\b/.test(f.content)) {
        assert.match(f.content, /status_text\.dart/, `${f.path} missing import for status_text.dart`);
      }
    }
  }

  // Full cross-file Dart symbol-to-import check across all lib/**/*.dart files
  const libDart = project.FILES.filter((f) => f.path.startsWith('lib/') && f.path.endsWith('.dart'));
  const declsByPath = new Map<string, Set<string>>();
  const allDecls = new Map<string, string[]>();
  for (const f of libDart) {
    const stripped = f.content.replace(/\/\/[^\n]*/g, '').replace(/\/\*[\s\S]*?\*\//g, '');
    const set = new Set<string>();
    const re = /^\s*(?:abstract\s+|base\s+|sealed\s+|final\s+|interface\s+)?(?:class|enum|mixin|typedef|extension)\s+([A-Z]\w*)\b/gm;
    let m: RegExpExecArray | null;
    while ((m = re.exec(stripped))) {
      if (m[1].startsWith('_')) continue;
      set.add(m[1]);
      allDecls.set(m[1], [...(allDecls.get(m[1]) || []), f.path]);
    }
    declsByPath.set(f.path, set);
  }
  for (const f of libDart) {
    const importedSymbols = new Set<string>();
    const impRe = /^\s*import\s+'([^']+)'/gm;
    let im: RegExpExecArray | null;
    while ((im = impRe.exec(f.content))) {
      const spec = im[1];
      if (spec.startsWith('dart:') || spec.startsWith('package:')) continue;
      const dir = f.path.slice(0, f.path.lastIndexOf('/'));
      const parts = `${dir}/${spec}`.split('/');
      const norm: string[] = [];
      for (const p of parts) {
        if (p === '.' || p === '') continue;
        if (p === '..') norm.pop();
        else norm.push(p);
      }
      const target = norm.join('/');
      assert.ok(declsByPath.has(target), `${f.path} imports missing ${spec} -> ${target}`);
      for (const s of declsByPath.get(target)!) importedSymbols.add(s);
    }
    const stripped = f.content
      .replace(/\/\/[^\n]*/g, '')
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/'(?:\\.|[^'\\])*'/g, "''")
      .replace(/"(?:\\.|[^"\\])*"/g, '""');
    const own = declsByPath.get(f.path)!;
    for (const [sym, files] of allDecls.entries()) {
      if (own.has(sym) || importedSymbols.has(sym)) continue;
      assert.ok(
        !new RegExp(`\\b${sym}\\b`).test(stripped),
        `${f.path} references ${sym} (declared in ${files.join(', ')}) without importing it`
      );
    }
  }

  const themeFile = project.FILES.find((f) => f.path === 'lib/theme/auth_theme.dart');
  assert.ok(themeFile);
  assert.equal((themeFile.content.match(/\bCardThemeData\(/g) || []).length, 2);
  assert.equal((themeFile.content.match(/\bDialogThemeData\(/g) || []).length, 2);
  assert.equal((themeFile.content.match(/\bTabBarThemeData\(/g) || []).length, 2);
  assert.match(themeFile.content, /0xFF1B4E6B/);

  const sheetsFile = project.FILES.find((f) => f.path === 'lib/widgets/auth_sheets.dart');
  assert.ok(sheetsFile);
  assert.match(sheetsFile.content, /showModalBottomSheet/);
  assert.match(sheetsFile.content, /Alignment\.centerRight/);
  assert.match(sheetsFile.content, /SlideTransition/);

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
