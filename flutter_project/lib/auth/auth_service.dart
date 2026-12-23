import 'dart:async';

/// Authenticated session returned by the dummy authentication service.
class WorkspaceAuthSession {
  const WorkspaceAuthSession({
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
class WorkspaceAuthResult<T> {
  const WorkspaceAuthResult.ok({required this.message, this.data}) : success = true;
  const WorkspaceAuthResult.fail(this.message)
      : success = false,
        data = null;

  final bool success;
  final String message;
  final T? data;
}

/// Local simulated authentication client replacing a real backend during preview.
class WorkspaceAuthService {
  const WorkspaceAuthService._();

  static const String demoUsername = 'saas.admin';
  static const String demoEmail = 'admin@saasadmin.io';
  static const String demoPassword = 'Admin@2026';
  static const String demoDisplayName = 'Maya Lin';
  static const String demoRole = 'Workspace Admin';

  static String maskEmail(String email) {
    final parts = email.split('@');
    if (parts.length != 2) return '***';
    final name = parts[0];
    final domain = parts[1];
    final visible = name.length <= 2 ? name.substring(0, 1) : name.substring(0, 2);
    return '$visible***@$domain';
  }

  static Future<WorkspaceAuthResult<WorkspaceAuthSession>> login({
    required String identifier,
    required String password,
    bool rememberMe = true,
  }) async {
    await Future<void>.delayed(const Duration(milliseconds: 650));
    final id = identifier.trim().toLowerCase();
    final pass = password;

    if (id.isEmpty || pass.isEmpty) {
      return const WorkspaceAuthResult.fail('Enter your username or email and password.');
    }

    final validUser = id == demoUsername.toLowerCase() || id == demoEmail.toLowerCase();
    if (!validUser || pass != demoPassword) {
      return const WorkspaceAuthResult.fail(
        'Invalid credentials. Use demo account $demoEmail (or $demoUsername) and password $demoPassword.',
      );
    }

    final session = WorkspaceAuthSession(
      username: demoUsername,
      email: demoEmail,
      displayName: demoDisplayName,
      role: demoRole,
      token: 'demo_${DateTime.now().millisecondsSinceEpoch}_${rememberMe ? "rm" : "tmp"}',
      signedInAt: DateTime.now(),
    );
    return WorkspaceAuthResult.ok(
      message: 'Signed in as ${session.displayName}.',
      data: session,
    );
  }

  static Future<WorkspaceAuthResult<String>> requestPasswordReset({
    required String identifier,
  }) async {
    await Future<void>.delayed(const Duration(milliseconds: 650));
    final id = identifier.trim().toLowerCase();
    if (id.isEmpty) {
      return const WorkspaceAuthResult.fail('Enter your registered email address or username.');
    }

    final matchesDemo = id == demoEmail.toLowerCase() || id == demoUsername.toLowerCase();
    if (!matchesDemo) {
      return const WorkspaceAuthResult.fail(
        'No account found for that email or username. Try $demoEmail or $demoUsername.',
      );
    }

    final code = (100000 + (DateTime.now().millisecondsSinceEpoch % 899999)).toString();
    return WorkspaceAuthResult.ok(
      message: 'Password reset link and code $code sent to ${maskEmail(demoEmail)} (simulated).',
      data: code,
    );
  }

  static Future<WorkspaceAuthResult<String>> recoverUsername({
    required String email,
  }) async {
    await Future<void>.delayed(const Duration(milliseconds: 650));
    final normalized = email.trim().toLowerCase();
    if (normalized.isEmpty || !normalized.contains('@')) {
      return const WorkspaceAuthResult.fail('Enter a valid recovery email address.');
    }

    if (normalized != demoEmail.toLowerCase()) {
      return const WorkspaceAuthResult.fail(
        'No username matched that email address. Try $demoEmail.',
      );
    }

    return const WorkspaceAuthResult.ok(
      message: 'Account found! Your username has also been sent to $demoEmail (simulated).',
      data: demoUsername,
    );
  }
}
