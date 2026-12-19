/* Campus life, community & governance pages: health, discipline, visitor, events, comms, hr, alumni, partners, iam */
(function (root) {
  'use strict';

  var U = root.SchoolUI;
  var S = root.SchoolStore;
  var R = root.SchoolRules;

  function renderHealth() {
    var visits = S.byCampus(S.getState().clinicVisits);
    return (
      U.pageHeader({
        eyebrow: 'Health<span class="meta-sep">·</span>health.medical_profile · health.clinic_visit · health.health_checkup',
        title: 'Clinic Visits & Medical Profiles',
        sub: 'Nurse visit logs, severe allergy flags, and generated BMI calculations.',
      }) +
      U.dataView({
        key: 'health',
        rows: visits,
        cardTitle: function (r) { return r.studentName; },
        cardStatus: function (r) { return r.severeFlag ? U.statusText('anaphylaxis', 'Severe Allergy') : U.statusText('active', 'Standard'); },
        columns: [
          { label: 'Student', render: function (r) { return '<div style="font-weight:600">' + U.esc(r.studentName) + '</div><div class="mono muted" style="font-size:11.5px">' + U.esc(r.date) + '</div>'; } },
          { label: 'Complaint', render: function (r) { return U.esc(r.complaint); } },
          { label: 'Action Taken', render: function (r) { return U.esc(r.action); } },
          { label: 'Checkup BMI', align: 'right', render: function (r) { return '<span class="mono">' + (R.calcBmi(r.weightKg, r.heightCm) || '—') + '</span>'; } },
          { label: 'Alert Flag', render: function (r) { return r.severeFlag ? U.statusText('anaphylaxis', 'Allergy Alert') : '<span class="muted">None</span>'; } },
        ],
      })
    );
  }

  function renderDiscipline() {
    var records = S.byCampus(S.getState().disciplineRecords);
    var houses = S.byCampus(S.getState().houses);
    var students = S.byCampus(S.getState().students);

    var houseCard = houses.length ? (
      '<section class="cg-card" style="margin-bottom:16px"><div class="cg-card-head"><div><h2 class="cg-card-title">House Standings</h2><div class="cg-card-sub">discipline.v_house_standing</div></div></div>' +
      U.barChart(houses.map(function (h) {
        var pts = students.filter(function (s) { return s.houseId === h.id; }).reduce(function (sum, s) { return sum + (s.merits || 0); }, 0);
        return { label: h.name.replace(' House', ''), value: pts, display: pts + ' pts', color: h.color };
      })) + '</section>'
    ) : '';

    return (
      U.pageHeader({
        eyebrow: 'Discipline & Merits<span class="meta-sep">·</span>discipline.incident · discipline.merit_record',
        title: 'Behavior Ledger & House Points',
        sub: 'Track restorative actions alongside positive merit points rolled up into live house standings.',
        actions: students[0] ? '<button class="cg-btn cg-btn-primary" id="btn-award-merit" data-stu="' + U.esc(students[0].id) + '">Award +5 Merit</button>' : '',
      }) + houseCard +
      U.dataView({
        key: 'discipline',
        rows: records,
        cardTitle: function (r) { return r.studentName + ' · ' + r.category; },
        cardStatus: function (r) { return U.statusText(r.points >= 0 ? 'active' : 'overdue', (r.points >= 0 ? '+' : '') + r.points + ' pts'); },
        columns: [
          { label: 'Student', render: function (r) { return '<div style="font-weight:600">' + U.esc(r.studentName) + '</div><div class="mono muted" style="font-size:11.5px">' + U.esc(r.date) + '</div>'; } },
          { label: 'Category', render: function (r) { return U.esc(r.category); } },
          { label: 'Points', align: 'right', render: function (r) { return '<span class="mono ' + (r.points >= 0 ? 'tone-ok' : 'tone-danger') + '" style="font-weight:700">' + (r.points >= 0 ? '+' : '') + r.points + '</span>'; } },
          { label: 'Note', render: function (r) { return U.esc(r.note); } },
          { label: 'Status', render: function (r) { return U.statusText(r.status); } },
        ],
      })
    );
  }

  function renderVisitor() {
    var visitors = S.byCampus(S.getState().visitorsOnCampus);
    var passes = S.byCampus(S.getState().gatePasses);
    return (
      U.pageHeader({
        eyebrow: 'Security & Gate<span class="meta-sep">·</span>visitor.v_on_campus_now · visitor.v_gate_pass_board',
        title: 'Visitors, Watchlist & Gate Passes',
        sub: 'Live check-in board with security watchlist alerts and guardian-approved early-exit student gate passes.',
      }) +
      '<div class="grid-main-side">' +
        '<section class="cg-card"><div class="cg-card-head"><div><h2 class="cg-card-title">On Campus Now</h2><div class="cg-card-sub">visitor.v_on_campus_now</div></div></div>' +
          '<div class="row-list">' + (visitors.length ? visitors.map(function (v) {
            return '<div class="row-item"><div class="row-item-main"><div class="row-item-title">' + U.esc(v.name) + ' <span class="mono muted">(' + U.esc(v.badge) + ')</span></div><div class="row-item-sub">' + U.esc(v.type.replace(/_/g, ' ')) + ' · Host: ' + U.esc(v.host) + ' · In ' + U.esc(v.checkedInAt) + '</div></div>' +
              U.statusText(v.watchlist === 'clear' ? 'clear' : v.watchlist, v.watchlist === 'clear' ? 'Cleared' : 'Notify Security') + '</div>';
          }).join('') : '<p class="muted">No visitors signed in.</p>') + '</div></section>' +
        '<section class="cg-card"><div class="cg-card-head"><div><h2 class="cg-card-title">Student Gate Passes</h2><div class="cg-card-sub">visitor.gate_pass</div></div></div>' +
          '<div class="row-list">' + (passes.length ? passes.map(function (gp) {
            return '<div class="row-item"><div class="row-item-main"><div class="row-item-title">' + U.esc(gp.studentName) + '</div><div class="row-item-sub">' + U.esc(gp.exitAt) + ' · ' + U.esc(gp.reason) + '</div></div>' +
              (gp.status === 'requested' ? '<button class="cg-btn cg-btn-sm cg-btn-primary" data-gp-approve="' + U.esc(gp.id) + '">Approve</button>' : U.statusText(gp.status)) + '</div>';
          }).join('') : '<p class="muted">No gate passes queued.</p>') + '</div></section>' +
      '</div>'
    );
  }

  function renderEvents() {
    var events = S.byCampus(S.getState().events);
    var slots = S.byCampus(S.getState().ptmSlots);
    return (
      U.pageHeader({
        eyebrow: 'Events & PTM<span class="meta-sep">·</span>events.event · events.ptm_slot',
        title: 'School Calendar & Conferences',
        sub: 'Manage campus events with RSVP capacity caps and bookable Parent-Teacher conference time slots.',
      }) +
      U.dataView({
        key: 'events',
        rows: events,
        cardTitle: function (r) { return r.title; },
        cardStatus: function (r) { return U.statusText(r.status); },
        columns: [
          { label: 'Event', render: function (r) { return '<div style="font-weight:600">' + U.esc(r.title) + '</div><div class="muted" style="font-size:11.5px">' + U.esc(r.location) + '</div>'; } },
          { label: 'Type', render: function (r) { return U.esc(r.type.toUpperCase()); } },
          { label: 'Date', render: function (r) { return '<span class="mono">' + U.esc(r.date) + '</span>'; } },
          { label: 'RSVP / Cap', align: 'right', render: function (r) { return '<span class="mono">' + r.rsvp + ' / ' + r.capacity + '</span>'; } },
          { label: 'Status', render: function (r) { return U.statusText(r.status); } },
        ],
      }) +
      '<section class="cg-card" style="margin-top:16px"><div class="cg-card-head"><div><h2 class="cg-card-title">Parent-Teacher Meeting Slots</h2><div class="cg-card-sub">events.ptm_slot</div></div></div>' +
      '<div class="row-list">' + (slots.length ? slots.map(function (s) {
        return '<div class="row-item"><div class="row-item-main"><div class="row-item-title">' + U.esc(s.teacher) + ' · ' + U.esc(s.date) + ' (' + U.esc(s.time) + ')</div><div class="row-item-sub">Room ' + U.esc(s.room) + (s.bookedBy ? ' · Booked by ' + U.esc(s.bookedBy) : '') + '</div></div>' +
          (s.status === 'available' ? '<button class="cg-btn cg-btn-sm cg-btn-primary" data-evt-book="' + U.esc(s.id) + '">Book Slot</button>' : U.statusText(s.status)) + '</div>';
      }).join('') : '<p class="muted">No PTM slots configured for this campus.</p>') + '</div></section>'
    );
  }

  function renderComms() {
    var notices = S.byCampus(S.getState().notices);
    return (
      U.pageHeader({
        eyebrow: 'Communications<span class="meta-sep">·</span>comms.notice · comms.notice_audience',
        title: 'Notices & Announcements',
        sub: 'Targeted broadcasts scoped by everyone, campus, role, grade level, section, or individual person.',
        actions: '<button class="cg-btn cg-btn-primary" id="btn-new-notice">Publish Notice</button>',
      }) +
      '<div class="stack">' + notices.map(function (n) {
        return (
          '<article class="cg-card">' +
            '<div class="cg-card-head"><div><h2 class="cg-card-title">' + U.esc(n.title) + '</h2><div class="cg-card-sub">' + U.esc(n.audience) + ' · Posted by ' + U.esc(n.author) + ' · ' + U.esc(n.date) + '</div></div>' + U.statusText(n.status) + '</div>' +
            '<p class="secondary" style="font-size:13.5px">' + U.esc(n.body) + '</p>' +
          '</article>'
        );
      }).join('') + '</div>'
    );
  }

  function renderHr() {
    var staff = S.byCampus(S.getState().staff);
    var leaves = S.byCampus(S.getState().staffLeaves);
    return (
      U.pageHeader({
        eyebrow: 'HR & Payroll<span class="meta-sep">·</span>hr.staff · hr.leave_request · hr.payroll_run',
        title: 'Faculty, Leave & Payroll',
        sub: 'Staff directory showing dual-role unified persons (e.g., Priya Raman is both staff & guardian) plus leave balance approvals.',
      }) +
      U.dataView({
        key: 'hr-staff',
        rows: staff,
        cardTitle: function (r) { return r.name; },
        cardStatus: function (r) { return U.statusText(r.status); },
        columns: [
          { label: 'Staff Member', render: function (r) { return '<div style="font-weight:600">' + U.esc(r.name) + (r.alsoGuardian ? ' <span class="tone-info" style="font-size:11.5px;font-weight:600">· Also Guardian</span>' : '') + '</div><div class="mono muted" style="font-size:11.5px">' + U.esc(r.code) + '</div>'; } },
          { label: 'Designation / Dept', render: function (r) { return U.esc(r.designation) + ' · ' + U.esc(r.department); } },
          { label: 'Leave Balance', align: 'right', render: function (r) { return '<span class="mono">' + r.leaveBalance + ' days</span>'; } },
          { label: 'Monthly Gross', align: 'right', render: function (r) { return '<span class="mono">' + U.fmtMoneyShort(r.salary) + '</span>'; } },
          { label: 'Status', render: function (r) { return U.statusText(r.status); } },
        ],
      }) +
      '<section class="cg-card" style="margin-top:16px"><div class="cg-card-head"><div><h2 class="cg-card-title">Staff Leave Requests</h2><div class="cg-card-sub">Approving auto-deducts from hr.leave_balance</div></div></div>' +
      '<div class="row-list">' + (leaves.length ? leaves.map(function (l) {
        return '<div class="row-item"><div class="row-item-main"><div class="row-item-title">' + U.esc(l.staffName) + ' · ' + U.esc(l.type) + ' (' + l.days + 'd)</div><div class="row-item-sub">' + U.esc(l.from) + ' to ' + U.esc(l.to) + ' · ' + U.esc(l.note) + '</div></div>' +
          (l.status === 'pending' ? '<button class="cg-btn cg-btn-sm cg-btn-primary" data-hr-approve="' + U.esc(l.id) + '">Approve</button>' : U.statusText(l.status)) + '</div>';
      }).join('') : '<p class="muted">No staff leave requests.</p>') + '</div></section>'
    );
  }

  function renderAlumni() {
    var alumni = S.byCampus(S.getState().alumni);
    var camps = S.byCampus(S.getState().campaigns);
    return (
      U.pageHeader({
        eyebrow: 'Alumni<span class="meta-sep">·</span>alumni.v_alumni_directory · alumni.v_donation_campaign_progress',
        title: 'Alumni Network & Giving',
        sub: 'Track graduate outcomes, active fundraising campaigns, and student mentorships.',
      }) +
      '<div class="grid-2" style="margin-bottom:16px">' + camps.map(function (c) {
        var pct = Math.min(100, Math.round((c.raised / c.goal) * 100));
        return '<section class="cg-card"><div class="cg-card-head"><div><h2 class="cg-card-title">' + U.esc(c.title) + '</h2><div class="cg-card-sub">' + c.donors + ' donors</div></div><span class="mono" style="font-weight:700">' + pct + '%</span></div>' +
          '<div class="progress-track" style="margin-bottom:8px"><div class="progress-fill is-ok" style="width:' + pct + '%"></div></div>' +
          '<div class="muted" style="font-size:12.5px">' + U.fmtMoneyShort(c.raised) + ' raised of ' + U.fmtMoneyShort(c.goal) + ' goal</div></section>';
      }).join('') + '</div>' +
      U.dataView({
        key: 'alumni',
        rows: alumni,
        cardTitle: function (r) { return r.name + ' (' + r.batch + ')'; },
        cardStatus: function (r) { return U.statusText(r.mentorAvailable ? 'available' : 'muted', r.mentorAvailable ? 'Mentor' : 'Alumnus'); },
        columns: [
          { label: 'Alumnus', render: function (r) { return '<div style="font-weight:600">' + U.esc(r.name) + '</div><div class="mono muted" style="font-size:11.5px">Class of ' + U.esc(r.batch) + '</div>'; } },
          { label: 'Program', render: function (r) { return U.esc(r.program); } },
          { label: 'Current Role', render: function (r) { return U.esc(r.role); } },
          { label: 'Mentorship', render: function (r) { return r.mentorAvailable ? U.statusText('available', 'Open to Mentor') : '<span class="muted">Inactive</span>'; } },
        ],
      })
    );
  }

  function renderPartners() {
    var drives = S.byCampus(S.getState().placementDrives);
    return (
      U.pageHeader({
        eyebrow: 'Partners & Placements<span class="meta-sep">·</span>partner.v_placement_drive_summary',
        title: 'Employer Drives & Internships',
        sub: 'Campus recruitment drives enforce minimum CGPA eligibility automatically via trigger.',
      }) +
      (drives.length
        ? U.dataView({
            key: 'partners',
            rows: drives,
            cardTitle: function (r) { return r.company + ' · ' + r.role; },
            cardStatus: function (r) { return U.statusText(r.status); },
            columns: [
              { label: 'Company / Role', render: function (r) { return '<div style="font-weight:600">' + U.esc(r.company) + '</div><div class="muted" style="font-size:11.5px">' + U.esc(r.role) + '</div>'; } },
              { label: 'Package', render: function (r) { return '<span class="mono" style="font-weight:600">' + U.esc(r.package) + '</span>'; } },
              { label: 'Min CGPA', align: 'right', render: function (r) { return '<span class="mono">' + r.minCgpa.toFixed(2) + '</span>'; } },
              { label: 'Eligible / Applied', align: 'right', render: function (r) { return '<span class="mono">' + r.eligibleCount + ' / ' + r.applicants + '</span>'; } },
              { label: 'Deadline', render: function (r) { return '<span class="mono">' + U.esc(r.deadline) + '</span>'; } },
              { label: 'Status', render: function (r) { return U.statusText(r.status); } },
            ],
          })
        : '<div class="cg-card"><p class="muted">Placement drives are enabled for Higher-Ed campuses. Switch to <strong>Greenwood City (GW-C)</strong> to inspect active employer drives.</p></div>')
    );
  }

  function renderIam() {
    var certs = S.byCampus(S.getState().certificates);
    var logs = S.byCampus(S.getState().auditLogs);
    return (
      U.pageHeader({
        eyebrow: 'Governance<span class="meta-sep">·</span>iam.role · docs.issued_certificate · audit.row_change_log',
        title: 'IAM, Certificates & Audit Log',
        sub: 'Role-based permissions, verifiable issued certificates, and append-only audit trail across all campus mutations.',
        actions: '<button class="cg-btn cg-btn-danger" id="btn-reset-demo">Reset Demo Data</button>',
      }) +
      '<section class="cg-card" style="margin-bottom:16px"><div class="cg-card-head"><div><h2 class="cg-card-title">Issued Certificates</h2><div class="cg-card-sub">docs.v_certificate_verification</div></div></div>' +
      '<div class="row-list">' + certs.map(function (c) {
        return '<div class="row-item"><div class="row-item-main"><div class="row-item-title">' + U.esc(c.type) + ' · ' + U.esc(c.studentName) + '</div><div class="row-item-sub"><span class="mono">' + U.esc(c.serial) + '</span> · Verify: <span class="mono">' + U.esc(c.verifyCode) + '</span>' + (c.issuedOn ? ' · Issued ' + U.esc(c.issuedOn) : '') + '</div></div>' +
          (c.status === 'requested' ? '<button class="cg-btn cg-btn-sm cg-btn-primary" data-cert-issue="' + U.esc(c.id) + '">Issue Certificate</button>' : U.statusText(c.status)) + '</div>';
      }).join('') + '</div></section>' +
      '<section class="cg-card"><div class="cg-card-head"><div><h2 class="cg-card-title">Append-Only Audit Trail</h2><div class="cg-card-sub">audit.row_change_log — immutable INSERT/UPDATE/BLOCK ledger</div></div></div>' +
      '<div class="table-wrap"><table class="cg-table"><thead><tr><th>Time</th><th>Action</th><th>Table</th><th>Actor</th><th>Summary</th></tr></thead><tbody>' +
      logs.map(function (l) {
        return '<tr><td class="mono muted">' + U.esc(l.time) + '</td><td>' + U.statusText(l.action === 'BLOCK' ? 'blocked' : 'active', l.action) + '</td><td class="mono" style="font-size:12px">' + U.esc(l.table) + '</td><td>' + U.esc(l.actor) + '</td><td>' + U.esc(l.summary) + '</td></tr>';
      }).join('') + '</tbody></table></div></section>'
    );
  }

  function render(route) {
    if (route === 'discipline') return renderDiscipline();
    if (route === 'visitor') return renderVisitor();
    if (route === 'events') return renderEvents();
    if (route === 'comms') return renderComms();
    if (route === 'hr') return renderHr();
    if (route === 'alumni') return renderAlumni();
    if (route === 'partners') return renderPartners();
    if (route === 'iam') return renderIam();
    return renderHealth();
  }

  function bind(container) {
    var meritBtn = container.querySelector('#btn-award-merit');
    if (meritBtn) {
      meritBtn.addEventListener('click', function () {
        S.addMeritRecord(meritBtn.getAttribute('data-stu'), 'Leadership Recognition', 5, 'Awarded from discipline ledger');
        U.toast('Awarded +5 merit points.');
      });
    }
    container.querySelectorAll('[data-gp-approve]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        S.updateGatePassStatus(btn.getAttribute('data-gp-approve'), 'approved');
        U.toast('Gate pass approved.');
      });
    });
    container.querySelectorAll('[data-evt-book]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        S.bookPtmSlot(btn.getAttribute('data-evt-book'));
        U.toast('PTM slot booked.');
      });
    });
    var ntcBtn = container.querySelector('#btn-new-notice');
    if (ntcBtn) {
      ntcBtn.addEventListener('click', function () {
        U.openModal('Publish Notice', (
          '<form class="cg-form-grid" id="ntc-form">' +
            '<div class="cg-field"><label>Headline</label><input class="cg-input" name="title" required placeholder="e.g., Sports Day Schedule"/></div>' +
            '<div class="cg-field"><label>Audience Scope</label><select class="cg-input" name="audience"><option>everyone</option><option>campus:' + S.getCampus().code + '</option><option>role:guardian</option><option>role:teacher</option></select></div>' +
            '<div class="cg-field"><label>Message</label><textarea class="cg-textarea" name="body" required></textarea></div>' +
            '<div style="display:flex;justify-content:flex-end;gap:8px"><button type="button" class="cg-btn" data-modal-close="1">Cancel</button><button type="submit" class="cg-btn cg-btn-primary">Publish</button></div>' +
          '</form>'
        ), function (m) {
          m.querySelector('#ntc-form').addEventListener('submit', function (ev) {
            ev.preventDefault();
            var fd = new FormData(ev.target);
            S.publishNotice(fd.get('title'), fd.get('audience'), fd.get('body'));
            U.closeModal();
            U.toast('Notice published to comms.notice.');
          });
        });
      });
    }
    container.querySelectorAll('[data-hr-approve]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        S.reviewStaffLeave(btn.getAttribute('data-hr-approve'), 'approved');
        U.toast('Staff leave approved.');
      });
    });
    container.querySelectorAll('[data-cert-issue]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        S.issueCertificate(btn.getAttribute('data-cert-issue'));
        U.toast('Certificate issued with verification code.');
      });
    });
    var resetBtn = container.querySelector('#btn-reset-demo');
    if (resetBtn) {
      resetBtn.addEventListener('click', function () {
        S.resetDemo();
        U.toast('LocalStorage demo records restored to seed state.');
      });
    }
  }

  root.SchoolViewsCampus = { render: render, bind: bind };
})(window);
