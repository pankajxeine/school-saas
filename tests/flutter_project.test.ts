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

interface FlutterProjectFilesApi {
  PROJECT_NAME: string;
  PLATFORMS: Array<{ id: string; label: string; runCmd: string; buildCmd: string }>;
  FILES: ProjectFile[];
  getGroups: () => string[];
  getFile: (path: string) => ProjectFile;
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

  vm.runInNewContext(readFileSync(resolve('js/flutter_project_files.js'), 'utf-8'), sandbox);
  vm.runInNewContext(readFileSync(resolve('js/zip_export.js'), 'utf-8'), sandbox);

  return {
    project: sandbox.FlutterProjectFiles as FlutterProjectFilesApi,
    zip: sandbox.ZipExport as ZipExportApi,
  };
}

test('project manifest includes Web, Android, iOS, and Windows runner files', () => {
  const { project } = loadGlobals();
  const platformIds = Array.from(project.PLATFORMS.map((p) => p.id)).sort();
  assert.deepEqual(platformIds, ['android', 'ios', 'web', 'windows']);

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
    'android/app/src/main/kotlin/com/workspace/saas_admin_flutter/MainActivity.kt',
    'ios/Runner/Info.plist',
    'ios/Runner/AppDelegate.swift',
    'windows/CMakeLists.txt',
    'windows/runner/main.cpp',
    'windows/runner/runner.exe.manifest',
    'lib/main.dart',
    'lib/theme/app_theme.dart',
    'lib/widgets/adaptive_shell.dart',
    'lib/widgets/workspace_top_bar.dart',
    'lib/widgets/responsive_data_view.dart',
    'lib/widgets/splash_screen.dart',
    'lib/auth/auth_service.dart',
    'lib/auth/login_page.dart',
    'lib/auth/forgot_password_page.dart',
    'lib/auth/forgot_username_page.dart',
    'lib/screens/applications_screen.dart',
    'lib/screens/users_screen.dart',
    'lib/routing/app_router.dart',
    'lib/state/workspace_controller.dart',
    'test/workspace_controller_test.dart',
  ];

  for (const rel of required) {
    assert.ok(paths.has(rel), `Missing required project file in manifest: ${rel}`);
    assert.ok(existsSync(resolve('flutter_project', rel)), `Missing materialized file on disk: flutter_project/${rel}`);
  }
});

test('all 14 Flutter screens exist and Dart files have balanced braces', () => {
  const { project } = loadGlobals();
  const screens = project.FILES.filter((f) => f.path.startsWith('lib/screens/'));
  assert.equal(screens.length, 14);

  for (const f of project.FILES) {
    if (!f.path.endsWith('.dart')) continue;
    let depth = 0;
    for (const ch of f.content) {
      if (ch === '{') depth++;
      if (ch === '}') depth--;
      assert.ok(depth >= 0, `Unmatched closing brace in ${f.path}`);
    }
    assert.equal(depth, 0, `Unclosed brace in ${f.path}`);
  }
});

test('ZipExport builds a valid PKZip archive with exact CRC32 and entry count', () => {
  const { project, zip } = loadGlobals();
  const crcCheck = zip.crc32(new TextEncoder().encode('123456789'));
  assert.equal(crcCheck, 0xCBF43926);

  const bytes = zip.buildZipBytes(project.FILES, { rootFolder: project.PROJECT_NAME });
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);

  // Local header signature PK\x03\x04
  assert.equal(dv.getUint32(0, true), 0x04034B50);

  // End of Central Directory record at tail (22 bytes)
  const eocdOffset = bytes.length - 22;
  assert.equal(dv.getUint32(eocdOffset, true), 0x06054B50);
  assert.equal(dv.getUint16(eocdOffset + 8, true), project.FILES.length);
  assert.equal(dv.getUint16(eocdOffset + 10, true), project.FILES.length);

  // Central directory starts at recorded offset with PK\x01\x02
  const cdOffset = dv.getUint32(eocdOffset + 16, true);
  assert.equal(dv.getUint32(cdOffset, true), 0x02014B50);
});
