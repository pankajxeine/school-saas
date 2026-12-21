import 'package:flutter/material.dart';
import '../data/meta_api_client.dart';
import '../theme/meta_theme.dart';

class ApiInspectorScreen extends StatefulWidget {
  const ApiInspectorScreen({super.key, required this.client});
  final MetaApiClient client;

  @override
  State<ApiInspectorScreen> createState() => _ApiInspectorScreenState();
}

class _ApiInspectorScreenState extends State<ApiInspectorScreen> {
  late TextEditingController _urlCtrl;
  late TextEditingController _tokenCtrl;

  @override
  void initState() {
    super.initState();
    _urlCtrl = TextEditingController(text: widget.client.remoteBaseUrl);
    _tokenCtrl = TextEditingController(text: widget.client.bearerToken);
  }

  @override
  void dispose() {
    _urlCtrl.dispose();
    _tokenCtrl.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final schema = widget.client.activeSchema;
    final perms = ((schema['api'] as List?) ?? const [])
        .map((e) => (e as Map)['permission']?.toString())
        .whereType<String>()
        .toList();

    return ListView(
      padding: const EdgeInsets.all(20),
      children: [
        const Text('API & Permissions', style: TextStyle(fontSize: 22, fontWeight: FontWeight.w700)),
        const SizedBox(height: 4),
        const Text('Switch between Local REST and a live backend URL, toggle RBAC permissions, and inspect requests.', style: TextStyle(fontSize: 12.5, color: MetaColors.inkMuted)),
        const SizedBox(height: 16),
        Card(
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                SegmentedButton<String>(
                  segments: const [
                    ButtonSegment(value: 'local', label: Text('Local REST')),
                    ButtonSegment(value: 'remote', label: Text('External HTTP')),
                  ],
                  selected: {widget.client.apiMode},
                  onSelectionChanged: (s) => widget.client.setConnection(mode: s.first),
                ),
                const SizedBox(height: 12),
                TextField(controller: _urlCtrl, decoration: const InputDecoration(labelText: 'Base URL', hintText: 'https://api.example.com/v1')),
                const SizedBox(height: 10),
                TextField(controller: _tokenCtrl, obscureText: true, decoration: const InputDecoration(labelText: 'Bearer Token')),
                const SizedBox(height: 12),
                FilledButton(
                  onPressed: () {
                    widget.client.setConnection(baseUrl: _urlCtrl.text, token: _tokenCtrl.text);
                    ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('API settings saved.')));
                  },
                  child: const Text('Save Connection'),
                ),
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
                const Text('Operation Permissions', style: TextStyle(fontWeight: FontWeight.w700, fontSize: 14)),
                const SizedBox(height: 8),
                ...perms.map((p) => SwitchListTile(
                  dense: true,
                  contentPadding: EdgeInsets.zero,
                  title: Text(p, style: const TextStyle(fontSize: 12.5, fontFamily: 'monospace')),
                  value: widget.client.permissions.contains(p),
                  onChanged: (v) => widget.client.togglePermission(p, v),
                )),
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
                Row(
                  children: [
                    Text('Request Log (${widget.client.logs.length})', style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 14)),
                    const Spacer(),
                    TextButton(onPressed: widget.client.clearLogs, child: const Text('Clear')),
                  ],
                ),
                ...widget.client.logs.take(12).map((l) => ListTile(
                  dense: true,
                  contentPadding: EdgeInsets.zero,
                  leading: Text(l.method, style: const TextStyle(fontWeight: FontWeight.w700, fontFamily: 'monospace')),
                  title: Text(l.path, style: const TextStyle(fontSize: 12, fontFamily: 'monospace')),
                  trailing: Text('${l.status}', style: TextStyle(fontWeight: FontWeight.w700, color: l.isError ? MetaColors.danger : MetaColors.ok)),
                )),
              ],
            ),
          ),
        ),
      ],
    );
  }
}
