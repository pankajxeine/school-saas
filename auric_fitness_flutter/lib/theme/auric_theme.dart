import 'package:flutter/material.dart';

class AuricAssets {
  const AuricAssets._();

  static const String heroStudio = 'assets/images/hero_studio.jpg';
  static const String trainingHiit = 'assets/images/training_hiit.jpg';
  static const String trainerMarcus = 'assets/images/trainer_marcus.jpg';
  static const String trainerElena = 'assets/images/trainer_elena.jpg';
  static const String traineePriya = 'assets/images/trainee_priya.jpg';

  static String? portraitForTrainer(String id) => switch (id) {
        'co-marcus' => trainerMarcus,
        'co-elena' => trainerElena,
        _ => null,
      };

  static String? portraitForTrainee(String id) => switch (id) {
        'tr-priya' => traineePriya,
        _ => null,
      };
}

class AuricColors {
  const AuricColors._();

  // 60% obsidian velvet canvas & deep structural surfaces
  static const Color canvas = Color(0xFF060607);
  static const Color sidebar = Color(0xFF0A0A0D);
  static const Color surface = Color(0xFF101014);
  static const Color surfaceAlt = Color(0xFF16161B);
  static const Color surfaceElevated = Color(0xFF1C1C22);

  // Subtle warm-champagne hairline borders
  static const Color border = Color(0xFF28231B);
  static const Color borderSubtle = Color(0xFF1A1814);
  static const Color borderStrong = Color(0xFF3E3524);

  // 10% brushed champagne-gold accent spectrum
  static const Color gold = Color(0xFFD8B652);
  static const Color goldHover = Color(0xFFEBD07A);
  static const Color goldBright = Color(0xFFF3DFA0);
  static const Color goldDeep = Color(0xFFA27F26);
  static const Color goldInk = Color(0xFFEDD482);
  static const Color goldSoft = Color(0x1FD8B652);
  static const Color goldGlow = Color(0x33D8B652);
  static const Color goldBorder = Color(0x52D8B652);

  // Warm alabaster ink hierarchy (high WCAG contrast on obsidian)
  static const Color ink = Color(0xFFF7F3EA);
  static const Color inkSecondary = Color(0xFFC8C0B1);
  static const Color inkMuted = Color(0xFF8C8476);
  static const Color inkInverse = Color(0xFF090806);

  // Restrained semantic state hues (always paired with text labels)
  static const Color ok = Color(0xFF4ADE80);
  static const Color warn = Color(0xFFF2B34B);
  static const Color danger = Color(0xFFF27474);
  static const Color info = Color(0xFF7CB4F0);
}

class AuricGradients {
  const AuricGradients._();

  static const LinearGradient goldMetal = LinearGradient(
    begin: Alignment.topLeft,
    end: Alignment.bottomRight,
    colors: [AuricColors.goldBright, AuricColors.gold, AuricColors.goldDeep],
  );

  static const LinearGradient goldSheen = LinearGradient(
    begin: Alignment.centerLeft,
    end: Alignment.centerRight,
    colors: [Colors.transparent, AuricColors.gold, Colors.transparent],
  );

  static const LinearGradient obsidianCard = LinearGradient(
    begin: Alignment.topLeft,
    end: Alignment.bottomRight,
    colors: [Color(0xFF141311), Color(0xFF0E0E12)],
  );

  static const LinearGradient goldTintedCard = LinearGradient(
    begin: Alignment.topLeft,
    end: Alignment.bottomRight,
    colors: [Color(0xFF1D180F), Color(0xFF101014), Color(0xFF0B0B0E)],
  );

  static const LinearGradient heroScrim = LinearGradient(
    begin: Alignment.centerLeft,
    end: Alignment.centerRight,
    stops: [0.0, 0.56, 1.0],
    colors: [Color(0xF5060607), Color(0xCC0A0908), Color(0x4A060607)],
  );

  static const LinearGradient verticalScrim = LinearGradient(
    begin: Alignment.topCenter,
    end: Alignment.bottomCenter,
    colors: [Color(0x88060607), Color(0xCC060607), Color(0xF2060607)],
  );
}

class AuricTheme {
  const AuricTheme._();

  static ThemeData dark() {
    const scheme = ColorScheme.dark(
      primary: AuricColors.gold,
      onPrimary: AuricColors.inkInverse,
      secondary: AuricColors.goldInk,
      onSecondary: AuricColors.inkInverse,
      surface: AuricColors.surface,
      onSurface: AuricColors.ink,
      error: AuricColors.danger,
      onError: AuricColors.inkInverse,
    );

    return ThemeData(
      useMaterial3: true,
      brightness: Brightness.dark,
      colorScheme: scheme,
      scaffoldBackgroundColor: AuricColors.canvas,
      dividerColor: AuricColors.borderSubtle,
      dividerTheme: const DividerThemeData(color: AuricColors.borderSubtle, thickness: 1),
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
          borderRadius: BorderRadius.circular(14),
          side: const BorderSide(color: AuricColors.border),
        ),
      ),
      dialogTheme: DialogThemeData(
        backgroundColor: AuricColors.surface,
        surfaceTintColor: Colors.transparent,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(16),
          side: const BorderSide(color: AuricColors.goldBorder),
        ),
      ),
      tabBarTheme: const TabBarThemeData(
        labelColor: AuricColors.goldInk,
        unselectedLabelColor: AuricColors.inkMuted,
        indicatorColor: AuricColors.gold,
        dividerColor: AuricColors.borderSubtle,
      ),
      filledButtonTheme: FilledButtonThemeData(
        style: FilledButton.styleFrom(
          backgroundColor: AuricColors.gold,
          foregroundColor: AuricColors.inkInverse,
          disabledBackgroundColor: AuricColors.surfaceElevated,
          disabledForegroundColor: AuricColors.inkMuted,
          padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 13),
          textStyle: const TextStyle(fontWeight: FontWeight.w700, fontSize: 13, letterSpacing: 0.25),
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(8)),
        ),
      ),
      outlinedButtonTheme: OutlinedButtonThemeData(
        style: OutlinedButton.styleFrom(
          foregroundColor: AuricColors.ink,
          side: const BorderSide(color: AuricColors.borderStrong),
          padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 12),
          textStyle: const TextStyle(fontWeight: FontWeight.w600, fontSize: 13, letterSpacing: 0.15),
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(8)),
        ),
      ),
      textButtonTheme: TextButtonThemeData(
        style: TextButton.styleFrom(
          foregroundColor: AuricColors.goldInk,
          textStyle: const TextStyle(fontWeight: FontWeight.w600, fontSize: 13),
        ),
      ),
      segmentedButtonTheme: SegmentedButtonThemeData(
        style: ButtonStyle(
          backgroundColor: WidgetStateProperty.resolveWith((states) =>
              states.contains(WidgetState.selected) ? AuricColors.goldSoft : AuricColors.surface),
          foregroundColor: WidgetStateProperty.resolveWith((states) =>
              states.contains(WidgetState.selected) ? AuricColors.goldInk : AuricColors.inkSecondary),
          side: WidgetStateProperty.resolveWith((states) =>
              BorderSide(color: states.contains(WidgetState.selected) ? AuricColors.goldBorder : AuricColors.border)),
          shape: WidgetStateProperty.all(RoundedRectangleBorder(borderRadius: BorderRadius.circular(8))),
          textStyle: WidgetStateProperty.all(const TextStyle(fontSize: 12.5, fontWeight: FontWeight.w600)),
        ),
      ),
      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        fillColor: AuricColors.surfaceAlt,
        isDense: true,
        hintStyle: const TextStyle(color: AuricColors.inkMuted, fontSize: 13),
        labelStyle: const TextStyle(color: AuricColors.inkSecondary, fontSize: 13),
        contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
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
          borderSide: const BorderSide(color: AuricColors.gold, width: 1.2),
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
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(4)),
      ),
      snackBarTheme: SnackBarThemeData(
        backgroundColor: AuricColors.surfaceElevated,
        contentTextStyle: const TextStyle(color: AuricColors.ink, fontSize: 13),
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(10),
          side: const BorderSide(color: AuricColors.goldBorder),
        ),
        behavior: SnackBarBehavior.floating,
      ),
      tooltipTheme: TooltipThemeData(
        decoration: BoxDecoration(
          color: AuricColors.surfaceElevated,
          borderRadius: BorderRadius.circular(8),
          border: Border.all(color: AuricColors.goldBorder),
        ),
        textStyle: const TextStyle(color: AuricColors.ink, fontSize: 12),
      ),
      scrollbarTheme: ScrollbarThemeData(
        thumbColor: WidgetStateProperty.all(AuricColors.borderStrong),
        radius: const Radius.circular(6),
      ),
      textTheme: const TextTheme(
        displaySmall: TextStyle(fontSize: 34, fontWeight: FontWeight.w700, letterSpacing: -0.9, height: 1.06, color: AuricColors.ink),
        headlineMedium: TextStyle(fontSize: 27, fontWeight: FontWeight.w700, letterSpacing: -0.5, height: 1.12, color: AuricColors.ink),
        titleLarge: TextStyle(fontSize: 18, fontWeight: FontWeight.w700, letterSpacing: -0.2, color: AuricColors.ink),
        titleMedium: TextStyle(fontSize: 15, fontWeight: FontWeight.w600, letterSpacing: 0.05, color: AuricColors.ink),
        bodyMedium: TextStyle(fontSize: 13.5, height: 1.48, color: AuricColors.ink),
        bodySmall: TextStyle(fontSize: 12, height: 1.4, color: AuricColors.inkSecondary),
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
            borderRadius: BorderRadius.circular(14),
            side: const BorderSide(color: AuricColors.border),
          ),
        ),
        dialogTheme: DialogThemeData(
          backgroundColor: AuricColors.surface,
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(16),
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
