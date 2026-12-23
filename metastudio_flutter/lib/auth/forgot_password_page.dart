import 'package:flutter/material.dart';
import '../theme/meta_theme.dart';
import 'auth_frame.dart';
import 'auth_service.dart';

class MetaForgotPasswordPage extends StatefulWidget {
  const MetaForgotPasswordPage({
    super.key,
    required this.onBackToLogin,
  });

  final VoidCallback onBackToLogin;

  @override
  State<MetaForgotPasswordPage> createState() => _MetaForgotPasswordPageState();
}

class _MetaForgotPasswordPageState extends State<MetaForgotPasswordPage> {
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

    final result = await MetaAuthService.requestPasswordReset(identifier: _idCtrl.text);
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
    final panelMuted = const Color(0xFFCBD5E1);
    return MetaAuthFrame(
      title: 'Reset password',
      subtitle: 'Enter your registered email or username to send a simulated password reset link.',
      child: Form(
        key: _formKey,
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            if (_bannerMessage != null)
              MetaAuthBanner(message: _bannerMessage!, isError: _bannerIsError),
            TextFormField(
              controller: _idCtrl,
              enabled: !_loading,
              textInputAction: TextInputAction.done,
              onFieldSubmitted: (_) => _submit(),
              decoration: const InputDecoration(
                labelText: 'Email or Username',
                hintText: 'architect@metastudio.dev',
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
                  'Demo Reset Code: $_resetCode\nDemo Password: Meta@2026',
                  style: TextStyle(fontSize: 12, color: ink, fontFamily: 'monospace', height: 1.45),
                ),
              ),
            ],
            const SizedBox(height: 12),
            Text(
              'Demo account: architect@metastudio.dev or meta.admin',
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
