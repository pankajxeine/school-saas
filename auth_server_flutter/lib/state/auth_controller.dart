import 'package:flutter/material.dart';
import '../models/auth_models.dart';

class AuthController extends ChangeNotifier {
  AuthController() {
    _seed();
  }

  ThemeMode themeMode = ThemeMode.light;
  String activeRoute = '/overview';
  String activeAppId = 'app-school';

  late List<AuthApplication> applications;
  late List<AuthTenant> tenants;
  late List<OAuthClient> clients;
  late List<ResourceApi> apis;
  late List<AuthUser> users;
  late List<AuthSessionRecord> sessions;
  late List<EncryptionKeyEntry> encryptionKeys;
  late List<SigningKeyEntry> signingKeys;

  AuthApplication get activeApp =>
      applications.firstWhere((a) => a.id == activeAppId, orElse: () => applications.first);

  void toggleTheme() {
    themeMode = themeMode == ThemeMode.dark ? ThemeMode.light : ThemeMode.dark;
    notifyListeners();
  }

  void setRoute(String route) {
    activeRoute = route;
    notifyListeners();
  }

  void setActiveApp(String appId) {
    activeAppId = appId;
    notifyListeners();
  }

  void revokeSession(String sessionId) {
    final s = sessions.firstWhere((x) => x.sessionId == sessionId);
    s.revoked = true;
    notifyListeners();
  }

  void activateSigningKey(String keyId) {
    for (final k in signingKeys) {
      if (k.status == 'active') k.status = 'retiring';
      if (k.keyId == keyId) k.status = 'active';
    }
    notifyListeners();
  }

  void rotateEncryptionKey(String newKeyId, String keyRef) {
    for (final k in encryptionKeys) {
      if (k.status == 'active') k.status = 'decrypt_only';
    }
    encryptionKeys.insert(0, EncryptionKeyEntry(keyId: newKeyId, keyRef: keyRef, status: 'active'));
    notifyListeners();
  }

  void _seed() {
    applications = [
      AuthApplication(id: 'app-school', code: 'campusgrid', name: 'CampusGrid School SaaS', kind: ApplicationKind.tenant, baseDomain: 'campusgrid.app'),
      AuthApplication(id: 'app-health', code: 'medledger', name: 'MedLedger Health', kind: ApplicationKind.tenant, baseDomain: 'medledger.io'),
      AuthApplication(id: 'app-crm', code: 'platform_crm', name: 'Platform CRM Console', kind: ApplicationKind.platform, baseDomain: 'crm.keyline.internal'),
    ];
    tenants = [
      AuthTenant(id: 'ten-gwn', applicationId: 'app-school', code: 'greenwood_north', name: 'Greenwood North', slug: 'greenwood-north', sourceVersion: 14),
      AuthTenant(id: 'ten-gwc', applicationId: 'app-school', code: 'greenwood_city', name: 'Greenwood City College', slug: 'greenwood-city', sourceVersion: 9),
      AuthTenant(id: 'ten-oak', applicationId: 'app-school', code: 'oakridge_intl', name: 'Oakridge International', slug: 'oakridge-intl', status: 'suspended', sourceVersion: 6),
    ];
    clients = [
      OAuthClient(
        clientId: 'campusgrid-flutter-app',
        applicationId: 'app-school',
        name: 'CampusGrid Mobile & Desktop (Flutter)',
        profile: ClientProfile.native,
        kind: ClientKind.publicClient,
        authMethod: 'none',
        pkceRequired: true,
        redirectUris: const ['app.campusgrid.mobile:/oauth2redirect', 'http://127.0.0.1:43821/cb'],
        grantTypes: const ['authorization_code', 'refresh_token'],
      ),
      OAuthClient(
        clientId: 'campusgrid-web-portal',
        applicationId: 'app-school',
        name: 'CampusGrid Web Portal',
        profile: ClientProfile.web,
        kind: ClientKind.confidential,
        authMethod: 'client_secret_basic',
        pkceRequired: true,
        redirectUris: const ['https://campusgrid.app/oauth/callback'],
        grantTypes: const ['authorization_code', 'refresh_token'],
        encryptionKeyId: 'primary',
      ),
      OAuthClient(
        clientId: 'gwn-canteen-sync-api',
        applicationId: 'app-school',
        tenantId: 'ten-gwn',
        name: 'GWN Canteen Sync Worker',
        profile: ClientProfile.api,
        kind: ClientKind.confidential,
        authMethod: 'client_secret_post',
        pkceRequired: false,
        redirectUris: const [],
        grantTypes: const ['client_credentials'],
        encryptionKeyId: 'kms-2026-q4',
      ),
    ];
    apis = const [
      ResourceApi(
        id: 'rs-school-core',
        applicationId: 'app-school',
        name: 'CampusGrid Core API',
        identifier: 'https://api.campusgrid.app/v1',
        audience: 'campusgrid-core-api',
        ttlSeconds: 600,
        tokenFormat: 'jwt',
        scopes: ['students:read', 'students:write', 'finance:read'],
      ),
    ];
    users = [
      AuthUser(id: 'usr-priya', email: 'priya.raman@greenwoodnorth.edu', displayName: 'Priya Raman', mfaEnrolled: true, hasPlatformRole: true),
      AuthUser(id: 'usr-daniel', email: 'daniel.chen@example.org', displayName: 'Daniel Chen'),
      AuthUser(id: 'usr-patel', email: 'arjun.patel@harborviewclinic.org', displayName: 'Dr. Arjun Patel', mfaEnrolled: true, hasPlatformRole: true),
    ];
    sessions = [
      AuthSessionRecord(sessionId: 'ses-101', userName: 'Priya Raman', clientId: 'platform-crm-console', deviceName: 'MacBook Pro · Chrome', oidcSessionUid: 'oidc-uid-8a1f'),
      AuthSessionRecord(sessionId: 'ses-102', userName: 'Priya Raman', clientId: 'campusgrid-flutter-app', deviceName: 'iPhone 16 Pro · Flutter', oidcSessionUid: 'oidc-uid-4c09'),
    ];
    encryptionKeys = [
      EncryptionKeyEntry(keyId: 'kms-2026-q4', keyRef: 'kms:arn:aws:kms:us-west-2:auth-key-2026q4', status: 'active'),
      EncryptionKeyEntry(keyId: 'primary', keyRef: 'env:AUTH_ENCRYPTION_KEY', status: 'decrypt_only'),
    ];
    signingKeys = [
      SigningKeyEntry(keyId: 'sig-eddsa-2026-10', alg: 'EdDSA', status: 'active'),
      SigningKeyEntry(keyId: 'sig-es256-2026-12', alg: 'ES256', status: 'next'),
      SigningKeyEntry(keyId: 'sig-rs256-2026-07', alg: 'RS256', status: 'retiring'),
    ];
  }
}
