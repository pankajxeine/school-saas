import 'package:flutter/material.dart';

class DevelopersScreen extends StatelessWidget {
  const DevelopersScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return ListView(
      padding: const EdgeInsets.all(24),
      children: const [
        Card(
          child: ListTile(
            contentPadding: EdgeInsets.all(20),
            title: Text('Production Signing Key · v4', style: TextStyle(fontWeight: FontWeight.w700)),
            subtitle: Text('sk_live_••••••••••••••••92f8 · Active'),
          ),
        ),
        SizedBox(height: 12),
        Card(
          child: ListTile(
            contentPadding: EdgeInsets.all(20),
            title: Text('https://hooks.workspace-alpha.example/v2/events', style: TextStyle(fontWeight: FontWeight.w700)),
            subtitle: Text('99.94% 2xx delivery · Subscribed to rbac.*, flag.*, billing.*'),
          ),
        ),
      ],
    );
  }
}
