import 'package:flutter/material.dart';
import 'auth_service.dart';
import 'forgot_password_page.dart';
import 'forgot_username_page.dart';
import 'login_page.dart';

enum _AuthScreenKind { login, forgotPassword, forgotUsername }

/// Displays Login / Forgot Password / Forgot Username when unauthenticated,
/// and transitions smoothly to the dashboard shell upon successful sign-in.
class WorkspaceAuthGate extends StatefulWidget {
  const WorkspaceAuthGate({
    super.key,
    required this.isAuthenticated,
    required this.onAuthenticated,
    required this.child,
  });

  final bool isAuthenticated;
  final ValueChanged<WorkspaceAuthSession> onAuthenticated;
  final Widget child;

  @override
  State<WorkspaceAuthGate> createState() => _WorkspaceAuthGateState();
}

class _WorkspaceAuthGateState extends State<WorkspaceAuthGate> {
  _AuthScreenKind _page = _AuthScreenKind.login;
  String? _prefilledUsername;

  @override
  void didUpdateWidget(covariant WorkspaceAuthGate oldWidget) {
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
          active = WorkspaceForgotPasswordPage(
            key: const ValueKey('forgot_password_page'),
            onBackToLogin: () => setState(() => _page = _AuthScreenKind.login),
          );
          break;
        case _AuthScreenKind.forgotUsername:
          active = WorkspaceForgotUsernamePage(
            key: const ValueKey('forgot_username_page'),
            onBackToLogin: (username) => setState(() {
              if (username != null && username.isNotEmpty) _prefilledUsername = username;
              _page = _AuthScreenKind.login;
            }),
          );
          break;
        case _AuthScreenKind.login:
          active = WorkspaceLoginPage(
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
