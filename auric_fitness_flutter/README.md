# Auric Athletics (Flutter Multi-Channel)

Full black (`#080808`) and brushed champagne gold (`#D4AF37`) fitness application matching the Auric Athletics web preview, backed by a bundled JSON dataset (`assets/data/auric_seed.json`) and async mock API layer (`lib/services/mock_fitness_api.dart`).

## Supported Channels
- **Web (PWA)**: `flutter run -d chrome` / `flutter build web --release`
- **Android (native)**: `flutter run -d android` / `flutter build apk --release`
- **iOS**: `flutter run -d ios` / `flutter build ipa --release`
- **Windows desktop**: `flutter run -d windows` / `flutter build windows --release`

## Complete Screens (8)
1. **Overview** — Obsidian & gold hero banner, 4 KPIs, 6 circular progress rings, today's trainer track, and 7-day brushed-gold weekly bar chart.
2. **Trainer Portfolio** — Specialty filters, coach cards, Inspect Coach modal, and Add Trainer modal.
3. **Trainee Portfolio** — Athlete cards with PRs & body composition, Set Active switcher, Inspect modal, and Add Trainee modal.
4. **Training Profiles & Fitness Track** — Live HIIT Interval Timer, modality filters, 5 training blueprints, searchable Table/Card workout log, and Log Workout modal.
5. **Daily Trainer Workout Track** — Trainee/Trainer toggle, 7-day strip, interactive set checkboxes & weight/rep steppers, live volume, Add Exercise & Sign-Off modals.
6. **Daily Goals** — Quick check-ins, 6 circular progress rings, 7-day consistency bars, and Edit Targets modal.
7. **Nutrition Profile** — Live TDEE macro presets, searchable Table/Card meal log, macro progress bars, daily supplements checklist, and Add Meal modal.
8. **Health Profile & Biometrics** — BMI, BMR, TDEE, VO2 Max, RHR, HRV, readiness, clinical notes, check-in log, and Update Biometrics modal.

## Unit Tests
```bash
flutter test
```
