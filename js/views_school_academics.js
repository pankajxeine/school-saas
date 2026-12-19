/* Academic pages: students (SIS), admissions, academic, timetable, attendance, exams, lms */
(function (root) {
  'use strict';

  var U = root.SchoolUI;
  var S = root.SchoolStore;
  var R = root.SchoolRules;
  var searchQuery = '';

  function filterByQuery(rows, fields) {
    var q = String(searchQuery || '').trim().toLowerCase();
    if (!q) return rows;
    return rows.filter(function (r) {
      return fields.some(function (f) { return String(r[f] || '').toLowerCase().indexOf(q) !== -1; });
    });
  }

  function renderStudents() {
    var campus = S.getCampus();
    var all = S.byCampus(S.getState().students);
    var rows = filterByQuery(all, ['name', 'admissionNo', 'section', 'gradeOrProgram', 'guardianName']);
    var houses = S.byCampus(S.getState().houses);
    var lowCount = all.filter(function (st) { return R.isLowAttendance(R.calcAttendancePct(st.attendanceHistory), campus.attendanceThreshold); }).length;

    return (
      U.pageHeader({
        eyebrow: 'SIS & People<span class="meta-sep">·</span>sis.student · people.person · people.guardian',
        title: 'Students & Guardians',
        sub: 'Master student roster linked to unified people.person profiles, emergency allergies, transport routes, and guardian contact permissions.',
      }) +
      U.kpiStrip([
        { label: 'Sample Records', value: String(all.length), delta: campus.studentCount + ' total on campus' },
        { label: 'Low Attendance', value: String(lowCount), delta: 'Below ' + campus.attendanceThreshold + '% limit', tone: lowCount > 0 ? 'danger' : 'ok' },
        { label: 'Allergy Profiles', value: String(all.filter(function (s) { return s.allergens.length > 0; }).length), delta: 'Synced with canteen guard' },
        { label: campus.type === 'higher_ed' ? 'Hostel Residents' : 'Active Houses', value: String(campus.type === 'higher_ed' ? all.filter(function (s) { return !!s.hostelRoom; }).length : houses.length), delta: campus.type === 'higher_ed' ? 'hostel.bed_allocation' : 'sis.house standings' },
      ]) +
      U.dataView({
        key: 'students',
        rows: rows,
        toolbarLeft: '<input class="cg-input toolbar-search" data-acq-search placeholder="Filter student, ID, section..." value="' + U.esc(searchQuery) + '"/>',
        cardTitle: function (r) { return r.name; },
        cardStatus: function (r) {
          var p = R.calcAttendancePct(r.attendanceHistory);
          return U.statusText(R.isLowAttendance(p, campus.attendanceThreshold) ? 'overdue' : 'active', U.fmtPct(p));
        },
        columns: [
          { label: 'Student', render: function (r) { return '<div style="font-weight:600">' + U.esc(r.name) + '</div><div class="mono muted" style="font-size:11.5px">' + U.esc(r.admissionNo) + '</div>'; } },
          { label: campus.type === 'higher_ed' ? 'Program / Section' : 'Grade / Section', render: function (r) { return U.esc(r.gradeOrProgram) + ' · ' + U.esc(r.section); } },
          { label: 'Guardian', render: function (r) { return U.esc(r.guardianName) + '<div class="muted" style="font-size:11.5px">' + U.esc(r.guardianPhone) + '</div>'; } },
          { label: 'Attendance', align: 'right', render: function (r) {
            var p = R.calcAttendancePct(r.attendanceHistory);
            var low = R.isLowAttendance(p, campus.attendanceThreshold);
            return '<span class="mono ' + (low ? 'tone-danger' : 'tone-ok') + '" style="font-weight:600">' + U.fmtPct(p) + '</span>';
          }},
          { label: campus.type === 'higher_ed' ? 'CGPA' : 'Avg / Merits', align: 'right', render: function (r) {
            return '<span class="mono">' + (r.cgpa ? r.cgpa.toFixed(2) : U.fmtPct(r.gpaOrPct)) + '</span>';
          }},
          { label: 'Safety / Allergies', render: function (r) {
            if (!r.allergens.length) return '<span class="muted">None recorded</span>';
            var a = r.allergens[0];
            return U.statusText(a.severity === 'anaphylaxis' ? 'anaphylaxis' : 'severe', a.allergen + ' (' + a.severity + ')');
          }},
          { label: 'Profile', isAction: true, align: 'right', render: function (r) {
            return '<button class="cg-btn cg-btn-sm" data-view-student="' + U.esc(r.id) + '">Inspect</button>';
          }},
        ],
      })
    );
  }

  function renderAdmissions() {
    var rows = filterByQuery(S.byCampus(S.getState().admissions), ['applicant', 'refNo', 'target', 'status']);
    var offered = rows.filter(function (r) { return r.status === 'offered' || r.status === 'accepted'; }).length;
    return (
      U.pageHeader({
        eyebrow: 'Admissions<span class="meta-sep">·</span>admission.inquiry · admission.application',
        title: 'Admissions Pipeline',
        sub: 'Track prospective inquiries, seat caps, assessments, offers, and status transitions with full audit history.',
        actions: '<button class="cg-btn cg-btn-primary" id="btn-new-adm">New Application</button>',
      }) +
      U.kpiStrip([
        { label: 'Applications', value: String(rows.length), delta: 'Current campus cycle' },
        { label: 'Offers / Accepted', value: String(offered), delta: 'Seat allocation reserved', tone: 'ok' },
        { label: 'Under Review', value: String(rows.filter(function (r) { return r.status === 'under_review' || r.status === 'submitted'; }).length), delta: 'Awaiting committee decision' },
        { label: 'Assessments', value: String(rows.filter(function (r) { return r.status === 'assessment_scheduled'; }).length), delta: 'admission.application_assessment' },
      ]) +
      U.dataView({
        key: 'admissions',
        rows: rows,
        toolbarLeft: '<input class="cg-input toolbar-search" data-acq-search placeholder="Search applicant or ref..." value="' + U.esc(searchQuery) + '"/>',
        cardTitle: function (r) { return r.applicant; },
        cardStatus: function (r) { return U.statusText(r.status); },
        columns: [
          { label: 'Applicant', render: function (r) { return '<div style="font-weight:600">' + U.esc(r.applicant) + '</div><div class="mono muted" style="font-size:11.5px">' + U.esc(r.refNo) + '</div>'; } },
          { label: 'Target Grade / Program', render: function (r) { return U.esc(r.target); } },
          { label: 'Source', render: function (r) { return U.esc(r.source); } },
          { label: 'Submitted', render: function (r) { return '<span class="mono muted">' + U.esc(r.submittedOn) + '</span>'; } },
          { label: 'Status', render: function (r) { return U.statusText(r.status); } },
          { label: 'Advance', isAction: true, align: 'right', render: function (r) {
            var nextMap = { submitted: 'under_review', under_review: 'offered', assessment_scheduled: 'offered', offered: 'accepted', accepted: 'enrolled' };
            var next = nextMap[r.status];
            return next ? '<button class="cg-btn cg-btn-sm cg-btn-primary" data-adm-advance="' + U.esc(r.id) + '" data-next="' + next + '">Move to ' + U.statusLabel(next) + '</button>' : '<span class="muted">Finalized</span>';
          }},
        ],
      })
    );
  }

  function renderAcademic() {
    var campus = S.getCampus();
    var rows = filterByQuery(S.byCampus(S.getState().offerings), ['code', 'title', 'instructor', 'section', 'room']);
    return (
      U.pageHeader({
        eyebrow: 'Academics<span class="meta-sep">·</span>academic.course_offering · academic.section',
        title: campus.type === 'higher_ed' ? 'Programs & Credit Offerings' : 'Grade Levels & Subject Offerings',
        sub: campus.type === 'higher_ed'
          ? 'Higher-ed credit-bearing courses feeding term GPA and CGPA calculations.'
          : 'K-12 homeroom sections and subject offerings with teacher allocation.',
      }) +
      U.dataView({
        key: 'academic',
        rows: rows,
        toolbarLeft: '<input class="cg-input toolbar-search" data-acq-search placeholder="Search course, room, instructor..." value="' + U.esc(searchQuery) + '"/>',
        cardTitle: function (r) { return r.code + ' · ' + r.title; },
        cardStatus: function (r) { return U.statusText(r.status); },
        columns: [
          { label: 'Offering', render: function (r) { return '<div style="font-weight:600">' + U.esc(r.title) + '</div><div class="mono muted" style="font-size:11.5px">' + U.esc(r.code) + ' · Section ' + U.esc(r.section) + '</div>'; } },
          { label: 'Instructor', render: function (r) { return U.esc(r.instructor); } },
          { label: 'Room / Schedule', render: function (r) { return U.esc(r.room) + ' · ' + U.esc(r.schedule); } },
          { label: 'Credits', align: 'right', render: function (r) { return '<span class="mono">' + (r.credits > 0 ? r.credits : '—') + '</span>'; } },
          { label: 'Enrolled', align: 'right', render: function (r) { return '<span class="mono">' + r.enrolled + '</span>'; } },
          { label: 'Class Avg', align: 'right', render: function (r) { return '<span class="mono" style="font-weight:600">' + U.fmtPct(r.avgScore) + '</span>'; } },
        ],
      })
    );
  }

  function renderTimetable() {
    var rows = filterByQuery(S.byCampus(S.getState().timetable), ['day', 'course', 'section', 'teacher', 'room']);
    return (
      U.pageHeader({
        eyebrow: 'Timetable<span class="meta-sep">·</span>timetable.v_timetable · timetable.substitution',
        title: 'Schedules & Substitutions',
        sub: 'Clash-free room, teacher, and section schedules with live day-of substitution cover notes.',
      }) +
      U.dataView({
        key: 'timetable',
        rows: rows,
        toolbarLeft: '<input class="cg-input toolbar-search" data-acq-search placeholder="Filter day, course, room..." value="' + U.esc(searchQuery) + '"/>',
        cardTitle: function (r) { return r.day + ' · ' + r.course; },
        cardStatus: function (r) { return r.substitution ? U.statusText('pending', 'Substituted') : U.statusText('active', 'Scheduled'); },
        columns: [
          { label: 'Day / Period', render: function (r) { return '<div style="font-weight:600">' + U.esc(r.day) + '</div><div class="mono muted" style="font-size:11.5px">' + U.esc(r.period) + '</div>'; } },
          { label: 'Course', render: function (r) { return '<span class="mono" style="font-weight:600">' + U.esc(r.course) + '</span> · ' + U.esc(r.section); } },
          { label: 'Instructor', render: function (r) { return U.esc(r.teacher); } },
          { label: 'Room', render: function (r) { return '<span class="mono">' + U.esc(r.room) + '</span>'; } },
          { label: 'Substitution', render: function (r) { return r.substitution ? U.statusText('pending', r.substitution) : '<span class="muted">Regular schedule</span>'; } },
        ],
      })
    );
  }

  function renderAttendance() {
    var campus = S.getCampus();
    var sessions = S.byCampus(S.getState().attendanceSessions);
    var students = S.getState().students;
    var leaves = S.byCampus(S.getState().studentLeaves);
    var codes = ['P', 'A', 'L', 'E', 'H', 'OD'];

    var sessHtml = sessions.map(function (sess) {
      var rowsHtml = sess.entries.map(function (e) {
        var stu = students.find(function (s) { return s.id === e.studentId; });
        if (!stu) return '';
        var pct = R.calcAttendancePct(stu.attendanceHistory);
        var low = R.isLowAttendance(pct, campus.attendanceThreshold);
        return (
          '<tr>' +
            '<td><div style="font-weight:600">' + U.esc(stu.name) + '</div><div class="mono muted" style="font-size:11.5px">' + U.esc(stu.admissionNo) + '</div></td>' +
            '<td class="is-right"><span class="mono ' + (low ? 'tone-danger' : 'tone-ok') + '" style="font-weight:600">' + U.fmtPct(pct) + '</span></td>' +
            '<td><div class="att-group">' + codes.map(function (c) {
              return '<button type="button" class="att-btn' + (e.code === c ? ' is-selected-' + c : '') + '" data-att-sess="' + U.esc(sess.id) + '" data-att-stu="' + U.esc(stu.id) + '" data-att-code="' + c + '">' + c + '</button>';
            }).join('') + '</div></td>' +
            '<td class="muted" style="font-size:12px">' + U.esc(e.reason || '—') + '</td>' +
          '</tr>'
        );
      }).join('');

      return (
        '<section class="cg-card" style="margin-bottom:16px">' +
          '<div class="cg-card-head">' +
            '<div><h2 class="cg-card-title">' + U.esc(sess.course) + ' · Section ' + U.esc(sess.section) + ' (' + U.esc(sess.period) + ')</h2>' +
            '<div class="cg-card-sub">' + U.esc(sess.date) + ' · Taken by ' + U.esc(sess.takenBy) + ' · ' + U.statusText(sess.status) + '</div></div>' +
            (sess.status === 'open'
              ? '<button class="cg-btn cg-btn-sm cg-btn-primary" data-submit-sess="' + U.esc(sess.id) + '">Submit Register</button>'
              : '<span class="muted" style="font-size:12px">Corrections require a reason</span>') +
          '</div>' +
          '<div class="table-wrap"><table class="cg-table"><thead><tr><th>Student</th><th class="is-right">Running %</th><th>Mark Code (P/A/L/E/H/OD)</th><th>Audit Note</th></tr></thead><tbody>' + rowsHtml + '</tbody></table></div>' +
        '</section>'
      );
    }).join('');

    var leaveHtml = '<section class="cg-card"><div class="cg-card-head"><div><h2 class="cg-card-title">Student Leave Requests</h2><div class="cg-card-sub">attendance.student_leave_request</div></div></div>' +
      '<div class="row-list">' + (leaves.length ? leaves.map(function (l) {
        return '<div class="row-item"><div class="row-item-main"><div class="row-item-title">' + U.esc(l.studentName) + ' · ' + U.esc(l.from) + ' to ' + U.esc(l.to) + '</div><div class="row-item-sub">' + U.esc(l.reason) + '</div></div>' +
          (l.status === 'pending'
            ? '<button class="cg-btn cg-btn-sm cg-btn-primary" data-lv-approve="' + U.esc(l.id) + '">Approve</button>'
            : U.statusText(l.status)) + '</div>';
      }).join('') : '<p class="muted">No leave requests on file.</p>') + '</div></section>';

    return (
      U.pageHeader({
        eyebrow: 'Attendance<span class="meta-sep">·</span>attendance.student_attendance · fn_student_attendance_pct',
        title: 'Attendance Register & Leave Queue',
        sub: 'Weighted calculation: Present (P), Late (L), and On-Duty (OD) = 1.0 · Half-day (H) = 0.5 · Absent (A) = 0.0 · Excused (E) excluded from denominator.',
      }) + sessHtml + leaveHtml
    );
  }

  function renderExams() {
    var exams = S.byCampus(S.getState().exams);
    var results = S.byCampus(S.getState().courseResults);
    var examsHtml = U.dataView({
      key: 'exams',
      rows: exams,
      cardTitle: function (r) { return r.name; },
      cardStatus: function (r) { return U.statusText(r.status); },
      columns: [
        { label: 'Exam', render: function (r) { return '<div style="font-weight:600">' + U.esc(r.name) + '</div><div class="mono muted" style="font-size:11.5px">' + U.esc(r.course) + '</div>'; } },
        { label: 'Assessment Weights', render: function (r) {
          var check = R.validateAssessmentWeights(r.weights.map(function (w) { return w.pct; }));
          return r.weights.map(function (w) { return U.esc(w.label) + ' ' + w.pct + '%'; }).join(' · ') + ' <span class="mono ' + (check.valid ? 'tone-ok' : 'tone-danger') + '">(' + check.total + '%)</span>';
        }},
        { label: 'Date', render: function (r) { return '<span class="mono muted">' + U.esc(r.date) + '</span>'; } },
        { label: 'Status', render: function (r) { return U.statusText(r.status); } },
      ],
    });

    var resHtml = '<section class="cg-card" style="margin-top:16px"><div class="cg-card-head"><div><h2 class="cg-card-title">Published Course Results & Grade Bands</h2><div class="cg-card-sub">exam.fn_grade_band · exam.fn_term_gpa</div></div></div>' +
      '<div class="table-wrap"><table class="cg-table"><thead><tr><th>Course</th><th>Title</th><th class="is-right">Credits</th><th class="is-right">Score</th><th class="is-right">Band</th><th class="is-right">Grade Pt</th></tr></thead><tbody>' +
      results.map(function (r) {
        var b = R.resolveGradeBand(r.percentage);
        return '<tr><td class="mono" style="font-weight:600">' + U.esc(r.course) + '</td><td>' + U.esc(r.title) + '</td><td class="is-right mono">' + (r.credits || '—') + '</td><td class="is-right mono">' + r.percentage.toFixed(1) + '%</td><td class="is-right mono" style="font-weight:700">' + (b ? b.letter : '—') + '</td><td class="is-right mono">' + (b ? b.point.toFixed(1) : '—') + '</td></tr>';
      }).join('') + '</tbody></table></div></section>';

    return U.pageHeader({
      eyebrow: 'Exams & Grading<span class="meta-sep">·</span>exam.assessment_weight · exam.report_card',
      title: 'Exams, Weights & GPA Results',
      sub: 'Assessment weight caps are validated at <= 100% and percentages map automatically to letter grades and 4.0 quality points.',
    }) + examsHtml + resHtml;
  }

  function renderLms() {
    var assignments = S.byCampus(S.getState().assignments);
    var subs = S.byCampus(S.getState().submissions);
    return (
      U.pageHeader({
        eyebrow: 'LMS<span class="meta-sep">·</span>lms.assignment · lms.assignment_submission',
        title: 'Coursework & Grading Queue',
        sub: 'Published assignments, submission tracking, late penalties, and instructor scoring.',
      }) +
      U.dataView({
        key: 'lms-assign',
        rows: assignments,
        cardTitle: function (r) { return r.course + ' · ' + r.title; },
        cardStatus: function (r) { return U.statusText(r.status); },
        columns: [
          { label: 'Assignment', render: function (r) { return '<div style="font-weight:600">' + U.esc(r.title) + '</div><div class="mono muted" style="font-size:11.5px">' + U.esc(r.course) + ' · Section ' + U.esc(r.section) + '</div>'; } },
          { label: 'Due On', render: function (r) { return '<span class="mono">' + U.esc(r.dueOn) + '</span>'; } },
          { label: 'Submissions', align: 'right', render: function (r) { return '<span class="mono">' + r.submittedCount + ' / ' + r.totalCount + '</span>'; } },
          { label: 'Max Pts', align: 'right', render: function (r) { return '<span class="mono">' + r.maxPoints + '</span>'; } },
          { label: 'Status', render: function (r) { return U.statusText(r.status); } },
        ],
      }) +
      '<section class="cg-card" style="margin-top:16px"><div class="cg-card-head"><div><h2 class="cg-card-title">Recent Submissions</h2><div class="cg-card-sub">lms.assignment_submission</div></div></div>' +
      '<div class="row-list">' + subs.map(function (s) {
        return '<div class="row-item"><div class="row-item-main"><div class="row-item-title">' + U.esc(s.studentName) + '</div><div class="row-item-sub">' + U.esc(s.submittedAt) + (s.feedback ? ' · ' + U.esc(s.feedback) : '') + '</div></div>' +
          (s.score !== null ? '<span class="mono tone-ok" style="font-weight:700">' + s.score + '/' + s.maxPoints + '</span>' : '<button class="cg-btn cg-btn-sm cg-btn-primary" data-lms-grade="' + U.esc(s.id) + '" data-max="' + s.maxPoints + '">Grade</button>') +
          '</div>';
      }).join('') + '</div></section>'
    );
  }

  function render(route) {
    if (route === 'admissions') return renderAdmissions();
    if (route === 'academic') return renderAcademic();
    if (route === 'timetable') return renderTimetable();
    if (route === 'attendance') return renderAttendance();
    if (route === 'exams') return renderExams();
    if (route === 'lms') return renderLms();
    return renderStudents();
  }

  function bind(container, rerender) {
    var searchEl = container.querySelector('[data-acq-search]');
    if (searchEl) {
      searchEl.addEventListener('input', function () {
        searchQuery = searchEl.value;
        rerender(true);
      });
    }
    container.querySelectorAll('[data-view-student]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var stu = S.getState().students.find(function (x) { return x.id === btn.getAttribute('data-view-student'); });
        if (!stu) return;
        var pct = R.calcAttendancePct(stu.attendanceHistory);
        U.openModal(stu.name + ' · Student Record', (
          '<div class="stack-sm">' +
            '<div class="data-card-rows">' +
              '<div><span class="data-card-label">Admission No</span><span class="mono">' + U.esc(stu.admissionNo) + '</span></div>' +
              '<div><span class="data-card-label">Section / Program</span><span>' + U.esc(stu.gradeOrProgram + ' · ' + stu.section) + '</span></div>' +
              '<div><span class="data-card-label">Guardian</span><span>' + U.esc(stu.guardianName) + '</span></div>' +
              '<div><span class="data-card-label">Phone</span><span class="mono">' + U.esc(stu.guardianPhone) + '</span></div>' +
              '<div><span class="data-card-label">Attendance</span><span class="mono">' + U.fmtPct(pct) + '</span></div>' +
              '<div><span class="data-card-label">Blood Group</span><span class="mono">' + U.esc(stu.bloodGroup) + '</span></div>' +
              '<div><span class="data-card-label">Transport / Hostel</span><span>' + U.esc(stu.hostelRoom || stu.routeName) + '</span></div>' +
              '<div><span class="data-card-label">House Merits</span><span class="mono">' + stu.merits + ' pts</span></div>' +
            '</div>' +
            '<div style="border-top:1px solid var(--border-subtle);padding-top:10px">' +
              '<div class="data-card-label" style="margin-bottom:4px">Allergies (health & canteen.person_allergen)</div>' +
              (stu.allergens.length ? stu.allergens.map(function (a) { return '<div>' + U.statusText(a.severity === 'anaphylaxis' ? 'anaphylaxis' : 'severe', a.allergen + ' · ' + a.severity) + ' — <span class="muted">' + U.esc(a.notes) + '</span></div>'; }).join('') : '<span class="muted">No known allergies recorded.</span>') +
            '</div>' +
          '</div>'
        ));
      });
    });
    var newAdmBtn = container.querySelector('#btn-new-adm');
    if (newAdmBtn) {
      newAdmBtn.addEventListener('click', function () {
        U.openModal('New Admission Application', (
          '<form class="cg-form-grid" id="adm-form">' +
            '<div class="cg-field"><label>Applicant Name</label><input class="cg-input" name="applicant" required placeholder="e.g., Maya Patel"/></div>' +
            '<div class="cg-field"><label>Target Grade / Program</label><input class="cg-input" name="target" required value="' + (S.getCampus().type === 'higher_ed' ? 'BSc Computer Science' : 'Grade 7') + '"/></div>' +
            '<div class="cg-field"><label>Source</label><select class="cg-input" name="source"><option>Website Inquiry</option><option>Referral</option><option>Open House</option><option>Transfer Portal</option></select></div>' +
            '<div style="display:flex;justify-content:flex-end;gap:8px"><button type="button" class="cg-btn" data-modal-close="1">Cancel</button><button type="submit" class="cg-btn cg-btn-primary">Create Application</button></div>' +
          '</form>'
        ), function (modalEl) {
          modalEl.querySelector('#adm-form').addEventListener('submit', function (ev) {
            ev.preventDefault();
            var fd = new FormData(ev.target);
            S.addAdmissionInquiry(fd.get('applicant'), fd.get('target'), fd.get('source'));
            U.closeModal();
            U.toast('Application added to admission pipeline.');
          });
        });
      });
    }
    container.querySelectorAll('[data-adm-advance]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        S.advanceApplicationStatus(btn.getAttribute('data-adm-advance'), btn.getAttribute('data-next'));
        U.toast('Application moved to ' + btn.getAttribute('data-next').replace(/_/g, ' ') + '.');
      });
    });
    container.querySelectorAll('[data-att-code]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var sessId = btn.getAttribute('data-att-sess');
        var stuId = btn.getAttribute('data-att-stu');
        var code = btn.getAttribute('data-att-code');
        var sess = S.getState().attendanceSessions.find(function (s) { return s.id === sessId; });
        if (sess && sess.status === 'submitted') {
          U.openModal('Correction Reason Required', (
            '<form class="cg-form-grid" id="att-reason-form">' +
              '<p class="muted" style="font-size:13px">attendance.tg_student_attendance_guard requires a reason before updating a submitted register.</p>' +
              '<div class="cg-field"><label>Reason for changing mark to ' + U.esc(code) + '</label><input class="cg-input" name="reason" required placeholder="e.g., Doctor note verified"/></div>' +
              '<div style="display:flex;justify-content:flex-end;gap:8px"><button type="button" class="cg-btn" data-modal-close="1">Cancel</button><button type="submit" class="cg-btn cg-btn-primary">Save Correction</button></div>' +
            '</form>'
          ), function (m) {
            m.querySelector('#att-reason-form').addEventListener('submit', function (ev) {
              ev.preventDefault();
              var r = new FormData(ev.target).get('reason');
              S.markAttendance(sessId, stuId, code, r);
              U.closeModal();
              U.toast('Attendance updated with audit reason.');
            });
          });
        } else {
          S.markAttendance(sessId, stuId, code, '');
          U.toast('Marked ' + code + '.');
        }
      });
    });
    container.querySelectorAll('[data-submit-sess]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        S.submitAttendanceSession(btn.getAttribute('data-submit-sess'));
        U.toast('Attendance session submitted and locked against silent edits.');
      });
    });
    container.querySelectorAll('[data-lv-approve]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        S.reviewStudentLeave(btn.getAttribute('data-lv-approve'), 'approved');
        U.toast('Student leave approved.');
      });
    });
    container.querySelectorAll('[data-lms-grade]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var subId = btn.getAttribute('data-lms-grade');
        var max = Number(btn.getAttribute('data-max')) || 100;
        S.gradeSubmission(subId, Math.round(max * 0.92), 'Well structured solution.');
        U.toast('Submission graded (' + Math.round(max * 0.92) + '/' + max + ').');
      });
    });
  }

  root.SchoolViewsAcademics = { render: render, bind: bind };
})(window);
