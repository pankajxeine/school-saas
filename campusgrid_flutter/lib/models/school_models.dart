enum CampusType { k12, higherEd }

enum UserPersona { staff, teacher, parent, student }

class Campus {
  const Campus({
    required this.id,
    required this.orgName,
    required this.code,
    required this.name,
    required this.type,
    required this.term,
    required this.studentCount,
    required this.staffCount,
    this.attendanceThreshold = 75,
  });

  final String id;
  final String orgName;
  final String code;
  final String name;
  final CampusType type;
  final String term;
  final int studentCount;
  final int staffCount;
  final double attendanceThreshold;
}

class AllergenProfile {
  const AllergenProfile({
    required this.allergen,
    required this.severity,
    this.notes = '',
  });

  final String allergen;
  final String severity; // mild | moderate | severe | anaphylaxis
  final String notes;
}

class Student {
  Student({
    required this.id,
    required this.campusId,
    required this.admissionNo,
    required this.name,
    required this.gradeOrProgram,
    required this.section,
    required this.guardianName,
    required this.guardianPhone,
    required this.attendanceHistory,
    required this.gpaOrPct,
    this.cgpa,
    this.merits = 0,
    this.allergens = const <AllergenProfile>[],
    this.routeName = 'Day Scholar',
    this.hostelRoom,
  });

  final String id;
  final String campusId;
  final String admissionNo;
  final String name;
  final String gradeOrProgram;
  final String section;
  final String guardianName;
  final String guardianPhone;
  final List<String> attendanceHistory;
  final double gpaOrPct;
  final double? cgpa;
  int merits;
  final List<AllergenProfile> allergens;
  final String routeName;
  final String? hostelRoom;
}

class StaffMember {
  StaffMember({
    required this.id,
    required this.campusId,
    required this.code,
    required this.name,
    required this.designation,
    required this.department,
    required this.leaveBalance,
    required this.monthlySalary,
    this.alsoGuardian = false,
  });

  final String id;
  final String campusId;
  final String code;
  final String name;
  final String designation;
  final String department;
  int leaveBalance;
  final double monthlySalary;
  final bool alsoGuardian;
}

class AdmissionApplication {
  AdmissionApplication({
    required this.id,
    required this.campusId,
    required this.refNo,
    required this.applicant,
    required this.target,
    required this.source,
    required this.status,
    required this.submittedOn,
  });

  final String id;
  final String campusId;
  final String refNo;
  final String applicant;
  final String target;
  final String source;
  String status;
  final String submittedOn;
}

class CourseOffering {
  const CourseOffering({
    required this.id,
    required this.campusId,
    required this.code,
    required this.title,
    required this.section,
    required this.instructor,
    required this.room,
    required this.credits,
    required this.enrolled,
    required this.avgScore,
  });

  final String id;
  final String campusId;
  final String code;
  final String title;
  final String section;
  final String instructor;
  final String room;
  final int credits;
  final int enrolled;
  final double avgScore;
}

class TimetableEntry {
  const TimetableEntry({
    required this.id,
    required this.campusId,
    required this.day,
    required this.period,
    required this.section,
    required this.course,
    required this.teacher,
    required this.room,
    this.substitution,
  });

  final String id;
  final String campusId;
  final String day;
  final String period;
  final String section;
  final String course;
  final String teacher;
  final String room;
  final String? substitution;
}

class ExamRecord {
  const ExamRecord({
    required this.id,
    required this.campusId,
    required this.name,
    required this.course,
    required this.date,
    required this.weights,
    required this.status,
  });

  final String id;
  final String campusId;
  final String name;
  final String course;
  final String date;
  final List<double> weights;
  final String status;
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
    this.baseStatus = 'issued',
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
  final String baseStatus;
}

class CanteenItem {
  CanteenItem({
    required this.id,
    required this.campusId,
    required this.name,
    required this.category,
    required this.price,
    required this.allergens,
    required this.available,
  });

  final String id;
  final String campusId;
  final String name;
  final String category;
  final double price;
  final List<String> allergens;
  int available;
}

class BookLoan {
  BookLoan({
    required this.id,
    required this.campusId,
    required this.title,
    required this.borrower,
    required this.dueOn,
    this.returnedOn,
    this.finePerDay = 0.5,
  });

  final String id;
  final String campusId;
  final String title;
  final String borrower;
  final String dueOn;
  String? returnedOn;
  final double finePerDay;
}

class VehicleTrip {
  const VehicleTrip({
    required this.id,
    required this.campusId,
    required this.regNo,
    required this.route,
    required this.driver,
    required this.assigned,
    required this.capacity,
    required this.insuranceDue,
    required this.status,
    required this.lastStop,
  });

  final String id;
  final String campusId;
  final String regNo;
  final String route;
  final String driver;
  final int assigned;
  final int capacity;
  final String insuranceDue;
  final String status;
  final String lastStop;
}

class HostelOutpass {
  HostelOutpass({
    required this.id,
    required this.campusId,
    required this.studentName,
    required this.hostel,
    required this.reason,
    required this.window,
    required this.status,
  });

  final String id;
  final String campusId;
  final String studentName;
  final String hostel;
  final String reason;
  final String window;
  String status;
}

class SchoolNotice {
  const SchoolNotice({
    required this.id,
    required this.campusId,
    required this.title,
    required this.audience,
    required this.date,
    required this.body,
  });

  final String id;
  final String campusId;
  final String title;
  final String audience;
  final String date;
  final String body;
}

class AuditEntry {
  const AuditEntry({
    required this.id,
    required this.campusId,
    required this.table,
    required this.action,
    required this.summary,
    required this.time,
  });

  final String id;
  final String campusId;
  final String table;
  final String action;
  final String summary;
  final String time;
}
