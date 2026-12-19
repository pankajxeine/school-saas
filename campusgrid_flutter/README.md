# CampusGrid School SaaS — Multi-Channel Flutter App

Complete cross-platform Flutter 3.24+ School SaaS project modeled on the 26-schema, 203-table PostgreSQL architecture (`SMS-SQL.sql`).

## Supported Channels
- **Web (PWA / Chrome / Edge)**: `flutter run -d chrome` / `flutter build web --release`
- **Android (Phone & Tablet)**: `flutter run -d android` / `flutter build apk --release`
- **iOS (iPhone & iPad)**: `flutter run -d ios` / `flutter build ipa --release`
- **Windows (Desktop)**: `flutter run -d windows` / `flutter build windows --release`
- **Native Adaptive UX**: Automatic desktop sidebar/table (>=1024dp), tablet rail (768–1023dp), and mobile bottom nav + card list (<768dp) with manual Table/Cards toggle.

## Modules Included (20 Screens)
1. **Role-Based Dashboards** — Staff/Admin, Teacher, Parent/Guardian, Student
2. **Student Management (SIS)** — Roster, guardians, allergy flags, unified person identity
3. **Admissions** — Inquiries, applications, seat checks, status pipeline
4. **Academic Management** — K-12 Grade Levels & Higher-Ed Credit Offerings
5. **Timetable** — Bell schedules, clash-free periods & substitutions
6. **Attendance** — P/A/L/E/H/OD weighted calculation, submitted correction reason guard, leaves
7. **Examinations** — Assessment weight cap (<=100%), marks, grade bands, GPA/CGPA
8. **LMS** — Assignments, submissions & grading queue
9. **Fee & Finance** — Invoices, live derived status, payment allocation, expenses
10. **Canteen & Allergy Safety** — Prepaid wallets, daily spend limits & anaphylaxis HARD BLOCK
11. **Library** — Catalog, circulation, issue/return & overdue fines
12. **Transport** — Fleet routes, seat utilization & compliance expiry alerts
13. **Hostel Management** — Rooms, beds & gate outpass workflow
14. **Inventory** — Stock ledger & reorder alerts
15. **Clinic & Health** — Medical profiles, severe allergy alerts & BMI
16. **Discipline & Merits** — Behavior incidents & house standings
17. **Visitors & Gate Passes** — On-campus board, watchlist & early exit passes
18. **Staff & HR** — Faculty directory, leave balances, approvals & payroll
19. **Communications, Events & Placements** — Notices, PTM slots, alumni & employer drives
20. **IAM, Certificates & Schema Explorer** — Audit trail, certificates & 26-schema reference

## Quick Start
```bash
flutter pub get
flutter test
flutter run -d chrome     # or android / ios / windows
```
