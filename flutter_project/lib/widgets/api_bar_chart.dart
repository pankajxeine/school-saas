import 'package:fl_chart/fl_chart.dart';
import 'package:flutter/material.dart';

class ApiBarChart extends StatelessWidget {
  const ApiBarChart({super.key, required this.series});
  final List<double> series;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final peak = series.isEmpty ? 1.0 : series.reduce((a, b) => a > b ? a : b);
    return SizedBox(
      height: 190,
      child: BarChart(
        BarChartData(
          gridData: FlGridData(show: true, drawVerticalLine: false),
          borderData: FlBorderData(show: false),
          titlesData: const FlTitlesData(
            rightTitles: AxisTitles(sideTitles: SideTitles(showTitles: false)),
            topTitles: AxisTitles(sideTitles: SideTitles(showTitles: false)),
          ),
          barGroups: [
            for (var i = 0; i < series.length; i++)
              BarChartGroupData(
                x: i,
                barRods: [
                  BarChartRodData(
                    toY: series[i],
                    width: 12,
                    borderRadius: const BorderRadius.vertical(top: Radius.circular(6)),
                    color: series[i] == peak ? scheme.secondary : scheme.primary,
                  ),
                ],
              ),
          ],
        ),
      ),
    );
  }
}
