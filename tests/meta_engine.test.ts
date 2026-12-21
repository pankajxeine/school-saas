import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

function loadMeta() {
  const ctx: any = { window: {}, globalThis: {} };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync('js/meta_engine.js', 'utf8'), ctx);
  vm.runInContext(fs.readFileSync('js/meta_schemas.js', 'utf8'), ctx);
  return {
    engine: ctx.window.MetaEngine,
    schemas: ctx.window.MetaSchemas,
  };
}

test('validateSchema accepts original uploaded module_meta_9a92ca88.json and enhanced v2 schema', () => {
  const { engine, schemas } = loadMeta();
  const original = JSON.parse(fs.readFileSync('public/assets/aistudio/module_meta_9a92ca88.json', 'utf8'));
  const origCheck = engine.validateSchema(original);
  assert.equal(origCheck.ok, true, origCheck.errors.join(', '));

  const enhCheck = engine.validateSchema(schemas.ENHANCED_MODULE_SCHEMA);
  assert.equal(enhCheck.ok, true, enhCheck.errors.join(', '));

  const appCheck = engine.validateSchema(schemas.APPLICATION_SCHEMA);
  assert.equal(appCheck.ok, true, appCheck.errors.join(', '));

  const badCheck = engine.validateSchema({ entity: 'Broken' });
  assert.equal(badCheck.ok, false);
  assert.ok(badCheck.errors.length >= 3);
});

test('evaluateCondition handles scalar, string, list, and compound rules', () => {
  const { engine } = loadMeta();
  const rec = { is_core: true, is_active: false, sort_order: 3, category: 'Security', name: 'OAuth Keys' };
  assert.equal(engine.evaluateCondition({ field: 'is_core', op: 'isTrue' }, rec), true);
  assert.equal(engine.evaluateCondition({ field: 'sort_order', op: 'lte', value: 5 }, rec), true);
  assert.equal(engine.evaluateCondition({ field: 'name', op: 'contains', value: 'oauth' }, rec), true);
  assert.equal(engine.evaluateCondition({ field: 'category', op: 'in', value: ['Core', 'Security'] }, rec), true);
  assert.equal(
    engine.evaluateCondition({ all: [{ field: 'is_core', op: 'isTrue' }, { field: 'is_active', op: 'isFalse' }] }, rec),
    true
  );
  assert.equal(
    engine.evaluateCondition({ not: { field: 'category', op: 'eq', value: 'Billing' } }, rec),
    true
  );
});

test('evaluateFieldRules locks is_active and requires description when is_core is enabled', () => {
  const { engine, schemas } = loadMeta();
  const coreRec = { is_core: true, is_active: false, description: '' };
  const states = engine.evaluateFieldRules(schemas.ENHANCED_MODULE_SCHEMA, coreRec, 'create', ['*']);
  assert.equal(states.is_active.readOnly, true);
  assert.equal(states.is_active.derivedValue, true);
  assert.equal(states.description.required, true);

  const nonCoreStates = engine.evaluateFieldRules(schemas.ENHANCED_MODULE_SCHEMA, { is_core: false }, 'create', ['*']);
  assert.equal(nonCoreStates.is_active.readOnly, false);
  assert.equal(nonCoreStates.description.required, false);
});

test('validateRecord and businessRules enforce normalization, uniqueness, core protection, and warnings', () => {
  const { engine, schemas } = loadMeta();
  const s = schemas.ENHANCED_MODULE_SCHEMA;
  const existing = schemas.SEED_MODULES;

  // Transform module_code + warning when sort_order < 10 and non-core
  const okDraft = {
    application_id: '11111111-1111-4111-8111-111111111101',
    module_code: 'my custom mod',
    name: 'Custom Module',
    category: 'Analytics',
    sort_order: 4,
    is_core: false,
    is_active: true,
    description: 'Valid description',
  };
  const check = engine.validateRecord(s, okDraft, 'create', ['*'], existing);
  assert.equal(check.ok, true);
  assert.equal(check.record.module_code, 'MY_CUSTOM_MOD');
  assert.ok(check.businessWarnings.length >= 1);

  // Duplicate module_code rejected
  const dup = Object.assign({}, okDraft, { module_code: 'AUTH_TENANT' });
  const dupCheck = engine.validateRecord(s, dup, 'create', ['*'], existing);
  assert.equal(dupCheck.ok, false);
  assert.ok(dupCheck.businessErrors.some((e: any) => e.message.includes('already exists')));

  // Core module cannot be deleted
  const delCore = engine.evaluateBusinessRules(s, existing[0], 'beforeDelete', { existingRecords: existing });
  assert.equal(delCore.ok, false);
  assert.ok(delCore.errors[0].message.includes('protected'));
});

test('conditionalViews, masking, API request builder, search/filter/sort, and statistics work end-to-end', () => {
  const { engine, schemas } = loadMeta();
  const s = schemas.ENHANCED_MODULE_SCHEMA;

  const coreRow = schemas.SEED_MODULES[1]; // OAUTH_CLIENTS, Security, is_core=true, sort_order=2
  const cv = engine.evaluateConditionalViews(s, coreRow);
  assert.equal(cv.rowTone, 'accent');
  assert.equal(cv.cells.category.style, 'info');
  assert.equal(cv.cells.sort_order.suffix, ' (Top)');

  assert.equal(engine.applyMasking('22222222-2222-4222-8222-222222222201', { enabled: true, strategy: 'last4' }), '••••2201');
  assert.equal(engine.applyMasking('secretvalue', { enabled: true, strategy: 'full' }), '••••••••');

  const req = engine.buildApiRequest(s, 'update', { id: 'abc-123', query: { dryRun: 'true' } });
  assert.equal(req.ok, true);
  assert.equal(req.method, 'PUT');
  assert.equal(req.path, '/module/abc-123?dryRun=true');

  const list = engine.filterAndSortRecords(s, schemas.SEED_MODULES, {
    search: 'keyline',
    filters: { category: 'Security' },
    sortField: 'sort_order',
    sortDir: 'asc',
    pageSize: 10,
  }, {
    application_id: { '11111111-1111-4111-8111-111111111101': 'Keyline Identity Suite' },
  });
  assert.equal(list.pagination.total, 2);

  const stats = engine.computeStatistics(s, schemas.SEED_MODULES, list.allMatched, list.pagination);
  assert.equal(stats[0].value, 2); // pagination.total
  assert.equal(stats[1].value, 10); // active modules count
  assert.equal(stats[2].value, 4); // core modules count
});
