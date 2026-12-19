import 'package:flutter/material.dart';
import '../state/school_controller.dart';
import '../widgets/kpi_strip.dart';
import '../widgets/status_label.dart';

class LmsScreen extends StatelessWidget {
  const LmsScreen({super.key, required this.controller});
  final SchoolController controller;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text('lms.lesson_plan · lms.assignment · lms.assignment_submission', style: Theme.of(context).textTheme.bodySmall),
        const SizedBox(height: 4),
        Text('LMS & Coursework', style: Theme.of(context).textTheme.headlineMedium?.copyWith(fontWeight: FontWeight.w700)),
        const SizedBox(height: 4),
        Text('Publish lesson plans, collect student submissions, and post rubric grades.', style: Theme.of(context).textTheme.bodyMedium),
        const SizedBox(height: 16),
        const Card(
          child: Padding(
            padding: EdgeInsets.all(16),
            child: Text('Coursework queues, rubrics, late penalties, and study material attachments synced with academic.course_offering.'),
          ),
        ),
      ],
    );
  }
}
