/* ==========================================================================
   Sidebar Navigation Tree, Breadcrumb Metadata & Route Resolution
   ========================================================================== */

export const NAV_ITEMS = [
  {
    section: 'Overview',
    id: 'dashboard',
    module: 'dashboard',
    label: 'Dashboard',
    icon: 'dashboard',
    route: 'dashboard',
  },
  {
    section: 'Core Operations',
    id: 'admissions',
    module: 'admissions',
    label: 'Reception & Admissions',
    icon: 'admissions',
    children: [
      { route: 'admissions/new', label: 'New Admission' },
      { route: 'admissions/applications', label: 'Admission Applications' },
      { route: 'admissions/inquiries', label: 'Inquiry Management' },
    ],
  },
  {
    id: 'students',
    module: 'students',
    label: 'Student Management',
    icon: 'students',
    children: [
      { route: 'students/all', label: 'All Students' },
      { route: 'students/profiles', label: 'Student Profiles' },
      { route: 'students/categories', label: 'Student Categories' },
    ],
  },
  {
    id: 'academics',
    module: 'academics',
    label: 'Academic Management',
    icon: 'academics',
    children: [
      { route: 'academics/classes', label: 'Classes' },
      { route: 'academics/courses', label: 'Courses' },
      { route: 'academics/subjects', label: 'Subjects' },
      { route: 'academics/sections', label: 'Sections' },
    ],
  },
  {
    id: 'attendance',
    module: 'attendance',
    label: 'Attendance Management',
    icon: 'attendance',
    children: [
      { route: 'attendance/students', label: 'Student Attendance' },
      { route: 'attendance/staff', label: 'Staff Attendance' },
      { route: 'attendance/reports', label: 'Attendance Reports' },
    ],
  },
  {
    id: 'finance',
    module: 'finance',
    label: 'Finance & Fee Management',
    icon: 'finance',
    children: [
      { route: 'finance/collection', label: 'Fee Collection' },
      { route: 'finance/structure', label: 'Fee Structure' },
      { route: 'finance/pending', label: 'Pending Fees' },
      { route: 'finance/history', label: 'Payment History' },
    ],
  },
  {
    id: 'exams',
    module: 'exams',
    label: 'Exams & Results',
    icon: 'exams',
    children: [
      { route: 'exams/management', label: 'Examination Management' },
      { route: 'exams/marks', label: 'Marks Entry' },
      { route: 'exams/results', label: 'Results' },
      { route: 'exams/report-cards', label: 'Report Cards' },
    ],
  },
  {
    section: 'Campus & People',
    id: 'employees',
    module: 'employees',
    label: 'Employee Management',
    icon: 'employees',
    children: [
      { route: 'employees/teachers', label: 'Teachers' },
      { route: 'employees/staff', label: 'Staff Members' },
      { route: 'employees/records', label: 'Employee Records' },
    ],
  },
  {
    id: 'timetable',
    module: 'timetable',
    label: 'Timetable & Calendar',
    icon: 'timetable',
    route: 'timetable',
  },
  {
    id: 'library',
    module: 'library',
    label: 'Library Management',
    icon: 'library',
    route: 'library',
  },
  {
    id: 'communication',
    module: 'communication',
    label: 'Communication',
    icon: 'communication',
    children: [
      { route: 'communication/announcements', label: 'Announcements' },
      { route: 'communication/messages', label: 'Messages' },
      { route: 'communication/notifications', label: 'Notifications' },
    ],
  },
  {
    section: 'Administration',
    id: 'reports',
    module: 'reports',
    label: 'Reports & Analytics',
    icon: 'reports',
    route: 'reports',
  },
  {
    id: 'users',
    module: 'users',
    label: 'User & Role Management',
    icon: 'users',
    route: 'users',
  },
  {
    id: 'settings',
    module: 'settings',
    label: 'System Settings',
    icon: 'settings',
    route: 'settings',
  },
];

export function getRouteMeta(route) {
  for (const item of NAV_ITEMS) {
    if (item.route === route) {
      return {
        module: item.module,
        groupId: item.id,
        title: item.label,
        breadcrumbs: route === 'dashboard' ? ['Home', 'Dashboard'] : ['Home', item.label],
      };
    }
    if (item.children) {
      const child = item.children.find((c) => c.route === route);
      if (child) {
        return {
          module: item.module,
          groupId: item.id,
          title: child.label,
          breadcrumbs: ['Home', item.label, child.label],
        };
      }
    }
  }
  return {
    module: 'dashboard',
    groupId: 'dashboard',
    title: 'Dashboard',
    breadcrumbs: ['Home', 'Dashboard'],
  };
}

export function isValidRoute(route) {
  return NAV_ITEMS.some(
    (item) => item.route === route || (item.children && item.children.some((c) => c.route === route))
  );
}
