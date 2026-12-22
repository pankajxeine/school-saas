import 'package:flutter/material.dart';

class AuthPalette {
  const AuthPalette._();

  static const Color accentLight = Color(0xFF1B4E6B);
  static const Color accentDark = Color(0xFF6EB4DB);

  static const Color canvasLight = Color(0xFFF5F7FA);
  static const Color surfaceLight = Color(0xFFFFFFFF);
  static const Color borderLight = Color(0xFFE2E7EE);
  static const Color inkLight = Color(0xFF0F172A);

  static const Color canvasDark = Color(0xFF0B1016);
  static const Color surfaceDark = Color(0xFF121922);
  static const Color borderDark = Color(0xFF212D3C);
  static const Color inkDark = Color(0xFFF1F5F9);

  static const Color ok = Color(0xFF15803D);
  static const Color warn = Color(0xFFB45309);
  static const Color danger = Color(0xFFB91C1C);
  static const Color info = Color(0xFF1B4E6B);
}

class AuthTheme {
  const AuthTheme._();

  static ThemeData light() {
    final scheme = ColorScheme.fromSeed(
      seedColor: AuthPalette.accentLight,
      brightness: Brightness.light,
      primary: AuthPalette.accentLight,
      secondary: AuthPalette.accentLight,
      surface: AuthPalette.surfaceLight,
    );
    return ThemeData(
      useMaterial3: true,
      colorScheme: scheme,
      scaffoldBackgroundColor: AuthPalette.canvasLight,
      dividerColor: AuthPalette.borderLight,
      cardTheme: CardThemeData(
        color: AuthPalette.surfaceLight,
        elevation: 0,
        margin: EdgeInsets.zero,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(8),
          side: const BorderSide(color: AuthPalette.borderLight),
        ),
      ),
      dialogTheme: DialogThemeData(
        backgroundColor: AuthPalette.surfaceLight,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
      ),
      tabBarTheme: const TabBarThemeData(
        labelColor: AuthPalette.accentLight,
        indicatorColor: AuthPalette.accentLight,
      ),
      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        fillColor: const Color(0xFFF8FAFC),
        border: OutlineInputBorder(borderRadius: BorderRadius.circular(6), borderSide: const BorderSide(color: AuthPalette.borderLight)),
        enabledBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(6), borderSide: const BorderSide(color: AuthPalette.borderLight)),
        focusedBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(6), borderSide: const BorderSide(color: AuthPalette.accentLight, width: 1.5)),
        contentPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 11),
      ),
      appBarTheme: const AppBarTheme(
        backgroundColor: AuthPalette.surfaceLight,
        foregroundColor: AuthPalette.inkLight,
        elevation: 0,
        scrolledUnderElevation: 0,
        surfaceTintColor: Colors.transparent,
      ),
    );
  }

  static ThemeData dark() {
    final scheme = ColorScheme.fromSeed(
      seedColor: AuthPalette.accentDark,
      brightness: Brightness.dark,
      primary: AuthPalette.accentDark,
      secondary: AuthPalette.accentDark,
      surface: AuthPalette.surfaceDark,
    );
    return ThemeData(
      useMaterial3: true,
      colorScheme: scheme,
      scaffoldBackgroundColor: AuthPalette.canvasDark,
      dividerColor: AuthPalette.borderDark,
      cardTheme: CardThemeData(
        color: AuthPalette.surfaceDark,
        elevation: 0,
        margin: EdgeInsets.zero,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(8),
          side: const BorderSide(color: AuthPalette.borderDark),
        ),
      ),
      dialogTheme: DialogThemeData(
        backgroundColor: AuthPalette.surfaceDark,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
      ),
      tabBarTheme: const TabBarThemeData(
        labelColor: AuthPalette.accentDark,
        indicatorColor: AuthPalette.accentDark,
      ),
      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        fillColor: const Color(0xFF0E151D),
        border: OutlineInputBorder(borderRadius: BorderRadius.circular(6), borderSide: const BorderSide(color: AuthPalette.borderDark)),
        enabledBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(6), borderSide: const BorderSide(color: AuthPalette.borderDark)),
        focusedBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(6), borderSide: const BorderSide(color: AuthPalette.accentDark, width: 1.5)),
        contentPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 11),
      ),
      appBarTheme: const AppBarTheme(
        backgroundColor: AuthPalette.surfaceDark,
        foregroundColor: AuthPalette.inkDark,
        elevation: 0,
        scrolledUnderElevation: 0,
        surfaceTintColor: Colors.transparent,
      ),
    );
  }
}
