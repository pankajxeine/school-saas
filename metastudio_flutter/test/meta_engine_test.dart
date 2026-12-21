import 'package:flutter_test/flutter_test.dart';
import 'package:metastudio_flutter/engine/meta_engine.dart';

void main() {
  test('evaluateCondition handles scalar and compound checks', () {
    final rec = {'is_core': true, 'is_active': false, 'sort_order': 2};
    expect(MetaEngine.evaluateCondition({'field': 'is_core', 'op': 'isTrue'}, rec), isTrue);
    expect(MetaEngine.evaluateCondition({'field': 'sort_order', 'op': 'lte', 'value': 5}, rec), isTrue);
    expect(
      MetaEngine.evaluateCondition({
        'all': [
          {'field': 'is_core', 'op': 'isTrue'},
          {'field': 'is_active', 'op': 'isFalse'},
        ],
      }, rec),
      isTrue,
    );
  });

  test('applyTransform normalizes module codes to UPPER_SNAKE_CASE', () {
    expect(MetaEngine.applyTransform('my custom module', 'upperSnake'), 'MY_CUSTOM_MODULE');
  });

  test('applyMasking hides sensitive identifiers', () {
    expect(
      MetaEngine.applyMasking('22222222-2222-4222-8222-222222222201', {'enabled': true, 'strategy': 'last4'}),
      '••••2201',
    );
  });
}
