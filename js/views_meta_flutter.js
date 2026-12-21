/* MetaStudio — Cross-platform Flutter Studio view & ZIP exporter. */
(function (root) {
  'use strict';

  var selectedPath = 'lib/main.dart';

  function renderFlutterView(container, rerender) {
    var w = root.MetaWidgets;
    var pkg = root.MetaStudioFlutterFiles;
    if (!pkg) {
      container.innerHTML = '<div class="ms-empty">Flutter project manifest not loaded.</div>';
      return;
    }
    var active = pkg.getFile(selectedPath) || pkg.FILES[0];

    container.innerHTML =
      '<div class="ms-page-head">' +
        '<div>' +
          '<h1 class="ms-page-title">Flutter Multi-Platform Project</h1>' +
          '<p class="ms-page-sub">Download <span class="mono">metastudio_flutter.zip</span> (' + pkg.FILES.length + ' files) targeting Web, Android (native), iOS, and Windows Desktop with bundled JSON schemas and Flutter 3.27+ Material 3 code.</p>' +
        '</div>' +
        '<div class="ms-page-actions">' +
          '<button type="button" class="ms-btn ms-btn-primary" id="mf-download-zip">' + w.icon('download') + 'Download metastudio_flutter.zip</button>' +
        '</div>' +
      '</div>' +

      '<div class="ms-grid-2">' +
        pkg.PLATFORMS.map(function (p) {
          return '<section class="ms-surface" style="min-width:0;">' +
            '<div class="ms-surface-body" style="display:flex;flex-direction:column;gap:5px;min-width:0;">' +
              '<div class="ms-cell-primary text-accent">' + w.esc(p.label) + '</div>' +
              '<div class="mono text-xs" style="overflow-wrap:anywhere;">' + w.esc(p.runCmd) + '</div>' +
              '<div class="mono text-xs muted" style="overflow-wrap:anywhere;">' + w.esc(p.buildCmd) + '</div>' +
              '<div class="text-xs muted" style="overflow-wrap:anywhere;">Entry: <span class="mono">' + w.esc(p.entry) + '</span></div>' +
            '</div>' +
          '</section>';
        }).join('') +
      '</div>' +

      '<div class="ms-editor-split">' +
        '<section class="ms-surface" style="min-width:0;">' +
          '<div class="ms-surface-head"><h2 class="ms-surface-title">Project Files (' + pkg.FILES.length + ')</h2></div>' +
          '<div class="ms-field-list">' +
            pkg.FILES.map(function (f) {
              return '<button type="button" class="ms-field-btn' + (f.path === active.path ? ' is-active' : '') + '" data-mf-file="' + w.esc(f.path) + '" title="' + w.esc(f.path) + '">' +
                '<span class="ms-field-btn-name mono">' + w.esc(f.path) + '</span>' +
              '</button>';
            }).join('') +
          '</div>' +
        '</section>' +

        '<section class="ms-surface" style="min-width:0;">' +
          '<div class="ms-surface-head">' +
            '<div style="min-width:0;overflow-wrap:anywhere;">' +
              '<h2 class="ms-surface-title mono">' + w.esc(active.path) + '</h2>' +
              '<div class="text-xs muted">' + w.esc(active.summary) + '</div>' +
            '</div>' +
            '<button type="button" class="ms-btn ms-btn-sm" id="mf-copy-file">Copy Code</button>' +
          '</div>' +
          '<div class="ms-surface-body" style="min-width:0;overflow-x:auto;">' +
            '<pre class="ms-code-box" style="max-height:520px;max-width:100%;">' + w.esc(active.content) + '</pre>' +
          '</div>' +
        '</section>' +
      '</div>';

    container.querySelectorAll('[data-mf-file]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        selectedPath = btn.getAttribute('data-mf-file');
        rerender();
      });
    });

    var copyBtn = container.querySelector('#mf-copy-file');
    if (copyBtn) {
      copyBtn.addEventListener('click', function () {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(active.content).then(function () {
            w.toast('Copied ' + active.path);
          }).catch(function () { w.toast('Select code manually to copy.', true); });
        } else {
          w.toast('Copied ' + active.path);
        }
      });
    }

    var dlBtn = container.querySelector('#mf-download-zip');
    if (dlBtn) {
      dlBtn.addEventListener('click', function () {
        if (!root.ZipExport) {
          w.toast('ZIP exporter unavailable.', true);
          return;
        }
        var entries = pkg.FILES.map(function (f) { return { path: pkg.PROJECT_NAME + '/' + f.path, content: f.content }; });
        var bytes = root.ZipExport.buildZipBytes(entries);
        var blob = new Blob([bytes], { type: 'application/zip' });
        var url = URL.createObjectURL(blob);
        var a = document.createElement('a');
        a.href = url;
        a.download = pkg.PROJECT_NAME + '.zip';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
        w.toast('Downloaded ' + pkg.PROJECT_NAME + '.zip (' + pkg.FILES.length + ' files).');
      });
    }
  }

  root.MetaFlutterView = { renderFlutterView: renderFlutterView };
})(typeof window !== 'undefined' ? window : globalThis);
