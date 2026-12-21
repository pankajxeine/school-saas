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

interface AuricFlutterApi {
  PROJECT_NAME: string;
  PLATFORMS: Array<{ id: string; label: string; runCmd: string; buildCmd: string }>;
  FILES: ProjectFile[];
}

interface ZipExportApi {
  buildZipBytes: (entries: Array<{ path: string; content: string }>, opts?: { rootFolder?: string }) => Uint8Array;
}

function loadGlobals() {
  const sandbox: Record<string, unknown> = {};
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  sandbox.TextEncoder = TextEncoder;
  vm.runInNewContext(readFileSync(resolve('js/auric_flutter_files.js'), 'utf-8'), sandbox);
  vm.runInNewContext(readFileSync(resolve('js/zip_export.js'), 'utf-8'), sandbox);
  return {
    project: sandbox.AuricFlutterFiles as AuricFlutterApi,
    zip: sandbox.ZipExport as ZipExportApi,
  };
}

test('auric_fitness_flutter manifest includes Web, Android, iOS, and Windows runners on disk', () => {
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
    'android/app/src/main/kotlin/com/auric/athletics/MainActivity.kt',
    'ios/Runner/Info.plist',
    'ios/Runner/AppDelegate.swift',
    'windows/CMakeLists.txt',
    'windows/runner/main.cpp',
    'lib/theme/auric_theme.dart',
    'lib/models/fitness_models.dart',
    'lib/domain/fit_rules.dart',
    'lib/state/fitness_controller.dart',
    'lib/widgets/gold_widgets.dart',
    'lib/widgets/adaptive_auric_shell.dart',
    'lib/main.dart',
    'test/fit_rules_test.dart',
  ];

  for (const rel of required) {
    assert.ok(paths.has(rel), `Missing manifest entry: ${rel}`);
    assert.ok(existsSync(resolve('auric_fitness_flutter', rel)), `Missing file on disk: auric_fitness_flutter/${rel}`);
  }
});

test('all 8 Auric Flutter screens exist, match disk, and use Flutter 3.27+ safe Dart', () => {
  const { project } = loadGlobals();
  const screens = project.FILES.filter((f) => f.path.startsWith('lib/screens/'));
  assert.equal(screens.length, 8);

  for (const f of project.FILES) {
    assert.equal(
      readFileSync(resolve('auric_fitness_flutter', f.path), 'utf-8'),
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
    assert.doesNotMatch(f.content, /\b(CardTheme|DialogTheme|TabBarTheme)\s*\(/, `Deprecated theme class in ${f.path}`);
    assert.doesNotMatch(f.content, /\\\$\{/, `Unexpected escaped interpolation in ${f.path}`);
  }

  const theme = project.FILES.find((f) => f.path === 'lib/theme/auric_theme.dart');
  assert.ok(theme);
  assert.equal((theme.content.match(/\bCardThemeData\(/g) || []).length, 2);
});

test('auric_fitness_flutter builds a valid PKZip archive matching all entries', () => {
  const { project, zip } = loadGlobals();
  const bytes = zip.buildZipBytes(project.FILES, { rootFolder: project.PROJECT_NAME });
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  assert.equal(dv.getUint32(0, true), 0x04034B50);
  const eocdOffset = bytes.length - 22;
  assert.equal(dv.getUint32(eocdOffset, true), 0x06054B50);
  assert.equal(dv.getUint16(eocdOffset + 8, true), project.FILES.length);
  assert.equal(dv.getUint16(eocdOffset + 10, true), project.FILES.length);
});
