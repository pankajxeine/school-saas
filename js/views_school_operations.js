/* Operations pages: finance, canteen, library, transport, hostel, inventory */
(function (root) {
  'use strict';

  var U = root.SchoolUI;
  var S = root.SchoolStore;
  var R = root.SchoolRules;
  var canteenSelectedStudent = null;

  function renderFinance() {
    var invoices = S.byCampus(S.getState().invoices);
    var expenses = S.byCampus(S.getState().expenses);
    var billed = invoices.reduce(function (s, i) { return s + i.totalAmount; }, 0);
    var collected = invoices.reduce(function (s, i) { return s + i.paidAmount; }, 0);
    var overdueCount = invoices.filter(function (i) { return R.deriveInvoiceStatus(i, S.TODAY) === 'overdue'; }).length;

    return (
      U.pageHeader({
        eyebrow: 'Finance<span class="meta-sep">·</span>finance.invoice · finance.payment_allocation · finance.expense',
        title: 'Fees, Invoices & Expenses',
        sub: 'Live invoice status derived via finance.fn_invoice_status (paid, partially_paid, overdue, issued). Record payments inline.',
      }) +
      U.kpiStrip([
        { label: 'Total Billed', value: U.fmtMoneyShort(billed), delta: invoices.length + ' active invoices' },
        { label: 'Collected', value: U.fmtMoneyShort(collected), delta: billed ? Math.round((collected / billed) * 100) + '% recovery' : '0%', tone: 'ok' },
        { label: 'Outstanding', value: U.fmtMoneyShort(billed - collected), delta: overdueCount + ' overdue invoice(s)', tone: overdueCount > 0 ? 'danger' : 'ok' },
        { label: 'Expenses Logged', value: U.fmtMoneyShort(expenses.reduce(function (s, e) { return s + e.amount; }, 0)), delta: expenses.length + ' purchase vouchers' },
      ]) +
      U.dataView({
        key: 'finance-inv',
        rows: invoices,
        cardTitle: function (r) { return r.studentName + ' · ' + r.number; },
        cardStatus: function (r) { return U.statusText(R.deriveInvoiceStatus(r, S.TODAY)); },
        columns: [
          { label: 'Invoice', render: function (r) { return '<div style="font-weight:600">' + U.esc(r.studentName) + '</div><div class="mono muted" style="font-size:11.5px">' + U.esc(r.number) + '</div>'; } },
          { label: 'Line Item', render: function (r) { return U.esc(r.item); } },
          { label: 'Due On', render: function (r) { return '<span class="mono">' + U.esc(r.dueOn) + '</span>'; } },
          { label: 'Total / Paid', align: 'right', render: function (r) { return '<span class="mono">' + U.fmtMoney(r.paidAmount) + ' / ' + U.fmtMoney(r.totalAmount) + '</span>'; } },
          { label: 'Derived Status', render: function (r) { return U.statusText(R.deriveInvoiceStatus(r, S.TODAY)); } },
          { label: 'Action', isAction: true, align: 'right', render: function (r) {
            var bal = Math.max(0, r.totalAmount - r.paidAmount);
            return bal > 0
              ? '<button class="cg-btn cg-btn-sm cg-btn-primary" data-fin-pay="' + U.esc(r.id) + '" data-bal="' + bal + '">Record Payment</button>'
              : '<span class="muted">Settled</span>';
          }},
        ],
      }) +
      '<section class="cg-card" style="margin-top:16px"><div class="cg-card-head"><div><h2 class="cg-card-title">Campus Expenses</h2><div class="cg-card-sub">finance.expense</div></div></div>' +
      '<div class="row-list">' + expenses.map(function (e) {
        return '<div class="row-item"><div class="row-item-main"><div class="row-item-title">' + U.esc(e.category) + ' · ' + U.esc(e.vendor) + '</div><div class="row-item-sub"><span class="mono">' + U.esc(e.ref) + '</span> · ' + U.esc(e.date) + '</div></div><div style="display:flex;align-items:center;gap:12px"><span class="mono" style="font-weight:600">' + U.fmtMoney(e.amount) + '</span>' + U.statusText(e.status) + '</div></div>';
      }).join('') + '</div></section>'
    );
  }

  function renderCanteen() {
    var students = S.byCampus(S.getState().students);
    if (!canteenSelectedStudent || !students.some(function (s) { return s.id === canteenSelectedStudent; })) {
      canteenSelectedStudent = students[0] ? students[0].id : null;
    }
    var activeStu = students.find(function (s) { return s.id === canteenSelectedStudent; }) || students[0];
    var menu = S.byCampus(S.getState().canteenMenu);
    var wallets = S.byCampus(S.getState().wallets);
    var orders = S.byCampus(S.getState().canteenOrders);
    var activeWallet = activeStu ? wallets.find(function (w) { return w.studentId === activeStu.id; }) : null;

    var selector = students.length ? (
      '<select class="cg-select" id="canteen-stu-select" aria-label="Select patron student">' +
        students.map(function (s) {
          var alg = s.allergens.length ? ' — Allergy: ' + s.allergens.map(function (a) { return a.allergen + ' (' + a.severity + ')'; }).join(', ') : '';
          return '<option value="' + U.esc(s.id) + '"' + (activeStu && s.id === activeStu.id ? ' selected' : '') + '>' + U.esc(s.name + alg) + '</option>';
        }).join('') +
      '</select>'
    ) : '';

    var safetyBanner = activeStu && activeStu.allergens.length
      ? '<div class="cg-banner ' + (activeStu.allergens.some(function (a) { return a.severity === 'anaphylaxis'; }) ? 'cg-banner--danger' : 'cg-banner--warn') + '" style="margin-bottom:16px">' +
          '<span><strong>Patron Allergy Profile (' + U.esc(activeStu.name) + '):</strong> ' + activeStu.allergens.map(function (a) { return U.esc(a.allergen) + ' · ' + U.esc(a.severity); }).join(', ') +
          (activeStu.allergens.some(function (a) { return a.severity === 'anaphylaxis'; }) ? ' — Anaphylaxis items are HARD BLOCKED by trigger.' : ' — Warning requires explicit override.') + '</span>' +
          (activeWallet ? '<span class="mono" style="font-weight:700">Wallet ' + U.fmtMoney(activeWallet.balance) + '</span>' : '') +
        '</div>'
      : '';

    return (
      U.pageHeader({
        eyebrow: 'Canteen (20 Tables)<span class="meta-sep">·</span>canteen.person_allergen · canteen.wallet · canteen.canteen_order',
        title: 'Allergy-Safe Dining & Wallets',
        sub: 'Live allergen conflict enforcement mirrors canteen.tg_canteen_order_validate: anaphylaxis triggers a hard block, milder sensitivities require override.',
        actions: selector,
      }) +
      safetyBanner +
      U.dataView({
        key: 'canteen-menu',
        rows: menu,
        cardTitle: function (r) { return r.name; },
        cardStatus: function (r) {
          var check = activeStu ? R.checkAllergenConflict(r.allergens, activeStu.allergens) : { safe: true };
          if (check.blocked) return U.statusText('anaphylaxis', 'Hard Block');
          if (check.requiresOverride) return U.statusText('severe', 'Warning');
          return U.statusText('available', 'Safe');
        },
        columns: [
          { label: 'Menu Item', render: function (r) { return '<div style="font-weight:600">' + U.esc(r.name) + '</div><div class="muted" style="font-size:11.5px">' + U.esc(r.category) + ' · ' + r.calories + ' kcal</div>'; } },
          { label: 'Allergens', render: function (r) { return r.allergens.length ? U.esc(r.allergens.join(', ')) : '<span class="tone-ok">Allergen-free</span>'; } },
          { label: 'Safety Check', render: function (r) {
            var check = activeStu ? R.checkAllergenConflict(r.allergens, activeStu.allergens) : { safe: true };
            if (check.blocked) return U.statusText('anaphylaxis', 'Blocked (Anaphylaxis)');
            if (check.requiresOverride) return U.statusText('severe', 'Override required');
            return U.statusText('active', 'Safe to order');
          }},
          { label: 'Price', align: 'right', render: function (r) { return '<span class="mono" style="font-weight:600">' + U.fmtMoney(r.price) + '</span>'; } },
          { label: 'Stock', align: 'right', render: function (r) { return '<span class="mono">' + r.available + '</span>'; } },
          { label: 'Order', isAction: true, align: 'right', render: function (r) {
            var check = activeStu ? R.checkAllergenConflict(r.allergens, activeStu.allergens) : { safe: true };
            var label = check.blocked ? 'Test Block' : (check.requiresOverride ? 'Order (Warn)' : 'Order');
            var cls = check.blocked ? 'cg-btn-danger' : 'cg-btn-primary';
            return '<button class="cg-btn cg-btn-sm ' + cls + '" data-canteen-order="' + U.esc(r.id) + '" data-stu="' + U.esc(activeStu ? activeStu.id : '') + '" data-override="' + (check.requiresOverride ? '1' : '0') + '">' + label + '</button>';
          }},
        ],
      }) +
      '<div class="grid-2" style="margin-top:16px">' +
        '<section class="cg-card"><div class="cg-card-head"><div><h2 class="cg-card-title">Recent Orders</h2><div class="cg-card-sub">canteen.canteen_order</div></div></div>' +
          '<div class="row-list">' + (orders.length ? orders.map(function (o) {
            return '<div class="row-item"><div class="row-item-main"><div class="row-item-title">' + U.esc(o.studentName) + ' · ' + U.esc(o.itemName) + '</div><div class="row-item-sub">' + U.esc(o.orderedAt) + ' · ' + U.esc(o.channel) + (o.note ? ' · ' + U.esc(o.note) : '') + '</div></div><div style="display:flex;gap:10px;align-items:center"><span class="mono">' + U.fmtMoney(o.amount) + '</span>' + U.statusText(o.status) + '</div></div>';
          }).join('') : '<p class="muted">No orders yet today.</p>') + '</div></section>' +
        '<section class="cg-card"><div class="cg-card-head"><div><h2 class="cg-card-title">Prepaid Wallets</h2><div class="cg-card-sub">Daily spend limit enforced</div></div></div>' +
          '<div class="row-list">' + wallets.map(function (w) {
            return '<div class="row-item"><div class="row-item-main"><div class="row-item-title">' + U.esc(w.studentName) + '</div><div class="row-item-sub">Spent today ' + U.fmtMoney(w.spentToday) + ' of ' + U.fmtMoney(w.dailyLimit) + ' limit</div></div><div style="display:flex;gap:8px;align-items:center"><span class="mono" style="font-weight:700">' + U.fmtMoney(w.balance) + '</span><button class="cg-btn cg-btn-sm" data-wal-topup="' + U.esc(w.studentId) + '">+$20</button></div></div>';
          }).join('') + '</div></section>' +
      '</div>'
    );
  }

  function renderLibrary() {
    var books = S.byCampus(S.getState().books);
    var loans = S.byCampus(S.getState().loans);
    var students = S.byCampus(S.getState().students);

    return (
      U.pageHeader({
        eyebrow: 'Library<span class="meta-sep">·</span>library.book · library.loan · library.fn_loan_fine',
        title: 'Library Catalog & Circulation',
        sub: 'Manage barcoded copies, issue/return loans, and calculate overdue fines live.',
      }) +
      U.dataView({
        key: 'lib-books',
        rows: books,
        cardTitle: function (r) { return r.title; },
        cardStatus: function (r) { return U.statusText(r.available > 0 ? 'available' : 'low_stock', r.available + '/' + r.totalCopies + ' avail'); },
        columns: [
          { label: 'Title', render: function (r) { return '<div style="font-weight:600">' + U.esc(r.title) + '</div><div class="mono muted" style="font-size:11.5px">' + U.esc(r.isbn) + '</div>'; } },
          { label: 'Author', render: function (r) { return U.esc(r.author); } },
          { label: 'Category', render: function (r) { return U.esc(r.category); } },
          { label: 'Available Copies', align: 'right', render: function (r) { return '<span class="mono" style="font-weight:600">' + r.available + ' / ' + r.totalCopies + '</span>'; } },
          { label: 'Issue', isAction: true, align: 'right', render: function (r) {
            return r.available > 0 && students[0]
              ? '<button class="cg-btn cg-btn-sm cg-btn-primary" data-lib-issue="' + U.esc(r.id) + '" data-stu="' + U.esc(students[0].id) + '">Issue Copy</button>'
              : '<span class="muted">Waitlist</span>';
          }},
        ],
      }) +
      '<section class="cg-card" style="margin-top:16px"><div class="cg-card-head"><div><h2 class="cg-card-title">Active & Returned Loans</h2><div class="cg-card-sub">Overdue fine calculated dynamically per day late</div></div></div>' +
      '<div class="row-list">' + loans.map(function (l) {
        var fine = R.calcLibraryFine(l.dueOn, l.returnedOn || S.TODAY, l.finePerDay);
        return '<div class="row-item"><div class="row-item-main"><div class="row-item-title">' + U.esc(l.title) + ' · ' + U.esc(l.borrower) + '</div><div class="row-item-sub">Due ' + U.esc(l.dueOn) + (l.returnedOn ? ' · Returned ' + U.esc(l.returnedOn) : '') + (fine > 0 ? ' · Fine ' + U.fmtMoney(fine) : '') + '</div></div>' +
          (l.returnedOn ? U.statusText('returned') : '<button class="cg-btn cg-btn-sm" data-lib-return="' + U.esc(l.id) + '">Return Book</button>') + '</div>';
      }).join('') + '</div></section>'
    );
  }

  function renderTransport() {
    var vehicles = S.byCampus(S.getState().vehicles);
    return (
      U.pageHeader({
        eyebrow: 'Transport<span class="meta-sep">·</span>transport.vehicle · transport.trip_log',
        title: 'Fleet, Compliance & Trip Logs',
        sub: 'Live bus routes, seat utilization, and document expiry tracking (insurance, fitness certificates).',
      }) +
      U.dataView({
        key: 'transport',
        rows: vehicles,
        cardTitle: function (r) { return r.regNo + ' · ' + r.route; },
        cardStatus: function (r) { return U.statusText(r.status); },
        columns: [
          { label: 'Vehicle / Route', render: function (r) { return '<div style="font-weight:600">' + U.esc(r.route) + '</div><div class="mono muted" style="font-size:11.5px">' + U.esc(r.regNo) + '</div>'; } },
          { label: 'Driver', render: function (r) { return U.esc(r.driver); } },
          { label: 'Seats', align: 'right', render: function (r) { return '<span class="mono">' + r.assigned + ' / ' + r.capacity + '</span>'; } },
          { label: 'Insurance Due', render: function (r) {
            var days = Math.floor((Date.parse(r.insuranceDue + 'T00:00:00Z') - Date.parse(S.TODAY + 'T00:00:00Z')) / 86400000);
            return '<span class="mono ' + (days <= 30 ? 'tone-danger' : 'tone-ok') + '">' + U.esc(r.insuranceDue) + ' (' + days + 'd)</span>';
          }},
          { label: 'Last Stop Check-in', render: function (r) { return U.esc(r.lastStop); } },
          { label: 'Trip Status', render: function (r) { return U.statusText(r.status); } },
        ],
      })
    );
  }

  function renderHostel() {
    var outpasses = S.byCampus(S.getState().outpasses);
    return (
      U.pageHeader({
        eyebrow: 'Hostel<span class="meta-sep">·</span>hostel.bed_allocation · hostel.outpass',
        title: 'Residences & Outpass Workflow',
        sub: 'Residence hall gate outpasses enforce requested -> approved -> checked_out -> returned.',
      }) +
      (outpasses.length
        ? U.dataView({
            key: 'hostel',
            rows: outpasses,
            cardTitle: function (r) { return r.studentName + ' · ' + r.hostel; },
            cardStatus: function (r) { return U.statusText(r.status); },
            columns: [
              { label: 'Resident', render: function (r) { return '<div style="font-weight:600">' + U.esc(r.studentName) + '</div><div class="muted" style="font-size:11.5px">' + U.esc(r.hostel) + '</div>'; } },
              { label: 'Reason', render: function (r) { return U.esc(r.reason); } },
              { label: 'Departure / Return', render: function (r) { return '<span class="mono" style="font-size:12px">' + U.esc(r.departOn) + ' → ' + U.esc(r.returnOn) + '</span>'; } },
              { label: 'Status', render: function (r) { return U.statusText(r.status); } },
              { label: 'Workflow', isAction: true, align: 'right', render: function (r) {
                var next = { requested: 'approved', approved: 'checked_out', checked_out: 'returned' }[r.status];
                return next ? '<button class="cg-btn cg-btn-sm cg-btn-primary" data-op-next="' + U.esc(r.id) + '" data-next="' + next + '">Mark ' + U.statusLabel(next) + '</button>' : '<span class="muted">Closed</span>';
              }},
            ],
          })
        : '<div class="cg-card"><p class="muted">No residential hostels configured on this K-12 day campus. Switch to <strong>Greenwood City (GW-C)</strong> in the topbar to inspect hostel residences and outpass workflows.</p></div>')
    );
  }

  function renderInventory() {
    var items = S.byCampus(S.getState().inventoryItems);
    return (
      U.pageHeader({
        eyebrow: 'Inventory<span class="meta-sep">·</span>inventory.item · inventory.stock_transaction',
        title: 'Stock, Reorder Alerts & Assets',
        sub: 'Immutable stock transaction ledger with automated reorder threshold detection.',
      }) +
      U.dataView({
        key: 'inventory',
        rows: items,
        cardTitle: function (r) { return r.name; },
        cardStatus: function (r) { return U.statusText(r.onHand <= r.reorderAt ? 'low_stock' : 'healthy'); },
        columns: [
          { label: 'Item', render: function (r) { return '<div style="font-weight:600">' + U.esc(r.name) + '</div><div class="mono muted" style="font-size:11.5px">' + U.esc(r.sku) + '</div>'; } },
          { label: 'Category', render: function (r) { return U.esc(r.category); } },
          { label: 'On Hand', align: 'right', render: function (r) { return '<span class="mono" style="font-weight:600">' + r.onHand + ' ' + U.esc(r.unit) + '</span>'; } },
          { label: 'Reorder Point', align: 'right', render: function (r) { return '<span class="mono muted">' + r.reorderAt + ' ' + U.esc(r.unit) + '</span>'; } },
          { label: 'Status', render: function (r) { return U.statusText(r.onHand <= r.reorderAt ? 'low_stock' : 'healthy'); } },
        ],
      })
    );
  }

  function render(route) {
    if (route === 'canteen') return renderCanteen();
    if (route === 'library') return renderLibrary();
    if (route === 'transport') return renderTransport();
    if (route === 'hostel') return renderHostel();
    if (route === 'inventory') return renderInventory();
    return renderFinance();
  }

  function bind(container, rerender) {
    container.querySelectorAll('[data-fin-pay]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = btn.getAttribute('data-fin-pay');
        var bal = Number(btn.getAttribute('data-bal'));
        U.openModal('Record Fee Payment', (
          '<form class="cg-form-grid" id="fin-pay-form">' +
            '<div class="cg-field"><label>Amount (Balance ' + U.fmtMoney(bal) + ')</label><input class="cg-input mono" type="number" step="0.01" min="1" max="' + bal + '" name="amount" value="' + bal.toFixed(2) + '" required/></div>' +
            '<div class="cg-field"><label>Payment Method</label><select class="cg-input" name="method"><option value="online">Online Portal</option><option value="card">Card</option><option value="bank_transfer">Bank Transfer</option><option value="cash">Cash</option></select></div>' +
            '<div style="display:flex;justify-content:flex-end;gap:8px"><button type="button" class="cg-btn" data-modal-close="1">Cancel</button><button type="submit" class="cg-btn cg-btn-primary">Post Allocation</button></div>' +
          '</form>'
        ), function (m) {
          m.querySelector('#fin-pay-form').addEventListener('submit', function (ev) {
            ev.preventDefault();
            var fd = new FormData(ev.target);
            var res = S.recordInvoicePayment(id, fd.get('amount'), fd.get('method'));
            U.closeModal();
            if (res.ok) U.toast('Posted ' + U.fmtMoney(res.applied) + ' — status: ' + res.status);
          });
        });
      });
    });

    var cSel = container.querySelector('#canteen-stu-select');
    if (cSel) {
      cSel.addEventListener('change', function () {
        canteenSelectedStudent = cSel.value;
        rerender(true);
      });
    }
    container.querySelectorAll('[data-canteen-order]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var res = S.placeCanteenOrder(btn.getAttribute('data-stu'), btn.getAttribute('data-canteen-order'), btn.getAttribute('data-override') === '1');
        if (!res.ok) {
          U.toast(res.error, 'danger');
        } else {
          U.toast('Canteen order placed & wallet debited.');
        }
      });
    });
    container.querySelectorAll('[data-wal-topup]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        S.topUpWallet(btn.getAttribute('data-wal-topup'), 20);
        U.toast('Wallet topped up +$20.00');
      });
    });
    container.querySelectorAll('[data-lib-return]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var res = S.returnBookLoan(btn.getAttribute('data-lib-return'));
        if (res.ok) U.toast(res.fine > 0 ? 'Book returned. Late fine: ' + U.fmtMoney(res.fine) : 'Book returned with no fine.');
      });
    });
    container.querySelectorAll('[data-lib-issue]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var res = S.issueBookLoan(btn.getAttribute('data-lib-issue'), btn.getAttribute('data-stu'));
        if (res.ok) U.toast('Book copy issued (14-day loan).');
        else U.toast(res.error, 'danger');
      });
    });
    container.querySelectorAll('[data-op-next]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        S.updateOutpassStatus(btn.getAttribute('data-op-next'), btn.getAttribute('data-next'));
        U.toast('Outpass moved to ' + btn.getAttribute('data-next').replace(/_/g, ' ') + '.');
      });
    });
  }

  root.SchoolViewsOperations = { render: render, bind: bind };
})(window);
