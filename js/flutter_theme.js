/* ==========================================================================
   Flutter Material 3 Theme Helper, Dart ThemeData Generator & Ripple Effect
   ========================================================================== */

(function (global) {
  'use strict';

  var THEME_KEY = 'flutter.m3.theme';

  var M3_SEED_HEX = '0xFF0B57D0';

  function getActiveTheme() {
    var attr = '';
    if (typeof document !== 'undefined' && document.documentElement) {
      attr = document.documentElement.getAttribute('data-theme') || '';
    }
    if (attr === 'dark' || attr === 'light') return attr;
    try {
      var saved = global.localStorage && global.localStorage.getItem(THEME_KEY);
      if (saved === 'dark' || saved === 'light') return saved;
    } catch (e) {}
    return 'light';
  }

  function applyTheme(mode) {
    var next = mode === 'dark' ? 'dark' : 'light';
    if (typeof document !== 'undefined' && document.documentElement) {
      document.documentElement.setAttribute('data-theme', next);
    }
    try {
      if (global.localStorage) global.localStorage.setItem(THEME_KEY, next);
    } catch (e) {}
    return next;
  }

  function toggleTheme() {
    return applyTheme(getActiveTheme() === 'dark' ? 'light' : 'dark');
  }

  /**
   * Pure generator producing valid Flutter Material 3 ThemeData Dart code
   * aligned with the active ColorScheme tokens in css/tokens.css.
   */
  function generateFlutterThemeDart(mode) {
    var isDark = mode === 'dark';
    var brightness = isDark ? 'Brightness.dark' : 'Brightness.light';
    var surface = isDark ? '0xFF10131A' : '0xFFF7F9FC';
    var surfaceContainerLow = isDark ? '0xFF1A1F2B' : '0xFFF0F4F9';
    var surfaceContainerLowest = isDark ? '0xFF151923' : '0xFFFFFFFF';
    var primary = isDark ? '0xFFA8C7FA' : '0xFF0B57D0';
    var onPrimary = isDark ? '0xFF062E6F' : '0xFFFFFFFF';
    var primaryContainer = isDark ? '0xFF0B439C' : '0xFFD3E3FD';
    var onPrimaryContainer = isDark ? '0xFFDCE9FF' : '0xFF041E49';
    var secondary = isDark ? '0xFF6DD5E4' : '0xFF006874';
    var outlineVariant = isDark ? '0xFF31394A' : '0xFFD3DAE5';
    var onSurface = isDark ? '0xFFE6E9F2' : '0xFF1A1D24';
    var onSurfaceVariant = isDark ? '0xFFA8B1C4' : '0xFF4E5666';
    var error = isDark ? '0xFFF2B8B5' : '0xFFB3261E';
    var fnName = isDark ? 'buildDarkTheme' : 'buildLightTheme';

    return [
      "import 'package:flutter/material.dart';",
      '',
      '/// Material 3 ThemeData matching the SaaS Admin and Workspace UI.',
      'ThemeData ' + fnName + '() {',
      '  final scheme = ColorScheme.fromSeed(',
      '    seedColor: const Color(' + M3_SEED_HEX + '),',
      '    brightness: ' + brightness + ',',
      '  ).copyWith(',
      '    primary: const Color(' + primary + '),',
      '    onPrimary: const Color(' + onPrimary + '),',
      '    primaryContainer: const Color(' + primaryContainer + '),',
      '    onPrimaryContainer: const Color(' + onPrimaryContainer + '),',
      '    secondary: const Color(' + secondary + '),',
      '    surface: const Color(' + surface + '),',
      '    surfaceContainerLowest: const Color(' + surfaceContainerLowest + '),',
      '    surfaceContainerLow: const Color(' + surfaceContainerLow + '),',
      '    onSurface: const Color(' + onSurface + '),',
      '    onSurfaceVariant: const Color(' + onSurfaceVariant + '),',
      '    outlineVariant: const Color(' + outlineVariant + '),',
      '    error: const Color(' + error + '),',
      '  );',
      '',
      '  return ThemeData(',
      '    useMaterial3: true,',
      '    colorScheme: scheme,',
      "    fontFamily: 'Plus Jakarta Sans',",
      '    scaffoldBackgroundColor: scheme.surface,',
      '    cardTheme: CardThemeData(',
      '      elevation: 0,',
      '      color: scheme.surfaceContainerLowest,',
      '      shape: RoundedRectangleBorder(',
      '        borderRadius: BorderRadius.circular(20),',
      '        side: BorderSide(color: scheme.outlineVariant),',
      '      ),',
      '    ),',
      '    navigationDrawerTheme: NavigationDrawerThemeData(',
      '      backgroundColor: scheme.surfaceContainerLow,',
      '      indicatorColor: scheme.primaryContainer,',
      '      indicatorShape: const StadiumBorder(),',
      '    ),',
      '    filledButtonTheme: FilledButtonThemeData(',
      '      style: FilledButton.styleFrom(',
      '        shape: const StadiumBorder(),',
      '        padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 12),',
      '      ),',
      '    ),',
      '    inputDecorationTheme: InputDecorationTheme(',
      '      filled: true,',
      '      fillColor: scheme.surfaceContainerLowest,',
      '      border: OutlineInputBorder(',
      '        borderRadius: BorderRadius.circular(12),',
      '        borderSide: BorderSide(color: scheme.outlineVariant),',
      '      ),',
      '    ),',
      '  );',
      '}'
    ].join('\n');
  }

  /**
   * Subtle Material Ink-Ripple feedback on interactive controls.
   */
  function attachRippleListener() {
    if (typeof document === 'undefined') return;
    document.addEventListener('pointerdown', function (e) {
      if (global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      var target = e.target && e.target.closest
        ? e.target.closest('.split-cta, .pill-btn, .rail-link, .icon-btn, .m3-bottom-nav__item, .segmented__tab')
        : null;
      if (!target || target.disabled) return;
      var rect = target.getBoundingClientRect();
      if (!rect.width || !rect.height) return;

      var wave = document.createElement('span');
      wave.className = 'm3-ripple-wave';
      var size = Math.max(rect.width, rect.height) * 1.4;
      wave.style.width = size + 'px';
      wave.style.height = size + 'px';
      wave.style.left = (e.clientX - rect.left - size / 2) + 'px';
      wave.style.top = (e.clientY - rect.top - size / 2) + 'px';

      target.classList.add('m3-ripple-host');
      target.appendChild(wave);
      setTimeout(function () {
        if (wave.parentNode) wave.parentNode.removeChild(wave);
      }, 480);
    }, { passive: true });
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', attachRippleListener);
    } else {
      attachRippleListener();
    }
  }

  global.FlutterTheme = {
    THEME_KEY: THEME_KEY,
    getActiveTheme: getActiveTheme,
    applyTheme: applyTheme,
    toggleTheme: toggleTheme,
    generateFlutterThemeDart: generateFlutterThemeDart
  };
})(typeof window !== 'undefined' ? window : globalThis);
