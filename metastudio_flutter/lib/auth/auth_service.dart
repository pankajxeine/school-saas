import 'dart:async';

/// Authenticated session returned by the dummy authentication service.
class MetaAuthSession {
  const MetaAuthSession({
    required this.username,
    required this.email,
    required this.displayName,
    required this.role,
    required this.token,
    required this.signedInAt,
  });

  final String username;
  final String email;
  final String displayName;
  final String role;
  final String token;
  final DateTime signedInAt;
}

/// Typed result for dummy login, password reset, and username lookup calls.
class MetaAuthResult<T> {
  const MetaAuthResult.ok({required this.message, this.data}) : success = true;
  const MetaAuthResult.fail(this.message)
      : success = false,
        data = null;

  final bool success;
  final String message;
  final T? data;
}

/// Local simulated authentication client replacing a real backend during preview.
class MetaAuthService {
  const MetaAuthService._();

  static const String demoUsername = 'meta.admin';
  static const String demoEmail = 'architect@metastudio.dev';
  static const String demoPassword = 'Meta@2026';
  static const String demoDisplayName = 'Rohan Mehta';
  static const String demoRole = 'Schema Architect';

  static String maskEmail(String email) {
    final parts = email.split('@');
    if (parts.length != 2) return '***';
    final name = parts[0];
    final domain = parts[1];
    final visible = name.length <= 2 ? name.substring(0, 1) : name.substring(0, 2);
    return '$visible***@$domain';
  }

  static Future<MetaAuthResult<MetaAuthSession>> login({
    required String identifier,
    required String password,
    bool rememberMe = true,
  }) async {
    await Future<void>.delayed(const Duration(milliseconds: 650));
    final id = identifier.trim().toLowerCase();
    final pass = password;

    if (id.isEmpty || pass.isEmpty) {
      return const MetaAuthResult.fail('Enter your username or email and password.');
    }

    final validUser = id == demoUsername.toLowerCase() || id == demoEmail.toLowerCase();
    if (!validUser || pass != demoPassword) {
      return const MetaAuthResult.fail(
        'Invalid credentials. Use demo account $demoEmail (or $demoUsername) and password $demoPassword.',
      );
    }

    final session = MetaAuthSession(
      username: demoUsername,
      email: demoEmail,
      displayName: demoDisplayName,
      role: demoRole,
      token: 'demo_${DateTime.now().millisecondsSinceEpoch}_${rememberMe ? "rm" : "tmp"}',
      signedInAt: DateTime.now(),
    );
    return MetaAuthResult.ok(
      message: 'Signed in as ${session.displayName}.',
      data: session,
    );
  }

  static Future<MetaAuthResult<String>> requestPasswordReset({
    required String identifier,
  }) async {
    await Future<void>.delayed(const Duration(milliseconds: 650));
    final id = identifier.trim().toLowerCase();
    if (id.isEmpty) {
      return const MetaAuthResult.fail('Enter your registered email address or username.');
    }

    final matchesDemo = id == demoEmail.toLowerCase() || id == demoUsername.toLowerCase();
    if (!matchesDemo) {
      return const MetaAuthResult.fail(
        'No account found for that email or username. Try $demoEmail or $demoUsername.',
      );
    }

    final code = (100000 + (DateTime.now().millisecondsSinceEpoch % 899999)).toString();
    return MetaAuthResult.ok(
      message: 'Password reset link and code $code sent to ${maskEmail(demoEmail)} (simulated).',
      data: code,
    );
  }

  static Future<MetaAuthResult<String>> recoverUsername({
    required String email,
  }) async {
    await Future<void>.delayed(const Duration(milliseconds: 650));
    final normalized = email.trim().toLowerCase();
    if (normalized.isEmpty || !normalized.contains('@')) {
      return const MetaAuthResult.fail('Enter a valid recovery email address.');
    }

    if (normalized != demoEmail.toLowerCase()) {
      return const MetaAuthResult.fail(
        'No username matched that email address. Try $demoEmail.',
      );
    }

    return const MetaAuthResult.ok(
      message: 'Account found! Your username has also been sent to $demoEmail (simulated).',
      data: demoUsername,
    );
  }
}
