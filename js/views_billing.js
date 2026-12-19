/* ==========================================================================
   Loam — View 8: Billing & Subscriptions
   Current plan & interactive seat/cycle estimator, payment method & billing
   profile management, metered usage breakdown, and filterable invoice history
   with slide-over Invoice Receipt Drawer and RFC-4180 CSV export.
   ========================================================================== */

(function (global) {
  'use strict';

  global.LOAM_VIEWS = global.LOAM_VIEWS || {};

  var PLAN_TIERS = [
    { id: 'Growth',     baseMonthly: 2400,  includedSeats: 15,  apiCap: '2M req/mo',  desc: 'Foundational RBAC, 90-day audit retention, and 2 environments.' },
    { id: 'Scale',      baseMonthly: 6800,  includedSeats: 30,  apiCap: '5M req/mo',  desc: 'Custom roles, staged rollouts, webhook replays, and SCIM sync.' },
    { id: 'Enterprise', baseMonthly: 18400, includedSeats: 60,  apiCap: '15M req/mo', desc: 'Dedicated data residency, SAML SSO enforcement, and 365-day SIEM.' }
  ];

  var viewState = {
    invoiceSearch: '',
    invoiceStatus: 'all',
    invoiceScope: 'all',
    page: 1,
    pageSize: 5,
    draftTenantId: null,
    draftPlan: 'Enterprise',
    draftCycle: 'annual',
    draftSeats: 60
  };

  function estimateMonthly(planId, cycle, seats) {
    var tier = PLAN_TIERS.find(function (t) { return t.id === planId; }) || PLAN_TIERS[1];
    var extraSeats = Math.max(0, Number(seats) - tier.includedSeats);
    var gross = tier.baseMonthly + extraSeats * 45;
    return cycle === 'annual' ? Math.round(gross * 0.85) : gross;
  }

  function syncDraftWithTenant(tenant, prof) {
    if (viewState.draftTenantId !== tenant.id) {
      viewState.draftTenantId = tenant.id;
      viewState.draftPlan = tenant.plan;
      viewState.draftCycle = prof.cycle || 'monthly';
      viewState.draftSeats = tenant.seatLimit;
    }
  }

  function openChangePlanModal(tenant, prof, onDone) {
    var UI = global.LoamUI;
    var Store = global.LoamStore;
    var chosenPlan = viewState.draftPlan || tenant.plan;
    var chosenCycle = viewState.draftCycle || prof.cycle || 'monthly';
    var chosenSeats = Number(viewState.draftSeats) || tenant.seatLimit;

    function renderModalContent() {
      var monthlyEst = estimateMonthly(chosenPlan, chosenCycle, chosenSeats);
      var annualSavings = chosenCycle === 'annual'
        ? (estimateMonthly(chosenPlan, 'monthly', chosenSeats) - monthlyEst) * 12
        : 0;

      var cardsHtml = PLAN_TIERS.map(function (t) {
        var active = t.id === chosenPlan;
        var price = chosenCycle === 'annual' ? Math.round(t.baseMonthly * 0.85) : t.baseMonthly;
        return (
          '<button type="button" class="card-soil stack-xs" data-pick-plan="' + t.id + '" style="text-align:left;border:1.5px solid ' + (active ? 'var(--chartreuse)' : 'var(--hairline)') + ';padding:18px;">' +
            '<div class="row-between" style="align-items:center;">' +
              '<span style="font-weight:700;font-size:16px;color:var(--bone);">' + t.id + '</span>' +
              (active ? '<span class="chip chip--chartreuse">Selected</span>' : '') +
            '</div>' +
            '<div class="title-md tabular" style="color:var(--bone);">' + UI.formatMoney(price) + '<span class="body-sm">/mo</span></div>' +
            '<div class="body-sm mono">' + t.includedSeats + ' seats · ' + t.apiCap + '</div>' +
            '<p class="body-sm">' + UI.esc(t.desc) + '</p>' +
          '</button>'
        );
      }).join('');

      var html =
        '<div class="stack-md">' +
          '<div class="row-between" style="align-items:center;">' +
            '<span class="body-muted">Select tier and billing cadence for <strong>' + UI.esc(tenant.name) + '</strong>.</span>' +
            '<div class="segmented">' +
              '<button type="button" class="segmented__tab' + (chosenCycle === 'monthly' ? ' is-active' : '') + '" data-pick-cycle="monthly">Monthly</button>' +
              '<button type="button" class="segmented__tab' + (chosenCycle === 'annual' ? ' is-active' : '') + '" data-pick-cycle="annual">Annual (−15%)</button>' +
            '</div>' +
          '</div>' +
          '<div class="grid-3" style="gap:14px;">' + cardsHtml + '</div>' +
          '<div class="card-soil stack-sm" style="border:1px solid var(--hairline);">' +
            '<div class="row-between" style="align-items:center;">' +
              '<label for="modal-seat-slider" style="font-weight:600;font-size:14px;">Licensed Seat Allocation</label>' +
              '<span class="mono" style="font-size:14px;color:var(--chartreuse);font-weight:600;" id="modal-seat-val">' + chosenSeats + ' seats</span>' +
            '</div>' +
            '<input id="modal-seat-slider" class="rollout-slider" type="range" min="10" max="150" step="5" value="' + chosenSeats + '" />' +
            '<div class="row-between" style="align-items:baseline;padding-top:6px;border-top:1px solid var(--hairline);">' +
              '<span class="body-sm">New recurring total (' + chosenCycle + ')' + (annualSavings > 0 ? ' · Saving ' + UI.formatMoney(annualSavings) + '/yr' : '') + '</span>' +
              '<span class="title-md tabular" style="color:var(--chartreuse);">' + UI.formatMoney(monthlyEst) + '/mo</span>' +
            '</div>' +
          '</div>' +
          '<div class="row-between" style="align-items:center;">' +
            '<button type="button" class="pill-btn" data-close-modal>Cancel</button>' +
            UI.splitCta({ label: 'Apply Plan Change', variant: 'chartreuse', iconName: 'check', attrs: 'data-apply-plan' }) +
          '</div>' +
        '</div>';

      var panel = UI.openModal(html, { title: 'Manage Subscription Plan', wide: true });
      if (!panel) return;

      panel.querySelectorAll('[data-pick-plan]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          chosenPlan = btn.getAttribute('data-pick-plan');
          var tier = PLAN_TIERS.find(function (t) { return t.id === chosenPlan; });
          if (tier && chosenSeats < tier.includedSeats) chosenSeats = tier.includedSeats;
          renderModalContent();
        });
      });

      panel.querySelectorAll('[data-pick-cycle]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          chosenCycle = btn.getAttribute('data-pick-cycle');
          renderModalContent();
        });
      });

      var slider = panel.querySelector('#modal-seat-slider');
      if (slider) {
        slider.addEventListener('input', function () {
          chosenSeats = Number(slider.value);
          renderModalContent();
        });
      }

      var applyBtn = panel.querySelector('[data-apply-plan]');
      if (applyBtn) {
        applyBtn.addEventListener('click', function () {
          Store.changeTenantPlan(tenant.id, chosenPlan, chosenCycle, chosenSeats);
          viewState.draftPlan = chosenPlan;
          viewState.draftCycle = chosenCycle;
          viewState.draftSeats = chosenSeats;
          UI.closeModal();
          global.LoamApp.rerender();
          UI.toast('Updated ' + tenant.name + ' to ' + chosenPlan + ' (' + chosenSeats + ' seats)', 'chartreuse');
          if (typeof onDone === 'function') onDone();
        });
      }
    }

    renderModalContent();
  }

  function openPaymentMethodModal(tenant, prof) {
    var UI = global.LoamUI;
    var Store = global.LoamStore;
    var html =
      '<form id="loam-card-form" class="stack-md">' +
        '<div class="grid-2">' +
          '<div class="field-group">' +
            '<label for="pm-brand" class="caps-label">Payment Method Type</label>' +
            '<select id="pm-brand" class="select-input">' +
              ['Corporate Card', 'ACH Direct Debit', 'Wire Transfer'].map(function (b) {
                return '<option value="' + b + '"' + (prof.cardBrand === b ? ' selected' : '') + '>' + b + '</option>';
              }).join('') +
            '</select>' +
          '</div>' +
          '<div class="field-group">' +
            '<label for="pm-last4" class="caps-label">Last 4 Digits</label>' +
            '<input id="pm-last4" class="pill-input mono" type="text" maxlength="4" pattern="[0-9]{4}" required value="' + UI.esc(prof.cardLast4) + '" />' +
          '</div>' +
        '</div>' +
        '<div class="grid-2">' +
          '<div class="field-group">' +
            '<label for="pm-exp" class="caps-label">Expiration (MM/YYYY)</label>' +
            '<input id="pm-exp" class="pill-input mono" type="text" required value="' + UI.esc(prof.cardExp) + '" />' +
          '</div>' +
          '<div class="field-group">' +
            '<label for="pm-tax" class="caps-label">Tax / VAT ID</label>' +
            '<input id="pm-tax" class="pill-input mono" type="text" value="' + UI.esc(prof.taxId) + '" />' +
          '</div>' +
        '</div>' +
        '<div class="row-between" style="align-items:center;padding-top:6px;">' +
          '<button type="button" class="pill-btn" data-close-modal>Cancel</button>' +
          UI.splitCta({ label: 'Save Payment Method', variant: 'chartreuse', type: 'submit' }) +
        '</div>' +
      '</form>';

    var panel = UI.openModal(html, { title: 'Update Payment Method' });
    if (!panel) return;

    var form = panel.querySelector('#loam-card-form');
    if (form) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        Store.updateBillingProfile(tenant.id, {
          cardBrand: form.querySelector('#pm-brand').value,
          cardLast4: form.querySelector('#pm-last4').value.trim().slice(-4) || prof.cardLast4,
          cardExp: form.querySelector('#pm-exp').value.trim() || prof.cardExp,
          taxId: form.querySelector('#pm-tax').value.trim()
        });
        UI.closeModal();
        global.LoamApp.rerender();
        UI.toast('Updated payment method for ' + tenant.name, 'chartreuse');
      });
    }
  }

  function openInvoiceDrawer(invoiceId) {
    var Store = global.LoamStore;
    var UI = global.LoamUI;
    var st = Store.getState();
    var inv = st.invoices.find(function (i) { return i.id === invoiceId; });
    if (!inv) return;
    var tenant = Store.getTenant(inv.tenantId);
    var prof = Store.getBillingProfile(inv.tenantId);

    var itemsHtml = (inv.lineItems || []).map(function (li) {
      return (
        '<div class="row-between" style="padding:12px 0;border-bottom:1px solid var(--hairline);align-items:center;">' +
          '<div class="stack-xs" style="gap:2px;">' +
            '<span style="font-weight:600;font-size:14px;">' + UI.esc(li.desc) + '</span>' +
            '<span class="body-sm mono">Qty ' + li.qty + '</span>' +
          '</div>' +
          '<span class="mono" style="font-weight:600;font-size:14px;">' + UI.formatMoney(li.total) + '</span>' +
        '</div>'
      );
    }).join('');

    var html =
      '<div class="row-between" style="align-items:center;">' +
        '<span class="chip ' + (inv.status === 'Paid' ? 'chip--chartreuse' : 'chip--terracotta') + '">' + UI.esc(inv.status) + '</span>' +
        '<span class="mono body-sm">Issued ' + UI.esc(inv.date) + '</span>' +
      '</div>' +

      '<div class="card-soil grid-2" style="gap:14px;border:1px solid var(--hairline);">' +
        '<div class="stack-xs"><span class="caps-label">Billed Organization</span><span style="font-weight:700;">' + UI.esc(tenant ? tenant.name : inv.tenantId) + '</span></div>' +
        '<div class="stack-xs"><span class="caps-label">Plan &amp; Seats</span><span class="body-sm">' + UI.esc(inv.plan) + ' · ' + inv.seats + ' seats</span></div>' +
        '<div class="stack-xs"><span class="caps-label">Payment Method</span><span class="mono body-sm">' + UI.esc(prof.cardBrand) + ' •••• ' + UI.esc(prof.cardLast4) + '</span></div>' +
        '<div class="stack-xs"><span class="caps-label">Tax ID</span><span class="mono body-sm">' + UI.esc(prof.taxId) + '</span></div>' +
      '</div>' +

      '<div class="stack-xs">' +
        '<span class="caps-label">Itemized Charges</span>' +
        itemsHtml +
        '<div class="row-between" style="padding-top:14px;align-items:baseline;">' +
          '<span style="font-weight:700;font-size:16px;">Total Due</span>' +
          '<span class="title-lg tabular" style="color:var(--chartreuse);">' + UI.formatMoney(inv.amount) + '</span>' +
        '</div>' +
      '</div>' +

      '<div class="row-between" style="align-items:center;margin-top:auto;padding-top:16px;border-top:1px solid var(--hairline);">' +
        '<button type="button" class="pill-btn" data-download-receipt>' + UI.icon('download', 14) + '<span>Export Receipt CSV</span></button>' +
        (inv.status !== 'Paid'
          ? UI.splitCta({ label: 'Mark Paid', variant: 'chartreuse', iconName: 'check', attrs: 'data-mark-inv-paid' })
          : '<span class="body-sm mono">Settled via ' + UI.esc(prof.cardBrand) + ' ' + UI.esc(prof.cardLast4) + '</span>') +
      '</div>';

    var drawer = UI.openDrawer(html, { title: inv.number });
    if (!drawer) return;

    var dlBtn = drawer.querySelector('[data-download-receipt]');
    if (dlBtn) {
      dlBtn.addEventListener('click', function () {
        var rows = (inv.lineItems || []).map(function (li) {
          return [inv.number, inv.date, tenant ? tenant.name : inv.tenantId, li.desc, li.qty, li.total, inv.status];
        });
        UI.exportCsv(inv.number.toLowerCase() + '.csv', ['invoice', 'date', 'organization', 'description', 'qty', 'amount_usd', 'status'], rows);
      });
    }

    var paidBtn = drawer.querySelector('[data-mark-inv-paid]');
    if (paidBtn) {
      paidBtn.addEventListener('click', function () {
        Store.markInvoicePaid(inv.id);
        UI.closeModal();
        global.LoamApp.rerender();
        UI.toast('Marked ' + inv.number + ' as Paid (audit event recorded)', 'chartreuse');
      });
    }
  }

  function renderBilling(container) {
    var Store = global.LoamStore;
    var UI = global.LoamUI;
    var st = Store.getState();
    var tenant = Store.getActiveTenant();
    var prof = Store.getBillingProfile(tenant.id);
    syncDraftWithTenant(tenant, prof);

    var members = Store.getTenantMembers(tenant.id);
    var activeMembers = members.filter(function (m) { return m.status === 'Active'; }).length;
    var seatPct = Math.min(100, Math.round((activeMembers / Math.max(1, tenant.seatLimit)) * 100));
    var annualRunRate = tenant.mrr * 12;
    var openInvCount = st.invoices.filter(function (i) { return i.status !== 'Paid'; }).length;

    var estMonthly = estimateMonthly(viewState.draftPlan, viewState.draftCycle, viewState.draftSeats);
    var monthlyWithoutDisc = estimateMonthly(viewState.draftPlan, 'monthly', viewState.draftSeats);
    var estAnnualSavings = viewState.draftCycle === 'annual' ? (monthlyWithoutDisc - estMonthly) * 12 : 0;
    var hasEstimateChange = (
      viewState.draftPlan !== tenant.plan ||
      viewState.draftCycle !== prof.cycle ||
      Number(viewState.draftSeats) !== Number(tenant.seatLimit)
    );

    /* Filter invoices */
    var filteredInvoices = st.invoices.filter(function (inv) {
      if (viewState.invoiceScope === 'active' && inv.tenantId !== tenant.id) return false;
      if (viewState.invoiceStatus !== 'all' && inv.status !== viewState.invoiceStatus) return false;
      if (viewState.invoiceSearch.trim()) {
        var q = viewState.invoiceSearch.trim().toLowerCase();
        var t = Store.getTenant(inv.tenantId);
        var hay = (inv.number + ' ' + inv.plan + ' ' + inv.status + ' ' + inv.date + ' ' + (t ? t.name : '')).toLowerCase();
        if (hay.indexOf(q) === -1) return false;
      }
      return true;
    });

    var totalPages = Math.max(1, Math.ceil(filteredInvoices.length / viewState.pageSize));
    if (viewState.page > totalPages) viewState.page = totalPages;
    var pagedInvoices = filteredInvoices.slice((viewState.page - 1) * viewState.pageSize, viewState.page * viewState.pageSize);

    var invoiceRowsHtml = pagedInvoices.map(function (inv) {
      var t = Store.getTenant(inv.tenantId);
      var statusChip = inv.status === 'Paid'
        ? '<span class="chip chip--chartreuse">Paid</span>'
        : '<span class="chip chip--terracotta">' + UI.esc(inv.status) + '</span>';
      return (
        '<tr class="is-clickable" data-open-invoice="' + UI.esc(inv.id) + '">' +
          '<td class="mono" style="font-weight:600;">' + UI.esc(inv.number) + '</td>' +
          '<td>' + UI.esc(t ? t.name : inv.tenantId) + '</td>' +
          '<td class="mono" style="font-size:12.5px;">' + UI.esc(inv.date) + '</td>' +
          '<td>' + UI.esc(inv.plan) + ' <span class="body-sm">(' + inv.seats + ' seats)</span></td>' +
          '<td class="is-right tabular">' + (inv.overage ? UI.formatMoney(inv.overage) : '—') + '</td>' +
          '<td class="is-right tabular" style="font-weight:700;">' + UI.formatMoney(inv.amount) + '</td>' +
          '<td>' + statusChip + '</td>' +
          '<td class="is-right"><button type="button" class="pill-btn pill-btn--sm" data-open-invoice="' + UI.esc(inv.id) + '">Receipt</button></td>' +
        '</tr>'
      );
    }).join('');

    container.innerHTML =
      '<div class="view-stack">' +
        /* Consistent Header Card */
        '<section class="surface surface-moss">' +
          '<div class="row-between" style="align-items:flex-end;">' +
            '<div class="stack-sm">' +
              '<h1 class="display-h1">Billing &amp; Subscriptions</h1>' +
              '<p class="body-muted measure">Manage subscription tiers, model seat and billing-cycle changes, update payment profiles, and inspect itemized invoices for <strong>' + UI.esc(tenant.name) + '</strong>.</p>' +
            '</div>' +
            '<div class="row-center">' +
              UI.splitCta({ label: 'Change Plan', variant: 'chartreuse', iconName: 'billing', attrs: 'data-open-plan-modal' }) +
            '</div>' +
          '</div>' +
        '</section>' +

        /* 4-Column Uniform Dark Moss KPI Strip */
        '<section class="grid-4" aria-label="Billing metrics">' +
          '<div class="metric-tile">' +
            '<span class="caps-label">Current Monthly Spend</span>' +
            '<span class="metric-value">' + UI.formatMoney(tenant.mrr) + '</span>' +
            '<span class="body-sm">' + UI.esc(tenant.plan) + ' · ' + (prof.cycle === 'annual' ? 'Annual (−15%)' : 'Monthly') + '</span>' +
          '</div>' +
          '<div class="metric-tile">' +
            '<span class="caps-label">Annualized Run Rate</span>' +
            '<span class="metric-value">' + UI.formatMoney(annualRunRate) + '</span>' +
            '<span class="body-sm">' + UI.esc(tenant.name) + ' commitment</span>' +
          '</div>' +
          '<div class="metric-tile">' +
            '<span class="caps-label">Seat Utilization</span>' +
            '<span class="metric-value">' + seatPct + '%</span>' +
            '<span class="body-sm tabular">' + activeMembers + ' active of ' + tenant.seatLimit + ' licensed</span>' +
          '</div>' +
          '<div class="metric-tile">' +
            '<span class="caps-label">Next Renewal Date</span>' +
            '<span class="metric-value" style="font-size:clamp(24px,2vw,32px);">' + UI.esc(prof.nextRenewal) + '</span>' +
            '<span class="body-sm">' + (openInvCount > 0 ? openInvCount + ' open invoice across orgs' : 'All invoices settled') + '</span>' +
          '</div>' +
        '</section>' +

        /* Equal-Height Split Row: Seat & Plan Estimator (Paper) + Payment & Billing Profile (Paper) */
        '<section class="split-2col">' +
          '<div class="surface surface-paper stack-md">' +
            '<div class="row-between" style="align-items:center;">' +
              '<div class="stack-xs" style="gap:2px;">' +
                '<h2 class="title-lg">Plan &amp; Seat Estimator</h2>' +
                '<span class="body-sm">Preview tier upgrades, annual savings, and seat capacity before committing</span>' +
              '</div>' +
              '<div class="segmented">' +
                '<button type="button" class="segmented__tab' + (viewState.draftCycle === 'monthly' ? ' is-active' : '') + '" data-est-cycle="monthly">Monthly</button>' +
                '<button type="button" class="segmented__tab' + (viewState.draftCycle === 'annual' ? ' is-active' : '') + '" data-est-cycle="annual">Annual (−15%)</button>' +
              '</div>' +
            '</div>' +

            '<div class="grid-3" style="gap:12px;">' +
              PLAN_TIERS.map(function (t) {
                var selected = viewState.draftPlan === t.id;
                var rate = viewState.draftCycle === 'annual' ? Math.round(t.baseMonthly * 0.85) : t.baseMonthly;
                return (
                  '<button type="button" class="card-soil stack-xs" data-est-plan="' + t.id + '" style="text-align:left;padding:18px;border:1.5px solid ' + (selected ? 'var(--oxblood)' : 'transparent') + ';">' +
                    '<div class="row-between" style="align-items:center;">' +
                      '<span style="font-weight:700;font-size:15px;color:var(--soil);">' + t.id + '</span>' +
                      (tenant.plan === t.id ? '<span class="chip chip--chartreuse">Active</span>' : '') +
                    '</div>' +
                    '<div class="title-md tabular" style="color:var(--soil);">' + UI.formatMoney(rate) + '<span class="body-sm">/mo</span></div>' +
                    '<span class="body-sm mono">' + t.includedSeats + ' seats · ' + t.apiCap + '</span>' +
                  '</button>'
                );
              }).join('') +
            '</div>' +

            '<div class="card-soil stack-sm" style="padding:20px 24px;margin-top:auto;">' +
              '<div class="row-between" style="align-items:center;">' +
                '<label for="billing-seat-slider" style="font-weight:700;font-size:14.5px;color:var(--soil);">Licensed Seats</label>' +
                '<span class="mono" style="font-weight:600;color:var(--oxblood);" id="billing-seat-readout">' + viewState.draftSeats + ' seats</span>' +
              '</div>' +
              '<input id="billing-seat-slider" class="rollout-slider" type="range" min="10" max="150" step="5" value="' + viewState.draftSeats + '" />' +
              '<div class="row-between" style="align-items:center;padding-top:10px;border-top:1px solid var(--border-subtle);">' +
                '<div class="stack-xs" style="gap:2px;">' +
                  '<span class="body-sm">Estimated monthly total' + (estAnnualSavings > 0 ? ' · Saves ' + UI.formatMoney(estAnnualSavings) + '/yr' : '') + '</span>' +
                  '<span class="title-lg tabular" style="color:var(--soil);">' + UI.formatMoney(estMonthly) + '<span class="body-sm">/mo</span></span>' +
                '</div>' +
                UI.splitCta({ label: hasEstimateChange ? 'Commit Changes' : 'Current Plan', variant: 'chartreuse', size: 'sm', attrs: 'data-commit-estimate' + (hasEstimateChange ? '' : ' disabled') }) +
              '</div>' +
            '</div>' +
          '</div>' +

          '<div class="surface surface-paper stack-md">' +
            '<div class="row-between" style="align-items:center;">' +
              '<h2 class="title-lg">Payment &amp; Tax Profile</h2>' +
              '<button type="button" class="pill-btn pill-btn--sm" data-open-card-modal>Update Card</button>' +
            '</div>' +

            '<div class="card-soil row-between" style="align-items:center;border:1px solid var(--border-subtle);">' +
              '<div class="stack-xs" style="gap:3px;">' +
                '<span class="caps-label">Primary Payment Method</span>' +
                '<div style="font-weight:700;font-size:17px;">' + UI.esc(prof.cardBrand) + ' ending in <span class="mono">' + UI.esc(prof.cardLast4) + '</span></div>' +
                '<span class="body-sm mono">Expires ' + UI.esc(prof.cardExp) + ' · Auto-pay enabled</span>' +
              '</div>' +
              '<span class="chip chip--chartreuse">Verified</span>' +
            '</div>' +

            '<form id="billing-profile-form" class="stack-md" style="flex:1 1 auto;">' +
              '<div class="field-group">' +
                '<label for="bp-email" class="caps-label">Invoice &amp; Receipt Email</label>' +
                '<input id="bp-email" class="pill-input" type="email" required value="' + UI.esc(prof.billingEmail) + '" />' +
              '</div>' +
              '<div class="field-group">' +
                '<label for="bp-tax" class="caps-label">Corporate Tax / VAT Identifier</label>' +
                '<input id="bp-tax" class="pill-input mono" type="text" value="' + UI.esc(prof.taxId) + '" />' +
              '</div>' +
              '<div class="row-between" style="align-items:center;margin-top:auto;padding-top:12px;border-top:1px solid var(--border-subtle);">' +
                '<span class="body-sm">Changes are logged to the immutable audit trail</span>' +
                UI.splitCta({ label: 'Save Profile', variant: 'chartreuse', size: 'sm', type: 'submit' }) +
              '</div>' +
            '</form>' +
          '</div>' +
        '</section>' +

        /* Invoice History Table */
        '<section class="surface surface-paper stack-md">' +
          '<div class="row-between" style="align-items:center;">' +
            '<h2 class="title-lg">Invoice History</h2>' +
            '<button type="button" class="pill-btn pill-btn--sm" data-export-invoices>' + UI.icon('download', 13) + '<span>Export CSV (' + filteredInvoices.length + ')</span></button>' +
          '</div>' +

          '<div class="toolbar-row">' +
            '<div class="toolbar-filters">' +
              '<div class="search-box" style="max-width:260px;">' +
                '<span class="search-box__icon">' + UI.icon('search', 14) + '</span>' +
                '<input id="inv-search" class="pill-input" type="search" placeholder="Search invoice #, org, plan..." value="' + UI.esc(viewState.invoiceSearch) + '" />' +
              '</div>' +
              '<select id="inv-status" class="select-input" style="width:auto;min-width:140px;">' +
                '<option value="all"' + (viewState.invoiceStatus === 'all' ? ' selected' : '') + '>All Statuses</option>' +
                '<option value="Paid"' + (viewState.invoiceStatus === 'Paid' ? ' selected' : '') + '>Paid</option>' +
                '<option value="Open"' + (viewState.invoiceStatus === 'Open' ? ' selected' : '') + '>Open</option>' +
              '</select>' +
            '</div>' +
            '<div class="segmented">' +
              '<button type="button" class="segmented__tab' + (viewState.invoiceScope === 'all' ? ' is-active' : '') + '" data-inv-scope="all">All Orgs</button>' +
              '<button type="button" class="segmented__tab' + (viewState.invoiceScope === 'active' ? ' is-active' : '') + '" data-inv-scope="active">' + UI.esc(tenant.name) + '</button>' +
            '</div>' +
          '</div>' +

          (pagedInvoices.length
            ? '<div class="table-wrap">' +
                '<table class="data-table">' +
                  '<thead>' +
                    '<tr>' +
                      '<th>Invoice #</th>' +
                      '<th>Organization</th>' +
                      '<th>Issued Date</th>' +
                      '<th>Plan</th>' +
                      '<th class="is-right">Overage</th>' +
                      '<th class="is-right">Total</th>' +
                      '<th>Status</th>' +
                      '<th class="is-right">Receipt</th>' +
                    '</tr>' +
                  '</thead>' +
                  '<tbody>' + invoiceRowsHtml + '</tbody>' +
                '</table>' +
              '</div>' +
              UI.renderPagination(filteredInvoices.length, viewState.page, viewState.pageSize)
            : '<div class="empty-state"><div class="title-md">No invoices match your filter</div><p class="body-muted">Try switching to All Orgs or clearing the search field.</p></div>') +
        '</section>' +
      '</div>';

    /* Bindings */
    var openPlanBtn = container.querySelector('[data-open-plan-modal]');
    if (openPlanBtn) openPlanBtn.addEventListener('click', function () { openChangePlanModal(tenant, prof); });

    var openCardBtn = container.querySelector('[data-open-card-modal]');
    if (openCardBtn) openCardBtn.addEventListener('click', function () { openPaymentMethodModal(tenant, prof); });

    container.querySelectorAll('[data-est-cycle]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        viewState.draftCycle = btn.getAttribute('data-est-cycle');
        renderBilling(container);
      });
    });

    container.querySelectorAll('[data-est-plan]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        viewState.draftPlan = btn.getAttribute('data-est-plan');
        var tier = PLAN_TIERS.find(function (t) { return t.id === viewState.draftPlan; });
        if (tier && viewState.draftSeats < tier.includedSeats) viewState.draftSeats = tier.includedSeats;
        renderBilling(container);
      });
    });

    var seatSlider = container.querySelector('#billing-seat-slider');
    if (seatSlider) {
      seatSlider.addEventListener('input', function () {
        viewState.draftSeats = Number(seatSlider.value);
        renderBilling(container);
      });
    }

    var commitBtn = container.querySelector('[data-commit-estimate]');
    if (commitBtn) {
      commitBtn.addEventListener('click', function () {
        Store.changeTenantPlan(tenant.id, viewState.draftPlan, viewState.draftCycle, viewState.draftSeats);
        global.LoamApp.rerender();
        UI.toast('Updated subscription to ' + viewState.draftPlan + ' (' + viewState.draftSeats + ' seats)', 'chartreuse');
      });
    }

    var profileForm = container.querySelector('#billing-profile-form');
    if (profileForm) {
      profileForm.addEventListener('submit', function (e) {
        e.preventDefault();
        Store.updateBillingProfile(tenant.id, {
          billingEmail: profileForm.querySelector('#bp-email').value.trim(),
          taxId: profileForm.querySelector('#bp-tax').value.trim()
        });
        UI.toast('Saved billing profile for ' + tenant.name, 'chartreuse');
      });
    }

    var invSearch = container.querySelector('#inv-search');
    if (invSearch) {
      invSearch.addEventListener('input', function () {
        viewState.invoiceSearch = invSearch.value;
        viewState.page = 1;
        renderBilling(container);
        var next = container.querySelector('#inv-search');
        if (next) {
          next.focus();
          next.setSelectionRange(next.value.length, next.value.length);
        }
      });
    }

    var invStatus = container.querySelector('#inv-status');
    if (invStatus) {
      invStatus.addEventListener('change', function () {
        viewState.invoiceStatus = invStatus.value;
        viewState.page = 1;
        renderBilling(container);
      });
    }

    container.querySelectorAll('[data-inv-scope]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        viewState.invoiceScope = btn.getAttribute('data-inv-scope');
        viewState.page = 1;
        renderBilling(container);
      });
    });

    container.querySelectorAll('[data-open-invoice]').forEach(function (el) {
      el.addEventListener('click', function (e) {
        e.stopPropagation();
        openInvoiceDrawer(el.getAttribute('data-open-invoice'));
      });
    });

    container.querySelectorAll('[data-page-nav]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        viewState.page = Math.max(1, Number(btn.getAttribute('data-page-nav')) || 1);
        renderBilling(container);
      });
    });

    var pageSizeSel = container.querySelector('[data-page-size]');
    if (pageSizeSel) {
      pageSizeSel.addEventListener('change', function () {
        viewState.pageSize = Number(pageSizeSel.value) || 5;
        viewState.page = 1;
        renderBilling(container);
      });
    }

    var exportBtn = container.querySelector('[data-export-invoices]');
    if (exportBtn) {
      exportBtn.addEventListener('click', function () {
        var rows = filteredInvoices.map(function (inv) {
          var t = Store.getTenant(inv.tenantId);
          return [inv.number, t ? t.name : inv.tenantId, inv.date, inv.plan, inv.seats, inv.overage, inv.amount, inv.status];
        });
        UI.exportCsv('invoices.csv', ['invoice_number', 'organization', 'date', 'plan', 'seats', 'overage_usd', 'total_usd', 'status'], rows);
      });
    }
  }

  global.LOAM_VIEWS.billing = renderBilling;
})(window);
