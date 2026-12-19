import 'package:auth_server_flutter/domain/auth_rules.dart';
import 'package:auth_server_flutter/models/auth_models.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  test('validRedirectUris enforces profile rules and rejects wildcards', () {
    expect(AuthRules.validRedirectUris(ClientProfile.web, ['https://app.example.com/cb']), isTrue);
    expect(AuthRules.validRedirectUris(ClientProfile.web, ['https://*.example.com/cb']), isFalse);
    expect(AuthRules.validRedirectUris(ClientProfile.native, ['com.keyline.auth:/oauth2redirect']), isTrue);
    expect(AuthRules.validRedirectUris(ClientProfile.api, ['https://app.example.com/cb']), isFalse);
  });

  test('deriveClientProfile matches PostgreSQL fn_derive_client_profile', () {
    expect(AuthRules.deriveClientProfile(ClientKind.confidential, false, []), ClientProfile.api);
    expect(AuthRules.deriveClientProfile(ClientKind.publicClient, true, ['com.app.id:/cb']), ClientProfile.native);
    expect(AuthRules.deriveClientProfile(ClientKind.confidential, true, ['https://app.id/cb']), ClientProfile.web);
  });

  test('effective policy selects strictest rule across tenants and platform', () {
    final eff = AuthRules.computeEffectivePolicy(const [
      SecurityPolicy(mfaRequired: false, passwordMinLength: 10, passwordHistoryCount: 5, lockoutThreshold: 6, lockoutMinutes: 10),
      SecurityPolicy(mfaRequired: true, passwordMinLength: 14, passwordHistoryCount: 12, lockoutThreshold: 4, lockoutMinutes: 30, passwordMaxAgeDays: 90),
    ]);
    expect(eff.mfaRequired, isTrue);
    expect(eff.passwordMinLength, 14);
    expect(eff.lockoutThreshold, 4);
    expect(eff.passwordMaxAgeDays, 90);
  });
}
