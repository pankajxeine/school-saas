import 'package:flutter/material.dart';
import '../domain/school_rules.dart';
import '../models/school_models.dart';

class SchoolController extends ChangeNotifier {
  SchoolController() {
    _seed();
  }

  ThemeMode themeMode = ThemeMode.light;
  String activeCampusId = 'GW-N';
  UserPersona activePersona = UserPersona.staff;
  String activeRoute = '/dashboard';
  final String todayIso = '2026-12-19';

  late List<Campus> campuses;
  late List<Student> students;
  late List<StaffMember> staff;
  late List<AdmissionApplication> admissions;
  late List<CourseOffering> offerings;
  late List<TimetableEntry> timetable;
  late List<ExamRecord> exams;
  late List<FeeInvoice> invoices;
  late List<CanteenItem> canteenMenu;
  late List<BookLoan> loans;
  late List<VehicleTrip> vehicles;
  late List<HostelOutpass> outpasses;
  late List<SchoolNotice> notices;
  late List<AuditEntry> auditLogs;

  Campus get activeCampus =>
      campuses.firstWhere((c) => c.id == activeCampusId, orElse: () => campuses.first);

  List<Student> get campusStudents =>
      students.where((s) => s.campusId == activeCampusId).toList();

  List<StaffMember> get campusStaff =>
      staff.where((s) => s.campusId == activeCampusId).toList();

  List<FeeInvoice> get campusInvoices =>
      invoices.where((i) => i.campusId == activeCampusId).toList();

  void toggleTheme() {
    themeMode = themeMode == ThemeMode.dark ? ThemeMode.light : ThemeMode.dark;
    notifyListeners();
  }

  void setCampus(String id) {
    activeCampusId = id;
    notifyListeners();
  }

  void setPersona(UserPersona persona) {
    activePersona = persona;
    notifyListeners();
  }

  void navigate(String route) {
    activeRoute = route;
    notifyListeners();
  }

  void recordPayment(String invoiceId, double amount) {
    final inv = invoices.firstWhere((i) => i.id == invoiceId);
    final bal = (inv.totalAmount - inv.paidAmount).clamp(0.0, double.infinity);
    final applied = amount.clamp(0.0, bal);
    inv.paidAmount += applied;
    auditLogs.insert(
      0,
      AuditEntry(
        id: 'aud-${auditLogs.length + 1}',
        campusId: activeCampusId,
        table: 'finance.payment_allocation',
        action: 'INSERT',
        summary: 'Posted \$${applied.toStringAsFixed(2)} toward ${inv.number}',
        time: 'now',
      ),
    );
    notifyListeners();
  }

  void advanceAdmission(String id, String nextStatus) {
    final adm = admissions.firstWhere((a) => a.id == id);
    adm.status = nextStatus;
    notifyListeners();
  }

  void returnLoan(String id) {
    final loan = loans.firstWhere((l) => l.id == id);
    loan.returnedOn = todayIso;
    notifyListeners();
  }

  void advanceOutpass(String id, String nextStatus) {
    final op = outpasses.firstWhere((o) => o.id == id);
    op.status = nextStatus;
    notifyListeners();
  }

  String attemptCanteenOrder(Student student, CanteenItem item) {
    final check = SchoolRules.checkAllergenConflict(item.allergens, student.allergens);
    if (check.blocked) {
      auditLogs.insert(
        0,
        AuditEntry(
          id: 'aud-${auditLogs.length + 1}',
          campusId: activeCampusId,
          table: 'canteen.canteen_order',
          action: 'BLOCK',
          summary: 'Anaphylaxis block prevented ${item.name} for ${student.name}',
          time: 'now',
        ),
      );
      notifyListeners();
      return 'BLOCKED: ${check.conflicts.join(", ")} cannot be overridden.';
    }
    if (item.available > 0) item.available--;
    notifyListeners();
    return 'Ordered ${item.name} for ${student.name}.';
  }

  void _seed() {
    campuses = const [
      Campus(
        id: 'GW-N',
        orgName: 'Greenwood Education Trust',
        code: 'GW-N',
        name: 'Greenwood North',
        type: CampusType.k12,
        term: 'Term 2',
        studentCount: 642,
        staffCount: 54,
      ),
      Campus(
        id: 'GW-C',
        orgName: 'Greenwood Education Trust',
        code: 'GW-C',
        name: 'Greenwood City',
        type: CampusType.higherEd,
        term: 'Spring Semester',
        studentCount: 1180,
        staffCount: 92,
      ),
      Campus(
        id: 'OR-K12',
        orgName: 'Oakridge Academy Trust',
        code: 'OR-K12',
        name: 'Oakridge International',
        type: CampusType.k12,
        term: 'Term 2',
        studentCount: 418,
        staffCount: 38,
        attendanceThreshold: 80,
      ),
    ];

    students = [
      Student(
        id: 'stu-n-01',
        campusId: 'GW-N',
        admissionNo: 'GW-2024-014',
        name: 'Maya Chen',
        gradeOrProgram: 'Grade 7',
        section: '7-B',
        guardianName: 'Daniel Chen',
        guardianPhone: '+1 (503) 555-0142',
        attendanceHistory: const ['P','P','P','P','L','P','E','P','P','P','A','P','P','P'],
        gpaOrPct: 91.4,
        merits: 42,
        allergens: const [AllergenProfile(allergen: 'Peanuts', severity: 'anaphylaxis', notes: 'EpiPen required')],
        routeName: 'Route N2 · Laurelhurst',
      ),
      Student(
        id: 'stu-n-02',
        campusId: 'GW-N',
        admissionNo: 'GW-2024-021',
        name: 'Aarav Raman',
        gradeOrProgram: 'Grade 7',
        section: '7-B',
        guardianName: 'Priya Raman',
        guardianPhone: '+1 (503) 555-0198',
        attendanceHistory: const ['P','P','P','P','P','P','P','H','P','P','P','P'],
        gpaOrPct: 88.6,
        merits: 55,
        allergens: const [AllergenProfile(allergen: 'Dairy', severity: 'moderate')],
        routeName: 'Route N1 · Hawthorne',
      ),
      Student(
        id: 'stu-c-01',
        campusId: 'GW-C',
        admissionNo: 'GWC-CS-2024-112',
        name: 'Isabella Rossi',
        gradeOrProgram: 'BSc Computer Science',
        section: 'CS-2A',
        guardianName: 'Elena Brooks',
        guardianPhone: '+1 (206) 555-0181',
        attendanceHistory: const ['P','P','P','OD','P','P','P','P','P','P'],
        gpaOrPct: 92.4,
        cgpa: 3.79,
        merits: 30,
        hostelRoom: 'West Hall · 304-B',
      ),
    ];

    staff = [
      StaffMember(
        id: 'stf-n-01',
        campusId: 'GW-N',
        code: 'EMP-104',
        name: 'Priya Raman',
        designation: 'Senior Teacher',
        department: 'Mathematics',
        leaveBalance: 11,
        monthlySalary: 7200,
        alsoGuardian: true,
      ),
      StaffMember(
        id: 'stf-c-01',
        campusId: 'GW-C',
        code: 'FAC-201',
        name: 'Prof. David Okafor',
        designation: 'Associate Professor',
        department: 'Computer Science',
        leaveBalance: 15,
        monthlySalary: 10800,
      ),
    ];

    admissions = [
      AdmissionApplication(
        id: 'adm-1',
        campusId: 'GW-N',
        refNo: 'APP-2026-401',
        applicant: 'Olivia Brooks',
        target: 'Grade 6',
        source: 'Website Inquiry',
        status: 'under_review',
        submittedOn: '2026-12-15',
      ),
    ];

    offerings = const [
      CourseOffering(
        id: 'off-1',
        campusId: 'GW-N',
        code: 'MATH7',
        title: 'Mathematics 7',
        section: '7-B',
        instructor: 'Priya Raman',
        room: 'B-204',
        credits: 0,
        enrolled: 28,
        avgScore: 86.2,
      ),
      CourseOffering(
        id: 'off-2',
        campusId: 'GW-C',
        code: 'CS201',
        title: 'Data Structures & Algorithms',
        section: 'CS-2A',
        instructor: 'Prof. David Okafor',
        room: 'CS-301',
        credits: 4,
        enrolled: 48,
        avgScore: 85.7,
      ),
    ];

    timetable = const [
      TimetableEntry(
        id: 'tt-1',
        campusId: 'GW-N',
        day: 'Mon',
        period: 'P1 · 08:30–09:20',
        section: '7-B',
        course: 'MATH7',
        teacher: 'Priya Raman',
        room: 'B-204',
      ),
      TimetableEntry(
        id: 'tt-2',
        campusId: 'GW-N',
        day: 'Mon',
        period: 'P2 · 09:30–10:20',
        section: '7-B',
        course: 'SCI7',
        teacher: 'Thomas Nguyen',
        room: 'Lab-102',
        substitution: 'Covered by Priya Raman',
      ),
    ];

    exams = const [
      ExamRecord(
        id: 'ex-1',
        campusId: 'GW-N',
        name: 'Term 2 Mid-Term Assessment',
        course: 'MATH7',
        date: '2026-12-16',
        weights: [20, 50, 30],
        status: 'marks_entry',
      ),
    ];

    invoices = [
      FeeInvoice(
        id: 'inv-1',
        campusId: 'GW-N',
        number: 'INV-26-1042',
        studentId: 'stu-n-02',
        studentName: 'Aarav Raman',
        item: 'Term 2 Tuition & Bus Route N1',
        totalAmount: 2720,
        paidAmount: 1500,
        dueOn: '2026-12-27',
      ),
      FeeInvoice(
        id: 'inv-2',
        campusId: 'GW-N',
        number: 'INV-26-1043',
        studentId: 'stu-n-03',
        studentName: 'Noah Bennett',
        item: 'Term 2 Tuition',
        totalAmount: 2450,
        paidAmount: 0,
        dueOn: '2026-12-14',
      ),
    ];

    canteenMenu = [
      CanteenItem(
        id: 'cm-1',
        campusId: 'GW-N',
        name: 'Thai Peanut Noodle Bowl',
        category: 'Hot Lunch',
        price: 6.50,
        allergens: const ['Peanuts', 'Gluten'],
        available: 24,
      ),
      CanteenItem(
        id: 'cm-2',
        campusId: 'GW-N',
        name: 'Grilled Herb Chicken & Rice',
        category: 'Hot Lunch',
        price: 6.75,
        allergens: const [],
        available: 31,
      ),
    ];

    loans = [
      BookLoan(
        id: 'ln-1',
        campusId: 'GW-N',
        title: 'The Alchemist',
        borrower: 'Maya Chen',
        dueOn: '2026-12-15',
      ),
    ];

    vehicles = const [
      VehicleTrip(
        id: 'veh-1',
        campusId: 'GW-N',
        regNo: 'OR-SCH-104',
        route: 'Route N1 · Hawthorne',
        driver: 'Robert Hayes',
        assigned: 36,
        capacity: 42,
        insuranceDue: '2026-12-31',
        status: 'in_progress',
        lastStop: 'SE 39th & Division',
      ),
    ];

    outpasses = [
      HostelOutpass(
        id: 'op-1',
        campusId: 'GW-C',
        studentName: 'Isabella Rossi',
        hostel: 'West Hall · 304-B',
        reason: 'Weekend visit to family home',
        window: 'Dec 20 → Dec 22',
        status: 'requested',
      ),
    ];

    notices = const [
      SchoolNotice(
        id: 'ntc-1',
        campusId: 'GW-N',
        title: 'Term 2 PTM Slot Booking Open',
        audience: 'role:guardian · Grade 6–8',
        date: '2026-12-19',
        body: 'Reserve 15-minute parent-teacher conference slots through Thursday.',
      ),
    ];

    auditLogs = [
      const AuditEntry(
        id: 'aud-1',
        campusId: 'GW-N',
        table: 'canteen.canteen_order',
        action: 'BLOCK',
        summary: 'Anaphylaxis block prevented Peanut Noodle Bowl for Maya Chen',
        time: '08:47',
      ),
    ];
  }
}
