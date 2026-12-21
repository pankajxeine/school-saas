/* Auric Athletics — Main app shell, hash router & adaptive navigation. */
(function (root) {
  'use strict';

  var NAV_GROUPS = [
    {
      label: 'Studio',
      items: [
        { route: '/overview', label: 'Overview', icon: 'home' },
        { route: '/trainers', label: 'Trainer Portfolio', icon: 'trainer' },
        { route: '/trainees', label: 'Trainee Portfolio', icon: 'trainees' },
      ],
    },
    {
      label: 'Training',
      items: [
        { route: '/training', label: 'Training Profiles', icon: 'dumbbell' },
        { route: '/daily-track', label: 'Daily Workout Track', icon: 'calendar' },
        { route: '/goals', label: 'Daily Goals', icon: 'target' },
      ],
    },
    {
      label: 'Body & Recovery',
      items: [
        { route: '/nutrition', label: 'Nutrition Profile', icon: 'flame' },
        { route: '/health', label: 'Health Profile', icon: 'heart' },
      ],
    },
    {
      label: 'Multi-Channel',
      items: [
        { route: '/flutter', label: 'Flutter App Export', icon: 'phone' },
      ],
    },
  ];

  var MOBILE_NAV = [
    { route: '/overview', label: 'Home', icon: 'home' },
    { route: '/trainers', label: 'Coaches', icon: 'trainer' },
    { route: '/daily-track', label: 'Track', icon: 'calendar' },
    { route: '/goals', label: 'Goals', icon: 'target' },
    { route: '/nutrition', label: 'Nutrition', icon: 'flame' },
  ];

  var ROUTE_TITLES = {
    '/overview': 'Overview',
    '/trainers': 'Trainer Portfolio',
    '/trainees': 'Trainee Portfolio',
    '/training': 'Training Profiles',
    '/daily-track': 'Daily Workout Track',
    '/goals': 'Daily Goals',
    '/nutrition': 'Nutrition Profile',
    '/health': 'Health Profile',
    '/flutter': 'Flutter App Export',
  };

  var drawerOpen = false;

  function currentRoute() {
    var h = (location.hash || '').replace(/^#/, '');
    if (!h || h === '/') return '/overview';
    return h in ROUTE_TITLES ? h : '/overview';
  }

  function navigate(route) {
    drawerOpen = false;
    if (currentRoute() !== route) {
      location.hash = '#' + route;
    } else {
      render();
    }
  }

  function navCount(state, route) {
    if (route === '/trainers') return state.trainers.length;
    if (route === '/trainees') return state.trainees.length;
    if (route === '/training') return state.workouts.length;
    return null;
  }

  function syncDrawer() {
    var shell = document.getElementById('aa-shell');
    if (shell) shell.classList.toggle('is-drawer-open', drawerOpen);
  }

  function renderSidebar(state, route) {
    var ui = root.FitUI;
    var host = document.getElementById('aa-sidebar-host');
    if (!host) return;
    host.innerHTML =
      '<div class="aa-brand">' +
        '<div class="aa-brand-mark">' + ui.icon('brand') + '</div>' +
        '<span class="aa-brand-name">AURIC ATHLETICS</span>' +
        '<button type="button" class="aa-icon-btn aa-sidebar-close" id="aa-drawer-close" aria-label="Close navigation" style="margin-left:auto;">' + ui.icon('close') + '</button>' +
      '</div>' +
      NAV_GROUPS.map(function (g) {
        return '<div class="aa-nav-group">' +
          '<div class="aa-nav-label">' + ui.esc(g.label) + '</div>' +
          g.items.map(function (it) {
            var count = navCount(state, it.route);
            return '<button type="button" class="aa-nav-item' + (route === it.route ? ' is-active' : '') + '" data-go="' + it.route + '">' +
              ui.icon(it.icon) +
              '<span>' + ui.esc(it.label) + '</span>' +
              (count != null ? '<span class="aa-nav-count">' + count + '</span>' : '') +
            '</button>';
          }).join('') +
        '</div>';
      }).join('') +
      '<div class="aa-sidebar-footer">' +
        '<button type="button" class="aa-btn aa-btn-sm" id="aa-reset-demo">Reset Demo Data</button>' +
      '</div>';

    var closeBtn = host.querySelector('#aa-drawer-close');
    if (closeBtn) closeBtn.addEventListener('click', function () { drawerOpen = false; syncDrawer(); });
    host.querySelector('#aa-reset-demo').addEventListener('click', function () {
      root.FitStore.resetDemo();
      root.FitUI.toast('Demo fitness data restored.');
    });
  }

  function renderTopbar(route) {
    var ui = root.FitUI;
    var host = document.getElementById('aa-topbar-host');
    if (!host) return;
    host.innerHTML =
      '<header class="aa-topbar">' +
        '<div class="aa-topbar-left">' +
          '<button type="button" class="aa-icon-btn aa-menu-btn" id="aa-drawer-open" aria-label="Open navigation">' + ui.icon('menu') + '</button>' +
          '<div class="aa-crumb">Auric Athletics / <strong>' + ui.esc(ROUTE_TITLES[route] || 'Overview') + '</strong></div>' +
        '</div>' +
        '<div class="aa-topbar-actions">' +
          '<button type="button" class="aa-btn aa-btn-gold aa-btn-sm" id="aa-top-log">Log Workout</button>' +
        '</div>' +
      '</header>';

    host.querySelector('#aa-drawer-open').addEventListener('click', function () { drawerOpen = true; syncDrawer(); });
    host.querySelector('#aa-top-log').addEventListener('click', function () {
      if (currentRoute() !== '/training') {
        location.hash = '#/training';
        setTimeout(function () {
          var btn = document.querySelector('[data-open-modal="log-workout"]');
          if (btn) btn.click();
        }, 60);
      } else {
        var btn = document.querySelector('[data-open-modal="log-workout"]');
        if (btn) btn.click();
      }
    });
  }

  function renderBottomNav(route) {
    var ui = root.FitUI;
    var host = document.getElementById('aa-bottom-nav-host');
    if (!host) return;
    host.innerHTML =
      '<nav class="aa-bottom-nav" aria-label="Mobile navigation">' +
        MOBILE_NAV.map(function (it) {
          return '<button type="button" class="aa-bnav-btn' + (route === it.route ? ' is-active' : '') + '" data-go="' + it.route + '">' +
            ui.icon(it.icon) +
            '<span>' + ui.esc(it.label) + '</span>' +
          '</button>';
        }).join('') +
      '</nav>';
  }

  function renderMain(state, route) {
    var main = document.getElementById('aa-main');
    if (!main) return;
    var html = '';
    if (route !== '/training' && root.FitViewsTraining && root.FitViewsTraining.stopTimer) {
      root.FitViewsTraining.stopTimer();
    }
    if (route === '/trainers') html = root.FitViewsOverview.renderTrainers(state);
    else if (route === '/trainees') html = root.FitViewsOverview.renderTrainees(state);
    else if (route === '/training') html = root.FitViewsTraining.renderTraining(state);
    else if (route === '/daily-track') html = root.FitViewsTraining.renderDailyTrack(state);
    else if (route === '/goals') html = root.FitViewsWellness.renderGoals(state);
    else if (route === '/nutrition') html = root.FitViewsWellness.renderNutrition(state);
    else if (route === '/health') html = root.FitViewsWellness.renderHealth(state);
    else if (route === '/flutter') html = root.FitViewsFlutter.renderFlutter();
    else html = root.FitViewsOverview.renderOverview(state);

    main.innerHTML = html;

    main.querySelectorAll('[data-view-key]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        root.FitUI.setViewMode(btn.getAttribute('data-view-key'), btn.getAttribute('data-view-mode'));
        renderMain(root.FitStore.getState(), currentRoute());
      });
    });

    var rerender = function () { renderMain(root.FitStore.getState(), currentRoute()); };
    root.FitViewsOverview.bind(main, rerender);
    root.FitViewsTraining.bind(main, rerender);
    root.FitViewsWellness.bind(main, rerender);
    root.FitViewsFlutter.bind(main, rerender);
    bindGoLinks(main);
  }

  function bindGoLinks(scope) {
    if (!scope) return;
    scope.querySelectorAll('[data-go]').forEach(function (el) {
      el.addEventListener('click', function () {
        navigate(el.getAttribute('data-go'));
      });
    });
  }

  function render() {
    var state = root.FitStore.getState();
    var route = currentRoute();
    renderSidebar(state, route);
    renderTopbar(route);
    renderBottomNav(route);
    renderMain(state, route);
    syncDrawer();
    bindGoLinks(document.getElementById('aa-sidebar-host'));
    bindGoLinks(document.getElementById('aa-bottom-nav-host'));
  }

  function init() {
    var scrim = document.getElementById('aa-scrim');
    if (scrim) scrim.addEventListener('click', function () { drawerOpen = false; syncDrawer(); });
    root.FitStore.subscribe(render);
    window.addEventListener('hashchange', function () {
      if (root.FitUI && root.FitUI.closeModal) root.FitUI.closeModal();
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
