import { getAccessToken, isDemoMode } from "../utils/auth";
import { getDemoApiResponse } from "./demoData";

const API_BASE =
  "https://bicmas-academy-main-backend-production.up.railway.app/api/v1";

export async function awardPointsToLearner(learnerId: string, points: number) {
  if (isDemoMode()) {
    return getDemoApiResponse("/rewards/award", "POST");
  }

  const token = getAccessToken();
  if (!token) throw new Error("Not authenticated");

  const res = await fetch(`${API_BASE}/rewards/award`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ learnerId, points }),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(text || "Failed to award points");
  }

  const data = await res.json().catch(() => null);
  return data?.data ?? data ?? null;
}

