export const DEMO_EMAIL = "demo@trussugavi.com";
export const DEMO_PASSWORD = "Demo123!";

export const DEMO_ACCESS_TOKEN = "demo-access-token";
export const DEMO_REFRESH_TOKEN = "demo-refresh-token";

export const DEMO_USER = {
  id: "demo-user-001",
  fullName: "Demo HR Admin",
  name: "Demo HR Admin",
  email: DEMO_EMAIL,
  userRole: "Admin",
  role: "Admin",
  department: "HR",
};

export function isDemoCredentials(email: string, password: string): boolean {
  return (
    email.trim().toLowerCase() === DEMO_EMAIL &&
    password === DEMO_PASSWORD
  );
}
