import { CourseStatus, Department, SyncStatus, UserRole } from "../types";

export const demoUsers = [
  {
    id: "learner-001",
    fullName: "Ada Okonkwo",
    name: "Ada Okonkwo",
    email: "ada.okonkwo@trussugavi.com",
    userRole: UserRole.LEARNER,
    role: UserRole.LEARNER,
    department: Department.ENGINEERING,
    group: "Field Team A",
    points: 120,
  },
  {
    id: "learner-002",
    fullName: "James Mensah",
    name: "James Mensah",
    email: "james.mensah@trussugavi.com",
    userRole: UserRole.LEARNER,
    role: UserRole.LEARNER,
    department: Department.SALES,
    group: "Sales Cohort",
    points: 85,
  },
  {
    id: "learner-003",
    fullName: "Fatima Bello",
    name: "Fatima Bello",
    email: "fatima.bello@trussugavi.com",
    userRole: UserRole.LEARNER,
    role: UserRole.LEARNER,
    department: Department.HR,
    group: "HR Essentials",
    points: 210,
  },
  {
    id: "manager-001",
    fullName: "Samuel Adeyemi",
    name: "Samuel Adeyemi",
    email: "samuel.adeyemi@trussugavi.com",
    userRole: UserRole.MANAGER,
    role: UserRole.MANAGER,
    department: Department.OPERATIONS,
    group: "Ops Leaders",
    points: 0,
  },
];

export const demoCourses = [
  {
    id: "course-001",
    title: "Workplace Safety Fundamentals",
    description: "Core safety practices for field and office teams.",
    status: "PUBLISHED",
    category: "Compliance",
  },
  {
    id: "course-002",
    title: "Customer Service Excellence",
    description: "Communication and service standards for client-facing staff.",
    status: "PUBLISHED",
    category: "Soft Skills",
  },
  {
    id: "course-003",
    title: "Leadership Essentials",
    description: "Foundational people management and coaching skills.",
    status: "PUBLISHED",
    category: "Management",
  },
];

export const demoProgress = [
  {
    id: "progress-001",
    userId: "learner-001",
    learnerId: "learner-001",
    courseId: "course-001",
    userName: "Ada Okonkwo",
    userDept: Department.ENGINEERING,
    courseTitle: "Workplace Safety Fundamentals",
    status: "in_progress",
    progressPercent: 65,
    dueDate: "2026-07-15",
  },
  {
    id: "progress-002",
    userId: "learner-002",
    learnerId: "learner-002",
    courseId: "course-002",
    userName: "James Mensah",
    userDept: Department.SALES,
    courseTitle: "Customer Service Excellence",
    status: "completed",
    progressPercent: 100,
    dueDate: "2026-06-01",
  },
  {
    id: "progress-003",
    userId: "learner-003",
    learnerId: "learner-003",
    courseId: "course-003",
    userName: "Fatima Bello",
    userDept: Department.HR,
    courseTitle: "Leadership Essentials",
    status: "not_started",
    progressPercent: 0,
    dueDate: "2026-08-01",
  },
];

export const demoDashboardStats = {
  totalLearners: 24,
  averageCompletion: 72,
  overdueCourses: 3,
  activeAssignments: 18,
  topPerformers: demoUsers
    .filter((u) => u.userRole === UserRole.LEARNER)
    .map((u) => ({
      id: u.id,
      name: u.fullName,
      fullName: u.fullName,
      department: u.department,
      points: u.points,
      avatarUrl: `https://ui-avatars.com/api/?name=${encodeURIComponent(u.fullName)}&background=12704c&color=fff`,
    })),
  completionByDepartment: [
    { name: "Engineering", completed: 18, pending: 6 },
    { name: "Sales", completed: 12, pending: 4 },
    { name: "HR", completed: 9, pending: 2 },
    { name: "Operations", completed: 7, pending: 5 },
  ],
  courseStatus: {
    Completed: 14,
    "In Progress": 8,
    "Not Started": 5,
    Overdue: 3,
  },
};

export const demoAnnouncements = {
  data: [
    {
      id: "announcement-001",
      text: "Welcome to the Truss Ugavi HR Manager demo. Explore dashboards, users, and progress with sample data.",
      createdAt: new Date().toISOString(),
      user: { fullName: "Demo HR Admin" },
    },
  ],
};

export const demoFieldTasks = [
  {
    id: "task-001",
    moduleTitle: "Workplace Safety Fundamentals",
    description: "Submitted photos from the warehouse safety walkthrough.",
    mediaType: "image",
    mediaUrl: "https://images.unsplash.com/photo-1581091226825-a6a2a5aee158?auto=format&fit=crop&w=800&q=80",
    createdAt: new Date().toISOString(),
    user: { fullName: "Ada Okonkwo", userRole: "Learner" },
  },
];

export const demoCertificates = [
  {
    id: "cert-001",
    userId: "learner-002",
    courseId: "course-002",
    issueDate: "2026-05-10",
    expiryDate: "2027-05-10",
    certificateUrl: "",
  },
];

export const demoTemplates = [
  {
    id: "template-001",
    name: "Truss Ugavi Completion Certificate",
    previewUrl: "",
    uploadDate: "2026-01-15",
    description: "Standard course completion template.",
  },
];

function matchPath(endpoint: string, path: string): boolean {
  const normalized = endpoint.split("?")[0] ?? endpoint;
  return normalized === path || normalized.endsWith(path);
}

export function getDemoApiResponse(
  endpoint: string,
  method = "GET",
): unknown | null {
  const m = method.toUpperCase();

  if (m === "GET" && matchPath(endpoint, "/users/organization/users")) {
    return demoUsers;
  }
  if (m === "GET" && matchPath(endpoint, "/courses")) {
    return demoCourses;
  }
  if (
    m === "GET" &&
    matchPath(endpoint, "/dashboard/hr/learners/course-tracking")
  ) {
    return demoProgress;
  }
  if (m === "GET" && matchPath(endpoint, "/dashboard/hr")) {
    return demoDashboardStats;
  }
  if (m === "GET" && matchPath(endpoint, "/announcements")) {
    return demoAnnouncements;
  }
  if (m === "POST" && matchPath(endpoint, "/announcements")) {
    return {
      data: {
        id: `announcement-${Date.now()}`,
        text: "Demo announcement posted successfully.",
        createdAt: new Date().toISOString(),
        user: { fullName: "Demo HR Admin" },
      },
    };
  }
  if (m === "GET" && endpoint.includes("/field-tasks")) {
    return demoFieldTasks;
  }
  if (m === "GET" && matchPath(endpoint, "/certificates/my-assigned-template")) {
    return { template: demoTemplates[0] };
  }
  if (m === "GET" && matchPath(endpoint, "/certificates")) {
    return demoCertificates;
  }

  if (m === "POST" && matchPath(endpoint, "/users")) {
    return {
      id: `user-${Date.now()}`,
      fullName: "New Demo User",
      name: "New Demo User",
      email: "new.user@trussugavi.com",
      userRole: "Learner",
      role: "Learner",
      department: "Engineering",
      group: "General",
      points: 0,
    };
  }
  if (m === "POST" && matchPath(endpoint, "/assignments")) {
    return { success: true };
  }
  if (m === "POST" && matchPath(endpoint, "/rewards/award")) {
    return { success: true };
  }
  if (m === "POST" && matchPath(endpoint, "/certificates/issue")) {
    return {
      id: `cert-${Date.now()}`,
      userId: "learner-001",
      courseId: "course-001",
      issuedAt: new Date().toISOString(),
    };
  }

  if (m === "POST") {
    return { success: true, message: "Demo action completed." };
  }
  if (m === "PATCH" || m === "DELETE") {
    return { success: true };
  }

  return { data: [] };
}
