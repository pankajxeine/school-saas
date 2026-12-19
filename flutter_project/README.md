# SaaS Admin & Workspace (Flutter Material 3)

Cross-platform multi-tenant B2B SaaS administration application targeting **Web**, **Android**, **iOS**, and **Windows** from a single Dart codebase.

## Architecture
- **AdaptiveShell** (`lib/widgets/adaptive_shell.dart`): Switches automatically between:
  - **Desktop / Web / Windows (`>= 1080px`)**: Persistent M3 `NavigationDrawer` + collapsible 80px `NavigationRail` + `Ctrl+K` / `Cmd+K` shortcuts
  - **Tablet (`720px – 1079px`)**: Compact M3 `NavigationRail`
  - **Mobile Android & iOS (`< 720px`)**: `AppBar` + slide-out `Drawer` + compact header strip + 5-tab `NavigationBar`
- **WorkspaceTopBar** (`lib/widgets/workspace_top_bar.dart`): Persistent global header with workspace switcher dropdown, quick recent menu visits, global search dialog (users, tenants, apps, screens), notification bell with unread badge, and theme toggle.
- **ResponsiveDataView** (`lib/widgets/responsive_data_view.dart`): Defaults to `DataTable` on desktop (`>= 768px`) and `Card` list on mobile (`< 768px`) with a manual `Table` / `Cards` toggle.
- **State Management**: `WorkspaceController` (`ChangeNotifier` + `Provider`) persisted via `SharedPreferences`.
- **Routing**: `go_router` supporting deep links and browser URL history across all 14 screens.
- **Theme**: `AppTheme.light()` and `AppTheme.dark()` built from `ColorScheme.fromSeed(seedColor: Color(0xFF0B57D0))`.

## Quick Start
```bash
# 1. Generate platform runner scaffolding if not already initialized
flutter create --platforms=web,android,ios,windows .

# 2. Install packages
flutter pub get

# 3. Run unit tests
flutter test
```

## Run & Build by Platform
| Target | Run Command | Release Build Command |
|---|---|---|
| **Web** | `flutter run -d chrome` | `flutter build web --release` |
| **Android** | `flutter run -d android` | `flutter build appbundle --release` |
| **iOS** (macOS) | `flutter run -d ios` | `flutter build ipa --release` |
| **Windows** (Windows) | `flutter run -d windows` | `flutter build windows --release` |

## Included Screens (`lib/screens/`)
Landing, Overview, Analytics, Organizations (Tenants), Applications, All Users, Billing, Feature Flags, API & Webhooks, Integrations, Users & Access (RBAC), Audit Log, Alerts & Rules, Workspace Settings.
