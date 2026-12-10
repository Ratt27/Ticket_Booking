import { ArrowRight, Lock, Mail, Sparkles, Ticket, User } from 'lucide-react';
import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';

export function AuthPage() {
  const { login, register } = useAuth();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      if (mode === 'login') {
        await login(email, password);
      } else {
        await register(name, email, password);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setSubmitting(false);
    }
  };

  const quickLogin = async (demoEmail: string, demoPass: string) => {
    setError(null);
    setMode('login');
    setEmail(demoEmail);
    setPassword(demoPass);
    setSubmitting(true);
    try {
      await login(demoEmail, demoPass);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Demo login failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#FAF8F5] px-4 py-12">
      <div className="pointer-events-none absolute -top-40 left-1/4 h-96 w-96 rounded-full bg-[#C85A32]/10 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-40 right-1/4 h-96 w-96 rounded-full bg-[#E2DDD5]/60 blur-3xl" />

      <div className="relative w-full max-w-md">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-[12px] bg-[#C85A32] shadow-[0_4px_20px_rgba(200,90,50,0.28)]">
            <Ticket className="h-7 w-7 text-[#FFFFFF]" strokeWidth={1.75} />
          </div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-[#1F1D1A]">EventHub</h1>
          <p className="mt-2 text-sm text-[#6E685F]">
            Boutique box office for concerts, conferences, sports, and live theatre.
          </p>
        </div>

        <div className="rounded-[12px] border border-[#E2DDD5] bg-[#F2EFE9] p-6 shadow-[0_4px_20px_rgba(31,29,26,0.06)] sm:p-8">
          <div className="mb-6 grid grid-cols-2 rounded-[8px] border border-[#E2DDD5] bg-[#FAF8F5] p-1">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
              }}
              className={`rounded-[8px] py-2 text-sm font-semibold transition-colors duration-150 ${
                mode === 'login'
                  ? 'bg-[#C85A32] text-[#FFFFFF] shadow-sm'
                  : 'text-[#6E685F] hover:text-[#1F1D1A]'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError(null);
              }}
              className={`rounded-[8px] py-2 text-sm font-semibold transition-colors duration-150 ${
                mode === 'register'
                  ? 'bg-[#C85A32] text-[#FFFFFF] shadow-sm'
                  : 'text-[#6E685F] hover:text-[#1F1D1A]'
              }`}
            >
              Create Account
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <div>
                <label htmlFor="auth-name" className="mb-1.5 block text-xs font-medium text-[#1F1D1A]">
                  Full Name
                </label>
                <div className="relative">
                  <User
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6E685F]"
                    strokeWidth={1.75}
                  />
                  <input
                    id="auth-name"
                    type="text"
                    required
                    placeholder="Alex Rivera"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full rounded-[8px] border border-[#E2DDD5] bg-[#FAF8F5] py-2.5 pl-10 pr-3 text-sm text-[#1F1D1A] placeholder-[#6E685F]/75 focus:border-[#C85A32] focus:outline-none focus:ring-1 focus:ring-[#C85A32]"
                  />
                </div>
              </div>
            )}

            <div>
              <label htmlFor="auth-email" className="mb-1.5 block text-xs font-medium text-[#1F1D1A]">
                Email Address
              </label>
              <div className="relative">
                <Mail
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6E685F]"
                  strokeWidth={1.75}
                />
                <input
                  id="auth-email"
                  type="email"
                  required
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-[8px] border border-[#E2DDD5] bg-[#FAF8F5] py-2.5 pl-10 pr-3 text-sm text-[#1F1D1A] placeholder-[#6E685F]/75 focus:border-[#C85A32] focus:outline-none focus:ring-1 focus:ring-[#C85A32]"
                />
              </div>
            </div>

            <div>
              <label htmlFor="auth-password" className="mb-1.5 block text-xs font-medium text-[#1F1D1A]">
                Password
              </label>
              <div className="relative">
                <Lock
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6E685F]"
                  strokeWidth={1.75}
                />
                <input
                  id="auth-password"
                  type="password"
                  required
                  minLength={6}
                  placeholder="At least 6 characters"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-[8px] border border-[#E2DDD5] bg-[#FAF8F5] py-2.5 pl-10 pr-3 text-sm text-[#1F1D1A] placeholder-[#6E685F]/75 focus:border-[#C85A32] focus:outline-none focus:ring-1 focus:ring-[#C85A32]"
                />
              </div>
            </div>

            {error && (
              <p
                role="alert"
                className="rounded-[8px] border border-[#B43C2E]/35 bg-[#B43C2E]/10 px-3.5 py-2.5 text-sm font-medium text-[#8A261B]"
              >
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-[8px] bg-[#C85A32] py-2.5 text-sm font-semibold text-[#FFFFFF] shadow-sm shadow-[#C85A32]/25 transition-colors duration-150 hover:bg-[#A84724] disabled:opacity-60"
            >
              <span>
                {submitting
                  ? 'Please wait...'
                  : mode === 'login'
                  ? 'Sign In to EventHub'
                  : 'Create Account'}
              </span>
              <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
            </button>
          </form>

          <div className="mt-6 border-t border-dashed border-[#D6CFC3] pt-5">
            <div className="mb-2.5 flex items-center gap-1.5 text-xs font-medium text-[#6E685F]">
              <Sparkles className="h-3.5 w-3.5 text-[#C85A32]" strokeWidth={1.75} />
              <span>Quick Demo Access (Seeded Accounts)</span>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={submitting}
                onClick={() => quickLogin('alex@eventhub.com', 'User@123')}
                className="rounded-[8px] border border-[#E2DDD5] bg-[#FAF8F5] px-3 py-2 text-xs font-semibold text-[#1F1D1A] transition-colors duration-150 hover:border-[#C85A32]/50 hover:bg-[#EAE4DB]"
              >
                Demo User
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => quickLogin('admin@eventhub.com', 'Admin@123')}
                className="rounded-[8px] border border-[#C85A32]/35 bg-[#C85A32]/10 px-3 py-2 text-xs font-semibold text-[#8F3718] transition-colors duration-150 hover:bg-[#C85A32]/20"
              >
                Demo Admin
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
