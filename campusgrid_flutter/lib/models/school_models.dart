enum CampusPersona { staff, teacher, parent, student }

double _d(Object? v, [double fallback = 0]) {
  if (v is num) return v.toDouble();
  return double.tryParse(v?.toString() ?? '') ?? fallback;
}

int _i(Object? v, [int fallback = 0]) {
  if (v is int) return v;
  if (v is num) return v.toInt();
  return int.tryParse(v?.toString() ?? '') ?? fallback;
}

String _s(Object? v, [String fallback = '']) => v?.toString() ?? fallback;

List<String> _strList(Object? v) {
  if (v is List) return v.map((e) => e.toString()).toList();
  return const [];
}

class CampusTenant {
  const CampusTenant({
    required this.id,
    required this.orgId,
    required this.code,
    required this.name,
    required this.type,
    required this.city,
    required this.academicYear,
    required this.term,
    required this.studentCount,
    required this.staffCount,
    required this.attendanceThreshold,
    required this.address,
  });

  final String id;
  final String orgId;
  final String code;
  final String name;
  final String type;
  final String city;
  final String academicYear;
  final String term;
  final int studentCount;
  final int staffCount;
  final double attendanceThreshold;
  final String address;

  bool get isHigherEd => type == 'higher_ed';

  factory CampusTenant.fromJson(Map<String, dynamic> j) => CampusTenant(
        id: _s(j['id']),
        orgId: _s(j['orgId']),
        code: _s(j['code']),
        name: _s(j['name']),
        type: _s(j['type'], 'k12'),
        city: _s(j['city']),
        academicYear: _s(j['academicYear']),
        term: _s(j['term']),
        studentCount: _i(j['studentCount']),
        staffCount: _i(j['staffCount']),
        attendanceThreshold: _d(j['attendanceThreshold'], 75),
        address: _s(j['address']),
      );
}

class PersonaProfile {
  const PersonaProfile({
    required this.personId,
    required this.name,
    required this.title,
    required this.email,
    this.staffId = '',
    this.studentId = '',
    this.childIds = const [],
    this.roles = const [],
    this.dualRoleNote = '',
  });

  final String personId;
  final String name;
  final String title;
  final String email;
  final String staffId;
  final String studentId;
  final List<String> childIds;
  final List<String> roles;
  final String dualRoleNote;

  factory PersonaProfile.fromJson(Map<String, dynamic> j) => PersonaProfile(
        personId: _s(j['personId']),
        name: _s(j['name']),
        title: _s(j['title']),
        email: _s(j['email']),
        staffId: _s(j['staffId']),
        studentId: _s(j['studentId']),
        childIds: _strList(j['childIds']),
        roles: _strList(j['roles']),
        dualRoleNote: _s(j['dualRoleNote']),
      );
}

class HouseRecord {
  const HouseRecord({required this.id, required this.campusId, required this.name, required this.color});
  final String id;
  final String campusId;
  final String name;
  final String color;

  factory HouseRecord.fromJson(Map<String, dynamic> j) => HouseRecord(
        id: _s(j['id']),
        campusId: _s(j['campusId']),
        name: _s(j['name']),
        color: _s(j['color'], '#2B4C7E'),
      );
}

class AllergenProfile {
  const AllergenProfile({required this.allergen, required this.severity, this.notes = ''});
  final String allergen;
  final String severity;
  final String notes;

  factory AllergenProfile.fromJson(Map<String, dynamic> j) => AllergenProfile(
        allergen: _s(j['allergen']),
        severity: _s(j['severity'], 'mild'),
        notes: _s(j['notes']),
      );
}

class StudentRecord {
  StudentRecord({
    required this.id,
    required this.campusId,
    required this.personId,
    required this.admissionNo,
    required this.name,
    required this.gradeOrProgram,
    required this.section,
    required this.houseId,
    required this.status,
    required this.attendanceHistory,
    required this.gpaOrPct,
    required this.cgpa,
    required this.merits,
    required this.guardianName,
    required this.guardianPhone,
    required this.email,
    required this.bloodGroup,
    required this.dob,
    required this.allergens,
    this.routeName = '',
    this.busStop = '',
    this.hostelRoom = '',
  });

  final String id;
  final String campusId;
  final String personId;
  final String admissionNo;
  final String name;
  final String gradeOrProgram;
  final String section;
  final String houseId;
  final String status;
  final List<String> attendanceHistory;
  final double gpaOrPct;
  final double cgpa;
  int merits;
  final String guardianName;
  final String guardianPhone;
  final String email;
  final String bloodGroup;
  final String dob;
  final List<AllergenProfile> allergens;
  final String routeName;
  final String busStop;
  final String hostelRoom;

  bool get hasAnaphylaxis => allergens.any((a) => a.severity.toLowerCase() == 'anaphylaxis');

  factory StudentRecord.fromJson(Map<String, dynamic> j) => StudentRecord(
        id: _s(j['id']),
        campusId: _s(j['campusId']),
        personId: _s(j['personId']),
        admissionNo: _s(j['admissionNo']),
        name: _s(j['name']),
        gradeOrProgram: _s(j['gradeOrProgram']),
        section: _s(j['section']),
        houseId: _s(j['houseId']),
        status: _s(j['status'], 'active'),
        attendanceHistory: _strList(j['attendanceHistory']),
        gpaOrPct: _d(j['gpaOrPct']),
        cgpa: _d(j['cgpa']),
        merits: _i(j['merits']),
        guardianName: _s(j['guardianName']),
        guardianPhone: _s(j['guardianPhone']),
        email: _s(j['email']),
        bloodGroup: _s(j['bloodGroup'], 'O+'),
        dob: _s(j['dob']),
        allergens: (j['allergens'] as List? ?? const [])
            .map((e) => AllergenProfile.fromJson(Map<String, dynamic>.from(e as Map)))
            .toList(),
        routeName: _s(j['routeName']),
        busStop: _s(j['busStop']),
        hostelRoom: _s(j['hostelRoom']),
      );
}

class StaffRecord {
  StaffRecord({
    required this.id,
    required this.campusId,
    required this.code,
    required this.name,
    required this.designation,
    required this.department,
    required this.type,
    required this.status,
    required this.salary,
    required this.leaveBalance,
    required this.email,
    required this.alsoGuardian,
  });

  final String id;
  final String campusId;
  final String code;
  final String name;
  final String designation;
  final String department;
  final String type;
  final String status;
  final double salary;
  int leaveBalance;
  final String email;
  final bool alsoGuardian;

  factory StaffRecord.fromJson(Map<String, dynamic> j) => StaffRecord(
        id: _s(j['id']),
        campusId: _s(j['campusId']),
        code: _s(j['code']),
        name: _s(j['name']),
        designation: _s(j['designation']),
        department: _s(j['department']),
        type: _s(j['type']),
        status: _s(j['status'], 'active'),
        salary: _d(j['salary']),
        leaveBalance: _i(j['leaveBalance']),
        email: _s(j['email']),
        alsoGuardian: j['alsoGuardian'] == true,
      );
}

class OfferingRecord {
  const OfferingRecord({
    required this.id,
    required this.campusId,
    required this.code,
    required this.title,
    required this.section,
    required this.instructorId,
    required this.instructor,
    required this.room,
    required this.credits,
    required this.enrolled,
    required this.schedule,
    required this.status,
    required this.avgScore,
  });

  final String id;
  final String campusId;
  final String code;
  final String title;
  final String section;
  final String instructorId;
  final String instructor;
  final String room;
  final int credits;
  final int enrolled;
  final String schedule;
  final String status;
  final double avgScore;

  factory OfferingRecord.fromJson(Map<String, dynamic> j) => OfferingRecord(
        id: _s(j['id']),
        campusId: _s(j['campusId']),
        code: _s(j['code']),
        title: _s(j['title']),
        section: _s(j['section']),
        instructorId: _s(j['instructorId']),
        instructor: _s(j['instructor']),
        room: _s(j['room']),
        credits: _i(j['credits']),
        enrolled: _i(j['enrolled']),
        schedule: _s(j['schedule']),
        status: _s(j['status'], 'active'),
        avgScore: _d(j['avgScore']),
      );
}

class TimetableSlot {
  const TimetableSlot({
    required this.id,
    required this.campusId,
    required this.day,
    required this.period,
    required this.section,
    required this.course,
    required this.teacher,
    required this.room,
    required this.substitution,
  });

  final String id;
  final String campusId;
  final String day;
  final String period;
  final String section;
  final String course;
  final String teacher;
  final String room;
  final bool substitution;

  factory TimetableSlot.fromJson(Map<String, dynamic> j) => TimetableSlot(
        id: _s(j['id']),
        campusId: _s(j['campusId']),
        day: _s(j['day']),
        period: _s(j['period']),
        section: _s(j['section']),
        course: _s(j['course']),
        teacher: _s(j['teacher']),
        room: _s(j['room']),
        substitution: j['substitution'] == true,
      );
}

class AttendanceEntry {
  AttendanceEntry({required this.studentId, required this.code, this.reason = ''});
  final String studentId;
  String code;
  String reason;

  factory AttendanceEntry.fromJson(Map<String, dynamic> j) => AttendanceEntry(
        studentId: _s(j['studentId']),
        code: _s(j['code'], 'P'),
        reason: _s(j['reason']),
      );
}

class AttendanceSession {
  AttendanceSession({
    required this.id,
    required this.campusId,
    required this.section,
    required this.course,
    required this.date,
    required this.period,
    required this.status,
    required this.takenBy,
    required this.entries,
  });

  final String id;
  final String campusId;
  final String section;
  final String course;
  final String date;
  final String period;
  String status;
  final String takenBy;
  final List<AttendanceEntry> entries;

  factory AttendanceSession.fromJson(Map<String, dynamic> j) => AttendanceSession(
        id: _s(j['id']),
        campusId: _s(j['campusId']),
        section: _s(j['section']),
        course: _s(j['course']),
        date: _s(j['date']),
        period: _s(j['period']),
        status: _s(j['status'], 'open'),
        takenBy: _s(j['takenBy']),
        entries: (j['entries'] as List? ?? const [])
            .map((e) => AttendanceEntry.fromJson(Map<String, dynamic>.from(e as Map)))
            .toList(),
      );
}

class StudentLeaveRecord {
  StudentLeaveRecord({
    required this.id,
    required this.campusId,
    required this.studentId,
    required this.studentName,
    required this.from,
    required this.to,
    required this.reason,
    required this.status,
  });

  final String id;
  final String campusId;
  final String studentId;
  final String studentName;
  final String from;
  final String to;
  final String reason;
  String status;

  factory StudentLeaveRecord.fromJson(Map<String, dynamic> j) => StudentLeaveRecord(
        id: _s(j['id']),
        campusId: _s(j['campusId']),
        studentId: _s(j['studentId']),
        studentName: _s(j['studentName']),
        from: _s(j['from']),
        to: _s(j['to']),
        reason: _s(j['reason']),
        status: _s(j['status'], 'pending'),
      );
}

class StaffLeaveRecord {
  StaffLeaveRecord({
    required this.id,
    required this.campusId,
    required this.staffId,
    required this.staffName,
    required this.type,
    required this.from,
    required this.to,
    required this.days,
    required this.status,
    required this.note,
  });

  final String id;
  final String campusId;
  final String staffId;
  final String staffName;
  final String type;
  final String from;
  final String to;
  final int days;
  String status;
  final String note;

  factory StaffLeaveRecord.fromJson(Map<String, dynamic> j) => StaffLeaveRecord(
        id: _s(j['id']),
        campusId: _s(j['campusId']),
        staffId: _s(j['staffId']),
        staffName: _s(j['staffName']),
        type: _s(j['type']),
        from: _s(j['from']),
        to: _s(j['to']),
        days: _i(j['days'], 1),
        status: _s(j['status'], 'pending'),
        note: _s(j['note']),
      );
}

class AssignmentRecord {
  AssignmentRecord({
    required this.id,
    required this.campusId,
    required this.course,
    required this.section,
    required this.title,
    required this.dueOn,
    required this.maxPoints,
    required this.submittedCount,
    required this.totalCount,
    required this.status,
  });

  final String id;
  final String campusId;
  final String course;
  final String section;
  final String title;
  final String dueOn;
  final int maxPoints;
  int submittedCount;
  final int totalCount;
  final String status;

  factory AssignmentRecord.fromJson(Map<String, dynamic> j) => AssignmentRecord(
        id: _s(j['id']),
        campusId: _s(j['campusId']),
        course: _s(j['course']),
        section: _s(j['section']),
        title: _s(j['title']),
        dueOn: _s(j['dueOn']),
        maxPoints: _i(j['maxPoints'], 100),
        submittedCount: _i(j['submittedCount']),
        totalCount: _i(j['totalCount'], 1),
        status: _s(j['status'], 'open'),
      );
}

class SubmissionRecord {
  SubmissionRecord({
    required this.id,
    required this.campusId,
    required this.assignmentId,
    required this.studentId,
    required this.studentName,
    required this.submittedAt,
    required this.status,
    required this.maxPoints,
    this.score,
    this.feedback = '',
  });

  final String id;
  final String campusId;
  final String assignmentId;
  final String studentId;
  final String studentName;
  final String submittedAt;
  String status;
  final int maxPoints;
  double? score;
  String feedback;

  factory SubmissionRecord.fromJson(Map<String, dynamic> j) => SubmissionRecord(
        id: _s(j['id']),
        campusId: _s(j['campusId']),
        assignmentId: _s(j['assignmentId']),
        studentId: _s(j['studentId']),
        studentName: _s(j['studentName']),
        submittedAt: _s(j['submittedAt']),
        status: _s(j['status'], 'submitted'),
        maxPoints: _i(j['maxPoints'], 100),
        score: j['score'] == null ? null : _d(j['score']),
        feedback: _s(j['feedback']),
      );
}

class ExamWeight {
  const ExamWeight({required this.label, required this.weight});
  final String label;
  final double weight;
}

class ExamPlan {
  const ExamPlan({
    required this.id,
    required this.campusId,
    required this.name,
    required this.course,
    required this.weights,
    required this.status,
    required this.date,
  });

  final String id;
  final String campusId;
  final String name;
  final String course;
  final List<ExamWeight> weights;
  final String status;
  final String date;

  factory ExamPlan.fromJson(Map<String, dynamic> j) {
    final raw = j['weights'];
    final list = <ExamWeight>[];
    if (raw is List) {
      for (final e in raw) {
        if (e is Map) {
          list.add(ExamWeight(label: _s(e['label'] ?? e['name'], 'Part'), weight: _d(e['weight'])));
        }
      }
    }
    return ExamPlan(
      id: _s(j['id']),
      campusId: _s(j['campusId']),
      name: _s(j['name']),
      course: _s(j['course']),
      weights: list,
      status: _s(j['status'], 'scheduled'),
      date: _s(j['date']),
    );
  }
}

class CourseResultRecord {
  const CourseResultRecord({
    required this.id,
    required this.campusId,
    required this.studentId,
    required this.course,
    required this.title,
    required this.credits,
    required this.percentage,
    required this.status,
  });

  final String id;
  final String campusId;
  final String studentId;
  final String course;
  final String title;
  final int credits;
  final double percentage;
  final String status;

  factory CourseResultRecord.fromJson(Map<String, dynamic> j) => CourseResultRecord(
        id: _s(j['id']),
        campusId: _s(j['campusId']),
        studentId: _s(j['studentId']),
        course: _s(j['course']),
        title: _s(j['title']),
        credits: _i(j['credits'], 3),
        percentage: _d(j['percentage']),
        status: _s(j['status'], 'published'),
      );
}

class AdmissionRecord {
  AdmissionRecord({
    required this.id,
    required this.campusId,
    required this.refNo,
    required this.applicant,
    required this.target,
    required this.source,
    required this.status,
    required this.submittedOn,
    required this.score,
  });

  final String id;
  final String campusId;
  final String refNo;
  final String applicant;
  final String target;
  final String source;
  String status;
  final String submittedOn;
  final int score;

  factory AdmissionRecord.fromJson(Map<String, dynamic> j) => AdmissionRecord(
        id: _s(j['id']),
        campusId: _s(j['campusId']),
        refNo: _s(j['refNo']),
        applicant: _s(j['applicant']),
        target: _s(j['target']),
        source: _s(j['source']),
        status: _s(j['status'], 'inquiry'),
        submittedOn: _s(j['submittedOn']),
        score: _i(j['score']),
      );
}

class FeeInvoice {
  FeeInvoice({
    required this.id,
    required this.campusId,
    required this.number,
    required this.studentId,
    required this.studentName,
    required this.item,
    required this.totalAmount,
    required this.paidAmount,
    required this.dueOn,
    this.status = 'issued',
  });

  final String id;
  final String campusId;
  final String number;
  final String studentId;
  final String studentName;
  final String item;
  final double totalAmount;
  double paidAmount;
  final String dueOn;
  String status;

  factory FeeInvoice.fromJson(Map<String, dynamic> j) => FeeInvoice(
        id: _s(j['id']),
        campusId: _s(j['campusId']),
        number: _s(j['number']),
        studentId: _s(j['studentId']),
        studentName: _s(j['studentName']),
        item: _s(j['item']),
        totalAmount: _d(j['totalAmount']),
        paidAmount: _d(j['paidAmount']),
        dueOn: _s(j['dueOn']),
        status: _s(j['status'], 'issued'),
      );
}

class ExpenseRecord {
  const ExpenseRecord({
    required this.id,
    required this.campusId,
    required this.ref,
    required this.category,
    required this.vendor,
    required this.amount,
    required this.date,
    required this.status,
  });

  final String id;
  final String campusId;
  final String ref;
  final String category;
  final String vendor;
  final double amount;
  final String date;
  final String status;

  factory ExpenseRecord.fromJson(Map<String, dynamic> j) => ExpenseRecord(
        id: _s(j['id']),
        campusId: _s(j['campusId']),
        ref: _s(j['ref']),
        category: _s(j['category']),
        vendor: _s(j['vendor']),
        amount: _d(j['amount']),
        date: _s(j['date']),
        status: _s(j['status']),
      );
}

class CanteenItem {
  const CanteenItem({
    required this.id,
    required this.campusId,
    required this.name,
    required this.category,
    required this.price,
    required this.calories,
    required this.allergens,
  });

  final String id;
  final String campusId;
  final String name;
  final String category;
  final double price;
  final int calories;
  final List<String> allergens;

  factory CanteenItem.fromJson(Map<String, dynamic> j) => CanteenItem(
        id: _s(j['id']),
        campusId: _s(j['campusId']),
        name: _s(j['name']),
        category: _s(j['category']),
        price: _d(j['price']),
        calories: _i(j['calories']),
        allergens: _strList(j['allergens']),
      );
}

class CanteenWallet {
  CanteenWallet({
    required this.id,
    required this.campusId,
    required this.studentId,
    required this.studentName,
    required this.balance,
    required this.dailyLimit,
    required this.spentToday,
    required this.status,
  });

  final String id;
  final String campusId;
  final String studentId;
  final String studentName;
  double balance;
  final double dailyLimit;
  double spentToday;
  final String status;

  factory CanteenWallet.fromJson(Map<String, dynamic> j) => CanteenWallet(
        id: _s(j['id']),
        campusId: _s(j['campusId']),
        studentId: _s(j['studentId']),
        studentName: _s(j['studentName']),
        balance: _d(j['balance']),
        dailyLimit: _d(j['dailyLimit'], 25),
        spentToday: _d(j['spentToday']),
        status: _s(j['status'], 'active'),
      );
}

class CanteenOrderRecord {
  const CanteenOrderRecord({
    required this.id,
    required this.campusId,
    required this.studentId,
    required this.studentName,
    required this.itemName,
    required this.amount,
    required this.channel,
    required this.status,
    required this.orderedAt,
    this.note = '',
  });

  final String id;
  final String campusId;
  final String studentId;
  final String studentName;
  final String itemName;
  final double amount;
  final String channel;
  final String status;
  final String orderedAt;
  final String note;

  factory CanteenOrderRecord.fromJson(Map<String, dynamic> j) => CanteenOrderRecord(
        id: _s(j['id']),
        campusId: _s(j['campusId']),
        studentId: _s(j['studentId']),
        studentName: _s(j['studentName']),
        itemName: _s(j['itemName']),
        amount: _d(j['amount']),
        channel: _s(j['channel'], 'POS'),
        status: _s(j['status'], 'completed'),
        orderedAt: _s(j['orderedAt']),
        note: _s(j['note']),
      );
}

class LibraryBook {
  LibraryBook({
    required this.id,
    required this.campusId,
    required this.isbn,
    required this.title,
    required this.author,
    required this.category,
    required this.totalCopies,
    required this.available,
  });

  final String id;
  final String campusId;
  final String isbn;
  final String title;
  final String author;
  final String category;
  final int totalCopies;
  int available;

  factory LibraryBook.fromJson(Map<String, dynamic> j) => LibraryBook(
        id: _s(j['id']),
        campusId: _s(j['campusId']),
        isbn: _s(j['isbn']),
        title: _s(j['title']),
        author: _s(j['author']),
        category: _s(j['category']),
        totalCopies: _i(j['totalCopies'], 1),
        available: _i(j['available']),
      );
}

class BookLoan {
  BookLoan({
    required this.id,
    required this.campusId,
    required this.bookId,
    required this.title,
    required this.studentId,
    required this.borrower,
    required this.issuedOn,
    required this.dueOn,
    this.returnedOn,
    this.finePerDay = 0.5,
  });

  final String id;
  final String campusId;
  final String bookId;
  final String title;
  final String studentId;
  final String borrower;
  final String issuedOn;
  final String dueOn;
  String? returnedOn;
  final double finePerDay;

  bool get isReturned => returnedOn != null && returnedOn!.isNotEmpty;

  factory BookLoan.fromJson(Map<String, dynamic> j) => BookLoan(
        id: _s(j['id']),
        campusId: _s(j['campusId']),
        bookId: _s(j['bookId']),
        title: _s(j['title']),
        studentId: _s(j['studentId']),
        borrower: _s(j['borrower']),
        issuedOn: _s(j['issuedOn']),
        dueOn: _s(j['dueOn']),
        returnedOn: j['returnedOn']?.toString(),
        finePerDay: _d(j['finePerDay'], 0.5),
      );
}

class VehicleRecord {
  const VehicleRecord({
    required this.id,
    required this.campusId,
    required this.regNo,
    required this.route,
    required this.driver,
    required this.capacity,
    required this.assigned,
    required this.insuranceDue,
    required this.status,
    required this.lastStop,
  });

  final String id;
  final String campusId;
  final String regNo;
  final String route;
  final String driver;
  final int capacity;
  final int assigned;
  final String insuranceDue;
  final String status;
  final String lastStop;

  int get daysToInsuranceExpiry {
    final due = DateTime.tryParse(insuranceDue);
    final ref = DateTime.tryParse('2026-12-21');
    if (due == null || ref == null) return 999;
    return due.difference(ref).inDays;
  }

  factory VehicleRecord.fromJson(Map<String, dynamic> j) => VehicleRecord(
        id: _s(j['id']),
        campusId: _s(j['campusId']),
        regNo: _s(j['regNo']),
        route: _s(j['route']),
        driver: _s(j['driver']),
        capacity: _i(j['capacity']),
        assigned: _i(j['assigned']),
        insuranceDue: _s(j['insuranceDue']),
        status: _s(j['status'], 'active'),
        lastStop: _s(j['lastStop']),
      );
}

class OutpassRecord {
  OutpassRecord({
    required this.id,
    required this.campusId,
    required this.studentId,
    required this.studentName,
    required this.hostel,
    required this.reason,
    required this.departOn,
    required this.returnOn,
    required this.status,
  });

  final String id;
  final String campusId;
  final String studentId;
  final String studentName;
  final String hostel;
  final String reason;
  final String departOn;
  final String returnOn;
  String status;

  factory OutpassRecord.fromJson(Map<String, dynamic> j) => OutpassRecord(
        id: _s(j['id']),
        campusId: _s(j['campusId']),
        studentId: _s(j['studentId']),
        studentName: _s(j['studentName']),
        hostel: _s(j['hostel']),
        reason: _s(j['reason']),
        departOn: _s(j['departOn']),
        returnOn: _s(j['returnOn']),
        status: _s(j['status'], 'requested'),
      );
}

class InventoryItem {
  const InventoryItem({
    required this.id,
    required this.campusId,
    required this.sku,
    required this.name,
    required this.category,
    required this.onHand,
    required this.reorderAt,
    required this.unit,
    required this.status,
  });

  final String id;
  final String campusId;
  final String sku;
  final String name;
  final String category;
  final int onHand;
  final int reorderAt;
  final String unit;
  final String status;

  factory InventoryItem.fromJson(Map<String, dynamic> j) => InventoryItem(
        id: _s(j['id']),
        campusId: _s(j['campusId']),
        sku: _s(j['sku']),
        name: _s(j['name']),
        category: _s(j['category']),
        onHand: _i(j['onHand']),
        reorderAt: _i(j['reorderAt']),
        unit: _s(j['unit']),
        status: _s(j['status']),
      );
}

class ClinicVisit {
  const ClinicVisit({
    required this.id,
    required this.campusId,
    required this.studentId,
    required this.studentName,
    required this.date,
    required this.complaint,
    required this.action,
    required this.weightKg,
    required this.heightCm,
    required this.severeFlag,
  });

  final String id;
  final String campusId;
  final String studentId;
  final String studentName;
  final String date;
  final String complaint;
  final String action;
  final double weightKg;
  final double heightCm;
  final bool severeFlag;

  factory ClinicVisit.fromJson(Map<String, dynamic> j) => ClinicVisit(
        id: _s(j['id']),
        campusId: _s(j['campusId']),
        studentId: _s(j['studentId']),
        studentName: _s(j['studentName']),
        date: _s(j['date']),
        complaint: _s(j['complaint']),
        action: _s(j['action']),
        weightKg: _d(j['weightKg']),
        heightCm: _d(j['heightCm']),
        severeFlag: j['severeFlag'] == true,
      );
}

class DisciplineRecord {
  const DisciplineRecord({
    required this.id,
    required this.campusId,
    required this.studentId,
    required this.studentName,
    required this.kind,
    required this.category,
    required this.points,
    required this.date,
    required this.status,
    required this.note,
  });

  final String id;
  final String campusId;
  final String studentId;
  final String studentName;
  final String kind;
  final String category;
  final int points;
  final String date;
  final String status;
  final String note;

  factory DisciplineRecord.fromJson(Map<String, dynamic> j) => DisciplineRecord(
        id: _s(j['id']),
        campusId: _s(j['campusId']),
        studentId: _s(j['studentId']),
        studentName: _s(j['studentName']),
        kind: _s(j['kind']),
        category: _s(j['category']),
        points: _i(j['points']),
        date: _s(j['date']),
        status: _s(j['status']),
        note: _s(j['note']),
      );
}

class GatePassRecord {
  GatePassRecord({
    required this.id,
    required this.campusId,
    required this.studentId,
    required this.studentName,
    required this.guardian,
    required this.reason,
    required this.exitAt,
    required this.status,
  });

  final String id;
  final String campusId;
  final String studentId;
  final String studentName;
  final String guardian;
  final String reason;
  final String exitAt;
  String status;

  factory GatePassRecord.fromJson(Map<String, dynamic> j) => GatePassRecord(
        id: _s(j['id']),
        campusId: _s(j['campusId']),
        studentId: _s(j['studentId']),
        studentName: _s(j['studentName']),
        guardian: _s(j['guardian']),
        reason: _s(j['reason']),
        exitAt: _s(j['exitAt']),
        status: _s(j['status'], 'requested'),
      );
}

class VisitorRecord {
  const VisitorRecord({
    required this.id,
    required this.campusId,
    required this.name,
    required this.type,
    required this.host,
    required this.badge,
    required this.checkedInAt,
    required this.watchlist,
  });

  final String id;
  final String campusId;
  final String name;
  final String type;
  final String host;
  final String badge;
  final String checkedInAt;
  final bool watchlist;

  factory VisitorRecord.fromJson(Map<String, dynamic> j) => VisitorRecord(
        id: _s(j['id']),
        campusId: _s(j['campusId']),
        name: _s(j['name']),
        type: _s(j['type']),
        host: _s(j['host']),
        badge: _s(j['badge']),
        checkedInAt: _s(j['checkedInAt']),
        watchlist: j['watchlist'] == true,
      );
}

class EventRecord {
  const EventRecord({
    required this.id,
    required this.campusId,
    required this.title,
    required this.type,
    required this.date,
    required this.location,
    required this.rsvp,
    required this.capacity,
    required this.status,
  });

  final String id;
  final String campusId;
  final String title;
  final String type;
  final String date;
  final String location;
  final int rsvp;
  final int capacity;
  final String status;

  factory EventRecord.fromJson(Map<String, dynamic> j) => EventRecord(
        id: _s(j['id']),
        campusId: _s(j['campusId']),
        title: _s(j['title']),
        type: _s(j['type']),
        date: _s(j['date']),
        location: _s(j['location']),
        rsvp: _i(j['rsvp']),
        capacity: _i(j['capacity'], 1),
        status: _s(j['status']),
      );
}

class PtmSlotRecord {
  PtmSlotRecord({
    required this.id,
    required this.campusId,
    required this.teacher,
    required this.date,
    required this.time,
    required this.room,
    required this.status,
    required this.bookedBy,
  });

  final String id;
  final String campusId;
  final String teacher;
  final String date;
  final String time;
  final String room;
  String status;
  String bookedBy;

  factory PtmSlotRecord.fromJson(Map<String, dynamic> j) => PtmSlotRecord(
        id: _s(j['id']),
        campusId: _s(j['campusId']),
        teacher: _s(j['teacher']),
        date: _s(j['date']),
        time: _s(j['time']),
        room: _s(j['room']),
        status: _s(j['status'], 'available'),
        bookedBy: _s(j['bookedBy']),
      );
}

class NoticeRecord {
  const NoticeRecord({
    required this.id,
    required this.campusId,
    required this.title,
    required this.audience,
    required this.author,
    required this.date,
    required this.status,
    required this.body,
  });

  final String id;
  final String campusId;
  final String title;
  final String audience;
  final String author;
  final String date;
  final String status;
  final String body;

  factory NoticeRecord.fromJson(Map<String, dynamic> j) => NoticeRecord(
        id: _s(j['id']),
        campusId: _s(j['campusId']),
        title: _s(j['title']),
        audience: _s(j['audience']),
        author: _s(j['author']),
        date: _s(j['date']),
        status: _s(j['status'], 'published'),
        body: _s(j['body']),
      );
}

class AlumniRecord {
  const AlumniRecord({
    required this.id,
    required this.campusId,
    required this.name,
    required this.batch,
    required this.program,
    required this.role,
    required this.mentorAvailable,
  });

  final String id;
  final String campusId;
  final String name;
  final String batch;
  final String program;
  final String role;
  final bool mentorAvailable;

  factory AlumniRecord.fromJson(Map<String, dynamic> j) => AlumniRecord(
        id: _s(j['id']),
        campusId: _s(j['campusId']),
        name: _s(j['name']),
        batch: _s(j['batch']),
        program: _s(j['program']),
        role: _s(j['role']),
        mentorAvailable: j['mentorAvailable'] == true,
      );
}

class CampaignRecord {
  const CampaignRecord({
    required this.id,
    required this.campusId,
    required this.title,
    required this.goal,
    required this.raised,
    required this.donors,
    required this.status,
  });

  final String id;
  final String campusId;
  final String title;
  final double goal;
  final double raised;
  final int donors;
  final String status;

  factory CampaignRecord.fromJson(Map<String, dynamic> j) => CampaignRecord(
        id: _s(j['id']),
        campusId: _s(j['campusId']),
        title: _s(j['title']),
        goal: _d(j['goal']),
        raised: _d(j['raised']),
        donors: _i(j['donors']),
        status: _s(j['status']),
      );
}

class PlacementDrive {
  const PlacementDrive({
    required this.id,
    required this.campusId,
    required this.company,
    required this.role,
    required this.packageLabel,
    required this.minCgpa,
    required this.eligibleCount,
    required this.applicants,
    required this.deadline,
    required this.status,
  });

  final String id;
  final String campusId;
  final String company;
  final String role;
  final String packageLabel;
  final double minCgpa;
  final int eligibleCount;
  final int applicants;
  final String deadline;
  final String status;

  factory PlacementDrive.fromJson(Map<String, dynamic> j) => PlacementDrive(
        id: _s(j['id']),
        campusId: _s(j['campusId']),
        company: _s(j['company']),
        role: _s(j['role']),
        packageLabel: _s(j['package']),
        minCgpa: _d(j['minCgpa']),
        eligibleCount: _i(j['eligibleCount']),
        applicants: _i(j['applicants']),
        deadline: _s(j['deadline']),
        status: _s(j['status']),
      );
}

class CertificateRecord {
  CertificateRecord({
    required this.id,
    required this.campusId,
    required this.serial,
    required this.studentName,
    required this.type,
    required this.issuedOn,
    required this.status,
    required this.verifyCode,
  });

  final String id;
  final String campusId;
  final String serial;
  final String studentName;
  final String type;
  final String issuedOn;
  String status;
  final String verifyCode;

  factory CertificateRecord.fromJson(Map<String, dynamic> j) => CertificateRecord(
        id: _s(j['id']),
        campusId: _s(j['campusId']),
        serial: _s(j['serial']),
        studentName: _s(j['studentName']),
        type: _s(j['type']),
        issuedOn: _s(j['issuedOn']),
        status: _s(j['status']),
        verifyCode: _s(j['verifyCode']),
      );
}

class AuditLogRecord {
  const AuditLogRecord({
    required this.id,
    required this.campusId,
    required this.table,
    required this.action,
    required this.actor,
    required this.summary,
    required this.time,
  });

  final String id;
  final String campusId;
  final String table;
  final String action;
  final String actor;
  final String summary;
  final String time;

  factory AuditLogRecord.fromJson(Map<String, dynamic> j) => AuditLogRecord(
        id: _s(j['id']),
        campusId: _s(j['campusId']),
        table: _s(j['table']),
        action: _s(j['action']),
        actor: _s(j['actor']),
        summary: _s(j['summary']),
        time: _s(j['time']),
      );
}

class NotificationRecord {
  NotificationRecord({
    required this.id,
    required this.campusId,
    required this.title,
    required this.body,
    required this.time,
    required this.read,
    required this.route,
  });

  final String id;
  final String campusId;
  final String title;
  final String body;
  final String time;
  bool read;
  final String route;

  factory NotificationRecord.fromJson(Map<String, dynamic> j) => NotificationRecord(
        id: _s(j['id']),
        campusId: _s(j['campusId']),
        title: _s(j['title']),
        body: _s(j['body']),
        time: _s(j['time']),
        read: j['read'] == true,
        route: _s(j['route'], '/dashboard'),
      );
}

class SchemaEntry {
  const SchemaEntry({
    required this.name,
    required this.group,
    required this.title,
    required this.description,
    required this.tables,
    required this.views,
    required this.rules,
  });

  final String name;
  final String group;
  final String title;
  final String description;
  final List<String> tables;
  final List<String> views;
  final List<String> rules;

  factory SchemaEntry.fromJson(Map<String, dynamic> j) => SchemaEntry(
        name: _s(j['name']),
        group: _s(j['group']),
        title: _s(j['title']),
        description: _s(j['description']),
        tables: _strList(j['tables']),
        views: _strList(j['views']),
        rules: _strList(j['rules']),
      );
}
