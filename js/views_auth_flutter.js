/* Keyline Auth — Cross-platform Flutter Studio view with live code browser & ZIP download. */
(function (root) {
  'use strict';

  var selectedPath = 'lib/main.dart';

  function renderFlutterStudio() {
    var ui = root.AuthUI;
    var pkg = root.AuthServerFlutterFiles;
    if (!pkg) return '<div class="ka-empty">Flutter manifest not loaded.</div>';
    var active = pkg.getFile(selectedPath) || pkg.FILES[0];

    return (
      '<div class="ka-page-head">' +
        '<div>' +
          '<h1 class="ka-page-title">Flutter Multi-Channel Project</h1>' +
          '<p class="ka-page-sub">Download <span class="mono">auth_server_flutter.zip</span> (' + pkg.FILES.length + ' files) targeting Web, Android, iOS, and Windows with Flutter 3.27+ (<span class="mono">CardThemeData</span>) and <span class="mono">auth_schema</span> v4 models.</p>' +
        '</div>' +
        '<div class="ka-page-actions">' +
          '<button type="button" class="ka-btn ka-btn-primary" id="flt-download-zip">Download auth_server_flutter.zip</button>' +
        '</div>' +
      '</div>' +

      '<div class="ka-grid-2">' +
        pkg.PLATFORMS.map(function (p) {
          return '<section class="ka-surface">' +
            '<div class="ka-surface-body" style="display:flex;flex-direction:column;gap:6px;">' +
              '<div class="ka-cell-primary">' + ui.esc(p.label) + '</div>' +
              '<div class="ka-meta-line mono">' + ui.esc(p.runCmd) + '</div>' +
              '<div class="ka-meta-line mono muted">' + ui.esc(p.buildCmd) + '</div>' +
              '<div class="ka-meta-line text-xs muted">Entry: <span class="mono">' + ui.esc(p.entry) + '</span></div>' +
            '</div>' +
          '</section>';
        }).join('') +
      '</div>' +

      '<div class="ka-grid-studio">' +
        '<section class="ka-surface">' +
          '<div class="ka-surface-head"><h2 class="ka-surface-title">Project Files (' + pkg.FILES.length + ')</h2></div>' +
          '<div class="ka-surface-body" style="padding:10px;">' +
            '<div class="ka-file-list">' +
              pkg.FILES.map(function (f) {
                return '<button type="button" class="ka-file-btn' + (f.path === active.path ? ' is-active' : '') + '" data-flt-file="' + ui.esc(f.path) + '" title="' + ui.esc(f.path) + '">' + ui.esc(f.path) + '</button>';
              }).join('') +
            '</div>' +
          '</div>' +
        '</section>' +

        '<section class="ka-surface">' +
          '<div class="ka-surface-head">' +
            '<div><h2 class="ka-surface-title mono" style="font-size:13.5px;">' + ui.esc(active.path) + '</h2><div class="ka-cell-sub">' + ui.esc(active.summary) + '</div></div>' +
            '<button type="button" class="ka-btn ka-btn-sm" id="flt-copy-file">Copy Code</button>' +
          '</div>' +
          '<div class="ka-surface-body">' +
            '<pre class="ka-code">' + ui.esc(active.content) + '</pre>' +
          '</div>' +
        '</section>' +
      '</div>'
    );
  }

  function bindFlutterEvents(container, rerender) {
    var ui = root.AuthUI;
    var pkg = root.AuthServerFlutterFiles;
    if (!pkg) return;

    container.querySelectorAll('[data-flt-file]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        selectedPath = btn.getAttribute('data-flt-file');
        rerender();
      });
    });

    var copyBtn = container.querySelector('#flt-copy-file');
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

    var dlBtn = container.querySelector('#flt-download-zip');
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

  root.AuthViewsFlutter = {
    renderFlutterStudio: renderFlutterStudio,
    bind: bindFlutterEvents,
  };
})(typeof window !== 'undefined' ? window : globalThis);
