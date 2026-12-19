/* ==========================================================================
   Flutter Cross-Platform Project Explorer & ZIP Exporter (#/flutter)
   Targets: Web · Android · iOS · Windows (37 files, single source of truth)
   ========================================================================== */

(function (global) {
  'use strict';

  var viewState = {
    platform: 'web',
    selectedPath: 'lib/widgets/adaptive_shell.dart',
    filter: ''
  };

  function copyText(text, UI, okMsg) {
    if (UI && typeof UI.copyText === 'function') {
      UI.copyText(text, okMsg || 'Copied to clipboard');
      return;
    }
    if (global.navigator && global.navigator.clipboard && global.navigator.clipboard.writeText) {
      global.navigator.clipboard.writeText(text).then(function () {
        UI.toast(okMsg || 'Copied to clipboard', 'chartreuse');
      }).catch(function () {
        UI.toast('Copy failed — select code manually', 'terracotta');
      });
    } else {
      UI.toast('Clipboard unavailable in this browser context', 'terracotta');
    }
  }

  function renderDevicePreview(plat, UI) {
    if (plat.id === 'android' || plat.id === 'ios') {
      var isIos = plat.id === 'ios';
      return (
        '<div class="fp-device-stage">' +
          '<div class="fp-phone' + (isIos ? ' fp-phone--ios' : ' fp-phone--android') + '">' +
            '<div class="fp-phone__top">' +
              (isIos ? '<span class="fp-island"></span>' : '<span class="fp-punch"></span>') +
            '</div>' +
            '<div class="fp-phone__appbar">' +
              '<span>' + UI.icon('menu', 13) + '</span>' +
              '<strong>Overview</strong>' +
              '<span>' + UI.icon('moon', 12) + '</span>' +
            '</div>' +
            '<div class="fp-phone__body">' +
              '<div class="fp-mini-card fp-mini-card--accent"><span>Workspace Alpha</span><strong>$18,400/mo</strong></div>' +
              '<div class="fp-mini-grid">' +
                '<div class="fp-mini-card"><span>Seats</span><strong>4/60</strong></div>' +
                '<div class="fp-mini-card"><span>SLA</span><strong>99.98%</strong></div>' +
              '</div>' +
              '<div class="fp-mini-bar"><span style="width:84%;"></span></div>' +
            '</div>' +
            '<div class="fp-phone__nav">' +
              '<span class="is-active">Overview</span>' +
              '<span>Stats</span>' +
              '<span>Orgs</span>' +
              '<span>Flags</span>' +
              '<span>Setup</span>' +
            '</div>' +
            (isIos ? '<div class="fp-home-indicator"></div>' : '') +
          '</div>' +
        '</div>'
      );
    }

    var isWin = plat.id === 'windows';
    return (
      '<div class="fp-device-stage">' +
        '<div class="fp-desktop' + (isWin ? ' fp-desktop--win' : ' fp-desktop--web') + '">' +
          '<div class="fp-desktop__chrome">' +
            (isWin
              ? '<span class="fp-win-title">SaaS Admin &amp; Workspace</span><span class="fp-win-btns">— &nbsp; □ &nbsp; ×</span>'
              : '<span class="fp-web-dots"><i></i><i></i><i></i></span><span class="fp-web-url">app.workspace.example/#/overview</span>') +
          '</div>' +
          '<div class="fp-desktop__body">' +
            '<div class="fp-desktop__rail">' +
              '<div class="fp-rail-item is-active">Overview</div>' +
              '<div class="fp-rail-item">Analytics</div>' +
              '<div class="fp-rail-item">Orgs</div>' +
              '<div class="fp-rail-item">Billing</div>' +
              '<div class="fp-rail-item">Flags</div>' +
              '<div class="fp-rail-item">RBAC</div>' +
            '</div>' +
            '<div class="fp-desktop__content">' +
              '<div class="fp-mini-card fp-mini-card--accent"><span>Workspace Alpha · ' + (isWin ? 'Ctrl+K' : 'go_router') + '</span><strong>Operations &amp; Quota Health</strong></div>' +
              '<div class="fp-mini-grid fp-mini-grid--3">' +
                '<div class="fp-mini-card"><span>MRR</span><strong>$18.4K</strong></div>' +
                '<div class="fp-mini-card"><span>SLA</span><strong>99.98%</strong></div>' +
                '<div class="fp-mini-card"><span>Flags</span><strong>4 / 6</strong></div>' +
              '</div>' +
              '<div class="fp-mini-bars">' +
                '<i style="height:40%"></i><i style="height:64%"></i><i style="height:52%"></i><i style="height:78%"></i><i style="height:95%" class="is-peak"></i><i style="height:72%"></i>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>'
    );
  }

  function renderCodeWithLines(content) {
    var lines = String(content || '').split('\n');
    return lines.map(function (line, idx) {
      return (
        '<div class="fp-code-line">' +
          '<span class="fp-code-ln">' + (idx + 1) + '</span>' +
          '<span class="fp-code-tx">' + global.LoamUI.esc(line || ' ') + '</span>' +
        '</div>'
      );
    }).join('');
  }

  function renderFlutterProject(container) {
    var UI = global.LoamUI;
    var PF = global.FlutterProjectFiles;
    if (!PF) {
      container.innerHTML = '<section class="surface surface-paper"><h1 class="title-lg">Flutter project manifest missing</h1></section>';
      return;
    }

    var activePlat = PF.PLATFORMS.find(function (p) { return p.id === viewState.platform; }) || PF.PLATFORMS[0];
    var q = viewState.filter.trim().toLowerCase();
    var filtered = PF.FILES.filter(function (f) {
      if (!q) return true;
      return f.path.toLowerCase().indexOf(q) !== -1 || f.summary.toLowerCase().indexOf(q) !== -1;
    });
    var activeFile = PF.getFile(viewState.selectedPath);
    if (filtered.length && !filtered.some(function (f) { return f.path === activeFile.path; })) {
      activeFile = filtered[0];
      viewState.selectedPath = activeFile.path;
    }

    var groups = [];
    var seen = {};
    filtered.forEach(function (f) {
      if (!seen[f.group]) {
        seen[f.group] = [];
        groups.push(f.group);
      }
      seen[f.group].push(f);
    });

    var treeHtml = groups.length
      ? groups.map(function (g) {
          return (
            '<div class="fp-tree-group">' +
              '<div class="fp-tree-group__label">' + UI.esc(g) + '</div>' +
              seen[g].map(function (f) {
                var shortName = f.path.split('/').pop();
                var isAct = f.path === activeFile.path;
                return (
                  '<button type="button" class="fp-tree-item' + (isAct ? ' is-active' : '') + '" data-fp-file="' + UI.esc(f.path) + '" title="' + UI.esc(f.path) + '">' +
                    '<span class="fp-tree-item__name">' + UI.esc(shortName) + '</span>' +
                  '</button>'
                );
              }).join('') +
            '</div>'
          );
        }).join('')
      : '<div class="body-sm" style="padding:12px;">No files match "' + UI.esc(viewState.filter) + '".</div>';

    var dartCount = PF.FILES.filter(function (f) { return f.path.endsWith('.dart'); }).length;

    container.innerHTML =
      '<div class="view-stack">' +
        /* Hero Card */
        '<section class="surface surface-moss">' +
          '<div class="row-between" style="align-items:flex-end;">' +
            '<div class="stack-sm">' +
              '<h1 class="display-h1">Flutter Cross-Platform Project</h1>' +
              '<p class="body-muted measure">Complete Material 3 project (<strong>' + PF.FILES.length + ' files</strong>, ' + dartCount + ' Dart modules) ready for <strong>Web</strong>, <strong>Android</strong>, <strong>iOS</strong>, and <strong>Windows</strong> from a single codebase.</p>' +
            '</div>' +
            '<div class="row-center" style="gap:10px;">' +
              UI.splitCta({
                label: 'Download Project (.zip)',
                variant: 'chartreuse',
                iconName: 'download',
                attrs: 'data-fp-download-zip'
              }) +
              '<button type="button" class="pill-btn" data-fp-copy-cmd="' + UI.esc(activePlat.runCmd) + '">' +
                UI.icon('copy', 14) +
                '<span>Copy Run Cmd</span>' +
              '</button>' +
            '</div>' +
          '</div>' +
        '</section>' +

        /* Target Platform Switcher & Adaptive Preview */
        '<section class="surface surface-paper stack-md" aria-label="Target platform preview">' +
          '<div class="row-between" style="align-items:center;gap:12px;">' +
            '<div class="stack-xs">' +
              '<h2 class="title-lg">Adaptive Multi-Device Architecture</h2>' +
              '<span class="body-sm">One AdaptiveShell switches automatically between NavigationDrawer, NavigationRail, and NavigationBar.</span>' +
            '</div>' +
            '<div class="segmented fp-platform-tabs" role="tablist" aria-label="Flutter target platforms">' +
              PF.PLATFORMS.map(function (p) {
                var act = p.id === activePlat.id;
                return '<button type="button" role="tab" aria-selected="' + (act ? 'true' : 'false') + '" class="segmented__tab' + (act ? ' is-active' : '') + '" data-fp-platform="' + UI.esc(p.id) + '">' + UI.esc(p.label) + '</button>';
              }).join('') +
            '</div>' +
          '</div>' +

          '<div class="fp-preview-grid">' +
            '<div class="stack-md">' +
              '<div class="fp-spec-grid">' +
                '<div class="metric-tile" style="padding:16px;">' +
                  '<span class="caps-label">Runtime Stack</span>' +
                  '<span style="font-size:15px;font-weight:700;">' + UI.esc(activePlat.badge) + '</span>' +
                '</div>' +
                '<div class="metric-tile" style="padding:16px;">' +
                  '<span class="caps-label">Breakpoint</span>' +
                  '<span class="mono" style="font-size:14px;font-weight:600;">' + UI.esc(activePlat.breakpoint) + '</span>' +
                '</div>' +
                '<div class="metric-tile" style="padding:16px;grid-column:1 / -1;">' +
                  '<span class="caps-label">Navigation Shell</span>' +
                  '<span style="font-size:14.5px;font-weight:600;">' + UI.esc(activePlat.shellMode) + '</span>' +
                '</div>' +
              '</div>' +
              '<p class="body-sm" style="margin:0;">' + UI.esc(activePlat.notes) + '</p>' +
              '<div class="stack-xs">' +
                '<div class="row-between" style="align-items:center;flex-wrap:nowrap;">' +
                  '<span class="caps-label">Run &amp; Release (' + UI.esc(activePlat.label) + ')</span>' +
                  '<button type="button" class="pill-btn pill-btn--sm" data-fp-copy-cmd="' + UI.esc(activePlat.runCmd + ' && ' + activePlat.buildCmd) + '">' + UI.icon('copy', 12) + '<span>Copy Both</span></button>' +
                '</div>' +
                '<pre class="fp-cmd-block mono">$ flutter pub get\n$ ' + UI.esc(activePlat.runCmd) + '\n$ ' + UI.esc(activePlat.buildCmd) + '</pre>' +
              '</div>' +
            '</div>' +

            renderDevicePreview(activePlat, UI) +
          '</div>' +
        '</section>' +

        /* Full Source File Explorer */
        '<section class="surface surface-paper stack-md" aria-label="Flutter source code explorer">' +
          '<div class="row-between" style="align-items:center;gap:12px;">' +
            '<div class="stack-xs">' +
              '<h2 class="title-lg">Project Source Explorer</h2>' +
              '<span class="body-sm">Browse all generated Dart, Gradle, Swift, CMake, and Web files — identical to the downloaded .zip archive.</span>' +
            '</div>' +
            '<span class="mono body-sm" style="font-weight:600;">' + PF.PROJECT_NAME + '/</span>' +
          '</div>' +

          '<div class="fp-explorer">' +
            '<aside class="fp-explorer__tree">' +
              '<input type="search" id="fp-file-search" class="pill-input" placeholder="Filter files..." aria-label="Filter Flutter project files" value="' + UI.esc(viewState.filter) + '" />' +
              '<div class="fp-tree-scroll">' + treeHtml + '</div>' +
            '</aside>' +
            '<div class="fp-explorer__viewer">' +
              '<div class="fp-viewer-head">' +
                '<div class="stack-xs" style="min-width:0;">' +
                  '<span class="mono" style="font-size:13px;font-weight:600;word-break:break-all;">' + UI.esc(activeFile.path) + '</span>' +
                  '<span class="body-sm">' + UI.esc(activeFile.summary) + '</span>' +
                '</div>' +
                '<button type="button" class="pill-btn pill-btn--sm" data-fp-copy-file>' +
                  UI.icon('copy', 12) +
                  '<span>Copy File</span>' +
                '</button>' +
              '</div>' +
              '<div class="dart-code-wrap fp-code-pane" role="region" aria-label="Source code for ' + UI.esc(activeFile.path) + '">' +
                renderCodeWithLines(activeFile.content) +
              '</div>' +
            '</div>' +
          '</div>' +
        '</section>' +
      '</div>';

    /* Bind platform switcher */
    container.querySelectorAll('[data-fp-platform]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        viewState.platform = btn.getAttribute('data-fp-platform') || 'web';
        renderFlutterProject(container);
      });
    });

    /* Bind file selection */
    container.querySelectorAll('[data-fp-file]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        viewState.selectedPath = btn.getAttribute('data-fp-file') || PF.FILES[0].path;
        renderFlutterProject(container);
      });
    });

    /* Bind search */
    var searchInput = container.querySelector('#fp-file-search');
    if (searchInput) {
      searchInput.addEventListener('input', function () {
        viewState.filter = searchInput.value;
        var pos = searchInput.selectionStart || viewState.filter.length;
        renderFlutterProject(container);
        var next = container.querySelector('#fp-file-search');
        if (next) {
          next.focus();
          try { next.setSelectionRange(pos, pos); } catch (e) {}
        }
      });
    }

    /* Bind copy commands */
    container.querySelectorAll('[data-fp-copy-cmd]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        copyText(btn.getAttribute('data-fp-copy-cmd') || '', UI, 'Command copied to clipboard');
      });
    });

    /* Bind copy active file */
    var copyFileBtn = container.querySelector('[data-fp-copy-file]');
    if (copyFileBtn) {
      copyFileBtn.addEventListener('click', function () {
        copyText(activeFile.content, UI, 'Copied ' + activeFile.path);
      });
    }

    /* Bind Download ZIP */
    var zipBtn = container.querySelector('[data-fp-download-zip]');
    if (zipBtn) {
      zipBtn.addEventListener('click', function () {
        if (global.ZipExport && typeof global.ZipExport.downloadZip === 'function') {
          global.ZipExport.downloadZip(PF.PROJECT_NAME + '.zip', PF.FILES, { rootFolder: PF.PROJECT_NAME });
          UI.toast('Downloaded ' + PF.PROJECT_NAME + '.zip (' + PF.FILES.length + ' files)', 'chartreuse');
        } else {
          UI.toast('ZIP exporter unavailable', 'terracotta');
        }
      });
    }
  }

  global.LOAM_VIEWS = global.LOAM_VIEWS || {};
  global.LOAM_VIEWS.flutter = renderFlutterProject;
})(typeof window !== 'undefined' ? window : globalThis);
