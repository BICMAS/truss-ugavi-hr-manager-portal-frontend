import React, { useEffect, useState } from "react";
import { getFieldTasks } from "@/api/getFieldTasks";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/primitives";
import { MessageSquare, Calendar } from "lucide-react";

type FieldTask = {
  id: string;
  moduleTitle: string;
  description: string;
  mediaType?: string;
  mediaUrl?: string;
  createdAt?: string;
  user?: {
    fullName?: string;
    userRole?: string;
  };
};

type FieldTasksProps = {
  tasks?: FieldTask[];
};

export const FieldTasks: React.FC<FieldTasksProps> = ({ tasks: tasksProp }) => {
  const [tasks, setTasks] = useState<FieldTask[]>(tasksProp ?? []);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [comments, setComments] = useState<Record<string, string>>({});
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 3;

  useEffect(() => {
    if (tasksProp) {
      setTasks(tasksProp);
      setLoading(false);
      return;
    }

    const loadTasks = async () => {
      try {
        const data = await getFieldTasks();
        const normalized = Array.isArray(data) ? data : [data];
        setTasks(normalized);
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Failed to load field tasks";
        setError(message);
      } finally {
        setLoading(false);
      }
    };

    loadTasks();
  }, [tasksProp]);

  useEffect(() => {
    setCurrentPage(1);
  }, [tasks.length]);

  if (loading) {
    return <LoadingState message="Loading field tasks…" />;
  }

  if (error) {
    return <ErrorState message={error} />;
  }

  if (!tasks.length) {
    return <EmptyState message="No field tasks submitted yet." />;
  }

  const totalPages = Math.max(1, Math.ceil(tasks.length / pageSize));
  const startIndex = (currentPage - 1) * pageSize;
  const paginatedTasks = tasks.slice(startIndex, startIndex + pageSize);
  const from = startIndex + 1;
  const to = Math.min(startIndex + pageSize, tasks.length);

  const isVideo = (url: string, mediaType?: string) =>
    mediaType?.toLowerCase() === "video" || /\.(mp4|webm|mov|avi)$/i.test(url);

  const onCommentChange = (taskId: string, value: string) => {
    setComments((prev) => ({ ...prev, [taskId]: value }));
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {paginatedTasks.map((task) => (
          <article key={task.id} className="tu-card tu-card-accent-top overflow-hidden flex flex-col">
            <div className="tu-card-body flex-1">
              <div className="mb-4 flex items-start justify-between gap-3">
                <div>
                  <p className="text-lg font-bold text-slate-900">
                    {task.user?.fullName || "User"}
                  </p>
                  <span className="tu-badge tu-badge-green mt-2">
                    {task.user?.userRole || "Learner"}
                  </span>
                </div>
                <div className="flex items-center gap-1 text-xs text-slate-400">
                  <Calendar size={14} />
                  {task.createdAt ? new Date(task.createdAt).toLocaleDateString() : ""}
                </div>
              </div>

              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                Course
              </p>
              <p className="text-sm font-semibold text-slate-800 mb-4">
                {task.moduleTitle}
              </p>

              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                Description
              </p>
              <p className="text-sm text-slate-600 leading-relaxed mb-4">
                {task.description}
              </p>

              {task.mediaUrl ? (
                <div className="mb-4 rounded-xl overflow-hidden border border-[var(--border)]">
                  {isVideo(task.mediaUrl, task.mediaType) ? (
                    <video
                      src={task.mediaUrl}
                      controls
                      className="h-40 w-full object-cover bg-black"
                    />
                  ) : (
                    <img
                      src={task.mediaUrl}
                      alt="Field task upload"
                      className="h-40 w-full object-cover"
                    />
                  )}
                </div>
              ) : null}

              <div className="space-y-2">
                <label
                  htmlFor={`hr-comment-${task.id}`}
                  className="tu-label flex items-center gap-1.5"
                >
                  <MessageSquare size={14} className="text-brand-green" />
                  HR Manager Comment
                </label>
                <textarea
                  id={`hr-comment-${task.id}`}
                  value={comments[task.id] ?? ""}
                  onChange={(e) => onCommentChange(task.id, e.target.value)}
                  rows={3}
                  placeholder="Write feedback for this learner…"
                  className="tu-textarea"
                />
              </div>
            </div>
          </article>
        ))}
      </div>

      <div className="tu-card tu-table-footer">
        <p>
          Showing {from}–{to} of {tasks.length}
        </p>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
            disabled={currentPage === 1}
            className="tu-btn tu-btn-secondary tu-btn-sm disabled:opacity-50"
          >
            Prev
          </button>
          <span className="min-w-20 text-center">
            Page {currentPage} / {totalPages}
          </span>
          <button
            type="button"
            onClick={() =>
              setCurrentPage((prev) => Math.min(prev + 1, totalPages))
            }
            disabled={currentPage === totalPages}
            className="tu-btn tu-btn-secondary tu-btn-sm disabled:opacity-50"
          >
            Next
          </button>
        </div>
      </div>
    </div>
  );
};
