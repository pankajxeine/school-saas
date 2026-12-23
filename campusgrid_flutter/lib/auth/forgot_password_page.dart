import 'package:flutter/material.dart';
import '../theme/campus_theme.dart';
import 'auth_frame.dart';
import 'auth_service.dart';

class CampusForgotPasswordPage extends StatefulWidget {
  const CampusForgotPasswordPage({
    super.key,
    required this.onBackToLogin,
  });

  final VoidCallback onBackToLogin;

  @override
  State<CampusForgotPasswordPage> createState() => _CampusForgotPasswordPageState();
}

class _CampusForgotPasswordPageState extends State<CampusForgotPasswordPage> {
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

    final result = await CampusAuthService.requestPasswordReset(identifier: _idCtrl.text);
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
      title: 'Reset password',
      subtitle: 'Enter your registered email or username to send a simulated password reset link.',
      child: Form(
        key: _formKey,
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            if (_bannerMessage != null)
              CampusAuthBanner(message: _bannerMessage!, isError: _bannerIsError),
            TextFormField(
              controller: _idCtrl,
              enabled: !_loading,
              textInputAction: TextInputAction.done,
              onFieldSubmitted: (_) => _submit(),
              decoration: const InputDecoration(
                labelText: 'Email or Username',
                hintText: 'principal@campusgrid.edu',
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
                  color: ok.withValues(alpha: 0.08),
                  borderRadius: BorderRadius.circular(8),
                  border: Border.all(color: ok.withValues(alpha: 0.32)),
                ),
                child: Text(
                  'Demo Reset Code: $_resetCode\nDemo Password: Campus@2026',
                  style: TextStyle(fontSize: 12, color: ink, fontFamily: 'monospace', height: 1.45),
                ),
              ),
            ],
            const SizedBox(height: 12),
            Text(
              'Demo account: principal@campusgrid.edu or campus.admin',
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
