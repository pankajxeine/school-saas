/* ==========================================================================
   MetaStudio Application Shell & Router
   Hosts dynamic entity switcher, sidebar, topbar, mobile drawer & bottom nav.
   ========================================================================== */

(function () {
  'use strict';

  function getRoute() {
    var h = (window.location.hash || '#/data').replace(/^#\/?/, '').split('?')[0];
    if (h === 'editor' || h === 'api' || h === 'flutter' || h === 'workflows' || h === 'data') return h;
    return 'data';
  }

  function closeDrawer() {
    var shell = document.getElementById('ms-shell');
    if (shell) shell.classList.remove('is-drawer-open');
  }

  function renderSidebar() {
    var host = document.getElementById('ms-sidebar-host');
    var w = window.MetaWidgets;
    var client = window.MetaApiClient;
    var state = client.getState();
    var route = getRoute();
    var tables = Object.keys(state.schemas);

    host.innerHTML =
      '<div class="ms-brand">' +
        '<div class="ms-brand-left">' +
          '<div class="ms-brand-mark">' + w.icon('layers') + '</div>' +
          '<span class="ms-brand-name">MetaStudio</span>' +
        '</div>' +
        '<button type="button" class="ms-icon-btn ms-sidebar-close" id="ms-drawer-close" aria-label="Close navigation">' + w.icon('x') + '</button>' +
      '</div>' +
      '<div class="ms-nav-scroll">' +
        '<div class="ms-nav-group">' +
          '<div class="ms-nav-label">Metadata Entities</div>' +
          tables.map(function (tbl) {
            var s = state.schemas[tbl];
            var active = route === 'data' && state.activeTable === tbl;
            var count = (state.data[tbl] || []).length;
            return '<button type="button" class="ms-nav-item' + (active ? ' is-active' : '') + '" data-entity="' + w.esc(tbl) + '">' +
              w.icon(tbl === 'catalog_application' ? 'apps' : 'database') +
              '<span>' + w.esc(s.title) + '</span>' +
              '<span class="ms-nav-count">' + count + '</span>' +
            '</button>';
          }).join('') +
        '</div>' +
        '<div class="ms-nav-group">' +
          '<div class="ms-nav-label">Engine Tools</div>' +
          '<button type="button" class="ms-nav-item' + (route === 'workflows' ? ' is-active' : '') + '" data-route="workflows">' + w.icon('workflow') + '<span>Workflows</span><span class="ms-nav-count">' + (state.workflows ? state.workflows.length : 0) + '</span></button>' +
          '<button type="button" class="ms-nav-item' + (route === 'editor' ? ' is-active' : '') + '" data-route="editor">' + w.icon('code') + '<span>Metadata Editor</span></button>' +
          '<button type="button" class="ms-nav-item' + (route === 'api' ? ' is-active' : '') + '" data-route="api">' + w.icon('terminal') + '<span>API &amp; Permissions</span><span class="ms-nav-count">' + state.logs.length + '</span></button>' +
          '<button type="button" class="ms-nav-item' + (route === 'flutter' ? ' is-active' : '') + '" data-route="flutter">' + w.icon('download') + '<span>Flutter Export</span></button>' +
        '</div>' +
      '</div>' +
      '<div class="ms-sidebar-foot">' +
        '<button type="button" class="ms-btn ms-btn-sm" id="ms-reset-all">' + w.icon('refresh') + 'Reset Demo Data</button>' +
      '</div>';

    host.querySelector('#ms-drawer-close').addEventListener('click', closeDrawer);
    host.querySelectorAll('[data-entity]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        client.setActiveTable(btn.getAttribute('data-entity'));
        closeDrawer();
        if (window.location.hash !== '#/data') window.location.hash = '#/data';
        else renderAll();
      });
    });
    host.querySelectorAll('[data-route]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        closeDrawer();
        window.location.hash = '#/' + btn.getAttribute('data-route');
      });
    });
    host.querySelector('#ms-reset-all').addEventListener('click', function () {
      client.resetAll();
      w.toast('Schemas and sample records reset.');
      renderAll();
    });
  }

  function renderTopbar() {
    var host = document.getElementById('ms-topbar-host');
    var w = window.MetaWidgets;
    var client = window.MetaApiClient;
    var state = client.getState();
    var schema = client.getActiveSchema();
    var route = getRoute();
    var pageLabel = route === 'workflows' ? 'Workflow Builder' : (route === 'editor' ? 'Metadata Editor' : (route === 'api' ? 'API & Permissions' : (route === 'flutter' ? 'Flutter Export' : schema.title)));

    host.innerHTML =
      '<header class="ms-topbar">' +
        '<div class="ms-topbar-left">' +
          '<button type="button" class="ms-icon-btn ms-menu-btn" id="ms-menu-open" aria-label="Open navigation">' + w.icon('menu') + '</button>' +
          '<div class="ms-breadcrumb">MetaStudio / <strong>' + w.esc(pageLabel) + '</strong></div>' +
        '</div>' +
        '<div class="ms-topbar-right">' +
          '<span class="text-xs muted" style="display:inline-flex;align-items:center;gap:6px;">' +
            '<span class="ms-mode-dot' + (state.apiMode === 'remote' ? ' is-remote' : '') + '"></span>' +
            (state.apiMode === 'remote' ? 'Remote API' : 'Local REST') +
          '</span>' +
        '</div>' +
      '</header>';

    host.querySelector('#ms-menu-open').addEventListener('click', function () {
      document.getElementById('ms-shell').classList.add('is-drawer-open');
    });
  }

  function renderBottomNav() {
    var host = document.getElementById('ms-bottom-nav-host');
    var w = window.MetaWidgets;
    var client = window.MetaApiClient;
    var state = client.getState();
    var route = getRoute();

    host.innerHTML =
      '<nav class="ms-bottom-nav" aria-label="Primary mobile navigation">' +
        '<button type="button" class="ms-bnav-btn' + (route === 'data' && state.activeTable === 'catalog_module' ? ' is-active' : '') + '" data-mb-ent="catalog_module">' + w.icon('database') + '<span>Modules</span></button>' +
        '<button type="button" class="ms-bnav-btn' + (route === 'data' && state.activeTable === 'catalog_application' ? ' is-active' : '') + '" data-mb-ent="catalog_application">' + w.icon('apps') + '<span>Apps</span></button>' +
        '<button type="button" class="ms-bnav-btn' + (route === 'workflows' ? ' is-active' : '') + '" data-mb-rt="workflows">' + w.icon('workflow') + '<span>Flows</span></button>' +
        '<button type="button" class="ms-bnav-btn' + (route === 'editor' ? ' is-active' : '') + '" data-mb-rt="editor">' + w.icon('code') + '<span>Editor</span></button>' +
      '</nav>';

    host.querySelectorAll('[data-mb-ent]').forEach(function (b) {
      b.addEventListener('click', function () {
        client.setActiveTable(b.getAttribute('data-mb-ent'));
        if (window.location.hash !== '#/data') window.location.hash = '#/data';
        else renderAll();
      });
    });
    host.querySelectorAll('[data-mb-rt]').forEach(function (b) {
      b.addEventListener('click', function () { window.location.hash = '#/' + b.getAttribute('data-mb-rt'); });
    });
  }

  function renderAll() {
    renderSidebar();
    renderTopbar();
    renderBottomNav();

    var main = document.getElementById('ms-main');
    var route = getRoute();
    var schema = window.MetaApiClient.getActiveSchema();

    if (route === 'workflows') window.MetaWorkflowsView.renderWorkflowsView(main, renderAll);
    else if (route === 'editor') window.MetaEditorView.renderEditor(main, renderAll);
    else if (route === 'api') window.MetaApiView.renderApiView(main, renderAll);
    else if (route === 'flutter') window.MetaFlutterView.renderFlutterView(main, renderAll);
    else window.MetaWidgets.renderGenericModuleView(main, schema);
  }

  document.addEventListener('DOMContentLoaded', function () {
    document.getElementById('ms-scrim').addEventListener('click', closeDrawer);
    window.addEventListener('hashchange', function () {
      window.MetaWidgets.closeModal();
      renderAll();
    });
    renderAll();
  });
})();
