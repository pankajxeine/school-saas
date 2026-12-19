import 'package:flutter/material.dart';
import '../state/school_controller.dart';
import '../widgets/kpi_strip.dart';
import '../widgets/status_label.dart';

class CanteenScreen extends StatelessWidget {
  const CanteenScreen({super.key, required this.controller});
  final SchoolController controller;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text('canteen.menu_item · canteen.person_allergen · canteen.wallet', style: Theme.of(context).textTheme.bodySmall),
        const SizedBox(height: 4),
        Text('Canteen & Allergy-Safe Dining', style: Theme.of(context).textTheme.headlineMedium?.copyWith(fontWeight: FontWeight.w700)),
        const SizedBox(height: 4),
        Text('Enforces anaphylaxis hard blocks and wallet daily spend caps before order creation.', style: Theme.of(context).textTheme.bodyMedium),
        const SizedBox(height: 16),
        Card(
          child: Padding(
            padding: const EdgeInsets.all(12),
            child: Column(
              children: [
                for (final item in controller.canteenMenu)
                  ListTile(
                    title: Text('${item.name} · \$${item.price.toStringAsFixed(2)}'),
                    subtitle: Text('Allergens: ${item.allergens.isEmpty ? "None" : item.allergens.join(", ")} · Stock ${item.available}'),
                    trailing: FilledButton.tonal(
                      onPressed: () {
                        final stu = controller.campusStudents.first;
                        final msg = controller.attemptCanteenOrder(stu, item);
                        ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(msg)));
                      },
                      child: const Text('Test Order'),
                    ),
                  ),
              ],
            ),
          ),
        ),
      ],
    );
  }
}
