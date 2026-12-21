import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import '../domain/school_rules.dart';
import '../models/school_models.dart';

class SchoolController extends ChangeNotifier {
  static String todayIso = '2026-12-21';

  bool loaded = false;
  ThemeMode themeMode = ThemeMode.light;
  String activeCampusId = 'GW-N';
  CampusPersona activePersona = CampusPersona.staff;
  String selectedChildId = 'stu-n-02';

  int totalSchemas = 26;
  int totalTables = 203;
  int totalViews = 14;
  int totalFunctions = 152;
  List<SchemaEntry> schemas = [];

  Map<String, Map<String, PersonaProfile>> _personasByCampus = {};
  List<CampusTenant> campuses = [];
  List<HouseRecord> _houses = [];
  List<StudentRecord> _students = [];
  List<StaffRecord> _staff = [];
  List<OfferingRecord> _offerings = [];
  List<TimetableSlot> _timetable = [];
  List<AttendanceSession> _attendanceSessions = [];
  List<StudentLeaveRecord> _studentLeaves = [];
  List<StaffLeaveRecord> _staffLeaves = [];
  List<AssignmentRecord> _assignments = [];
  List<SubmissionRecord> _submissions = [];
  List<ExamPlan> _exams = [];
  List<CourseResultRecord> _results = [];
  List<AdmissionRecord> _admissions = [];
  List<FeeInvoice> _invoices = [];
  List<ExpenseRecord> _expenses = [];
  List<CanteenItem> _canteenMenu = [];
  List<CanteenWallet> _wallets = [];
  List<CanteenOrderRecord> _canteenOrders = [];
  List<LibraryBook> _books = [];
  List<BookLoan> _loans = [];
  List<VehicleRecord> _vehicles = [];
  List<OutpassRecord> _outpasses = [];
  List<InventoryItem> _inventory = [];
  List<ClinicVisit> _clinicVisits = [];
  List<DisciplineRecord> _discipline = [];
  List<GatePassRecord> _gatePasses = [];
  List<VisitorRecord> _visitors = [];
  List<EventRecord> _events = [];
  List<PtmSlotRecord> _ptmSlots = [];
  List<NoticeRecord> _notices = [];
  List<AlumniRecord> _alumni = [];
  List<CampaignRecord> _campaigns = [];
  List<PlacementDrive> _placements = [];
  List<CertificateRecord> _certificates = [];
  List<AuditLogRecord> _auditLogs = [];
  List<NotificationRecord> _notifications = [];

  Future<void> initialize() async {
    final seedRaw = await rootBundle.loadString('assets/data/school_seed.json');
    final catRaw = await rootBundle.loadString('assets/data/schema_catalog.json');
    _applySeedJson(jsonDecode(seedRaw) as Map<String, dynamic>);
    _applyCatalogJson(jsonDecode(catRaw) as Map<String, dynamic>);
    loaded = true;
    notifyListeners();
  }

  Future<void> resetDemo() async {
    await initialize();
  }

  void _applyCatalogJson(Map<String, dynamic> j) {
    totalSchemas = (j['totalSchemas'] as num?)?.toInt() ?? 26;
    totalTables = (j['totalTables'] as num?)?.toInt() ?? 203;
    totalViews = (j['totalViews'] as num?)?.toInt() ?? 14;
    totalFunctions = (j['totalFunctions'] as num?)?.toInt() ?? 152;
    schemas = (j['schemas'] as List? ?? const [])
        .map((e) => SchemaEntry.fromJson(Map<String, dynamic>.from(e as Map)))
        .toList();
  }

  List<T> _parseList<T>(Map<String, dynamic> j, String key, T Function(Map<String, dynamic>) fn) {
    return (j[key] as List? ?? const [])
        .map((e) => fn(Map<String, dynamic>.from(e as Map)))
        .toList();
  }

  void _applySeedJson(Map<String, dynamic> j) {
    todayIso = (j['today']?.toString() ?? '2026-12-21');
    activeCampusId = (j['activeCampusId']?.toString() ?? 'GW-N');
    selectedChildId = (j['selectedChildId']?.toString() ?? 'stu-n-02');
    campuses = _parseList(j, 'campuses', CampusTenant.fromJson);
    _houses = _parseList(j, 'houses', HouseRecord.fromJson);
    _students = _parseList(j, 'students', StudentRecord.fromJson);
    _staff = _parseList(j, 'staff', StaffRecord.fromJson);
    _offerings = _parseList(j, 'offerings', OfferingRecord.fromJson);
    _timetable = _parseList(j, 'timetable', TimetableSlot.fromJson);
    _attendanceSessions = _parseList(j, 'attendanceSessions', AttendanceSession.fromJson);
    _studentLeaves = _parseList(j, 'studentLeaves', StudentLeaveRecord.fromJson);
    _staffLeaves = _parseList(j, 'staffLeaves', StaffLeaveRecord.fromJson);
    _assignments = _parseList(j, 'assignments', AssignmentRecord.fromJson);
    _submissions = _parseList(j, 'submissions', SubmissionRecord.fromJson);
    _exams = _parseList(j, 'exams', ExamPlan.fromJson);
    _results = _parseList(j, 'courseResults', CourseResultRecord.fromJson);
    _admissions = _parseList(j, 'admissions', AdmissionRecord.fromJson);
    _invoices = _parseList(j, 'invoices', FeeInvoice.fromJson);
    _expenses = _parseList(j, 'expenses', ExpenseRecord.fromJson);
    _canteenMenu = _parseList(j, 'canteenMenu', CanteenItem.fromJson);
    _wallets = _parseList(j, 'wallets', CanteenWallet.fromJson);
    _canteenOrders = _parseList(j, 'canteenOrders', CanteenOrderRecord.fromJson);
    _books = _parseList(j, 'books', LibraryBook.fromJson);
    _loans = _parseList(j, 'loans', BookLoan.fromJson);
    _vehicles = _parseList(j, 'vehicles', VehicleRecord.fromJson);
    _outpasses = _parseList(j, 'outpasses', OutpassRecord.fromJson);
    _inventory = _parseList(j, 'inventoryItems', InventoryItem.fromJson);
    _clinicVisits = _parseList(j, 'clinicVisits', ClinicVisit.fromJson);
    _discipline = _parseList(j, 'disciplineRecords', DisciplineRecord.fromJson);
    _gatePasses = _parseList(j, 'gatePasses', GatePassRecord.fromJson);
    _visitors = _parseList(j, 'visitorsOnCampus', VisitorRecord.fromJson);
    _events = _parseList(j, 'events', EventRecord.fromJson);
    _ptmSlots = _parseList(j, 'ptmSlots', PtmSlotRecord.fromJson);
    _notices = _parseList(j, 'notices', NoticeRecord.fromJson);
    _alumni = _parseList(j, 'alumni', AlumniRecord.fromJson);
    _campaigns = _parseList(j, 'campaigns', CampaignRecord.fromJson);
    _placements = _parseList(j, 'placementDrives', PlacementDrive.fromJson);
    _certificates = _parseList(j, 'certificates', CertificateRecord.fromJson);
    _auditLogs = _parseList(j, 'auditLogs', AuditLogRecord.fromJson);
    _notifications = _parseList(j, 'notifications', NotificationRecord.fromJson);

    final rawP = j['personas'] as Map? ?? const {};
    _personasByCampus = {};
    for (final entry in rawP.entries) {
      final inner = <String, PersonaProfile>{};
      if (entry.value is Map) {
        for (final pe in (entry.value as Map).entries) {
          inner[pe.key.toString()] = PersonaProfile.fromJson(Map<String, dynamic>.from(pe.value as Map));
        }
      }
      _personasByCampus[entry.key.toString()] = inner;
    }
  }

  CampusTenant get activeCampus => campuses.firstWhere(
        (c) => c.id == activeCampusId,
        orElse: () => campuses.first,
      );

  PersonaProfile get currentPersonaProfile =>
      _personasByCampus[activeCampusId]?[activePersona.name] ??
      const PersonaProfile(personId: 'p0', name: 'Campus User', title: 'Member', email: '');

  String get activePersonaLabel => switch (activePersona) {
        CampusPersona.staff => 'Staff / Admin',
        CampusPersona.teacher => 'Teacher',
        CampusPersona.parent => 'Parent / Guardian',
        CampusPersona.student => 'Student',
      };

  List<StudentRecord> get campusStudents => _students.where((e) => e.campusId == activeCampusId).toList();
  List<HouseRecord> get campusHouses => _houses.where((e) => e.campusId == activeCampusId).toList();
  List<StaffRecord> get campusStaff => _staff.where((e) => e.campusId == activeCampusId).toList();
  List<OfferingRecord> get campusOfferings => _offerings.where((e) => e.campusId == activeCampusId).toList();
  List<TimetableSlot> get campusTimetable => _timetable.where((e) => e.campusId == activeCampusId).toList();
  List<AttendanceSession> get campusAttendanceSessions => _attendanceSessions.where((e) => e.campusId == activeCampusId).toList();
  List<StudentLeaveRecord> get campusStudentLeaves => _studentLeaves.where((e) => e.campusId == activeCampusId).toList();
  List<StaffLeaveRecord> get campusStaffLeaves => _staffLeaves.where((e) => e.campusId == activeCampusId).toList();
  List<AssignmentRecord> get campusAssignments => _assignments.where((e) => e.campusId == activeCampusId).toList();
  List<SubmissionRecord> get campusSubmissions => _submissions.where((e) => e.campusId == activeCampusId).toList();
  List<ExamPlan> get campusExams => _exams.where((e) => e.campusId == activeCampusId).toList();
  List<CourseResultRecord> get campusResults => _results.where((e) => e.campusId == activeCampusId).toList();
  List<AdmissionRecord> get campusAdmissions => _admissions.where((e) => e.campusId == activeCampusId).toList();
  List<FeeInvoice> get campusInvoices => _invoices.where((e) => e.campusId == activeCampusId).toList();
  List<ExpenseRecord> get campusExpenses => _expenses.where((e) => e.campusId == activeCampusId).toList();
  List<CanteenItem> get campusCanteenMenu => _canteenMenu.where((e) => e.campusId == activeCampusId).toList();
  List<CanteenOrderRecord> get campusCanteenOrders => _canteenOrders.where((e) => e.campusId == activeCampusId).toList();
  List<LibraryBook> get campusBooks => _books.where((e) => e.campusId == activeCampusId).toList();
  List<BookLoan> get campusLoans => _loans.where((e) => e.campusId == activeCampusId).toList();
  List<VehicleRecord> get campusVehicles => _vehicles.where((e) => e.campusId == activeCampusId).toList();
  List<OutpassRecord> get campusOutpasses => _outpasses.where((e) => e.campusId == activeCampusId).toList();
  List<InventoryItem> get campusInventory => _inventory.where((e) => e.campusId == activeCampusId).toList();
  List<ClinicVisit> get campusClinicVisits => _clinicVisits.where((e) => e.campusId == activeCampusId).toList();
  List<DisciplineRecord> get campusDiscipline => _discipline.where((e) => e.campusId == activeCampusId).toList();
  List<GatePassRecord> get campusGatePasses => _gatePasses.where((e) => e.campusId == activeCampusId).toList();
  List<VisitorRecord> get campusVisitors => _visitors.where((e) => e.campusId == activeCampusId).toList();
  List<EventRecord> get campusEvents => _events.where((e) => e.campusId == activeCampusId).toList();
  List<PtmSlotRecord> get campusPtmSlots => _ptmSlots.where((e) => e.campusId == activeCampusId).toList();
  List<NoticeRecord> get campusNotices => _notices.where((e) => e.campusId == activeCampusId).toList();
  List<AlumniRecord> get campusAlumni => _alumni.where((e) => e.campusId == activeCampusId).toList();
  List<CampaignRecord> get campusCampaigns => _campaigns.where((e) => e.campusId == activeCampusId).toList();
  List<PlacementDrive> get campusPlacements => _placements.where((e) => e.campusId == activeCampusId).toList();
  List<CertificateRecord> get campusCertificates => _certificates.where((e) => e.campusId == activeCampusId).toList();
  List<AuditLogRecord> get campusAuditLogs => _auditLogs.where((e) => e.campusId == activeCampusId).toList();
  List<NotificationRecord> get campusNotifications => _notifications.where((e) => e.campusId == activeCampusId).toList();
  int get unreadNotificationCount => campusNotifications.where((n) => !n.read).length;

  List<StudentRecord> get parentChildren {
    final ids = _personasByCampus[activeCampusId]?['parent']?.childIds ?? const [];
    final matched = campusStudents.where((s) => ids.contains(s.id)).toList();
    return matched.isNotEmpty ? matched : campusStudents.take(1).toList();
  }

  StudentRecord get selectedChild => parentChildren.firstWhere(
        (s) => s.id == selectedChildId,
        orElse: () => parentChildren.first,
      );

  StudentRecord get currentStudent {
    final sid = _personasByCampus[activeCampusId]?['student']?.studentId ?? '';
    return campusStudents.firstWhere(
      (s) => s.id == sid,
      orElse: () => campusStudents.first,
    );
  }

  HouseRecord? houseById(String id) {
    for (final h in _houses) {
      if (h.id == id) return h;
    }
    return null;
  }

  StudentRecord? studentById(String id) {
    for (final s in _students) {
      if (s.id == id) return s;
    }
    return null;
  }

  CanteenWallet? walletForStudent(String studentId) {
    for (final w in _wallets) {
      if (w.studentId == studentId) return w;
    }
    return null;
  }

  void _audit(String table, String action, String summary) {
    _auditLogs.insert(
      0,
      AuditLogRecord(
        id: 'aud-${DateTime.now().microsecondsSinceEpoch}',
        campusId: activeCampusId,
        table: table,
        action: action,
        actor: currentPersonaProfile.name,
        summary: summary,
        time: 'Just now',
      ),
    );
  }

  void toggleTheme() {
    themeMode = themeMode == ThemeMode.dark ? ThemeMode.light : ThemeMode.dark;
    notifyListeners();
  }

  void setCampus(String campusId) {
    if (activeCampusId == campusId) return;
    activeCampusId = campusId;
    final children = parentChildren;
    if (children.isNotEmpty) selectedChildId = children.first.id;
    notifyListeners();
  }

  void setPersona(CampusPersona persona) {
    activePersona = persona;
    notifyListeners();
  }

  void setSelectedChild(String studentId) {
    selectedChildId = studentId;
    notifyListeners();
  }

  void markAttendance(String sessionId, String studentId, String code) {
    final sess = _attendanceSessions.firstWhere((s) => s.id == sessionId);
    final entry = sess.entries.firstWhere((e) => e.studentId == studentId);
    entry.code = code;
    notifyListeners();
  }

  void submitAttendanceSession(String sessionId) {
    final sess = _attendanceSessions.firstWhere((s) => s.id == sessionId);
    sess.status = 'submitted';
    _audit('attendance.session', 'UPDATE', 'Submitted register for ${sess.course} (${sess.section})');
    notifyListeners();
  }

  void reviewStudentLeave(String leaveId, String decision) {
    final l = _studentLeaves.firstWhere((x) => x.id == leaveId);
    l.status = decision;
    _audit('attendance.student_leave', 'UPDATE', '$decision leave for ${l.studentName}');
    notifyListeners();
  }

  void createStudentLeave(String studentId, String from, String to, String reason) {
    final stu = studentById(studentId);
    _studentLeaves.insert(
      0,
      StudentLeaveRecord(
        id: 'sl-${DateTime.now().microsecondsSinceEpoch}',
        campusId: activeCampusId,
        studentId: studentId,
        studentName: stu?.name ?? studentId,
        from: from,
        to: to,
        reason: reason,
        status: 'pending',
      ),
    );
    _audit('attendance.student_leave', 'INSERT', 'Leave requested for ${stu?.name ?? studentId}');
    notifyListeners();
  }

  void reviewStaffLeave(String leaveId, String decision) {
    final l = _staffLeaves.firstWhere((x) => x.id == leaveId);
    l.status = decision;
    if (decision == 'approved') {
      for (final s in _staff) {
        if (s.id == l.staffId) {
          s.leaveBalance = (s.leaveBalance - l.days).clamp(0, 999);
          break;
        }
      }
    }
    _audit('hr.leave_request', 'UPDATE', '$decision staff leave for ${l.staffName}');
    notifyListeners();
  }

  void gradeSubmission(String subId, double score, String feedback) {
    final sub = _submissions.firstWhere((s) => s.id == subId);
    sub.score = score;
    sub.feedback = feedback;
    sub.status = 'graded';
    _audit('lms.submission', 'UPDATE', 'Graded ${sub.studentName} (${score.toStringAsFixed(0)}/${sub.maxPoints})');
    notifyListeners();
  }

  void submitAssignment(String assignmentId, String studentId) {
    final a = _assignments.firstWhere((x) => x.id == assignmentId);
    final stu = studentById(studentId);
    a.submittedCount += 1;
    _submissions.insert(
      0,
      SubmissionRecord(
        id: 'sub-${DateTime.now().microsecondsSinceEpoch}',
        campusId: activeCampusId,
        assignmentId: assignmentId,
        studentId: studentId,
        studentName: stu?.name ?? studentId,
        submittedAt: todayIso,
        status: 'submitted',
        maxPoints: a.maxPoints,
      ),
    );
    _audit('lms.submission', 'INSERT', '${stu?.name ?? studentId} submitted ${a.title}');
    notifyListeners();
  }

  void recordInvoicePayment(String invoiceId, double amount) {
    final inv = _invoices.firstWhere((i) => i.id == invoiceId);
    inv.paidAmount = (inv.paidAmount + amount).clamp(0, inv.totalAmount);
    inv.status = SchoolRules.deriveInvoiceStatus(inv, todayIso);
    _audit('finance.payment', 'INSERT', 'Recorded \$${amount.toStringAsFixed(2)} for ${inv.number}');
    notifyListeners();
  }

  String placeCanteenOrder(String studentId, String itemId) {
    final stu = _students.firstWhere((s) => s.id == studentId);
    final item = _canteenMenu.firstWhere((i) => i.id == itemId);
    final check = SchoolRules.checkAllergenConflict(item.allergens, stu.allergens);
    if (check.blocked) {
      _canteenOrders.insert(
        0,
        CanteenOrderRecord(
          id: 'ord-${DateTime.now().microsecondsSinceEpoch}',
          campusId: activeCampusId,
          studentId: stu.id,
          studentName: stu.name,
          itemName: item.name,
          amount: item.price,
          channel: 'POS',
          status: 'blocked',
          orderedAt: 'Just now',
          note: 'Anaphylaxis HARD BLOCK',
        ),
      );
      _audit('canteen.order', 'BLOCKED', 'Hard blocked ${item.name} for ${stu.name} (anaphylaxis)');
      notifyListeners();
      return 'BLOCKED: ${item.name} contains an anaphylaxis allergen for ${stu.name}.';
    }
    final wallet = walletForStudent(stu.id);
    if (wallet != null) {
      if (wallet.balance < item.price) return 'Insufficient wallet balance.';
      if (wallet.spentToday + item.price > wallet.dailyLimit) return 'Exceeds daily spend limit.';
      wallet.balance -= item.price;
      wallet.spentToday += item.price;
    }
    _canteenOrders.insert(
      0,
      CanteenOrderRecord(
        id: 'ord-${DateTime.now().microsecondsSinceEpoch}',
        campusId: activeCampusId,
        studentId: stu.id,
        studentName: stu.name,
        itemName: item.name,
        amount: item.price,
        channel: 'POS',
        status: 'completed',
        orderedAt: 'Just now',
      ),
    );
    _audit('canteen.order', 'INSERT', '${stu.name} ordered ${item.name}');
    notifyListeners();
    return 'Order placed: ${item.name} for ${stu.name}.';
  }

  void topUpWallet(String studentId, double amount) {
    final w = walletForStudent(studentId);
    if (w == null) return;
    w.balance += amount;
    _audit('canteen.wallet', 'UPDATE', 'Topped up \$${amount.toStringAsFixed(2)} for ${w.studentName}');
    notifyListeners();
  }

  void issueBookLoan(String bookId, String studentId) {
    final book = _books.firstWhere((b) => b.id == bookId);
    if (book.available <= 0) return;
    final stu = studentById(studentId);
    book.available -= 1;
    _loans.insert(
      0,
      BookLoan(
        id: 'ln-${DateTime.now().microsecondsSinceEpoch}',
        campusId: activeCampusId,
        bookId: book.id,
        title: book.title,
        studentId: studentId,
        borrower: stu?.name ?? studentId,
        issuedOn: todayIso,
        dueOn: '2027-01-04',
      ),
    );
    _audit('library.loan', 'INSERT', 'Issued ${book.title} to ${stu?.name ?? studentId}');
    notifyListeners();
  }

  void returnBookLoan(String loanId) {
    final loan = _loans.firstWhere((l) => l.id == loanId);
    loan.returnedOn = todayIso;
    for (final b in _books) {
      if (b.id == loan.bookId) {
        b.available += 1;
        break;
      }
    }
    _audit('library.loan', 'UPDATE', 'Returned ${loan.title}');
    notifyListeners();
  }

  void updateOutpassStatus(String id, String status) {
    final o = _outpasses.firstWhere((x) => x.id == id);
    o.status = status;
    _audit('hostel.outpass', 'UPDATE', 'Outpass for ${o.studentName} -> $status');
    notifyListeners();
  }

  void updateGatePassStatus(String id, String status) {
    final g = _gatePasses.firstWhere((x) => x.id == id);
    g.status = status;
    _audit('security.gate_pass', 'UPDATE', 'Gate pass for ${g.studentName} -> $status');
    notifyListeners();
  }

  void bookPtmSlot(String slotId) {
    final p = _ptmSlots.firstWhere((x) => x.id == slotId);
    p.status = 'booked';
    p.bookedBy = currentPersonaProfile.name;
    _audit('event.ptm_slot', 'UPDATE', 'Booked PTM slot with ${p.teacher}');
    notifyListeners();
  }

  void publishNotice(String noticeTitle, String audience, String body) {
    _notices.insert(
      0,
      NoticeRecord(
        id: 'nt-${DateTime.now().microsecondsSinceEpoch}',
        campusId: activeCampusId,
        title: noticeTitle,
        audience: audience,
        author: currentPersonaProfile.name,
        date: todayIso,
        status: 'published',
        body: body,
      ),
    );
    _audit('comms.notice', 'INSERT', 'Published notice: $noticeTitle');
    notifyListeners();
  }

  void addAdmissionInquiry(String applicant, String target, String source) {
    _admissions.insert(
      0,
      AdmissionRecord(
        id: 'adm-${DateTime.now().microsecondsSinceEpoch}',
        campusId: activeCampusId,
        refNo: 'ADM-2026-${100 + _admissions.length}',
        applicant: applicant,
        target: target,
        source: source,
        status: 'inquiry',
        submittedOn: todayIso,
        score: 0,
      ),
    );
    _audit('admission.application', 'INSERT', 'New inquiry for $applicant');
    notifyListeners();
  }

  void advanceApplicationStatus(String id, String nextStatus) {
    final a = _admissions.firstWhere((x) => x.id == id);
    a.status = nextStatus;
    _audit('admission.application', 'UPDATE', '${a.applicant} -> $nextStatus');
    notifyListeners();
  }

  void issueCertificate(String id) {
    final c = _certificates.firstWhere((x) => x.id == id);
    c.status = 'issued';
    _audit('doc.certificate', 'UPDATE', 'Issued ${c.serial} for ${c.studentName}');
    notifyListeners();
  }

  void addMeritRecord(String studentId, String category, int points, String note) {
    final stu = _students.firstWhere((s) => s.id == studentId);
    stu.merits += points;
    _discipline.insert(
      0,
      DisciplineRecord(
        id: 'dis-${DateTime.now().microsecondsSinceEpoch}',
        campusId: activeCampusId,
        studentId: studentId,
        studentName: stu.name,
        kind: 'merit',
        category: category,
        points: points,
        date: todayIso,
        status: 'recorded',
        note: note,
      ),
    );
    _audit('discipline.record', 'INSERT', 'Awarded +$points merit to ${stu.name}');
    notifyListeners();
  }

  void markAllNotificationsRead() {
    for (final n in campusNotifications) {
      n.read = true;
    }
    notifyListeners();
  }
}
