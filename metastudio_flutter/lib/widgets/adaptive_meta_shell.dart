import 'package:flutter/material.dart';
import '../data/meta_api_client.dart';
import '../theme/meta_theme.dart';

class AdaptiveMetaShell extends StatelessWidget {
  const AdaptiveMetaShell({
    super.key,
    required this.client,
    required this.child,
    this.onSignOut,
  });

  final MetaApiClient client;
  final Widget child;
  final VoidCallback? onSignOut;

  @override
  Widget build(BuildContext context) {
    final isWide = MediaQuery.sizeOf(context).width >= 880;
    final title = client.activeNavIndex == 1
        ? 'Metadata Editor'
        : (client.activeNavIndex == 2
            ? 'API & Permissions'
            : (client.activeSchema['title'] ?? 'Module').toString());

    if (isWide) {
      return Scaffold(
        body: Row(
          children: [
            Container(
              width: 240,
              decoration: const BoxDecoration(
                color: MetaColors.surface,
                border: Border(right: BorderSide(color: MetaColors.border)),
              ),
              child: _SidebarContent(client: client),
            ),
            Expanded(
              child: Column(
                children: [
                  Container(
                    height: 54,
                    padding: const EdgeInsets.symmetric(horizontal: 20),
                    decoration: const BoxDecoration(
                      color: MetaColors.surface,
                      border: Border(bottom: BorderSide(color: MetaColors.border)),
                    ),
                    child: Row(
                      children: [
                        Text('MetaStudio / ', style: const TextStyle(color: MetaColors.inkMuted, fontSize: 13)),
                        Text(title, style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 13)),
                        const Spacer(),
                        Text(
                          client.apiMode == 'remote' ? 'Remote API' : 'Local REST',
                          style: const TextStyle(color: MetaColors.inkMuted, fontSize: 12),
                        ),
                        if (onSignOut != null) ...[
                          const SizedBox(width: 10),
                          IconButton(
                            tooltip: 'Sign Out',
                            icon: const Icon(Icons.logout_rounded, size: 18),
                            onPressed: onSignOut,
                          ),
                        ],
                      ],
                    ),
                  ),
                  Expanded(child: child),
                ],
              ),
            ),
          ],
        ),
      );
    }

    return Scaffold(
      appBar: AppBar(
        title: Text(title, style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w700)),
        actions: [
          if (onSignOut != null)
            IconButton(
              tooltip: 'Sign Out',
              icon: const Icon(Icons.logout_rounded, size: 19),
              onPressed: onSignOut,
            ),
        ],
        bottom: const PreferredSize(
          preferredSize: Size.fromHeight(1),
          child: Divider(height: 1),
        ),
      ),
      drawer: Drawer(
        backgroundColor: MetaColors.surface,
        child: SafeArea(child: _SidebarContent(client: client, closeDrawer: true)),
      ),
      body: child,
      bottomNavigationBar: NavigationBar(
        backgroundColor: MetaColors.surface,
        selectedIndex: client.activeNavIndex,
        onDestinationSelected: client.setNavIndex,
        destinations: const [
          NavigationDestination(icon: Icon(Icons.table_rows_outlined), label: 'Data'),
          NavigationDestination(icon: Icon(Icons.code_outlined), label: 'Editor'),
          NavigationDestination(icon: Icon(Icons.terminal_outlined), label: 'API'),
        ],
      ),
    );
  }
}

class _SidebarContent extends StatelessWidget {
  const _SidebarContent({required this.client, this.closeDrawer = false});
  final MetaApiClient client;
  final bool closeDrawer;

  @override
  Widget build(BuildContext context) {
    return ListView(
      padding: const EdgeInsets.all(12),
      children: [
        const Padding(
          padding: EdgeInsets.symmetric(horizontal: 8, vertical: 10),
          child: Row(
            children: [
              Icon(Icons.layers, color: MetaColors.accent, size: 22),
              SizedBox(width: 8),
              Text('MetaStudio', style: TextStyle(fontWeight: FontWeight.w700, fontSize: 16)),
            ],
          ),
        ),
        const Divider(),
        const Padding(
          padding: EdgeInsets.fromLTRB(8, 12, 8, 6),
          child: Text('Metadata Entities', style: TextStyle(fontSize: 11, fontWeight: FontWeight.w600, color: MetaColors.inkMuted)),
        ),
        ...client.schemas.entries.map((e) {
          final selected = client.activeNavIndex == 0 && client.activeTable == e.key;
          return ListTile(
            dense: true,
            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(6)),
            selected: selected,
            selectedTileColor: MetaColors.accentSoft,
            leading: Icon(e.key == 'catalog_application' ? Icons.apps_outlined : Icons.storage_outlined, size: 18),
            title: Text((e.value['title'] ?? e.key).toString(), style: const TextStyle(fontSize: 13)),
            trailing: Text('${(client.records[e.key] ?? const []).length}', style: const TextStyle(fontSize: 11, color: MetaColors.inkMuted)),
            onTap: () {
              client.setActiveTable(e.key);
              if (closeDrawer) Navigator.pop(context);
            },
          );
        }),
        const Padding(
          padding: EdgeInsets.fromLTRB(8, 16, 8, 6),
          child: Text('Engine Tools', style: TextStyle(fontSize: 11, fontWeight: FontWeight.w600, color: MetaColors.inkMuted)),
        ),
        ListTile(
          dense: true,
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(6)),
          selected: client.activeNavIndex == 1,
          selectedTileColor: MetaColors.accentSoft,
          leading: const Icon(Icons.code_outlined, size: 18),
          title: const Text('Metadata Editor', style: TextStyle(fontSize: 13)),
          onTap: () {
            client.setNavIndex(1);
            if (closeDrawer) Navigator.pop(context);
          },
        ),
        ListTile(
          dense: true,
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(6)),
          selected: client.activeNavIndex == 2,
          selectedTileColor: MetaColors.accentSoft,
          leading: const Icon(Icons.terminal_outlined, size: 18),
          title: const Text('API & Permissions', style: TextStyle(fontSize: 13)),
          onTap: () {
            client.setNavIndex(2);
            if (closeDrawer) Navigator.pop(context);
          },
        ),
      ],
    );
  }
}
