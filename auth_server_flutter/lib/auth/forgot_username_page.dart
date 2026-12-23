import 'package:flutter/material.dart';
import '../theme/auth_theme.dart';
import 'auth_frame.dart';
import 'auth_service.dart';

class AuthAppForgotUsernamePage extends StatefulWidget {
  const AuthAppForgotUsernamePage({
    super.key,
    required this.onBackToLogin,
  });

  final ValueChanged<String?> onBackToLogin;

  @override
  State<AuthAppForgotUsernamePage> createState() => _AuthAppForgotUsernamePageState();
}

class _AuthAppForgotUsernamePageState extends State<AuthAppForgotUsernamePage> {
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

    final result = await AuthAppAuthService.recoverUsername(email: _emailCtrl.text);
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
    final panelMuted = const Color(0xFFD2E4EE);
    return AuthAppAuthFrame(
      title: 'Recover username',
      subtitle: 'Enter your recovery email address to look up your Keyline Auth username.',
      child: Form(
        key: _formKey,
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            if (_bannerMessage != null)
              AuthAppAuthBanner(message: _bannerMessage!, isError: _bannerIsError),
            TextFormField(
              controller: _emailCtrl,
              enabled: !_loading,
              keyboardType: TextInputType.emailAddress,
              textInputAction: TextInputAction.done,
              onFieldSubmitted: (_) => _submit(),
              decoration: const InputDecoration(
                labelText: 'Recovery Email Address',
                hintText: 'admin@keyline.io',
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
                  color: ok.withValues(alpha: 0.08),
                  borderRadius: BorderRadius.circular(8),
                  border: Border.all(color: ok.withValues(alpha: 0.32)),
                ),
                child: Row(
                  children: [
                    Icon(Icons.badge_outlined, size: 18, color: ok),
                    const SizedBox(width: 8),
                    Expanded(
                      child: Text(
                        'Username: $_recoveredUsername',
                        style: TextStyle(fontSize: 13, fontWeight: FontWeight.w700, color: ink, fontFamily: 'monospace'),
                      ),
                    ),
                  ],
                ),
              ),
            ],
            const SizedBox(height: 12),
            Text(
              'Demo recovery email: admin@keyline.io',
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
