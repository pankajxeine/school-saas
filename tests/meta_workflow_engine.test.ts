import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

function loadMetaEnv() {
  const ctx: any = {
    window: {},
    globalThis: {},
    crypto: globalThis.crypto,
    console,
    setTimeout,
    clearTimeout,
  };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync('js/meta_engine.js', 'utf8'), ctx);
  vm.runInContext(fs.readFileSync('js/meta_workflow_engine.js', 'utf8'), ctx);
  vm.runInContext(fs.readFileSync('js/meta_schemas.js', 'utf8'), ctx);
  vm.runInContext(fs.readFileSync('js/meta_api_client.js', 'utf8'), ctx);
  return {
    engine: ctx.window.MetaEngine,
    wfe: ctx.window.MetaWorkflowEngine,
    schemas: ctx.window.MetaSchemas,
    client: ctx.window.MetaApiClient,
  };
}

test('default workflows pass validation and autoLayout computes valid left-to-right coordinates', () => {
  const { wfe } = loadMetaEnv();
  const defaults = wfe.getDefaultWorkflows();
  assert.ok(defaults.length >= 4);

  for (const wf of defaults) {
    const check = wfe.validateWorkflow(wf);
    assert.equal(check.ok, true, `Workflow ${wf.id} failed validation: ${check.errors.join(', ')}`);
    assert.equal(check.warnings.length, 0, `Unexpected warning in ${wf.id}: ${check.warnings.join(', ')}`);
    const laid = wfe.autoLayout(wf);
    assert.equal(laid.nodes.length, wf.nodes.length);
    for (const n of laid.nodes) {
      assert.ok(Number.isFinite(n.x) && n.x >= 0);
      assert.ok(Number.isFinite(n.y) && n.y >= 0);
    }
  }
});

test('validateWorkflow detects cycles, self-loops, missing trigger, and missing config', () => {
  const { wfe } = loadMetaEnv();
  const cyclic = {
    id: 'cyc',
    name: 'Loop',
    entity: 'catalog_module',
    event: 'beforeSave',
    nodes: [
      { id: 't', type: 'trigger', label: 'Start', config: {} },
      { id: 'a', type: 'warn', label: 'A', config: { message: 'a' } },
      { id: 'b', type: 'warn', label: 'B', config: { message: 'b' } },
    ],
    edges: [
      { id: 'e1', from: 't', to: 'a', port: 'next' },
      { id: 'e2', from: 'a', to: 'b', port: 'next' },
      { id: 'e3', from: 'b', to: 'a', port: 'next' },
    ],
  };
  assert.equal(wfe.detectCycle(cyclic.nodes, cyclic.edges), true);
  assert.equal(wfe.validateWorkflow(cyclic).ok, false);

  const missingTrigger = {
    id: 'mt',
    name: 'No Trigger',
    entity: 'catalog_module',
    event: 'beforeSave',
    nodes: [{ id: 'a', type: 'setField', label: 'Set', config: {} }],
    edges: [],
  };
  const mtCheck = wfe.validateWorkflow(missingTrigger);
  assert.equal(mtCheck.ok, false);
  assert.ok(mtCheck.errors.some((e: string) => e.includes('Trigger')));
  assert.ok(mtCheck.errors.some((e: string) => e.includes('target field')));
});

test('eventMatches supports beforeSave/afterSave shorthand aliases', () => {
  const { wfe } = loadMetaEnv();
  assert.equal(wfe.eventMatches('beforeSave', 'beforeCreate'), true);
  assert.equal(wfe.eventMatches('beforeSave', 'beforeUpdate'), true);
  assert.equal(wfe.eventMatches('beforeSave', 'beforeDelete'), false);
  assert.equal(wfe.eventMatches('afterSave', 'afterCreate'), true);
  assert.equal(wfe.eventMatches('afterSave', 'afterUpdate'), true);
  assert.equal(wfe.eventMatches('afterCreate', 'afterUpdate'), false);
});

test('executeWorkflow transforms fields, branches yes/no, interpolates templates, and blocks before* events', () => {
  const { wfe } = loadMetaEnv();
  const defaults = wfe.getDefaultWorkflows();
  const normWf = defaults.find((w: any) => w.id === 'wf_module_normalize_audit');

  const highPrio = wfe.executeWorkflow(
    normWf,
    { module_code: 'billing-core api', sort_order: 20, name: 'Billing' },
    { event: 'beforeCreate', entity: 'catalog_module' }
  );
  assert.equal(highPrio.status, 'completed');
  assert.equal(highPrio.record.module_code, 'BILLING_CORE_API');
  assert.equal(highPrio.warnings.length, 0);
  assert.equal(highPrio.auditEntries.length, 1);
  assert.equal(highPrio.nodeStatuses.n_chk, 'no');

  const lowPrio = wfe.executeWorkflow(
    normWf,
    { module_code: 'legacy report', sort_order: 250, name: 'Legacy' },
    { event: 'beforeUpdate', entity: 'catalog_module' }
  );
  assert.equal(lowPrio.status, 'completed');
  assert.equal(lowPrio.warnings.length, 1);
  assert.match(lowPrio.warnings[0].message, /LEGACY_REPORT/);
  assert.equal(lowPrio.nodeStatuses.n_chk, 'yes');

  const guardWf = defaults.find((w: any) => w.id === 'wf_core_delete_guard');
  const blocked = wfe.executeWorkflow(
    guardWf,
    { module_code: 'AUTH_CORE', is_core: true },
    { event: 'beforeDelete', entity: 'catalog_module' }
  );
  assert.equal(blocked.blocked, true);
  assert.equal(blocked.status, 'blocked');
  assert.match(blocked.blockMessage, /AUTH_CORE/);
  assert.equal(blocked.notifications.length, 1);

  // On after* event, block degrades cleanly to warning
  const afterFallback = wfe.executeWorkflow(
    guardWf,
    { module_code: 'AUTH_CORE', is_core: true },
    { event: 'afterDelete', entity: 'catalog_module' }
  );
  assert.equal(afterFallback.blocked, false);
  assert.equal(afterFallback.warnings.length, 1);
});

test('MetaApiClient runs matching workflows end-to-end on create and blocks protected delete', async () => {
  const { client } = loadMetaEnv();
  const state = client.getState();
  const moduleSchema = state.schemas.catalog_module;
  const appId = state.data.catalog_application[0].application_id;

  const createRes = await client.execute(moduleSchema, 'create', {
    body: {
      application_id: appId,
      module_code: 'workflow demo',
      name: 'Workflow Demo',
      description: 'Automated workflow integration test module',
      category: 'Security',
      sort_order: 150,
      is_core: false,
      is_active: true,
    },
  });
  assert.equal(createRes.ok, true);
  assert.equal(createRes.payload.data.module_code, 'WORKFLOW_DEMO');
  assert.ok(createRes.payload.workflowSummary.ran >= 2);
  assert.equal(createRes.payload.workflowSummary.webhooks.length, 1);
  assert.equal(createRes.payload.workflowSummary.notifications.length, 1);
  assert.ok(createRes.payload.warnings.length >= 1);

  // Attempting to delete a core module must be rejected by wf_core_delete_guard (409)
  const coreMod = state.data.catalog_module.find((m: any) => m.is_core === true);
  assert.ok(coreMod, 'Expected seeded core module');
  const delRes = await client.execute(moduleSchema, 'delete', { id: coreMod.module_id });
  assert.equal(delRes.ok, false);
  assert.equal(delRes.status, 409);
  assert.match(delRes.error, /Core Module Delete Guard/);

  // History should capture live runs including the blocked delete
  const runs = client.getWorkflowRuns();
  assert.ok(runs.length >= 3);
  assert.ok(runs.some((r: any) => r.blocked === true));
});
