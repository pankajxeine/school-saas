import 'package:flutter/material.dart';
import '../state/school_controller.dart';
import '../widgets/kpi_strip.dart';
import '../widgets/status_label.dart';

class EventsScreen extends StatelessWidget {
  const EventsScreen({super.key, required this.controller});
  final SchoolController controller;

  @override
  Widget build(BuildContext context) {
    final events = controller.campusEvents;
    final ptm = controller.campusPtmSlots;

    return SingleChildScrollView(
      padding: const EdgeInsets.all(20),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          KpiStrip(
            metrics: [
              KpiMetric(label: 'Campus Events', value: '${events.length}'),
              KpiMetric(label: 'PTM Slots Open', value: '${ptm.where((p) => p.status == "available").length}', tone: StatusTone.info),
              KpiMetric(label: 'PTM Booked', value: '${ptm.where((p) => p.status == "booked").length}', tone: StatusTone.ok),
            ],
          ),
          const SizedBox(height: 16),
          Card(
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text('Upcoming Events & RSVP Capacity', style: Theme.of(context).textTheme.titleSmall?.copyWith(fontWeight: FontWeight.w700)),
                  const SizedBox(height: 10),
                  ...events.map((ev) {
                    final pct = ev.capacity > 0 ? (ev.rsvp / ev.capacity).clamp(0.0, 1.0) : 0.0;
                    return Padding(
                      padding: const EdgeInsets.only(bottom: 12),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Row(
                            children: [
                              Expanded(child: Text(ev.title, style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 13))),
                              StatusLabel(label: ev.status, tone: StatusLabel.toneFor(ev.status)),
                            ],
                          ),
                          const SizedBox(height: 2),
                          Text('${ev.type} · ${ev.date} · ${ev.location} · ${ev.rsvp}/${ev.capacity} RSVPs', style: const TextStyle(fontSize: 12)),
                          const SizedBox(height: 6),
                          LinearProgressIndicator(value: pct, minHeight: 6, borderRadius: BorderRadius.circular(4)),
                        ],
                      ),
                    );
                  }),
                ],
              ),
            ),
          ),
          const SizedBox(height: 16),
          Card(
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text('Parent-Teacher Meeting (PTM) Slots', style: Theme.of(context).textTheme.titleSmall?.copyWith(fontWeight: FontWeight.w700)),
                  const SizedBox(height: 8),
                  ...ptm.map((p) => ListTile(
                        dense: true,
                        contentPadding: EdgeInsets.zero,
                        title: Text('${p.teacher} — ${p.room}', style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 13)),
                        subtitle: Text('${p.date} · ${p.time}${p.bookedBy.isNotEmpty ? " · Booked by ${p.bookedBy}" : ""}', style: const TextStyle(fontSize: 12)),
                        trailing: p.status == 'available'
                            ? FilledButton.tonal(
                                onPressed: () => controller.bookPtmSlot(p.id),
                                child: const Text('Book Slot'),
                              )
                            : StatusLabel(label: p.status, tone: StatusLabel.toneFor(p.status)),
                      )),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}
