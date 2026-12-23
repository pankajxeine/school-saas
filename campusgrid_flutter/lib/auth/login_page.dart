import 'package:flutter/material.dart';
import '../theme/campus_theme.dart';
import 'auth_frame.dart';
import 'auth_service.dart';

class CampusLoginPage extends StatefulWidget {
  const CampusLoginPage({
    super.key,
    required this.onAuthenticated,
    required this.onForgotPassword,
    required this.onForgotUsername,
    this.prefilledUsername,
  });

  final ValueChanged<CampusAuthSession> onAuthenticated;
  final VoidCallback onForgotPassword;
  final VoidCallback onForgotUsername;
  final String? prefilledUsername;

  @override
  State<CampusLoginPage> createState() => _CampusLoginPageState();
}

class _CampusLoginPageState extends State<CampusLoginPage> {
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
  void didUpdateWidget(covariant CampusLoginPage oldWidget) {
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
      _idCtrl.text = CampusAuthService.demoEmail;
      _passCtrl.text = CampusAuthService.demoPassword;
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

    final result = await CampusAuthService.login(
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
      title: 'Sign in',
      subtitle: 'Authenticate to open the CampusGrid dashboard.',
      child: AutofillGroup(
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
                autofillHints: const [AutofillHints.username, AutofillHints.email],
                textInputAction: TextInputAction.next,
                decoration: const InputDecoration(
                  labelText: 'Username or Email',
                  hintText: 'principal@campusgrid.edu',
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
                  color: accent.withValues(alpha: 0.06),
                  borderRadius: BorderRadius.circular(8),
                  border: Border.all(color: accent.withValues(alpha: 0.22)),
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
                      'Email: principal@campusgrid.edu  ·  User: campus.admin\nPassword: Campus@2026',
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
