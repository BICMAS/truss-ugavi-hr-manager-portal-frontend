import React, { useState, useEffect } from "react";
import { User, Course } from "../types";
import { Calendar, Users, Book } from "lucide-react";
import { generateCourseDescription } from "../services/geminiService";
import { getAccessToken, isDemoMode } from "../utils/auth";
import { demoCourses, demoUsers } from "../api/demoData";
import { Toast } from "@/components/ui/primitives";

const API_BASE =
  "https://bicmas-academy-main-backend-production.up.railway.app/api/v1";

interface CourseAssignmentProps {
  onAssignmentSuccess?: () => Promise<void> | void;
}

const normalizeUser = (u: any): User => ({
  id: u.id,
  name: u.name ?? u.fullName ?? "",
  email: u.email ?? "",
  role: u.role ?? u.userRole,
  department: u.department ?? "",
  group: u.group ?? "General",
  avatarUrl:
    u.avatarUrl ||
    `https://ui-avatars.com/api/?name=${encodeURIComponent(
      u.name ?? u.fullName ?? "User"
    )}&background=random`,
  points: u.points ?? 0,
});

const normalizeCourse = (c: any): Course => ({
  id: c.id,
  title: c.title,
  description: c.description ?? "",
  status: c.status,
});



export const CourseAssignment: React.FC<CourseAssignmentProps> = ({
  onAssignmentSuccess,
}) => {
  const [selectedUserIds, setSelectedUserIds] = useState<string[]>([]);
  const [selectedCourseId, setSelectedCourseId] = useState("");
  const [deadline, setDeadline] = useState("");
  const [aiDescription, setAiDescription] = useState<string | null>(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);

  


  /* --------------------------------
     🎯 Assign course (API)
  --------------------------------- */
  const handleAssign = async () => {
    if (!selectedCourseId || selectedUserIds.length === 0 || !deadline) return;

    try {
      setLoading(true);
      setError(null);

      if (isDemoMode()) {
        setToast(`Course assigned to ${selectedUserIds.length} trainee(s) (demo)`);
        setSelectedUserIds([]);
        setSelectedCourseId("");
        setDeadline("");
        setAiDescription(null);
        setTimeout(() => setToast(null), 3000);
        return;
      }

      const token = getAccessToken();
      if (!token) throw new Error("Not authenticated");

      const payload = {
        courseId: selectedCourseId,
        learnerIds: selectedUserIds,
        dueDate: new Date(deadline).toISOString(),
      };

      const res = await fetch(`${API_BASE}/assignments`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || "Failed to assign course");
      }

      // ✅ Success
      setToast(`Course assigned to ${selectedUserIds.length} trainee(s)`);

      await onAssignmentSuccess?.();

      // Reset UI
      setSelectedUserIds([]);
      setSelectedCourseId("");
      setDeadline("");
      setAiDescription(null);

      setTimeout(() => setToast(null), 3000);
    } catch (err: any) {
      console.error("Assignment failed:", err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  /* --------------------------------
     🤖 AI description
  --------------------------------- */
  const handleCourseSelect = async (courseId: string) => {
    setSelectedCourseId(courseId);
    const course = courses.find((c) => c.id === courseId);
    if (!course) return;

    setAiDescription("Generating description…");
    const desc = await generateCourseDescription(course.title);
    setAiDescription(desc);
  };

  /* --------------------------------
     👥 User selection
  --------------------------------- */
  const toggleUser = (id: string) => {
    setSelectedUserIds((prev) =>
      prev.includes(id) ? prev.filter((u) => u !== id) : [...prev, id]
    );
  };

  const selectAll = () => {
    setSelectedUserIds(
      selectedUserIds.length === users.length ? [] : users.map((u) => u.id)
    );
  };

  useEffect(() => {
  const fetchOrgUsers = async () => {
    try {
      setLoading(true);
      setError(null);

      if (isDemoMode()) {
        setUsers(demoUsers.map(normalizeUser));
        return;
      }

      const token = getAccessToken();
      if (!token) throw new Error("Not authenticated");

      const res = await fetch(
        `${API_BASE}/users/organization/users`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || "Failed to fetch users");
      }

      const data = await res.json();
      setUsers(data.map(normalizeUser));
    } catch (err: any) {
      console.error("Failed to load org users:", err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  fetchOrgUsers();
}, []);

useEffect(() => {
  const fetchCourses = async () => {
    try {
      setLoading(true);
      setError(null);

      if (isDemoMode()) {
        setCourses(
          demoCourses
            .filter((c) => c.status === "PUBLISHED")
            .map(normalizeCourse),
        );
        return;
      }

      const token = getAccessToken();
      if (!token) throw new Error("Not authenticated");

      const res = await fetch(`${API_BASE}/courses`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || "Failed to fetch courses");
      }

      const data = await res.json();

      // 👇 normalize + optionally filter
      const normalized = data
        .filter((c: any) => c.status === "PUBLISHED")
        .map(normalizeCourse);

      setCourses(normalized);
    } catch (err: any) {
      console.error("Failed to load courses:", err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  fetchCourses();
}, []);



  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <div className="lg:col-span-1 space-y-4">
        <div className="tu-card tu-card-accent-top tu-card-body">
          <h3 className="tu-panel-title mb-4">
            <Book className="w-5 h-5 tu-panel-title-icon" /> Select Course
          </h3>

          <select
            className="tu-select"
            value={selectedCourseId}
            onChange={(e) => handleCourseSelect(e.target.value)}
          >
            <option value="">— Choose course —</option>
            {courses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title}
              </option>
            ))}
          </select>

          {aiDescription && (
            <div className="mt-4 text-xs bg-brand-green/8 border border-brand-green/15 p-3 rounded-lg text-slate-700">
              <strong className="text-brand-green">AI Summary:</strong> {aiDescription}
            </div>
          )}
        </div>

        <div className="tu-card tu-card-body">
          <h3 className="tu-panel-title mb-4">
            <Calendar className="w-5 h-5 tu-panel-title-icon" /> Settings
          </h3>

          <label className="tu-label">Deadline</label>
          <input
            type="date"
            className="tu-input"
            value={deadline}
            onChange={(e) => setDeadline(e.target.value)}
          />
        </div>

        <button
          type="button"
          onClick={handleAssign}
          disabled={loading || !selectedCourseId || !deadline || selectedUserIds.length === 0}
          className="w-full tu-btn tu-btn-primary py-3 disabled:opacity-50"
        >
          {loading ? "Assigning…" : "Assign Course"}
        </button>

        {error && <div className="tu-alert-error">{error}</div>}
      </div>

      <div className="lg:col-span-2 tu-card flex flex-col min-h-[36rem]">
        <div className="tu-card-header bg-[var(--surface)]">
          <h3 className="tu-panel-title">
            <Users className="w-5 h-5 tu-panel-title-icon" /> Select Learners
          </h3>
          <span className="tu-badge tu-badge-green">
            {selectedUserIds.length} selected
          </span>
        </div>

        <div className="px-4 py-2 border-b border-[var(--border)]">
          <button
            type="button"
            onClick={selectAll}
            className="tu-btn tu-btn-ghost tu-btn-sm"
          >
            {selectedUserIds.length === users.length
              ? "Deselect All"
              : "Select All"}
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-3 grid grid-cols-1 md:grid-cols-2 gap-2">
          {users.map((user) => (
            <div
              key={user.id}
              onClick={() => toggleUser(user.id)}
              className={`p-3 rounded-xl border cursor-pointer flex items-center gap-3 transition ${
                selectedUserIds.includes(user.id)
                  ? "border-brand-green bg-brand-green/8 shadow-sm"
                  : "border-[var(--border)] hover:border-brand-green/40 hover:bg-white"
              }`}
            >
              <div
                className={`w-4 h-4 rounded border flex items-center justify-center ${
                  selectedUserIds.includes(user.id)
                    ? "bg-brand-green border-brand-green"
                    : "border-slate-300"
                }`}
              >
                {selectedUserIds.includes(user.id) && (
                  <span className="block w-1.5 h-1.5 bg-white rounded-full" />
                )}
              </div>
              <img
                src={user.avatarUrl}
                className="w-9 h-9 rounded-full"
                alt=""
              />
              <div>
                <p className="text-sm font-semibold">{user.name}</p>
                <p className="text-xs text-slate-500">
                  {user.department} · {user.role}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {toast && <Toast message={toast} />}
    </div>
  );
};
