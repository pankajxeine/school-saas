/* Interactive Flutter Multi-Channel Studio & ZIP Exporter (#/flutter) */
(function (root) {
  'use strict';

  var U = root.SchoolUI;
  var Proj = root.CampusGridFlutterFiles;
  var activeGroup = 'All';
  var selectedPath = 'lib/main.dart';
  var searchQuery = '';

  function copyText(text, label) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        U.toast((label || 'Copied') + ' to clipboard.');
      }).catch(function () {
        U.toast('Select text to copy manually.');
      });
    } else {
      U.toast('Clipboard unavailable in this context.');
    }
  }

  function render() {
    var groups = ['All'].concat(Proj.getGroups());
    var q = String(searchQuery || '').trim().toLowerCase();
    var filteredFiles = Proj.FILES.filter(function (f) {
      if (activeGroup !== 'All' && f.group !== activeGroup) return false;
      if (!q) return true;
      return f.path.toLowerCase().indexOf(q) !== -1 || f.summary.toLowerCase().indexOf(q) !== -1;
    });

    if (!filteredFiles.some(function (f) { return f.path === selectedPath; }) && filteredFiles[0]) {
      selectedPath = filteredFiles[0].path;
    }
    var activeFile = Proj.getFile(selectedPath);

    var channelsHtml = '<div class="grid-2" style="margin-bottom:16px">' + Proj.PLATFORMS.map(function (p) {
      return (
        '<article class="cg-card cg-card-tight" style="min-width:0">' +
          '<div class="cg-card-head" style="margin-bottom:8px;min-width:0">' +
            '<div style="min-width:0;flex:1 1 auto"><h3 class="cg-card-title">' + U.esc(p.label) + '</h3><div class="mono muted" style="font-size:11.5px;overflow-wrap:anywhere">' + U.esc(p.entry) + '</div></div>' +
            U.statusText('active', 'Ready') +
          '</div>' +
          '<div style="display:flex;flex-direction:column;gap:6px;min-width:0">' +
            '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;background:var(--bg-surface-alt);padding:6px 9px;border-radius:5px;min-width:0">' +
              '<code class="mono" style="font-size:11.5px;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + U.esc(p.runCmd) + '</code>' +
              '<button type="button" class="cg-btn-link" style="flex:0 0 auto" data-copy-cmd="' + U.esc(p.runCmd) + '">Copy</button>' +
            '</div>' +
            '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;background:var(--bg-surface-alt);padding:6px 9px;border-radius:5px;min-width:0">' +
              '<code class="mono" style="font-size:11.5px;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + U.esc(p.buildCmd) + '</code>' +
              '<button type="button" class="cg-btn-link" style="flex:0 0 auto" data-copy-cmd="' + U.esc(p.buildCmd) + '">Build</button>' +
            '</div>' +
          '</div>' +
        '</article>'
      );
    }).join('') + '</div>';

    var groupTabs = groups.map(function (g) {
      return '<button type="button" class="seg-btn' + (activeGroup === g ? ' is-active' : '') + '" data-flt-group="' + U.esc(g) + '">' + U.esc(g) + '</button>';
    }).join('');

    var fileListHtml = filteredFiles.map(function (f) {
      var active = f.path === activeFile.path;
      return (
        '<button type="button" class="cg-nav-item' + (active ? ' is-active' : '') + '" data-flt-file="' + U.esc(f.path) + '" style="flex-direction:column;align-items:flex-start;gap:1px;padding:7px 9px">' +
          '<span class="mono" style="font-size:11.5px;font-weight:' + (active ? '600' : '500') + ';word-break:break-all">' + U.esc(f.path) + '</span>' +
          '<span class="muted" style="font-size:10.5px">' + U.esc(f.group) + ' · ' + U.esc(f.lang) + '</span>' +
        '</button>'
      );
    }).join('');

    var screenCount = Proj.FILES.filter(function (f) { return f.path.indexOf('lib/screens/') === 0; }).length;

    return (
      U.pageHeader({
        eyebrow: 'Cross-Platform Export<span class="meta-sep">·</span>Flutter 3.24+ · Dart 3 · Material 3',
        title: 'Flutter Multi-Channel Project Studio',
        sub: 'Download and inspect the complete campusgrid_flutter project targeting Web (PWA), Android, iOS, and Windows Desktop with all 20 School SaaS modules wired to the 26-schema domain model.',
        actions: '<button type="button" class="cg-btn cg-btn-primary" id="btn-download-flutter-zip">Download ZIP (' + Proj.FILES.length + ' files)</button>',
      }) +
      U.kpiStrip([
        { label: 'Total Project Files', value: String(Proj.FILES.length), delta: 'Synced on disk & ZIP' },
        { label: 'School SaaS Screens', value: String(screenCount), delta: 'All requested modules included' },
        { label: 'Target Channels', value: '4 + Native', delta: 'Web · Android · iOS · Windows' },
        { label: 'Domain Rules Tests', value: '4 Dart', delta: 'test/school_rules_test.dart' },
      ]) +
      channelsHtml +
      '<div class="toolbar">' +
        '<div class="toolbar-left"><input class="cg-input toolbar-search" id="flt-search" placeholder="Search Dart or runner file..." value="' + U.esc(searchQuery) + '"/></div>' +
        '<div class="seg-toggle" style="flex-wrap:wrap">' + groupTabs + '</div>' +
      '</div>' +
      '<div class="flt-studio-grid">' +
        '<section class="cg-card cg-card-tight" style="max-height:560px;overflow-y:auto;min-width:0">' +
          '<div class="cg-card-head" style="margin-bottom:8px"><h2 class="cg-card-title">Project Files</h2><span class="mono muted" style="font-size:11px">' + filteredFiles.length + '</span></div>' +
          '<div style="display:flex;flex-direction:column;gap:2px">' + (fileListHtml || '<p class="muted">No files match filter.</p>') + '</div>' +
        '</section>' +
        '<section class="cg-card cg-card-tight" style="min-width:0">' +
          '<div class="cg-card-head" style="margin-bottom:10px">' +
            '<div style="min-width:0"><div class="mono" style="font-weight:600;font-size:13px;word-break:break-all">' + U.esc(activeFile.path) + '</div><div class="muted" style="font-size:12px">' + U.esc(activeFile.summary) + '</div></div>' +
            '<button type="button" class="cg-btn cg-btn-sm" id="btn-copy-active-file">Copy Code</button>' +
          '</div>' +
          '<pre class="mono" style="margin:0;padding:12px;background:var(--bg-surface-alt);border:1px solid var(--border);border-radius:6px;font-size:11.5px;line-height:1.5;max-height:480px;overflow:auto;white-space:pre">' + U.esc(activeFile.content) + '</pre>' +
        '</section>' +
      '</div>'
    );
  }

  function bind(container, rerender) {
    var dlBtn = container.querySelector('#btn-download-flutter-zip');
    if (dlBtn) {
      dlBtn.addEventListener('click', function () {
        if (root.ZipExport && root.ZipExport.downloadZip) {
          root.ZipExport.downloadZip('campusgrid_flutter.zip', Proj.FILES, { rootFolder: Proj.PROJECT_NAME });
          U.toast('Downloaded campusgrid_flutter.zip (' + Proj.FILES.length + ' files).');
        } else {
          U.toast('ZIP exporter unavailable.', 'danger');
        }
      });
    }
    container.querySelectorAll('[data-copy-cmd]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        copyText(btn.getAttribute('data-copy-cmd'), 'Command');
      });
    });
    var copyBtn = container.querySelector('#btn-copy-active-file');
    if (copyBtn) {
      copyBtn.addEventListener('click', function () {
        var f = Proj.getFile(selectedPath);
        copyText(f.content, f.path);
      });
    }
    container.querySelectorAll('[data-flt-group]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        activeGroup = btn.getAttribute('data-flt-group');
        rerender(false);
      });
    });
    container.querySelectorAll('[data-flt-file]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        selectedPath = btn.getAttribute('data-flt-file');
        rerender(false);
      });
    });
    var srch = container.querySelector('#flt-search');
    if (srch) {
      srch.addEventListener('input', function () {
        searchQuery = srch.value;
        rerender(true);
      });
    }
  }

  root.SchoolViewsFlutter = { render: render, bind: bind };
})(window);
