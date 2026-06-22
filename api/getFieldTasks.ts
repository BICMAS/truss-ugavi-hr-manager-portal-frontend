import { getAccessToken, isDemoMode } from "../utils/auth";
import { FIELD_TASKS_BASE_URL } from "../config/appConfig";
import { getDemoApiResponse } from "./demoData";

export async function getFieldTasks() {
  if (isDemoMode()) {
    return getDemoApiResponse("/field-tasks", "GET");
  }

  const token = getAccessToken();
  if (!token) throw new Error("No access token");

  const res = await fetch(`${FIELD_TASKS_BASE_URL}/api/v1/field-tasks`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(text || "Failed to fetch field tasks");
  }

  const data = await res.json();
  return data.data ?? data;
}