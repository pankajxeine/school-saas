# Keyline Auth — Multi-Channel Flutter Identity Server Console

Complete cross-platform Flutter 3.27+ application modeled on `auth_schema` v4 (37 tables, 1 view, 52 functions, 32 trigger definitions).

## Supported Channels
- **Web (PWA / Chrome / Edge)**: `flutter run -d chrome` / `flutter build web --release`
- **Android (Phone & Tablet)**: `flutter run -d android` / `flutter build apk --release`
- **iOS (iPhone & iPad)**: `flutter run -d ios` / `flutter build ipa --release`
- **Windows (Desktop)**: `flutter run -d windows` / `flutter build windows --release`

## Included Modules (12 Screens)
1. **Overview** — Application -> Tenant -> Client topology & live metrics
2. **Applications** — `tenant` vs `platform` registry with revocation
3. **Tenants** — Workspaces owned by one application, default policies
4. **Domains** — Custom DNS TXT verification & primary hostname rule
5. **SSO Connections** — OIDC/SAML upstream IdPs & home-realm domains
6. **OAuth Clients** — `web`, `native` (public+PKCE), and `api` (confidential, zero redirects)
7. **Resource APIs** — Shared/private APIs, JWT/opaque format, TTL & scopes
8. **Users & Memberships** — Global identities, effective policy, erasure
9. **Sign-In Gate & Sessions** — `fn_user_access`, lockout, linked OIDC revoke
10. **Platform Operators** — Singleton policy, super-admin guard, permissions
11. **Keys & Encryption** — AES-256-GCM rotation, backlog & JWKS lifecycle
12. **Events & Schema** — Append-only logs, outbox relay & 37-table catalog

## Quick Start
```bash
flutter pub get
flutter test
flutter run -d chrome     # or android / ios / windows
```
