import 'package:flutter/material.dart';
import 'auth_frame.dart';
import 'auth_service.dart';

class WorkspaceForgotPasswordPage extends StatefulWidget {
  const WorkspaceForgotPasswordPage({
    super.key,
    required this.onBackToLogin,
  });

  final VoidCallback onBackToLogin;

  @override
  State<WorkspaceForgotPasswordPage> createState() => _WorkspaceForgotPasswordPageState();
}

class _WorkspaceForgotPasswordPageState extends State<WorkspaceForgotPasswordPage> {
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

    final result = await WorkspaceAuthService.requestPasswordReset(identifier: _idCtrl.text);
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
    final panelMuted = const Color(0xFFD6E4FF);
    return WorkspaceAuthFrame(
      title: 'Reset password',
      subtitle: 'Enter your registered email or username to send a simulated password reset link.',
      child: Form(
        key: _formKey,
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            if (_bannerMessage != null)
              WorkspaceAuthBanner(message: _bannerMessage!, isError: _bannerIsError),
            TextFormField(
              controller: _idCtrl,
              enabled: !_loading,
              textInputAction: TextInputAction.done,
              onFieldSubmitted: (_) => _submit(),
              decoration: const InputDecoration(
                labelText: 'Email or Username',
                hintText: 'admin@saasadmin.io',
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
                  color: ok.withAlpha(20),
                  borderRadius: BorderRadius.circular(8),
                  border: Border.all(color: ok.withAlpha(82)),
                ),
                child: Text(
                  'Demo Reset Code: $_resetCode\nDemo Password: Admin@2026',
                  style: TextStyle(fontSize: 12, color: ink, fontFamily: 'monospace', height: 1.45),
                ),
              ),
            ],
            const SizedBox(height: 12),
            Text(
              'Demo account: admin@saasadmin.io or saas.admin',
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
