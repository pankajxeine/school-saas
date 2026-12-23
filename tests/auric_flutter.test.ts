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
  encoding?: 'base64';
  content: string;
}

interface AuricFlutterApi {
  PROJECT_NAME: string;
  PLATFORMS: Array<{ id: string; label: string; runCmd: string; buildCmd: string }>;
  FILES: ProjectFile[];
}

interface ZipExportApi {
  buildZipBytes: (entries: Array<{ path: string; content: string; encoding?: 'base64' }>, opts?: { rootFolder?: string }) => Uint8Array;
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
    'lib/data/exercise_catalog.dart',
    'lib/models/fitness_models.dart',
    'lib/domain/fit_rules.dart',
    'lib/services/mock_fitness_api.dart',
    'lib/state/fitness_controller.dart',
    'lib/widgets/gold_widgets.dart',
    'lib/widgets/auric_dialogs.dart',
    'lib/widgets/adaptive_auric_shell.dart',
    'lib/widgets/splash_screen.dart',
    'lib/auth/auth_service.dart',
    'lib/auth/auth_gate.dart',
    'lib/auth/login_page.dart',
    'lib/auth/forgot_password_page.dart',
    'lib/auth/forgot_username_page.dart',
    'lib/screens/trainer_detail_screen.dart',
    'lib/screens/trainee_detail_screen.dart',
    'lib/screens/exercise_library_screen.dart',
    'lib/screens/programs_screen.dart',
    'lib/screens/records_screen.dart',
    'lib/main.dart',
    'assets/data/auric_seed.json',
    'assets/images/hero_studio.jpg',
    'assets/images/training_hiit.jpg',
    'assets/images/trainer_marcus.jpg',
    'assets/images/trainer_elena.jpg',
    'assets/images/trainee_priya.jpg',
    'test/fit_rules_test.dart',
  ];

  for (const rel of required) {
    assert.ok(paths.has(rel), `Missing manifest entry: ${rel}`);
    assert.ok(existsSync(resolve('auric_fitness_flutter', rel)), `Missing file on disk: auric_fitness_flutter/${rel}`);
  }
});

test('all 13 Auric Flutter screens exist, match disk, and use Flutter 3.27+ safe Dart', () => {
  const { project } = loadGlobals();
  const screens = project.FILES.filter((f) => f.path.startsWith('lib/screens/'));
  assert.equal(screens.length, 13);

  for (const f of project.FILES) {
    const diskBuf = readFileSync(resolve('auric_fitness_flutter', f.path));
    if (f.encoding === 'base64') {
      assert.equal(diskBuf.toString('base64'), f.content, `Binary asset drifted from manifest for ${f.path}`);
      continue;
    }
    assert.equal(
      diskBuf.toString('utf-8'),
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
    assert.doesNotMatch(f.content, /\.withOpacity\s*\(/, `Deprecated withOpacity in ${f.path}`);
    assert.doesNotMatch(f.content, /\.clamp\([^)]*\)(?!\s*\.(?:toInt|toDouble)\()/, `Missing .toInt()/.toDouble() after .clamp() in ${f.path}`);

    // Catch literal newlines inside single/double-quoted Dart strings (e.g. unescaped \n in JS template literals)
    const lines = f.content.split('\n');
    for (let li = 0; li < lines.length; li++) {
      const line = lines[li];
      const trimmed = line.trim();
      if (trimmed.startsWith('//') || trimmed.startsWith('/*') || trimmed.startsWith('*')) continue;
      let inS = false;
      let inD = false;
      for (let ci = 0; ci < line.length; ci++) {
        const ch = line[ci];
        const nx = line[ci + 1];
        if (!inS && !inD && ch === '/' && nx === '/') break;
        if (inS) {
          if (ch === '\\') { ci++; continue; }
          if (ch === "'") inS = false;
        } else if (inD) {
          if (ch === '\\') { ci++; continue; }
          if (ch === '"') inD = false;
        } else {
          if (ch === "'") inS = true;
          else if (ch === '"') inD = true;
        }
      }
      assert.ok(!inS && !inD, `Unclosed string literal in ${f.path}:${li + 1}: ${trimmed}`);
    }
  }

  const theme = project.FILES.find((f) => f.path === 'lib/theme/auric_theme.dart');
  assert.ok(theme);
  assert.equal((theme.content.match(/\bCardThemeData\(/g) || []).length, 2);
  assert.equal((theme.content.match(/\bDialogThemeData\(/g) || []).length, 2);
  assert.equal((theme.content.match(/\bTabBarThemeData\(/g) || []).length, 2);

  const pubspec = project.FILES.find((f) => f.path === 'pubspec.yaml');
  assert.ok(pubspec);
  assert.match(pubspec.content, /assets\/data\//);
  assert.match(pubspec.content, /assets\/images\//);

  const seedFile = project.FILES.find((f) => f.path === 'assets/data/auric_seed.json');
  assert.ok(seedFile);
  const seed = JSON.parse(seedFile.content);
  assert.equal(seed.trainers.length, 3);
  assert.equal(seed.trainees.length, 4);
  assert.equal(seed.trainingProfiles.length, 5);
  assert.equal(seed.workouts.length, 6);
  assert.equal(seed.dailyTracks.length, 7);
  assert.equal(seed.nutrition.meals.length, 4);
  assert.equal(seed.nutrition.supplements.length, 5);
  assert.equal(seed.health.logs.length, 4);

  // Cross-file Dart symbol-to-import check across all lib/**/*.dart files
  const libFiles = project.FILES.filter((f) => f.path.startsWith('lib/') && f.path.endsWith('.dart'));
  const declsByPath = new Map<string, Set<string>>();
  const allDecls = new Map<string, string[]>();
  for (const f of libFiles) {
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

  for (const f of libFiles) {
    const importedSymbols = new Set<string>();
    const impRe = /^\s*import\s+'([^']+)'/gm;
    let im: RegExpExecArray | null;
    while ((im = impRe.exec(f.content))) {
      const spec = im[1];
      if (spec.startsWith('dart:')) continue;
      if (spec.startsWith('package:')) {
        if (spec.startsWith('package:auric_fitness_flutter/')) {
          const target = `lib/${spec.slice('package:auric_fitness_flutter/'.length)}`;
          assert.ok(declsByPath.has(target), `${f.path} imports missing ${spec}`);
          for (const s of declsByPath.get(target)!) importedSymbols.add(s);
        }
        continue;
      }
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
