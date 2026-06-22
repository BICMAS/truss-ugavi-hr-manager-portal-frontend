import { tryDemoLogin } from '@/utils/auth';
import { API_BASE_URL, USE_DEMO_DATA } from '@/config/appConfig';

export async function login(email: string, password: string) {
  const demoSession = tryDemoLogin(email, password);
  if (demoSession) {
    return demoSession;
  }

  if (USE_DEMO_DATA) {
    throw new Error('Demo mode is enabled. Use the demo credentials on the login page.');
  }

  const response = await fetch(`${API_BASE_URL}/auth/login`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ email, password }),
  });

  const text = await response.text();

  if (!text) {
    throw new Error('Empty response from server');
  }

  let data;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error('Invalid JSON response');
  }

  if (!response.ok) {
    throw new Error(data.message || 'Login failed, invalid credentials');
  }

  return data;
}
