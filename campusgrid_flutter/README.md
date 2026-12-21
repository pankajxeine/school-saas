# CampusGrid School SaaS — Multi-Channel Flutter App

Complete cross-platform Flutter 3.27+ School SaaS project matching the CampusGrid web preview 1:1, backed by the bundled real seed dataset (`assets/data/school_seed.json`) and the 26-schema, 203-table PostgreSQL catalog (`assets/data/schema_catalog.json`).

## Supported Channels
- **Web (PWA / Chrome / Edge)**: `flutter run -d chrome` / `flutter build web --release`
- **Android (Phone & Tablet)**: `flutter run -d android` / `flutter build apk --release`
- **iOS (iPhone & iPad)**: `flutter run -d ios` / `flutter build ipa --release`
- **Windows (Desktop)**: `flutter run -d windows` / `flutter build windows --release`

## Highlights (1:1 Preview Parity)
- **Role-Aware Adaptive Shell**: Grouped sidebar (desktop), NavigationRail (tablet), Drawer + NavigationBar (mobile), campus switcher (`GW-N`, `GW-C`, `OR-K12`), persona switcher (`Staff`, `Teacher`, `Parent`, `Student`), global Quick Search dialog, Notifications bell with unread badge, and light/dark theme toggle.
- **4 Persona Dashboards**: Staff/Admin (Fee Aging donut chart, Attendance snapshot bars, Approvals Queue, Compliance Watch, Audit log), Teacher (unified dual-role identity banner, LMS grading queue, Class Average bars, Teaching Schedule, PTM slots), Parent/Guardian (child switcher, allergy guard banner, Pay Invoice, Wallet Top-Up, Leave Request dialog, Report Card, PTM booking), Student (Assignments submit, Schedule, Grades, Library fines / Higher-Ed placement drives).
- **24 Interactive Screens**: Full responsive Table/Cards views with live search, modal dialogs, charts, and stateful mutations across Students, Admissions, Academics, Timetable, Attendance, Exams & GPA, LMS, Finance, Canteen & Allergy Safety, Library, Transport, Hostel, Inventory, Health & BMI, Discipline & House Standings, Visitors & Gate Passes, Events & PTM, Notices, Staff/HR, Alumni, Placements, IAM/Certificates/Audit, and the 26-schema / 203-table Schema Explorer.

## Quick Start
```bash
flutter pub get
flutter test
flutter run -d chrome     # or android / ios / windows
```
