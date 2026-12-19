import 'package:flutter/material.dart';
import '../state/school_controller.dart';
import '../widgets/kpi_strip.dart';
import '../widgets/status_label.dart';

class StaffHrScreen extends StatelessWidget {
  const StaffHrScreen({super.key, required this.controller});
  final SchoolController controller;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text('hr.staff · hr.leave_request · hr.payroll_run · hr.payslip', style: Theme.of(context).textTheme.bodySmall),
        const SizedBox(height: 4),
        Text('Staff Management, Leave & Payroll', style: Theme.of(context).textTheme.headlineMedium?.copyWith(fontWeight: FontWeight.w700)),
        const SizedBox(height: 4),
        Text('Unified people.person records allow faculty to also hold guardian roles cleanly.', style: Theme.of(context).textTheme.bodyMedium),
        const SizedBox(height: 16),
        Card(
          child: Padding(
            padding: const EdgeInsets.all(12),
            child: Column(
              children: [
                for (final st in controller.campusStaff)
                  ListTile(
                    title: Text('${st.name} (${st.code})'),
                    subtitle: Text('${st.designation} · ${st.department}${st.alsoGuardian ? " · Also Guardian" : ""}'),
                    trailing: Text('${st.leaveBalance}d leave'),
                  ),
              ],
            ),
          ),
        ),
      ],
    );
  }
}
