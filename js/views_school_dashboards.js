/* Four persona-specific dashboards: Staff/Admin, Teacher, Parent/Guardian, Student */
(function (root) {
  'use strict';

  var U = root.SchoolUI;
  var S = root.SchoolStore;
  var R = root.SchoolRules;

  function renderPersonaSwitchBar(active) {
    var labels = [
      { key: 'staff', label: 'Staff / Admin' },
      { key: 'teacher', label: 'Teacher' },
      { key: 'parent', label: 'Parent / Guardian' },
      { key: 'student', label: 'Student' },
    ];
    return (
      '<div class="seg-toggle cg-dash-persona-tabs" role="tablist" aria-label="Switch dashboard role">' +
        labels.map(function (l) {
          return '<button type="button" role="tab" aria-selected="' + (active === l.key) + '" class="seg-btn' + (active === l.key ? ' is-active' : '') + '" data-persona-switch="' + l.key + '">' + U.esc(l.label) + '</button>';
        }).join('') +
      '</div>'
    );
  }

  /* 1. STAFF / ADMIN DASHBOARD */
  function renderStaffDashboard() {
    var campus = S.getCampus();
    var org = S.getOrganization();
    var students = S.byCampus(S.getState().students);
    var invoices = S.byCampus(S.getState().invoices);
    var staffLeaves = S.byCampus(S.getState().staffLeaves).filter(function (l) { return l.status === 'pending'; });
    var studentLeaves = S.byCampus(S.getState().studentLeaves).filter(function (l) { return l.status === 'pending'; });
    var outpasses = S.byCampus(S.getState().outpasses).filter(function (o) { return o.status === 'requested'; });
    var gatePasses = S.byCampus(S.getState().gatePasses).filter(function (g) { return g.status === 'requested'; });
    var admissions = S.byCampus(S.getState().admissions);
    var vehicles = S.byCampus(S.getState().vehicles);
    var inventory = S.byCampus(S.getState().inventoryItems);
    var audit = S.byCampus(S.getState().auditLogs).slice(0, 5);
    var notices = S.byCampus(S.getState().notices).slice(0, 3);

    var totalBilled = invoices.reduce(function (s, i) { return s + i.totalAmount; }, 0);
    var totalPaid = invoices.reduce(function (s, i) { return s + i.paidAmount; }, 0);
    var collectionPct = totalBilled > 0 ? Math.round((totalPaid / totalBilled) * 100) : 0;

    var lowAttStudents = students.filter(function (st) {
      var pct = R.calcAttendancePct(st.attendanceHistory);
      return R.isLowAttendance(pct, campus.attendanceThreshold);
    });

    var avgAtt = students.length ? (students.reduce(function (s, st) {
      return s + (R.calcAttendancePct(st.attendanceHistory) || 0);
    }, 0) / students.length) : 0;

    var pendingCount = staffLeaves.length + studentLeaves.length + outpasses.length + gatePasses.length;

    var invStats = { paid: 0, partial: 0, overdue: 0, issued: 0 };
    invoices.forEach(function (inv) {
      var st = R.deriveInvoiceStatus(inv, S.TODAY);
      if (st === 'paid') {
        invStats.paid += inv.totalAmount;
      } else if (st === 'partially_paid') {
        invStats.paid += inv.paidAmount;
        invStats.partial += (inv.totalAmount - inv.paidAmount);
      } else if (st === 'overdue') {
        invStats.overdue += inv.totalAmount;
      } else {
        invStats.issued += inv.totalAmount;
      }
    });

    var expiringVehicles = vehicles.filter(function (v) {
      var days = Math.floor((Date.parse(v.insuranceDue + 'T00:00:00Z') - Date.parse(S.TODAY + 'T00:00:00Z')) / 86400000);
      return days <= 30;
    });
    var lowStock = inventory.filter(function (i) { return i.onHand <= i.reorderAt; });

    var header = U.pageHeader({
      eyebrow: U.esc(org.name) + '<span class="meta-sep">·</span>' + U.esc(campus.name) + ' (' + U.esc(campus.code) + ')<span class="meta-sep">·</span>' + U.esc(campus.type === 'higher_ed' ? 'Higher-Ed Mode' : 'K-12 Mode') + '<span class="meta-sep">·</span>' + U.esc(campus.term),
      title: 'Campus Operations Dashboard',
      sub: 'Live overview scoped to ' + campus.name + ' across enrollment, attendance thresholds, fee recovery, compliance alerts, and approvals.',
      actions: renderPersonaSwitchBar('staff') + '<a class="cg-btn cg-btn-primary" href="#/schema">Schema Reference</a>',
    });

    var kpis = U.kpiStrip([
      { label: 'Active Enrollment', value: campus.studentCount.toLocaleString('en-US'), delta: students.length + ' sample profiles · ' + campus.staffCount + ' staff' },
      { label: 'Avg Attendance', value: U.fmtPct(avgAtt), delta: lowAttStudents.length + ' below ' + campus.attendanceThreshold + '% threshold', tone: lowAttStudents.length > 0 ? 'warn' : 'ok' },
      { label: 'Fee Recovery', value: U.fmtMoneyShort(totalPaid), delta: collectionPct + '% of ' + U.fmtMoneyShort(totalBilled) + ' billed', tone: collectionPct >= 70 ? 'ok' : 'warn' },
      { label: 'Pending Approvals', value: String(pendingCount), delta: staffLeaves.length + ' staff · ' + studentLeaves.length + ' student · ' + (outpasses.length + gatePasses.length) + ' pass', tone: pendingCount > 0 ? 'info' : 'ok' },
    ]);

    var approvalsHtml = (
      '<div class="row-list">' +
        staffLeaves.map(function (lv) {
          return (
            '<div class="row-item">' +
              '<div class="row-item-main"><div class="row-item-title">' + U.esc(lv.staffName) + ' · ' + U.esc(lv.type) + '</div>' +
              '<div class="row-item-sub">' + U.esc(lv.from) + ' to ' + U.esc(lv.to) + ' (' + lv.days + 'd) · hr.leave_request</div></div>' +
              '<div style="display:flex;gap:6px">' +
                '<button class="cg-btn cg-btn-sm cg-btn-primary" data-approve-staff-leave="' + U.esc(lv.id) + '">Approve</button>' +
                '<button class="cg-btn cg-btn-sm" data-reject-staff-leave="' + U.esc(lv.id) + '">Decline</button>' +
              '</div>' +
            '</div>'
          );
        }).join('') +
        studentLeaves.map(function (lv) {
          return (
            '<div class="row-item">' +
              '<div class="row-item-main"><div class="row-item-title">' + U.esc(lv.studentName) + ' · Student Leave</div>' +
              '<div class="row-item-sub">' + U.esc(lv.from) + ' · ' + U.esc(lv.reason) + '</div></div>' +
              '<button class="cg-btn cg-btn-sm cg-btn-primary" data-approve-student-leave="' + U.esc(lv.id) + '">Approve</button>' +
            '</div>'
          );
        }).join('') +
        gatePasses.map(function (gp) {
          return (
            '<div class="row-item">' +
              '<div class="row-item-main"><div class="row-item-title">' + U.esc(gp.studentName) + ' · Gate Pass</div>' +
              '<div class="row-item-sub">' + U.esc(gp.exitAt) + ' · Guardian: ' + U.esc(gp.guardian) + '</div></div>' +
              '<button class="cg-btn cg-btn-sm cg-btn-primary" data-approve-gatepass="' + U.esc(gp.id) + '">Approve</button>' +
            '</div>'
          );
        }).join('') +
        outpasses.map(function (op) {
          return (
            '<div class="row-item">' +
              '<div class="row-item-main"><div class="row-item-title">' + U.esc(op.studentName) + ' · Hostel Outpass</div>' +
              '<div class="row-item-sub">' + U.esc(op.hostel) + ' · ' + U.esc(op.reason) + '</div></div>' +
              '<button class="cg-btn cg-btn-sm cg-btn-primary" data-approve-outpass="' + U.esc(op.id) + '">Approve</button>' +
            '</div>'
          );
        }).join('') +
        (pendingCount === 0 ? '<p class="muted" style="padding:8px 0">All approval queues are clear for this campus.</p>' : '') +
      '</div>'
    );

    var complianceHtml = (
      '<div class="row-list">' +
        lowAttStudents.map(function (st) {
          var pct = R.calcAttendancePct(st.attendanceHistory);
          return (
            '<div class="row-item">' +
              '<div class="row-item-main"><div class="row-item-title">' + U.esc(st.name) + ' · ' + U.esc(st.section) + '</div>' +
              '<div class="row-item-sub">Attendance ' + U.fmtPct(pct) + ' (below ' + campus.attendanceThreshold + '% limit)</div></div>' +
              U.statusText('overdue', 'Low Attendance') +
            '</div>'
          );
        }).join('') +
        expiringVehicles.map(function (v) {
          return (
            '<div class="row-item">' +
              '<div class="row-item-main"><div class="row-item-title">Bus ' + U.esc(v.regNo) + ' · ' + U.esc(v.route) + '</div>' +
              '<div class="row-item-sub">Insurance due ' + U.esc(v.insuranceDue) + ' · transport.vehicle</div></div>' +
              U.statusText('pending', 'Renew Soon') +
            '</div>'
          );
        }).join('') +
        lowStock.map(function (it) {
          return (
            '<div class="row-item">' +
              '<div class="row-item-main"><div class="row-item-title">' + U.esc(it.name) + '</div>' +
              '<div class="row-item-sub">' + it.onHand + ' ' + U.esc(it.unit) + ' on hand (reorder at ' + it.reorderAt + ')</div></div>' +
              U.statusText('low_stock', 'Reorder') +
            '</div>'
          );
        }).join('') +
        (lowAttStudents.length + expiringVehicles.length + lowStock.length === 0 ? '<p class="muted" style="padding:8px 0">No active safety, compliance, or stock alerts.</p>' : '') +
      '</div>'
    );

    var attBars = students.slice(0, 6).map(function (st) {
      var p = R.calcAttendancePct(st.attendanceHistory) || 0;
      return {
        label: st.name.split(' ')[0],
        value: p,
        display: Math.round(p) + '%',
        color: p < campus.attendanceThreshold ? 'var(--danger)' : 'var(--accent)',
      };
    });

    var feeSegments = [
      { label: 'Collected', value: invStats.paid, display: U.fmtMoneyShort(invStats.paid), color: 'var(--ok)' },
      { label: 'Partial Bal.', value: invStats.partial, display: U.fmtMoneyShort(invStats.partial), color: 'var(--warn)' },
      { label: 'Overdue', value: invStats.overdue, display: U.fmtMoneyShort(invStats.overdue), color: 'var(--danger)' },
      { label: 'Open Issued', value: invStats.issued, display: U.fmtMoneyShort(invStats.issued), color: 'var(--accent)' },
    ];

    var auditHtml = '<div class="row-list">' + audit.map(function (a) {
      return (
        '<div class="row-item">' +
          '<div class="row-item-main"><div class="row-item-title">' + U.esc(a.summary) + '</div>' +
          '<div class="row-item-sub"><span class="mono">' + U.esc(a.table) + '</span> · ' + U.esc(a.actor) + '</div></div>' +
          '<span class="mono muted" style="font-size:11.5px">' + U.esc(a.time) + '</span>' +
        '</div>'
      );
    }).join('') + '</div>';

    var noticesHtml = '<div class="row-list">' + notices.map(function (n) {
      return (
        '<div class="row-item">' +
          '<div class="row-item-main"><div class="row-item-title">' + U.esc(n.title) + '</div>' +
          '<div class="row-item-sub">' + U.esc(n.audience) + ' · ' + U.esc(n.date) + '</div></div>' +
          '<a class="cg-btn-link" href="#/comms">View</a>' +
        '</div>'
      );
    }).join('') + '</div>';

    return (
      header +
      kpis +
      '<div class="grid-main-side" style="margin-bottom:16px">' +
        '<section class="cg-card">' +
          '<div class="cg-card-head"><div><h2 class="cg-card-title">Pending Approvals Queue</h2><div class="cg-card-sub">Cross-module workflow actions persisted immediately</div></div><a class="cg-btn-link" href="#/hr">Open HR</a></div>' +
          approvalsHtml +
        '</section>' +
        '<section class="cg-card">' +
          '<div class="cg-card-head"><div><h2 class="cg-card-title">Fee Aging & Recovery</h2><div class="cg-card-sub">Derived live via finance.fn_invoice_status</div></div><a class="cg-btn-link" href="#/finance">Invoices</a></div>' +
          U.donutChart(feeSegments, 'Billed', U.fmtMoneyShort(totalBilled)) +
        '</section>' +
      '</div>' +
      '<div class="grid-2" style="margin-bottom:16px">' +
        '<section class="cg-card">' +
          '<div class="cg-card-head"><div><h2 class="cg-card-title">Student Attendance Snapshot</h2><div class="cg-card-sub">Threshold: ' + campus.attendanceThreshold + '% · weighted P/L/OD=1, H=0.5, E excluded</div></div><a class="cg-btn-link" href="#/attendance">Mark Register</a></div>' +
          U.barChart(attBars, 100) +
        '</section>' +
        '<section class="cg-card">' +
          '<div class="cg-card-head"><div><h2 class="cg-card-title">Compliance & Low-Attendance Watch</h2><div class="cg-card-sub">' + admissions.length + ' open admissions in funnel</div></div><a class="cg-btn-link" href="#/admissions">Admissions</a></div>' +
          complianceHtml +
        '</section>' +
      '</div>' +
      '<div class="grid-main-side">' +
        '<section class="cg-card">' +
          '<div class="cg-card-head"><div><h2 class="cg-card-title">Recent Audit Activity</h2><div class="cg-card-sub">Append-only audit.row_change_log explorer</div></div><a class="cg-btn-link" href="#/iam">Full Log</a></div>' +
          auditHtml +
        '</section>' +
        '<section class="cg-card">' +
          '<div class="cg-card-head"><div><h2 class="cg-card-title">Published Notices</h2><div class="cg-card-sub">comms.notice & audience scopes</div></div><a class="cg-btn-link" href="#/comms">Compose</a></div>' +
          noticesHtml +
        '</section>' +
      '</div>'
    );
  }

  /* 2. TEACHER DASHBOARD */
  function renderTeacherDashboard() {
    var campus = S.getCampus();
    var persona = S.getCurrentPersona();
    var staffRec = S.byCampus(S.getState().staff).find(function (s) { return s.id === persona.staffId; }) || S.byCampus(S.getState().staff)[0];
    var offerings = S.byCampus(S.getState().offerings).filter(function (o) { return o.instructorId === (staffRec && staffRec.id); });
    var tt = S.byCampus(S.getState().timetable);
    var submissions = S.byCampus(S.getState().submissions);
    var pendingSubs = submissions.filter(function (s) { return s.status === 'submitted' || s.status === 'late'; });
    var ptm = S.byCampus(S.getState().ptmSlots);
    var exams = S.byCampus(S.getState().exams);

    var totalLearners = offerings.reduce(function (sum, o) { return sum + o.enrolled; }, 0);

    var header = U.pageHeader({
      eyebrow: 'Teacher Portal<span class="meta-sep">·</span>' + U.esc(campus.name) + '<span class="meta-sep">·</span>' + U.esc(persona.title),
      title: 'Good morning, ' + persona.name.split(' ')[0],
      sub: 'Today’s classes, substitutions, LMS grading queue, exam marks entry, and PTM bookings.',
      actions: renderPersonaSwitchBar('teacher') + '<a class="cg-btn cg-btn-primary" href="#/attendance">Take Attendance</a>',
    });

    var dualBanner = persona.dualRoleNote
      ? '<div class="cg-banner cg-banner--info" style="margin-bottom:16px"><span><strong>Unified Identity Pattern:</strong> ' + U.esc(persona.dualRoleNote) + '</span><button class="cg-btn cg-btn-sm" data-persona-switch="parent">Switch to Parent View</button></div>'
      : '';

    var kpis = U.kpiStrip([
      { label: 'Active Offerings', value: String(offerings.length), delta: totalLearners + ' enrolled learners' },
      { label: 'Pending Grading', value: String(pendingSubs.length), delta: 'lms.assignment_submission queue', tone: pendingSubs.length > 0 ? 'warn' : 'ok' },
      { label: 'Exams In Entry', value: String(exams.filter(function (e) { return e.status === 'marks_entry'; }).length), delta: 'Weight cap validated at 100%' },
      { label: 'Leave Balance', value: (staffRec ? staffRec.leaveBalance : 10) + ' days', delta: 'hr.leave_balance · current year' },
    ]);

    var scheduleHtml = '<div class="row-list">' + tt.slice(0, 5).map(function (t) {
      return (
        '<div class="row-item">' +
          '<div class="row-item-main">' +
            '<div class="row-item-title">' + U.esc(t.course) + ' · Section ' + U.esc(t.section) + '</div>' +
            '<div class="row-item-sub">' + U.esc(t.day) + ' · ' + U.esc(t.period) + ' · Room ' + U.esc(t.room) + (t.substitution ? ' — ' + U.esc(t.substitution) : '') + '</div>' +
          '</div>' +
          (t.substitution ? U.statusText('pending', 'Substitution') : '<a class="cg-btn-link" href="#/attendance">Register</a>') +
        '</div>'
      );
    }).join('') + '</div>';

    var gradingHtml = '<div class="row-list">' + (pendingSubs.length ? pendingSubs.map(function (sub) {
      return (
        '<div class="row-item">' +
          '<div class="row-item-main">' +
            '<div class="row-item-title">' + U.esc(sub.studentName) + ' · ' + U.esc(sub.status) + '</div>' +
            '<div class="row-item-sub">Submitted ' + U.esc(sub.submittedAt) + ' · Max ' + sub.maxPoints + ' pts</div>' +
          '</div>' +
          '<button class="cg-btn cg-btn-sm cg-btn-primary" data-quick-grade="' + U.esc(sub.id) + '" data-max="' + sub.maxPoints + '">Grade</button>' +
        '</div>'
      );
    }).join('') : '<p class="muted" style="padding:8px 0">All submissions are graded.</p>') + '</div>';

    var ptmHtml = '<div class="row-list">' + (ptm.length ? ptm.map(function (slot) {
      return (
        '<div class="row-item">' +
          '<div class="row-item-main">' +
            '<div class="row-item-title">' + U.esc(slot.date) + ' · ' + U.esc(slot.time) + '</div>' +
            '<div class="row-item-sub">Room ' + U.esc(slot.room) + (slot.bookedBy ? ' · Booked by ' + U.esc(slot.bookedBy) : ' · Open slot') + '</div>' +
          '</div>' +
          U.statusText(slot.status) +
        '</div>'
      );
    }).join('') : '<p class="muted">No PTM slots configured for this campus.</p>') + '</div>';

    var offeringsHtml = U.barChart(offerings.map(function (o) {
      return { label: o.code, value: o.avgScore, display: Math.round(o.avgScore) + '%', color: 'var(--accent)' };
    }), 100);

    return (
      header + dualBanner + kpis +
      '<div class="grid-main-side" style="margin-bottom:16px">' +
        '<section class="cg-card"><div class="cg-card-head"><div><h2 class="cg-card-title">Today’s Timetable & Substitutions</h2><div class="cg-card-sub">Clash-free schedule via timetable.v_timetable</div></div><a class="cg-btn-link" href="#/timetable">Full Week</a></div>' + scheduleHtml + '</section>' +
        '<section class="cg-card"><div class="cg-card-head"><div><h2 class="cg-card-title">Submissions Waiting for Grade</h2><div class="cg-card-sub">Click Grade to score & record feedback</div></div><a class="cg-btn-link" href="#/lms">LMS</a></div>' + gradingHtml + '</section>' +
      '</div>' +
      '<div class="grid-2">' +
        '<section class="cg-card"><div class="cg-card-head"><div><h2 class="cg-card-title">Class Average by Offering</h2><div class="cg-card-sub">academic.course_offering performance</div></div><a class="cg-btn-link" href="#/exams">Exams</a></div>' + offeringsHtml + '</section>' +
        '<section class="cg-card"><div class="cg-card-head"><div><h2 class="cg-card-title">Upcoming PTM Slots</h2><div class="cg-card-sub">events.ptm_slot bookings</div></div><a class="cg-btn-link" href="#/events">Events</a></div>' + ptmHtml + '</section>' +
      '</div>'
    );
  }

  /* 3. PARENT / GUARDIAN DASHBOARD */
  function renderParentDashboard() {
    var campus = S.getCampus();
    var persona = S.getCurrentPersona();
    var st = S.getState();
    var childIds = persona.childIds || [];
    var children = st.students.filter(function (x) { return childIds.indexOf(x.id) !== -1; });
    if (!children.length) children = S.byCampus(st.students).slice(0, 1);
    var child = children.find(function (c) { return c.id === st.selectedChildId; }) || children[0];

    var attPct = R.calcAttendancePct(child.attendanceHistory);
    var invoices = st.invoices.filter(function (i) { return i.studentId === child.id; });
    var dueTotal = invoices.reduce(function (s, i) { return s + Math.max(0, i.totalAmount - i.paidAmount); }, 0);
    var wallet = st.wallets.find(function (w) { return w.studentId === child.id; });
    var ptm = S.byCampus(st.ptmSlots);
    var vehicles = S.byCampus(st.vehicles);
    var severeAllergies = (child.allergens || []).filter(function (a) { return a.severity === 'anaphylaxis' || a.severity === 'severe'; });
    var results = st.courseResults.filter(function (r) { return r.studentId === child.id; });

    var childSwitch = children.length > 1
      ? '<div class="seg-toggle" aria-label="Select child">' + children.map(function (c) {
          return '<button type="button" class="seg-btn' + (c.id === child.id ? ' is-active' : '') + '" data-select-child="' + U.esc(c.id) + '">' + U.esc(c.name.split(' ')[0]) + '</button>';
        }).join('') + '</div>'
      : '';

    var header = U.pageHeader({
      eyebrow: 'Family Portal<span class="meta-sep">·</span>' + U.esc(campus.name) + '<span class="meta-sep">·</span>Guardian: ' + U.esc(persona.name),
      title: child.name + ' — Family Overview',
      sub: child.gradeOrProgram + ' · Section ' + child.section + ' · Admission ' + child.admissionNo + (child.hostelRoom ? ' · ' + child.hostelRoom : ' · ' + child.routeName),
      actions: childSwitch + renderPersonaSwitchBar('parent'),
    });

    var allergyBanner = severeAllergies.length
      ? '<div class="cg-banner cg-banner--danger" style="margin-bottom:16px"><span><strong>Medical Safety Active:</strong> ' + severeAllergies.map(function (a) { return U.esc(a.allergen) + ' (' + U.esc(a.severity) + ')'; }).join(', ') + ' — automatically enforced in campus canteen POS & pre-orders.</span><a class="cg-btn cg-btn-sm" href="#/canteen">Test Canteen Guard</a></div>'
      : '';

    var kpis = U.kpiStrip([
      { label: 'Attendance', value: U.fmtPct(attPct), delta: R.isLowAttendance(attPct, campus.attendanceThreshold) ? 'Below threshold' : 'In good standing', tone: R.isLowAttendance(attPct, campus.attendanceThreshold) ? 'danger' : 'ok' },
      { label: campus.type === 'higher_ed' ? 'Cumulative GPA' : 'Term Average', value: child.cgpa ? child.cgpa.toFixed(2) : U.fmtPct(child.gpaOrPct), delta: child.merits + ' house merit pts' },
      { label: 'Fees Balance Due', value: U.fmtMoneyShort(dueTotal), delta: invoices.length + ' invoice(s) on ledger', tone: dueTotal > 0 ? 'warn' : 'ok' },
      { label: 'Canteen Wallet', value: wallet ? U.fmtMoney(wallet.balance) : '$0.00', delta: wallet ? ('Daily limit ' + U.fmtMoney(wallet.dailyLimit)) : 'Not provisioned' },
    ]);

    var invoicesHtml = '<div class="row-list">' + (invoices.length ? invoices.map(function (inv) {
      var stCode = R.deriveInvoiceStatus(inv, S.TODAY);
      var bal = Math.max(0, inv.totalAmount - inv.paidAmount);
      return (
        '<div class="row-item">' +
          '<div class="row-item-main">' +
            '<div class="row-item-title">' + U.esc(inv.item) + '</div>' +
            '<div class="row-item-sub"><span class="mono">' + U.esc(inv.number) + '</span> · Due ' + U.esc(inv.dueOn) + ' · Balance ' + U.fmtMoney(bal) + '</div>' +
          '</div>' +
          (bal > 0
            ? '<button class="cg-btn cg-btn-sm cg-btn-primary" data-pay-invoice="' + U.esc(inv.id) + '" data-bal="' + bal + '">Pay ' + U.fmtMoneyShort(bal) + '</button>'
            : U.statusText(stCode)) +
        '</div>'
      );
    }).join('') : '<p class="muted">No invoices linked to this student.</p>') + '</div>';

    var actionsHtml = (
      '<div class="row-list">' +
        '<div class="row-item"><div class="row-item-main"><div class="row-item-title">Canteen Wallet Top-Up</div><div class="row-item-sub">' + (wallet ? 'Spent today: ' + U.fmtMoney(wallet.spentToday) + ' of ' + U.fmtMoney(wallet.dailyLimit) : 'Create wallet') + '</div></div>' +
        '<button class="cg-btn cg-btn-sm" data-topup-wallet="' + U.esc(child.id) + '">Add $25</button></div>' +
        '<div class="row-item"><div class="row-item-main"><div class="row-item-title">File Student Leave Request</div><div class="row-item-sub">Notifies homeroom teacher & updates register</div></div>' +
        '<button class="cg-btn cg-btn-sm" data-new-leave="' + U.esc(child.id) + '">Request Leave</button></div>' +
        (vehicles[0] ? '<div class="row-item"><div class="row-item-main"><div class="row-item-title">Live Bus Trip · ' + U.esc(vehicles[0].route) + '</div><div class="row-item-sub">Last stop: ' + U.esc(vehicles[0].lastStop) + '</div></div>' + U.statusText(vehicles[0].status) + '</div>' : '') +
      '</div>'
    );

    var ptmHtml = '<div class="row-list">' + (ptm.length ? ptm.map(function (slot) {
      return (
        '<div class="row-item">' +
          '<div class="row-item-main"><div class="row-item-title">' + U.esc(slot.teacher) + ' · ' + U.esc(slot.date) + '</div>' +
          '<div class="row-item-sub">' + U.esc(slot.time) + ' · Room ' + U.esc(slot.room) + '</div></div>' +
          (slot.status === 'available'
            ? '<button class="cg-btn cg-btn-sm cg-btn-primary" data-book-ptm="' + U.esc(slot.id) + '">Book Slot</button>'
            : U.statusText(slot.status, slot.bookedBy ? 'Booked' : slot.status)) +
        '</div>'
      );
    }).join('') : '<p class="muted">No PTM slots currently open.</p>') + '</div>';

    var gradesHtml = '<div class="row-list">' + (results.length ? results.map(function (r) {
      var band = R.resolveGradeBand(r.percentage);
      return (
        '<div class="row-item">' +
          '<div class="row-item-main"><div class="row-item-title">' + U.esc(r.course) + ' · ' + U.esc(r.title) + '</div>' +
          '<div class="row-item-sub">' + (r.credits > 0 ? r.credits + ' credits · ' : '') + 'exam.course_result</div></div>' +
          '<span class="mono" style="font-weight:700">' + r.percentage.toFixed(1) + '% · ' + (band ? band.letter : '—') + '</span>' +
        '</div>'
      );
    }).join('') : '<p class="muted">Published results will appear here.</p>') + '</div>';

    return (
      header + allergyBanner + kpis +
      '<div class="grid-main-side" style="margin-bottom:16px">' +
        '<section class="cg-card"><div class="cg-card-head"><div><h2 class="cg-card-title">Fee Invoices & Online Payment</h2><div class="cg-card-sub">finance.invoice · instant allocation</div></div><a class="cg-btn-link" href="#/finance">All Billing</a></div>' + invoicesHtml + '</section>' +
        '<section class="cg-card"><div class="cg-card-head"><div><h2 class="cg-card-title">Quick Family Actions</h2><div class="cg-card-sub">Wallet, leave & transport</div></div></div>' + actionsHtml + '</section>' +
      '</div>' +
      '<div class="grid-2">' +
        '<section class="cg-card"><div class="cg-card-head"><div><h2 class="cg-card-title">Report Card & Grades</h2><div class="cg-card-sub">Synced with exam.report_card</div></div><a class="cg-btn-link" href="#/exams">Details</a></div>' + gradesHtml + '</section>' +
        '<section class="cg-card"><div class="cg-card-head"><div><h2 class="cg-card-title">Parent-Teacher Conference Booking</h2><div class="cg-card-sub">events.ptm_slot</div></div><a class="cg-btn-link" href="#/events">Calendar</a></div>' + ptmHtml + '</section>' +
      '</div>'
    );
  }

  /* 4. STUDENT DASHBOARD */
  function renderStudentDashboard() {
    var campus = S.getCampus();
    var persona = S.getCurrentPersona();
    var st = S.getState();
    var stu = st.students.find(function (s) { return s.id === persona.studentId; }) || S.byCampus(st.students)[0];
    var attPct = R.calcAttendancePct(stu.attendanceHistory);
    var assignments = S.byCampus(st.assignments);
    var mySubs = st.submissions.filter(function (s) { return s.studentId === stu.id; });
    var loans = st.loans.filter(function (l) { return l.studentId === stu.id && !l.returnedOn; });
    var wallet = st.wallets.find(function (w) { return w.studentId === stu.id; });
    var results = st.courseResults.filter(function (r) { return r.studentId === stu.id; });
    var drives = S.byCampus(st.placementDrives);
    var timetable = S.byCampus(st.timetable).filter(function (t) { return t.section === stu.section; });
    if (!timetable.length) timetable = S.byCampus(st.timetable).slice(0, 3);

    var header = U.pageHeader({
      eyebrow: 'Student Workspace<span class="meta-sep">·</span>' + U.esc(campus.name) + '<span class="meta-sep">·</span>' + U.esc(stu.admissionNo),
      title: 'Welcome back, ' + stu.name.split(' ')[0],
      sub: stu.gradeOrProgram + ' · Section ' + stu.section + (stu.hostelRoom ? ' · ' + stu.hostelRoom : '') + ' · Academic Year ' + campus.academicYear,
      actions: renderPersonaSwitchBar('student') + '<a class="cg-btn cg-btn-primary" href="#/lms">Assignments</a>',
    });

    var kpis = U.kpiStrip([
      { label: 'Attendance', value: U.fmtPct(attPct), delta: 'Threshold ' + campus.attendanceThreshold + '%', tone: R.isLowAttendance(attPct, campus.attendanceThreshold) ? 'danger' : 'ok' },
      { label: campus.type === 'higher_ed' ? 'CGPA' : 'Academic Average', value: stu.cgpa ? stu.cgpa.toFixed(2) : U.fmtPct(stu.gpaOrPct), delta: stu.merits + ' merit points' },
      { label: 'Library Loans', value: String(loans.length), delta: loans.length ? 'Due ' + loans[0].dueOn : 'No active loans' },
      { label: 'Canteen Wallet', value: wallet ? U.fmtMoney(wallet.balance) : '$0.00', delta: wallet ? ('Limit ' + U.fmtMoney(wallet.dailyLimit) + '/day') : '—' },
    ]);

    var assignHtml = '<div class="row-list">' + assignments.map(function (a) {
      var sub = mySubs.find(function (s) { return s.assignmentId === a.id; });
      return (
        '<div class="row-item">' +
          '<div class="row-item-main"><div class="row-item-title">' + U.esc(a.course) + ' · ' + U.esc(a.title) + '</div>' +
          '<div class="row-item-sub">Due ' + U.esc(a.dueOn) + ' · ' + a.maxPoints + ' pts</div></div>' +
          (sub
            ? U.statusText(sub.status, sub.score !== null ? sub.score + '/' + sub.maxPoints : sub.status)
            : '<button class="cg-btn cg-btn-sm cg-btn-primary" data-submit-assignment="' + U.esc(a.id) + '" data-student="' + U.esc(stu.id) + '">Submit</button>') +
        '</div>'
      );
    }).join('') + '</div>';

    var schedHtml = '<div class="row-list">' + timetable.map(function (t) {
      return (
        '<div class="row-item">' +
          '<div class="row-item-main"><div class="row-item-title">' + U.esc(t.course) + ' · Room ' + U.esc(t.room) + '</div>' +
          '<div class="row-item-sub">' + U.esc(t.day) + ' · ' + U.esc(t.period) + ' · ' + U.esc(t.teacher) + '</div></div>' +
          (t.substitution ? U.statusText('pending', 'Sub') : '<span class="muted" style="font-size:12px">On track</span>') +
        '</div>'
      );
    }).join('') + '</div>';

    var bottomRight = campus.type === 'higher_ed' && drives.length
      ? '<section class="cg-card"><div class="cg-card-head"><div><h2 class="cg-card-title">Eligible Placement Drives</h2><div class="cg-card-sub">partner.placement_drive · min CGPA check</div></div><a class="cg-btn-link" href="#/partners">All Drives</a></div>' +
        '<div class="row-list">' + drives.map(function (d) {
          var eligible = (stu.cgpa || 0) >= d.minCgpa;
          return (
            '<div class="row-item"><div class="row-item-main"><div class="row-item-title">' + U.esc(d.company) + ' · ' + U.esc(d.role) + '</div>' +
            '<div class="row-item-sub">' + U.esc(d.package) + ' · Min CGPA ' + d.minCgpa.toFixed(2) + '</div></div>' +
            U.statusText(eligible ? 'available' : 'rejected', eligible ? 'Eligible' : 'Below CGPA') + '</div>'
          );
        }).join('') + '</div></section>'
      : '<section class="cg-card"><div class="cg-card-head"><div><h2 class="cg-card-title">Library Loans & Fines</h2><div class="cg-card-sub">library.fn_loan_fine live calculation</div></div><a class="cg-btn-link" href="#/library">Library</a></div>' +
        '<div class="row-list">' + (loans.length ? loans.map(function (l) {
          var fine = R.calcLibraryFine(l.dueOn, S.TODAY, l.finePerDay);
          return '<div class="row-item"><div class="row-item-main"><div class="row-item-title">' + U.esc(l.title) + '</div><div class="row-item-sub">Due ' + U.esc(l.dueOn) + '</div></div>' +
            (fine > 0 ? U.statusText('overdue', 'Fine ' + U.fmtMoney(fine)) : U.statusText('active', 'Active')) + '</div>';
        }).join('') : '<p class="muted">No checked-out books.</p>') + '</div></section>';

    var gradesCard = '<section class="cg-card"><div class="cg-card-head"><div><h2 class="cg-card-title">Recent Grades</h2><div class="cg-card-sub">exam.course_result & grade band</div></div><a class="cg-btn-link" href="#/exams">Report Card</a></div>' +
      '<div class="row-list">' + (results.length ? results.map(function (r) {
        var b = R.resolveGradeBand(r.percentage);
        return '<div class="row-item"><div class="row-item-main"><div class="row-item-title">' + U.esc(r.course) + ' · ' + U.esc(r.title) + '</div><div class="row-item-sub">' + (r.credits ? r.credits + ' credits' : 'Non-credit subject') + '</div></div><span class="mono" style="font-weight:700">' + (b ? b.letter : '—') + ' · ' + r.percentage.toFixed(1) + '%</span></div>';
      }).join('') : '<p class="muted">No published grades yet.</p>') + '</div></section>';

    return (
      header + kpis +
      '<div class="grid-main-side" style="margin-bottom:16px">' +
        '<section class="cg-card"><div class="cg-card-head"><div><h2 class="cg-card-title">Course Assignments</h2><div class="cg-card-sub">Submit work directly into lms.assignment_submission</div></div><a class="cg-btn-link" href="#/lms">Open LMS</a></div>' + assignHtml + '</section>' +
        '<section class="cg-card"><div class="cg-card-head"><div><h2 class="cg-card-title">Today’s Schedule</h2><div class="cg-card-sub">Section ' + U.esc(stu.section) + '</div></div><a class="cg-btn-link" href="#/timetable">Timetable</a></div>' + schedHtml + '</section>' +
      '</div>' +
      '<div class="grid-2">' + gradesCard + bottomRight + '</div>'
    );
  }

  function render() {
    var p = S.getState().activePersona;
    if (p === 'teacher') return renderTeacherDashboard();
    if (p === 'parent') return renderParentDashboard();
    if (p === 'student') return renderStudentDashboard();
    return renderStaffDashboard();
  }

  function bind(container, rerender) {
    container.querySelectorAll('[data-persona-switch]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        S.setPersona(btn.getAttribute('data-persona-switch'));
        U.toast('Switched dashboard view to ' + btn.textContent.trim());
      });
    });
    container.querySelectorAll('[data-select-child]').forEach(function (btn) {
      btn.addEventListener('click', function () { S.setSelectedChild(btn.getAttribute('data-select-child')); });
    });
    container.querySelectorAll('[data-approve-staff-leave]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        S.reviewStaffLeave(btn.getAttribute('data-approve-staff-leave'), 'approved');
        U.toast('Staff leave approved & balance deducted.');
      });
    });
    container.querySelectorAll('[data-reject-staff-leave]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        S.reviewStaffLeave(btn.getAttribute('data-reject-staff-leave'), 'rejected');
        U.toast('Staff leave declined.');
      });
    });
    container.querySelectorAll('[data-approve-student-leave]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        S.reviewStudentLeave(btn.getAttribute('data-approve-student-leave'), 'approved');
        U.toast('Student leave approved.');
      });
    });
    container.querySelectorAll('[data-approve-gatepass]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        S.updateGatePassStatus(btn.getAttribute('data-approve-gatepass'), 'approved');
        U.toast('Gate pass approved.');
      });
    });
    container.querySelectorAll('[data-approve-outpass]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        S.updateOutpassStatus(btn.getAttribute('data-approve-outpass'), 'approved');
        U.toast('Hostel outpass approved.');
      });
    });
    container.querySelectorAll('[data-quick-grade]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var subId = btn.getAttribute('data-quick-grade');
        var max = Number(btn.getAttribute('data-max')) || 100;
        U.openModal('Grade Submission', (
          '<form class="cg-form-grid" id="grade-form">' +
            '<div class="cg-field"><label>Score (0 – ' + max + ')</label><input class="cg-input mono" name="score" type="number" min="0" max="' + max + '" value="' + Math.round(max * 0.9) + '" required/></div>' +
            '<div class="cg-field"><label>Feedback</label><textarea class="cg-textarea" name="feedback" placeholder="Clear work and reasoning."></textarea></div>' +
            '<div style="display:flex;justify-content:flex-end;gap:8px"><button type="button" class="cg-btn" data-modal-close="1">Cancel</button><button type="submit" class="cg-btn cg-btn-primary">Save Grade</button></div>' +
          '</form>'
        ), function (modalEl) {
          modalEl.querySelector('#grade-form').addEventListener('submit', function (ev) {
            ev.preventDefault();
            var fd = new FormData(ev.target);
            S.gradeSubmission(subId, fd.get('score'), fd.get('feedback'));
            U.closeModal();
            U.toast('Grade saved to lms.assignment_submission.');
          });
        });
      });
    });
    container.querySelectorAll('[data-pay-invoice]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = btn.getAttribute('data-pay-invoice');
        var bal = Number(btn.getAttribute('data-bal'));
        var res = S.recordInvoicePayment(id, bal, 'online');
        if (res.ok) U.toast('Payment of ' + U.fmtMoney(res.applied) + ' recorded. Invoice status: ' + res.status);
      });
    });
    container.querySelectorAll('[data-topup-wallet]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        S.topUpWallet(btn.getAttribute('data-topup-wallet'), 25);
        U.toast('Added $25.00 to canteen wallet.');
      });
    });
    container.querySelectorAll('[data-new-leave]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var sid = btn.getAttribute('data-new-leave');
        U.openModal('Request Student Leave', (
          '<form class="cg-form-grid" id="leave-form">' +
            '<div class="cg-field"><label>From Date</label><input class="cg-input" type="date" name="from" value="' + S.TODAY + '" required/></div>' +
            '<div class="cg-field"><label>To Date</label><input class="cg-input" type="date" name="to" value="' + S.TODAY + '" required/></div>' +
            '<div class="cg-field"><label>Reason</label><textarea class="cg-textarea" name="reason" required placeholder="Medical appointment / family event"></textarea></div>' +
            '<div style="display:flex;justify-content:flex-end;gap:8px"><button type="button" class="cg-btn" data-modal-close="1">Cancel</button><button type="submit" class="cg-btn cg-btn-primary">Submit Request</button></div>' +
          '</form>'
        ), function (modalEl) {
          modalEl.querySelector('#leave-form').addEventListener('submit', function (ev) {
            ev.preventDefault();
            var fd = new FormData(ev.target);
            S.createStudentLeave(sid, fd.get('from'), fd.get('to'), fd.get('reason'));
            U.closeModal();
            U.toast('Student leave request submitted.');
          });
        });
      });
    });
    container.querySelectorAll('[data-book-ptm]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        S.bookPtmSlot(btn.getAttribute('data-book-ptm'));
        U.toast('PTM slot reserved.');
      });
    });
    container.querySelectorAll('[data-submit-assignment]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        S.submitAssignment(btn.getAttribute('data-submit-assignment'), btn.getAttribute('data-student'));
        U.toast('Assignment submitted.');
      });
    });
    if (typeof rerender === 'function') { /* reserved */ }
  }

  root.SchoolViewsDashboards = { render: render, bind: bind };
})(window);
