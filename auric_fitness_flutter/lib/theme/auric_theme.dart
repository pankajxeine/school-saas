import 'package:flutter/material.dart';

class AuricColors {
  static const Color canvas = Color(0xFF080808);
  static const Color sidebar = Color(0xFF0C0C0E);
  static const Color surface = Color(0xFF121215);
  static const Color surfaceAlt = Color(0xFF18181C);
  static const Color border = Color(0xFF2B2720);
  static const Color gold = Color(0xFFD4AF37);
  static const Color goldInk = Color(0xFFEBCB68);
  static const Color ink = Color(0xFFF5F2EB);
  static const Color inkMuted = Color(0xFF8F8779);
  static const Color ok = Color(0xFF4ADE80);
  static const Color warn = Color(0xFFF59E0B);
}

class AuricTheme {
  static ThemeData dark() {
    final scheme = ColorScheme.dark(
      primary: AuricColors.gold,
      onPrimary: const Color(0xFF09090A),
      surface: AuricColors.surface,
      onSurface: AuricColors.ink,
      secondary: AuricColors.goldInk,
      outline: AuricColors.border,
    );
    return ThemeData(
      useMaterial3: true,
      brightness: Brightness.dark,
      colorScheme: scheme,
      scaffoldBackgroundColor: AuricColors.canvas,
      cardTheme: const CardThemeData(
        color: AuricColors.surface,
        elevation: 0,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.all(Radius.circular(10)),
          side: BorderSide(color: AuricColors.border),
        ),
      ),
      textTheme: const TextTheme(
        headlineMedium: TextStyle(color: AuricColors.ink, fontSize: 28, fontWeight: FontWeight.w700),
        titleMedium: TextStyle(color: AuricColors.ink, fontSize: 16, fontWeight: FontWeight.w600),
        bodyMedium: TextStyle(color: AuricColors.ink, fontSize: 13.5),
      ),
    );
  }

  static ThemeData obsidianGoldCompact() {
    return dark().copyWith(
      cardTheme: const CardThemeData(
        color: AuricColors.surfaceAlt,
        elevation: 0,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.all(Radius.circular(8)),
          side: BorderSide(color: AuricColors.border),
        ),
      ),
    );
  }
}
