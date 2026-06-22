import { getAccessToken, isDemoMode } from "@/utils/auth";
import { API_BASE_URL } from "@/config/appConfig";
import { getDemoApiResponse } from "./demoData";

export { API_BASE_URL as API_BASE };

export async function authFetch(
  endpoint: string,
  options: RequestInit = {},
): Promise<unknown> {
  const method = options.method ?? "GET";

  if (isDemoMode()) {
    await new Promise((resolve) => setTimeout(resolve, 350));
    return getDemoApiResponse(endpoint, method);
  }

  const token = getAccessToken();
  if (!token) {
    throw new Error("Not authenticated");
  }

  const res = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers: {
      ...(options.headers || {}),
      Authorization: `Bearer ${token}`,
      ...(options.body ? { "Content-Type": "application/json" } : {}),
    },
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(
      (err as { message?: string }).message || "Request failed",
    );
  }

  const text = await res.text();
  if (!text) return null;

  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}
