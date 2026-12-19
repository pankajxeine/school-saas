/* ==========================================================================
   Loam — View 7: Analytics & Interactive Telemetry
   Animated SVG Pie/Donut Chart, Grouped Bar Graph, Multi-Series Line Graph,
   and Horizontal Rollout & Utilization Bars in strict o03 design language.
   ========================================================================== */

(function (global) {
  'use strict';

  global.LOAM_VIEWS = global.LOAM_VIEWS || {};

  var viewState = {
    scope: 'all',        /* 'active' | 'all' */
    range: '14d',        /* '7d' | '14d' | '30d' */
    dateRange: { preset: '14', label: 'Last 14 Days', startDate: '2026-11-16', endDate: '2026-11-29' },
    pieMetric: 'mrr',    /* 'mrr' | 'api' | 'audit' */
    barMode: 'daily',    /* 'daily' | 'org' */
    activePieIdx: null,
    lineSeries: { p95: true, p50: true, webhooks: false },
    animNonce: 0
  };

  /* Flat Flutter Material 3 chart swatches (theme-aware via CSS custom properties) */
  var PAPER_PALETTE = ['var(--chart-series-1)', 'var(--chart-series-2)', 'var(--chart-series-3)', 'var(--chart-series-4)', 'var(--chart-series-5)', 'var(--chart-series-6)'];

  /* Deterministic multi-range series generator seeded from tenant.dailyApiSeries */
  function buildSeries(base14, range) {
    var src = (base14 && base14.length) ? base14.slice() : [320, 350, 380, 410, 390, 340, 330, 420, 450, 470, 460, 495, 510, 535];
    if (range === '7d') {
      return src.slice(-7).map(function (v, idx) {
        return { label: 'Nov ' + (23 + idx), value: v };
      });
    }
    if (range === '30d') {
      var out = [];
      for (var i = 0; i < 30; i++) {
        var ref = src[i % src.length];
        var wave = Math.round(ref * (0.76 + (i / 30) * 0.34 + (i % 7 === 5 || i % 7 === 6 ? -0.14 : 0.04)));
        out.push({ label: 'Nov ' + (i + 1), value: Math.max(10, wave) });
      }
      return out;
    }
    return src.map(function (v, idx) {
      return { label: 'Nov ' + (16 + idx), value: v };
    });
  }

  function buildPortfolioDailySeries(tenants, range) {
    var perTenant = tenants.map(function (t) { return buildSeries(t.dailyApiSeries, range); });
    if (!perTenant.length) return [];
    return perTenant[0].map(function (pt, idx) {
      var sum = 0;
      for (var j = 0; j < perTenant.length; j++) {
        sum += perTenant[j][idx].value;
      }
      return { label: pt.label, value: sum };
    });
  }

  function buildLatencySeries(baseP95, range, seedShift) {
    var count = range === '7d' ? 7 : (range === '30d' ? 15 : 14);
    var startDay = range === '7d' ? 23 : (range === '30d' ? 2 : 16);
    var stepDay = range === '30d' ? 2 : 1;
    var points = [];
    for (var i = 0; i < count; i++) {
      var osc = Math.sin((i + seedShift) * 0.72) * 8 + Math.cos((i + seedShift) * 1.3) * 4;
      var p95 = Math.max(24, Math.round(baseP95 + osc));
      var p50 = Math.max(12, Math.round(p95 * 0.46 + Math.sin(i * 0.9) * 3));
      var webhooks = Math.max(40, Math.round(96 + Math.cos((i + seedShift) * 0.6) * 28 + i * 2.2));
      points.push({
        label: 'Nov ' + (startDay + i * stepDay),
        p95: p95,
        p50: p50,
        webhooks: webhooks
      });
    }
    return points;
  }

  /* Polar-to-cartesian helper for donut segments */
  function polarToCartesian(cx, cy, r, angleDeg) {
    var rad = (angleDeg - 90) * Math.PI / 180;
    return {
      x: cx + (r * Math.cos(rad)),
      y: cy + (r * Math.sin(rad))
    };
  }

  function describeArc(cx, cy, r, startAngle, endAngle) {
    var sweep = Math.min(359.8, Math.max(0.5, endAngle - startAngle));
    var end = startAngle + sweep;
    var startPt = polarToCartesian(cx, cy, r, end);
    var endPt = polarToCartesian(cx, cy, r, startAngle);
    var largeArc = sweep > 180 ? 1 : 0;
    return [
      'M', startPt.x.toFixed(2), startPt.y.toFixed(2),
      'A', r, r, 0, largeArc, 0, endPt.x.toFixed(2), endPt.y.toFixed(2)
    ].join(' ');
  }

  function renderDonutChart(slices, UI) {
    var total = slices.reduce(function (acc, s) { return acc + s.value; }, 0) || 1;
    var cx = 120;
    var cy = 120;
    var r = 92;
    var strokeW = 34;
    var gapDeg = slices.length > 1 ? 2.2 : 0;
    var cursor = 0;

    var paths = slices.map(function (s, idx) {
      var frac = s.value / total;
      var span = frac * 360;
      var start = cursor + gapDeg / 2;
      var end = cursor + Math.max(1.5, span - gapDeg / 2);
      cursor += span;

      var d = describeArc(cx, cy, r, start, end);
      var arcLen = Math.max(4, (Math.PI * 2 * r) * (Math.max(1.5, span - gapDeg) / 360));
      var pct = Math.round(frac * 100);
      var isSelected = viewState.activePieIdx === idx;
      var isDimmed = viewState.activePieIdx !== null && viewState.activePieIdx !== idx;

      return (
        '<path class="pie-slice' + (isSelected ? ' is-selected' : '') + (isDimmed ? ' is-dimmed' : '') + '" ' +
          'd="' + d + '" fill="none" stroke="' + s.color + '" stroke-width="' + (isSelected ? strokeW + 5 : strokeW) + '" ' +
          'stroke-linecap="butt" ' +
          'style="stroke-dasharray:' + arcLen.toFixed(1) + ';--arc-len:' + arcLen.toFixed(1) + ';animation-delay:' + (idx * 75) + 'ms;" ' +
          'data-pie-idx="' + idx + '" ' +
          'data-tip-title="' + UI.esc(s.label) + '" ' +
          'data-tip-body="' + UI.esc(s.displayVal + ' (' + pct + '%)') + '" ' +
          'data-tip-meta="' + UI.esc(s.meta || '') + '">' +
        '</path>'
      );
    }).join('');

    var focusSlice = viewState.activePieIdx !== null && slices[viewState.activePieIdx]
      ? slices[viewState.activePieIdx]
      : null;

    var centerTop = focusSlice ? Math.round((focusSlice.value / total) * 100) + '%' : (slices._centerVal || String(total));
    var centerSub = focusSlice ? focusSlice.label : (slices._centerLabel || 'Total');

    return (
      '<div class="analytics-donut-wrap">' +
        '<div class="analytics-donut-stage">' +
          '<svg class="analytics-donut-svg" viewBox="0 0 240 240" role="img" aria-label="Interactive distribution pie chart">' +
            '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="none" stroke="var(--sand)" stroke-width="' + strokeW + '" />' +
            paths +
          '</svg>' +
          '<div class="analytics-donut-center" data-donut-center>' +
            '<span class="analytics-donut-center__val tabular">' + UI.esc(centerTop) + '</span>' +
            '<span class="analytics-donut-center__lbl">' + UI.esc(centerSub) + '</span>' +
          '</div>' +
        '</div>' +
        '<div class="analytics-legend">' +
          slices.map(function (s, idx) {
            var pct = Math.round((s.value / total) * 100);
            var isSelected = viewState.activePieIdx === idx;
            return (
              '<button type="button" class="analytics-legend__row' + (isSelected ? ' is-selected' : '') + '" data-pie-legend="' + idx + '">' +
                '<span class="analytics-legend__swatch" style="background:' + s.color + ';"></span>' +
                '<span class="analytics-legend__info">' +
                  '<span class="analytics-legend__name">' + UI.esc(s.label) + '</span>' +
                  (s.meta ? '<span class="analytics-legend__meta">' + UI.esc(s.meta) + '</span>' : '') +
                '</span>' +
                '<span class="analytics-legend__nums">' +
                  '<span class="analytics-legend__val mono">' + UI.esc(s.displayVal) + '</span>' +
                  '<span class="analytics-legend__pct mono">' + pct + '% share</span>' +
                '</span>' +
              '</button>'
            );
          }).join('') +
        '</div>' +
      '</div>'
    );
  }

  function renderBarGraph(items, UI, opts) {
    var w = 620;
    var h = 236;
    var padL = 44;
    var padR = 16;
    var padT = 20;
    var padB = 34;
    var chartW = w - padL - padR;
    var chartH = h - padT - padB;

    var maxVal = Math.max.apply(null, items.map(function (it) { return Math.max(it.primary, it.secondary || 0); }).concat([10]));
    /* Round maxVal cleanly for grid ticks */
    var niceMax = Math.ceil(maxVal / 50) * 50 || 100;
    var step = chartW / Math.max(1, items.length);
    var hasSecondary = items.some(function (it) { return typeof it.secondary === 'number'; });
    var barW = hasSecondary
      ? Math.max(8, Math.min(22, (step - 10) / 2))
      : Math.max(10, Math.min(34, step - 10));

    var maxPrimary = Math.max.apply(null, items.map(function (it) { return it.primary; }));

    /* Horizontal reference hairlines */
    var ticks = [0, 0.25, 0.5, 0.75, 1];
    var gridHtml = ticks.map(function (t) {
      var y = padT + chartH - (t * chartH);
      var val = Math.round(t * niceMax);
      return (
        '<line x1="' + padL + '" y1="' + y.toFixed(1) + '" x2="' + (w - padR) + '" y2="' + y.toFixed(1) + '" stroke="var(--chart-grid)" stroke-width="1" />' +
        '<text x="' + (padL - 8) + '" y="' + (y + 3.5).toFixed(1) + '" text-anchor="end" fill="var(--chart-label)" font-size="10" font-family="IBM Plex Mono, monospace">' + val + (opts.unitSuffix || '') + '</text>'
      );
    }).join('');

    var labelEvery = items.length > 16 ? 4 : (items.length > 10 ? 2 : 1);

    var barsHtml = items.map(function (it, idx) {
      var centerX = padL + idx * step + step / 2;
      var h1 = Math.max(5, Math.round((it.primary / niceMax) * chartH));
      var y1 = padT + chartH - h1;
      var isPeak = it.primary === maxPrimary;
      var primaryFill = isPeak ? 'var(--chart-peak)' : 'var(--chart-series-1)';

      var x1 = hasSecondary ? (centerX - barW - 2) : (centerX - barW / 2);
      var secRect = '';
      if (hasSecondary) {
        var h2 = Math.max(4, Math.round(((it.secondary || 0) / niceMax) * chartH));
        var y2 = padT + chartH - h2;
        var x2 = centerX + 2;
        secRect =
          '<rect class="chart-bar-grow analytics-bar" x="' + x2.toFixed(1) + '" y="' + y2.toFixed(1) + '" width="' + barW.toFixed(1) + '" height="' + h2 + '" rx="5" fill="var(--chart-series-3)" style="animation-delay:' + (idx * 26 + 40) + 'ms" />';
      }

      var showLabel = idx % labelEvery === 0 || idx === items.length - 1;
      var tipBody = opts.formatPrimary(it.primary) + (hasSecondary ? ' · ' + opts.formatSecondary(it.secondary || 0) : '');

      return (
        '<g class="analytics-bar-group" ' +
          'data-tip-title="' + UI.esc(it.label) + '" ' +
          'data-tip-body="' + UI.esc(tipBody) + '" ' +
          'data-tip-meta="' + UI.esc(it.meta || (isPeak ? 'Period Peak' : '')) + '">' +
          '<rect class="analytics-bar-hit" x="' + (padL + idx * step).toFixed(1) + '" y="' + padT + '" width="' + step.toFixed(1) + '" height="' + chartH + '" fill="transparent" />' +
          '<rect class="chart-bar-grow analytics-bar" x="' + x1.toFixed(1) + '" y="' + y1.toFixed(1) + '" width="' + barW.toFixed(1) + '" height="' + h1 + '" rx="5" fill="' + primaryFill + '" style="animation-delay:' + (idx * 26) + 'ms" />' +
          secRect +
          (showLabel
            ? '<text x="' + centerX.toFixed(1) + '" y="' + (h - 10) + '" text-anchor="middle" fill="var(--chart-label)" font-size="10.5" font-family="IBM Plex Mono, monospace">' + UI.esc(it.shortLabel || it.label) + '</text>'
            : '') +
        '</g>'
      );
    }).join('');

    return (
      '<svg class="chart-svg" viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="Animated bar graph">' +
        gridHtml +
        '<line x1="' + padL + '" y1="' + (padT + chartH) + '" x2="' + (w - padR) + '" y2="' + (padT + chartH) + '" stroke="var(--chart-axis)" stroke-width="1" />' +
        barsHtml +
      '</svg>'
    );
  }

  function renderLineGraph(points, activeSeries, UI) {
    var w = 620;
    var h = 232;
    var padL = 44;
    var padR = 18;
    var padT = 20;
    var padB = 34;
    var chartW = w - padL - padR;
    var chartH = h - padT - padB;

    var allVals = [];
    points.forEach(function (p) {
      if (activeSeries.p95) allVals.push(p.p95);
      if (activeSeries.p50) allVals.push(p.p50);
      if (activeSeries.webhooks) allVals.push(p.webhooks);
    });
    if (!allVals.length) allVals = [100];
    var maxVal = Math.max.apply(null, allVals);
    var niceMax = Math.ceil(maxVal / 25) * 25 || 100;

    function getX(idx) {
      if (points.length <= 1) return padL;
      return padL + (idx / (points.length - 1)) * chartW;
    }

    function getY(val) {
      return padT + chartH - (val / niceMax) * chartH;
    }

    function buildSmoothPath(key) {
      var pts = points.map(function (p, i) { return { x: getX(i), y: getY(p[key]) }; });
      if (!pts.length) return '';
      var d = 'M ' + pts[0].x.toFixed(1) + ' ' + pts[0].y.toFixed(1);
      for (var i = 0; i < pts.length - 1; i++) {
        var cur = pts[i];
        var nxt = pts[i + 1];
        var mx = ((cur.x + nxt.x) / 2).toFixed(1);
        d += ' C ' + mx + ' ' + cur.y.toFixed(1) + ', ' + mx + ' ' + nxt.y.toFixed(1) + ', ' + nxt.x.toFixed(1) + ' ' + nxt.y.toFixed(1);
      }
      return d;
    }

    var ticks = [0, 0.25, 0.5, 0.75, 1];
    var gridHtml = ticks.map(function (t) {
      var y = padT + chartH - (t * chartH);
      var val = Math.round(t * niceMax);
      return (
        '<line x1="' + padL + '" y1="' + y.toFixed(1) + '" x2="' + (w - padR) + '" y2="' + y.toFixed(1) + '" stroke="var(--chart-grid)" stroke-width="1" />' +
        '<text x="' + (padL - 8) + '" y="' + (y + 3.5).toFixed(1) + '" text-anchor="end" fill="var(--chart-label)" font-size="10" font-family="IBM Plex Mono, monospace">' + val + '</text>'
      );
    }).join('');

    var seriesDefs = [
      { key: 'p95', label: 'p95 Latency', unit: 'ms', color: 'var(--chart-series-1)', fill: 'rgba(11, 87, 208, 0.12)' },
      { key: 'p50', label: 'p50 Latency', unit: 'ms', color: 'var(--chart-series-2)', fill: 'rgba(0, 104, 116, 0.12)' },
      { key: 'webhooks', label: 'Webhook Events (K)', unit: 'K', color: 'var(--chart-series-3)', fill: 'rgba(91, 75, 158, 0.12)' }
    ];

    var curvesHtml = seriesDefs.map(function (sd, sIdx) {
      if (!activeSeries[sd.key]) return '';
      var lineD = buildSmoothPath(sd.key);
      var areaD = lineD +
        ' L ' + getX(points.length - 1).toFixed(1) + ' ' + (padT + chartH).toFixed(1) +
        ' L ' + getX(0).toFixed(1) + ' ' + (padT + chartH).toFixed(1) + ' Z';
      return (
        '<path class="analytics-area-fade" d="' + areaD + '" fill="' + sd.fill + '" style="animation-delay:' + (160 + sIdx * 90) + 'ms" />' +
        '<path class="analytics-line-draw" d="' + lineD + '" fill="none" stroke="' + sd.color + '" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="animation-delay:' + (sIdx * 100) + 'ms" />'
      );
    }).join('');

    var labelEvery = points.length > 10 ? 2 : 1;
    var hitCols = points.map(function (p, idx) {
      var x = getX(idx);
      var colW = chartW / Math.max(1, points.length - 1);
      var parts = [];
      if (activeSeries.p95) parts.push('p95: ' + p.p95 + 'ms');
      if (activeSeries.p50) parts.push('p50: ' + p.p50 + 'ms');
      if (activeSeries.webhooks) parts.push('Webhooks: ' + p.webhooks + 'K');

      var dots = seriesDefs.map(function (sd) {
        if (!activeSeries[sd.key]) return '';
        var y = getY(p[sd.key]);
        return '<circle class="analytics-line-dot" cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="4" fill="' + sd.color + '" stroke="var(--m3-surface-container-lowest)" stroke-width="2" />';
      }).join('');

      return (
        '<g class="analytics-point-group" ' +
          'data-tip-title="' + UI.esc(p.label) + '" ' +
          'data-tip-body="' + UI.esc(parts.join(' · ') || 'No active series') + '" ' +
          'data-tip-meta="Edge Telemetry Sample">' +
          '<line class="analytics-guide-line" x1="' + x.toFixed(1) + '" y1="' + padT + '" x2="' + x.toFixed(1) + '" y2="' + (padT + chartH) + '" stroke="var(--chart-axis)" stroke-dasharray="3 3" stroke-width="1" />' +
          dots +
          '<rect x="' + (x - colW / 2).toFixed(1) + '" y="' + padT + '" width="' + colW.toFixed(1) + '" height="' + chartH + '" fill="transparent" />' +
          ((idx % labelEvery === 0 || idx === points.length - 1)
            ? '<text x="' + x.toFixed(1) + '" y="' + (h - 10) + '" text-anchor="middle" fill="var(--chart-label)" font-size="10.5" font-family="IBM Plex Mono, monospace">' + UI.esc(p.label.replace('Nov ', '')) + '</text>'
            : '') +
        '</g>'
      );
    }).join('');

    return (
      '<svg class="chart-svg" viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="Animated latency and telemetry line graph">' +
        gridHtml +
        '<line x1="' + padL + '" y1="' + (padT + chartH) + '" x2="' + (w - padR) + '" y2="' + (padT + chartH) + '" stroke="var(--chart-axis)" stroke-width="1" />' +
        curvesHtml +
        hitCols +
      '</svg>'
    );
  }

  function renderHorizontalBars(rows, UI) {
    return (
      '<div class="analytics-hbar-list">' +
        rows.map(function (row, idx) {
          var pct = Math.max(0, Math.min(100, Math.round(row.pct)));
          return (
            '<div class="analytics-hbar-row" ' +
              (row.actionAttr ? row.actionAttr + ' ' : '') +
              'data-tip-title="' + UI.esc(row.label) + '" ' +
              'data-tip-body="' + UI.esc(row.valueText) + '" ' +
              'data-tip-meta="' + UI.esc(row.meta || '') + '">' +
              '<div class="row-between" style="align-items:baseline;margin-bottom:5px;">' +
                '<span style="font-weight:600;font-size:14.5px;color:var(--soil);">' + UI.esc(row.label) + '</span>' +
                '<span class="mono" style="font-size:12.5px;font-weight:600;color:var(--soil);">' + UI.esc(row.valueText) + '</span>' +
              '</div>' +
              '<div class="analytics-hbar-track">' +
                '<div class="analytics-hbar-fill" style="width:' + pct + '%;background:' + row.color + ';animation-delay:' + (idx * 65) + 'ms;"></div>' +
              '</div>' +
              '<div class="row-between" style="margin-top:4px;">' +
                '<span class="body-sm">' + UI.esc(row.subLeft || '') + '</span>' +
                '<span class="body-sm mono">' + UI.esc(row.subRight || '') + '</span>' +
              '</div>' +
            '</div>'
          );
        }).join('') +
      '</div>'
    );
  }

  function renderAnalytics(container) {
    var Store = global.LoamStore;
    var UI = global.LoamUI;
    var st = Store.getState();
    var tenant = Store.getActiveTenant();
    var activeEnv = st.activeEnv || 'prod';

    var scopedTenants = viewState.scope === 'active' ? [tenant] : st.tenants;
    var totalMrr = scopedTenants.reduce(function (acc, t) { return acc + Number(t.mrr || 0); }, 0);
    var totalApiUsed = scopedTenants.reduce(function (acc, t) { return acc + t.quotas.api.used; }, 0);
    var totalApiLimit = scopedTenants.reduce(function (acc, t) { return acc + t.quotas.api.limit; }, 0);
    var avgP95 = Math.round(
      scopedTenants.reduce(function (acc, t) { return acc + t.p95LatencyMs; }, 0) / Math.max(1, scopedTenants.length)
    );
    var avgUptime = (
      scopedTenants.reduce(function (acc, t) { return acc + t.uptimePct; }, 0) / Math.max(1, scopedTenants.length)
    ).toFixed(2);
    var totalWebhooks = scopedTenants.reduce(function (acc, t) { return acc + t.quotas.webhooks.used; }, 0);

    /* 1. Build Donut / Pie Chart slices */
    var pieSlices = [];
    if (viewState.pieMetric === 'mrr') {
      pieSlices = st.tenants.map(function (t, i) {
        return {
          label: t.name,
          value: t.mrr,
          displayVal: UI.formatMoney(t.mrr),
          meta: t.plan + ' · ' + t.status,
          color: PAPER_PALETTE[i % PAPER_PALETTE.length]
        };
      });
      pieSlices._centerVal = UI.formatMoney(st.tenants.reduce(function (a, t) { return a + t.mrr; }, 0));
      pieSlices._centerLabel = 'Total MRR';
    } else if (viewState.pieMetric === 'api') {
      pieSlices = st.tenants.map(function (t, i) {
        var util = Math.round((t.quotas.api.used / t.quotas.api.limit) * 100);
        return {
          label: t.name,
          value: t.quotas.api.used,
          displayVal: UI.formatCompact(t.quotas.api.used),
          meta: util + '% of monthly quota',
          color: PAPER_PALETTE[i % PAPER_PALETTE.length]
        };
      });
      pieSlices._centerVal = UI.formatCompact(st.tenants.reduce(function (a, t) { return a + t.quotas.api.used; }, 0));
      pieSlices._centerLabel = 'API Calls';
    } else {
      var catCounts = {};
      var catNames = { rbac: 'RBAC & Access', flags: 'Feature Flags', tenants: 'Organizations', settings: 'Security & Settings', billing: 'Billing & Quotas' };
      st.auditLogs.forEach(function (l) {
        if (viewState.scope === 'active' && l.tenantId !== tenant.id) return;
        catCounts[l.category] = (catCounts[l.category] || 0) + 1;
      });
      var cats = Object.keys(catCounts);
      pieSlices = cats.map(function (c, i) {
        return {
          label: catNames[c] || c,
          value: catCounts[c],
          displayVal: catCounts[c] + ' events',
          meta: viewState.scope === 'active' ? tenant.name : 'All Tenants',
          color: PAPER_PALETTE[i % PAPER_PALETTE.length]
        };
      });
      var sumEv = pieSlices.reduce(function (a, s) { return a + s.value; }, 0);
      pieSlices._centerVal = String(sumEv);
      pieSlices._centerLabel = 'Audit Events';
    }

    if (viewState.activePieIdx !== null && viewState.activePieIdx >= pieSlices.length) {
      viewState.activePieIdx = null;
    }

    /* 2. Build Bar Graph Dataset */
    var barItems;
    var barOpts;
    if (viewState.barMode === 'org') {
      barItems = st.tenants.map(function (t) {
        var usedPct = Math.min(100, Math.round((t.quotas.api.used / t.quotas.api.limit) * 100));
        var storagePct = Math.min(100, Math.round((t.quotas.storage.used / t.quotas.storage.limit) * 100));
        return {
          label: t.name,
          shortLabel: t.name.split(' ')[0],
          primary: usedPct,
          secondary: storagePct,
          meta: t.plan + ' · ' + t.region
        };
      });
      barOpts = {
        unitSuffix: '%',
        formatPrimary: function (v) { return 'API Quota: ' + v + '%'; },
        formatSecondary: function (v) { return 'Storage: ' + v + '%'; }
      };
    } else {
      var rawSeries = viewState.scope === 'active'
        ? buildSeries(tenant.dailyApiSeries, viewState.range)
        : buildPortfolioDailySeries(st.tenants, viewState.range);
      barItems = rawSeries.map(function (pt, idx) {
        var wh = Math.round(pt.value * (0.24 + (idx % 3) * 0.04));
        return {
          label: pt.label,
          shortLabel: pt.label.replace('Nov ', ''),
          primary: pt.value,
          secondary: wh,
          meta: viewState.scope === 'active' ? tenant.name : 'All Workspaces Combined'
        };
      });
      barOpts = {
        unitSuffix: 'K',
        formatPrimary: function (v) { return 'API: ' + v + 'K req'; },
        formatSecondary: function (v) { return 'Webhooks: ' + v + 'K'; }
      };
    }

    /* 3. Build Multi-Line Telemetry Dataset */
    var seedShift = viewState.scope === 'active'
      ? Math.max(0, st.tenants.findIndex(function (t) { return t.id === tenant.id; })) + 1
      : 0;
    var linePoints = buildLatencySeries(avgP95, viewState.range, seedShift);
    var peakP95 = Math.max.apply(null, linePoints.map(function (p) { return p.p95; }));
    var avgP50 = Math.round(linePoints.reduce(function (a, p) { return a + p.p50; }, 0) / Math.max(1, linePoints.length));
    var avgWhK = Math.round(linePoints.reduce(function (a, p) { return a + p.webhooks; }, 0) / Math.max(1, linePoints.length));

    var pieTotal = pieSlices.reduce(function (a, s) { return a + s.value; }, 0) || 1;
    var leadingSlice = pieSlices.slice().sort(function (a, b) { return b.value - a.value; })[0];
    var leadingPct = leadingSlice ? Math.round((leadingSlice.value / pieTotal) * 100) : 0;

    /* 4. Build Horizontal Feature Flag Rollout / Seat Utilization Rows */
    var flagRows = st.featureFlags.map(function (f) {
      var onInEnv = !!f.environments[activeEnv];
      var overrideCount = Object.keys(f.overrides || {}).length;
      return {
        label: f.name,
        pct: onInEnv ? f.rolloutPercent : 0,
        valueText: onInEnv ? (f.rolloutPercent + '% rollout') : ('OFF in ' + activeEnv.toUpperCase()),
        color: !onInEnv ? 'var(--chart-series-6)' : (f.rolloutPercent >= 100 ? 'var(--chart-series-1)' : (f.rolloutPercent >= 50 ? 'var(--chart-series-2)' : 'var(--chart-series-4)')),
        subLeft: 'Owner: ' + f.owner + (overrideCount ? ' · ' + overrideCount + ' override' + (overrideCount === 1 ? '' : 's') : ''),
        subRight: activeEnv.toUpperCase() + (f.environments.prod && !f.environments.staging ? ' · Drift' : ''),
        meta: 'Click to inspect in Feature Flags',
        actionAttr: 'data-nav-target="flags"'
      };
    });

    container.innerHTML =
      '<div class="view-stack" data-anim-nonce="' + viewState.animNonce + '">' +
        /* Consistent Page Header Card */
        '<section class="surface surface-moss">' +
          '<div class="row-between" style="align-items:flex-end;">' +
            '<div class="stack-sm">' +
              '<h1 class="display-h1">Analytics</h1>' +
              '<p class="body-muted measure">Interactive telemetry across API throughput, recurring revenue distribution, edge latency, and progressive feature rollouts.</p>' +
            '</div>' +
            '<div class="row-center">' +
              UI.splitCta({ label: 'Export Telemetry CSV', variant: 'chartreuse', iconName: 'download', attrs: 'data-export-analytics-csv' }) +
            '</div>' +
          '</div>' +
        '</section>' +

        /* Interactive Controls Bar */
        '<section class="toolbar-row">' +
          '<div class="toolbar-filters">' +
            '<div class="segmented" role="group" aria-label="Analytics scope">' +
              '<button type="button" class="segmented__tab' + (viewState.scope === 'all' ? ' is-active' : '') + '" data-analytics-scope="all">All Tenants (' + st.tenants.length + ')</button>' +
              '<button type="button" class="segmented__tab' + (viewState.scope === 'active' ? ' is-active' : '') + '" data-analytics-scope="active">' + UI.esc(tenant.name) + '</button>' +
            '</div>' +
            '<div class="segmented" role="group" aria-label="Time window">' +
              ['7d', '14d', '30d'].map(function (r) {
                return '<button type="button" class="segmented__tab' + (viewState.range === r && viewState.dateRange.preset !== 'custom' ? ' is-active' : '') + '" data-analytics-range="' + r + '">' + r.toUpperCase() + '</button>';
              }).join('') +
            '</div>' +
            UI.renderDateRangeControl(viewState.dateRange) +
          '</div>' +
          '<button type="button" class="pill-btn pill-btn--sm" data-replay-charts>' + UI.icon('refresh', 13) + '<span>Replay Animations</span></button>' +
        '</section>' +

        /* 4-Column KPI Strip */
        '<section class="grid-4" aria-label="Analytics KPIs">' +
          '<div class="metric-tile">' +
            '<span class="caps-label">API Utilization</span>' +
            '<span class="metric-value">' + Math.round((totalApiUsed / Math.max(1, totalApiLimit)) * 100) + '%</span>' +
            '<span class="body-sm tabular">' + UI.formatCompact(totalApiUsed) + ' of ' + UI.formatCompact(totalApiLimit) + ' cap</span>' +
          '</div>' +
          '<div class="metric-tile">' +
            '<span class="caps-label">' + (viewState.scope === 'active' ? 'Workspace MRR' : 'Portfolio MRR') + '</span>' +
            '<span class="metric-value">' + UI.formatMoney(totalMrr) + '</span>' +
            '<span class="body-sm">' + scopedTenants.length + ' organization' + (scopedTenants.length === 1 ? '' : 's') + ' in view</span>' +
          '</div>' +
          '<div class="metric-tile">' +
            '<span class="caps-label">Mean p95 Latency</span>' +
            '<span class="metric-value">' + avgP95 + '<span style="font-size:20px;opacity:0.65;">ms</span></span>' +
            '<span class="body-sm tabular">SLA Uptime ' + avgUptime + '%</span>' +
          '</div>' +
          '<div class="metric-tile">' +
            '<span class="caps-label">Webhook Deliveries</span>' +
            '<span class="metric-value">' + UI.formatCompact(totalWebhooks) + '</span>' +
            '<span class="body-sm">99.94% 2xx delivery · ' + activeEnv.toUpperCase() + '</span>' +
          '</div>' +
        '</section>' +

        /* Row 1: Interactive Donut/Pie Chart (Paper) + Animated Grouped Bar Graph (Moss) */
        '<section class="split-2col--even">' +
          '<div class="surface surface-paper stack-md">' +
            '<div class="row-between" style="align-items:center;">' +
              '<div class="stack-xs" style="gap:2px;">' +
                '<h2 class="title-lg">Distribution Breakdown</h2>' +
                '<span class="body-sm">Click or hover a slice to isolate share</span>' +
              '</div>' +
              '<div class="segmented" role="tablist">' +
                '<button type="button" class="segmented__tab' + (viewState.pieMetric === 'mrr' ? ' is-active' : '') + '" data-pie-metric="mrr">MRR</button>' +
                '<button type="button" class="segmented__tab' + (viewState.pieMetric === 'api' ? ' is-active' : '') + '" data-pie-metric="api">API</button>' +
                '<button type="button" class="segmented__tab' + (viewState.pieMetric === 'audit' ? ' is-active' : '') + '" data-pie-metric="audit">Audit</button>' +
              '</div>' +
            '</div>' +
            renderDonutChart(pieSlices, UI) +
            '<div class="analytics-card-foot">' +
              '<span class="body-sm">Leading share: <strong style="color:var(--soil);">' + UI.esc(leadingSlice ? leadingSlice.label : '—') + '</strong> (' + leadingPct + '%)</span>' +
              '<span class="body-sm mono">' + pieSlices.length + ' segments · ' + UI.esc(pieSlices._centerVal || '') + '</span>' +
            '</div>' +
          '</div>' +

          '<div class="surface surface-paper stack-md">' +
            '<div class="row-between" style="align-items:center;">' +
              '<div class="stack-xs" style="gap:2px;">' +
                '<h2 class="title-lg">' + (viewState.barMode === 'daily' ? 'Request &amp; Webhook Volume' : 'Quota Utilization by Tenant') + '</h2>' +
                '<span class="body-sm">' + (viewState.barMode === 'daily' ? 'Thousands per day · Peak highlighted in teal' : 'API quota % vs. encrypted storage %') + '</span>' +
              '</div>' +
              '<div class="segmented" role="tablist">' +
                '<button type="button" class="segmented__tab' + (viewState.barMode === 'daily' ? ' is-active' : '') + '" data-bar-mode="daily">Daily</button>' +
                '<button type="button" class="segmented__tab' + (viewState.barMode === 'org' ? ' is-active' : '') + '" data-bar-mode="org">By Org</button>' +
              '</div>' +
            '</div>' +
            '<div class="analytics-chart-stage">' +
              renderBarGraph(barItems, UI, barOpts) +
            '</div>' +
            '<div class="analytics-card-foot">' +
              '<div class="row-center" style="gap:16px;">' +
                '<span class="analytics-key-dot"><i style="background:var(--chart-series-1);"></i>' + (viewState.barMode === 'daily' ? 'API Requests' : 'API Quota %') + '</span>' +
                '<span class="analytics-key-dot"><i style="background:var(--chart-peak);"></i>Peak</span>' +
                '<span class="analytics-key-dot"><i style="background:var(--chart-series-3);"></i>' + (viewState.barMode === 'daily' ? 'Webhooks' : 'Storage %') + '</span>' +
              '</div>' +
              '<span class="body-sm mono">' + viewState.range.toUpperCase() + ' window</span>' +
            '</div>' +
          '</div>' +
        '</section>' +

        /* Row 2: Animated Multi-Series Line Graph + Horizontal Rollout Bars */
        '<section class="split-2col">' +
          '<div class="surface surface-paper stack-md">' +
            '<div class="row-between" style="align-items:center;">' +
              '<div class="stack-xs" style="gap:2px;">' +
                '<h2 class="title-lg">Latency &amp; Throughput Trend</h2>' +
                '<span class="body-sm">Toggle series buttons below or scrub across sample points</span>' +
              '</div>' +
              '<div class="row-center" style="gap:8px;">' +
                '<button type="button" class="pill-btn pill-btn--sm' + (viewState.lineSeries.p95 ? ' is-active' : '') + '" data-toggle-series="p95">' +
                  '<span class="analytics-inline-dot" style="background:var(--chart-series-1);"></span>p95 ms' +
                '</button>' +
                '<button type="button" class="pill-btn pill-btn--sm' + (viewState.lineSeries.p50 ? ' is-active' : '') + '" data-toggle-series="p50">' +
                  '<span class="analytics-inline-dot" style="background:var(--chart-series-2);"></span>p50 ms' +
                '</button>' +
                '<button type="button" class="pill-btn pill-btn--sm' + (viewState.lineSeries.webhooks ? ' is-active' : '') + '" data-toggle-series="webhooks">' +
                  '<span class="analytics-inline-dot" style="background:var(--chart-series-3);"></span>Webhooks' +
                '</button>' +
              '</div>' +
            '</div>' +
            '<div class="analytics-chart-stage">' +
              renderLineGraph(linePoints, viewState.lineSeries, UI) +
            '</div>' +
            '<div class="analytics-stat-strip">' +
              '<div class="analytics-stat-cell">' +
                '<span class="caps-label">Peak p95</span>' +
                '<span class="analytics-stat-cell__val" style="color:var(--chart-series-1);">' + peakP95 + ' ms</span>' +
              '</div>' +
              '<div class="analytics-stat-cell">' +
                '<span class="caps-label">Average p50</span>' +
                '<span class="analytics-stat-cell__val" style="color:var(--chart-series-2);">' + avgP50 + ' ms</span>' +
              '</div>' +
              '<div class="analytics-stat-cell">' +
                '<span class="caps-label">Avg Webhooks / Day</span>' +
                '<span class="analytics-stat-cell__val" style="color:var(--chart-series-3);">' + avgWhK + 'K</span>' +
              '</div>' +
            '</div>' +
          '</div>' +

          '<div class="surface surface-paper stack-md">' +
            '<div class="row-between" style="align-items:center;">' +
              '<div class="stack-xs" style="gap:2px;">' +
                '<h2 class="title-lg">Feature Rollout Velocity</h2>' +
                '<span class="body-sm">Active environment: ' + UI.esc(activeEnv.toUpperCase()) + ' · Click any bar to configure</span>' +
              '</div>' +
              '<a class="pill-btn pill-btn--sm" href="#/flags">Manage Flags</a>' +
            '</div>' +
            renderHorizontalBars(flagRows, UI) +
          '</div>' +
        '</section>' +

        /* Floating Chart Tooltip */
        '<div id="analytics-tooltip" class="chart-tooltip" role="status" aria-hidden="true"></div>' +
      '</div>';

    /* Interactive Tooltip Binding */
    var tooltipEl = container.querySelector('#analytics-tooltip');
    function showTip(el, evt) {
      if (!tooltipEl) return;
      var title = el.getAttribute('data-tip-title') || '';
      var body = el.getAttribute('data-tip-body') || '';
      var meta = el.getAttribute('data-tip-meta') || '';
      tooltipEl.innerHTML =
        '<div class="chart-tooltip__title">' + UI.esc(title) + '</div>' +
        '<div class="chart-tooltip__body mono">' + UI.esc(body) + '</div>' +
        (meta ? '<div class="chart-tooltip__meta">' + UI.esc(meta) + '</div>' : '');
      tooltipEl.classList.add('is-visible');
      tooltipEl.setAttribute('aria-hidden', 'false');
      positionTip(evt);
    }

    function positionTip(evt) {
      if (!tooltipEl) return;
      var pad = 16;
      var tipW = tooltipEl.offsetWidth || 190;
      var tipH = tooltipEl.offsetHeight || 68;
      var x = evt.clientX + 14;
      var y = evt.clientY - tipH - 12;
      if (x + tipW + pad > global.innerWidth) x = evt.clientX - tipW - 14;
      if (y < pad) y = evt.clientY + 18;
      tooltipEl.style.transform = 'translate3d(' + Math.round(x) + 'px,' + Math.round(y) + 'px,0)';
    }

    function hideTip() {
      if (!tooltipEl) return;
      tooltipEl.classList.remove('is-visible');
      tooltipEl.setAttribute('aria-hidden', 'true');
    }

    container.querySelectorAll('[data-tip-title]').forEach(function (el) {
      el.addEventListener('mouseenter', function (e) { showTip(el, e); });
      el.addEventListener('mousemove', positionTip);
      el.addEventListener('mouseleave', hideTip);
    });

    /* Scope & Range Switches */
    container.querySelectorAll('[data-analytics-scope]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        viewState.scope = btn.getAttribute('data-analytics-scope');
        viewState.activePieIdx = null;
        viewState.animNonce++;
        renderAnalytics(container);
      });
    });

    container.querySelectorAll('[data-analytics-range]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var r = btn.getAttribute('data-analytics-range');
        viewState.range = r;
        var num = r.replace('d', '');
        viewState.dateRange = { preset: num, label: 'Last ' + num + ' Days', startDate: '', endDate: '' };
        viewState.animNonce++;
        renderAnalytics(container);
      });
    });

    UI.bindDateRangeControl(container, function (nextDr) {
      viewState.dateRange = nextDr;
      if (nextDr.preset === '1' || nextDr.preset === '7') viewState.range = '7d';
      else if (nextDr.preset === '30' || nextDr.preset === 'all') viewState.range = '30d';
      else viewState.range = '14d';
      viewState.animNonce++;
      renderAnalytics(container);
    });

    var replayBtn = container.querySelector('[data-replay-charts]');
    if (replayBtn) {
      replayBtn.addEventListener('click', function () {
        viewState.animNonce++;
        renderAnalytics(container);
      });
    }

    /* Pie Metric Tabs & Slice Click Isolation */
    container.querySelectorAll('[data-pie-metric]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        viewState.pieMetric = btn.getAttribute('data-pie-metric');
        viewState.activePieIdx = null;
        renderAnalytics(container);
      });
    });

    container.querySelectorAll('[data-pie-idx], [data-pie-legend]').forEach(function (el) {
      el.addEventListener('click', function () {
        var idx = Number(el.getAttribute('data-pie-idx') !== null ? el.getAttribute('data-pie-idx') : el.getAttribute('data-pie-legend'));
        viewState.activePieIdx = viewState.activePieIdx === idx ? null : idx;
        renderAnalytics(container);
      });
    });

    /* Bar Mode Toggle */
    container.querySelectorAll('[data-bar-mode]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        viewState.barMode = btn.getAttribute('data-bar-mode');
        renderAnalytics(container);
      });
    });

    /* Line Series Toggles */
    container.querySelectorAll('[data-toggle-series]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var key = btn.getAttribute('data-toggle-series');
        var enabledCount = Object.keys(viewState.lineSeries).filter(function (k) { return viewState.lineSeries[k]; }).length;
        if (viewState.lineSeries[key] && enabledCount <= 1) {
          UI.toast('Keep at least one telemetry series active', 'paper');
          return;
        }
        viewState.lineSeries[key] = !viewState.lineSeries[key];
        renderAnalytics(container);
      });
    });

    /* Horizontal Bar Click Navigation */
    container.querySelectorAll('[data-nav-target]').forEach(function (el) {
      el.addEventListener('click', function () {
        var target = el.getAttribute('data-nav-target');
        if (target && global.LoamApp) global.LoamApp.navigate(target);
      });
    });

    /* Export Telemetry CSV */
    var exportBtn = container.querySelector('[data-export-analytics-csv]');
    if (exportBtn) {
      exportBtn.addEventListener('click', function () {
        var rows = st.tenants.map(function (t) {
          return [
            t.name,
            t.plan,
            t.region,
            t.mrr,
            t.quotas.api.used,
            t.quotas.api.limit,
            t.quotas.storage.used,
            t.quotas.storage.limit,
            t.p95LatencyMs,
            t.uptimePct
          ];
        });
        UI.exportCsv(
          'analytics-' + viewState.range + '.csv',
          ['organization', 'plan', 'region', 'mrr_usd', 'api_used', 'api_limit', 'storage_gb_used', 'storage_gb_limit', 'p95_latency_ms', 'uptime_pct'],
          rows
        );
      });
    }
  }

  global.LOAM_VIEWS.analytics = renderAnalytics;
})(window);
