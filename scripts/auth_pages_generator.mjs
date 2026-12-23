/* Shared generator for responsive Login, Forgot Password & Forgot Username pages across all 5 Flutter apps. */

export function generateAuthModuleFiles(cfg) {
  const {
    prefix,            // e.g. 'AuthApp', 'Campus', 'Auric', 'Meta', 'Workspace'
    group = 'Auth',
    appTitle,          // e.g. 'Keyline Auth'
    appSubtitle,       // e.g. 'Multi-Tenant OAuth 2.0 & OIDC Control Plane'
    featureBullets,    // string[3]
    brandIcon,         // e.g. 'Icons.shield_outlined'
    demoUsername,      // e.g. 'keyline.admin'
    demoEmail,         // e.g. 'admin@keyline.io'
    demoPassword,      // e.g. 'Keyline@2026'
    demoDisplayName,   // e.g. 'Elena Vance'
    demoRole,          // e.g. 'Platform Super Admin'
    themeImport,       // e.g. '../theme/auth_theme.dart' (or null for pure ColorScheme)
    paletteMode,       // 'auth' | 'campus' | 'auric' | 'meta' | 'scheme'
    withAlphaOnly = false,
  } = cfg;

  const alphaExpr = (colorExpr, opacity) =>
    withAlphaOnly
      ? `${colorExpr}.withAlpha(${Math.round(opacity * 255)})`
      : `${colorExpr}.withValues(alpha: ${opacity})`;

  const colorSetup = (() => {
    if (paletteMode === 'auth') {
      return `
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final bg = isDark ? AuthPalette.canvasDark : AuthPalette.canvasLight;
    final surface = isDark ? AuthPalette.surfaceDark : AuthPalette.surfaceLight;
    final border = isDark ? AuthPalette.borderDark : AuthPalette.borderLight;
    final accent = isDark ? AuthPalette.accentDark : AuthPalette.accentLight;
    final onAccent = isDark ? const Color(0xFF0B1016) : Colors.white;
    final ink = isDark ? AuthPalette.inkDark : AuthPalette.inkLight;
    final muted = isDark ? const Color(0xFF94A3B8) : const Color(0xFF64748B);
    final ok = AuthPalette.ok;
    final danger = AuthPalette.danger;
    final panelBg = isDark ? const Color(0xFF0F1923) : const Color(0xFF1B4E6B);
    final panelInk = Colors.white;
    final panelMuted = const Color(0xFFD2E4EE);`;
    }
    if (paletteMode === 'campus') {
      return `
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final bg = isDark ? CampusPalette.canvasDark : CampusPalette.canvasLight;
    final surface = isDark ? CampusPalette.surfaceDark : CampusPalette.surfaceLight;
    final border = isDark ? CampusPalette.borderDark : CampusPalette.borderLight;
    final accent = isDark ? CampusPalette.accentDark : CampusPalette.accentLight;
    final onAccent = isDark ? const Color(0xFF0D1117) : Colors.white;
    final ink = isDark ? CampusPalette.inkDark : CampusPalette.inkLight;
    final muted = isDark ? CampusPalette.mutedDark : CampusPalette.mutedLight;
    final ok = CampusPalette.ok;
    final danger = CampusPalette.danger;
    final panelBg = isDark ? const Color(0xFF152236) : const Color(0xFF2B4C7E);
    final panelInk = Colors.white;
    final panelMuted = const Color(0xFFD6E2F2);`;
    }
    if (paletteMode === 'auric') {
      return `
    final bg = AuricColors.canvas;
    final surface = AuricColors.surface;
    final border = AuricColors.border;
    final accent = AuricColors.gold;
    final onAccent = AuricColors.inkInverse;
    final ink = AuricColors.ink;
    final muted = AuricColors.inkMuted;
    final ok = AuricColors.ok;
    final danger = AuricColors.danger;
    final panelBg = const Color(0xFF14110B);
    final panelInk = AuricColors.goldInk;
    final panelMuted = AuricColors.inkSecondary;`;
    }
    if (paletteMode === 'meta') {
      return `
    final bg = MetaColors.canvas;
    final surface = MetaColors.surface;
    final border = MetaColors.border;
    final accent = MetaColors.accent;
    final onAccent = Colors.white;
    final ink = MetaColors.ink;
    final muted = MetaColors.inkMuted;
    final ok = MetaColors.ok;
    final danger = MetaColors.danger;
    final panelBg = const Color(0xFF0F172A);
    final panelInk = Colors.white;
    final panelMuted = const Color(0xFFCBD5E1);`;
    }
    return `
    final scheme = Theme.of(context).colorScheme;
    final isDark = scheme.brightness == Brightness.dark;
    final bg = scheme.surface;
    final surface = scheme.surfaceContainerLowest;
    final border = scheme.outlineVariant;
    final accent = scheme.primary;
    final onAccent = scheme.onPrimary;
    final ink = scheme.onSurface;
    final muted = scheme.onSurfaceVariant;
    final ok = isDark ? const Color(0xFF6DD58C) : const Color(0xFF146C2E);
    final danger = scheme.error;
    final panelBg = isDark ? const Color(0xFF0B254E) : const Color(0xFF0B57D0);
    final panelInk = Colors.white;
    final panelMuted = const Color(0xFFD6E4FF);`;
  })();

  const themeImpLine = themeImport ? `import '${themeImport}';\n` : '';
  const auricLogoImport = paletteMode === 'auric' ? `import '../widgets/gold_widgets.dart';\n` : '';
  const brandMarkWidget = paletteMode === 'auric'
    ? `const AuricMonogramLogo(size: 40)`
    : `Container(
        width: 48,
        height: 48,
        decoration: BoxDecoration(
          color: ${alphaExpr('panelInk', 0.14)},
          borderRadius: BorderRadius.circular(14),
          border: Border.all(color: ${alphaExpr('panelInk', 0.28)}),
        ),
        child: const Icon(${brandIcon}, color: Colors.white, size: 26),
      )`;
  const mobileBrandMark = paletteMode === 'auric'
    ? `const AuricMonogramLogo(size: 38)`
    : `Container(
        width: 46,
        height: 46,
        decoration: BoxDecoration(
          color: ${alphaExpr('accent', 0.12)},
          borderRadius: BorderRadius.circular(13),
          border: Border.all(color: ${alphaExpr('accent', 0.30)}),
        ),
        child: Icon(${brandIcon}, color: accent, size: 24),
      )`;

  const panelBorderLine = paletteMode === 'auric'
    ? `border: const Border(right: BorderSide(color: AuricColors.goldBorder, width: 0.8)),`
    : '';

  const bulletsDart = featureBullets
    .map(
      (b) => `            _featureRow(panelMuted, panelInk, ${JSON.stringify(b).replaceAll('"', "'")}),`,
    )
    .join('\n            const SizedBox(height: 12),\n');

  const authServiceContent = `import 'dart:async';

/// Authenticated session returned by the dummy authentication service.
class ${prefix}AuthSession {
  const ${prefix}AuthSession({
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
class ${prefix}AuthResult<T> {
  const ${prefix}AuthResult.ok({required this.message, this.data}) : success = true;
  const ${prefix}AuthResult.fail(this.message)
      : success = false,
        data = null;

  final bool success;
  final String message;
  final T? data;
}

/// Local simulated authentication client replacing a real backend during preview.
class ${prefix}AuthService {
  const ${prefix}AuthService._();

  static const String demoUsername = '${demoUsername}';
  static const String demoEmail = '${demoEmail}';
  static const String demoPassword = '${demoPassword}';
  static const String demoDisplayName = '${demoDisplayName}';
  static const String demoRole = '${demoRole}';

  static String maskEmail(String email) {
    final parts = email.split('@');
    if (parts.length != 2) return '***';
    final name = parts[0];
    final domain = parts[1];
    final visible = name.length <= 2 ? name.substring(0, 1) : name.substring(0, 2);
    return '\$visible***@\$domain';
  }

  static Future<${prefix}AuthResult<${prefix}AuthSession>> login({
    required String identifier,
    required String password,
    bool rememberMe = true,
  }) async {
    await Future<void>.delayed(const Duration(milliseconds: 650));
    final id = identifier.trim().toLowerCase();
    final pass = password;

    if (id.isEmpty || pass.isEmpty) {
      return const ${prefix}AuthResult.fail('Enter your username or email and password.');
    }

    final validUser = id == demoUsername.toLowerCase() || id == demoEmail.toLowerCase();
    if (!validUser || pass != demoPassword) {
      return const ${prefix}AuthResult.fail(
        'Invalid credentials. Use demo account \$demoEmail (or \$demoUsername) and password \$demoPassword.',
      );
    }

    final session = ${prefix}AuthSession(
      username: demoUsername,
      email: demoEmail,
      displayName: demoDisplayName,
      role: demoRole,
      token: 'demo_\${DateTime.now().millisecondsSinceEpoch}_\${rememberMe ? "rm" : "tmp"}',
      signedInAt: DateTime.now(),
    );
    return ${prefix}AuthResult.ok(
      message: 'Signed in as \${session.displayName}.',
      data: session,
    );
  }

  static Future<${prefix}AuthResult<String>> requestPasswordReset({
    required String identifier,
  }) async {
    await Future<void>.delayed(const Duration(milliseconds: 650));
    final id = identifier.trim().toLowerCase();
    if (id.isEmpty) {
      return const ${prefix}AuthResult.fail('Enter your registered email address or username.');
    }

    final matchesDemo = id == demoEmail.toLowerCase() || id == demoUsername.toLowerCase();
    if (!matchesDemo) {
      return const ${prefix}AuthResult.fail(
        'No account found for that email or username. Try \$demoEmail or \$demoUsername.',
      );
    }

    final code = (100000 + (DateTime.now().millisecondsSinceEpoch % 899999)).toString();
    return ${prefix}AuthResult.ok(
      message: 'Password reset link and code \$code sent to \${maskEmail(demoEmail)} (simulated).',
      data: code,
    );
  }

  static Future<${prefix}AuthResult<String>> recoverUsername({
    required String email,
  }) async {
    await Future<void>.delayed(const Duration(milliseconds: 650));
    final normalized = email.trim().toLowerCase();
    if (normalized.isEmpty || !normalized.contains('@')) {
      return const ${prefix}AuthResult.fail('Enter a valid recovery email address.');
    }

    if (normalized != demoEmail.toLowerCase()) {
      return const ${prefix}AuthResult.fail(
        'No username matched that email address. Try \$demoEmail.',
      );
    }

    return const ${prefix}AuthResult.ok(
      message: 'Account found! Your username has also been sent to \$demoEmail (simulated).',
      data: demoUsername,
    );
  }
}
`;

  const shellContent = `import 'package:flutter/material.dart';
${themeImpLine}${auricLogoImport}
/// Shared responsive authentication frame with side brand panel on desktop/tablet and centered card on mobile.
class ${prefix}AuthFrame extends StatelessWidget {
  const ${prefix}AuthFrame({
    super.key,
    required this.title,
    required this.subtitle,
    required this.child,
  });

  final String title;
  final String subtitle;
  final Widget child;

  @override
  Widget build(BuildContext context) {
    final width = MediaQuery.sizeOf(context).width;
    final wide = width >= 900;
${colorSetup}

    final formCard = Container(
      constraints: const BoxConstraints(maxWidth: 440),
      padding: EdgeInsets.symmetric(horizontal: wide ? 36 : 24, vertical: wide ? 38 : 28),
      decoration: BoxDecoration(
        color: surface,
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: border),
        boxShadow: [
          BoxShadow(
            color: ${alphaExpr('ink', paletteMode === 'auric' ? 0.28 : 0.05)},
            blurRadius: 28,
            offset: const Offset(0, 12),
          ),
        ],
      ),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          if (!wide) ...[
            Row(
              children: [
                ${mobileBrandMark},
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        '${appTitle}',
                        style: TextStyle(fontSize: 16, fontWeight: FontWeight.w800, color: ink),
                      ),
                      Text(
                        '${appSubtitle}',
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: TextStyle(fontSize: 11.5, color: muted),
                      ),
                    ],
                  ),
                ),
              ],
            ),
            const SizedBox(height: 24),
          ],
          Text(
            title,
            style: TextStyle(fontSize: 22, fontWeight: FontWeight.w800, letterSpacing: -0.3, color: ink),
          ),
          const SizedBox(height: 6),
          Text(
            subtitle,
            style: TextStyle(fontSize: 13, color: muted, height: 1.45),
          ),
          const SizedBox(height: 24),
          child,
        ],
      ),
    );

    if (!wide) {
      return Scaffold(
        backgroundColor: bg,
        body: SafeArea(
          child: Center(
            child: SingleChildScrollView(
              padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 24),
              child: formCard,
            ),
          ),
        ),
      );
    }

    return Scaffold(
      backgroundColor: bg,
      body: Row(
        children: [
          Expanded(
            flex: 5,
            child: Container(
              height: double.infinity,
              padding: const EdgeInsets.all(48),
              decoration: BoxDecoration(
                color: panelBg,
                ${panelBorderLine}
              ),
              child: SafeArea(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        ${brandMarkWidget},
                        const SizedBox(width: 14),
                        Expanded(
                          child: Text(
                            '${appTitle}',
                            style: TextStyle(
                              fontSize: 19,
                              fontWeight: FontWeight.w800,
                              letterSpacing: 0.4,
                              color: panelInk,
                            ),
                          ),
                        ),
                      ],
                    ),
                    const Spacer(),
                    Text(
                      '${appSubtitle}',
                      style: TextStyle(
                        fontSize: 30,
                        fontWeight: FontWeight.w800,
                        height: 1.18,
                        letterSpacing: -0.5,
                        color: panelInk,
                      ),
                    ),
                    const SizedBox(height: 28),
${bulletsDart}
                    const Spacer(),
                    Text(
                      'Demo Authentication Mode · Simulated API Request',
                      style: TextStyle(
                        fontSize: 11.5,
                        color: ${alphaExpr('panelMuted', 0.85)},
                        letterSpacing: 0.3,
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ),
          Expanded(
            flex: 6,
            child: SafeArea(
              child: Center(
                child: SingleChildScrollView(
                  padding: const EdgeInsets.all(32),
                  child: formCard,
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }

  static Widget _featureRow(Color muted, Color ink, String text) {
    return Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Padding(
          padding: const EdgeInsets.only(top: 2),
          child: Icon(Icons.check_circle_outline, size: 18, color: ink),
        ),
        const SizedBox(width: 10),
        Expanded(
          child: Text(
            text,
            style: TextStyle(fontSize: 13.5, color: muted, height: 1.45),
          ),
        ),
      ],
    );
  }
}

/// Inline feedback banner for authentication errors and success confirmations.
class ${prefix}AuthBanner extends StatelessWidget {
  const ${prefix}AuthBanner({
    super.key,
    required this.message,
    required this.isError,
  });

  final String message;
  final bool isError;

  @override
  Widget build(BuildContext context) {
${colorSetup}
    final tone = isError ? danger : ok;
    return Container(
      margin: const EdgeInsets.only(bottom: 16),
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: ${alphaExpr('tone', 0.10)},
        borderRadius: BorderRadius.circular(8),
        border: Border.all(color: ${alphaExpr('tone', 0.38)}),
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Icon(isError ? Icons.error_outline : Icons.check_circle_outline, size: 18, color: tone),
          const SizedBox(width: 10),
          Expanded(
            child: Text(
              message,
              style: TextStyle(fontSize: 12.5, fontWeight: FontWeight.w500, color: ink, height: 1.38),
            ),
          ),
        ],
      ),
    );
  }
}
`;

  const loginPageContent = `import 'package:flutter/material.dart';
${themeImpLine}import 'auth_frame.dart';
import 'auth_service.dart';

class ${prefix}LoginPage extends StatefulWidget {
  const ${prefix}LoginPage({
    super.key,
    required this.onAuthenticated,
    required this.onForgotPassword,
    required this.onForgotUsername,
    this.prefilledUsername,
  });

  final ValueChanged<${prefix}AuthSession> onAuthenticated;
  final VoidCallback onForgotPassword;
  final VoidCallback onForgotUsername;
  final String? prefilledUsername;

  @override
  State<${prefix}LoginPage> createState() => _${prefix}LoginPageState();
}

class _${prefix}LoginPageState extends State<${prefix}LoginPage> {
  final _formKey = GlobalKey<FormState>();
  late final TextEditingController _idCtrl;
  final TextEditingController _passCtrl = TextEditingController();
  bool _obscure = true;
  bool _rememberMe = true;
  bool _loading = false;
  String? _bannerMessage;
  bool _bannerIsError = true;

  @override
  void initState() {
    super.initState();
    _idCtrl = TextEditingController(text: widget.prefilledUsername ?? '');
  }

  @override
  void didUpdateWidget(covariant ${prefix}LoginPage oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (widget.prefilledUsername != null &&
        widget.prefilledUsername != oldWidget.prefilledUsername &&
        widget.prefilledUsername!.isNotEmpty) {
      _idCtrl.text = widget.prefilledUsername!;
    }
  }

  @override
  void dispose() {
    _idCtrl.dispose();
    _passCtrl.dispose();
    super.dispose();
  }

  void _fillDemo() {
    setState(() {
      _idCtrl.text = ${prefix}AuthService.demoEmail;
      _passCtrl.text = ${prefix}AuthService.demoPassword;
      _bannerMessage = null;
    });
  }

  Future<void> _submit() async {
    if (_loading) return;
    if (!(_formKey.currentState?.validate() ?? false)) return;

    setState(() {
      _loading = true;
      _bannerMessage = null;
    });

    final result = await ${prefix}AuthService.login(
      identifier: _idCtrl.text,
      password: _passCtrl.text,
      rememberMe: _rememberMe,
    );

    if (!mounted) return;
    setState(() => _loading = false);

    if (result.success && result.data != null) {
      widget.onAuthenticated(result.data!);
    } else {
      setState(() {
        _bannerMessage = result.message;
        _bannerIsError = true;
      });
    }
  }

  @override
  Widget build(BuildContext context) {
${colorSetup}
    return ${prefix}AuthFrame(
      title: 'Sign in',
      subtitle: 'Authenticate to open the ${appTitle} dashboard.',
      child: AutofillGroup(
        child: Form(
          key: _formKey,
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              if (_bannerMessage != null)
                ${prefix}AuthBanner(message: _bannerMessage!, isError: _bannerIsError),
              TextFormField(
                controller: _idCtrl,
                enabled: !_loading,
                autofillHints: const [AutofillHints.username, AutofillHints.email],
                textInputAction: TextInputAction.next,
                decoration: const InputDecoration(
                  labelText: 'Username or Email',
                  hintText: '${demoEmail}',
                  prefixIcon: Icon(Icons.person_outline, size: 19),
                ),
                validator: (v) => (v == null || v.trim().isEmpty) ? 'Enter your username or email.' : null,
              ),
              const SizedBox(height: 14),
              TextFormField(
                controller: _passCtrl,
                enabled: !_loading,
                obscureText: _obscure,
                autofillHints: const [AutofillHints.password],
                textInputAction: TextInputAction.done,
                onFieldSubmitted: (_) => _submit(),
                decoration: InputDecoration(
                  labelText: 'Password',
                  prefixIcon: const Icon(Icons.lock_outline, size: 19),
                  suffixIcon: IconButton(
                    tooltip: _obscure ? 'Show password' : 'Hide password',
                    onPressed: () => setState(() => _obscure = !_obscure),
                    icon: Icon(_obscure ? Icons.visibility_outlined : Icons.visibility_off_outlined, size: 19),
                  ),
                ),
                validator: (v) => (v == null || v.isEmpty) ? 'Enter your password.' : null,
              ),
              const SizedBox(height: 10),
              Wrap(
                alignment: WrapAlignment.spaceBetween,
                crossAxisAlignment: WrapCrossAlignment.center,
                spacing: 8,
                runSpacing: 4,
                children: [
                  Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      SizedBox(
                        width: 24,
                        height: 24,
                        child: Checkbox(
                          value: _rememberMe,
                          onChanged: _loading ? null : (v) => setState(() => _rememberMe = v ?? true),
                        ),
                      ),
                      const SizedBox(width: 6),
                      Text('Remember me', style: TextStyle(fontSize: 12.5, color: ink)),
                    ],
                  ),
                  TextButton(
                    onPressed: _loading ? null : widget.onForgotPassword,
                    child: const Text('Forgot password?', style: TextStyle(fontSize: 12.5)),
                  ),
                ],
              ),
              const SizedBox(height: 14),
              SizedBox(
                height: 46,
                child: FilledButton(
                  onPressed: _loading ? null : _submit,
                  style: FilledButton.styleFrom(
                    backgroundColor: accent,
                    foregroundColor: onAccent,
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(8)),
                  ),
                  child: _loading
                      ? SizedBox(
                          width: 20,
                          height: 20,
                          child: CircularProgressIndicator(strokeWidth: 2.2, color: onAccent),
                        )
                      : const Text('Sign In to Dashboard', style: TextStyle(fontWeight: FontWeight.w700, fontSize: 14)),
                ),
              ),
              const SizedBox(height: 10),
              Center(
                child: TextButton(
                  onPressed: _loading ? null : widget.onForgotUsername,
                  child: const Text('Forgot username?', style: TextStyle(fontSize: 12.5)),
                ),
              ),
              Divider(height: 24, color: border),
              Container(
                padding: const EdgeInsets.all(12),
                decoration: BoxDecoration(
                  color: ${alphaExpr('accent', 0.06)},
                  borderRadius: BorderRadius.circular(8),
                  border: Border.all(color: ${alphaExpr('accent', 0.22)}),
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'Demo Credentials',
                      style: TextStyle(fontSize: 11.5, fontWeight: FontWeight.w700, color: accent),
                    ),
                    const SizedBox(height: 4),
                    Text(
                      'Email: ${demoEmail}  ·  User: ${demoUsername}\\nPassword: ${demoPassword}',
                      style: TextStyle(fontSize: 11.8, color: muted, height: 1.45, fontFamily: 'monospace'),
                    ),
                    const SizedBox(height: 8),
                    Align(
                      alignment: Alignment.centerLeft,
                      child: OutlinedButton.icon(
                        onPressed: _loading ? null : _fillDemo,
                        icon: const Icon(Icons.auto_fix_high_outlined, size: 15),
                        label: const Text('Use Demo Account', style: TextStyle(fontSize: 12)),
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
`;

  const forgotPasswordContent = `import 'package:flutter/material.dart';
${themeImpLine}import 'auth_frame.dart';
import 'auth_service.dart';

class ${prefix}ForgotPasswordPage extends StatefulWidget {
  const ${prefix}ForgotPasswordPage({
    super.key,
    required this.onBackToLogin,
  });

  final VoidCallback onBackToLogin;

  @override
  State<${prefix}ForgotPasswordPage> createState() => _${prefix}ForgotPasswordPageState();
}

class _${prefix}ForgotPasswordPageState extends State<${prefix}ForgotPasswordPage> {
  final _formKey = GlobalKey<FormState>();
  final TextEditingController _idCtrl = TextEditingController();
  bool _loading = false;
  String? _bannerMessage;
  bool _bannerIsError = false;
  String? _resetCode;

  @override
  void dispose() {
    _idCtrl.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    if (_loading) return;
    if (!(_formKey.currentState?.validate() ?? false)) return;

    setState(() {
      _loading = true;
      _bannerMessage = null;
      _resetCode = null;
    });

    final result = await ${prefix}AuthService.requestPasswordReset(identifier: _idCtrl.text);
    if (!mounted) return;
    setState(() {
      _loading = false;
      _bannerMessage = result.message;
      _bannerIsError = !result.success;
      _resetCode = result.data;
    });
  }

  @override
  Widget build(BuildContext context) {
${colorSetup}
    return ${prefix}AuthFrame(
      title: 'Reset password',
      subtitle: 'Enter your registered email or username to send a simulated password reset link.',
      child: Form(
        key: _formKey,
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            if (_bannerMessage != null)
              ${prefix}AuthBanner(message: _bannerMessage!, isError: _bannerIsError),
            TextFormField(
              controller: _idCtrl,
              enabled: !_loading,
              textInputAction: TextInputAction.done,
              onFieldSubmitted: (_) => _submit(),
              decoration: const InputDecoration(
                labelText: 'Email or Username',
                hintText: '${demoEmail}',
                prefixIcon: Icon(Icons.mail_outline, size: 19),
              ),
              validator: (v) => (v == null || v.trim().isEmpty) ? 'Enter your email or username.' : null,
            ),
            const SizedBox(height: 16),
            SizedBox(
              height: 46,
              child: FilledButton(
                onPressed: _loading ? null : _submit,
                style: FilledButton.styleFrom(
                  backgroundColor: accent,
                  foregroundColor: onAccent,
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(8)),
                ),
                child: _loading
                    ? SizedBox(
                        width: 20,
                        height: 20,
                        child: CircularProgressIndicator(strokeWidth: 2.2, color: onAccent),
                      )
                    : const Text('Send Reset Instructions', style: TextStyle(fontWeight: FontWeight.w700, fontSize: 14)),
              ),
            ),
            if (_resetCode != null) ...[
              const SizedBox(height: 14),
              Container(
                padding: const EdgeInsets.all(12),
                decoration: BoxDecoration(
                  color: ${alphaExpr('ok', 0.08)},
                  borderRadius: BorderRadius.circular(8),
                  border: Border.all(color: ${alphaExpr('ok', 0.32)}),
                ),
                child: Text(
                  'Demo Reset Code: \$_resetCode\\nDemo Password: ${demoPassword}',
                  style: TextStyle(fontSize: 12, color: ink, fontFamily: 'monospace', height: 1.45),
                ),
              ),
            ],
            const SizedBox(height: 12),
            Text(
              'Demo account: ${demoEmail} or ${demoUsername}',
              textAlign: TextAlign.center,
              style: TextStyle(fontSize: 11.5, color: muted),
            ),
            const SizedBox(height: 14),
            OutlinedButton.icon(
              onPressed: _loading ? null : widget.onBackToLogin,
              icon: const Icon(Icons.arrow_back, size: 17),
              label: const Text('Back to Sign In'),
            ),
          ],
        ),
      ),
    );
  }
}
`;

  const forgotUsernameContent = `import 'package:flutter/material.dart';
${themeImpLine}import 'auth_frame.dart';
import 'auth_service.dart';

class ${prefix}ForgotUsernamePage extends StatefulWidget {
  const ${prefix}ForgotUsernamePage({
    super.key,
    required this.onBackToLogin,
  });

  final ValueChanged<String?> onBackToLogin;

  @override
  State<${prefix}ForgotUsernamePage> createState() => _${prefix}ForgotUsernamePageState();
}

class _${prefix}ForgotUsernamePageState extends State<${prefix}ForgotUsernamePage> {
  final _formKey = GlobalKey<FormState>();
  final TextEditingController _emailCtrl = TextEditingController();
  bool _loading = false;
  String? _bannerMessage;
  bool _bannerIsError = false;
  String? _recoveredUsername;

  @override
  void dispose() {
    _emailCtrl.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    if (_loading) return;
    if (!(_formKey.currentState?.validate() ?? false)) return;

    setState(() {
      _loading = true;
      _bannerMessage = null;
      _recoveredUsername = null;
    });

    final result = await ${prefix}AuthService.recoverUsername(email: _emailCtrl.text);
    if (!mounted) return;
    setState(() {
      _loading = false;
      _bannerMessage = result.message;
      _bannerIsError = !result.success;
      _recoveredUsername = result.data;
    });
  }

  @override
  Widget build(BuildContext context) {
${colorSetup}
    return ${prefix}AuthFrame(
      title: 'Recover username',
      subtitle: 'Enter your recovery email address to look up your ${appTitle} username.',
      child: Form(
        key: _formKey,
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            if (_bannerMessage != null)
              ${prefix}AuthBanner(message: _bannerMessage!, isError: _bannerIsError),
            TextFormField(
              controller: _emailCtrl,
              enabled: !_loading,
              keyboardType: TextInputType.emailAddress,
              textInputAction: TextInputAction.done,
              onFieldSubmitted: (_) => _submit(),
              decoration: const InputDecoration(
                labelText: 'Recovery Email Address',
                hintText: '${demoEmail}',
                prefixIcon: Icon(Icons.alternate_email, size: 19),
              ),
              validator: (v) {
                final text = v?.trim() ?? '';
                if (text.isEmpty || !text.contains('@')) return 'Enter a valid email address.';
                return null;
              },
            ),
            const SizedBox(height: 16),
            SizedBox(
              height: 46,
              child: FilledButton(
                onPressed: _loading ? null : _submit,
                style: FilledButton.styleFrom(
                  backgroundColor: accent,
                  foregroundColor: onAccent,
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(8)),
                ),
                child: _loading
                    ? SizedBox(
                        width: 20,
                        height: 20,
                        child: CircularProgressIndicator(strokeWidth: 2.2, color: onAccent),
                      )
                    : const Text('Find My Username', style: TextStyle(fontWeight: FontWeight.w700, fontSize: 14)),
              ),
            ),
            if (_recoveredUsername != null) ...[
              const SizedBox(height: 14),
              Container(
                padding: const EdgeInsets.all(12),
                decoration: BoxDecoration(
                  color: ${alphaExpr('ok', 0.08)},
                  borderRadius: BorderRadius.circular(8),
                  border: Border.all(color: ${alphaExpr('ok', 0.32)}),
                ),
                child: Row(
                  children: [
                    Icon(Icons.badge_outlined, size: 18, color: ok),
                    const SizedBox(width: 8),
                    Expanded(
                      child: Text(
                        'Username: \$_recoveredUsername',
                        style: TextStyle(fontSize: 13, fontWeight: FontWeight.w700, color: ink, fontFamily: 'monospace'),
                      ),
                    ),
                  ],
                ),
              ),
            ],
            const SizedBox(height: 12),
            Text(
              'Demo recovery email: ${demoEmail}',
              textAlign: TextAlign.center,
              style: TextStyle(fontSize: 11.5, color: muted),
            ),
            const SizedBox(height: 14),
            OutlinedButton.icon(
              onPressed: _loading ? null : () => widget.onBackToLogin(_recoveredUsername),
              icon: const Icon(Icons.arrow_back, size: 17),
              label: Text(_recoveredUsername != null ? 'Sign In with Username' : 'Back to Sign In'),
            ),
          ],
        ),
      ),
    );
  }
}
`;

  const authGateContent = `import 'package:flutter/material.dart';
import 'auth_service.dart';
import 'forgot_password_page.dart';
import 'forgot_username_page.dart';
import 'login_page.dart';

enum _AuthScreenKind { login, forgotPassword, forgotUsername }

/// Displays Login / Forgot Password / Forgot Username when unauthenticated,
/// and transitions smoothly to the dashboard shell upon successful sign-in.
class ${prefix}AuthGate extends StatefulWidget {
  const ${prefix}AuthGate({
    super.key,
    required this.isAuthenticated,
    required this.onAuthenticated,
    required this.child,
  });

  final bool isAuthenticated;
  final ValueChanged<${prefix}AuthSession> onAuthenticated;
  final Widget child;

  @override
  State<${prefix}AuthGate> createState() => _${prefix}AuthGateState();
}

class _${prefix}AuthGateState extends State<${prefix}AuthGate> {
  _AuthScreenKind _page = _AuthScreenKind.login;
  String? _prefilledUsername;

  @override
  void didUpdateWidget(covariant ${prefix}AuthGate oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.isAuthenticated && !widget.isAuthenticated) {
      _page = _AuthScreenKind.login;
    }
  }

  @override
  Widget build(BuildContext context) {
    Widget active;
    if (widget.isAuthenticated) {
      active = KeyedSubtree(key: const ValueKey('authenticated_shell'), child: widget.child);
    } else {
      switch (_page) {
        case _AuthScreenKind.forgotPassword:
          active = ${prefix}ForgotPasswordPage(
            key: const ValueKey('forgot_password_page'),
            onBackToLogin: () => setState(() => _page = _AuthScreenKind.login),
          );
          break;
        case _AuthScreenKind.forgotUsername:
          active = ${prefix}ForgotUsernamePage(
            key: const ValueKey('forgot_username_page'),
            onBackToLogin: (username) => setState(() {
              if (username != null && username.isNotEmpty) _prefilledUsername = username;
              _page = _AuthScreenKind.login;
            }),
          );
          break;
        case _AuthScreenKind.login:
          active = ${prefix}LoginPage(
            key: const ValueKey('login_page'),
            prefilledUsername: _prefilledUsername,
            onAuthenticated: widget.onAuthenticated,
            onForgotPassword: () => setState(() => _page = _AuthScreenKind.forgotPassword),
            onForgotUsername: () => setState(() => _page = _AuthScreenKind.forgotUsername),
          );
          break;
      }
    }

    return AnimatedSwitcher(
      duration: const Duration(milliseconds: 300),
      child: active,
    );
  }
}
`;

  return [
    { path: 'lib/auth/auth_service.dart', group, lang: 'dart', summary: `Dummy async authentication service for ${appTitle}`, content: authServiceContent },
    { path: 'lib/auth/auth_frame.dart', group, lang: 'dart', summary: `Responsive split-panel auth frame and feedback banner for ${appTitle}`, content: shellContent },
    { path: 'lib/auth/login_page.dart', group, lang: 'dart', summary: `Sign-in page with validation, password toggle, demo credentials & recovery links`, content: loginPageContent },
    { path: 'lib/auth/forgot_password_page.dart', group, lang: 'dart', summary: `Forgot password page sending simulated reset link & code`, content: forgotPasswordContent },
    { path: 'lib/auth/forgot_username_page.dart', group, lang: 'dart', summary: `Forgot username page looking up username by recovery email`, content: forgotUsernameContent },
    { path: 'lib/auth/auth_gate.dart', group, lang: 'dart', summary: `Authentication gate showing Login by default and routing to dashboard on sign-in`, content: authGateContent },
  ];
}
