import 'dart:convert';
import 'package:flutter/material.dart';
import '../data/meta_api_client.dart';
import '../theme/meta_theme.dart';

class MetadataEditorScreen extends StatefulWidget {
  const MetadataEditorScreen({super.key, required this.client});
  final MetaApiClient client;

  @override
  State<MetadataEditorScreen> createState() => _MetadataEditorScreenState();
}

class _MetadataEditorScreenState extends State<MetadataEditorScreen> {
  late TextEditingController _jsonCtrl;
  String? _error;

  @override
  void initState() {
    super.initState();
    _jsonCtrl = TextEditingController(
      text: const JsonEncoder.withIndent('  ').convert(widget.client.activeSchema),
    );
  }

  @override
  void dispose() {
    _jsonCtrl.dispose();
    super.dispose();
  }

  void _apply() {
    try {
      final parsed = jsonDecode(_jsonCtrl.text) as Map<String, dynamic>;
      final err = widget.client.applySchema(parsed);
      setState(() => _error = err);
      if (err == null && mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Applied schema for ${parsed['title']}')),
        );
      }
    } catch (e) {
      setState(() => _error = 'Invalid JSON: $e');
    }
  }

  @override
  Widget build(BuildContext context) {
    return ListView(
      padding: const EdgeInsets.all(20),
      children: [
        Wrap(
          alignment: WrapAlignment.spaceBetween,
          crossAxisAlignment: WrapCrossAlignment.center,
          runSpacing: 12,
          children: [
            const Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text('Metadata Editor', style: TextStyle(fontSize: 22, fontWeight: FontWeight.w700)),
                Text('Edit fields, validation rules, business rules, and conditional views in JSON.', style: TextStyle(fontSize: 12.5, color: MetaColors.inkMuted)),
              ],
            ),
            FilledButton(onPressed: _apply, child: const Text('Apply Schema')),
          ],
        ),
        const SizedBox(height: 16),
        if (_error != null)
          Container(
            margin: const EdgeInsets.only(bottom: 12),
            padding: const EdgeInsets.all(10),
            decoration: BoxDecoration(
              color: MetaColors.dangerSoft,
              borderRadius: BorderRadius.circular(6),
            ),
            child: Text(_error!, style: const TextStyle(color: MetaColors.danger, fontSize: 12.5)),
          ),
        Container(
          decoration: BoxDecoration(
            color: MetaColors.codeBg,
            borderRadius: BorderRadius.circular(8),
          ),
          padding: const EdgeInsets.all(12),
          child: TextField(
            controller: _jsonCtrl,
            maxLines: 26,
            style: const TextStyle(color: MetaColors.codeInk, fontFamily: 'monospace', fontSize: 12),
            decoration: const InputDecoration(
              border: InputBorder.none,
              enabledBorder: InputBorder.none,
              focusedBorder: InputBorder.none,
              fillColor: MetaColors.codeBg,
              filled: true,
            ),
          ),
        ),
      ],
    );
  }
}
