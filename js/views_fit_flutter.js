/* Auric Athletics — Cross-platform Flutter Studio view & ZIP exporter. */
(function (root) {
  'use strict';

  var selectedPath = 'lib/main.dart';

  function renderFlutter() {
    var ui = root.FitUI;
    var pkg = root.AuricFlutterFiles;
    if (!pkg) return '<div class="aa-empty">Flutter project manifest not loaded.</div>';
    var active = pkg.getFile(selectedPath) || pkg.FILES[0];

    return (
      '<div class="aa-page-head">' +
        '<div>' +
          '<h1 class="aa-page-title">Flutter Multi-Channel Project</h1>' +
          '<p class="aa-page-sub">Download <span class="mono">auric_fitness_flutter.zip</span> (' + pkg.FILES.length + ' files) targeting Web, Android (native), iOS, and Windows in the obsidian black &amp; champagne gold theme.</p>' +
        '</div>' +
        '<div class="aa-page-actions">' +
          '<button type="button" class="aa-btn aa-btn-gold" id="af-download-zip">Download auric_fitness_flutter.zip</button>' +
        '</div>' +
      '</div>' +

      '<div class="aa-grid-2">' +
        pkg.PLATFORMS.map(function (p) {
          return '<section class="aa-surface">' +
            '<div class="aa-surface-body" style="display:flex;flex-direction:column;gap:6px;">' +
              '<div class="aa-cell-primary gold-text">' + ui.esc(p.label) + '</div>' +
              '<div class="aa-meta-line mono">' + ui.esc(p.runCmd) + '</div>' +
              '<div class="aa-meta-line mono muted">' + ui.esc(p.buildCmd) + '</div>' +
              '<div class="aa-meta-line text-xs muted">Entry: <span class="mono">' + ui.esc(p.entry) + '</span></div>' +
            '</div>' +
          '</section>';
        }).join('') +
      '</div>' +

      '<div class="aa-grid-studio">' +
        '<section class="aa-surface">' +
          '<div class="aa-surface-head"><h2 class="aa-surface-title">Project Files (' + pkg.FILES.length + ')</h2></div>' +
          '<div class="aa-surface-body" style="padding:10px;">' +
            '<div class="aa-file-list">' +
              pkg.FILES.map(function (f) {
                return '<button type="button" class="aa-file-btn' + (f.path === active.path ? ' is-active' : '') + '" data-af-file="' + ui.esc(f.path) + '" title="' + ui.esc(f.path) + '">' + ui.esc(f.path) + '</button>';
              }).join('') +
            '</div>' +
          '</div>' +
        '</section>' +

        '<section class="aa-surface">' +
          '<div class="aa-surface-head">' +
            '<div><h2 class="aa-surface-title mono" style="font-size:14px;">' + ui.esc(active.path) + '</h2><div class="aa-cell-sub">' + ui.esc(active.summary) + '</div></div>' +
            '<button type="button" class="aa-btn aa-btn-sm" id="af-copy-file">Copy Code</button>' +
          '</div>' +
          '<div class="aa-surface-body">' +
            '<pre class="aa-code">' + ui.esc(active.content) + '</pre>' +
          '</div>' +
        '</section>' +
      '</div>'
    );
  }

  function bindFlutterEvents(container, rerender) {
    var ui = root.FitUI;
    var pkg = root.AuricFlutterFiles;
    if (!pkg) return;

    container.querySelectorAll('[data-af-file]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        selectedPath = btn.getAttribute('data-af-file');
        rerender();
      });
    });

    var copyBtn = container.querySelector('#af-copy-file');
    if (copyBtn) {
      copyBtn.addEventListener('click', function () {
        var f = pkg.getFile(selectedPath);
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(f.content).then(function () {
            ui.toast('Copied ' + f.path);
          }).catch(function () {
            ui.toast('Select code manually to copy.', true);
          });
        } else {
          ui.toast('Copied ' + f.path);
        }
      });
    }

    var dlBtn = container.querySelector('#af-download-zip');
    if (dlBtn) {
      dlBtn.addEventListener('click', function () {
        if (!root.ZipExport) {
          ui.toast('ZIP exporter unavailable.', true);
          return;
        }
        var bytes = root.ZipExport.buildZipBytes(pkg.FILES, { rootFolder: pkg.PROJECT_NAME });
        var blob = new Blob([bytes], { type: 'application/zip' });
        var url = URL.createObjectURL(blob);
        var a = document.createElement('a');
        a.href = url;
        a.download = pkg.PROJECT_NAME + '.zip';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
        ui.toast('Downloaded ' + pkg.PROJECT_NAME + '.zip (' + pkg.FILES.length + ' files).');
      });
    }
  }

  root.FitViewsFlutter = {
    renderFlutter: renderFlutter,
    bind: bindFlutterEvents,
  };
})(typeof window !== 'undefined' ? window : globalThis);
