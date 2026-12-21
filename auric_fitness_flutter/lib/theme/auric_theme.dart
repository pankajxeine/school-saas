import 'package:flutter/material.dart';

class AuricColors {
  const AuricColors._();

  static const Color canvas = Color(0xFF080808);
  static const Color sidebar = Color(0xFF0C0C0E);
  static const Color surface = Color(0xFF121215);
  static const Color surfaceAlt = Color(0xFF18181C);
  static const Color border = Color(0xFF2B2720);
  static const Color borderSubtle = Color(0xFF1E1C18);

  static const Color gold = Color(0xFFD4AF37);
  static const Color goldHover = Color(0xFFE5C355);
  static const Color goldDeep = Color(0xFFB38E22);
  static const Color goldInk = Color(0xFFEBCB68);
  static const Color goldSoft = Color(0x24D4AF37);
  static const Color goldBorder = Color(0x5CD4AF37);

  static const Color ink = Color(0xFFF5F2EB);
  static const Color inkSecondary = Color(0xFFCAC3B6);
  static const Color inkMuted = Color(0xFF8F8779);
  static const Color inkInverse = Color(0xFF09090A);

  static const Color ok = Color(0xFF4ADE80);
  static const Color warn = Color(0xFFF59E0B);
  static const Color danger = Color(0xFFF87171);
  static const Color info = Color(0xFF7AB8F5);
}

class AuricTheme {
  const AuricTheme._();

  static ThemeData dark() {
    final scheme = ColorScheme.dark(
      primary: AuricColors.gold,
      onPrimary: AuricColors.inkInverse,
      secondary: AuricColors.goldInk,
      surface: AuricColors.surface,
      onSurface: AuricColors.ink,
      error: AuricColors.danger,
    );

    return ThemeData(
      useMaterial3: true,
      brightness: Brightness.dark,
      colorScheme: scheme,
      scaffoldBackgroundColor: AuricColors.canvas,
      dividerColor: AuricColors.border,
      appBarTheme: const AppBarTheme(
        backgroundColor: AuricColors.sidebar,
        foregroundColor: AuricColors.ink,
        elevation: 0,
        scrolledUnderElevation: 0,
        surfaceTintColor: Colors.transparent,
      ),
      cardTheme: CardThemeData(
        color: AuricColors.surface,
        elevation: 0,
        margin: EdgeInsets.zero,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(12),
          side: const BorderSide(color: AuricColors.border),
        ),
      ),
      dialogTheme: DialogThemeData(
        backgroundColor: AuricColors.surface,
        surfaceTintColor: Colors.transparent,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(14),
          side: const BorderSide(color: AuricColors.goldBorder),
        ),
      ),
      tabBarTheme: const TabBarThemeData(
        labelColor: AuricColors.goldInk,
        unselectedLabelColor: AuricColors.inkMuted,
        indicatorColor: AuricColors.gold,
      ),
      filledButtonTheme: FilledButtonThemeData(
        style: FilledButton.styleFrom(
          backgroundColor: AuricColors.gold,
          foregroundColor: AuricColors.inkInverse,
          textStyle: const TextStyle(fontWeight: FontWeight.w700, fontSize: 13),
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(8)),
        ),
      ),
      outlinedButtonTheme: OutlinedButtonThemeData(
        style: OutlinedButton.styleFrom(
          foregroundColor: AuricColors.ink,
          side: const BorderSide(color: AuricColors.border),
          textStyle: const TextStyle(fontWeight: FontWeight.w600, fontSize: 13),
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(8)),
        ),
      ),
      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        fillColor: AuricColors.surfaceAlt,
        isDense: true,
        contentPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 11),
        border: OutlineInputBorder(
          borderRadius: BorderRadius.circular(8),
          borderSide: const BorderSide(color: AuricColors.border),
        ),
        enabledBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(8),
          borderSide: const BorderSide(color: AuricColors.border),
        ),
        focusedBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(8),
          borderSide: const BorderSide(color: AuricColors.gold),
        ),
      ),
      chipTheme: ChipThemeData(
        backgroundColor: AuricColors.surfaceAlt,
        selectedColor: AuricColors.goldSoft,
        side: const BorderSide(color: AuricColors.border),
        labelStyle: const TextStyle(color: AuricColors.inkSecondary, fontSize: 12.5, fontWeight: FontWeight.w600),
        secondaryLabelStyle: const TextStyle(color: AuricColors.goldInk, fontSize: 12.5, fontWeight: FontWeight.w700),
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(8)),
      ),
      checkboxTheme: CheckboxThemeData(
        fillColor: WidgetStateProperty.resolveWith((states) =>
            states.contains(WidgetState.selected) ? AuricColors.gold : Colors.transparent),
        checkColor: WidgetStateProperty.all(AuricColors.inkInverse),
        side: const BorderSide(color: AuricColors.goldBorder, width: 1.4),
      ),
    );
  }

  static ThemeData lightPreview() => ThemeData(
        useMaterial3: true,
        brightness: Brightness.dark,
        scaffoldBackgroundColor: AuricColors.canvas,
        cardTheme: CardThemeData(
          color: AuricColors.surface,
          elevation: 0,
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(12),
            side: const BorderSide(color: AuricColors.border),
          ),
        ),
        dialogTheme: DialogThemeData(
          backgroundColor: AuricColors.surface,
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(14),
            side: const BorderSide(color: AuricColors.goldBorder),
          ),
        ),
        tabBarTheme: const TabBarThemeData(
          labelColor: AuricColors.goldInk,
          unselectedLabelColor: AuricColors.inkMuted,
          indicatorColor: AuricColors.gold,
        ),
      );
}
