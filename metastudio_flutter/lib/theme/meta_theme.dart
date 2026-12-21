import 'package:flutter/material.dart';

class MetaColors {
  static const canvas = Color(0xFFF5F6F8);
  static const surface = Color(0xFFFFFFFF);
  static const surfaceAlt = Color(0xFFF9FAFB);
  static const codeBg = Color(0xFF0F172A);
  static const codeInk = Color(0xFFE2E8F0);

  static const ink = Color(0xFF0F172A);
  static const inkSecondary = Color(0xFF334155);
  static const inkMuted = Color(0xFF64748B);

  static const border = Color(0xFFE2E8F0);
  static const borderStrong = Color(0xFFCBD5E1);

  static const accent = Color(0xFF1D4ED8);
  static const accentSoft = Color(0xFFEFF6FF);
  static const ok = Color(0xFF047857);
  static const okSoft = Color(0xFFF6FDF9);
  static const warn = Color(0xFFB45309);
  static const warnSoft = Color(0xFFFFFDF5);
  static const danger = Color(0xFFB91C1C);
  static const dangerSoft = Color(0xFFFEF2F2);
  static const info = Color(0xFF0369A1);

  static Color toneColor(String? tone) {
    switch (tone) {
      case 'ok':
        return ok;
      case 'warn':
        return warn;
      case 'danger':
        return danger;
      case 'info':
        return info;
      case 'accent':
        return accent;
      default:
        return inkMuted;
    }
  }

  static Color rowTint(String? tone) {
    switch (tone) {
      case 'accent':
        return const Color(0xFFF8FBFF);
      case 'ok':
        return okSoft;
      case 'warn':
        return warnSoft;
      case 'danger':
        return dangerSoft;
      case 'muted':
        return const Color(0xFFF8FAFC);
      default:
        return surface;
    }
  }
}

class MetaTheme {
  static ThemeData light() {
    final colorScheme = ColorScheme.fromSeed(
      seedColor: MetaColors.accent,
      brightness: Brightness.light,
      surface: MetaColors.surface,
    );

    return ThemeData(
      useMaterial3: true,
      colorScheme: colorScheme,
      scaffoldBackgroundColor: MetaColors.canvas,
      dividerColor: MetaColors.border,
      appBarTheme: const AppBarTheme(
        backgroundColor: MetaColors.surface,
        foregroundColor: MetaColors.ink,
        elevation: 0,
        scrolledUnderElevation: 0,
        surfaceTintColor: Colors.transparent,
      ),
      cardTheme: CardThemeData(
        color: MetaColors.surface,
        elevation: 0,
        margin: EdgeInsets.zero,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(8),
          side: const BorderSide(color: MetaColors.border),
        ),
      ),
      dialogTheme: DialogThemeData(
        backgroundColor: MetaColors.surface,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(10),
          side: const BorderSide(color: MetaColors.border),
        ),
      ),
      tabBarTheme: const TabBarThemeData(
        labelColor: MetaColors.accent,
        unselectedLabelColor: MetaColors.inkMuted,
        indicatorColor: MetaColors.accent,
      ),
      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        fillColor: MetaColors.surface,
        isDense: true,
        contentPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
        border: OutlineInputBorder(
          borderRadius: BorderRadius.circular(6),
          borderSide: const BorderSide(color: MetaColors.borderStrong),
        ),
        enabledBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(6),
          borderSide: const BorderSide(color: MetaColors.borderStrong),
        ),
        focusedBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(6),
          borderSide: const BorderSide(color: MetaColors.accent, width: 1.5),
        ),
      ),
    );
  }
}
