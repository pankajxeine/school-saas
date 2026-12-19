import 'package:fl_chart/fl_chart.dart';
import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../state/workspace_controller.dart';

class AnalyticsScreen extends StatelessWidget {
  const AnalyticsScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final ctrl = context.watch<WorkspaceController>();
    final scheme = Theme.of(context).colorScheme;
    final colors = [scheme.primary, scheme.secondary, scheme.tertiary, const Color(0xFFB45309)];

    return SingleChildScrollView(
      padding: const EdgeInsets.all(24),
      child: Card(
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Text('MRR Distribution Breakdown', style: TextStyle(fontSize: 20, fontWeight: FontWeight.w700)),
              const SizedBox(height: 20),
              SizedBox(
                height: 240,
                child: PieChart(
                  PieChartData(
                    centerSpaceRadius: 56,
                    sections: [
                      for (var i = 0; i < ctrl.tenants.length; i++)
                        PieChartSectionData(
                          value: ctrl.tenants[i].mrr.toDouble(),
                          color: colors[i % colors.length],
                          title: ctrl.tenants[i].name.replaceAll('Workspace ', ''),
                          radius: 56,
                          titleStyle: const TextStyle(color: Colors.white, fontSize: 11, fontWeight: FontWeight.w700),
                        ),
                    ],
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
