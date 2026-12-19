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

test('auth_server_flutter manifest includes Web, Android, iOS, and Windows runners on disk', () => {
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
    'test/auth_rules_test.dart',
  ];

  for (const rel of required) {
    assert.ok(paths.has(rel), `Missing manifest entry: ${rel}`);
    assert.ok(existsSync(resolve('auth_server_flutter', rel)), `Missing file on disk: auth_server_flutter/${rel}`);
  }
});

test('all 12 Auth Server Flutter screens exist, match disk, and use Flutter 3.27+ safe Dart', () => {
  const { project } = loadGlobals();
  const screens = project.FILES.filter((f) => f.path.startsWith('lib/screens/'));
  assert.equal(screens.length, 12);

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
    assert.doesNotMatch(f.content, /\\\$\{/, `Unexpected escaped interpolation in ${f.path}`);
  }

  const themeFile = project.FILES.find((f) => f.path === 'lib/theme/auth_theme.dart');
  assert.ok(themeFile);
  assert.equal((themeFile.content.match(/\bCardThemeData\(/g) || []).length, 2);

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
