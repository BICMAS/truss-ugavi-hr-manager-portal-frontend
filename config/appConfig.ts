const DEFAULT_API_BASE =
  "https://bicmas-academy-main-backend-production.up.railway.app/api/v1";

/** When true, the app uses local demo data instead of the backend API. */
export const USE_DEMO_DATA = import.meta.env.VITE_USE_DEMO_DATA !== "false";

/** Backend API base URL (used when USE_DEMO_DATA is false). */
export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ?? DEFAULT_API_BASE;

export const FIELD_TASKS_BASE_URL = API_BASE_URL.replace(/\/api\/v1\/?$/, "");
