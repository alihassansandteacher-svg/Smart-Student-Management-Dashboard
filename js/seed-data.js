/* ==========================================================================
   Realistic Sample Demonstration Data — Vision Institute
   All records below are illustrative sample data stored locally in browser
   LocalStorage and do not represent real individuals or financial records.
   ========================================================================== */

import { offsetDateISO, todayISO } from './validation.js';

export const SCHEMA_VERSION = 1;

export const MODULE_KEYS = [
  'dashboard',
  'admissions',
  'students',
  'academics',
  'attendance',
  'finance',
  'exams',
  'employees',
  'timetable',
  'library',
  'communication',
  'reports',
  'users',
  'settings',
];

export const ROLES = [
  'Super Administrator',
  'Administrator',
  'Receptionist',
  'Teacher',
  'Accountant',
  'Librarian',
];

export function createDefaultPermissions() {
  const full = {};
  const admin = {};
  const receptionist = {};
  const teacher = {};
  const accountant = {};
  const librarian = {};

  MODULE_KEYS.forEach((k) => {
    full[k] = { view: true, manage: true };
    admin[k] = { view: true, manage: k !== 'users' };
    receptionist[k] = {
      view: ['dashboard', 'admissions', 'students', 'timetable', 'communication'].includes(k),
      manage: ['admissions', 'communication'].includes(k),
    };
    teacher[k] = {
      view: ['dashboard', 'students', 'academics', 'attendance', 'exams', 'timetable', 'library', 'communication'].includes(k),
      manage: ['attendance', 'exams'].includes(k),
    };
    accountant[k] = {
      view: ['dashboard', 'students', 'finance', 'reports', 'communication'].includes(k),
      manage: ['finance'].includes(k),
    };
    librarian[k] = {
      view: ['dashboard', 'students', 'employees', 'library', 'communication'].includes(k),
      manage: ['library'].includes(k),
    };
  });

  return {
    'Super Administrator': full,
    Administrator: admin,
    Receptionist: receptionist,
    Teacher: teacher,
    Accountant: accountant,
    Librarian: librarian,
  };
}

function monthDate(monthsAgo, day = 12) {
  const d = new Date();
  d.setDate(1);
  d.setMonth(d.getMonth() - monthsAgo);
  const lastDay = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  d.setDate(Math.min(day, lastDay));
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function monthLabel(monthsAgo = 0) {
  const d = new Date();
  d.setDate(1);
  d.setMonth(d.getMonth() - monthsAgo);
  return d.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
}

function hoursAgoISO(hours) {
  return new Date(Date.now() - hours * 3600 * 1000).toISOString();
}

export function createSeedData() {
  const year = new Date().getFullYear();
  const today = todayISO();

  const classes = [
    { id: 'cls_1', code: 'CLS-09', name: 'Grade 9', level: 'Secondary', capacity: 60, description: 'Matriculation Year I foundation cohort (sample).' },
    { id: 'cls_2', code: 'CLS-10', name: 'Grade 10', level: 'Secondary', capacity: 60, description: 'Matriculation Year II board preparation cohort.' },
    { id: 'cls_3', code: 'CLS-11', name: 'First Year (XI)', level: 'Intermediate', capacity: 70, description: 'Higher Secondary Part I.' },
    { id: 'cls_4', code: 'CLS-12', name: 'Second Year (XII)', level: 'Intermediate', capacity: 70, description: 'Higher Secondary Part II.' },
    { id: 'cls_5', code: 'CLS-DIP', name: 'Diploma Batch', level: 'Professional', capacity: 50, description: 'Applied computing and technical diploma program.' },
  ];

  const courses = [
    { id: 'crs_1', code: 'CS-101', name: 'Computer Science (ICS)', duration: '2 Years', classId: 'cls_3', status: 'Active', description: 'Programming fundamentals, mathematics, and physics/statistics.' },
    { id: 'crs_2', code: 'FSC-MED', name: 'Pre-Medical (F.Sc)', duration: '2 Years', classId: 'cls_3', status: 'Active', description: 'Biology, chemistry, and physics track.' },
    { id: 'crs_3', code: 'FSC-ENG', name: 'Pre-Engineering (F.Sc)', duration: '2 Years', classId: 'cls_4', status: 'Active', description: 'Mathematics, physics, and chemistry track.' },
    { id: 'crs_4', code: 'SCI-MAT', name: 'Science (Matric)', duration: '2 Years', classId: 'cls_1', status: 'Active', description: 'Core secondary science and computer studies.' },
    { id: 'crs_5', code: 'ICOM-01', name: 'Commerce (I.Com)', duration: '2 Years', classId: 'cls_4', status: 'Active', description: 'Accounting, economics, and business mathematics.' },
    { id: 'crs_6', code: 'DIT-01', name: 'Diploma in IT & Web', duration: '1 Year', classId: 'cls_5', status: 'Active', description: 'Practical web design, databases, and office automation.' },
  ];

  const employees = [
    { id: 'emp_1', employeeId: 'EMP-101', fullName: 'Dr. Kamran Siddiqui', type: 'Teacher', designation: 'Senior Lecturer', department: 'Computer Science', contact: '+92 300 4128901', email: 'k.siddiqui@vision-demo.edu', joiningDate: `${year - 4}-08-15`, salary: 95000, status: 'Active', qualification: 'PhD Computer Science' },
    { id: 'emp_2', employeeId: 'EMP-102', fullName: 'Ayesha Mahmood', type: 'Teacher', designation: 'Lecturer', department: 'Mathematics', contact: '+92 321 5541209', email: 'a.mahmood@vision-demo.edu', joiningDate: `${year - 3}-09-01`, salary: 78000, status: 'Active', qualification: 'M.Phil Mathematics' },
    { id: 'emp_3', employeeId: 'EMP-103', fullName: 'Tariq Javed Qureshi', type: 'Teacher', designation: 'Head of Physics', department: 'Physics', contact: '+92 333 6120048', email: 't.qureshi@vision-demo.edu', joiningDate: `${year - 5}-04-10`, salary: 92000, status: 'Active', qualification: 'M.Phil Physics' },
    { id: 'emp_4', employeeId: 'EMP-104', fullName: 'Sana Fatima Rizvi', type: 'Teacher', designation: 'Lecturer', department: 'Biology', contact: '+92 301 7782314', email: 's.rizvi@vision-demo.edu', joiningDate: `${year - 2}-08-20`, salary: 74000, status: 'Active', qualification: 'M.Sc Biotechnology' },
    { id: 'emp_5', employeeId: 'EMP-105', fullName: 'Imran Haider Shah', type: 'Teacher', designation: 'Instructor', department: 'Chemistry', contact: '+92 345 9012344', email: 'i.shah@vision-demo.edu', joiningDate: `${year - 3}-01-12`, salary: 76000, status: 'Active', qualification: 'M.Sc Chemistry' },
    { id: 'emp_6', employeeId: 'EMP-106', fullName: 'Hina Waheed', type: 'Teacher', designation: 'Lecturer', department: 'English & Humanities', contact: '+92 312 4401982', email: 'h.waheed@vision-demo.edu', joiningDate: `${year - 2}-03-05`, salary: 70000, status: 'Active', qualification: 'MA English Literature' },
    { id: 'emp_7', employeeId: 'EMP-107', fullName: 'Usman Ghani', type: 'Teacher', designation: 'Visiting Instructor', department: 'Commerce', contact: '+92 302 8821104', email: 'u.ghani@vision-demo.edu', joiningDate: `${year - 1}-09-10`, salary: 68000, status: 'Active', qualification: 'M.Com, ACCA Part-Qualified' },
    { id: 'emp_8', employeeId: 'EMP-108', fullName: 'Nadia Farooq', type: 'Staff', designation: 'Admissions Officer', department: 'Administration', contact: '+92 322 3309182', email: 'n.farooq@vision-demo.edu', joiningDate: `${year - 2}-06-01`, salary: 58000, status: 'Active', qualification: 'BBA' },
    { id: 'emp_9', employeeId: 'EMP-109', fullName: 'Faisal Nadeem', type: 'Staff', designation: 'Accounts Manager', department: 'Finance', contact: '+92 300 9981203', email: 'f.nadeem@vision-demo.edu', joiningDate: `${year - 4}-02-14`, salary: 82000, status: 'Active', qualification: 'MBA Finance' },
    { id: 'emp_10', employeeId: 'EMP-110', fullName: 'Zainab Akram', type: 'Staff', designation: 'Chief Librarian', department: 'Library', contact: '+92 334 2219800', email: 'z.akram@vision-demo.edu', joiningDate: `${year - 3}-07-18`, salary: 54000, status: 'Active', qualification: 'MLIS' },
    { id: 'emp_11', employeeId: 'EMP-111', fullName: 'Salman Rasheed', type: 'Staff', designation: 'Lab & IT Coordinator', department: 'IT Support', contact: '+92 315 6604129', email: 's.rasheed@vision-demo.edu', joiningDate: `${year - 1}-11-01`, salary: 62000, status: 'Active', qualification: 'BS Information Technology' },
    { id: 'emp_12', employeeId: 'EMP-112', fullName: 'Rukhsana Bibi', type: 'Staff', designation: 'Front Desk Coordinator', department: 'Administration', contact: '+92 304 5112093', email: 'r.bibi@vision-demo.edu', joiningDate: `${year - 2}-05-11`, salary: 46000, status: 'On Leave', qualification: 'BA' },
  ];

  const sections = [
    { id: 'sec_1', name: 'Section A', classId: 'cls_1', room: 'Room 101', teacherId: 'emp_6', capacity: 30 },
    { id: 'sec_2', name: 'Section B', classId: 'cls_1', room: 'Room 102', teacherId: 'emp_2', capacity: 30 },
    { id: 'sec_3', name: 'Section A', classId: 'cls_2', room: 'Room 104', teacherId: 'emp_3', capacity: 30 },
    { id: 'sec_4', name: 'Section A', classId: 'cls_3', room: 'Room 201', teacherId: 'emp_1', capacity: 35 },
    { id: 'sec_5', name: 'Section B', classId: 'cls_3', room: 'Room 202', teacherId: 'emp_4', capacity: 35 },
    { id: 'sec_6', name: 'Section A', classId: 'cls_4', room: 'Room 204', teacherId: 'emp_5', capacity: 35 },
    { id: 'sec_7', name: 'Morning Batch', classId: 'cls_5', room: 'Lab 01', teacherId: 'emp_1', capacity: 25 },
  ];

  const subjects = [
    { id: 'sub_1', code: 'MTH-11', name: 'Mathematics', classId: 'cls_3', courseId: 'crs_1', teacherId: 'emp_2', maxMarks: 100 },
    { id: 'sub_2', code: 'CSC-11', name: 'Computer Science', classId: 'cls_3', courseId: 'crs_1', teacherId: 'emp_1', maxMarks: 100 },
    { id: 'sub_3', code: 'PHY-11', name: 'Physics', classId: 'cls_3', courseId: 'crs_1', teacherId: 'emp_3', maxMarks: 100 },
    { id: 'sub_4', code: 'BIO-11', name: 'Biology', classId: 'cls_3', courseId: 'crs_2', teacherId: 'emp_4', maxMarks: 100 },
    { id: 'sub_5', code: 'CHM-12', name: 'Chemistry', classId: 'cls_4', courseId: 'crs_3', teacherId: 'emp_5', maxMarks: 100 },
    { id: 'sub_6', code: 'ENG-10', name: 'English Literature & Comp.', classId: 'cls_2', courseId: 'crs_4', teacherId: 'emp_6', maxMarks: 100 },
    { id: 'sub_7', code: 'ACC-12', name: 'Principles of Accounting', classId: 'cls_4', courseId: 'crs_5', teacherId: 'emp_7', maxMarks: 100 },
    { id: 'sub_8', code: 'WEB-01', name: 'Frontend Web Engineering', classId: 'cls_5', courseId: 'crs_6', teacherId: 'emp_1', maxMarks: 100 },
  ];

  const studentCategories = [
    { id: 'cat_1', name: 'Regular', discount: 0, description: 'Standard enrolled day-scholar students.' },
    { id: 'cat_2', name: 'Merit Scholarship', discount: 50, description: 'Awarded to students scoring 85% or above in prior exams.' },
    { id: 'cat_3', name: 'Sibling Concession', discount: 15, description: 'Discount for families with two or more enrolled siblings.' },
    { id: 'cat_4', name: 'Financial Aid', discount: 40, description: 'Need-based tuition assistance approved by the committee.' },
    { id: 'cat_5', name: 'Transfer Student', discount: 0, description: 'Students migrated from accredited partner institutions.' },
  ];

  const feeStructures = [
    { id: 'fee_1', name: 'Secondary Matric Plan', classId: 'cls_1', courseId: 'crs_4', tuitionFee: 7500, labFee: 1000, admissionFee: 5000, monthlyFee: 8500, frequency: 'Monthly', status: 'Active' },
    { id: 'fee_2', name: 'Grade 10 Board Plan', classId: 'cls_2', courseId: 'crs_4', tuitionFee: 8000, labFee: 1000, admissionFee: 5000, monthlyFee: 9000, frequency: 'Monthly', status: 'Active' },
    { id: 'fee_3', name: 'ICS Intermediate Plan', classId: 'cls_3', courseId: 'crs_1', tuitionFee: 10500, labFee: 1500, admissionFee: 8000, monthlyFee: 12000, frequency: 'Monthly', status: 'Active' },
    { id: 'fee_4', name: 'F.Sc Science Plan', classId: 'cls_3', courseId: 'crs_2', tuitionFee: 11000, labFee: 2000, admissionFee: 8000, monthlyFee: 13000, frequency: 'Monthly', status: 'Active' },
    { id: 'fee_5', name: 'I.Com Commerce Plan', classId: 'cls_4', courseId: 'crs_5', tuitionFee: 9500, labFee: 500, admissionFee: 7000, monthlyFee: 10000, frequency: 'Monthly', status: 'Active' },
    { id: 'fee_6', name: 'Diploma in IT Plan', classId: 'cls_5', courseId: 'crs_6', tuitionFee: 12000, labFee: 2500, admissionFee: 6000, monthlyFee: 14500, frequency: 'Monthly', status: 'Active' },
  ];

  const students = [
    { id: 'stu_1', studentId: `VIS-${year}-001`, fullName: 'Hamza Tariq', dob: `${year - 17}-04-14`, gender: 'Male', email: 'hamza.tariq@student-demo.edu', contact: '+92 300 5120011', address: 'House 14, Block C, Model Town, Lahore', guardianName: 'Tariq Mehmood', guardianContact: '+92 300 5120000', relationship: 'Father', classId: 'cls_3', courseId: 'crs_1', sectionId: 'sec_4', categoryId: 'cat_2', admissionDate: monthDate(5, 8), status: 'Active', feeStructureId: 'fee_3', monthlyFee: 12000, feeStatus: 'Paid' },
    { id: 'stu_2', studentId: `VIS-${year}-002`, fullName: 'Ayesha Siddiqa', dob: `${year - 17}-09-22`, gender: 'Female', email: 'ayesha.s@student-demo.edu', contact: '+92 321 6712340', address: 'Street 7, Johar Town, Lahore', guardianName: 'Muhammad Arif', guardianContact: '+92 321 6712301', relationship: 'Father', classId: 'cls_3', courseId: 'crs_2', sectionId: 'sec_5', categoryId: 'cat_1', admissionDate: monthDate(5, 11), status: 'Active', feeStructureId: 'fee_4', monthlyFee: 13000, feeStatus: 'Paid' },
    { id: 'stu_3', studentId: `VIS-${year}-003`, fullName: 'Bilal Ahmed Khan', dob: `${year - 18}-02-05`, gender: 'Male', email: 'bilal.khan@student-demo.edu', contact: '+92 333 8845120', address: 'Flat 3B, Gulberg III, Lahore', guardianName: 'Shafiq Ahmed Khan', guardianContact: '+92 333 8845100', relationship: 'Father', classId: 'cls_4', courseId: 'crs_3', sectionId: 'sec_6', categoryId: 'cat_1', admissionDate: monthDate(4, 15), status: 'Active', feeStructureId: 'fee_4', monthlyFee: 13000, feeStatus: 'Pending' },
    { id: 'stu_4', studentId: `VIS-${year}-004`, fullName: 'Fatima Noor', dob: `${year - 16}-11-18`, gender: 'Female', email: 'fatima.noor@student-demo.edu', contact: '+92 301 9920145', address: 'House 88, Sector F, Wapda Town, Lahore', guardianName: 'Rubina Yasmin', guardianContact: '+92 301 9920110', relationship: 'Mother', classId: 'cls_2', courseId: 'crs_4', sectionId: 'sec_3', categoryId: 'cat_3', admissionDate: monthDate(4, 19), status: 'Active', feeStructureId: 'fee_2', monthlyFee: 9000, feeStatus: 'Paid' },
    { id: 'stu_5', studentId: `VIS-${year}-005`, fullName: 'Saad Ullah Malik', dob: `${year - 19}-06-30`, gender: 'Male', email: 'saad.malik@student-demo.edu', contact: '+92 345 2109844', address: 'House 21, Faisal Town, Lahore', guardianName: 'Aslam Pervaiz Malik', guardianContact: '+92 345 2109800', relationship: 'Father', classId: 'cls_5', courseId: 'crs_6', sectionId: 'sec_7', categoryId: 'cat_1', admissionDate: monthDate(4, 24), status: 'Active', feeStructureId: 'fee_6', monthlyFee: 14500, feeStatus: 'Paid' },
    { id: 'stu_6', studentId: `VIS-${year}-006`, fullName: 'Zara Javed', dob: `${year - 17}-01-11`, gender: 'Female', email: 'zara.javed@student-demo.edu', contact: '+92 312 7734190', address: 'Lane 4, Garden Town, Lahore', guardianName: 'Javed Iqbal', guardianContact: '+92 312 7734101', relationship: 'Father', classId: 'cls_3', courseId: 'crs_1', sectionId: 'sec_4', categoryId: 'cat_1', admissionDate: monthDate(3, 6), status: 'Active', feeStructureId: 'fee_3', monthlyFee: 12000, feeStatus: 'Overdue' },
    { id: 'stu_7', studentId: `VIS-${year}-007`, fullName: 'Usama Raza', dob: `${year - 15}-08-27`, gender: 'Male', email: 'usama.raza@student-demo.edu', contact: '+92 302 4418290', address: 'House 5, Iqbal Town, Lahore', guardianName: 'Ghulam Raza', guardianContact: '+92 302 4418211', relationship: 'Father', classId: 'cls_1', courseId: 'crs_4', sectionId: 'sec_1', categoryId: 'cat_4', admissionDate: monthDate(3, 14), status: 'Active', feeStructureId: 'fee_1', monthlyFee: 8500, feeStatus: 'Paid' },
    { id: 'stu_8', studentId: `VIS-${year}-008`, fullName: 'Maryam Nawazish', dob: `${year - 18}-03-19`, gender: 'Female', email: 'maryam.n@student-demo.edu', contact: '+92 322 5091823', address: 'House 32, DHA Phase 4, Lahore', guardianName: 'Nawazish Ali', guardianContact: '+92 322 5091800', relationship: 'Father', classId: 'cls_4', courseId: 'crs_5', sectionId: 'sec_6', categoryId: 'cat_2', admissionDate: monthDate(3, 21), status: 'Active', feeStructureId: 'fee_5', monthlyFee: 10000, feeStatus: 'Paid' },
    { id: 'stu_9', studentId: `VIS-${year}-009`, fullName: 'Zain Abbas', dob: `${year - 16}-12-03`, gender: 'Male', email: 'zain.abbas@student-demo.edu', contact: '+92 300 6629184', address: 'House 19, Sabzazar, Lahore', guardianName: 'Mazhar Abbas', guardianContact: '+92 300 6629100', relationship: 'Father', classId: 'cls_2', courseId: 'crs_4', sectionId: 'sec_3', categoryId: 'cat_1', admissionDate: monthDate(2, 4), status: 'Active', feeStructureId: 'fee_2', monthlyFee: 9000, feeStatus: 'Pending' },
    { id: 'stu_10', studentId: `VIS-${year}-010`, fullName: 'Hira Mansoor', dob: `${year - 19}-07-15`, gender: 'Female', email: 'hira.mansoor@student-demo.edu', contact: '+92 334 1182930', address: 'House 61, Bahria Town, Lahore', guardianName: 'Mansoor Ahmed', guardianContact: '+92 334 1182901', relationship: 'Father', classId: 'cls_5', courseId: 'crs_6', sectionId: 'sec_7', categoryId: 'cat_5', admissionDate: monthDate(2, 9), status: 'Active', feeStructureId: 'fee_6', monthlyFee: 14500, feeStatus: 'Paid' },
    { id: 'stu_11', studentId: `VIS-${year}-011`, fullName: 'Daniyal Hussain', dob: `${year - 17}-05-28`, gender: 'Male', email: 'daniyal.h@student-demo.edu', contact: '+92 315 8903412', address: 'Street 12, Township, Lahore', guardianName: 'Altaf Hussain', guardianContact: '+92 315 8903400', relationship: 'Father', classId: 'cls_3', courseId: 'crs_1', sectionId: 'sec_4', categoryId: 'cat_1', admissionDate: monthDate(2, 18), status: 'Active', feeStructureId: 'fee_3', monthlyFee: 12000, feeStatus: 'Paid' },
    { id: 'stu_12', studentId: `VIS-${year}-012`, fullName: 'Laiba Shafqat', dob: `${year - 15}-10-09`, gender: 'Female', email: 'laiba.s@student-demo.edu', contact: '+92 304 7129034', address: 'House 9, Muslim Town, Lahore', guardianName: 'Shafqat Ali', guardianContact: '+92 304 7129000', relationship: 'Father', classId: 'cls_1', courseId: 'crs_4', sectionId: 'sec_2', categoryId: 'cat_3', admissionDate: monthDate(1, 5), status: 'Active', feeStructureId: 'fee_1', monthlyFee: 8500, feeStatus: 'Paid' },
    { id: 'stu_13', studentId: `VIS-${year}-013`, fullName: 'Omar Farooq Gill', dob: `${year - 18}-01-24`, gender: 'Male', email: 'omar.gill@student-demo.edu', contact: '+92 321 3098412', address: 'House 44, Shadman, Lahore', guardianName: 'Farooq Gill', guardianContact: '+92 321 3098400', relationship: 'Father', classId: 'cls_4', courseId: 'crs_3', sectionId: 'sec_6', categoryId: 'cat_1', admissionDate: monthDate(1, 12), status: 'Active', feeStructureId: 'fee_4', monthlyFee: 13000, feeStatus: 'Overdue' },
    { id: 'stu_14', studentId: `VIS-${year}-014`, fullName: 'Amina Khalid', dob: `${year - 17}-07-02`, gender: 'Female', email: 'amina.k@student-demo.edu', contact: '+92 333 4491028', address: 'House 77, Valencia Town, Lahore', guardianName: 'Khalid Mehmood', guardianContact: '+92 333 4491000', relationship: 'Father', classId: 'cls_3', courseId: 'crs_2', sectionId: 'sec_5', categoryId: 'cat_2', admissionDate: monthDate(1, 16), status: 'Active', feeStructureId: 'fee_4', monthlyFee: 13000, feeStatus: 'Paid' },
    { id: 'stu_15', studentId: `VIS-${year}-015`, fullName: 'Taha Zubair', dob: `${year - 20}-03-10`, gender: 'Male', email: 'taha.z@student-demo.edu', contact: '+92 300 7812399', address: 'House 3, Askari V, Lahore', guardianName: 'Zubair Anwar', guardianContact: '+92 300 7812300', relationship: 'Father', classId: 'cls_5', courseId: 'crs_6', sectionId: 'sec_7', categoryId: 'cat_1', admissionDate: monthDate(1, 22), status: 'Graduated', feeStructureId: 'fee_6', monthlyFee: 14500, feeStatus: 'Paid' },
    { id: 'stu_16', studentId: `VIS-${year}-016`, fullName: 'Iqra Batool', dob: `${year - 16}-06-17`, gender: 'Female', email: 'iqra.b@student-demo.edu', contact: '+92 306 5519082', address: 'House 28, Samanabad, Lahore', guardianName: 'Sajid Hussain', guardianContact: '+92 306 5519000', relationship: 'Uncle', classId: 'cls_2', courseId: 'crs_4', sectionId: 'sec_3', categoryId: 'cat_4', admissionDate: monthDate(0, 3), status: 'Active', feeStructureId: 'fee_2', monthlyFee: 9000, feeStatus: 'Pending' },
    { id: 'stu_17', studentId: `VIS-${year}-017`, fullName: 'Muneeb Ur Rehman', dob: `${year - 17}-09-08`, gender: 'Male', email: 'muneeb.r@student-demo.edu', contact: '+92 345 6781239', address: 'House 52, Cavalry Ground, Lahore', guardianName: 'Abdur Rehman', guardianContact: '+92 345 6781200', relationship: 'Father', classId: 'cls_3', courseId: 'crs_1', sectionId: 'sec_4', categoryId: 'cat_1', admissionDate: monthDate(0, 6), status: 'Active', feeStructureId: 'fee_3', monthlyFee: 12000, feeStatus: 'Paid' },
    { id: 'stu_18', studentId: `VIS-${year}-018`, fullName: 'Sadia Parveen', dob: `${year - 18}-11-30`, gender: 'Female', email: 'sadia.p@student-demo.edu', contact: '+92 313 9021847', address: 'House 16, Cantt, Lahore', guardianName: 'Parveen Akhtar', guardianContact: '+92 313 9021800', relationship: 'Mother', classId: 'cls_4', courseId: 'crs_5', sectionId: 'sec_6', categoryId: 'cat_1', admissionDate: monthDate(0, 9), status: 'Inactive', feeStructureId: 'fee_5', monthlyFee: 10000, feeStatus: 'Pending' },
    { id: 'stu_19', studentId: `VIS-${year}-019`, fullName: 'Abdullah Naveed', dob: `${year - 15}-02-19`, gender: 'Male', email: 'abdullah.n@student-demo.edu', contact: '+92 301 2349876', address: 'House 11, Lake City, Lahore', guardianName: 'Naveed Asghar', guardianContact: '+92 301 2349800', relationship: 'Father', classId: 'cls_1', courseId: 'crs_4', sectionId: 'sec_1', categoryId: 'cat_1', admissionDate: monthDate(0, 12), status: 'Active', feeStructureId: 'fee_1', monthlyFee: 8500, feeStatus: 'Paid' },
    { id: 'stu_20', studentId: `VIS-${year}-020`, fullName: 'Eman Fatima', dob: `${year - 17}-08-12`, gender: 'Female', email: 'eman.f@student-demo.edu', contact: '+92 323 8765412', address: 'House 39, Canal View, Lahore', guardianName: 'Kamran Latif', guardianContact: '+92 323 8765400', relationship: 'Father', classId: 'cls_3', courseId: 'crs_2', sectionId: 'sec_5', categoryId: 'cat_5', admissionDate: offsetDateISO(-2), status: 'Pending', feeStructureId: 'fee_4', monthlyFee: 13000, feeStatus: 'Pending' },
  ];

  const admissions = [
    { id: 'adm_1', applicationNo: `APP-${year}-001`, fullName: 'Rayyan Kashif', dob: `${year - 17}-05-11`, gender: 'Male', email: 'rayyan.k@applicant-demo.edu', contact: '+92 300 1122994', guardianName: 'Kashif Mehmood', guardianContact: '+92 300 1122900', relationship: 'Father', classId: 'cls_3', courseId: 'crs_1', sectionId: 'sec_4', previousSchool: 'Beacon Secondary School', appliedDate: offsetDateISO(-5), status: 'Approved', notes: 'Strong mathematics transcript (91%). Ready for enrollment.', convertedStudentId: null },
    { id: 'adm_2', applicationNo: `APP-${year}-002`, fullName: 'Maham Sohail', dob: `${year - 16}-09-03`, gender: 'Female', email: 'maham.s@applicant-demo.edu', contact: '+92 321 4455881', guardianName: 'Sohail Akram', guardianContact: '+92 321 4455800', relationship: 'Father', classId: 'cls_2', courseId: 'crs_4', sectionId: 'sec_3', previousSchool: 'Crescent Model High', appliedDate: offsetDateISO(-3), status: 'Under Review', notes: 'Awaiting migration certificate copy.', convertedStudentId: null },
    { id: 'adm_3', applicationNo: `APP-${year}-003`, fullName: 'Fahad Suleman', dob: `${year - 19}-01-27`, gender: 'Male', email: 'fahad.s@applicant-demo.edu', contact: '+92 333 7766552', guardianName: 'Suleman Butt', guardianContact: '+92 333 7766500', relationship: 'Father', classId: 'cls_5', courseId: 'crs_6', sectionId: 'sec_7', previousSchool: 'City College Lahore', appliedDate: offsetDateISO(-2), status: 'New', notes: 'Interested in morning web engineering diploma.', convertedStudentId: null },
    { id: 'adm_4', applicationNo: `APP-${year}-004`, fullName: 'Khadija Tanveer', dob: `${year - 17}-12-14`, gender: 'Female', email: 'khadija.t@applicant-demo.edu', contact: '+92 301 6677883', guardianName: 'Tanveer Ahmed', guardianContact: '+92 301 6677800', relationship: 'Father', classId: 'cls_3', courseId: 'crs_2', sectionId: 'sec_5', previousSchool: 'Allied Grammar School', appliedDate: offsetDateISO(-1), status: 'Approved', notes: 'Interview cleared; eligible for merit scholarship review.', convertedStudentId: null },
    { id: 'adm_5', applicationNo: `APP-${year}-005`, fullName: 'Ahsan Waqar', dob: `${year - 18}-07-20`, gender: 'Male', email: 'ahsan.w@applicant-demo.edu', contact: '+92 345 9900112', guardianName: 'Waqar Younis', guardianContact: '+92 345 9900100', relationship: 'Father', classId: 'cls_4', courseId: 'crs_3', sectionId: 'sec_6', previousSchool: 'Apex Public School', appliedDate: offsetDateISO(-8), status: 'Rejected', notes: 'Minimum entry requirement not met for current session.', convertedStudentId: null },
  ];

  const inquiries = [
    { id: 'inq_1', name: 'Noman Iftikhar', contact: '+92 300 3344551', email: 'noman.i@example-demo.com', courseId: 'crs_6', source: 'Walk-in', date: offsetDateISO(-1), followUpDate: offsetDateISO(2), status: 'Follow-up', notes: 'Asked about Diploma in IT lab timings and installment plan.' },
    { id: 'inq_2', name: 'Saira Bano (Parent)', contact: '+92 322 7788990', email: 'saira.parent@example-demo.com', courseId: 'crs_1', source: 'Phone Call', date: offsetDateISO(-2), followUpDate: offsetDateISO(1), status: 'Contacted', notes: 'Inquired for twin daughters joining First Year ICS.' },
    { id: 'inq_3', name: 'Haris Majeed', contact: '+92 331 5566443', email: 'haris.m@example-demo.com', courseId: 'crs_2', source: 'Website Form', date: today, followUpDate: offsetDateISO(3), status: 'New', notes: 'Requested Pre-Medical syllabus and fee schedule.' },
    { id: 'inq_4', name: 'Waleed Afzal', contact: '+92 314 2233445', email: 'waleed.a@example-demo.com', courseId: 'crs_5', source: 'Referral', date: offsetDateISO(-6), followUpDate: offsetDateISO(-1), status: 'Converted', notes: 'Referred by alumni; submitted inquiry and scheduled visit.' },
  ];

  // Generate 7 days of deterministic student attendance
  const studentAttendance = [];
  const activeStudents = students.filter((s) => s.status === 'Active');
  for (let d = 6; d >= 0; d--) {
    const dt = offsetDateISO(-d);
    activeStudents.forEach((stu, idx) => {
      const seed = (idx * 7 + d * 13) % 20;
      let status = 'Present';
      if (seed === 1) status = 'Absent';
      else if (seed === 2) status = 'Late';
      else if (seed === 19) status = 'Leave';
      else if (d === 0 && seed === 3) status = 'Present';
      studentAttendance.push({
        id: `att_${dt}_${stu.id}`,
        date: dt,
        studentId: stu.id,
        classId: stu.classId,
        sectionId: stu.sectionId,
        status,
        remark: status === 'Leave' ? 'Approved application' : status === 'Late' ? 'Arrived 10m late' : '',
      });
    });
  }

  // Generate 5 days of staff attendance
  const staffAttendance = [];
  for (let d = 4; d >= 0; d--) {
    const dt = offsetDateISO(-d);
    employees.forEach((emp, idx) => {
      let status = emp.status === 'On Leave' ? 'Leave' : 'Present';
      if (status === 'Present' && (idx + d) % 11 === 0 && d > 0) status = 'Late';
      if (status === 'Present' && (idx + d * 3) % 17 === 0 && d > 0) status = 'Absent';
      staffAttendance.push({
        id: `satt_${dt}_${emp.id}`,
        date: dt,
        employeeId: emp.id,
        status,
        remark: status === 'Leave' ? 'Scheduled leave' : '',
      });
    });
  }

  const currMonth = monthLabel(0);
  const prevMonth = monthLabel(1);
  const prevMonth2 = monthLabel(2);

  const payments = [
    { id: 'pay_1', receiptNo: `RCP-${year}-1001`, studentId: 'stu_1', amount: 12000, date: monthDate(0, 2), period: currMonth, method: 'Bank Transfer', reference: 'BT-88210', note: 'Sample monthly tuition payment' },
    { id: 'pay_2', receiptNo: `RCP-${year}-1002`, studentId: 'stu_2', amount: 13000, date: monthDate(0, 3), period: currMonth, method: 'Cash', reference: 'CSH-104', note: 'Paid at accounts counter' },
    { id: 'pay_3', receiptNo: `RCP-${year}-1003`, studentId: 'stu_4', amount: 9000, date: monthDate(0, 4), period: currMonth, method: 'Online Banking', reference: 'ONL-44120', note: 'Tuition + lab fee' },
    { id: 'pay_4', receiptNo: `RCP-${year}-1004`, studentId: 'stu_5', amount: 14500, date: monthDate(0, 5), period: currMonth, method: 'Bank Transfer', reference: 'BT-88390', note: 'Diploma monthly installment' },
    { id: 'pay_5', receiptNo: `RCP-${year}-1005`, studentId: 'stu_7', amount: 8500, date: monthDate(0, 6), period: currMonth, method: 'Cash', reference: 'CSH-119', note: 'Standard fee' },
    { id: 'pay_6', receiptNo: `RCP-${year}-1006`, studentId: 'stu_8', amount: 10000, date: monthDate(0, 7), period: currMonth, method: 'Card', reference: 'CRD-5521', note: 'POS demo receipt' },
    { id: 'pay_7', receiptNo: `RCP-${year}-1007`, studentId: 'stu_10', amount: 14500, date: monthDate(0, 8), period: currMonth, method: 'Online Banking', reference: 'ONL-44891', note: 'Monthly fee' },
    { id: 'pay_8', receiptNo: `RCP-${year}-1008`, studentId: 'stu_11', amount: 12000, date: monthDate(0, 9), period: currMonth, method: 'Cash', reference: 'CSH-132', note: 'Monthly fee' },
    { id: 'pay_9', receiptNo: `RCP-${year}-1009`, studentId: 'stu_12', amount: 8500, date: monthDate(0, 10), period: currMonth, method: 'Bank Transfer', reference: 'BT-88912', note: 'Monthly fee' },
    { id: 'pay_10', receiptNo: `RCP-${year}-1010`, studentId: 'stu_14', amount: 13000, date: monthDate(0, 11), period: currMonth, method: 'Online Banking', reference: 'ONL-45102', note: 'Monthly fee' },
    { id: 'pay_11', receiptNo: `RCP-${year}-1011`, studentId: 'stu_17', amount: 12000, date: offsetDateISO(-3), period: currMonth, method: 'Cash', reference: 'CSH-148', note: 'Initial tuition' },
    { id: 'pay_12', receiptNo: `RCP-${year}-1012`, studentId: 'stu_19', amount: 8500, date: offsetDateISO(-1), period: currMonth, method: 'Bank Transfer', reference: 'BT-89104', note: 'Initial tuition' },
    // Prior months for history & analytics
    { id: 'pay_13', receiptNo: `RCP-${year}-0941`, studentId: 'stu_1', amount: 12000, date: monthDate(1, 6), period: prevMonth, method: 'Bank Transfer', reference: 'BT-77102', note: 'Previous month tuition' },
    { id: 'pay_14', receiptNo: `RCP-${year}-0942`, studentId: 'stu_2', amount: 13000, date: monthDate(1, 7), period: prevMonth, method: 'Cash', reference: 'CSH-082', note: 'Previous month tuition' },
    { id: 'pay_15', receiptNo: `RCP-${year}-0943`, studentId: 'stu_3', amount: 13000, date: monthDate(1, 8), period: prevMonth, method: 'Cheque', reference: 'CHQ-2019', note: 'Previous month tuition' },
    { id: 'pay_16', receiptNo: `RCP-${year}-0944`, studentId: 'stu_5', amount: 14500, date: monthDate(1, 10), period: prevMonth, method: 'Bank Transfer', reference: 'BT-77451', note: 'Previous month tuition' },
    { id: 'pay_17', receiptNo: `RCP-${year}-0945`, studentId: 'stu_8', amount: 10000, date: monthDate(1, 11), period: prevMonth, method: 'Online Banking', reference: 'ONL-33210', note: 'Previous month tuition' },
    { id: 'pay_18', receiptNo: `RCP-${year}-0946`, studentId: 'stu_11', amount: 12000, date: monthDate(1, 12), period: prevMonth, method: 'Cash', reference: 'CSH-095', note: 'Previous month tuition' },
    { id: 'pay_19', receiptNo: `RCP-${year}-0947`, studentId: 'stu_14', amount: 13000, date: monthDate(1, 15), period: prevMonth, method: 'Bank Transfer', reference: 'BT-77890', note: 'Previous month tuition' },
    { id: 'pay_20', receiptNo: `RCP-${year}-0881`, studentId: 'stu_1', amount: 12000, date: monthDate(2, 5), period: prevMonth2, method: 'Bank Transfer', reference: 'BT-66102', note: 'Tuition' },
    { id: 'pay_21', receiptNo: `RCP-${year}-0882`, studentId: 'stu_2', amount: 13000, date: monthDate(2, 8), period: prevMonth2, method: 'Cash', reference: 'CSH-044', note: 'Tuition' },
    { id: 'pay_22', receiptNo: `RCP-${year}-0883`, studentId: 'stu_6', amount: 12000, date: monthDate(2, 12), period: prevMonth2, method: 'Cash', reference: 'CSH-051', note: 'Tuition' },
    { id: 'pay_23', receiptNo: `RCP-${year}-0884`, studentId: 'stu_10', amount: 14500, date: monthDate(2, 14), period: prevMonth2, method: 'Online Banking', reference: 'ONL-21903', note: 'Tuition' },
  ];

  const examinations = [
    { id: 'exm_1', title: 'Mid-Term Computer Science', term: 'Mid-Term', classId: 'cls_3', courseId: 'crs_1', subjectId: 'sub_2', date: offsetDateISO(-12), time: '09:00', maxMarks: 100, passingMarks: 40, room: 'Hall A', status: 'Completed' },
    { id: 'exm_2', title: 'Mid-Term Mathematics', term: 'Mid-Term', classId: 'cls_3', courseId: 'crs_1', subjectId: 'sub_1', date: offsetDateISO(-10), time: '09:00', maxMarks: 100, passingMarks: 40, room: 'Hall A', status: 'Completed' },
    { id: 'exm_3', title: 'Mid-Term Physics', term: 'Mid-Term', classId: 'cls_3', courseId: 'crs_1', subjectId: 'sub_3', date: offsetDateISO(-8), time: '11:30', maxMarks: 100, passingMarks: 40, room: 'Room 201', status: 'Completed' },
    { id: 'exm_4', title: 'Mid-Term Biology', term: 'Mid-Term', classId: 'cls_3', courseId: 'crs_2', subjectId: 'sub_4', date: offsetDateISO(-9), time: '09:00', maxMarks: 100, passingMarks: 40, room: 'Room 202', status: 'Completed' },
    { id: 'exm_5', title: 'Practical Web Engineering', term: 'Mid-Term', classId: 'cls_5', courseId: 'crs_6', subjectId: 'sub_8', date: offsetDateISO(5), time: '10:00', maxMarks: 100, passingMarks: 50, room: 'Lab 01', status: 'Scheduled' },
    { id: 'exm_6', title: 'Pre-Board Chemistry', term: 'Final Term', classId: 'cls_4', courseId: 'crs_3', subjectId: 'sub_5', date: offsetDateISO(11), time: '09:30', maxMarks: 100, passingMarks: 40, room: 'Hall B', status: 'Scheduled' },
  ];

  const results = [
    { id: 'res_1', examId: 'exm_1', studentId: 'stu_1', obtainedMarks: 92, remarks: 'Outstanding problem-solving' },
    { id: 'res_2', examId: 'exm_1', studentId: 'stu_6', obtainedMarks: 78, remarks: 'Consistent effort' },
    { id: 'res_3', examId: 'exm_1', studentId: 'stu_11', obtainedMarks: 85, remarks: 'Strong practical grasp' },
    { id: 'res_4', examId: 'exm_1', studentId: 'stu_17', obtainedMarks: 81, remarks: 'Good analytical work' },
    { id: 'res_5', examId: 'exm_2', studentId: 'stu_1', obtainedMarks: 88, remarks: 'Very good accuracy' },
    { id: 'res_6', examId: 'exm_2', studentId: 'stu_6', obtainedMarks: 69, remarks: 'Review calculus exercises' },
    { id: 'res_7', examId: 'exm_2', studentId: 'stu_11', obtainedMarks: 74, remarks: 'Solid progress' },
    { id: 'res_8', examId: 'exm_2', studentId: 'stu_17', obtainedMarks: 79, remarks: 'Good' },
    { id: 'res_9', examId: 'exm_3', studentId: 'stu_1', obtainedMarks: 90, remarks: 'Excellent conceptual clarity' },
    { id: 'res_10', examId: 'exm_3', studentId: 'stu_6', obtainedMarks: 72, remarks: 'Good' },
    { id: 'res_11', examId: 'exm_3', studentId: 'stu_11', obtainedMarks: 83, remarks: 'Strong lab report' },
    { id: 'res_12', examId: 'exm_3', studentId: 'stu_17', obtainedMarks: 76, remarks: 'Good' },
    { id: 'res_13', examId: 'exm_4', studentId: 'stu_2', obtainedMarks: 94, remarks: 'Top scorer in section' },
    { id: 'res_14', examId: 'exm_4', studentId: 'stu_14', obtainedMarks: 87, remarks: 'Excellent diagrams' },
    { id: 'res_15', examId: 'exm_4', studentId: 'stu_20', obtainedMarks: 79, remarks: 'Promising start' },
  ];

  const timetable = [
    { id: 'tt_1', day: 'Monday', timeSlot: '08:30 - 09:30', classId: 'cls_3', sectionId: 'sec_4', subjectId: 'sub_2', teacherId: 'emp_1', room: 'Room 201' },
    { id: 'tt_2', day: 'Monday', timeSlot: '09:40 - 10:40', classId: 'cls_3', sectionId: 'sec_4', subjectId: 'sub_1', teacherId: 'emp_2', room: 'Room 201' },
    { id: 'tt_3', day: 'Monday', timeSlot: '11:00 - 12:00', classId: 'cls_3', sectionId: 'sec_4', subjectId: 'sub_3', teacherId: 'emp_3', room: 'Physics Lab' },
    { id: 'tt_4', day: 'Tuesday', timeSlot: '08:30 - 09:30', classId: 'cls_3', sectionId: 'sec_4', subjectId: 'sub_1', teacherId: 'emp_2', room: 'Room 201' },
    { id: 'tt_5', day: 'Tuesday', timeSlot: '09:40 - 10:40', classId: 'cls_3', sectionId: 'sec_4', subjectId: 'sub_2', teacherId: 'emp_1', room: 'Lab 01' },
    { id: 'tt_6', day: 'Wednesday', timeSlot: '08:30 - 09:30', classId: 'cls_3', sectionId: 'sec_4', subjectId: 'sub_3', teacherId: 'emp_3', room: 'Room 201' },
    { id: 'tt_7', day: 'Wednesday', timeSlot: '11:00 - 12:00', classId: 'cls_3', sectionId: 'sec_4', subjectId: 'sub_2', teacherId: 'emp_1', room: 'Lab 01' },
    { id: 'tt_8', day: 'Thursday', timeSlot: '09:40 - 10:40', classId: 'cls_3', sectionId: 'sec_4', subjectId: 'sub_1', teacherId: 'emp_2', room: 'Room 201' },
    { id: 'tt_9', day: 'Friday', timeSlot: '08:30 - 09:30', classId: 'cls_3', sectionId: 'sec_4', subjectId: 'sub_3', teacherId: 'emp_3', room: 'Room 201' },
    { id: 'tt_10', day: 'Monday', timeSlot: '08:30 - 09:30', classId: 'cls_3', sectionId: 'sec_5', subjectId: 'sub_4', teacherId: 'emp_4', room: 'Room 202' },
    { id: 'tt_11', day: 'Tuesday', timeSlot: '11:00 - 12:00', classId: 'cls_5', sectionId: 'sec_7', subjectId: 'sub_8', teacherId: 'emp_1', room: 'Lab 01' },
    { id: 'tt_12', day: 'Thursday', timeSlot: '11:00 - 12:00', classId: 'cls_5', sectionId: 'sec_7', subjectId: 'sub_8', teacherId: 'emp_1', room: 'Lab 01' },
  ];

  const events = [
    { id: 'evt_1', title: 'Monthly Faculty Coordination Meeting', date: offsetDateISO(1), time: '14:00', category: 'Meeting', location: 'Conference Room', description: 'Review mid-term results and attendance follow-ups.' },
    { id: 'evt_2', title: 'Parent-Teacher Progress Conference', date: offsetDateISO(3), time: '10:00', category: 'Event', location: 'Main Auditorium', description: 'Individual academic progress briefings for Intermediate sections.' },
    { id: 'evt_3', title: 'Practical Web Engineering Exam', date: offsetDateISO(5), time: '10:00', category: 'Exam', location: 'Lab 01', description: 'Hands-on assessment for Diploma Batch.' },
    { id: 'evt_4', title: 'Monthly Fee Submission Deadline', date: offsetDateISO(7), time: '16:00', category: 'Deadline', location: 'Accounts Office', description: 'Final date for current-month tuition without late surcharge.' },
    { id: 'evt_5', title: 'Annual Science & Innovation Showcase', date: offsetDateISO(14), time: '09:30', category: 'Event', location: 'Campus Courtyard', description: 'Student physics, biology, and software project exhibition.' },
  ];

  const books = [
    { id: 'bk_1', isbn: '978-0-13-468599-1', title: 'Introduction to Modern Computing', author: 'J. Glenn Brookshear', category: 'Computer Science', shelf: 'CS-A1', totalCopies: 6, availableCopies: 4 },
    { id: 'bk_2', isbn: '978-0-32-198238-4', title: 'University Physics Vol. 1', author: 'Hugh D. Young', category: 'Physics', shelf: 'PH-B2', totalCopies: 5, availableCopies: 4 },
    { id: 'bk_3', isbn: '978-1-28-574155-0', title: 'Calculus: Early Transcendentals', author: 'James Stewart', category: 'Mathematics', shelf: 'MT-A3', totalCopies: 8, availableCopies: 7 },
    { id: 'bk_4', isbn: '978-0-13-518874-3', title: 'Campbell Biology Essentials', author: 'Lisa A. Urry', category: 'Biology', shelf: 'BI-C1', totalCopies: 4, availableCopies: 3 },
    { id: 'bk_5', isbn: '978-1-49-195202-3', title: 'Web Design & Standards Guide', author: 'Jennifer Niederst', category: 'Computer Science', shelf: 'CS-B4', totalCopies: 5, availableCopies: 5 },
    { id: 'bk_6', isbn: '978-0-19-880147-4', title: 'Oxford Guide to Academic Writing', author: 'John Seely', category: 'Literature', shelf: 'EN-D1', totalCopies: 7, availableCopies: 6 },
    { id: 'bk_7', isbn: '978-1-11-949163-7', title: 'Financial & Managerial Accounting', author: 'Jerry J. Weygandt', category: 'Commerce', shelf: 'CM-E2', totalCopies: 4, availableCopies: 4 },
  ];

  const borrowings = [
    { id: 'brw_1', bookId: 'bk_1', borrowerType: 'Student', borrowerId: 'stu_1', issueDate: offsetDateISO(-6), dueDate: offsetDateISO(8), returnDate: null, status: 'Borrowed' },
    { id: 'brw_2', bookId: 'bk_1', borrowerType: 'Student', borrowerId: 'stu_10', issueDate: offsetDateISO(-4), dueDate: offsetDateISO(10), returnDate: null, status: 'Borrowed' },
    { id: 'brw_3', bookId: 'bk_2', borrowerType: 'Student', borrowerId: 'stu_3', issueDate: offsetDateISO(-18), dueDate: offsetDateISO(-4), returnDate: null, status: 'Overdue' },
    { id: 'brw_4', bookId: 'bk_3', borrowerType: 'Employee', borrowerId: 'emp_2', issueDate: offsetDateISO(-10), dueDate: offsetDateISO(14), returnDate: null, status: 'Borrowed' },
    { id: 'brw_5', bookId: 'bk_4', borrowerType: 'Student', borrowerId: 'stu_2', issueDate: offsetDateISO(-5), dueDate: offsetDateISO(9), returnDate: null, status: 'Borrowed' },
    { id: 'brw_6', bookId: 'bk_6', borrowerType: 'Student', borrowerId: 'stu_4', issueDate: offsetDateISO(-12), dueDate: offsetDateISO(-2), returnDate: offsetDateISO(-3), status: 'Returned' },
    { id: 'brw_7', bookId: 'bk_6', borrowerType: 'Student', borrowerId: 'stu_8', issueDate: offsetDateISO(-3), dueDate: offsetDateISO(11), returnDate: null, status: 'Borrowed' },
  ];

  const announcements = [
    { id: 'ann_1', title: 'Parent-Teacher Progress Conference Scheduled', audience: 'All', priority: 'Important', date: offsetDateISO(-1), author: 'Administrator', pinned: true, body: 'All faculty coordinators are requested to finalize mid-term attendance and mark sheets before the upcoming Parent-Teacher Progress Conference in the Main Auditorium.' },
    { id: 'ann_2', title: 'New Diploma in IT Lab Equipment Ready', audience: 'Students', priority: 'Normal', date: offsetDateISO(-3), author: 'IT Support', pinned: false, body: 'Lab 01 workstations have been upgraded for the upcoming Practical Web Engineering assessment. Students may reserve practice hours through the coordinator desk.' },
    { id: 'ann_3', title: 'Reminder: Monthly Tuition Submission Window', audience: 'Parents', priority: 'Urgent', date: offsetDateISO(-4), author: 'Accounts Office', pinned: false, body: 'Please settle pending monthly tuition dues before the upcoming deadline. Sample receipts can be printed directly from the Finance & Fee Collection desk.' },
  ];

  const messages = [
    { id: 'msg_1', senderName: 'Dr. Kamran Siddiqui', senderRole: 'Teacher', recipientName: 'Administrator', recipientRole: 'Administrator', subject: 'ICS Mid-Term Marks Verified', date: hoursAgoISO(5), read: false, body: 'All First Year ICS Computer Science mid-term scripts have been graded and entered into the dashboard. Please review before publishing report cards.' },
    { id: 'msg_2', senderName: 'Faisal Nadeem', senderRole: 'Accountant', recipientName: 'Administrator', recipientRole: 'Administrator', subject: 'Overdue Fee Follow-Up Summary', date: hoursAgoISO(22), read: false, body: 'Two student accounts currently show overdue sample balances. Reminders have been noted internally for review during the upcoming parent conference.' },
    { id: 'msg_3', senderName: 'Nadia Farooq', senderRole: 'Receptionist', recipientName: 'Administrator', recipientRole: 'Administrator', subject: 'Two Approved Applications Pending Conversion', date: hoursAgoISO(46), read: true, body: 'Applications for Rayyan Kashif and Khadija Tanveer have been marked Approved and are ready to be converted into confirmed student records.' },
  ];

  const notifications = [
    { id: 'ntf_1', title: 'New admission application approved', message: 'Khadija Tanveer (First Year) is ready to convert to a student record.', route: 'admissions/applications', time: hoursAgoISO(2), read: false },
    { id: 'ntf_2', title: 'Fee payment recorded', message: 'Abdullah Naveed paid PKR 8,500 via Bank Transfer (sample receipt).', route: 'finance/history', time: hoursAgoISO(6), read: false },
    { id: 'ntf_3', title: 'Overdue library book', message: 'University Physics Vol. 1 borrowed by Bilal Ahmed Khan is past due.', route: 'library', time: hoursAgoISO(18), read: false },
    { id: 'ntf_4', title: 'Mid-term marks entered', message: 'Computer Science and Biology mid-term results are now available.', route: 'exams/results', time: hoursAgoISO(30), read: true },
  ];

  const users = [
    { id: 'usr_1', name: 'Ali Hassan', username: 'superadmin', email: 'superadmin@vision.edu', role: 'Super Administrator', status: 'Active', demoPasswordHint: 'demo1234', lastLogin: hoursAgoISO(1) },
    { id: 'usr_2', name: 'Administrator', username: 'admin', email: 'admin@vision.edu', role: 'Administrator', status: 'Active', demoPasswordHint: 'demo1234', lastLogin: hoursAgoISO(2) },
    { id: 'usr_3', name: 'Nadia Farooq', username: 'reception', email: 'reception@vision.edu', role: 'Receptionist', status: 'Active', demoPasswordHint: 'demo1234', lastLogin: hoursAgoISO(10) },
    { id: 'usr_4', name: 'Dr. Kamran Siddiqui', username: 'teacher', email: 'teacher@vision.edu', role: 'Teacher', status: 'Active', demoPasswordHint: 'demo1234', lastLogin: hoursAgoISO(4) },
    { id: 'usr_5', name: 'Faisal Nadeem', username: 'accountant', email: 'accountant@vision.edu', role: 'Accountant', status: 'Active', demoPasswordHint: 'demo1234', lastLogin: hoursAgoISO(8) },
    { id: 'usr_6', name: 'Zainab Akram', username: 'librarian', email: 'librarian@vision.edu', role: 'Librarian', status: 'Active', demoPasswordHint: 'demo1234', lastLogin: hoursAgoISO(14) },
  ];

  const activityLogs = [
    { id: 'act_1', category: 'Payment', title: 'Fee payment recorded for Abdullah Naveed', detail: 'Receipt RCP-' + year + '-1012 · PKR 8,500', actor: 'Faisal Nadeem', route: 'finance/history', timestamp: hoursAgoISO(1.5) },
    { id: 'act_2', category: 'Admission', title: 'Application approved for Khadija Tanveer', detail: 'Pre-Medical (F.Sc) · First Year (XI)', actor: 'Nadia Farooq', route: 'admissions/applications', timestamp: hoursAgoISO(3) },
    { id: 'act_3', category: 'Attendance', title: 'Daily student attendance recorded', detail: `${activeStudents.length} active students marked for today`, actor: 'Administrator', route: 'attendance/students', timestamp: hoursAgoISO(5) },
    { id: 'act_4', category: 'Exam', title: 'Mid-term Biology marks updated', detail: '3 student results published', actor: 'Sana Fatima Rizvi', route: 'exams/results', timestamp: hoursAgoISO(14) },
    { id: 'act_5', category: 'Announcement', title: 'Published Parent-Teacher Conference notice', detail: 'Audience: All · Priority: Important', actor: 'Administrator', route: 'communication/announcements', timestamp: hoursAgoISO(24) },
    { id: 'act_6', category: 'Student', title: 'New student enrolled: Eman Fatima', detail: `VIS-${year}-020 · First Year (XI)`, actor: 'Administrator', route: 'students/all', timestamp: hoursAgoISO(40) },
  ];

  const settings = {
    instituteName: 'VISION INSTITUTE',
    instituteSubtitle: 'Smart Management System',
    tagline: 'One Powerful Solution for Complete Institute Management.',
    email: 'info@visioninstitute-demo.edu',
    phone: '+92 42 3588 4100',
    address: '42-B Academic Boulevard, Gulberg III, Lahore',
    website: 'www.visioninstitute-demo.edu',
    academicYear: `${year}-${year + 1}`,
    currency: 'PKR',
    currencyPosition: 'prefix',
    defaultPageSize: 8,
    compactDensity: false,
    reducedMotion: false,
    defaultStudentStatus: 'Active',
    gradingScale: [
      { grade: 'A+', min: 90, remark: 'Distinction' },
      { grade: 'A', min: 80, remark: 'Excellent' },
      { grade: 'B', min: 70, remark: 'Very Good' },
      { grade: 'C', min: 60, remark: 'Good' },
      { grade: 'D', min: 50, remark: 'Satisfactory' },
      { grade: 'F', min: 0, remark: 'Needs Improvement' },
    ],
  };

  return {
    version: SCHEMA_VERSION,
    seededAt: new Date().toISOString(),
    students,
    studentCategories,
    admissions,
    inquiries,
    classes,
    courses,
    subjects,
    sections,
    studentAttendance,
    staffAttendance,
    feeStructures,
    payments,
    examinations,
    results,
    employees,
    timetable,
    events,
    books,
    borrowings,
    announcements,
    messages,
    notifications,
    users,
    permissions: createDefaultPermissions(),
    settings,
    activityLogs,
  };
}
