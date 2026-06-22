import { getAccessToken, isDemoMode } from "../utils/auth";
import { demoProgress } from "./demoData";

const API_BASE =
  "https://bicmas-academy-main-backend-production.up.railway.app/api/v1";

async function fetchWithAuth(url: string) {
  if (isDemoMode()) {
    return demoProgress;
  }

  const token = getAccessToken();
  if (!token) throw new Error("No access token");

  const res = await fetch(url, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(text || "Failed to fetch progress tracking data");
  }

  const data = await res.json().catch(() => null);
  return data?.data ?? data ?? [];
}

export async function getLearnersCourseTracking() {
  return fetchWithAuth(`${API_BASE}/dashboard/hr/learners/course-tracking`);
}

export async function getLearnerCourseTrackingById(learnerId: string) {
  if (isDemoMode()) {
    return demoProgress.filter(
      (row) => row.userId === learnerId || row.learnerId === learnerId,
    );
  }

  return fetchWithAuth(
    `${API_BASE}/dashboard/hr/learners/${learnerId}/course-tracking`,
  );
}

