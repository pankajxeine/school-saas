import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import vm from 'node:vm';

interface FlutterThemeApi {
  THEME_KEY: string;
  getActiveTheme: () => 'light' | 'dark';
  applyTheme: (mode: string) => 'light' | 'dark';
  toggleTheme: () => 'light' | 'dark';
  generateFlutterThemeDart: (mode: string) => string;
}

function loadFlutterTheme(initialAttr = '', initialStorage: Record<string, string> = {}) {
  const storage = new Map<string, string>(Object.entries(initialStorage));
  let dataThemeAttr = initialAttr;

  const sandbox: Record<string, unknown> = {
    localStorage: {
      getItem: (key: string) => (storage.has(key) ? storage.get(key) ?? null : null),
      setItem: (key: string, val: string) => {
        storage.set(key, val);
      },
    },
    document: {
      readyState: 'complete',
      documentElement: {
        getAttribute: (name: string) => (name === 'data-theme' ? dataThemeAttr : null),
        setAttribute: (name: string, val: string) => {
          if (name === 'data-theme') dataThemeAttr = val;
        },
      },
      addEventListener: () => {},
    },
    matchMedia: () => ({ matches: false }),
    setTimeout,
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;

  const scriptPath = resolve('js/flutter_theme.js');
  const code = readFileSync(scriptPath, 'utf-8');
  vm.runInNewContext(code, sandbox, { filename: 'js/flutter_theme.js' });

  return {
    api: sandbox.FlutterTheme as FlutterThemeApi,
    getAttr: () => dataThemeAttr,
    getStorage: (k: string) => storage.get(k),
  };
}

test('generateFlutterThemeDart emits valid M3 light theme', () => {
  const { api } = loadFlutterTheme();
  const dart = api.generateFlutterThemeDart('light');

  assert.match(dart, /import 'package:flutter\/material\.dart';/);
  assert.match(dart, /ThemeData buildLightTheme\(\)/);
  assert.match(dart, /seedColor: const Color\(0xFF0B57D0\)/);
  assert.match(dart, /brightness: Brightness\.light/);
  assert.match(dart, /useMaterial3: true/);
  assert.match(dart, /surface: const Color\(0xFFF7F9FC\)/);
  assert.match(dart, /primary: const Color\(0xFF0B57D0\)/);
  assert.match(dart, /fontFamily: 'Plus Jakarta Sans'/);
});

test('generateFlutterThemeDart emits valid M3 dark theme', () => {
  const { api } = loadFlutterTheme();
  const dart = api.generateFlutterThemeDart('dark');

  assert.match(dart, /ThemeData buildDarkTheme\(\)/);
  assert.match(dart, /seedColor: const Color\(0xFF0B57D0\)/);
  assert.match(dart, /brightness: Brightness\.dark/);
  assert.match(dart, /surface: const Color\(0xFF10131A\)/);
  assert.match(dart, /primary: const Color\(0xFFA8C7FA\)/);
  assert.match(dart, /error: const Color\(0xFFF2B8B5\)/);
});

test('applyTheme and toggleTheme persist state and sync data-theme', () => {
  const env = loadFlutterTheme();
  assert.equal(env.api.THEME_KEY, 'flutter.m3.theme');
  assert.equal(env.api.getActiveTheme(), 'light');

  const dark = env.api.toggleTheme();
  assert.equal(dark, 'dark');
  assert.equal(env.getAttr(), 'dark');
  assert.equal(env.getStorage('flutter.m3.theme'), 'dark');
  assert.equal(env.api.getActiveTheme(), 'dark');

  const light = env.api.toggleTheme();
  assert.equal(light, 'light');
  assert.equal(env.getAttr(), 'light');
  assert.equal(env.getStorage('flutter.m3.theme'), 'light');
});

test('getActiveTheme falls back to saved localStorage preference', () => {
  const env = loadFlutterTheme('', { 'flutter.m3.theme': 'dark' });
  assert.equal(env.api.getActiveTheme(), 'dark');
});

test('applyTheme normalizes invalid values to light', () => {
  const env = loadFlutterTheme('dark', { 'flutter.m3.theme': 'dark' });
  const next = env.api.applyTheme('midnight');
  assert.equal(next, 'light');
  assert.equal(env.getAttr(), 'light');
  assert.equal(env.getStorage('flutter.m3.theme'), 'light');
});
