# Keyline Auth — Multi-Channel Flutter Identity Server Console

Stylish monochrome Steel-Teal Flutter 3.27+ application powered by the **BLoC pattern** (`flutter_bloc`), adaptive **right slide-over sheets** (desktop/tablet) and **bottom sheets** (mobile), modeled on `auth_schema` v4 plus an interactive visual Workflow Builder.

## Supported Channels
- **Web (PWA / Chrome / Edge)**: `flutter run -d chrome` / `flutter build web --release`
- **Android (Phone & Tablet)**: `flutter run -d android` / `flutter build apk --release`
- **iOS (iPhone & iPad)**: `flutter run -d ios` / `flutter build ipa --release`
- **Windows (Desktop)**: `flutter run -d windows` / `flutter build windows --release`

## Included Modules (15 Screens)
1. **Overview** — Hero banner, KPI cards, 4-step identity topology, mini bar chart & live feed
2. **Applications** — `tenant` vs `platform` registry with active context switching
3. **Tenants & Security Policies** — Workspaces, CRM versions & per-tenant policy editor
4. **Domains (DNS)** — Custom DNS TXT verification & primary hostname rule
5. **SSO Connections** — OIDC / SAML 2.0 upstream IdPs & home-realm domains
6. **OAuth Clients** — `web`, `native` (public+PKCE), and `api` (M2M) with secret rotation & API links
7. **Resource APIs & Scopes** — JWT/opaque token format, TTL, audience & granular scopes
8. **OIDC Configuration** — Issuer endpoints, signing algorithm, token TTL sliders & live discovery JSON
9. **Users & Memberships** — Global identities, strictest effective policy, unlock & GDPR erasure
10. **Credentials & MFA** — Argon2id passwords, WebAuthn Passkeys, TOTP & recovery codes
11. **Sign-In Gate & Sessions** — Live `fn_user_access` simulator, lockout & session revocation
12. **Operators & RBAC** — Singleton policy, last super-admin guard & 11-code permission matrix
13. **Keys & Encryption** — AES-256-GCM rotation, live backlog drain & JWKS signing key lifecycle
14. **Workflows Builder** — Interactive draggable node-graph, bezier YES/NO edges, inspector, dry-run & JSON
15. **Events, Outbox & Schema** — Audit stream, CRM sync relay & 37-table `auth_schema v4` catalog

## Quick Start
```bash
flutter pub get
flutter test
flutter run -d chrome     # or android / ios / windows
```
