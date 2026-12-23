import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:provider/provider.dart';

import '../state/workspace_controller.dart';
import 'adaptive_shell.dart';

class WorkspaceTopBar extends StatelessWidget {
  const WorkspaceTopBar({
    super.key,
    required this.location,
    this.compact = false,
  });

  final String location;
  final bool compact;

  NavDestinationItem _destFor(String path) {
    return kNavDestinations.firstWhere(
      (d) => d.path == path,
      orElse: () => kNavDestinations.first,
    );
  }

  void _openSearchDialog(BuildContext context) {
    final ctrl = context.read<WorkspaceController>();
    showDialog<void>(
      context: context,
      builder: (ctx) => _GlobalSearchDialog(ctrl: ctrl, onNavigate: (p) => context.go(p)),
    );
  }

  void _openNotificationsSheet(BuildContext context) {
    showModalBottomSheet<void>(
      context: context,
      showDragHandle: true,
      builder: (ctx) {
        final ctrl = ctx.watch<WorkspaceController>();
        final scheme = Theme.of(ctx).colorScheme;
        return SafeArea(
          child: Padding(
            padding: const EdgeInsets.fromLTRB(20, 0, 20, 20),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Text('Notifications (${ctrl.unreadCount})', style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w700)),
                    TextButton(
                      onPressed: ctrl.unreadCount > 0 ? ctrl.markAllNotificationsRead : null,
                      child: const Text('Mark all read'),
                    ),
                  ],
                ),
                const SizedBox(height: 8),
                for (final n in ctrl.notifications)
                  ListTile(
                    contentPadding: EdgeInsets.zero,
                    leading: Icon(
                      n.read ? Icons.notifications_none_rounded : Icons.notifications_active_rounded,
                      color: n.read ? scheme.onSurfaceVariant : scheme.primary,
                    ),
                    title: Text(n.title, style: TextStyle(fontWeight: n.read ? FontWeight.w500 : FontWeight.w700)),
                    subtitle: Text('${n.body} · ${n.timeAgo}'),
                  ),
              ],
            ),
          ),
        );
      },
    );
  }

  @override
  Widget build(BuildContext context) {
    final ctrl = context.watch<WorkspaceController>();
    final scheme = Theme.of(context).colorScheme;
    final active = ctrl.activeTenant;

    final workspaceMenu = PopupMenuButton<String>(
      tooltip: 'Switch workspace',
      initialValue: active.id,
      onSelected: (id) {
        ctrl.selectTenant(id);
        final next = ctrl.findTenant(id);
        if (next != null) {
          ScaffoldMessenger.of(context).showSnackBar(
            SnackBar(content: Text('Switched workspace to ${next.name}')),
          );
        }
      },
      itemBuilder: (_) => [
        for (final t in ctrl.tenants)
          PopupMenuItem<String>(
            value: t.id,
            child: Row(
              children: [
                CircleAvatar(
                  radius: 14,
                  backgroundColor: scheme.primaryContainer,
                  child: Text(t.initials, style: TextStyle(fontSize: 11, fontWeight: FontWeight.w700, color: scheme.onPrimaryContainer)),
                ),
                const SizedBox(width: 10),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Text(t.name, style: const TextStyle(fontWeight: FontWeight.w600)),
                      Text('${t.plan.name.toUpperCase()} · ${t.region}', style: TextStyle(fontSize: 11, color: scheme.onSurfaceVariant)),
                    ],
                  ),
                ),
                if (t.id == active.id) Icon(Icons.check_rounded, size: 18, color: scheme.primary),
              ],
            ),
          ),
      ],
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
        decoration: BoxDecoration(
          color: scheme.surfaceContainerLow,
          borderRadius: BorderRadius.circular(12),
          border: Border.all(color: scheme.outlineVariant),
        ),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            CircleAvatar(
              radius: 12,
              backgroundColor: scheme.primaryContainer,
              child: Text(active.initials, style: TextStyle(fontSize: 10, fontWeight: FontWeight.w700, color: scheme.onPrimaryContainer)),
            ),
            const SizedBox(width: 8),
            ConstrainedBox(
              constraints: BoxConstraints(maxWidth: compact ? 130 : 170),
              child: Text(active.name, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 13.5, fontWeight: FontWeight.w600)),
            ),
            const SizedBox(width: 4),
            const Icon(Icons.unfold_more_rounded, size: 16),
          ],
        ),
      ),
    );

    final recentMenu = PopupMenuButton<String>(
      tooltip: 'Recent menu visits',
      onSelected: (path) => context.go(path),
      itemBuilder: (_) => [
        for (final path in ctrl.recentRoutes)
          PopupMenuItem<String>(
            value: path,
            child: Row(
              children: [
                Icon(_destFor(path).icon, size: 18),
                const SizedBox(width: 10),
                Text(_destFor(path).label),
              ],
            ),
          ),
      ],
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 7),
        decoration: BoxDecoration(
          borderRadius: BorderRadius.circular(12),
          border: Border.all(color: scheme.outlineVariant),
        ),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            const Icon(Icons.history_rounded, size: 17),
            if (!compact) ...[
              const SizedBox(width: 6),
              const Text('Recent', style: TextStyle(fontSize: 13, fontWeight: FontWeight.w600)),
            ],
          ],
        ),
      ),
    );

    return Container(
      color: scheme.surfaceContainerLowest,
      padding: EdgeInsets.symmetric(horizontal: compact ? 12 : 20, vertical: 10),
      child: Row(
        children: [
          workspaceMenu,
          const SizedBox(width: 8),
          recentMenu,
          const SizedBox(width: 12),
          if (!compact)
            Expanded(
              child: Align(
                alignment: Alignment.centerLeft,
                child: InkWell(
                  onTap: () => _openSearchDialog(context),
                  borderRadius: BorderRadius.circular(999),
                  child: Container(
                    constraints: const BoxConstraints(maxWidth: 400),
                    padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 9),
                    decoration: BoxDecoration(
                      color: scheme.surfaceContainerLow,
                      borderRadius: BorderRadius.circular(999),
                      border: Border.all(color: scheme.outlineVariant),
                    ),
                    child: Row(
                      children: [
                        Icon(Icons.search_rounded, size: 18, color: scheme.onSurfaceVariant),
                        const SizedBox(width: 8),
                        Expanded(child: Text('Search users, tenants, apps...', overflow: TextOverflow.ellipsis, style: TextStyle(fontSize: 13, color: scheme.onSurfaceVariant))),
                        Text('Ctrl+K', style: TextStyle(fontSize: 11, fontWeight: FontWeight.w600, color: scheme.onSurfaceVariant)),
                      ],
                    ),
                  ),
                ),
              ),
            )
          else
            const Spacer(),
          if (compact)
            IconButton(
              tooltip: 'Search',
              onPressed: () => _openSearchDialog(context),
              icon: const Icon(Icons.search_rounded),
            ),
          IconButton(
            tooltip: 'Notifications',
            onPressed: () => _openNotificationsSheet(context),
            icon: ctrl.unreadCount > 0
                ? Badge.count(count: ctrl.unreadCount, child: const Icon(Icons.notifications_outlined))
                : const Icon(Icons.notifications_outlined),
          ),
          if (!compact)
            IconButton(
              tooltip: 'Toggle Light / Dark theme',
              onPressed: ctrl.toggleTheme,
              icon: Icon(ctrl.themeMode == ThemeMode.dark ? Icons.light_mode_outlined : Icons.dark_mode_outlined),
            ),
          IconButton(
            tooltip: 'Sign out',
            onPressed: ctrl.signOut,
            icon: const Icon(Icons.logout_rounded, size: 19),
          ),
          const SizedBox(width: 4),
          CircleAvatar(
            radius: 16,
            backgroundColor: scheme.primary,
            child: Text('ML', style: TextStyle(fontSize: 11.5, fontWeight: FontWeight.w700, color: scheme.onPrimary)),
          ),
        ],
      ),
    );
  }
}

class _GlobalSearchDialog extends StatefulWidget {
  const _GlobalSearchDialog({required this.ctrl, required this.onNavigate});
  final WorkspaceController ctrl;
  final ValueChanged<String> onNavigate;

  @override
  State<_GlobalSearchDialog> createState() => _GlobalSearchDialogState();
}

class _GlobalSearchDialogState extends State<_GlobalSearchDialog> {
  String _query = '';

  @override
  Widget build(BuildContext context) {
    final q = _query.trim().toLowerCase();
    final apps = widget.ctrl.applications.where((a) => q.isEmpty || a.name.toLowerCase().contains(q) || a.platform.toLowerCase().contains(q)).take(4).toList();
    final users = widget.ctrl.allUsers.where((u) => q.isEmpty || u.name.toLowerCase().contains(q) || u.email.toLowerCase().contains(q)).take(4).toList();
    final tenants = widget.ctrl.tenants.where((t) => q.isEmpty || t.name.toLowerCase().contains(q) || t.region.toLowerCase().contains(q)).take(4).toList();

    return Dialog(
      child: ConstrainedBox(
        constraints: const BoxConstraints(maxWidth: 540, maxHeight: 520),
        child: Padding(
          padding: const EdgeInsets.all(16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              TextField(
                autofocus: true,
                onChanged: (v) => setState(() => _query = v),
                decoration: const InputDecoration(prefixIcon: Icon(Icons.search_rounded), hintText: 'Search applications, users, tenants...'),
              ),
              const SizedBox(height: 12),
              Expanded(
                child: ListView(
                  children: [
                    for (final a in apps)
                      ListTile(
                        leading: const Icon(Icons.apps_rounded),
                        title: Text(a.name),
                        subtitle: Text('${a.platform} · ${a.status}'),
                        onTap: () {
                          Navigator.of(context).pop();
                          widget.onNavigate('/applications');
                        },
                      ),
                    for (final u in users)
                      ListTile(
                        leading: const Icon(Icons.person_outline_rounded),
                        title: Text(u.name),
                        subtitle: Text('${u.email} · ${u.tenantName}'),
                        onTap: () {
                          Navigator.of(context).pop();
                          widget.onNavigate('/users');
                        },
                      ),
                    for (final t in tenants)
                      ListTile(
                        leading: const Icon(Icons.business_rounded),
                        title: Text(t.name),
                        subtitle: Text('${t.plan.name} · ${t.region}'),
                        onTap: () {
                          widget.ctrl.selectTenant(t.id);
                          Navigator.of(context).pop();
                          widget.onNavigate('/tenants');
                        },
                      ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
