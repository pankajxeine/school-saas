# MetaStudio Flutter

Metadata-driven CRUD engine, generic widget renderer, dynamic form validation, business rules, conditional data views, visual + raw JSON schema editor, and pluggable REST API inspector targeting **Web, Android (native), iOS, and Windows Desktop**.

## Quick Start

```bash
flutter pub get
flutter test
flutter run -d chrome     # Web
flutter run -d android    # Android (native)
flutter run -d ios        # iOS
flutter run -d windows    # Windows Desktop
```

## Architecture

- `lib/engine/meta_engine.dart` — Pure condition evaluator, validation rules, dynamic field rules, business rules (`beforeSave` / `beforeDelete`), conditional view styling, masking, API URL builder, filter/sort/pagination, and statistics engine.
- `lib/data/meta_api_client.dart` — Pluggable REST adapter supporting both Local REST (in-memory preloaded with sample Applications & Modules) and External HTTP Base URL (`http` package with Bearer token).
- `lib/widgets/` — 100% metadata-driven KPI strip, search/filter bar, adaptive Table/Cards list, dynamic Create/Edit form dialog, Detail view dialog, and responsive shell.
- `lib/screens/` — Generic Module Data view, Metadata Editor (visual tabs + Raw JSON live hot-reload), and API & Permissions Inspector.
- `assets/schemas/` — Enhanced `module_meta.json` v2.0 and companion `application_meta.json` schemas.
