import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../state/workspace_controller.dart';
import '../widgets/status_label.dart';

class FlagsScreen extends StatelessWidget {
  const FlagsScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final ctrl = context.watch<WorkspaceController>();
    return ListView.separated(
      padding: const EdgeInsets.all(24),
      itemCount: ctrl.flags.length,
      separatorBuilder: (_, __) => const SizedBox(height: 12),
      itemBuilder: (context, i) {
        final f = ctrl.flags[i];
        return Card(
          child: Padding(
            padding: const EdgeInsets.all(20),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(f.title, style: const TextStyle(fontSize: 15.5, fontWeight: FontWeight.w700)),
                          Text('${f.key} · Owner: ${f.owner}'),
                        ],
                      ),
                    ),
                    if (f.hasParityDrift) const StatusLabel('Parity Drift', isError: true),
                    const SizedBox(width: 12),
                    Switch(value: f.prodEnabled, onChanged: (_) => ctrl.toggleFlagProd(f.key)),
                  ],
                ),
                Slider(
                  value: f.rolloutPercent.toDouble(),
                  min: 0,
                  max: 100,
                  divisions: 20,
                  label: '${f.rolloutPercent}%',
                  onChanged: (v) => ctrl.updateFlagRollout(f.key, v.round()),
                ),
              ],
            ),
          ),
        );
      },
    );
  }
}
