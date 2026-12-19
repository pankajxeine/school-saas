import 'package:flutter/material.dart';
import '../state/auth_controller.dart';
import '../widgets/status_text.dart';

class KeysScreen extends StatelessWidget {
  const KeysScreen({super.key, required this.controller});
  final AuthController controller;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text('auth_schema.encryption_key · v_reencryption_backlog · signing_keys', style: Theme.of(context).textTheme.bodySmall),
        const SizedBox(height: 4),
        Text('Keys & Encryption', style: Theme.of(context).textTheme.headlineMedium?.copyWith(fontWeight: FontWeight.w700)),
        const SizedBox(height: 4),
        Text('Rotate AES-256-GCM keys and promote EdDSA/ES256/RS256 signing keys cleanly.', style: Theme.of(context).textTheme.bodyMedium),
        const SizedBox(height: 16),
        Card(
          child: Column(
            children: [
              for (final k in controller.encryptionKeys)
                ListTile(
                  title: Text(k.keyId),
                  subtitle: Text(k.keyRef),
                  trailing: StatusText(status: k.status),
                ),
              const Divider(height: 1),
              for (final sk in controller.signingKeys)
                ListTile(
                  title: Text('${sk.keyId} (${sk.alg})'),
                  trailing: sk.status == 'next'
                      ? FilledButton(onPressed: () => controller.activateSigningKey(sk.keyId), child: const Text('Activate'))
                      : StatusText(status: sk.status),
                ),
            ],
          ),
        ),
      ],
    );
  }
}
