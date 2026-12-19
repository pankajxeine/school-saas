import 'package:flutter/material.dart';
import '../state/auth_controller.dart';


class SessionsScreen extends StatelessWidget {
  const SessionsScreen({super.key, required this.controller});
  final AuthController controller;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text('auth_schema.auth_sessions · oidc_artifacts · fn_user_access', style: Theme.of(context).textTheme.bodySmall),
        const SizedBox(height: 4),
        Text('Sign-In Gate & Sessions', style: Theme.of(context).textTheme.headlineMedium?.copyWith(fontWeight: FontWeight.w700)),
        const SizedBox(height: 4),
        Text('Revoking an auth_session deletes its linked oidc-provider Session, grants, and refresh tokens.', style: Theme.of(context).textTheme.bodyMedium),
        const SizedBox(height: 16),
        Card(
          child: Column(
            children: [
              for (final s in controller.sessions.where((x) => !x.revoked))
                ListTile(
                  title: Text('${s.userName} · ${s.deviceName}'),
                  subtitle: Text('${s.clientId} · ${s.oidcSessionUid}'),
                  trailing: OutlinedButton(
                    onPressed: () => controller.revokeSession(s.sessionId),
                    child: const Text('Revoke'),
                  ),
                ),
            ],
          ),
        ),
      ],
    );
  }
}
