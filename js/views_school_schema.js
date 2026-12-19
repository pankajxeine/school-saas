/* Interactive 26-schema, 203-table Reference Explorer grounded in SMS-SQL_97010932.sql */
(function (root) {
  'use strict';

  var U = root.SchoolUI;
  var Cat = root.SchoolSchemaCatalog;
  var activeGroup = 'All';
  var searchQuery = '';

  function render() {
    var filtered = Cat.searchSchemas(searchQuery).filter(function (s) {
      return activeGroup === 'All' || s.group === activeGroup;
    });

    var groupTabs = ['All'].concat(Cat.groups).map(function (g) {
      return '<button type="button" class="seg-btn' + (activeGroup === g ? ' is-active' : '') + '" data-sch-group="' + U.esc(g) + '">' + U.esc(g) + '</button>';
    }).join('');

    var cards = filtered.map(function (s) {
      return (
        '<article class="cg-card">' +
          '<div class="cg-card-head">' +
            '<div>' +
              '<div class="page-eyebrow"><span class="mono" style="font-weight:600;color:var(--accent-ink)">' + U.esc(s.name) + '</span><span class="meta-sep">·</span>' + U.esc(s.group) + '<span class="meta-sep">·</span><span class="mono">' + s.tables.length + ' tables</span>' + (s.views.length ? '<span class="meta-sep">·</span><span class="mono">' + s.views.length + ' view(s)</span>' : '') + '</div>' +
              '<h2 class="cg-card-title" style="font-size:15.5px">' + U.esc(s.title) + '</h2>' +
            '</div>' +
            '<a class="cg-btn cg-btn-sm" href="' + U.esc(s.route) + '">Open Module</a>' +
          '</div>' +
          '<p class="secondary" style="font-size:13px;margin-bottom:10px">' + U.esc(s.description) + '</p>' +
          '<div style="font-size:12px;color:var(--ink-muted);margin-bottom:6px"><strong>Personas:</strong> ' + U.esc(s.personas.join(', ')) +
          (s.dependsOn.length ? ' <span class="meta-sep">·</span> <strong>Depends on:</strong> <span class="mono">' + U.esc(s.dependsOn.join(', ')) + '</span>' : ' <span class="meta-sep">·</span> <strong>Root schema</strong>') + '</div>' +
          '<div class="schema-tables-grid">' +
            s.tables.map(function (t) { return '<div class="schema-table-item">' + U.esc(s.name) + '.' + U.esc(t) + '</div>'; }).join('') +
          '</div>' +
          (s.rules.length ? '<div style="margin-top:12px;padding-top:10px;border-top:1px solid var(--border-subtle);font-size:12px;color:var(--ink-secondary)"><strong>Key Triggers & Functions:</strong> ' + s.rules.map(U.esc).join(' · ') + '</div>' : '') +
          (s.views.length ? '<div style="margin-top:6px;font-size:12px;color:var(--ink-muted)"><strong>SQL Views:</strong> <span class="mono">' + U.esc(s.views.join(', ')) + '</span></div>' : '') +
        '</article>'
      );
    }).join('');

    return (
      U.pageHeader({
        eyebrow: 'Architecture Reference<span class="meta-sep">·</span>PostgreSQL Multi-Tenant DDL',
        title: 'Schema Explorer (26 Schemas · 203 Tables)',
        sub: 'Complete indexed reference of every schema, table, SQL view, enum group, and business-rule trigger extracted from SMS-SQL_97010932.sql.',
        actions: '<a class="cg-btn cg-btn-primary" href="' + U.esc(Cat.sourceFile) + '" target="_blank" rel="noopener">View Source SQL</a>',
      }) +
      U.kpiStrip([
        { label: 'Schemas', value: String(Cat.totalSchemas), delta: 'Across 7 domain groups' },
        { label: 'Tables', value: String(Cat.totalTables), delta: '100% indexed & searchable' },
        { label: 'SQL Views', value: String(Cat.totalViews), delta: 'Reporting & verification views' },
        { label: 'Functions / Triggers', value: String(Cat.totalFunctions), delta: 'Integrity, ledger & workflow guards' },
      ]) +
      '<div class="toolbar">' +
        '<div class="toolbar-left"><input class="cg-input toolbar-search" id="sch-search" placeholder="Search schema or table (e.g. wallet, ptm)..." value="' + U.esc(searchQuery) + '"/></div>' +
        '<div class="seg-toggle" style="flex-wrap:wrap">' + groupTabs + '</div>' +
      '</div>' +
      '<div class="stack">' + (cards || '<div class="cg-card"><p class="muted">No schemas or tables match that filter.</p></div>') + '</div>'
    );
  }

  function bind(container, rerender) {
    var searchEl = container.querySelector('#sch-search');
    if (searchEl) {
      searchEl.addEventListener('input', function () {
        searchQuery = searchEl.value;
        rerender(true);
      });
    }
    container.querySelectorAll('[data-sch-group]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        activeGroup = btn.getAttribute('data-sch-group');
        rerender(true);
      });
    });
  }

  root.SchoolViewsSchema = { render: render, bind: bind };
})(window);
