import {
  DEMO_ACCESS_TOKEN,
  DEMO_REFRESH_TOKEN,
  DEMO_USER,
  isDemoCredentials,
} from "@/config/demoAccount";
import { USE_DEMO_DATA } from "@/config/appConfig";

const ACCESS_TOKEN_KEY = "truss_ugavi_access_token";
const REFRESH_TOKEN_KEY = "truss_ugavi_refresh_token";
const USER_KEY = "user";
const DEMO_MODE_KEY = "truss_ugavi_demo_mode";

export function saveAuth(
  accessToken: string,
  refreshToken: string,
  user?: unknown,
) {
  localStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
  localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
  localStorage.setItem(DEMO_MODE_KEY, "false");
  if (user) {
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  }
}

export function saveDemoAuth() {
  localStorage.setItem(ACCESS_TOKEN_KEY, DEMO_ACCESS_TOKEN);
  localStorage.setItem(REFRESH_TOKEN_KEY, DEMO_REFRESH_TOKEN);
  localStorage.setItem(USER_KEY, JSON.stringify(DEMO_USER));
  localStorage.setItem(DEMO_MODE_KEY, "true");
}

/** Demo data is active for the whole app or for a demo login session. */
export function isDemoMode(): boolean {
  if (USE_DEMO_DATA) return true;
  return localStorage.getItem(DEMO_MODE_KEY) === "true";
}

export function ensureDemoSession() {
  saveDemoAuth();
}

export function clearAuth() {
  localStorage.removeItem(ACCESS_TOKEN_KEY);
  localStorage.removeItem(REFRESH_TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
  localStorage.removeItem(DEMO_MODE_KEY);
}

export function getAccessToken() {
  return localStorage.getItem(ACCESS_TOKEN_KEY);
}

export function tryDemoLogin(email: string, password: string) {
  if (USE_DEMO_DATA || isDemoCredentials(email, password)) {
    saveDemoAuth();
    return {
      accessToken: DEMO_ACCESS_TOKEN,
      refreshToken: DEMO_REFRESH_TOKEN,
      user: DEMO_USER,
    };
  }

  return null;
}

export const getCurrentUserName = () => {
  try {
    const raw = localStorage.getItem(USER_KEY);
    if (!raw) return "HR Admin";
    const user = JSON.parse(raw);
    return user.fullName || user.name || "HR Admin";
  } catch {
    return "HR Admin";
  }
};
