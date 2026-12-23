import 'package:flutter/material.dart';
import '../theme/campus_theme.dart';
import 'auth_frame.dart';
import 'auth_service.dart';

class CampusForgotUsernamePage extends StatefulWidget {
  const CampusForgotUsernamePage({
    super.key,
    required this.onBackToLogin,
  });

  final ValueChanged<String?> onBackToLogin;

  @override
  State<CampusForgotUsernamePage> createState() => _CampusForgotUsernamePageState();
}

class _CampusForgotUsernamePageState extends State<CampusForgotUsernamePage> {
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

    final result = await CampusAuthService.recoverUsername(email: _emailCtrl.text);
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
    final panelMuted = const Color(0xFFD6E2F2);
    return CampusAuthFrame(
      title: 'Recover username',
      subtitle: 'Enter your recovery email address to look up your CampusGrid username.',
      child: Form(
        key: _formKey,
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            if (_bannerMessage != null)
              CampusAuthBanner(message: _bannerMessage!, isError: _bannerIsError),
            TextFormField(
              controller: _emailCtrl,
              enabled: !_loading,
              keyboardType: TextInputType.emailAddress,
              textInputAction: TextInputAction.done,
              onFieldSubmitted: (_) => _submit(),
              decoration: const InputDecoration(
                labelText: 'Recovery Email Address',
                hintText: 'principal@campusgrid.edu',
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
              'Demo recovery email: principal@campusgrid.edu',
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
