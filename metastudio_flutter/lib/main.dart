import 'package:flutter/material.dart';
import 'data/meta_api_client.dart';
import 'screens/api_inspector_screen.dart';
import 'screens/metadata_editor_screen.dart';
import 'screens/module_data_screen.dart';
import 'theme/meta_theme.dart';
import 'widgets/adaptive_meta_shell.dart';
import 'widgets/splash_screen.dart';

void main() {
  WidgetsFlutterBinding.ensureInitialized();
  runApp(const MetaStudioApp());
}

class MetaStudioApp extends StatefulWidget {
  const MetaStudioApp({super.key});

  @override
  State<MetaStudioApp> createState() => _MetaStudioAppState();
}

class _MetaStudioAppState extends State<MetaStudioApp> {
  final MetaApiClient _client = MetaApiClient();

  @override
  void initState() {
    super.initState();
    _client.initialize();
  }

  @override
  void dispose() {
    _client.dispose();
    super.dispose();
  }

  Widget _buildBody() {
    if (!_client.loaded) {
      return const Center(child: CircularProgressIndicator());
    }
    switch (_client.activeNavIndex) {
      case 1:
        return MetadataEditorScreen(client: _client);
      case 2:
        return ApiInspectorScreen(client: _client);
      default:
        return ModuleDataScreen(client: _client);
    }
  }

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: _client,
      builder: (context, _) {
        return MaterialApp(
          title: 'MetaStudio',
          debugShowCheckedModeBanner: false,
          theme: MetaTheme.light(),
          home: MetaSplashGate(
            ready: _client.loaded,
            child: AdaptiveMetaShell(
              client: _client,
              child: _buildBody(),
            ),
          ),
        );
      },
    );
  }
}
