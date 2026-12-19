import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';

/// Flutter Material 3 color system aligned across Web, Android, iOS, and Windows.
abstract final class AppTheme {
  static const Color seedColor = Color(0xFF0B57D0);

  static ThemeData light() {
    final scheme = ColorScheme.fromSeed(
      seedColor: seedColor,
      brightness: Brightness.light,
    ).copyWith(
      primary: const Color(0xFF0B57D0),
      onPrimary: const Color(0xFFFFFFFF),
      primaryContainer: const Color(0xFFD3E3FD),
      onPrimaryContainer: const Color(0xFF041E49),
      secondary: const Color(0xFF006874),
      surface: const Color(0xFFF7F9FC),
      surfaceContainerLowest: const Color(0xFFFFFFFF),
      surfaceContainerLow: const Color(0xFFF0F4F9),
      surfaceContainer: const Color(0xFFE9EEF6),
      onSurface: const Color(0xFF1A1D24),
      onSurfaceVariant: const Color(0xFF4E5666),
      outlineVariant: const Color(0xFFD3DAE5),
      error: const Color(0xFFB3261E),
    );
    return _build(scheme);
  }

  static ThemeData dark() {
    final scheme = ColorScheme.fromSeed(
      seedColor: seedColor,
      brightness: Brightness.dark,
    ).copyWith(
      primary: const Color(0xFFA8C7FA),
      onPrimary: const Color(0xFF062E6F),
      primaryContainer: const Color(0xFF0B439C),
      onPrimaryContainer: const Color(0xFFDCE9FF),
      secondary: const Color(0xFF6DD5E4),
      surface: const Color(0xFF10131A),
      surfaceContainerLowest: const Color(0xFF151923),
      surfaceContainerLow: const Color(0xFF1A1F2B),
      surfaceContainer: const Color(0xFF202634),
      onSurface: const Color(0xFFE6E9F2),
      onSurfaceVariant: const Color(0xFFA8B1C4),
      outlineVariant: const Color(0xFF31394A),
      error: const Color(0xFFF2B8B5),
    );
    return _build(scheme);
  }

  static ThemeData _build(ColorScheme scheme) {
    final textTheme = GoogleFonts.plusJakartaSansTextTheme(
      ThemeData(brightness: scheme.brightness).textTheme,
    ).apply(
      bodyColor: scheme.onSurface,
      displayColor: scheme.onSurface,
    );

    return ThemeData(
      useMaterial3: true,
      colorScheme: scheme,
      textTheme: textTheme,
      scaffoldBackgroundColor: scheme.surface,
      cardTheme: CardThemeData(
        elevation: 0,
        color: scheme.surfaceContainerLowest,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(20),
          side: BorderSide(color: scheme.outlineVariant),
        ),
      ),
      navigationDrawerTheme: NavigationDrawerThemeData(
        backgroundColor: scheme.surfaceContainerLow,
        indicatorColor: scheme.primaryContainer,
        indicatorShape: const StadiumBorder(),
      ),
      navigationBarTheme: NavigationBarThemeData(
        backgroundColor: scheme.surfaceContainerLow,
        indicatorColor: scheme.primaryContainer,
        height: 72,
      ),
      filledButtonTheme: FilledButtonThemeData(
        style: FilledButton.styleFrom(
          shape: const StadiumBorder(),
          padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 14),
        ),
      ),
      outlinedButtonTheme: OutlinedButtonThemeData(
        style: OutlinedButton.styleFrom(
          shape: const StadiumBorder(),
          side: BorderSide(color: scheme.outlineVariant),
          padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 14),
        ),
      ),
      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        fillColor: scheme.surfaceContainerLowest,
        border: OutlineInputBorder(
          borderRadius: BorderRadius.circular(12),
          borderSide: BorderSide(color: scheme.outlineVariant),
        ),
        enabledBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(12),
          borderSide: BorderSide(color: scheme.outlineVariant),
        ),
      ),
    );
  }
}
