/* Keyline Auth — Main application controller & adaptive shell (sidebar, topbar, bottom nav, routing). */
(function (root) {
  'use strict';

  var NAV_GROUPS = [
    {
      label: 'Identity Plane',
      items: [
        { route: '/overview', label: 'Overview', icon: 'home' },
        { route: '/applications', label: 'Applications', icon: 'app' },
        { route: '/tenants', label: 'Tenants & Domains', icon: 'building' },
      ],
    },
    {
      label: 'OAuth / OIDC',
      items: [
        { route: '/clients', label: 'OAuth Clients', icon: 'key' },
        { route: '/apis', label: 'Resource APIs', icon: 'server' },
      ],
    },
    {
      label: 'Access & Security',
      items: [
        { route: '/users', label: 'Users & Members', icon: 'users' },
        { route: '/signin', label: 'Sign-In & Sessions', icon: 'lock' },
        { route: '/operators', label: 'Platform Operators', icon: 'crown' },
        { route: '/keys', label: 'Keys & Encryption', icon: 'shield' },
      ],
    },
    {
      label: 'Operations',
      items: [
        { route: '/events', label: 'Events & Audit', icon: 'log' },
        { route: '/schema', label: 'Schema Explorer', icon: 'db' },
        { route: '/flutter', label: 'Flutter App', icon: 'phone' },
      ],
    },
  ];

  var MOBILE_NAV = [
    { route: '/overview', label: 'Home', icon: 'home' },
    { route: '/applications', label: 'Apps', icon: 'app' },
    { route: '/clients', label: 'Clients', icon: 'key' },
    { route: '/users', label: 'Users', icon: 'users' },
    { route: '/flutter', label: 'Flutter', icon: 'phone' },
  ];

  var searchQuery = '';
  var notifOpen = false;
  var drawerOpen = false;

  function currentRoute() {
    var h = (location.hash || '').replace(/^#/, '');
    if (!h || h === '/') return '/overview';
    return h;
  }

  function navigate(route) {
    drawerOpen = false;
    notifOpen = false;
    if (currentRoute() !== route) {
      location.hash = '#' + route;
    } else {
      render();
    }
  }

  function navCount(state, route) {
    if (route === '/applications') return state.applications.length;
    if (route === '/tenants') return state.tenants.length;
    if (route === '/clients') return state.oauth_clients.length;
    if (route === '/apis') return state.resource_servers.length;
    if (route === '/users') return state.users.filter(function (u) { return u.status !== 'deleted'; }).length;
    if (route === '/signin') return state.auth_sessions.filter(function (s) { return !s.revoked_at; }).length;
    return null;
  }

  function renderSidebar(state, route) {
    var ui = root.AuthUI;
    var host = document.getElementById('ka-sidebar-host');
    if (!host) return;
    host.innerHTML =
      '<div class="ka-brand">' +
        '<div class="ka-brand-mark">' + ui.icon('shield') + '</div>' +
        '<span class="ka-brand-name">Keyline Auth</span>' +
        '<button type="button" class="ka-icon-btn ka-sidebar-close" id="ka-drawer-close" aria-label="Close navigation">' + ui.icon('close') + '</button>' +
      '</div>' +
      NAV_GROUPS.map(function (g) {
        return '<div class="ka-nav-group">' +
          '<div class="ka-nav-label">' + ui.esc(g.label) + '</div>' +
          g.items.map(function (it) {
            var count = navCount(state, it.route);
            return '<button type="button" class="ka-nav-item' + (route === it.route ? ' is-active' : '') + '" data-go="' + it.route + '">' +
              ui.icon(it.icon) +
              '<span>' + ui.esc(it.label) + '</span>' +
              (count != null ? '<span class="ka-nav-count">' + count + '</span>' : '') +
            '</button>';
          }).join('') +
        '</div>';
      }).join('') +
      '<div class="ka-sidebar-footer">' +
        '<button type="button" class="ka-btn ka-btn-sm" id="ka-reset-demo">Reset Demo Data</button>' +
      '</div>';

    var closeBtn = host.querySelector('#ka-drawer-close');
    if (closeBtn) closeBtn.addEventListener('click', function () { drawerOpen = false; syncDrawer(); });
    host.querySelector('#ka-reset-demo').addEventListener('click', function () {
      root.AuthStore.resetDemo();
      root.AuthUI.toast('Reset Auth Server demo dataset.');
    });
  }

  function renderTopbar(state) {
    var ui = root.AuthUI;
    var host = document.getElementById('ka-topbar-host');
    if (!host) return;
    var theme = root.AuthStore.getTheme();
    var activeApp = state.applications.find(function (a) { return a.application_id === state.activeApplicationId; });
    var appOpts = state.applications.map(function (a) {
      return '<option value="' + ui.esc(a.application_id) + '"' + (a.application_id === state.activeApplicationId ? ' selected' : '') + '>' + ui.esc(a.application_name) + '</option>';
    }).join('');
    var pendingCount = state.outbox_event.filter(function (e) { return !e.published_at; }).length +
      state.tenant_domains.filter(function (d) { return !d.is_verified; }).length;

    host.innerHTML =
      '<header class="ka-topbar">' +
        '<button type="button" class="ka-icon-btn ka-menu-btn" id="ka-drawer-open" aria-label="Open navigation">' + ui.icon('menu') + '</button>' +
        '<div class="ka-context-group">' +
          '<select class="ka-select" id="ka-app-switch" aria-label="Switch application">' + appOpts + '</select>' +
          '<span class="muted text-xs" style="white-space:nowrap;">' + (activeApp && activeApp.application_kind === 'platform' ? 'Platform' : 'Tenant app') + '</span>' +
        '</div>' +
        '<div class="ka-search-wrap">' +
          ui.icon('search') +
          '<input type="search" class="ka-search-input" id="ka-search" placeholder="Search apps, tenants, clients, users" aria-label="Search" value="' + ui.esc(searchQuery) + '" />' +
        '</div>' +
        '<div class="ka-topbar-actions">' +
          '<button type="button" class="ka-icon-btn" id="ka-notif-btn" aria-label="Pending alerts (' + pendingCount + ')">' + ui.icon('bell') + '</button>' +
          '<button type="button" class="ka-icon-btn" id="ka-theme-btn" aria-label="Toggle theme">' + ui.icon(theme === 'dark' ? 'sun' : 'moon') + '</button>' +
        '</div>' +
      '</header>';

    host.querySelector('#ka-drawer-open').addEventListener('click', function () { drawerOpen = true; syncDrawer(); });
    host.querySelector('#ka-app-switch').addEventListener('change', function (ev) {
      root.AuthStore.setContext(ev.target.value);
    });
    var searchEl = host.querySelector('#ka-search');
    searchEl.addEventListener('input', function (ev) {
      searchQuery = ev.target.value;
      renderMain(root.AuthStore.getState(), currentRoute());
    });
    host.querySelector('#ka-theme-btn').addEventListener('click', function () {
      root.AuthStore.setTheme(theme === 'dark' ? 'light' : 'dark');
      renderTopbar(root.AuthStore.getState());
    });
    host.querySelector('#ka-notif-btn').addEventListener('click', function () {
      notifOpen = !notifOpen;
      renderPopover(root.AuthStore.getState());
    });
  }

  function renderPopover(state) {
    var host = document.getElementById('ka-popover-host');
    if (!host) return;
    if (!notifOpen) { host.innerHTML = ''; return; }
    var ui = root.AuthUI;
    var unverified = state.tenant_domains.filter(function (d) { return !d.is_verified; });
    var backlog = root.AuthRules.computeReencryptionBacklog(state);
    var outboxPending = state.outbox_event.filter(function (e) { return !e.published_at; });

    host.innerHTML =
      '<div class="ka-popover" role="region" aria-label="Identity server alerts">' +
        '<div class="ka-surface-head"><h3 class="ka-surface-title">Action Items</h3><button type="button" class="ka-icon-btn" id="ka-pop-close" aria-label="Close alerts">' + ui.icon('close') + '</button></div>' +
        '<div class="ka-surface-body"><div class="ka-kv-list">' +
          '<div class="ka-kv-row"><span>Unverified domains</span><span class="mono">' + unverified.length + '</span></div>' +
          '<div class="ka-kv-row"><span>Key re-encryption rows</span><span class="mono">' + backlog.reduce(function (s, b) { return s + b.row_count; }, 0) + '</span></div>' +
          '<div class="ka-kv-row"><span>Unpublished outbox events</span><span class="mono">' + outboxPending.length + '</span></div>' +
        '</div></div>' +
      '</div>';
    host.querySelector('#ka-pop-close').addEventListener('click', function () { notifOpen = false; renderPopover(state); });
  }

  function renderBottomNav(route) {
    var ui = root.AuthUI;
    var host = document.getElementById('ka-bottom-nav-host');
    if (!host) return;
    host.innerHTML =
      '<nav class="ka-bottom-nav" aria-label="Mobile navigation">' +
        MOBILE_NAV.map(function (it) {
          return '<button type="button" class="ka-bnav-btn' + (route === it.route ? ' is-active' : '') + '" data-go="' + it.route + '">' +
            ui.icon(it.icon) + '<span>' + ui.esc(it.label) + '</span>' +
          '</button>';
        }).join('') +
      '</nav>';
  }

  function syncDrawer() {
    var shell = document.getElementById('ka-shell');
    if (!shell) return;
    if (drawerOpen) shell.classList.add('is-drawer-open');
    else shell.classList.remove('is-drawer-open');
  }

  function renderMain(state, route) {
    var main = document.getElementById('ka-main');
    if (!main) return;
    var html = '';
    if (route === '/applications') html = root.AuthViewsOverview.renderApplications(state, searchQuery);
    else if (route === '/tenants') html = root.AuthViewsOverview.renderTenants(state, searchQuery);
    else if (route === '/clients') html = root.AuthViewsOAuth.renderClients(state, searchQuery);
    else if (route === '/apis') html = root.AuthViewsOAuth.renderApis(state, searchQuery);
    else if (route === '/users') html = root.AuthViewsIdentity.renderUsers(state, searchQuery);
    else if (route === '/signin') html = root.AuthViewsIdentity.renderSignIn(state);
    else if (route === '/operators') html = root.AuthViewsIdentity.renderOperators(state);
    else if (route === '/keys') html = root.AuthViewsOps.renderKeys(state);
    else if (route === '/events') html = root.AuthViewsOps.renderEvents(state);
    else if (route === '/schema') html = root.AuthViewsOps.renderSchema();
    else if (route === '/flutter') html = root.AuthViewsFlutter.renderFlutterStudio();
    else html = root.AuthViewsOverview.renderOverview(state);

    main.innerHTML = html;

    main.querySelectorAll('[data-view-key]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        root.AuthUI.setViewMode(btn.getAttribute('data-view-key'), btn.getAttribute('data-view-mode'));
        renderMain(root.AuthStore.getState(), currentRoute());
      });
    });

    var rerender = function () { renderMain(root.AuthStore.getState(), currentRoute()); };
    root.AuthViewsOverview.bind(main, rerender);
    root.AuthViewsOAuth.bind(main, rerender);
    root.AuthViewsIdentity.bind(main, rerender);
    root.AuthViewsOps.bind(main, rerender);
    root.AuthViewsFlutter.bind(main, rerender);
    bindGoLinks(main);
  }

  function bindGoLinks(scope) {
    scope.querySelectorAll('[data-go]').forEach(function (el) {
      el.addEventListener('click', function () {
        navigate(el.getAttribute('data-go'));
      });
    });
  }

  function render() {
    var state = root.AuthStore.getState();
    var route = currentRoute();
    renderSidebar(state, route);
    renderTopbar(state);
    renderBottomNav(route);
    renderMain(state, route);
    renderPopover(state);
    syncDrawer();
    bindGoLinks(document.getElementById('ka-sidebar-host'));
    bindGoLinks(document.getElementById('ka-bottom-nav-host'));
  }

  function init() {
    var scrim = document.getElementById('ka-scrim');
    if (scrim) scrim.addEventListener('click', function () { drawerOpen = false; syncDrawer(); });
    root.AuthStore.subscribe(render);
    window.addEventListener('hashchange', function () {
      if (root.AuthUI && root.AuthUI.closeModal) root.AuthUI.closeModal();
      render();
    });
    window.addEventListener('resize', function () {
      if (window.innerWidth > 820 && drawerOpen) {
        drawerOpen = false;
        syncDrawer();
      }
    });
    render();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})(typeof window !== 'undefined' ? window : globalThis);
