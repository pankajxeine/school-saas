import 'package:flutter/material.dart';

class CampusPalette {
  const CampusPalette._();

  static const Color accentLight = Color(0xFF2B4C7E);
  static const Color accentDark = Color(0xFF7BA3E0);

  static const Color canvasLight = Color(0xFFF6F7F9);
  static const Color surfaceLight = Color(0xFFFFFFFF);
  static const Color borderLight = Color(0xFFE2E6EC);
  static const Color inkLight = Color(0xFF111827);
  static const Color mutedLight = Color(0xFF667085);

  static const Color canvasDark = Color(0xFF0D1117);
  static const Color surfaceDark = Color(0xFF141B24);
  static const Color borderDark = Color(0xFF243040);
  static const Color inkDark = Color(0xFFF2F5F8);
  static const Color mutedDark = Color(0xFF8492A6);

  static const Color ok = Color(0xFF156F4B);
  static const Color warn = Color(0xFF9A5B13);
  static const Color danger = Color(0xFFB4232C);
  static const Color info = Color(0xFF2B568A);
}

class CampusTheme {
  const CampusTheme._();

  static ThemeData light() {
    final scheme = ColorScheme.fromSeed(
      seedColor: CampusPalette.accentLight,
      brightness: Brightness.light,
      primary: CampusPalette.accentLight,
      surface: CampusPalette.surfaceLight,
    );
    return ThemeData(
      useMaterial3: true,
      colorScheme: scheme,
      scaffoldBackgroundColor: CampusPalette.canvasLight,
      dividerColor: CampusPalette.borderLight,
      cardTheme: CardThemeData(
        color: CampusPalette.surfaceLight,
        elevation: 0,
        margin: EdgeInsets.zero,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(8),
          side: const BorderSide(color: CampusPalette.borderLight),
        ),
      ),
      dialogTheme: DialogThemeData(
        backgroundColor: CampusPalette.surfaceLight,
        surfaceTintColor: Colors.transparent,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(10),
          side: const BorderSide(color: CampusPalette.borderLight),
        ),
      ),
      tabBarTheme: const TabBarThemeData(
        labelColor: CampusPalette.accentLight,
        unselectedLabelColor: CampusPalette.mutedLight,
        indicatorColor: CampusPalette.accentLight,
      ),
      appBarTheme: const AppBarTheme(
        backgroundColor: CampusPalette.surfaceLight,
        foregroundColor: CampusPalette.inkLight,
        elevation: 0,
        scrolledUnderElevation: 0,
        surfaceTintColor: Colors.transparent,
      ),
      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        fillColor: CampusPalette.surfaceLight,
        isDense: true,
        contentPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
        border: OutlineInputBorder(
          borderRadius: BorderRadius.circular(6),
          borderSide: const BorderSide(color: CampusPalette.borderLight),
        ),
        enabledBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(6),
          borderSide: const BorderSide(color: CampusPalette.borderLight),
        ),
      ),
    );
  }

  static ThemeData dark() {
    final scheme = ColorScheme.fromSeed(
      seedColor: CampusPalette.accentDark,
      brightness: Brightness.dark,
      primary: CampusPalette.accentDark,
      surface: CampusPalette.surfaceDark,
    );
    return ThemeData(
      useMaterial3: true,
      colorScheme: scheme,
      scaffoldBackgroundColor: CampusPalette.canvasDark,
      dividerColor: CampusPalette.borderDark,
      cardTheme: CardThemeData(
        color: CampusPalette.surfaceDark,
        elevation: 0,
        margin: EdgeInsets.zero,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(8),
          side: const BorderSide(color: CampusPalette.borderDark),
        ),
      ),
      dialogTheme: DialogThemeData(
        backgroundColor: CampusPalette.surfaceDark,
        surfaceTintColor: Colors.transparent,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(10),
          side: const BorderSide(color: CampusPalette.borderDark),
        ),
      ),
      tabBarTheme: const TabBarThemeData(
        labelColor: CampusPalette.accentDark,
        unselectedLabelColor: CampusPalette.mutedDark,
        indicatorColor: CampusPalette.accentDark,
      ),
      appBarTheme: const AppBarTheme(
        backgroundColor: CampusPalette.surfaceDark,
        foregroundColor: CampusPalette.inkDark,
        elevation: 0,
        scrolledUnderElevation: 0,
        surfaceTintColor: Colors.transparent,
      ),
      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        fillColor: CampusPalette.surfaceDark,
        isDense: true,
        contentPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
        border: OutlineInputBorder(
          borderRadius: BorderRadius.circular(6),
          borderSide: const BorderSide(color: CampusPalette.borderDark),
        ),
        enabledBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(6),
          borderSide: const BorderSide(color: CampusPalette.borderDark),
        ),
      ),
    );
  }
}
