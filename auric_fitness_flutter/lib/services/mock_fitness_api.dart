import 'dart:convert';
import 'package:flutter/services.dart';

class MockFitnessApi {
  const MockFitnessApi();

  /// Loads initial mock database state from bundled assets/data/auric_seed.json.
  /// Replace this body with an HTTP GET call to connect to a live backend API.
  Future<Map<String, dynamic>> fetchStudioState() async {
    final raw = await rootBundle.loadString('assets/data/auric_seed.json');
    return jsonDecode(raw) as Map<String, dynamic>;
  }
}
