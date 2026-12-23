import 'package:flutter/material.dart';
import 'auth_frame.dart';
import 'auth_service.dart';

class WorkspaceForgotUsernamePage extends StatefulWidget {
  const WorkspaceForgotUsernamePage({
    super.key,
    required this.onBackToLogin,
  });

  final ValueChanged<String?> onBackToLogin;

  @override
  State<WorkspaceForgotUsernamePage> createState() => _WorkspaceForgotUsernamePageState();
}

class _WorkspaceForgotUsernamePageState extends State<WorkspaceForgotUsernamePage> {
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

    final result = await WorkspaceAuthService.recoverUsername(email: _emailCtrl.text);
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
      title: 'Recover username',
      subtitle: 'Enter your recovery email address to look up your SaaS Admin & Workspace username.',
      child: Form(
        key: _formKey,
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            if (_bannerMessage != null)
              WorkspaceAuthBanner(message: _bannerMessage!, isError: _bannerIsError),
            TextFormField(
              controller: _emailCtrl,
              enabled: !_loading,
              keyboardType: TextInputType.emailAddress,
              textInputAction: TextInputAction.done,
              onFieldSubmitted: (_) => _submit(),
              decoration: const InputDecoration(
                labelText: 'Recovery Email Address',
                hintText: 'admin@saasadmin.io',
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
                  color: ok.withAlpha(20),
                  borderRadius: BorderRadius.circular(8),
                  border: Border.all(color: ok.withAlpha(82)),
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
              'Demo recovery email: admin@saasadmin.io',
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
