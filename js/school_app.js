/* CampusGrid — Main router, persistent topbar, persona-aware sidebar, search, notifications & theme */
(function () {
  'use strict';

  var U = window.SchoolUI;
  var S = window.SchoolStore;
  var Cat = window.SchoolSchemaCatalog;

  var NAV_GROUPS = [
    {
      label: 'Workspace',
      items: [
        { route: 'dashboard', label: 'Dashboard', icon: 'grid', roles: ['staff', 'teacher', 'parent', 'student'] },
      ],
    },
    {
      label: 'Academics',
      items: [
        { route: 'students', label: 'Students & SIS', icon: 'users', roles: ['staff', 'teacher', 'parent'] },
        { route: 'admissions', label: 'Admissions', icon: 'userPlus', roles: ['staff'] },
        { route: 'academic', label: 'Offerings', icon: 'book', roles: ['staff', 'teacher', 'student'] },
        { route: 'timetable', label: 'Timetable', icon: 'calendar', roles: ['staff', 'teacher', 'parent', 'student'] },
        { route: 'attendance', label: 'Attendance', icon: 'checkSquare', roles: ['staff', 'teacher', 'parent', 'student'] },
        { route: 'exams', label: 'Exams & GPA', icon: 'award', roles: ['staff', 'teacher', 'parent', 'student'] },
        { route: 'lms', label: 'LMS & Work', icon: 'layers', roles: ['staff', 'teacher', 'parent', 'student'] },
      ],
    },
    {
      label: 'Operations',
      items: [
        { route: 'finance', label: 'Fees & Finance', icon: 'wallet', roles: ['staff', 'parent', 'student'] },
        { route: 'canteen', label: 'Canteen & Allergy', icon: 'utensils', roles: ['staff', 'teacher', 'parent', 'student'] },
        { route: 'library', label: 'Library', icon: 'book', roles: ['staff', 'teacher', 'student'] },
        { route: 'transport', label: 'Transport', icon: 'bus', roles: ['staff', 'parent'] },
        { route: 'hostel', label: 'Hostel & Outpass', icon: 'home', roles: ['staff', 'parent', 'student'] },
        { route: 'inventory', label: 'Inventory', icon: 'box', roles: ['staff'] },
      ],
    },
    {
      label: 'Student Life',
      items: [
        { route: 'health', label: 'Clinic & Health', icon: 'heart', roles: ['staff', 'parent'] },
        { route: 'discipline', label: 'Merits & Houses', icon: 'award', roles: ['staff', 'teacher', 'parent', 'student'] },
        { route: 'visitor', label: 'Visitors & Gate', icon: 'shield', roles: ['staff', 'parent'] },
        { route: 'events', label: 'Events & PTM', icon: 'calendar', roles: ['staff', 'teacher', 'parent', 'student'] },
      ],
    },
    {
      label: 'Community & System',
      items: [
        { route: 'comms', label: 'Notices', icon: 'mail', roles: ['staff', 'teacher', 'parent', 'student'] },
        { route: 'hr', label: 'HR & Payroll', icon: 'briefcase', roles: ['staff', 'teacher'] },
        { route: 'alumni', label: 'Alumni', icon: 'users', roles: ['staff', 'student'] },
        { route: 'partners', label: 'Placements', icon: 'briefcase', roles: ['staff', 'student'] },
        { route: 'iam', label: 'IAM & Audit', icon: 'shield', roles: ['staff'] },
        { route: 'flutter', label: 'Flutter App', icon: 'layers', count: '55', roles: ['staff', 'teacher', 'parent', 'student'] },
        { route: 'schema', label: 'Schema Explorer', icon: 'database', count: String(Cat.totalTables), roles: ['staff', 'teacher', 'parent', 'student'] },
      ],
    },
  ];

  var ROUTE_TITLES = {};
  NAV_GROUPS.forEach(function (g) {
    g.items.forEach(function (it) { ROUTE_TITLES[it.route] = it.label; });
  });

  function currentRoute() {
    var raw = String(window.location.hash || '#/dashboard').replace(/^#\/?/, '').split('?')[0];
    return ROUTE_TITLES[raw] ? raw : 'dashboard';
  }

  function currentTheme() {
    return document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
  }

  function toggleTheme() {
    var next = currentTheme() === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    try { localStorage.setItem('campusgrid.theme', next); } catch (e) { /* ignore */ }
    renderShell();
  }

  function closePopovers() {
    var p = document.getElementById('cg-popover-host');
    if (p) p.innerHTML = '';
  }

  function closeDrawer() {
    var sh = document.getElementById('cg-shell');
    if (sh) sh.classList.remove('is-drawer-open');
  }

  function renderSidebar(route) {
    var host = document.getElementById('cg-sidebar-host');
    if (!host) return;
    var activePersona = S.getState().activePersona;
    var campus = S.getCampus();
    var groupsHtml = NAV_GROUPS.map(function (g) {
      var items = g.items.filter(function (it) { return it.roles.indexOf(activePersona) !== -1; });
      if (!items.length) return '';
      return (
        '<div class="cg-nav-group">' +
          '<div class="cg-nav-label">' + U.esc(g.label) + '</div>' +
          items.map(function (it) {
            return (
              '<a class="cg-nav-item' + (it.route === route ? ' is-active' : '') + '" href="#/' + it.route + '">' +
                U.icon(it.icon) +
                '<span>' + U.esc(it.label) + '</span>' +
                (it.count ? '<span class="cg-nav-count">' + U.esc(it.count) + '</span>' : '') +
              '</a>'
            );
          }).join('') +
        '</div>'
      );
    }).join('');

    host.innerHTML = (
      '<div class="cg-brand">' +
        '<div class="cg-brand-mark">' + U.icon('school', '') + '</div>' +
        '<div style="min-width:0"><div class="cg-brand-name">CampusGrid</div><span class="cg-brand-sub">Multi-Tenant School OS</span></div>' +
        '<button type="button" class="cg-icon-btn cg-sidebar-close" id="cg-drawer-close" aria-label="Close navigation">' + U.icon('x') + '</button>' +
      '</div>' +
      '<nav aria-label="Main modules">' + groupsHtml + '</nav>' +
      '<div class="cg-sidebar-footer">' +
        '<div><strong>' + U.esc(campus.name) + '</strong> · ' + U.esc(campus.type === 'higher_ed' ? 'Higher-Ed' : 'K-12') + '</div>' +
        '<div class="mono">' + Cat.totalSchemas + ' schemas · ' + Cat.totalTables + ' tables</div>' +
      '</div>'
    );

    var closeBtn = host.querySelector('#cg-drawer-close');
    if (closeBtn) closeBtn.addEventListener('click', closeDrawer);
    host.querySelectorAll('a.cg-nav-item').forEach(function (a) {
      a.addEventListener('click', closeDrawer);
    });
  }

  function renderTopbar() {
    var host = document.getElementById('cg-topbar-host');
    if (!host) return;
    var st = S.getState();
    var campus = S.getCampus();
    var persona = S.getCurrentPersona();
    var unread = S.byCampus(st.notifications).filter(function (n) { return !n.read; }).length;
    var campusOptions = st.campuses.map(function (c) {
      var mode = c.type === 'higher_ed' ? 'Higher-Ed' : 'K-12';
      return '<option value="' + U.esc(c.id) + '"' + (c.id === campus.id ? ' selected' : '') + '>' + U.esc(c.name) + ' (' + mode + ')</option>';
    }).join('');

    var personaButtons = [
      { key: 'staff', label: 'Staff' },
      { key: 'teacher', label: 'Teacher' },
      { key: 'parent', label: 'Parent' },
      { key: 'student', label: 'Student' },
    ].map(function (p) {
      return '<button type="button" class="cg-persona-tab' + (st.activePersona === p.key ? ' is-active' : '') + '" data-top-persona="' + p.key + '">' + p.label + '</button>';
    }).join('');

    host.innerHTML = (
      '<header class="cg-topbar">' +
        '<button type="button" class="cg-icon-btn cg-menu-btn" id="cg-drawer-open" aria-label="Open navigation">' + U.icon('menu') + '</button>' +
        '<div class="cg-switcher-wrap">' +
          '<select class="cg-select" id="cg-campus-select" aria-label="Switch school campus">' + campusOptions + '</select>' +
          '<div class="cg-persona-tabs" role="group" aria-label="Switch active role">' + personaButtons + '</div>' +
        '</div>' +
        '<div class="cg-topbar-spacer"></div>' +
        '<button type="button" class="cg-search-trigger" id="cg-search-btn" aria-label="Global search">' +
          U.icon('search') + '<span class="cg-search-label">Search campus...</span><span class="cg-kbd">⌘K</span>' +
        '</button>' +
        '<button type="button" class="cg-icon-btn" id="cg-recent-btn" aria-label="Recent visits" title="Recent visits">' + U.icon('clock') + '</button>' +
        '<button type="button" class="cg-icon-btn" id="cg-notif-btn" aria-label="Notifications" title="Notifications">' +
          U.icon('bell') + (unread > 0 ? '<span class="cg-unread-dot" aria-hidden="true"></span>' : '') +
        '</button>' +
        '<button type="button" class="cg-icon-btn" id="cg-theme-btn" aria-label="Toggle color theme" title="Toggle theme">' +
          U.icon(currentTheme() === 'dark' ? 'sun' : 'moon') +
        '</button>' +
        '<button type="button" class="cg-avatar-btn" id="cg-profile-btn" aria-label="Account & role switcher">' +
          '<span class="cg-avatar">' + U.esc(U.initials(persona.name)) + '</span>' +
          '<span class="cg-avatar-meta"><span class="cg-avatar-name">' + U.esc(persona.name) + '</span><span class="cg-avatar-role">' + U.esc(st.activePersona.toUpperCase()) + '</span></span>' +
        '</button>' +
      '</header>'
    );

    host.querySelector('#cg-drawer-open').addEventListener('click', function () {
      document.getElementById('cg-shell').classList.add('is-drawer-open');
    });
    host.querySelector('#cg-campus-select').addEventListener('change', function (ev) {
      S.setCampus(ev.target.value);
      U.toast('Switched campus to ' + S.getCampus().name + ' (' + (S.getCampus().type === 'higher_ed' ? 'Higher-Ed' : 'K-12') + ')');
    });
    host.querySelectorAll('[data-top-persona]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        S.setPersona(btn.getAttribute('data-top-persona'));
        U.toast('Role switched to ' + btn.textContent.trim());
      });
    });
    host.querySelector('#cg-theme-btn').addEventListener('click', toggleTheme);
    host.querySelector('#cg-search-btn').addEventListener('click', openSearchModal);
    host.querySelector('#cg-recent-btn').addEventListener('click', function (ev) {
      ev.stopPropagation();
      toggleRecentPopover();
    });
    host.querySelector('#cg-notif-btn').addEventListener('click', function (ev) {
      ev.stopPropagation();
      toggleNotifPopover();
    });
    host.querySelector('#cg-profile-btn').addEventListener('click', function (ev) {
      ev.stopPropagation();
      toggleProfilePopover();
    });
  }

  function renderBottomNav(route) {
    var host = document.getElementById('cg-bottom-nav-host');
    if (!host) return;
    var items = [
      { route: 'dashboard', label: 'Home', icon: 'grid' },
      { route: 'attendance', label: 'Attend.', icon: 'checkSquare' },
      { route: 'finance', label: 'Fees', icon: 'wallet' },
      { route: 'canteen', label: 'Canteen', icon: 'utensils' },
      { route: 'schema', label: 'Schema', icon: 'database' },
    ];
    host.innerHTML = '<nav class="cg-bottom-nav" aria-label="Quick navigation">' + items.map(function (it) {
      return '<a class="cg-bottom-item' + (it.route === route ? ' is-active' : '') + '" href="#/' + it.route + '">' + U.icon(it.icon) + '<span>' + it.label + '</span></a>';
    }).join('') + '</nav>';
  }

  function toggleRecentPopover() {
    var p = document.getElementById('cg-popover-host');
    if (p.innerHTML && p.getAttribute('data-kind') === 'recent') { closePopovers(); return; }
    var recents = S.getState().recentRoutes || [];
    p.setAttribute('data-kind', 'recent');
    p.innerHTML = (
      '<div class="cg-popover">' +
        '<div style="font-weight:700;font-size:13px;margin-bottom:8px">Recent Visits</div>' +
        '<div class="row-list">' + recents.map(function (r) {
          var key = r.replace(/^#\//, '');
          return '<a class="row-item" href="' + U.esc(r) + '" style="text-decoration:none;color:inherit"><span class="row-item-title">' + U.esc(ROUTE_TITLES[key] || key) + '</span><span class="mono muted" style="font-size:11.5px">' + U.esc(r) + '</span></a>';
        }).join('') + '</div>' +
      '</div>'
    );
    p.querySelectorAll('a').forEach(function (a) { a.addEventListener('click', closePopovers); });
  }

  function toggleNotifPopover() {
    var p = document.getElementById('cg-popover-host');
    if (p.innerHTML && p.getAttribute('data-kind') === 'notif') { closePopovers(); return; }
    var list = S.byCampus(S.getState().notifications);
    p.setAttribute('data-kind', 'notif');
    p.innerHTML = (
      '<div class="cg-popover">' +
        '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px"><strong style="font-size:13px">Notifications</strong><button class="cg-btn-link" id="mark-all-read">Mark all read</button></div>' +
        '<div class="row-list">' + (list.length ? list.map(function (n) {
          return '<a class="row-item" href="' + U.esc(n.route) + '" style="text-decoration:none;color:inherit"><div class="row-item-main"><div class="row-item-title">' + U.esc(n.title) + '</div><div class="row-item-sub">' + U.esc(n.body) + ' · ' + U.esc(n.time) + '</div></div>' + (n.read ? '' : '<span class="status-dot tone-danger"></span>') + '</a>';
        }).join('') : '<p class="muted">No notifications for this campus.</p>') + '</div>' +
      '</div>'
    );
    var markBtn = p.querySelector('#mark-all-read');
    if (markBtn) markBtn.addEventListener('click', function () { S.markAllNotificationsRead(); closePopovers(); U.toast('All notifications marked read.'); });
    p.querySelectorAll('a').forEach(function (a) { a.addEventListener('click', closePopovers); });
  }

  function toggleProfilePopover() {
    var p = document.getElementById('cg-popover-host');
    if (p.innerHTML && p.getAttribute('data-kind') === 'profile') { closePopovers(); return; }
    var st = S.getState();
    var persona = S.getCurrentPersona();
    var roles = ['staff', 'teacher', 'parent', 'student'];
    p.setAttribute('data-kind', 'profile');
    p.innerHTML = (
      '<div class="cg-popover">' +
        '<div style="margin-bottom:10px"><div style="font-weight:700">' + U.esc(persona.name) + '</div><div class="muted" style="font-size:12px">' + U.esc(persona.email) + '</div><div class="muted" style="font-size:11.5px;margin-top:2px">' + U.esc(persona.title) + '</div></div>' +
        '<div style="border-top:1px solid var(--border-subtle);padding-top:10px"><div style="font-size:11px;font-weight:600;color:var(--ink-muted);text-transform:uppercase;margin-bottom:6px">Switch Persona</div>' +
          '<div class="stack-sm">' + roles.map(function (r) {
            return '<button type="button" class="cg-btn cg-btn-sm' + (st.activePersona === r ? ' cg-btn-primary' : '') + '" data-pop-role="' + r + '" style="justify-content:flex-start;text-transform:capitalize">' + r + ' Dashboard</button>';
          }).join('') + '</div>' +
        '</div>' +
      '</div>'
    );
    p.querySelectorAll('[data-pop-role]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        S.setPersona(btn.getAttribute('data-pop-role'));
        closePopovers();
        window.location.hash = '#/dashboard';
      });
    });
  }

  function openSearchModal() {
    U.openModal('Search Students, Modules & Schema Tables', (
      '<input class="cg-input" id="global-search-input" placeholder="Type student name, invoice, table, or module..." autofocus style="margin-bottom:12px"/>' +
      '<div id="global-search-results" class="row-list"></div>'
    ), function (m) {
      var input = m.querySelector('#global-search-input');
      var resEl = m.querySelector('#global-search-results');
      function update() {
        var q = String(input.value || '').trim().toLowerCase();
        var items = [];
        S.byCampus(S.getState().students).forEach(function (s) {
          if (!q || s.name.toLowerCase().indexOf(q) !== -1 || s.admissionNo.toLowerCase().indexOf(q) !== -1) {
            items.push({ title: s.name, sub: 'Student · ' + s.admissionNo + ' · ' + s.section, route: '#/students' });
          }
        });
        Object.keys(ROUTE_TITLES).forEach(function (r) {
          if (!q || ROUTE_TITLES[r].toLowerCase().indexOf(q) !== -1 || r.indexOf(q) !== -1) {
            items.push({ title: ROUTE_TITLES[r], sub: 'Module · #/' + r, route: '#/' + r });
          }
        });
        Cat.searchSchemas(q).slice(0, 6).forEach(function (sc) {
          items.push({ title: sc.name + ' (' + sc.tables.length + ' tables)', sub: sc.title, route: '#/schema' });
        });
        resEl.innerHTML = items.slice(0, 10).map(function (it) {
          return '<a class="row-item" href="' + U.esc(it.route) + '" style="text-decoration:none;color:inherit"><div class="row-item-main"><div class="row-item-title">' + U.esc(it.title) + '</div><div class="row-item-sub">' + U.esc(it.sub) + '</div></div><span class="muted">→</span></a>';
        }).join('') || '<p class="muted">No results found.</p>';
        resEl.querySelectorAll('a').forEach(function (a) { a.addEventListener('click', U.closeModal); });
      }
      input.addEventListener('input', update);
      update();
    });
  }

  function renderMain(route, keepFocus) {
    var main = document.getElementById('cg-main');
    if (!main) return;
    var activeId = keepFocus && document.activeElement ? document.activeElement.id : null;
    var activeSel = keepFocus && document.activeElement && document.activeElement.getAttribute ? document.activeElement.getAttribute('data-acq-search') : null;
    var caret = keepFocus && document.activeElement && typeof document.activeElement.selectionStart === 'number' ? document.activeElement.selectionStart : null;

    var mod = window.SchoolViewsDashboards;
    if (route === 'dashboard') {
      mod = window.SchoolViewsDashboards;
      main.innerHTML = mod.render();
      mod.bind(main, function (kf) { renderMain(route, kf); });
    } else if (['students', 'admissions', 'academic', 'timetable', 'attendance', 'exams', 'lms'].indexOf(route) !== -1) {
      mod = window.SchoolViewsAcademics;
      main.innerHTML = mod.render(route);
      mod.bind(main, function (kf) { renderMain(route, kf); });
    } else if (['finance', 'canteen', 'library', 'transport', 'hostel', 'inventory'].indexOf(route) !== -1) {
      mod = window.SchoolViewsOperations;
      main.innerHTML = mod.render(route);
      mod.bind(main, function (kf) { renderMain(route, kf); });
    } else if (route === 'flutter') {
      mod = window.SchoolViewsFlutter;
      main.innerHTML = mod.render();
      mod.bind(main, function (kf) { renderMain(route, kf); });
    } else if (route === 'schema') {
      mod = window.SchoolViewsSchema;
      main.innerHTML = mod.render();
      mod.bind(main, function (kf) { renderMain(route, kf); });
    } else {
      mod = window.SchoolViewsCampus;
      main.innerHTML = mod.render(route);
      mod.bind(main, function (kf) { renderMain(route, kf); });
    }

    main.querySelectorAll('[data-view-toggle]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        U.setViewMode(btn.getAttribute('data-view-toggle'), btn.getAttribute('data-mode'));
        renderMain(route, false);
      });
    });

    if (keepFocus && activeId) {
      var el = document.getElementById(activeId);
      if (el) { el.focus(); if (caret !== null) try { el.setSelectionRange(caret, caret); } catch (e) {} }
    } else if (keepFocus && activeSel !== null) {
      var el2 = main.querySelector('[data-acq-search]');
      if (el2) { el2.focus(); if (caret !== null) try { el2.setSelectionRange(caret, caret); } catch (e) {} }
    }
  }

  function renderShell() {
    var route = currentRoute();
    S.pushRecentRoute('#/' + route);
    renderSidebar(route);
    renderTopbar();
    renderMain(route, false);
    renderBottomNav(route);
  }

  document.addEventListener('DOMContentLoaded', function () {
    document.getElementById('cg-sidebar-scrim').addEventListener('click', closeDrawer);
    document.addEventListener('click', function (ev) {
      var p = document.getElementById('cg-popover-host');
      if (p && p.innerHTML && !p.contains(ev.target)) closePopovers();
    });
    document.addEventListener('keydown', function (ev) {
      if ((ev.metaKey || ev.ctrlKey) && ev.key.toLowerCase() === 'k') {
        ev.preventDefault();
        openSearchModal();
      } else if (ev.key === 'Escape') {
        U.closeModal();
        closePopovers();
        closeDrawer();
      }
    });
    window.addEventListener('hashchange', function () {
      closePopovers();
      renderShell();
      window.scrollTo(0, 0);
    });
    S.subscribe(function () {
      renderShell();
    });
    renderShell();
  });
})();
