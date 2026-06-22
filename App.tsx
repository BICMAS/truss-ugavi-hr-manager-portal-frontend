import React, { useState, useEffect } from "react";
import {
  LayoutDashboard,
  Users,
  BookOpen,
  BarChart2,
  Award,
  LogOut,
  Menu,
  X,
  ClipboardList,
  ChevronRight,
} from "lucide-react";

import { Dashboard } from "./components/Dashboard";
import { UserManagement } from "./components/UserManagement";
import { CourseAssignment } from "./components/CourseAssignment";
import { ProgressTracking } from "./components/ProgressTracking";
import { CertificateManagement } from "./components/CertificateManagement";
import { Login } from "./components/Login";
import { LoadingState } from "./components/ui/primitives";

import { getAccessToken, clearAuth, getCurrentUserName, isDemoMode, ensureDemoSession } from "./utils/auth";
import { getDemoApiResponse } from "./api/demoData";
import { USE_DEMO_DATA, API_BASE_URL } from "./config/appConfig";
import { FieldTasks } from "./components/FieldTasks";

enum View {
  DASHBOARD,
  USERS,
  ASSIGNMENTS,
  PROGRESS,
  CERTIFICATES,
  FIELD_TASKS,
}

const VIEW_META: Record<
  View,
  { title: string; subtitle: string; label: string }
> = {
  [View.DASHBOARD]: {
    title: "Overview",
    subtitle: "Metrics, insights, and team activity",
    label: "Dashboard",
  },
  [View.USERS]: {
    title: "User Management",
    subtitle: "Create, edit, and manage learner accounts",
    label: "User Management",
  },
  [View.ASSIGNMENTS]: {
    title: "Assign Courses",
    subtitle: "Assign training to learners with deadlines",
    label: "Course Assignment",
  },
  [View.FIELD_TASKS]: {
    title: "Field Tasks",
    subtitle: "Review learner submissions from the field",
    label: "Field Tasks",
  },
  [View.PROGRESS]: {
    title: "Progress Reports",
    subtitle: "Track completion across departments",
    label: "Progress Tracking",
  },
  [View.CERTIFICATES]: {
    title: "Certificates",
    subtitle: "Issue and manage course certificates",
    label: "Certificates",
  },
};

const NAV_ITEMS = [
  { view: View.DASHBOARD, icon: LayoutDashboard, label: "Dashboard" },
  { view: View.USERS, icon: Users, label: "User Management" },
  { view: View.ASSIGNMENTS, icon: BookOpen, label: "Course Assignment" },
  { view: View.FIELD_TASKS, icon: ClipboardList, label: "Field Tasks" },
  { view: View.PROGRESS, icon: BarChart2, label: "Progress Tracking" },
  { view: View.CERTIFICATES, icon: Award, label: "Certificates" },
] as const;

const App: React.FC = () => {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);
  const [currentView, setCurrentView] = useState<View>(View.DASHBOARD);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [users, setUsers] = useState<any[]>([]);
  const [courses, setCourses] = useState<any[]>([]);
  const [progress, setProgress] = useState<any[]>([]);
  const [certificates, setCertificates] = useState<any[]>([]);

  const userName = getCurrentUserName();
  const pageMeta = VIEW_META[currentView];

  const normalizeUser = (user: any) => ({
    id: user.id,
    name: user.fullName ?? user.name ?? "User",
    email: user.email ?? "",
    role: user.userRole ?? user.role,
    department: user.department ?? "",
    points:
      user.points ??
      user.totalPoints ??
      user.rewardPoints ??
      user.rewardsPoints ??
      0,
    avatarUrl:
      user.avatarUrl ||
      `https://ui-avatars.com/api/?name=${encodeURIComponent(
        user.fullName ?? user.name ?? "User",
      )}&background=12704c&color=fff`,
  });

  const normalizeCourse = (course: any) => ({
    id: course.id,
    title: course.title ?? course.courseTitle ?? course.name ?? "",
    description: course.description ?? "",
    status: course.status ?? "",
    category: course.category ?? "",
  });

  const normalizeProgress = (row: any) => ({
    id:
      row.id ??
      row.progressId ??
      `${row.userId ?? row.learnerId ?? row.user?.id ?? "u"}-${row.courseId ?? row.course?.id ?? row.courseCode ?? "c"}`,
    userId: row.userId ?? row.learnerId ?? row.user?.id ?? "",
    courseId:
      row.courseId ??
      row.course_id ??
      row.course?.id ??
      row.course?.courseId ??
      row.courseCode ??
      row.moduleId ??
      row.assignment?.courseId ??
      row.enrollment?.courseId ??
      "",
    status:
      row.status ??
      row.courseStatus ??
      row.trackingStatus ??
      "Not Started",
    progressPercent: (() => {
      const direct = Number(
        row.progressPercent ??
          row.progress_percentage ??
          row.completionPercent ??
          row.completion_percentage ??
          row.progress ??
          row.courseProgress?.progressPercent ??
          row.metrics?.progressPercent ??
          row.stats?.progressPercent,
      );
      if (Number.isFinite(direct) && direct > 0) return Math.min(direct, 100);

      const completed = Number(
        row.completedLessons ??
          row.completedModules ??
          row.completedUnits ??
          row.completedItems,
      );
      const total = Number(
        row.totalLessons ?? row.totalModules ?? row.totalUnits ?? row.totalItems,
      );
      if (Number.isFinite(completed) && Number.isFinite(total) && total > 0) {
        return Math.min((completed / total) * 100, 100);
      }

      const status = String(
        row.status ?? row.courseStatus ?? row.trackingStatus ?? "",
      ).toLowerCase();
      if (status === "completed") return 100;
      return 0;
    })(),
    score: row.score ?? undefined,
    attempts: row.attempts ?? 0,
    assignedDate: row.assignedDate ?? "",
    dueDate: row.dueDate ?? "",
    completedDate: row.completedDate ?? undefined,
    syncStatus: row.syncStatus ?? "Pending",
    userName: row.userName ?? row.learnerName ?? row.user?.fullName ?? row.user?.name,
    userDept: row.userDept ?? row.department ?? row.user?.department,
    courseTitle:
      row.courseTitle ??
      row.course_title ??
      row.courseName ??
      row.course_name ??
      row.moduleTitle ??
      row.assignment?.course?.title ??
      row.assignment?.course?.name ??
      row.assignment?.courseTitle ??
      row.enrollment?.course?.title ??
      row.enrollment?.course?.name ??
      row.enrollment?.courseTitle ??
      row.training?.title ??
      row.training?.name ??
      row.title ??
      row.course?.courseName ??
      row.course?.moduleTitle ??
      row.course?.name ??
      (typeof row.course === "string" ? row.course : row.course?.title) ??
      "",
    courseHint: row.course ?? row.assignment?.course ?? row.enrollment?.course ?? null,
  });

  const fetchWithAuth = async (endpoint: string) => {
    if (isDemoMode()) {
      await new Promise((resolve) => setTimeout(resolve, 300));
      const payload = getDemoApiResponse(endpoint, "GET");
      return Array.isArray(payload) ? payload : (payload as { data?: unknown })?.data ?? payload ?? [];
    }

    const token = getAccessToken();
    if (!token) throw new Error("Not authenticated");

    const res = await fetch(`${API_BASE_URL}${endpoint}`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    if (!res.ok) {
      const text = await res.text();
      throw new Error(text || `Failed to fetch ${endpoint}`);
    }

    const payload = await res.json().catch(() => null);
    return Array.isArray(payload) ? payload : payload?.data ?? payload ?? [];
  };

  useEffect(() => {
    if (USE_DEMO_DATA) {
      ensureDemoSession();
      setIsAuthenticated(true);
      return;
    }

    const token = getAccessToken();
    setIsAuthenticated(!!token);
  }, []);

  useEffect(() => {
    if (!isAuthenticated) return;

    const loadSharedData = async () => {
      try {
        const [usersRes, coursesRes, progressRes] = await Promise.all([
          fetchWithAuth("/users/organization/users"),
          fetchWithAuth("/courses"),
          fetchWithAuth("/dashboard/hr/learners/course-tracking"),
        ]);

        const usersSource = Array.isArray(usersRes)
          ? usersRes
          : Array.isArray((usersRes as any)?.users)
            ? (usersRes as any).users
            : [];
        const coursesSource = Array.isArray(coursesRes)
          ? coursesRes
          : Array.isArray((coursesRes as any)?.courses)
            ? (coursesRes as any).courses
            : [];
        const progressSource = Array.isArray(progressRes)
          ? progressRes
          : Array.isArray((progressRes as any)?.progress)
            ? (progressRes as any).progress
            : [];

        const learnersSource = Array.isArray((progressRes as any)?.learners)
          ? (progressRes as any).learners
          : [];

        const learnerCourseLookup = new Map<
          string,
          { courseId: string; courseTitle: string; dueDate?: string }
        >();

        learnersSource.forEach((entry: any) => {
          const learnerId = entry?.learner?.id;
          if (!learnerId) return;

          const unfinished = Array.isArray(entry?.unfinishedCourses)
            ? entry.unfinishedCourses[0]
            : null;
          const currentCourse = entry?.currentCourse?.course;
          const attemptCourse = entry?.attempts?.[0]?.course;

          const courseId =
            unfinished?.course?.id ??
            unfinished?.courseId ??
            currentCourse?.id ??
            attemptCourse?.id ??
            "";
          const courseTitle =
            unfinished?.course?.title ??
            currentCourse?.title ??
            attemptCourse?.title ??
            "";
          const dueDate = unfinished?.dueDate ?? entry?.attempts?.[0]?.dueDate ?? "";

          if (courseId || courseTitle) {
            learnerCourseLookup.set(learnerId, { courseId, courseTitle, dueDate });
          }
        });

        const usersList = usersSource.map(normalizeUser);
        const coursesList = coursesSource.map(normalizeCourse);
        const dedupedProgressMap = new Map<string, any>();
        progressSource.forEach((row: any) => {
          const normalized = normalizeProgress(row);
          const learnerId = normalized.userId || row.learnerId || row.userId;
          const lookup = learnerCourseLookup.get(learnerId);
          if (lookup) {
            normalized.courseId = normalized.courseId || lookup.courseId;
            normalized.courseTitle = normalized.courseTitle || lookup.courseTitle;
            normalized.dueDate = normalized.dueDate || lookup.dueDate || "";
          }
          const key = `${normalized.userId || "unknown-user"}::${normalized.courseId || "unknown-course"}`;
          const existing = dedupedProgressMap.get(key);
          if (!existing || (normalized.progressPercent ?? 0) >= (existing.progressPercent ?? 0)) {
            dedupedProgressMap.set(key, normalized);
          }
        });
        const progressList = Array.from(dedupedProgressMap.values());

        setUsers(usersList);
        setCourses(coursesList);
        setProgress(progressList);
      } catch (err) {
        console.error("App shared data fetch error:", err);
      }
    };

    loadSharedData();
  }, [isAuthenticated]);

  useEffect(() => {
    const handleResize = () => {
      setIsSidebarOpen(window.innerWidth >= 1024);
    };

    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const handleLogin = () => {
    setIsAuthenticated(true);
    setCurrentView(View.DASHBOARD);
  };

  const handleLogout = () => {
    clearAuth();
    setCurrentView(View.DASHBOARD);
    setIsSidebarOpen(false);
    setIsAuthenticated(false);
  };

  const NavItem = ({
    view,
    icon: Icon,
    label,
  }: {
    view: View;
    icon: React.ComponentType<{ size?: number; className?: string }>;
    label: string;
  }) => {
    const active = currentView === view;
    return (
      <button
        type="button"
        onClick={() => {
          setCurrentView(view);
          if (window.innerWidth < 1024) setIsSidebarOpen(false);
        }}
        className={`tu-nav-item ${active ? "tu-nav-item-active" : ""}`}
      >
        <span className="tu-nav-icon">
          <Icon size={18} />
        </span>
        <span>{label}</span>
        {active && <ChevronRight size={16} className="ml-auto opacity-60" />}
      </button>
    );
  };

  if (isAuthenticated === null) {
    return (
      <div className="min-h-screen tu-app-bg flex items-center justify-center">
        <LoadingState message="Initializing session…" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Login onLogin={handleLogin} />;
  }

  return (
    <div className="min-h-screen tu-app-bg flex text-slate-900">
      <aside
        className={`tu-sidebar fixed lg:static inset-y-0 left-0 z-30 w-[17.5rem] text-white transform transition-transform duration-300 ${
          isSidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        }`}
      >
        <div className="h-full flex flex-col p-4">
          <div className="tu-sidebar-brand px-2 py-5 mb-4">
            <img
              src="/img/truss-ugavi-logo-white.png"
              alt="Truss Ugavi HR Manager"
              className="tu-logo tu-logo-on-dark"
            />
            <p className="text-center text-[11px] font-bold uppercase tracking-[0.2em] text-brand-yellow mt-4">
              HR Manager Admin
            </p>
          </div>

          <nav className="flex-1 space-y-1">
            {NAV_ITEMS.map(({ view, icon, label }) => (
              <NavItem key={view} view={view} icon={icon} label={label} />
            ))}
          </nav>

          <div className="pt-4 mt-4 border-t border-white/15">
            <button
              type="button"
              onClick={handleLogout}
              className="tu-nav-item w-full hover:text-brand-yellow"
            >
              <span className="tu-nav-icon">
                <LogOut size={18} />
              </span>
              <span>Sign out</span>
            </button>
          </div>
        </div>
      </aside>

      <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <header className="tu-header h-[4.25rem] flex items-center justify-between px-4 sm:px-6 sticky top-0 z-20">
          {isDemoMode() && (
            <div className="hidden lg:flex absolute left-1/2 -translate-x-1/2 top-full mt-1 z-30">
              <span className="tu-badge tu-badge-yellow shadow-sm">
                {USE_DEMO_DATA
                  ? "Demo data — backend not connected yet"
                  : "Demo mode — sample data only"}
              </span>
            </div>
          )}
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setIsSidebarOpen(!isSidebarOpen)}
              className="lg:hidden p-2 rounded-lg text-slate-500 hover:bg-slate-100 transition"
              aria-label="Toggle menu"
            >
              {isSidebarOpen ? <X size={22} /> : <Menu size={22} />}
            </button>
            <div className="min-w-0">
              <h2 className="text-lg sm:text-xl font-bold text-slate-900 truncate">
                {pageMeta.title}
              </h2>
              <p className="text-xs text-slate-500 truncate hidden sm:block">
                {pageMeta.subtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="text-right hidden sm:block">
              <p className="text-sm font-semibold text-slate-800">{userName}</p>
              <p className="text-[11px] font-semibold uppercase tracking-wide text-brand-green">
                HR Manager
              </p>
            </div>
            <img
              src={`https://ui-avatars.com/api/?name=${encodeURIComponent(userName)}&background=12704c&color=fff&bold=true`}
              className="w-10 h-10 rounded-full ring-2 ring-brand-yellow/40 ring-offset-2"
              alt="Profile"
            />
          </div>
        </header>

        <div className="flex-1 overflow-auto p-4 sm:p-6">
          <div className="max-w-7xl mx-auto tu-page">
            {currentView === View.DASHBOARD && <Dashboard users={users} />}
            {currentView === View.USERS && <UserManagement />}
            {currentView === View.ASSIGNMENTS && <CourseAssignment />}
            {currentView === View.FIELD_TASKS && <FieldTasks />}
            {currentView === View.PROGRESS && (
              <ProgressTracking
                users={users}
                courses={courses}
                progress={progress}
              />
            )}
            {currentView === View.CERTIFICATES && (
              <CertificateManagement
                users={users}
                courses={courses}
                certificates={certificates}
              />
            )}
          </div>
        </div>
      </main>

      {isSidebarOpen && (
        <div
          className="fixed inset-0 bg-brand-green-dark/40 backdrop-blur-sm z-20 lg:hidden"
          onClick={() => setIsSidebarOpen(false)}
          aria-hidden
        />
      )}
    </div>
  );
};

export default App;
