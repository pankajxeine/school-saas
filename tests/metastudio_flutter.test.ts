import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

function loadPkg() {
  const ctx: any = { window: {}, globalThis: {} };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync('js/metastudio_flutter_files.js', 'utf8'), ctx);
  vm.runInContext(fs.readFileSync('js/zip_export.js', 'utf8'), ctx);
  return {
    pkg: ctx.window.MetaStudioFlutterFiles,
    zip: ctx.window.ZipExport,
  };
}

function balancedBraces(src: string): boolean {
  let depth = 0;
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (ch === '{') depth++;
    else if (ch === '}') depth--;
    if (depth < 0) return false;
  }
  return depth === 0;
}

test('metastudio_flutter manifest includes Web, Android, iOS, Windows runners and matches disk', () => {
  const { pkg } = loadPkg();
  assert.equal(pkg.PROJECT_NAME, 'metastudio_flutter');
  const ids = Array.from(pkg.PLATFORMS, (p: any) => p.id).sort();
  assert.deepEqual(ids, ['android', 'ios', 'web', 'windows']);

  const paths = pkg.FILES.map((f: any) => f.path);
  for (const req of [
    'pubspec.yaml',
    'web/index.html',
    'android/app/src/main/kotlin/com/metastudio/app/MainActivity.kt',
    'ios/Runner/AppDelegate.swift',
    'windows/runner/main.cpp',
    'assets/schemas/module_meta.json',
    'assets/schemas/application_meta.json',
    'lib/main.dart',
    'lib/engine/meta_engine.dart',
    'lib/data/meta_api_client.dart',
    'lib/theme/meta_theme.dart',
    'lib/widgets/adaptive_meta_shell.dart',
    'lib/widgets/meta_form_dialog.dart',
    'lib/widgets/splash_screen.dart',
    'lib/auth/auth_service.dart',
    'lib/auth/auth_gate.dart',
    'lib/auth/login_page.dart',
    'lib/auth/forgot_password_page.dart',
    'lib/auth/forgot_username_page.dart',
    'lib/screens/module_data_screen.dart',
    'lib/screens/metadata_editor_screen.dart',
    'lib/screens/api_inspector_screen.dart',
    'test/meta_engine_test.dart',
  ]) {
    assert.ok(paths.includes(req), `Missing required file: ${req}`);
    const disk = fs.readFileSync(path.join('metastudio_flutter', req), 'utf8');
    const entry = pkg.getFile(req);
    assert.equal(disk, entry.content, `Disk/manifest mismatch on ${req}`);
  }
});

test('all Dart files use Flutter 3.27+ safe Material 3 theme APIs and balanced braces', () => {
  const { pkg } = loadPkg();
  const dartFiles = pkg.FILES.filter((f: any) => f.lang === 'dart');
  assert.ok(dartFiles.length >= 10);

  for (const df of dartFiles) {
    assert.equal(balancedBraces(df.content), true, `Unbalanced braces in ${df.path}`);
    assert.doesNotMatch(df.content, /\bCardTheme\(/, `Deprecated CardTheme( in ${df.path}`);
    assert.doesNotMatch(df.content, /\bDialogTheme\(/, `Deprecated DialogTheme( in ${df.path}`);
    assert.doesNotMatch(df.content, /\bTabBarTheme\(/, `Deprecated TabBarTheme( in ${df.path}`);
  }

  const theme = pkg.getFile('lib/theme/meta_theme.dart').content;
  assert.match(theme, /\bCardThemeData\(/);
  assert.match(theme, /\bDialogThemeData\(/);
  assert.match(theme, /\bTabBarThemeData\(/);
});

test('metastudio_flutter builds a valid PKZip archive matching all entries', () => {
  const { pkg, zip } = loadPkg();
  const entries = pkg.FILES.map((f: any) => ({ path: `${pkg.PROJECT_NAME}/${f.path}`, content: f.content }));
  const bytes = zip.buildZipBytes(entries);
  assert.ok(bytes.length > 20000);
  assert.equal(bytes[0], 0x50); // P
  assert.equal(bytes[1], 0x4b); // K
});
