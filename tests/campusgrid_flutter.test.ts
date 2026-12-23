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

interface CampusGridFlutterApi {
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
  vm.runInNewContext(readFileSync(resolve('js/campusgrid_flutter_files.js'), 'utf-8'), sandbox);
  vm.runInNewContext(readFileSync(resolve('js/zip_export.js'), 'utf-8'), sandbox);
  return {
    project: sandbox.CampusGridFlutterFiles as CampusGridFlutterApi,
    zip: sandbox.ZipExport as ZipExportApi,
  };
}

test('campusgrid_flutter manifest includes Web, Android, iOS, Windows runners & real seed/schema assets on disk', () => {
  const { project } = loadGlobals();
  const ids = Array.from(project.PLATFORMS.map((p) => p.id)).sort();
  assert.deepEqual(ids, ['android', 'ios', 'web', 'windows']);

  const paths = new Set(project.FILES.map((f) => f.path));
  const required = [
    'pubspec.yaml',
    'analysis_options.yaml',
    'README.md',
    'assets/data/school_seed.json',
    'assets/data/schema_catalog.json',
    'web/index.html',
    'web/manifest.json',
    'android/settings.gradle.kts',
    'android/app/build.gradle.kts',
    'android/app/src/main/AndroidManifest.xml',
    'android/app/src/main/kotlin/com/campusgrid/app/MainActivity.kt',
    'ios/Runner/Info.plist',
    'ios/Runner/AppDelegate.swift',
    'windows/CMakeLists.txt',
    'windows/runner/main.cpp',
    'windows/runner/runner.exe.manifest',
    'lib/main.dart',
    'lib/theme/campus_theme.dart',
    'lib/models/school_models.dart',
    'lib/domain/school_rules.dart',
    'lib/state/school_controller.dart',
    'lib/widgets/adaptive_school_shell.dart',
    'lib/widgets/responsive_data_view.dart',
    'lib/widgets/bar_chart_card.dart',
    'lib/widgets/donut_chart_card.dart',
    'lib/widgets/action_dialogs.dart',
    'lib/widgets/splash_screen.dart',
    'lib/auth/auth_service.dart',
    'lib/auth/auth_gate.dart',
    'lib/auth/login_page.dart',
    'lib/auth/forgot_password_page.dart',
    'lib/auth/forgot_username_page.dart',
    'lib/screens/events_screen.dart',
    'lib/screens/alumni_screen.dart',
    'lib/screens/partners_screen.dart',
    'lib/screens/schema_explorer_screen.dart',
    'test/school_rules_test.dart',
  ];

  for (const rel of required) {
    assert.ok(paths.has(rel), `Missing manifest entry: ${rel}`);
    assert.ok(existsSync(resolve('campusgrid_flutter', rel)), `Missing file on disk: campusgrid_flutter/${rel}`);
  }

  const seed = JSON.parse(readFileSync(resolve('campusgrid_flutter/assets/data/school_seed.json'), 'utf-8'));
  assert.equal(seed.campuses.length, 3);
  assert.equal(seed.students.length, 12);
  assert.equal(seed.staff.length, 9);

  const catalog = JSON.parse(readFileSync(resolve('campusgrid_flutter/assets/data/schema_catalog.json'), 'utf-8'));
  assert.equal(catalog.totalSchemas, 26);
  assert.equal(catalog.totalTables, 203);
});

test('all 24 School SaaS Flutter screens exist, match manifest on disk, and use Flutter 3.27+ safe APIs', () => {
  const { project } = loadGlobals();
  const screens = project.FILES.filter((f) => f.path.startsWith('lib/screens/'));
  assert.equal(screens.length, 24);

  const widgets = project.FILES.filter((f) => f.path.startsWith('lib/widgets/'));
  assert.equal(widgets.length, 8);

  for (const f of project.FILES) {
    if (!f.path.endsWith('.dart')) continue;
    let depth = 0;
    for (const ch of f.content) {
      if (ch === '{') depth++;
      if (ch === '}') depth--;
      assert.ok(depth >= 0, `Unmatched closing brace in ${f.path}`);
    }
    assert.equal(depth, 0, `Unclosed brace in ${f.path}`);
    assert.doesNotMatch(f.content, /\$(schemaRef|title|subtitle)\b/, `Uninterpolated JS variable leaked into ${f.path}`);
    assert.doesNotMatch(f.content, /\b(CardTheme|DialogTheme|TabBarTheme)\(/, `Use *ThemeData(...) in ${f.path}`);
    assert.doesNotMatch(f.content, /\\\$\{/, `Unexpected escaped interpolation in ${f.path}`);
    assert.equal(
      readFileSync(resolve('campusgrid_flutter', f.path), 'utf-8'),
      f.content,
      `Disk file drifted from manifest for ${f.path}`
    );
  }

  const themeFile = project.FILES.find((f) => f.path === 'lib/theme/campus_theme.dart');
  assert.ok(themeFile);
  assert.equal((themeFile.content.match(/\bCardThemeData\(/g) || []).length, 2);
  assert.equal((themeFile.content.match(/\bDialogThemeData\(/g) || []).length, 2);
  assert.equal((themeFile.content.match(/\bTabBarThemeData\(/g) || []).length, 2);

  const pubspec = readFileSync(resolve('campusgrid_flutter/pubspec.yaml'), 'utf-8');
  assert.match(pubspec, /assets\/data\//);
});

test('all campusgrid_flutter lib Dart files import every referenced project type', () => {
  const { project } = loadGlobals();
  const libDart = project.FILES.filter((f) => f.path.startsWith('lib/') && f.path.endsWith('.dart'));
  const defs = new Map<string, string>();
  for (const f of libDart) {
    for (const m of f.content.matchAll(/^(?:class|enum|typedef)\s+([A-Z]\w*)/gm)) {
      defs.set(m[1], f.path);
    }
  }
  const resolveRel = (fromPath: string, imp: string) => {
    const parts = fromPath.split('/').slice(0, -1);
    for (const seg of imp.split('/')) {
      if (seg === '.' || seg === '') continue;
      if (seg === '..') parts.pop();
      else parts.push(seg);
    }
    return parts.join('/');
  };
  for (const f of libDart) {
    const imported = new Set<string>();
    for (const m of f.content.matchAll(/^import\s+'([^']+)';/gm)) {
      if (!m[1].startsWith('package:') && !m[1].startsWith('dart:')) {
        imported.add(resolveRel(f.path, m[1]));
      }
    }
    const body = f.content
      .replace(/\/\/.*$/gm, '')
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/^import\s+.*;$/gm, '');
    for (const [symbol, defPath] of defs.entries()) {
      if (defPath === f.path) continue;
      const re = new RegExp(`\\b${symbol}\\b`);
      if (re.test(body)) {
        assert.ok(
          imported.has(defPath),
          `${f.path} references ${symbol} (from ${defPath}) without importing it`
        );
      }
    }
  }
});

test('campusgrid_flutter builds a valid PKZip archive matching all 62 entries', () => {
  const { project, zip } = loadGlobals();
  assert.equal(project.FILES.length, 62);
  const bytes = zip.buildZipBytes(project.FILES, { rootFolder: project.PROJECT_NAME });
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  assert.equal(dv.getUint32(0, true), 0x04034B50);
  const eocdOffset = bytes.length - 22;
  assert.equal(dv.getUint32(eocdOffset, true), 0x06054B50);
  assert.equal(dv.getUint16(eocdOffset + 8, true), project.FILES.length);
  assert.equal(dv.getUint16(eocdOffset + 10, true), project.FILES.length);
});
