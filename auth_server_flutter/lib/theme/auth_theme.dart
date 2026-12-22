import 'package:flutter/material.dart';

class AuthPalette {
  const AuthPalette._();

  static const Color indigo = Color(0xFF4F46E5);
  static const Color indigoDeep = Color(0xFF312E81);
  static const Color violet = Color(0xFF7C3AED);
  static const Color sky = Color(0xFF0284C7);
  static const Color cyan = Color(0xFF06B6D4);
  static const Color teal = Color(0xFF0D9488);
  static const Color emerald = Color(0xFF059669);
  static const Color amber = Color(0xFFD97706);
  static const Color rose = Color(0xFFE11D48);

  static const Color ok = emerald;
  static const Color warn = amber;
  static const Color danger = rose;
  static const Color info = sky;

  static const Color canvasLight = Color(0xFFF4F6FB);
  static const Color surfaceLight = Color(0xFFFFFFFF);
  static const Color borderLight = Color(0xFFE2E8F0);
  static const Color inkLight = Color(0xFF0F172A);

  static const Color canvasDark = Color(0xFF090D16);
  static const Color surfaceDark = Color(0xFF111827);
  static const Color borderDark = Color(0xFF1F2A3E);
  static const Color inkDark = Color(0xFFF1F5F9);

  static const LinearGradient heroIndigoViolet = LinearGradient(
    begin: Alignment.topLeft,
    end: Alignment.bottomRight,
    colors: [Color(0xFF312E81), Color(0xFF4F46E5), Color(0xFF7C3AED)],
  );
}

class AuthTheme {
  const AuthTheme._();

  static ThemeData light() {
    final scheme = ColorScheme.fromSeed(
      seedColor: AuthPalette.indigo,
      brightness: Brightness.light,
      primary: AuthPalette.indigo,
      secondary: AuthPalette.violet,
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
          borderRadius: BorderRadius.circular(14),
          side: const BorderSide(color: AuthPalette.borderLight),
        ),
      ),
      dialogTheme: DialogThemeData(
        backgroundColor: AuthPalette.surfaceLight,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(18)),
      ),
      tabBarTheme: const TabBarThemeData(
        labelColor: AuthPalette.indigo,
        indicatorColor: AuthPalette.indigo,
      ),
      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        fillColor: const Color(0xFFF8FAFC),
        border: OutlineInputBorder(borderRadius: BorderRadius.circular(10), borderSide: const BorderSide(color: AuthPalette.borderLight)),
        enabledBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(10), borderSide: const BorderSide(color: AuthPalette.borderLight)),
        focusedBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(10), borderSide: const BorderSide(color: AuthPalette.indigo, width: 1.6)),
        contentPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 12),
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
      seedColor: AuthPalette.indigo,
      brightness: Brightness.dark,
      primary: const Color(0xFF818CF8),
      secondary: const Color(0xFFA78BFA),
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
          borderRadius: BorderRadius.circular(14),
          side: const BorderSide(color: AuthPalette.borderDark),
        ),
      ),
      dialogTheme: DialogThemeData(
        backgroundColor: AuthPalette.surfaceDark,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(18)),
      ),
      tabBarTheme: const TabBarThemeData(
        labelColor: Color(0xFF818CF8),
        indicatorColor: Color(0xFF818CF8),
      ),
      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        fillColor: const Color(0xFF0D1422),
        border: OutlineInputBorder(borderRadius: BorderRadius.circular(10), borderSide: const BorderSide(color: AuthPalette.borderDark)),
        enabledBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(10), borderSide: const BorderSide(color: AuthPalette.borderDark)),
        focusedBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(10), borderSide: const BorderSide(color: Color(0xFF818CF8), width: 1.6)),
        contentPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 12),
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
