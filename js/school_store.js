/* LocalStorage-persisted multi-tenant School SaaS store modeled on SMS-SQL_97010932.sql */
(function (root) {
  'use strict';

  var STORAGE_KEY = 'campusgrid.sms.v1';
  var TODAY = new Date().toISOString().slice(0, 10);

  function addDays(isoDate, delta) {
    var d = new Date(isoDate + 'T12:00:00Z');
    d.setUTCDate(d.getUTCDate() + delta);
    return d.toISOString().slice(0, 10);
  }

  function uid(prefix) {
    return prefix + '-' + Math.random().toString(36).slice(2, 8);
  }

  function createSeedState() {
    var organizations = [
      { id: 'org-gw', name: 'Greenwood Education Trust', code: 'GW', domain: 'greenwood.edu', plan: 'Enterprise Multi-Campus', currency: 'USD' },
      { id: 'org-or', name: 'Oakridge Academy Trust', code: 'OR', domain: 'oakridge.edu', plan: 'Growth K-12', currency: 'USD' },
    ];

    var campuses = [
      {
        id: 'GW-N', orgId: 'org-gw', code: 'GW-N', name: 'Greenwood North',
        type: 'k12', city: 'Portland, OR', academicYear: '2026–2027', term: 'Term 2',
        timezone: 'America/Los_Angeles', studentCount: 642, staffCount: 54,
        attendanceThreshold: 75, address: '1420 Alderbrook Ave',
      },
      {
        id: 'GW-C', orgId: 'org-gw', code: 'GW-C', name: 'Greenwood City',
        type: 'higher_ed', city: 'Seattle, WA', academicYear: '2026–2027', term: 'Spring Semester',
        timezone: 'America/Los_Angeles', studentCount: 1180, staffCount: 92,
        attendanceThreshold: 75, address: '815 Pine Street',
      },
      {
        id: 'OR-K12', orgId: 'org-or', code: 'OR-K12', name: 'Oakridge International',
        type: 'k12', city: 'Austin, TX', academicYear: '2026–2027', term: 'Term 2',
        timezone: 'America/Chicago', studentCount: 418, staffCount: 38,
        attendanceThreshold: 80, address: '309 Barton Ridge Rd',
      },
    ];

    var personas = {
      'GW-N': {
        staff: { personId: 'p-vance', name: 'Dr. Marcus Vance', title: 'Principal & Campus Admin', email: 'm.vance@greenwood.edu', roles: ['super_admin', 'principal'] },
        teacher: { personId: 'p-priya', staffId: 'stf-n-01', name: 'Priya Raman', title: 'Senior Mathematics Teacher', email: 'p.raman@greenwood.edu', roles: ['teacher', 'guardian'], dualRoleNote: 'Unified people.person record linked to both hr.staff (GW-N) and people.guardian (Aarav Raman).' },
        parent: { personId: 'p-priya', name: 'Priya Raman', title: 'Parent / Guardian', email: 'p.raman@greenwood.edu', childIds: ['stu-n-02', 'stu-n-01'], roles: ['guardian', 'teacher'] },
        student: { personId: 'p-maya', studentId: 'stu-n-01', name: 'Maya Chen', title: 'Grade 7 · Section 7-B', email: 'maya.chen@students.greenwood.edu', roles: ['student'] },
      },
      'GW-C': {
        staff: { personId: 'p-vance', name: 'Dr. Marcus Vance', title: 'Provost & Org Admin', email: 'm.vance@greenwood.edu', roles: ['super_admin', 'dean'] },
        teacher: { personId: 'p-okafor', staffId: 'stf-c-01', name: 'Prof. David Okafor', title: 'Associate Professor, CS', email: 'd.okafor@greenwood.edu', roles: ['faculty', 'advisor'] },
        parent: { personId: 'p-elena', name: 'Elena Brooks', title: 'Parent / Guardian', email: 'e.brooks@gmail.com', childIds: ['stu-c-01'], roles: ['guardian'] },
        student: { personId: 'p-isabella', studentId: 'stu-c-01', name: 'Isabella Rossi', title: 'BSc Computer Science · Year 2', email: 'i.rossi@students.greenwood.edu', roles: ['student'] },
      },
      'OR-K12': {
        staff: { personId: 'p-hannah', name: 'Hannah Lindqvist', title: 'Head of School', email: 'h.lindqvist@oakridge.edu', roles: ['principal', 'campus_admin'] },
        teacher: { personId: 'p-clara', staffId: 'stf-o-01', name: 'Clara Morales', title: 'IB Humanities Faculty', email: 'c.morales@oakridge.edu', roles: ['teacher'] },
        parent: { personId: 'p-raj', name: 'Raj Patel', title: 'Parent / Guardian', email: 'r.patel@oakridgefamilies.org', childIds: ['stu-o-01'], roles: ['guardian'] },
        student: { personId: 'p-liam', studentId: 'stu-o-01', name: 'Liam Patel', title: 'Grade 8 · Section 8-A', email: 'liam.p@students.oakridge.edu', roles: ['student'] },
      },
    };

    var houses = [
      { id: 'h-oak', campusId: 'GW-N', name: 'Oak House', color: '#2F6F4E' },
      { id: 'h-maple', campusId: 'GW-N', name: 'Maple House', color: '#9E472A' },
      { id: 'h-cedar', campusId: 'GW-N', name: 'Cedar House', color: '#2B4C7E' },
      { id: 'h-willow', campusId: 'GW-N', name: 'Willow House', color: '#7A5B14' },
      { id: 'h-crest', campusId: 'OR-K12', name: 'Crest House', color: '#2B4C7E' },
      { id: 'h-harbor', campusId: 'OR-K12', name: 'Harbor House', color: '#2F6F4E' },
      { id: 'h-ridge', campusId: 'OR-K12', name: 'Ridge House', color: '#8F3D3D' },
    ];

    var students = [
      // GW-N (K-12)
      {
        id: 'stu-n-01', campusId: 'GW-N', personId: 'p-maya', admissionNo: 'GW-2024-014', name: 'Maya Chen',
        gradeOrProgram: 'Grade 7', section: '7-B', houseId: 'h-cedar', rollNo: '04', status: 'active',
        attendanceHistory: ['P','P','P','P','L','P','P','E','P','P','P','P','P','P','P','A','P','P','P','P'],
        gpaOrPct: 91.4, cgpa: null, merits: 42, guardianName: 'Daniel Chen', guardianPhone: '+1 (503) 555-0142',
        email: 'maya.chen@students.greenwood.edu', bloodGroup: 'A+', dob: '2014-03-18',
        allergens: [{ allergen: 'Peanuts', severity: 'anaphylaxis', notes: 'Carry EpiPen in backpack & nurse clinic' }],
        routeName: 'Route N2 · Laurelhurst', busStop: 'SE 28th & Stark', hostelRoom: null,
      },
      {
        id: 'stu-n-02', campusId: 'GW-N', personId: 'p-aarav', admissionNo: 'GW-2024-021', name: 'Aarav Raman',
        gradeOrProgram: 'Grade 7', section: '7-B', houseId: 'h-oak', rollNo: '11', status: 'active',
        attendanceHistory: ['P','P','P','P','P','P','P','P','P','H','P','P','P','P','P','P','P','P','P','P'],
        gpaOrPct: 88.6, cgpa: null, merits: 55, guardianName: 'Priya Raman', guardianPhone: '+1 (503) 555-0198',
        email: 'aarav.r@students.greenwood.edu', bloodGroup: 'O+', dob: '2014-08-09',
        allergens: [{ allergen: 'Dairy', severity: 'moderate', notes: 'Lactose intolerance — prefer oat milk' }],
        routeName: 'Route N1 · Hawthorne', busStop: 'SE 39th & Division', hostelRoom: null,
      },
      {
        id: 'stu-n-03', campusId: 'GW-N', personId: 'p-noah', admissionNo: 'GW-2023-088', name: 'Noah Bennett',
        gradeOrProgram: 'Grade 7', section: '7-B', houseId: 'h-maple', rollNo: '02', status: 'active',
        attendanceHistory: ['P','A','A','P','P','A','P','A','P','P','A','H','P','P','P','A','P','P','P','P'],
        gpaOrPct: 72.1, cgpa: null, merits: 14, guardianName: 'Claire Bennett', guardianPhone: '+1 (503) 555-0163',
        email: 'noah.b@students.greenwood.edu', bloodGroup: 'B+', dob: '2014-01-27',
        allergens: [], routeName: 'Route N2 · Laurelhurst', busStop: 'NE Sandy & 24th', hostelRoom: null,
      },
      {
        id: 'stu-n-04', campusId: 'GW-N', personId: 'p-sofia', admissionNo: 'GW-2025-003', name: 'Sofia Alvarez',
        gradeOrProgram: 'Grade 6', section: '6-A', houseId: 'h-willow', rollNo: '07', status: 'active',
        attendanceHistory: ['P','P','P','OD','P','P','P','P','P','P','P','P','L','P','P','P','P','P','P','P'],
        gpaOrPct: 94.2, cgpa: null, merits: 68, guardianName: 'Mateo Alvarez', guardianPhone: '+1 (503) 555-0177',
        email: 'sofia.a@students.greenwood.edu', bloodGroup: 'AB+', dob: '2015-05-11',
        allergens: [], routeName: 'Route N3 · Irvington', busStop: 'NE Broadway & 15th', hostelRoom: null,
      },
      {
        id: 'stu-n-05', campusId: 'GW-N', personId: 'p-lucas', admissionNo: 'GW-2022-061', name: 'Lucas Wright',
        gradeOrProgram: 'Grade 8', section: '8-A', houseId: 'h-oak', rollNo: '15', status: 'active',
        attendanceHistory: ['A','P','A','P','P','A','P','P','A','P','P','P','A','P','A','P','P','P','P','P'],
        gpaOrPct: 68.5, cgpa: null, merits: 8, guardianName: 'Rachel Wright', guardianPhone: '+1 (503) 555-0124',
        email: 'lucas.w@students.greenwood.edu', bloodGroup: 'O-', dob: '2013-11-02',
        allergens: [{ allergen: 'Shellfish', severity: 'severe', notes: 'Avoid seafood station' }],
        routeName: 'Route N1 · Hawthorne', busStop: 'SE 20th & Belmont', hostelRoom: null,
      },
      {
        id: 'stu-n-06', campusId: 'GW-N', personId: 'p-amara', admissionNo: 'GW-2024-049', name: 'Amara Osei',
        gradeOrProgram: 'Grade 7', section: '7-B', houseId: 'h-willow', rollNo: '09', status: 'active',
        attendanceHistory: ['P','P','P','P','P','P','P','P','P','P','P','P','P','P','P','P','P','P','P','P'],
        gpaOrPct: 95.8, cgpa: null, merits: 74, guardianName: 'Kofi Osei', guardianPhone: '+1 (503) 555-0135',
        email: 'amara.o@students.greenwood.edu', bloodGroup: 'A-', dob: '2014-06-22',
        allergens: [], routeName: 'Route N3 · Irvington', busStop: 'NE 21st & Fremont', hostelRoom: null,
      },
      // GW-C (Higher-Ed)
      {
        id: 'stu-c-01', campusId: 'GW-C', personId: 'p-isabella', admissionNo: 'GWC-CS-2024-112', name: 'Isabella Rossi',
        gradeOrProgram: 'BSc Computer Science', section: 'CS-2A', houseId: null, rollNo: '112', status: 'active',
        attendanceHistory: ['P','P','P','P','P','L','P','P','P','OD','P','P','P','P','P','P','P','P','P','P'],
        gpaOrPct: 92.4, cgpa: 3.79, merits: 30, guardianName: 'Elena Brooks', guardianPhone: '+1 (206) 555-0181',
        email: 'i.rossi@students.greenwood.edu', bloodGroup: 'O+', dob: '2006-04-04',
        allergens: [{ allergen: 'Tree Nuts', severity: 'severe', notes: 'Avoid walnut & almond garnishes' }],
        routeName: 'Hostel Resident', busStop: '—', hostelRoom: 'West Hall · 304-B',
      },
      {
        id: 'stu-c-02', campusId: 'GW-C', personId: 'p-ethan', admissionNo: 'GWC-CS-2024-129', name: 'Ethan Park',
        gradeOrProgram: 'BSc Computer Science', section: 'CS-2A', houseId: null, rollNo: '129', status: 'active',
        attendanceHistory: ['P','P','A','P','P','P','A','P','P','P','P','A','P','P','P','P','P','A','P','P'],
        gpaOrPct: 81.2, cgpa: 3.12, merits: 18, guardianName: 'Grace Park', guardianPhone: '+1 (206) 555-0119',
        email: 'e.park@students.greenwood.edu', bloodGroup: 'B+', dob: '2006-09-14',
        allergens: [], routeName: 'Campus Shuttle C1', busStop: 'Capitol Hill Station', hostelRoom: null,
      },
      {
        id: 'stu-c-03', campusId: 'GW-C', personId: 'p-zara', admissionNo: 'GWC-BBA-2023-044', name: 'Zara Siddiqui',
        gradeOrProgram: 'BBA Analytics', section: 'BBA-3A', houseId: null, rollNo: '044', status: 'active',
        attendanceHistory: ['A','P','A','A','P','P','A','P','P','A','P','P','P','A','P','P','A','P','P','P'],
        gpaOrPct: 74.0, cgpa: 2.86, merits: 12, guardianName: 'Tariq Siddiqui', guardianPhone: '+1 (206) 555-0156',
        email: 'z.siddiqui@students.greenwood.edu', bloodGroup: 'A+', dob: '2005-02-19',
        allergens: [{ allergen: 'Gluten', severity: 'mild', notes: 'Prefers gluten-free pasta' }],
        routeName: 'Hostel Resident', busStop: '—', hostelRoom: 'West Hall · 212-A',
      },
      {
        id: 'stu-c-04', campusId: 'GW-C', personId: 'p-dev', admissionNo: 'GWC-CS-2024-141', name: 'Dev Mehta',
        gradeOrProgram: 'BSc Computer Science', section: 'CS-2A', houseId: null, rollNo: '141', status: 'active',
        attendanceHistory: ['P','P','P','P','P','P','P','OD','P','P','P','P','P','P','P','P','P','P','P','P'],
        gpaOrPct: 90.8, cgpa: 3.64, merits: 45, guardianName: 'Nisha Mehta', guardianPhone: '+1 (206) 555-0174',
        email: 'd.mehta@students.greenwood.edu', bloodGroup: 'O+', dob: '2006-11-30',
        allergens: [], routeName: 'Hostel Resident', busStop: '—', hostelRoom: 'North Tower · 118-A',
      },
      // OR-K12
      {
        id: 'stu-o-01', campusId: 'OR-K12', personId: 'p-liam', admissionNo: 'OR-2024-031', name: 'Liam Patel',
        gradeOrProgram: 'Grade 8', section: '8-A', houseId: 'h-crest', rollNo: '05', status: 'active',
        attendanceHistory: ['P','P','P','P','P','P','L','P','P','P','P','P','P','E','P','P','P','P','P','P'],
        gpaOrPct: 89.5, cgpa: null, merits: 48, guardianName: 'Raj Patel', guardianPhone: '+1 (512) 555-0148',
        email: 'liam.p@students.oakridge.edu', bloodGroup: 'B+', dob: '2013-07-12',
        allergens: [{ allergen: 'Peanuts', severity: 'anaphylaxis', notes: 'Emergency inhaler & EpiPen with nurse' }],
        routeName: 'Route O1 · Zilker Loop', busStop: 'S Lamar & Barton', hostelRoom: null,
      },
      {
        id: 'stu-o-02', campusId: 'OR-K12', personId: 'p-chloe', admissionNo: 'OR-2025-019', name: 'Chloe Kim',
        gradeOrProgram: 'Grade 8', section: '8-A', houseId: 'h-harbor', rollNo: '03', status: 'active',
        attendanceHistory: ['P','P','P','P','P','P','P','P','P','P','P','A','P','P','P','P','P','P','P','P'],
        gpaOrPct: 93.1, cgpa: null, merits: 61, guardianName: 'Min-Jae Kim', guardianPhone: '+1 (512) 555-0190',
        email: 'chloe.k@students.oakridge.edu', bloodGroup: 'A+', dob: '2013-04-28',
        allergens: [], routeName: 'Route O2 · Mueller', busStop: 'Aldrich St & Simond', hostelRoom: null,
      },
    ];

    var staff = [
      { id: 'stf-n-01', campusId: 'GW-N', personId: 'p-priya', code: 'EMP-104', name: 'Priya Raman', designation: 'Senior Teacher', department: 'Mathematics', type: 'full_time', status: 'active', salary: 7200, leaveBalance: 11, email: 'p.raman@greenwood.edu', alsoGuardian: true },
      { id: 'stf-n-02', campusId: 'GW-N', personId: 'p-thomas', code: 'EMP-112', name: 'Thomas Nguyen', designation: 'Science Lead', department: 'Natural Sciences', type: 'full_time', status: 'active', salary: 7600, leaveBalance: 9, email: 't.nguyen@greenwood.edu', alsoGuardian: false },
      { id: 'stf-n-03', campusId: 'GW-N', personId: 'p-sara', code: 'EMP-118', name: 'Dr. Sara Lindholm', designation: 'Campus Nurse', department: 'Health Services', type: 'full_time', status: 'active', salary: 6800, leaveBalance: 14, email: 's.lindholm@greenwood.edu', alsoGuardian: false },
      { id: 'stf-n-04', campusId: 'GW-N', personId: 'p-gordon', code: 'EMP-125', name: 'Gordon Reyes', designation: 'Transport Supervisor', department: 'Operations', type: 'full_time', status: 'active', salary: 5100, leaveBalance: 6, email: 'g.reyes@greenwood.edu', alsoGuardian: false },
      { id: 'stf-c-01', campusId: 'GW-C', personId: 'p-okafor', code: 'FAC-201', name: 'Prof. David Okafor', designation: 'Associate Professor', department: 'Computer Science', type: 'full_time', status: 'active', salary: 10800, leaveBalance: 15, email: 'd.okafor@greenwood.edu', alsoGuardian: false },
      { id: 'stf-c-02', campusId: 'GW-C', personId: 'p-nina', code: 'FAC-208', name: 'Dr. Nina Kowalski', designation: 'Professor', department: 'Business Analytics', type: 'full_time', status: 'active', salary: 11400, leaveBalance: 12, email: 'n.kowalski@greenwood.edu', alsoGuardian: false },
      { id: 'stf-c-03', campusId: 'GW-C', personId: 'p-hector', code: 'OPS-220', name: 'Hector Silva', designation: 'Warden, West Hall', department: 'Student Housing', type: 'full_time', status: 'active', salary: 5600, leaveBalance: 10, email: 'h.silva@greenwood.edu', alsoGuardian: false },
      { id: 'stf-o-01', campusId: 'OR-K12', personId: 'p-clara', code: 'OR-011', name: 'Clara Morales', designation: 'IB Humanities Faculty', department: 'Humanities', type: 'full_time', status: 'active', salary: 7400, leaveBalance: 13, email: 'c.morales@oakridge.edu', alsoGuardian: false },
      { id: 'stf-o-02', campusId: 'OR-K12', personId: 'p-ben', code: 'OR-019', name: 'Ben Harper', designation: 'Athletic Director', department: 'Physical Ed', type: 'full_time', status: 'active', salary: 6500, leaveBalance: 8, email: 'b.harper@oakridge.edu', alsoGuardian: false },
    ];

    var offerings = [
      { id: 'off-n-1', campusId: 'GW-N', code: 'MATH7', title: 'Mathematics 7', section: '7-B', instructorId: 'stf-n-01', instructor: 'Priya Raman', room: 'B-204', credits: 0, enrolled: 28, schedule: 'Mon/Wed/Fri · 08:30', status: 'open', avgScore: 86.2 },
      { id: 'off-n-2', campusId: 'GW-N', code: 'SCI7', title: 'Integrated Science 7', section: '7-B', instructorId: 'stf-n-02', instructor: 'Thomas Nguyen', room: 'Lab-102', credits: 0, enrolled: 28, schedule: 'Tue/Thu · 09:30', status: 'open', avgScore: 84.5 },
      { id: 'off-n-3', campusId: 'GW-N', code: 'ENG7', title: 'English Literature 7', section: '7-B', instructorId: 'stf-n-01', instructor: 'Priya Raman', room: 'B-206', credits: 0, enrolled: 28, schedule: 'Mon/Wed · 11:00', status: 'open', avgScore: 89.0 },
      { id: 'off-n-4', campusId: 'GW-N', code: 'MATH8', title: 'Algebra Foundations 8', section: '8-A', instructorId: 'stf-n-01', instructor: 'Priya Raman', room: 'B-204', credits: 0, enrolled: 26, schedule: 'Tue/Thu · 13:15', status: 'open', avgScore: 79.4 },
      { id: 'off-c-1', campusId: 'GW-C', code: 'CS201', title: 'Data Structures & Algorithms', section: 'CS-2A', instructorId: 'stf-c-01', instructor: 'Prof. David Okafor', room: 'CS-301', credits: 4, enrolled: 48, schedule: 'Mon/Wed/Fri · 10:00', status: 'open', avgScore: 85.7 },
      { id: 'off-c-2', campusId: 'GW-C', code: 'CS204', title: 'Database Systems', section: 'CS-2A', instructorId: 'stf-c-01', instructor: 'Prof. David Okafor', room: 'CS-Lab-2', credits: 4, enrolled: 46, schedule: 'Tue/Thu · 11:30', status: 'open', avgScore: 88.1 },
      { id: 'off-c-3', campusId: 'GW-C', code: 'BA302', title: 'Applied Econometrics', section: 'BBA-3A', instructorId: 'stf-c-02', instructor: 'Dr. Nina Kowalski', room: 'H-110', credits: 3, enrolled: 41, schedule: 'Mon/Wed · 14:00', status: 'open', avgScore: 82.4 },
      { id: 'off-o-1', campusId: 'OR-K12', code: 'HUM8', title: 'World History & Civics', section: '8-A', instructorId: 'stf-o-01', instructor: 'Clara Morales', room: 'R-108', credits: 0, enrolled: 24, schedule: 'Mon/Wed/Fri · 09:00', status: 'open', avgScore: 87.9 },
      { id: 'off-o-2', campusId: 'OR-K12', code: 'PE8', title: 'Health & Athletics', section: '8-A', instructorId: 'stf-o-02', instructor: 'Ben Harper', room: 'Field-A', credits: 0, enrolled: 24, schedule: 'Tue/Thu · 14:00', status: 'open', avgScore: 91.2 },
    ];

    var timetable = [
      { id: 'tt-1', campusId: 'GW-N', day: 'Mon', period: 'P1 · 08:30–09:20', section: '7-B', course: 'MATH7', teacher: 'Priya Raman', room: 'B-204', substitution: null },
      { id: 'tt-2', campusId: 'GW-N', day: 'Mon', period: 'P2 · 09:30–10:20', section: '7-B', course: 'SCI7', teacher: 'Thomas Nguyen', room: 'Lab-102', substitution: 'Covered by Priya Raman (Lab safety brief)' },
      { id: 'tt-3', campusId: 'GW-N', day: 'Mon', period: 'P3 · 11:00–11:50', section: '7-B', course: 'ENG7', teacher: 'Priya Raman', room: 'B-206', substitution: null },
      { id: 'tt-4', campusId: 'GW-N', day: 'Tue', period: 'P2 · 09:30–10:20', section: '7-B', course: 'SCI7', teacher: 'Thomas Nguyen', room: 'Lab-102', substitution: null },
      { id: 'tt-5', campusId: 'GW-N', day: 'Tue', period: 'P5 · 13:15–14:05', section: '8-A', course: 'MATH8', teacher: 'Priya Raman', room: 'B-204', substitution: null },
      { id: 'tt-6', campusId: 'GW-C', day: 'Mon', period: 'P2 · 10:00–11:15', section: 'CS-2A', course: 'CS201', teacher: 'Prof. David Okafor', room: 'CS-301', substitution: null },
      { id: 'tt-7', campusId: 'GW-C', day: 'Tue', period: 'P3 · 11:30–12:45', section: 'CS-2A', course: 'CS204', teacher: 'Prof. David Okafor', room: 'CS-Lab-2', substitution: null },
      { id: 'tt-8', campusId: 'GW-C', day: 'Mon', period: 'P5 · 14:00–15:15', section: 'BBA-3A', course: 'BA302', teacher: 'Dr. Nina Kowalski', room: 'H-110', substitution: null },
      { id: 'tt-9', campusId: 'OR-K12', day: 'Mon', period: 'P1 · 09:00–09:50', section: '8-A', course: 'HUM8', teacher: 'Clara Morales', room: 'R-108', substitution: null },
      { id: 'tt-10', campusId: 'OR-K12', day: 'Tue', period: 'P5 · 14:00–14:50', section: '8-A', course: 'PE8', teacher: 'Ben Harper', room: 'Field-A', substitution: null },
    ];

    var attendanceSessions = [
      {
        id: 'att-n-1', campusId: 'GW-N', section: '7-B', course: 'MATH7', date: TODAY,
        period: 'P1 · 08:30', status: 'open', takenBy: 'Priya Raman',
        entries: [
          { studentId: 'stu-n-01', code: 'P', reason: '' },
          { studentId: 'stu-n-02', code: 'P', reason: '' },
          { studentId: 'stu-n-03', code: 'A', reason: '' },
          { studentId: 'stu-n-06', code: 'P', reason: '' },
        ],
      },
      {
        id: 'att-c-1', campusId: 'GW-C', section: 'CS-2A', course: 'CS201', date: TODAY,
        period: 'P2 · 10:00', status: 'submitted', takenBy: 'Prof. David Okafor',
        entries: [
          { studentId: 'stu-c-01', code: 'P', reason: '' },
          { studentId: 'stu-c-02', code: 'L', reason: 'Transit delay verified' },
          { studentId: 'stu-c-04', code: 'P', reason: '' },
        ],
      },
      {
        id: 'att-o-1', campusId: 'OR-K12', section: '8-A', course: 'HUM8', date: TODAY,
        period: 'P1 · 09:00', status: 'open', takenBy: 'Clara Morales',
        entries: [
          { studentId: 'stu-o-01', code: 'P', reason: '' },
          { studentId: 'stu-o-02', code: 'P', reason: '' },
        ],
      },
    ];

    var studentLeaves = [
      { id: 'slv-1', campusId: 'GW-N', studentId: 'stu-n-03', studentName: 'Noah Bennett', from: addDays(TODAY, 1), to: addDays(TODAY, 2), reason: 'Dental surgery follow-up', status: 'pending' },
      { id: 'slv-2', campusId: 'GW-C', studentId: 'stu-c-03', studentName: 'Zara Siddiqui', from: addDays(TODAY, -1), to: TODAY, reason: 'Medical recovery note attached', status: 'approved' },
      { id: 'slv-3', campusId: 'OR-K12', studentId: 'stu-o-01', studentName: 'Liam Patel', from: addDays(TODAY, 4), to: addDays(TODAY, 4), reason: 'Family travel', status: 'pending' },
    ];

    var staffLeaves = [
      { id: 'stlv-1', campusId: 'GW-N', staffId: 'stf-n-02', staffName: 'Thomas Nguyen', type: 'Sick Leave', from: TODAY, to: TODAY, days: 1, status: 'approved', note: 'Lab safety substitute assigned' },
      { id: 'stlv-2', campusId: 'GW-N', staffId: 'stf-n-01', staffName: 'Priya Raman', type: 'Casual Leave', from: addDays(TODAY, 7), to: addDays(TODAY, 8), days: 2, status: 'pending', note: 'Family wedding travel' },
      { id: 'stlv-3', campusId: 'GW-C', staffId: 'stf-c-02', staffName: 'Dr. Nina Kowalski', type: 'Conference OD', from: addDays(TODAY, 5), to: addDays(TODAY, 6), days: 2, status: 'pending', note: 'Econometrics Symposium' },
    ];

    var assignments = [
      { id: 'asg-1', campusId: 'GW-N', course: 'MATH7', section: '7-B', title: 'Linear Equations Problem Set 4', dueOn: addDays(TODAY, 2), maxPoints: 50, submittedCount: 22, totalCount: 28, status: 'published' },
      { id: 'asg-2', campusId: 'GW-N', course: 'SCI7', section: '7-B', title: 'Ecosystems Lab Observation Report', dueOn: addDays(TODAY, 5), maxPoints: 40, submittedCount: 15, totalCount: 28, status: 'published' },
      { id: 'asg-3', campusId: 'GW-C', course: 'CS201', section: 'CS-2A', title: 'Balanced BST Implementation (C++)', dueOn: addDays(TODAY, 3), maxPoints: 100, submittedCount: 39, totalCount: 48, status: 'published' },
      { id: 'asg-4', campusId: 'GW-C', course: 'CS204', section: 'CS-2A', title: 'Multi-Tenant PostgreSQL Schema Audit', dueOn: addDays(TODAY, 6), maxPoints: 100, submittedCount: 31, totalCount: 46, status: 'published' },
      { id: 'asg-5', campusId: 'OR-K12', course: 'HUM8', section: '8-A', title: 'Primary Source Essay: Industrial Era', dueOn: addDays(TODAY, 4), maxPoints: 60, submittedCount: 19, totalCount: 24, status: 'published' },
    ];

    var submissions = [
      { id: 'sub-1', campusId: 'GW-N', assignmentId: 'asg-1', studentId: 'stu-n-01', studentName: 'Maya Chen', submittedAt: TODAY + ' 07:45', status: 'submitted', score: null, maxPoints: 50, feedback: '' },
      { id: 'sub-2', campusId: 'GW-N', assignmentId: 'asg-1', studentId: 'stu-n-02', studentName: 'Aarav Raman', submittedAt: TODAY + ' 08:10', status: 'graded', score: 47, maxPoints: 50, feedback: 'Clean step-by-step isolation of variables.' },
      { id: 'sub-3', campusId: 'GW-N', assignmentId: 'asg-1', studentId: 'stu-n-03', studentName: 'Noah Bennett', submittedAt: addDays(TODAY, -1) + ' 23:12', status: 'late', score: null, maxPoints: 50, feedback: '' },
      { id: 'sub-4', campusId: 'GW-C', assignmentId: 'asg-3', studentId: 'stu-c-01', studentName: 'Isabella Rossi', submittedAt: TODAY + ' 09:05', status: 'graded', score: 96, maxPoints: 100, feedback: 'AVL rotation edge cases handled cleanly.' },
      { id: 'sub-5', campusId: 'GW-C', assignmentId: 'asg-3', studentId: 'stu-c-02', studentName: 'Ethan Park', submittedAt: TODAY + ' 11:20', status: 'submitted', score: null, maxPoints: 100, feedback: '' },
      { id: 'sub-6', campusId: 'OR-K12', assignmentId: 'asg-5', studentId: 'stu-o-01', studentName: 'Liam Patel', submittedAt: TODAY + ' 08:30', status: 'submitted', score: null, maxPoints: 60, feedback: '' },
    ];

    var exams = [
      { id: 'ex-1', campusId: 'GW-N', name: 'Term 2 Mid-Term Assessment', course: 'MATH7', weights: [{ label: 'Quiz', pct: 20 }, { label: 'Written Exam', pct: 50 }, { label: 'Project', pct: 30 }], status: 'marks_entry', date: addDays(TODAY, -3) },
      { id: 'ex-2', campusId: 'GW-N', name: 'Term 2 Practical Lab', course: 'SCI7', weights: [{ label: 'Lab Work', pct: 40 }, { label: 'Written', pct: 60 }], status: 'scheduled', date: addDays(TODAY, 9) },
      { id: 'ex-3', campusId: 'GW-C', name: 'Spring Midterm Exam', course: 'CS201', weights: [{ label: 'Assignments', pct: 30 }, { label: 'Midterm', pct: 30 }, { label: 'Final', pct: 40 }], status: 'published', date: addDays(TODAY, -10) },
      { id: 'ex-4', campusId: 'GW-C', name: 'SQL Design Practicum', course: 'CS204', weights: [{ label: 'ERD', pct: 25 }, { label: 'DDL & Triggers', pct: 45 }, { label: 'Viva', pct: 30 }], status: 'marks_entry', date: addDays(TODAY, -2) },
      { id: 'ex-5', campusId: 'OR-K12', name: 'Unit 3 Source Analysis', course: 'HUM8', weights: [{ label: 'Draft', pct: 20 }, { label: 'Final Paper', pct: 80 }], status: 'published', date: addDays(TODAY, -6) },
    ];

    var courseResults = [
      { id: 'cr-1', campusId: 'GW-C', studentId: 'stu-c-01', course: 'CS201', title: 'Data Structures & Algorithms', credits: 4, percentage: 94.5, status: 'published' },
      { id: 'cr-2', campusId: 'GW-C', studentId: 'stu-c-01', course: 'CS204', title: 'Database Systems', credits: 4, percentage: 91.0, status: 'published' },
      { id: 'cr-3', campusId: 'GW-C', studentId: 'stu-c-01', course: 'MATH210', title: 'Discrete Structures', credits: 3, percentage: 89.2, status: 'published' },
      { id: 'cr-4', campusId: 'GW-N', studentId: 'stu-n-01', course: 'MATH7', title: 'Mathematics 7', credits: 0, percentage: 91.4, status: 'published' },
      { id: 'cr-5', campusId: 'GW-N', studentId: 'stu-n-01', course: 'SCI7', title: 'Integrated Science 7', credits: 0, percentage: 89.8, status: 'published' },
      { id: 'cr-6', campusId: 'GW-N', studentId: 'stu-n-02', course: 'MATH7', title: 'Mathematics 7', credits: 0, percentage: 88.6, status: 'published' },
      { id: 'cr-7', campusId: 'OR-K12', studentId: 'stu-o-01', course: 'HUM8', title: 'World History & Civics', credits: 0, percentage: 89.5, status: 'published' },
    ];

    var admissions = [
      { id: 'adm-1', campusId: 'GW-N', refNo: 'APP-2026-401', applicant: 'Olivia Brooks', target: 'Grade 6', source: 'Website Inquiry', status: 'under_review', submittedOn: addDays(TODAY, -4), score: 86 },
      { id: 'adm-2', campusId: 'GW-N', refNo: 'APP-2026-409', applicant: 'Arjun Nair', target: 'Grade 7', source: 'Referral', status: 'assessment_scheduled', submittedOn: addDays(TODAY, -2), score: null },
      { id: 'adm-3', campusId: 'GW-N', refNo: 'APP-2026-412', applicant: 'Sienna Foster', target: 'Grade 8', source: 'Open House', status: 'offered', submittedOn: addDays(TODAY, -9), score: 92 },
      { id: 'adm-4', campusId: 'GW-C', refNo: 'APP-CS-918', applicant: 'Kwame Boateng', target: 'BSc Computer Science', source: 'Transfer Portal', status: 'submitted', submittedOn: addDays(TODAY, -1), score: null },
      { id: 'adm-5', campusId: 'GW-C', refNo: 'APP-BA-924', applicant: 'Meera Joshi', target: 'BBA Analytics', source: 'Education Fair', status: 'accepted', submittedOn: addDays(TODAY, -12), score: 90 },
      { id: 'adm-6', campusId: 'OR-K12', refNo: 'OR-ADM-118', applicant: 'Theo Gallagher', target: 'Grade 7', source: 'Website Inquiry', status: 'offered', submittedOn: addDays(TODAY, -5), score: 88 },
    ];

    var invoices = [
      { id: 'inv-1', campusId: 'GW-N', number: 'INV-26-1041', studentId: 'stu-n-01', studentName: 'Maya Chen', item: 'Term 2 Tuition & Lab Fee', totalAmount: 2450, paidAmount: 2450, issuedOn: addDays(TODAY, -20), dueOn: addDays(TODAY, 5), status: 'issued' },
      { id: 'inv-2', campusId: 'GW-N', number: 'INV-26-1042', studentId: 'stu-n-02', studentName: 'Aarav Raman', item: 'Term 2 Tuition & Bus Route N1', totalAmount: 2720, paidAmount: 1500, issuedOn: addDays(TODAY, -18), dueOn: addDays(TODAY, 8), status: 'issued' },
      { id: 'inv-3', campusId: 'GW-N', number: 'INV-26-1043', studentId: 'stu-n-03', studentName: 'Noah Bennett', item: 'Term 2 Tuition', totalAmount: 2450, paidAmount: 0, issuedOn: addDays(TODAY, -35), dueOn: addDays(TODAY, -5), status: 'issued' },
      { id: 'inv-4', campusId: 'GW-N', number: 'INV-26-1049', studentId: 'stu-n-05', studentName: 'Lucas Wright', item: 'Term 2 Tuition & Athletics', totalAmount: 2590, paidAmount: 0, issuedOn: addDays(TODAY, -15), dueOn: addDays(TODAY, 12), status: 'issued' },
      { id: 'inv-5', campusId: 'GW-C', number: 'GWC-26-2201', studentId: 'stu-c-01', studentName: 'Isabella Rossi', item: 'Spring Tuition & West Hall Residence', totalAmount: 6850, paidAmount: 4200, issuedOn: addDays(TODAY, -25), dueOn: addDays(TODAY, 10), status: 'issued' },
      { id: 'inv-6', campusId: 'GW-C', number: 'GWC-26-2204', studentId: 'stu-c-03', studentName: 'Zara Siddiqui', item: 'Spring Tuition (Scholarship -20%)', totalAmount: 4800, paidAmount: 0, issuedOn: addDays(TODAY, -40), dueOn: addDays(TODAY, -8), status: 'issued' },
      { id: 'inv-7', campusId: 'OR-K12', number: 'OR-26-310', studentId: 'stu-o-01', studentName: 'Liam Patel', item: 'Term 2 IB Tuition & Bus O1', totalAmount: 3180, paidAmount: 1800, issuedOn: addDays(TODAY, -12), dueOn: addDays(TODAY, 14), status: 'issued' },
    ];

    var expenses = [
      { id: 'exp-1', campusId: 'GW-N', ref: 'EXP-408', category: 'Lab Equipment', vendor: 'BioTech School Supply', amount: 3420, date: addDays(TODAY, -3), status: 'approved' },
      { id: 'exp-2', campusId: 'GW-C', ref: 'EXP-519', category: 'Cloud Infrastructure', vendor: 'Northwind Cloud', amount: 4890, date: addDays(TODAY, -6), status: 'paid' },
      { id: 'exp-3', campusId: 'OR-K12', ref: 'EXP-214', category: 'Campus Grounds', vendor: 'Austin Greenworks', amount: 1650, date: addDays(TODAY, -2), status: 'pending' },
    ];

    var canteenMenu = [
      { id: 'cm-1', campusId: 'GW-N', name: 'Thai Peanut Noodle Bowl', category: 'Hot Lunch', price: 6.50, calories: 540, allergens: ['Peanuts', 'Gluten'], available: 24 },
      { id: 'cm-2', campusId: 'GW-N', name: 'Grilled Herb Chicken & Rice', category: 'Hot Lunch', price: 6.75, calories: 510, allergens: [], available: 31 },
      { id: 'cm-3', campusId: 'GW-N', name: 'Creamy Tomato Pasta', category: 'Hot Lunch', price: 5.50, calories: 480, allergens: ['Dairy', 'Gluten'], available: 18 },
      { id: 'cm-4', campusId: 'GW-N', name: 'Seasonal Berry Parfait', category: 'Snack', price: 3.25, calories: 210, allergens: ['Dairy'], available: 29 },
      { id: 'cm-5', campusId: 'GW-C', name: 'Almond Pesto Grain Bowl', category: 'Hot Lunch', price: 8.50, calories: 610, allergens: ['Tree Nuts', 'Dairy'], available: 22 },
      { id: 'cm-6', campusId: 'GW-C', name: 'Roasted Veggie Falafel Wrap', category: 'Hot Lunch', price: 7.75, calories: 520, allergens: ['Gluten'], available: 28 },
      { id: 'cm-7', campusId: 'OR-K12', name: 'SunButter Banana Toast', category: 'Breakfast', price: 3.50, calories: 320, allergens: ['Gluten'], available: 20 },
      { id: 'cm-8', campusId: 'OR-K12', name: 'Peanut Satay Skewers', category: 'Hot Lunch', price: 6.25, calories: 460, allergens: ['Peanuts'], available: 14 },
    ];

    var wallets = [
      { id: 'wal-n-01', campusId: 'GW-N', studentId: 'stu-n-01', studentName: 'Maya Chen', balance: 42.50, dailyLimit: 12.00, spentToday: 3.25, status: 'active' },
      { id: 'wal-n-02', campusId: 'GW-N', studentId: 'stu-n-02', studentName: 'Aarav Raman', balance: 28.00, dailyLimit: 10.00, spentToday: 0.00, status: 'active' },
      { id: 'wal-c-01', campusId: 'GW-C', studentId: 'stu-c-01', studentName: 'Isabella Rossi', balance: 84.25, dailyLimit: 25.00, spentToday: 6.50, status: 'active' },
      { id: 'wal-o-01', campusId: 'OR-K12', studentId: 'stu-o-01', studentName: 'Liam Patel', balance: 36.00, dailyLimit: 12.00, spentToday: 0.00, status: 'active' },
    ];

    var canteenOrders = [
      { id: 'ord-1', campusId: 'GW-N', studentId: 'stu-n-02', studentName: 'Aarav Raman', itemName: 'Grilled Herb Chicken & Rice', amount: 6.75, channel: 'pre_order', status: 'ready', orderedAt: TODAY + ' 11:42', note: '' },
      { id: 'ord-2', campusId: 'GW-C', studentId: 'stu-c-01', studentName: 'Isabella Rossi', itemName: 'Roasted Veggie Falafel Wrap', amount: 7.75, channel: 'pos', status: 'served', orderedAt: TODAY + ' 12:15', note: '' },
    ];

    var books = [
      { id: 'bk-1', campusId: 'GW-N', isbn: '978-0142424179', title: 'The Fault in Our Stars', author: 'John Green', category: 'Fiction', totalCopies: 6, available: 4 },
      { id: 'bk-2', campusId: 'GW-N', isbn: '978-0062315007', title: 'The Alchemist', author: 'Paulo Coelho', category: 'Literature', totalCopies: 5, available: 2 },
      { id: 'bk-3', campusId: 'GW-C', isbn: '978-0262046305', title: 'Introduction to Algorithms (CLRS)', author: 'Cormen et al.', category: 'Computer Science', totalCopies: 10, available: 3 },
      { id: 'bk-4', campusId: 'GW-C', isbn: '978-1491950357', title: 'Designing Data-Intensive Apps', author: 'Martin Kleppmann', category: 'Systems', totalCopies: 8, available: 5 },
      { id: 'bk-5', campusId: 'OR-K12', isbn: '978-0141321097', title: 'A Short History of Nearly Everything', author: 'Bill Bryson', category: 'Science', totalCopies: 4, available: 2 },
    ];

    var loans = [
      { id: 'ln-1', campusId: 'GW-N', bookId: 'bk-2', title: 'The Alchemist', studentId: 'stu-n-01', borrower: 'Maya Chen', issuedOn: addDays(TODAY, -18), dueOn: addDays(TODAY, -4), returnedOn: null, finePerDay: 0.50 },
      { id: 'ln-2', campusId: 'GW-N', bookId: 'bk-1', title: 'The Fault in Our Stars', studentId: 'stu-n-02', borrower: 'Aarav Raman', issuedOn: addDays(TODAY, -5), dueOn: addDays(TODAY, 9), returnedOn: null, finePerDay: 0.50 },
      { id: 'ln-3', campusId: 'GW-C', bookId: 'bk-3', title: 'Introduction to Algorithms (CLRS)', studentId: 'stu-c-01', borrower: 'Isabella Rossi', issuedOn: addDays(TODAY, -10), dueOn: addDays(TODAY, 11), returnedOn: null, finePerDay: 1.00 },
      { id: 'ln-4', campusId: 'OR-K12', bookId: 'bk-5', title: 'A Short History of Nearly Everything', studentId: 'stu-o-01', borrower: 'Liam Patel', issuedOn: addDays(TODAY, -8), dueOn: addDays(TODAY, 6), returnedOn: null, finePerDay: 0.50 },
    ];

    var vehicles = [
      { id: 'veh-1', campusId: 'GW-N', regNo: 'OR-SCH-104', route: 'Route N1 · Hawthorne', driver: 'Robert Hayes', capacity: 42, assigned: 36, insuranceDue: addDays(TODAY, 12), fitnessDue: addDays(TODAY, 140), status: 'in_progress', lastStop: 'SE 39th & Division (07:54)' },
      { id: 'veh-2', campusId: 'GW-N', regNo: 'OR-SCH-108', route: 'Route N2 · Laurelhurst', driver: 'Diane Morales', capacity: 42, assigned: 40, insuranceDue: addDays(TODAY, 185), fitnessDue: addDays(TODAY, 21), status: 'completed', lastStop: 'Greenwood North Gate (08:16)' },
      { id: 'veh-3', campusId: 'GW-C', regNo: 'WA-SHT-22', route: 'Campus Shuttle C1', driver: 'Victor Cruz', capacity: 28, assigned: 24, insuranceDue: addDays(TODAY, 95), fitnessDue: addDays(TODAY, 200), status: 'in_progress', lastStop: 'Capitol Hill Station (09:41)' },
      { id: 'veh-4', campusId: 'OR-K12', regNo: 'TX-OR-07', route: 'Route O1 · Zilker Loop', driver: 'Samir Haddad', capacity: 36, assigned: 31, insuranceDue: addDays(TODAY, 9), fitnessDue: addDays(TODAY, 160), status: 'in_progress', lastStop: 'S Lamar & Barton (07:48)' },
    ];

    var outpasses = [
      { id: 'op-1', campusId: 'GW-C', studentId: 'stu-c-01', studentName: 'Isabella Rossi', hostel: 'West Hall · 304-B', reason: 'Weekend visit to family home', departOn: addDays(TODAY, 1) + ' 17:00', returnOn: addDays(TODAY, 3) + ' 20:00', status: 'requested' },
      { id: 'op-2', campusId: 'GW-C', studentId: 'stu-c-03', studentName: 'Zara Siddiqui', hostel: 'West Hall · 212-A', reason: 'Dental appointment downtown', departOn: TODAY + ' 14:00', returnOn: TODAY + ' 17:30', status: 'approved' },
      { id: 'op-3', campusId: 'GW-C', studentId: 'stu-c-04', studentName: 'Dev Mehta', hostel: 'North Tower · 118-A', reason: 'Hackathon in Bellevue', departOn: addDays(TODAY, -1) + ' 09:00', returnOn: TODAY + ' 19:00', status: 'checked_out' },
    ];

    var inventoryItems = [
      { id: 'itm-1', campusId: 'GW-N', sku: 'LAB-BEAK-250', name: 'Borosilicate Beaker 250ml', category: 'Lab Glassware', onHand: 14, reorderAt: 25, unit: 'pcs', status: 'low_stock' },
      { id: 'itm-2', campusId: 'GW-N', sku: 'MED-EPI-JR', name: 'EpiPen Backup Kit (Clinic)', category: 'Health Supplies', onHand: 6, reorderAt: 4, unit: 'kits', status: 'healthy' },
      { id: 'itm-3', campusId: 'GW-C', sku: 'NET-CAT6-100', name: 'Cat6 Patch Cables (100 pack)', category: 'IT Hardware', onHand: 3, reorderAt: 5, unit: 'packs', status: 'low_stock' },
      { id: 'itm-4', campusId: 'OR-K12', sku: 'ART-ACRY-12', name: 'Acrylic Studio Paint Set', category: 'Art Supplies', onHand: 19, reorderAt: 10, unit: 'sets', status: 'healthy' },
    ];

    var clinicVisits = [
      { id: 'cv-1', campusId: 'GW-N', studentId: 'stu-n-01', studentName: 'Maya Chen', date: addDays(TODAY, -6), complaint: 'Mild headache after PE', action: 'Rest 20 min, hydrated, returned to class', weightKg: 44, heightCm: 152, severeFlag: true },
      { id: 'cv-2', campusId: 'GW-N', studentId: 'stu-n-03', studentName: 'Noah Bennett', date: addDays(TODAY, -2), complaint: 'Scraped knee (soccer field)', action: 'Cleaned, dressed bandage, guardian notified', weightKg: 46, heightCm: 150, severeFlag: false },
      { id: 'cv-3', campusId: 'GW-C', studentId: 'stu-c-02', studentName: 'Ethan Park', date: addDays(TODAY, -1), complaint: 'Seasonal allergy congestion', action: 'Antihistamine administered with consent', weightKg: 68, heightCm: 176, severeFlag: false },
      { id: 'cv-4', campusId: 'OR-K12', studentId: 'stu-o-01', studentName: 'Liam Patel', date: addDays(TODAY, -10), complaint: 'Routine EpiPen expiry check', action: 'Verified valid until Nov 2027', weightKg: 51, heightCm: 159, severeFlag: true },
    ];

    var disciplineRecords = [
      { id: 'dis-1', campusId: 'GW-N', studentId: 'stu-n-06', studentName: 'Amara Osei', kind: 'merit', category: 'Peer Mentoring', points: 10, date: addDays(TODAY, -2), status: 'closed', note: 'Tutored Grade 6 robotics cohort' },
      { id: 'dis-2', campusId: 'GW-N', studentId: 'stu-n-02', studentName: 'Aarav Raman', kind: 'merit', category: 'Science Fair', points: 15, date: addDays(TODAY, -5), status: 'closed', note: 'First place solar purifier prototype' },
      { id: 'dis-3', campusId: 'GW-N', studentId: 'stu-n-05', studentName: 'Lucas Wright', kind: 'incident', category: 'Repeated Tardiness', points: -5, date: addDays(TODAY, -3), status: 'under_review', note: 'Parent meeting scheduled Friday' },
      { id: 'dis-4', campusId: 'OR-K12', studentId: 'stu-o-02', studentName: 'Chloe Kim', kind: 'merit', category: 'Community Service', points: 12, date: addDays(TODAY, -4), status: 'closed', note: 'Organized neighborhood book drive' },
    ];

    var gatePasses = [
      { id: 'gp-1', campusId: 'GW-N', studentId: 'stu-n-02', studentName: 'Aarav Raman', guardian: 'Priya Raman', reason: 'Orthodontist appointment', exitAt: TODAY + ' 13:30', status: 'approved' },
      { id: 'gp-2', campusId: 'GW-N', studentId: 'stu-n-01', studentName: 'Maya Chen', guardian: 'Daniel Chen', reason: 'Early family pickup', exitAt: TODAY + ' 15:00', status: 'requested' },
      { id: 'gp-3', campusId: 'OR-K12', studentId: 'stu-o-01', studentName: 'Liam Patel', guardian: 'Raj Patel', reason: 'Regional chess tournament', exitAt: addDays(TODAY, 1) + ' 11:00', status: 'approved' },
    ];

    var visitorsOnCampus = [
      { id: 'vis-1', campusId: 'GW-N', name: 'Sandra Kim', type: 'prospective_parent', host: 'Admissions Office', badge: 'V-109', checkedInAt: '09:15', watchlist: 'clear' },
      { id: 'vis-2', campusId: 'GW-N', name: 'Derek Holloway', type: 'vendor_rep', host: 'Facilities Dept', badge: 'V-112', checkedInAt: '10:02', watchlist: 'notify_security' },
      { id: 'vis-3', campusId: 'GW-C', name: 'Maya Lin (TechNova)', type: 'guest_lecturer', host: 'Prof. David Okafor', badge: 'GL-204', checkedInAt: '09:40', watchlist: 'clear' },
    ];

    var events = [
      { id: 'evt-1', campusId: 'GW-N', title: 'Spring Parent-Teacher Conferences', type: 'ptm', date: addDays(TODAY, 4), location: 'Main Auditorium & Classrooms', rsvp: 184, capacity: 240, status: 'scheduled' },
      { id: 'evt-2', campusId: 'GW-N', title: 'Annual Inter-House Science Expo', type: 'academic', date: addDays(TODAY, 11), location: 'Innovation Wing', rsvp: 142, capacity: 200, status: 'scheduled' },
      { id: 'evt-3', campusId: 'GW-C', title: 'TechNova Engineering Tech Talk', type: 'academic', date: addDays(TODAY, 2), location: 'CS-100 Lecture Hall', rsvp: 98, capacity: 120, status: 'scheduled' },
      { id: 'evt-4', campusId: 'OR-K12', title: 'IB Personal Project Showcase', type: 'cultural', date: addDays(TODAY, 8), location: 'Oakridge Commons', rsvp: 112, capacity: 160, status: 'scheduled' },
    ];

    var ptmSlots = [
      { id: 'ptm-1', campusId: 'GW-N', teacher: 'Priya Raman', date: addDays(TODAY, 4), time: '14:00–14:15', room: 'B-204', status: 'available', bookedBy: null },
      { id: 'ptm-2', campusId: 'GW-N', teacher: 'Priya Raman', date: addDays(TODAY, 4), time: '14:20–14:35', room: 'B-204', status: 'booked', bookedBy: 'Daniel Chen (Maya Chen)' },
      { id: 'ptm-3', campusId: 'GW-N', teacher: 'Thomas Nguyen', date: addDays(TODAY, 4), time: '15:00–15:15', room: 'Lab-102', status: 'available', bookedBy: null },
      { id: 'ptm-4', campusId: 'OR-K12', teacher: 'Clara Morales', date: addDays(TODAY, 6), time: '13:30–13:45', room: 'R-108', status: 'available', bookedBy: null },
    ];

    var notices = [
      { id: 'ntc-1', campusId: 'GW-N', title: 'Term 2 PTM Slot Booking Now Open', audience: 'role:guardian · Grade 6–8', author: 'Dr. Marcus Vance', date: TODAY, status: 'published', body: 'Families may reserve 15-minute conference slots with homeroom and subject teachers through Thursday.' },
      { id: 'ntc-2', campusId: 'GW-N', title: 'Nut-Free Reminder for Grade 7 Field Trip', audience: 'section:7-B', author: 'Dr. Sara Lindholm', date: addDays(TODAY, -1), status: 'published', body: 'Please pack allergen-safe lunches. The canteen hard-blocks anaphylaxis items on student wallets automatically.' },
      { id: 'ntc-3', campusId: 'GW-C', title: 'Spring Placement Drive Registration Open', audience: 'program:BSc CS & BBA', author: 'Career Cell', date: TODAY, status: 'published', body: 'Eligible students meeting the 3.00 CGPA threshold may apply to TechNova Solutions and Northwind Analytics.' },
      { id: 'ntc-4', campusId: 'OR-K12', title: 'Zilker Loop Morning Pickup Adjustment', audience: 'campus:OR-K12', author: 'Hannah Lindqvist', date: addDays(TODAY, -2), status: 'published', body: 'Stop S Lamar & Barton departs 5 minutes earlier starting Monday due to lane resurfacing.' },
    ];

    var alumni = [
      { id: 'alu-1', campusId: 'GW-C', name: 'Rohan Kulkarni', batch: '2022', program: 'BSc CS', role: 'Staff Engineer, Stripe', mentorAvailable: true },
      { id: 'alu-2', campusId: 'GW-C', name: 'Claire Fontaine', batch: '2021', program: 'BBA Analytics', role: 'Product Lead, Figma', mentorAvailable: true },
      { id: 'alu-3', campusId: 'GW-N', name: 'Daniel Osei', batch: '2019', program: 'K-12 Honors', role: 'Medical Resident, OHSU', mentorAvailable: false },
    ];

    var campaigns = [
      { id: 'cmp-1', campusId: 'GW-C', title: 'STEM Scholarship Endowment 2026', goal: 150000, raised: 112400, donors: 84, status: 'active' },
      { id: 'cmp-2', campusId: 'GW-N', title: 'Library & Robotics Commons', goal: 65000, raised: 48900, donors: 62, status: 'active' },
    ];

    var placementDrives = [
      { id: 'drv-1', campusId: 'GW-C', company: 'TechNova Solutions', role: 'Software Engineer Intern', package: '$42/hr', minCgpa: 3.0, eligibleCount: 64, applicants: 41, deadline: addDays(TODAY, 7), status: 'open' },
      { id: 'drv-2', campusId: 'GW-C', company: 'Northwind Analytics', role: 'Junior Data Analyst', package: '$88,000/yr', minCgpa: 3.2, eligibleCount: 38, applicants: 22, deadline: addDays(TODAY, 12), status: 'open' },
      { id: 'drv-3', campusId: 'GW-C', company: 'Cascade Robotics', role: 'Embedded Systems Co-op', package: '$38/hr', minCgpa: 3.5, eligibleCount: 19, applicants: 11, deadline: addDays(TODAY, 3), status: 'in_progress' },
    ];

    var certificates = [
      { id: 'cert-1', campusId: 'GW-N', serial: 'GW-BON-2026-081', studentName: 'Maya Chen', type: 'Bonafide Enrollment', issuedOn: addDays(TODAY, -14), status: 'issued', verifyCode: 'VR-883K-29' },
      { id: 'cert-2', campusId: 'GW-C', serial: 'GWC-TRN-2026-019', studentName: 'Isabella Rossi', type: 'Official Transcript Copy', issuedOn: addDays(TODAY, -6), status: 'issued', verifyCode: 'VR-441M-77' },
      { id: 'cert-3', campusId: 'OR-K12', serial: 'OR-MER-2026-042', studentName: 'Chloe Kim', type: 'Academic Merit Award', issuedOn: null, status: 'requested', verifyCode: 'PENDING' },
    ];

    var notifications = [
      { id: 'n-1', campusId: 'GW-N', title: 'Attendance Alert · Noah Bennett (72.1%)', body: 'Below 75% campus threshold in Term 2.', time: '14m ago', read: false, route: '#/attendance' },
      { id: 'n-2', campusId: 'GW-N', title: 'Insurance Expiring · Bus OR-SCH-104', body: 'Policy renewal due in 12 days.', time: '1h ago', read: false, route: '#/transport' },
      { id: 'n-3', campusId: 'GW-N', title: 'Pending Leave Request · Priya Raman', body: '2 days Casual Leave awaiting Principal approval.', time: '3h ago', read: false, route: '#/hr' },
      { id: 'n-4', campusId: 'GW-C', title: 'Placement Drive Open · TechNova', body: '41 eligible students applied.', time: '42m ago', read: false, route: '#/partners' },
      { id: 'n-5', campusId: 'OR-K12', title: 'Bus OR-07 Compliance Warning', body: 'Insurance renewal due in 9 days.', time: '2h ago', read: false, route: '#/transport' },
    ];

    var auditLogs = [
      { id: 'aud-1', campusId: 'GW-N', table: 'finance.payment_allocation', action: 'INSERT', actor: 'Dr. Marcus Vance', summary: 'Allocated $1,500.00 to INV-26-1042 (Aarav Raman)', time: '09:12' },
      { id: 'aud-2', campusId: 'GW-N', table: 'canteen.canteen_order', action: 'BLOCK', actor: 'system.trigger', summary: 'Anaphylaxis block prevented Peanut Noodle Bowl for Maya Chen', time: '08:47' },
      { id: 'aud-3', campusId: 'GW-C', table: 'attendance.student_attendance_session', action: 'UPDATE', actor: 'Prof. David Okafor', summary: 'Submitted CS201 register (correction reason enforced)', time: '10:18' },
      { id: 'aud-4', campusId: 'OR-K12', table: 'docs.issued_certificate', action: 'INSERT', actor: 'Hannah Lindqvist', summary: 'Requested Merit Award certificate for Chloe Kim', time: '08:25' },
    ];

    return {
      version: 1,
      activeCampusId: 'GW-N',
      activePersona: 'staff', // 'staff' | 'teacher' | 'parent' | 'student'
      selectedChildId: 'stu-n-02',
      recentRoutes: ['#/dashboard', '#/students', '#/schema'],
      organizations: organizations,
      campuses: campuses,
      personas: personas,
      houses: houses,
      students: students,
      staff: staff,
      offerings: offerings,
      timetable: timetable,
      attendanceSessions: attendanceSessions,
      studentLeaves: studentLeaves,
      staffLeaves: staffLeaves,
      assignments: assignments,
      submissions: submissions,
      exams: exams,
      courseResults: courseResults,
      admissions: admissions,
      invoices: invoices,
      expenses: expenses,
      canteenMenu: canteenMenu,
      wallets: wallets,
      canteenOrders: canteenOrders,
      books: books,
      loans: loans,
      vehicles: vehicles,
      outpasses: outpasses,
      inventoryItems: inventoryItems,
      clinicVisits: clinicVisits,
      disciplineRecords: disciplineRecords,
      gatePasses: gatePasses,
      visitorsOnCampus: visitorsOnCampus,
      events: events,
      ptmSlots: ptmSlots,
      notices: notices,
      alumni: alumni,
      campaigns: campaigns,
      placementDrives: placementDrives,
      certificates: certificates,
      notifications: notifications,
      auditLogs: auditLogs,
    };
  }

  function load() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && parsed.version === 1 && Array.isArray(parsed.campuses)) {
          return parsed;
        }
      }
    } catch (e) {
      // ignore storage errors
    }
    var seed = createSeedState();
    save(seed);
    return seed;
  }

  var state = load();
  var listeners = [];

  function save(next) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next || state));
    } catch (e) {
      // ignore quota errors
    }
  }

  function emit() {
    save(state);
    for (var i = 0; i < listeners.length; i++) {
      try { listeners[i](state); } catch (e) { /* keep rendering */ }
    }
  }

  function logAudit(table, action, summary) {
    var actor = getCurrentPersona().name;
    var timeStr = new Date().toTimeString().slice(0, 5);
    state.auditLogs.unshift({
      id: uid('aud'),
      campusId: state.activeCampusId,
      table: table,
      action: action,
      actor: actor,
      summary: summary,
      time: timeStr,
    });
    if (state.auditLogs.length > 60) state.auditLogs.length = 60;
  }

  function getCampus() {
    return state.campuses.find(function (c) { return c.id === state.activeCampusId; }) || state.campuses[0];
  }

  function getOrganization() {
    var c = getCampus();
    return state.organizations.find(function (o) { return o.id === c.orgId; }) || state.organizations[0];
  }

  function getCurrentPersona() {
    var cMap = state.personas[state.activeCampusId] || state.personas['GW-N'];
    return cMap[state.activePersona] || cMap.staff;
  }

  function byCampus(list) {
    return (list || []).filter(function (row) { return row.campusId === state.activeCampusId; });
  }

  function setCampus(campusId) {
    var exists = state.campuses.some(function (c) { return c.id === campusId; });
    if (!exists) return;
    state.activeCampusId = campusId;
    var parentPersona = state.personas[campusId].parent;
    if (parentPersona && parentPersona.childIds && parentPersona.childIds.length) {
      state.selectedChildId = parentPersona.childIds[0];
    }
    emit();
  }

  function setPersona(personaKey) {
    if (['staff', 'teacher', 'parent', 'student'].indexOf(personaKey) === -1) return;
    state.activePersona = personaKey;
    var parentPersona = state.personas[state.activeCampusId].parent;
    if (personaKey === 'parent' && parentPersona && parentPersona.childIds.indexOf(state.selectedChildId) === -1) {
      state.selectedChildId = parentPersona.childIds[0];
    }
    emit();
  }

  function setSelectedChild(studentId) {
    state.selectedChildId = studentId;
    emit();
  }

  function pushRecentRoute(route) {
    if (!route) return;
    state.recentRoutes = [route].concat(state.recentRoutes.filter(function (r) { return r !== route; })).slice(0, 6);
    save(state);
  }

  function markAttendance(sessionId, studentId, code, reason) {
    var sess = state.attendanceSessions.find(function (s) { return s.id === sessionId; });
    if (!sess) return { ok: false, error: 'Session not found.' };
    if (sess.status === 'submitted' && !String(reason || '').trim()) {
      return { ok: false, error: 'Correction reason required for submitted attendance session (attendance.tg_student_attendance_guard).' };
    }
    var entry = sess.entries.find(function (e) { return e.studentId === studentId; });
    if (entry) {
      entry.code = code;
      if (reason) entry.reason = reason;
    } else {
      sess.entries.push({ studentId: studentId, code: code, reason: reason || '' });
    }
    var stu = state.students.find(function (s) { return s.id === studentId; });
    if (stu) {
      stu.attendanceHistory = stu.attendanceHistory.slice(0, 19).concat([code]);
    }
    logAudit('attendance.student_attendance', sess.status === 'submitted' ? 'UPDATE' : 'UPSERT', (stu ? stu.name : studentId) + ' marked ' + code + ' in ' + sess.course + (reason ? ' (' + reason + ')' : ''));
    emit();
    return { ok: true };
  }

  function submitAttendanceSession(sessionId) {
    var sess = state.attendanceSessions.find(function (s) { return s.id === sessionId; });
    if (!sess) return { ok: false };
    sess.status = 'submitted';
    logAudit('attendance.student_attendance_session', 'UPDATE', 'Submitted ' + sess.course + ' (' + sess.section + ') register');
    emit();
    return { ok: true };
  }

  function reviewStudentLeave(leaveId, decision) {
    var lv = state.studentLeaves.find(function (l) { return l.id === leaveId; });
    if (!lv) return;
    lv.status = decision;
    logAudit('attendance.student_leave_request', 'UPDATE', decision.toUpperCase() + ' leave for ' + lv.studentName);
    emit();
  }

  function createStudentLeave(studentId, from, to, reason) {
    var stu = state.students.find(function (s) { return s.id === studentId; });
    if (!stu) return { ok: false };
    state.studentLeaves.unshift({
      id: uid('slv'), campusId: state.activeCampusId, studentId: studentId,
      studentName: stu.name, from: from, to: to, reason: reason, status: 'pending',
    });
    logAudit('attendance.student_leave_request', 'INSERT', 'Leave request filed for ' + stu.name);
    emit();
    return { ok: true };
  }

  function reviewStaffLeave(leaveId, decision) {
    var lv = state.staffLeaves.find(function (l) { return l.id === leaveId; });
    if (!lv) return;
    if (lv.status !== 'approved' && decision === 'approved') {
      var stf = state.staff.find(function (s) { return s.id === lv.staffId; });
      if (stf) stf.leaveBalance = Math.max(0, stf.leaveBalance - lv.days);
    }
    lv.status = decision;
    logAudit('hr.leave_request', 'UPDATE', decision.toUpperCase() + ' ' + lv.type + ' for ' + lv.staffName);
    emit();
  }

  function gradeSubmission(subId, score, feedback) {
    var sub = state.submissions.find(function (s) { return s.id === subId; });
    if (!sub) return;
    sub.score = Math.max(0, Math.min(sub.maxPoints, Number(score)));
    sub.feedback = feedback || '';
    sub.status = 'graded';
    logAudit('lms.assignment_submission', 'UPDATE', 'Graded ' + sub.studentName + ' (' + sub.score + '/' + sub.maxPoints + ')');
    emit();
  }

  function submitAssignment(assignmentId, studentId) {
    var asg = state.assignments.find(function (a) { return a.id === assignmentId; });
    var stu = state.students.find(function (s) { return s.id === studentId; });
    if (!asg || !stu) return { ok: false };
    var existing = state.submissions.find(function (s) { return s.assignmentId === assignmentId && s.studentId === studentId; });
    if (existing) {
      existing.status = 'submitted';
      existing.submittedAt = TODAY + ' ' + new Date().toTimeString().slice(0, 5);
    } else {
      state.submissions.unshift({
        id: uid('sub'), campusId: state.activeCampusId, assignmentId: assignmentId, studentId: studentId,
        studentName: stu.name, submittedAt: TODAY + ' ' + new Date().toTimeString().slice(0, 5),
        status: 'submitted', score: null, maxPoints: asg.maxPoints, feedback: '',
      });
      asg.submittedCount = Math.min(asg.totalCount, asg.submittedCount + 1);
    }
    logAudit('lms.assignment_submission', 'INSERT', stu.name + ' submitted ' + asg.title);
    emit();
    return { ok: true };
  }

  function recordInvoicePayment(invoiceId, amount, method) {
    var inv = state.invoices.find(function (i) { return i.id === invoiceId; });
    if (!inv) return { ok: false, error: 'Invoice not found.' };
    var amt = Math.round(Number(amount) * 100) / 100;
    if (!(amt > 0)) return { ok: false, error: 'Enter a positive payment amount.' };
    var due = Math.max(0, inv.totalAmount - inv.paidAmount);
    var applied = Math.min(amt, due);
    inv.paidAmount = Math.round((inv.paidAmount + applied) * 100) / 100;
    logAudit('finance.payment_allocation', 'INSERT', 'Paid $' + applied.toFixed(2) + ' via ' + (method || 'online') + ' toward ' + inv.number);
    emit();
    return { ok: true, applied: applied, status: root.SchoolRules.deriveInvoiceStatus(inv, TODAY) };
  }

  function placeCanteenOrder(studentId, menuItemId, overrideWarning) {
    var stu = state.students.find(function (s) { return s.id === studentId; });
    var item = state.canteenMenu.find(function (m) { return m.id === menuItemId; });
    var wallet = state.wallets.find(function (w) { return w.studentId === studentId; });
    if (!stu || !item) return { ok: false, error: 'Student or menu item not found.' };

    var allergenCheck = root.SchoolRules.checkAllergenConflict(item.allergens, stu.allergens);
    if (allergenCheck.blocked) {
      logAudit('canteen.canteen_order', 'BLOCK', 'Anaphylaxis hard block: ' + item.name + ' for ' + stu.name);
      emit();
      return {
        ok: false,
        blocked: true,
        error: 'HARD BLOCK (anaphylaxis): ' + stu.name + ' has a life-threatening allergy to ' + allergenCheck.conflicts.map(function (c) { return c.allergen; }).join(', ') + '. Order cannot be overridden.',
        conflicts: allergenCheck.conflicts,
      };
    }
    if (allergenCheck.requiresOverride && !overrideWarning) {
      return {
        ok: false,
        requiresOverride: true,
        error: 'Allergy warning: ' + item.name + ' contains ' + allergenCheck.conflicts.map(function (c) { return c.allergen + ' (' + c.severity + ')'; }).join(', ') + '. Check override to confirm.',
        conflicts: allergenCheck.conflicts,
      };
    }
    var walletCheck = root.SchoolRules.validateWalletDebit(wallet, item.price);
    if (!walletCheck.ok) {
      return { ok: false, error: walletCheck.reason };
    }
    wallet.balance = walletCheck.newBalance;
    wallet.spentToday = Math.round((wallet.spentToday + item.price) * 100) / 100;
    item.available = Math.max(0, item.available - 1);
    state.canteenOrders.unshift({
      id: uid('ord'), campusId: state.activeCampusId, studentId: studentId,
      studentName: stu.name, itemName: item.name, amount: item.price,
      channel: 'pre_order', status: 'placed', orderedAt: TODAY + ' ' + new Date().toTimeString().slice(0, 5),
      note: overrideWarning ? 'Allergy override confirmed' : '',
    });
    logAudit('canteen.canteen_order', 'INSERT', stu.name + ' ordered ' + item.name + ' ($' + item.price.toFixed(2) + ')');
    emit();
    return { ok: true };
  }

  function topUpWallet(studentId, amount) {
    var wallet = state.wallets.find(function (w) { return w.studentId === studentId; });
    var amt = Math.round(Number(amount) * 100) / 100;
    if (!wallet || !(amt > 0)) return { ok: false };
    wallet.balance = Math.round((wallet.balance + amt) * 100) / 100;
    logAudit('canteen.wallet_transaction', 'INSERT', 'Top-up +$' + amt.toFixed(2) + ' for ' + wallet.studentName);
    emit();
    return { ok: true };
  }

  function returnBookLoan(loanId) {
    var loan = state.loans.find(function (l) { return l.id === loanId; });
    if (!loan || loan.returnedOn) return { ok: false };
    loan.returnedOn = TODAY;
    var book = state.books.find(function (b) { return b.id === loan.bookId; });
    if (book) book.available = Math.min(book.totalCopies, book.available + 1);
    var fine = root.SchoolRules.calcLibraryFine(loan.dueOn, loan.returnedOn, loan.finePerDay);
    logAudit('library.loan', 'UPDATE', 'Returned "' + loan.title + '" by ' + loan.borrower + (fine > 0 ? ' (fine $' + fine.toFixed(2) + ')' : ''));
    emit();
    return { ok: true, fine: fine };
  }

  function issueBookLoan(bookId, studentId) {
    var book = state.books.find(function (b) { return b.id === bookId; });
    var stu = state.students.find(function (s) { return s.id === studentId; });
    if (!book || !stu || book.available <= 0) return { ok: false, error: 'No available copies.' };
    book.available -= 1;
    state.loans.unshift({
      id: uid('ln'), campusId: state.activeCampusId, bookId: bookId, title: book.title,
      studentId: studentId, borrower: stu.name, issuedOn: TODAY, dueOn: addDays(TODAY, 14),
      returnedOn: null, finePerDay: book.campusId === 'GW-C' ? 1.0 : 0.5,
    });
    logAudit('library.loan', 'INSERT', 'Issued "' + book.title + '" to ' + stu.name);
    emit();
    return { ok: true };
  }

  function updateOutpassStatus(id, status) {
    var op = state.outpasses.find(function (o) { return o.id === id; });
    if (!op) return;
    op.status = status;
    logAudit('hostel.outpass', 'UPDATE', op.studentName + ' outpass -> ' + status);
    emit();
  }

  function updateGatePassStatus(id, status) {
    var gp = state.gatePasses.find(function (g) { return g.id === id; });
    if (!gp) return;
    gp.status = status;
    logAudit('visitor.gate_pass', 'UPDATE', gp.studentName + ' gate pass -> ' + status);
    emit();
  }

  function bookPtmSlot(slotId, bookedBy) {
    var slot = state.ptmSlots.find(function (p) { return p.id === slotId; });
    if (!slot || slot.status !== 'available') return { ok: false };
    slot.status = 'booked';
    slot.bookedBy = bookedBy || getCurrentPersona().name;
    logAudit('events.ptm_slot', 'UPDATE', 'Booked PTM with ' + slot.teacher + ' (' + slot.time + ')');
    emit();
    return { ok: true };
  }

  function publishNotice(title, audience, body) {
    state.notices.unshift({
      id: uid('ntc'), campusId: state.activeCampusId, title: title, audience: audience,
      author: getCurrentPersona().name, date: TODAY, status: 'published', body: body,
    });
    logAudit('comms.notice', 'INSERT', 'Published notice: ' + title);
    emit();
  }

  function addAdmissionInquiry(applicant, target, source) {
    var refNo = state.activeCampusId.split('-')[0] + '-2026-' + Math.floor(500 + Math.random() * 400);
    state.admissions.unshift({
      id: uid('adm'), campusId: state.activeCampusId, refNo: refNo, applicant: applicant,
      target: target, source: source || 'Website Inquiry', status: 'submitted', submittedOn: TODAY, score: null,
    });
    logAudit('admission.application', 'INSERT', 'New application ' + refNo + ' for ' + applicant);
    emit();
  }

  function advanceApplicationStatus(id, nextStatus) {
    var adm = state.admissions.find(function (a) { return a.id === id; });
    if (!adm) return;
    adm.status = nextStatus;
    logAudit('admission.application_status_history', 'INSERT', adm.refNo + ' -> ' + nextStatus);
    emit();
  }

  function issueCertificate(id) {
    var cert = state.certificates.find(function (c) { return c.id === id; });
    if (!cert) return;
    cert.status = 'issued';
    cert.issuedOn = TODAY;
    cert.verifyCode = 'VR-' + Math.random().toString(36).slice(2, 6).toUpperCase() + '-' + Math.floor(10 + Math.random() * 89);
    logAudit('docs.issued_certificate', 'UPDATE', 'Issued ' + cert.serial + ' (' + cert.type + ')');
    emit();
  }

  function addMeritRecord(studentId, category, points, note) {
    var stu = state.students.find(function (s) { return s.id === studentId; });
    if (!stu) return;
    var pts = Number(points) || 5;
    stu.merits = (stu.merits || 0) + pts;
    state.disciplineRecords.unshift({
      id: uid('dis'), campusId: state.activeCampusId, studentId: studentId,
      studentName: stu.name, kind: pts >= 0 ? 'merit' : 'incident', category: category,
      points: pts, date: TODAY, status: pts >= 0 ? 'closed' : 'open', note: note || '',
    });
    logAudit('discipline.merit_record', 'INSERT', (pts >= 0 ? '+' : '') + pts + ' pts for ' + stu.name);
    emit();
  }

  function markAllNotificationsRead() {
    state.notifications.forEach(function (n) {
      if (n.campusId === state.activeCampusId) n.read = true;
    });
    emit();
  }

  function resetDemo() {
    state = createSeedState();
    emit();
  }

  function subscribe(fn) {
    listeners.push(fn);
    return function () {
      listeners = listeners.filter(function (l) { return l !== fn; });
    };
  }

  root.SchoolStore = {
    TODAY: TODAY,
    getState: function () { return state; },
    getCampus: getCampus,
    getOrganization: getOrganization,
    getCurrentPersona: getCurrentPersona,
    byCampus: byCampus,
    setCampus: setCampus,
    setPersona: setPersona,
    setSelectedChild: setSelectedChild,
    pushRecentRoute: pushRecentRoute,
    markAttendance: markAttendance,
    submitAttendanceSession: submitAttendanceSession,
    reviewStudentLeave: reviewStudentLeave,
    createStudentLeave: createStudentLeave,
    reviewStaffLeave: reviewStaffLeave,
    gradeSubmission: gradeSubmission,
    submitAssignment: submitAssignment,
    recordInvoicePayment: recordInvoicePayment,
    placeCanteenOrder: placeCanteenOrder,
    topUpWallet: topUpWallet,
    returnBookLoan: returnBookLoan,
    issueBookLoan: issueBookLoan,
    updateOutpassStatus: updateOutpassStatus,
    updateGatePassStatus: updateGatePassStatus,
    bookPtmSlot: bookPtmSlot,
    publishNotice: publishNotice,
    addAdmissionInquiry: addAdmissionInquiry,
    advanceApplicationStatus: advanceApplicationStatus,
    issueCertificate: issueCertificate,
    addMeritRecord: addMeritRecord,
    markAllNotificationsRead: markAllNotificationsRead,
    resetDemo: resetDemo,
    subscribe: subscribe,
  };
})(window);
