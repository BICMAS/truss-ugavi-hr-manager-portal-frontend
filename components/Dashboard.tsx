import React, { useState, useEffect, useRef } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import { User, UserRole } from "../types";
import {
  Users,
  BookOpen,
  AlertCircle,
  CheckCircle,
  Wand2,
  Megaphone,
  Plus,
  Trophy,
  Star,
  TrendingUp,
  Search,
  X,
} from "lucide-react";
import { generateHRInsight } from "../services/geminiService";
import { getAccessToken, getCurrentUserName, isDemoMode } from "@/utils/auth";
import { getDemoApiResponse } from "@/api/demoData";
import { awardPointsToLearner } from "@/api/rewards";
import { LoadingState } from "@/components/ui/primitives";

const API_BASE =
  "https://bicmas-academy-main-backend-production.up.railway.app/api/v1";

const COLORS = ["#12704c", "#f4b609", "#10b981", "#ef4444", "#8b5cf6"];

interface DashboardStats {
  totalLearners: number;
  averageCompletion: number;
  overdueCourses: number;
  activeAssignments: number;
  topPerformers: User[];
  completionByDepartment: {
    name: string;
    completed: number;
    pending: number;
  }[];
  courseStatus: Record<string, number>;
}

interface Announcement {
  id: string;
  text: string;
  createdAt: string;
  user?: {
    fullName: string;
  };
}

const userName = getCurrentUserName();

interface DashboardProps {
  users?: User[];
}

export const Dashboard: React.FC<DashboardProps> = ({ users = [] }) => {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [insight, setInsight] = useState("");
  const [loadingInsight, setLoadingInsight] = useState(false);

  const [announcements, setAnnouncements] = useState<Announcement[]>([]);

  const hasLoggedDashboardRef = useRef(false);

  const [newAnnouncement, setNewAnnouncement] = useState("");

  const [showAnnounceInput, setShowAnnounceInput] = useState(false);

  // Award Points State
  const [isPointsModalOpen, setIsPointsModalOpen] = useState(false);
  const [pointSearch, setPointSearch] = useState("");
  const [pointsToAward, setPointsToAward] = useState(10);
  const [selectedUsersForPoints, setSelectedUsersForPoints] = useState<string[]>(
    [],
  );
  const [awardingPoints, setAwardingPoints] = useState(false);
  const [awardPointsMessage, setAwardPointsMessage] = useState<string | null>(null);
  const [awardPointsError, setAwardPointsError] = useState<string | null>(null);
  const [awardPointsFailures, setAwardPointsFailures] = useState<
    { learnerName: string; error: string }[]
  >([]);

  const learnersForPoints = users.filter((u) => {
    const role = String((u as any).role ?? (u as any).userRole ?? "").toUpperCase();
    return role === "LEARNER";
  });
  const filteredLearnersForPoints = learnersForPoints.filter((u) =>
    (u.name ?? "").toLowerCase().includes(pointSearch.toLowerCase()),
  );

  const getPerformerPoints = (performer: any) => {
    const direct =
      performer?.points ??
      performer?.totalPoints ??
      performer?.rewardPoints ??
      performer?.rewardsPoints;
    if (typeof direct === "number") return direct;

    const matchedUser = users.find((u) => u.id === performer?.id);
    const fallback =
      (matchedUser as any)?.points ??
      (matchedUser as any)?.totalPoints ??
      (matchedUser as any)?.rewardPoints ??
      (matchedUser as any)?.rewardsPoints;
    return typeof fallback === "number" ? fallback : 0;
  };

  const sortedTopPerformers = [...(stats?.topPerformers ?? [])].sort(
    (a, b) => getPerformerPoints(b) - getPerformerPoints(a),
  );

  const fetchAnnouncements = async () => {
    try {
      if (isDemoMode()) {
        const result = getDemoApiResponse("/announcements", "GET") as {
          data: Announcement[];
        };
        setAnnouncements(result.data);
        return;
      }

      const token = getAccessToken();

      const res = await fetch(`${API_BASE}/announcements`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!res.ok) throw new Error("Failed to fetch announcements");

      const result = await res.json();

      console.log("Announcements API:", result);

      setAnnouncements(result.data);
    } catch (err) {
      console.error("Announcements fetch error:", err);
    }
  };

  const fetchDashboardData = async (withAnnouncements = false) => {
    try {
      setLoading(true);

      if (isDemoMode()) {
        const data = getDemoApiResponse("/dashboard/hr", "GET") as DashboardStats;
        setStats(data);
        if (withAnnouncements) {
          await fetchAnnouncements();
        }
        return;
      }

      const token = getAccessToken();
      if (!token) throw new Error("Not authenticated");

      const res = await fetch(`${API_BASE}/dashboard/hr`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!res.ok) throw new Error("Failed to fetch dashboard data");

      const data = await res.json();

      if (!hasLoggedDashboardRef.current) {
        console.log("Dashboard /dashboard/hr response:", data);
        hasLoggedDashboardRef.current = true;
      }

      setStats(data);

      if (withAnnouncements) {
        await fetchAnnouncements();
      }
    } catch (err) {
      console.error("Dashboard fetch error:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData(true);
  }, []);

  const handlePostAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!newAnnouncement.trim()) return;

    try {
      if (isDemoMode()) {
        const result = getDemoApiResponse("/announcements", "POST") as {
          data: Announcement;
        };
        setAnnouncements((prev) => [result.data, ...prev]);
        setNewAnnouncement("");
        setShowAnnounceInput(false);
        return;
      }

      const token = getAccessToken();

      const res = await fetch(`${API_BASE}/announcements`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          text: newAnnouncement,
        }),
      });

      const result = await res.json();

      setAnnouncements((prev) => [result.data, ...prev]);

      setNewAnnouncement("");
      setShowAnnounceInput(false);
    } catch (err) {
      console.error(err);
    }
  };

  const handleGenerateReport = async () => {
    if (!stats) return;

    setLoadingInsight(true);

    const context = JSON.stringify({
      totalLearners: stats.totalLearners,
      overdueCourses: stats.overdueCourses,
      averageCompletion: stats.averageCompletion,
      completionByDepartment: stats.completionByDepartment,
    });

    const result = await generateHRInsight(
      context,
      "Provide a concise executive summary identifying risk areas and an action plan.",
    );

    setInsight(result);
    setLoadingInsight(false);
  };

  const handleAwardPoints = async () => {
    if (selectedUsersForPoints.length === 0) return;

    if (!Number.isFinite(pointsToAward) || pointsToAward <= 0) {
      setAwardPointsError("Points must be greater than 0.");
      return;
    }

    try {
      setAwardingPoints(true);
      setAwardPointsError(null);
      setAwardPointsMessage(null);
      setAwardPointsFailures([]);

      const awardResults = await Promise.allSettled(
        selectedUsersForPoints.map((learnerId) =>
          awardPointsToLearner(learnerId, pointsToAward),
        ),
      );
      console.log("POST /rewards/award bulk responses:", awardResults);

      const successCount = awardResults.filter(
        (result) => result.status === "fulfilled",
      ).length;
      const failCount = awardResults.length - successCount;

      const failures = awardResults
        .map((result, index) => {
          if (result.status !== "rejected") return null;
          const learnerId = selectedUsersForPoints[index];
          const learner = learnersForPoints.find((u) => u.id === learnerId);
          const errorText =
            result.reason instanceof Error
              ? result.reason.message
              : String(result.reason ?? "Failed to award points");
          return {
            learnerName: learner?.name ?? "Unknown learner",
            error: errorText,
          };
        })
        .filter(Boolean) as { learnerName: string; error: string }[];

      setAwardPointsMessage(
        failCount === 0
          ? `Points awarded to ${successCount} learner(s).`
          : `Awarded ${successCount} learner(s), ${failCount} failed.`,
      );
      setAwardPointsFailures(failures);
      setSelectedUsersForPoints([]);
      setPointsToAward(10);
      setPointSearch("");

      // Immediately refresh leaderboard/top performers and summary cards.
      await fetchDashboardData(false);
    } catch (err) {
      console.error("Award points error:", err);
      setAwardPointsError(
        err instanceof Error ? err.message : "Failed to award points",
      );
      setAwardPointsFailures([]);
    } finally {
      setAwardingPoints(false);
    }
  };

  const toggleLearnerForPoints = (learnerId: string) => {
    setSelectedUsersForPoints((prev) =>
      prev.includes(learnerId)
        ? prev.filter((id) => id !== learnerId)
        : [...prev, learnerId],
    );
  };

  const toggleSelectAllFilteredLearners = () => {
    const filteredIds = filteredLearnersForPoints.map((u) => u.id);
    const allSelected = filteredIds.every((id) =>
      selectedUsersForPoints.includes(id),
    );
    if (allSelected) {
      setSelectedUsersForPoints((prev) =>
        prev.filter((id) => !filteredIds.includes(id)),
      );
    } else {
      setSelectedUsersForPoints((prev) => Array.from(new Set([...prev, ...filteredIds])));
    }
  };

  if (loading || !stats) {
    return <LoadingState message="Loading dashboard…" />;
  }

  const statusData = Object.entries(stats.courseStatus).map(
    ([name, value]) => ({ name, value }),
  );
  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="tu-card overflow-hidden bg-gradient-to-br from-brand-green-dark via-brand-green to-brand-green-mid p-6 sm:p-8 text-white shadow-lg flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-0">
        <div>
          <p className="text-brand-yellow text-xs font-bold uppercase tracking-widest mb-2">
            Truss Ugavi HR Manager
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold">Good morning, {userName}</h1>
          <p className="text-white/80 mt-2 max-w-xl">
            Here&apos;s what&apos;s happening across your learners and courses today.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setIsPointsModalOpen(true)}
          className="tu-btn tu-btn-accent shrink-0"
        >
          <Trophy className="w-5 h-5" /> Award Points
        </button>
      </div>

      {/* Header Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          icon={<Users className="w-6 h-6 text-white" />}
          title="Total Learners"
          value={stats.totalLearners}
          gradient="bg-gradient-to-br from-brand-green to-brand-green-dark"
        />
        <StatCard
          icon={<CheckCircle className="w-6 h-6 text-white" />}
          title="Avg. Completion"
          value={`${stats.averageCompletion}%`}
          gradient="bg-gradient-to-br from-emerald-500 to-emerald-600"
        />
        <StatCard
          icon={<AlertCircle className="w-6 h-6 text-white" />}
          title="Overdue Courses"
          value={stats.overdueCourses}
          gradient="bg-gradient-to-br from-rose-500 to-rose-600"
        />
        <StatCard
          icon={<BookOpen className="w-6 h-6 text-white" />}
          title="Active Assignments"
          value={stats.activeAssignments}
          gradient="bg-gradient-to-br from-violet-500 to-violet-600"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: AI & Charts */}
        <div className="lg:col-span-2 space-y-6">
          {/* AI Insight Section */}
          <div className="tu-card tu-card-accent-top p-6 relative overflow-hidden group">
            <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition">
              <Wand2 className="w-24 h-24 text-brand-green" />
            </div>
            <div className="flex justify-between items-start mb-4 relative z-10">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-brand-yellow/20 rounded-lg">
                  <Wand2 className="w-5 h-5 text-brand-green" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-800">
                    AI Executive Insight
                  </h3>
                  <p className="text-xs text-slate-500">Powered by Gemini</p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleGenerateReport}
                disabled={loadingInsight}
                className="tu-btn tu-btn-primary tu-btn-sm disabled:opacity-50"
              >
                {loadingInsight ? "Analyzing Data..." : "Generate Report"}
              </button>
            </div>

            <div className="bg-slate-50 rounded-xl p-4 border border-slate-100 min-h-[100px]">
              {insight ? (
                <div className="prose prose-sm max-w-none">
                  <p className="whitespace-pre-line text-slate-700 leading-relaxed">
                    {insight}
                  </p>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center h-full text-slate-400 py-4">
                  <TrendingUp className="w-8 h-8 mb-2 opacity-50" />
                  <p className="text-sm italic">
                    Click generate to analyze current completion trends across
                    departments.
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Charts Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="tu-card p-6">
              <h3 className="text-lg font-bold text-slate-800 mb-6">
                Completion by Department
              </h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={stats.completionByDepartment}
                    layout="vertical"
                    margin={{ left: 10 }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      horizontal={false}
                      stroke="#e2e8f0"
                    />
                    <XAxis type="number" hide />
                    <YAxis
                      dataKey="name"
                      type="category"
                      width={80}
                      tick={{ fontSize: 11, fill: "#64748b" }}
                    />
                    <Tooltip
                      cursor={{ fill: "#f8fafc" }}
                      contentStyle={{
                        borderRadius: "12px",
                        border: "none",
                        boxShadow: "0 10px 15px -3px rgb(0 0 0 / 0.1)",
                      }}
                    />
                    <Bar
                      dataKey="completed"
                      stackId="a"
                      fill="#10b981"
                      radius={[0, 4, 4, 0]}
                      barSize={20}
                    />
                    <Bar
                      dataKey="pending"
                      stackId="a"
                      fill="#e2e8f0"
                      radius={[0, 4, 4, 0]}
                      barSize={20}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="tu-card p-6">
              <h3 className="text-lg font-bold text-slate-800 mb-6">
                Course Status
              </h3>
              <div className="h-64 flex items-center justify-center">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={statusData}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={80}
                      paddingAngle={5}
                      dataKey="value"
                      stroke="none"
                    >
                      {statusData.map((entry, index) => (
                        <Cell
                          key={`cell-${index}`}
                          fill={COLORS[index % COLORS.length]}
                        />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        borderRadius: "12px",
                        border: "none",
                        boxShadow: "0 10px 15px -3px rgb(0 0 0 / 0.1)",
                      }}
                    />
                    <Legend
                      iconType="circle"
                      wrapperStyle={{ fontSize: "12px", paddingTop: "10px" }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Leaderboard & Announcements */}
        <div className="space-y-6">
          {/* Leaderboard */}
          <div className="tu-card overflow-hidden">
            <div className="p-4 border-b border-[var(--border)] bg-gradient-to-r from-brand-yellow to-brand-yellow-dark text-brand-green-dark flex justify-between items-center">
              <div className="flex items-center gap-2">
                <Trophy className="w-5 h-5" />
                <h3 className="font-bold">Top Performers</h3>
              </div>
              <Star className="w-5 h-5 opacity-50" />
            </div>
            <div className="divide-y divide-slate-100">
              {sortedTopPerformers.map((user, index) => (
                <div
                  key={user.id}
                  className="p-4 flex items-center gap-3 hover:bg-slate-50 transition"
                >
                  <div
                    className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm ${
                      index === 0
                        ? "bg-yellow-100 text-yellow-700"
                        : index === 1
                          ? "bg-slate-100 text-slate-700"
                          : index === 2
                            ? "bg-orange-100 text-orange-700"
                            : "bg-white text-slate-500 border border-slate-100"
                    }`}
                  >
                    {index + 1}
                  </div>
                  <img
                    src={user.avatarUrl}
                    alt=""
                    className="w-10 h-10 rounded-full border border-slate-100"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-slate-900 truncate">
                      {(user as any).fullName || user.name}
                    </p>
                    <p className="text-xs text-slate-500">{user.department}</p>
                  </div>
                  <div className="text-right">
                    <span className="block font-bold text-slate-800">
                      {getPerformerPoints(user)}
                    </span>
                    <span className="text-[10px] text-slate-400 uppercase tracking-wider">
                      pts
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Announcements */}
          <div className="tu-card p-5">
            <div className="flex justify-between items-center mb-4">
              <div className="flex items-center gap-2">
                <Megaphone className="w-5 h-5 text-rose-500" />
                <h3 className="font-bold text-slate-800">Announcements</h3>
              </div>
              <button
                onClick={() => setShowAnnounceInput(!showAnnounceInput)}
                className="p-1 hover:bg-slate-100 rounded-full text-slate-500"
              >
                {showAnnounceInput ? (
                  <X className="w-4 h-4" />
                ) : (
                  <Plus className="w-4 h-4" />
                )}
              </button>
            </div>

            {showAnnounceInput && (
              <form
                className="mb-4 animate-fade-in"
                onSubmit={handlePostAnnouncement}
              >
                <textarea
                  className="w-full border border-slate-200 rounded-lg p-2 text-sm focus:ring-2 focus:ring-brand-green focus:outline-none resize-none"
                  rows={2}
                  placeholder="Type announcement..."
                  value={newAnnouncement}
                  onChange={(e) => setNewAnnouncement(e.target.value)}
                />
                <button
                  type="submit"
                  className="mt-2 w-full tu-btn tu-btn-primary tu-btn-sm"
                >
                  Post Message
                </button>
              </form>
            )}

            <div className="space-y-3">
              {announcements.map((announcement) => (
                <div
                  key={announcement.id}
                  className="p-3 bg-slate-50 border border-slate-100 rounded-lg text-sm text-slate-700 leading-snug relative pl-4 border-l-4 border-l-brand-green"
                >
                  {announcement.text}
                  <span className="block text-[10px] text-slate-400 mt-1">
                    {new Date(announcement.createdAt).toLocaleDateString()}
                    {announcement.user && ` • ${announcement.user.fullName}`}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Award Points Modal */}
      {isPointsModalOpen && (
        <div className="tu-modal-overlay">
          <div className="tu-modal tu-modal-lg">
            <div className="tu-modal-header">
              <h3 className="font-bold text-lg flex items-center gap-2">
                <Trophy className="w-5 h-5 text-brand-yellow" /> Award Points
              </h3>
              <button
                type="button"
                onClick={() => setIsPointsModalOpen(false)}
                className="text-white/70 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="tu-modal-body space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Select Learner(s)
                </label>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-4 h-4" />
                  <input
                    type="text"
                    placeholder="Search name..."
                    className="w-full pl-9 pr-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-brand-green focus:outline-none mb-2"
                    value={pointSearch}
                    onChange={(e) => setPointSearch(e.target.value)}
                  />
                </div>
                <div className="max-h-40 overflow-y-auto border border-slate-200 rounded-lg">
                  <div className="flex items-center justify-between border-b border-slate-100 px-2 py-1.5 text-xs">
                    <span className="text-slate-500">
                      {selectedUsersForPoints.length} selected
                    </span>
                    <button
                      type="button"
                      onClick={toggleSelectAllFilteredLearners}
                      className="text-brand-green hover:text-brand-green-dark font-medium"
                    >
                      Toggle all filtered
                    </button>
                  </div>
                  {filteredLearnersForPoints.map((u) => (
                    <div
                      key={u.id}
                      onClick={() => toggleLearnerForPoints(u.id)}
                      className={`p-2 flex items-center gap-3 cursor-pointer hover:bg-slate-50 ${selectedUsersForPoints.includes(u.id) ? "bg-brand-green/10 border-l-4 border-brand-green" : ""}`}
                    >
                      <img
                        src={u.avatarUrl}
                        className="w-8 h-8 rounded-full"
                        alt=""
                      />
                      <div className="flex-1">
                        <p className="text-sm font-medium">{u.name}</p>
                        <p className="text-xs text-slate-500">{u.department}</p>
                      </div>
                      {selectedUsersForPoints.includes(u.id) && (
                        <CheckCircle className="w-4 h-4 text-brand-green" />
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Points Amount
                </label>
                <input
                  type="number"
                  min={1}
                  className="w-full p-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-brand-green"
                  value={pointsToAward}
                  onChange={(e) => setPointsToAward(Number(e.target.value))}
                />
              </div>

              {awardPointsError && (
                <p className="text-sm text-red-600">{awardPointsError}</p>
              )}

              {awardPointsMessage && (
                <p className="text-sm text-emerald-600">{awardPointsMessage}</p>
              )}

              {awardPointsFailures.length > 0 && (
                <div className="rounded-lg border border-amber-200 bg-amber-50 p-3">
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-amber-800">
                    Failed Awards ({awardPointsFailures.length})
                  </p>
                  <div className="max-h-28 space-y-1 overflow-y-auto pr-1 text-xs">
                    {awardPointsFailures.map((failure, index) => (
                      <p key={`${failure.learnerName}-${index}`} className="text-amber-900">
                        <span className="font-semibold">{failure.learnerName}:</span>{" "}
                        {failure.error}
                      </p>
                    ))}
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={handleAwardPoints}
                disabled={selectedUsersForPoints.length === 0 || awardingPoints}
                className="w-full tu-btn tu-btn-primary py-3 disabled:opacity-50"
              >
                {awardingPoints ? "Awarding..." : `Award ${pointsToAward} points`}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const StatCard = ({
  icon,
  title,
  value,
  gradient,
}: {
  icon: React.ReactNode;
  title: string;
  value: string | number;
  gradient: string;
}) => (
  <div
    className={`tu-stat-card ${gradient} relative group`}
  >
    <div className="relative z-10 flex items-start justify-between">
      <div>
        <p className="tu-stat-label">{title}</p>
        <h3 className="tu-stat-value">{value}</h3>
      </div>
      <div className="tu-stat-icon">{icon}</div>
    </div>
  </div>
);
