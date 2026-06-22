
import React, { useState } from 'react';
import { Lock, Mail, ArrowRight, Eye, EyeOff, Shield } from 'lucide-react';
import { login } from '@/api/auth';
import { saveAuth } from '@/utils/auth';
import { USE_DEMO_DATA } from "@/config/appConfig";
import { DEMO_EMAIL, DEMO_PASSWORD } from '@/config/demoAccount';
import { ButtonSpinner } from '@/components/ui/primitives';

interface LoginProps {
  onLogin: (user: any) => void;
}

export const Login: React.FC<LoginProps> = ({ onLogin }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fillDemoCredentials = () => {
    setEmail(DEMO_EMAIL);
    setPassword(DEMO_PASSWORD);
    setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    try {
      const data = await login(email, password);
      saveAuth(data.accessToken, data.refreshToken, data.user);
      onLogin(data.user);
    } catch (err: any) {
      setError(err.message || 'Login failed');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="tu-login-shell">
      <section className="tu-login-brand">
        <div className="tu-login-brand-content">
          <img
            src="/img/truss-ugavi-logo-white.png"
            alt="Truss Ugavi HR Manager"
            className="tu-logo tu-logo-on-dark max-w-[280px] mb-8 mx-auto"
          />
          <h1 className="text-3xl sm:text-4xl font-extrabold leading-tight mb-3">
            Truss Ugavi HR Manager
          </h1>
          <p className="text-lg text-white/80 mb-8 max-w-md">
            Admin portal for managing learners, courses, progress, and certificates.
          </p>
          <div className="flex flex-wrap gap-3 justify-center">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-sm font-medium">
              <Shield size={16} className="text-brand-yellow" />
              Secure access
            </span>
            <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-sm font-medium">
              Real-time tracking
            </span>
          </div>
        </div>
      </section>

      <section className="tu-login-form-panel">
        <div className="tu-login-card">
          <div className="tu-login-mobile-logo">
            <img
              src="/img/truss-ugavi-logo-white.png"
              alt="Truss Ugavi HR Manager"
              className="tu-logo tu-logo-on-light"
            />
          </div>

          <div className="mb-8 text-center">
            <p className="text-sm font-bold uppercase tracking-[0.15em] text-brand-green mb-2">
              Admin Portal
            </p>
            <h2 className="text-2xl font-bold text-slate-900">Welcome back</h2>
            <p className="text-slate-500 mt-1">Sign in to manage your organization</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            {error && <div className="tu-alert-error">{error}</div>}

            <div>
              <label className="tu-label" htmlFor="email">Email address</label>
              <div className="tu-search-wrap">
                <Mail size={18} />
                <input
                  id="email"
                  type="email"
                  required
                  className="tu-input tu-input-with-icon"
                  placeholder="admin@trussugavi.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
            </div>

            <div>
              <label className="tu-label" htmlFor="password">Password</label>
              <div className="relative">
                <div className="tu-search-wrap">
                  <Lock size={18} />
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    className="tu-input tu-input-with-icon pr-12"
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="tu-btn tu-btn-primary w-full py-3"
            >
              {isLoading ? (
                <>
                  <ButtonSpinner /> Signing in…
                </>
              ) : (
                <>
                  Sign in
                  <ArrowRight size={18} className="text-brand-yellow" />
                </>
              )}
            </button>

            {USE_DEMO_DATA && (
            <div className="rounded-xl border border-brand-green/20 bg-brand-green/5 p-4 text-center">
              <p className="text-xs font-bold uppercase tracking-wide text-brand-green mb-2">
                Demo data mode
              </p>
              <p className="text-sm text-slate-600 mb-2">
                The app loads sample data until the backend is connected.
              </p>
              <p className="text-sm text-slate-600">
                <span className="font-semibold">{DEMO_EMAIL}</span>
                <br />
                Password: <span className="font-semibold">{DEMO_PASSWORD}</span>
              </p>
              <button
                type="button"
                onClick={fillDemoCredentials}
                className="tu-btn tu-btn-secondary tu-btn-sm mt-3"
              >
                Use demo credentials
              </button>
            </div>
            )}
          </form>

          <p className="text-center text-xs text-slate-400 mt-8">
            &copy; {new Date().getFullYear()} Truss Ugavi HR Manager. All rights reserved.
          </p>
        </div>
      </section>
    </div>
  );
};
