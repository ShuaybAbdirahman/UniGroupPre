import { ArrowRight, CalendarDays, IdCard, Lock, LockKeyhole, UserCheck } from 'lucide-react';
import { motion } from 'motion/react';
import { useState } from 'react';
import { loginStudentByModeApi } from '../services/api';
import type { LoginMode, PublicAppInfo, StudentWorkspace } from '../types/unigroup';
import { BrandLogo } from './BrandLogo';
import { CountdownBanner } from './CountdownBanner';

interface LoginViewProps {
  publicInfo: PublicAppInfo;
  onLoginSuccess: (workspace: StudentWorkspace) => void;
}

export function LoginView({ publicInfo, onLoginSuccess }: LoginViewProps) {
  const [loginMode, setLoginMode] = useState<LoginMode>('id');
  const [credential, setCredential] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isAppClosed = Boolean(publicInfo.appClosed);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (isAppClosed) {
      setError('The application is currently closed.');
      return;
    }
    const trimmed = credential.trim();
    if (!trimmed) {
      setError(
        loginMode === 'id'
          ? 'Enter your Student ID.'
          : 'Enter your Full Name.',
      );
      return;
    }

    setError(null);
    setIsSubmitting(true);
    try {
      const result = await loginStudentByModeApi(loginMode, trimmed);
      onLoginSuccess(result.workspace);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Invalid Student ID or Full Name.',
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-14">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-stretch">
        {/* Left: Sky Blue Course Card + Closed Status */}
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
          className="lg:col-span-7 somalia-hero-surface rounded-2xl p-6 sm:p-9 text-white flex flex-col justify-between gap-8 shadow-sm"
        >
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <BrandLogo size="sm" inverted />
              {isAppClosed ? (
                <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#DC2626] text-white text-sm font-extrabold uppercase tracking-wider shadow-xs">
                  <Lock className="w-4 h-4" aria-hidden="true" />
                  <span>App Closed</span>
                </span>
              ) : (
                <span className="text-sm font-extrabold text-yellow-300 uppercase tracking-wider">
                  Assignment Helper
                </span>
              )}
            </div>

            <div className="space-y-4">
              <p className="text-sm sm:text-base font-extrabold text-yellow-300">
                {publicInfo.courseInfo.title}
              </p>
              <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-white leading-tight">
                {publicInfo.courseInfo.assignmentTitle}
              </h1>

              <div className="pt-1">
                {isAppClosed ? (
                  <div className="inline-flex items-center gap-2.5 px-4 py-2.5 rounded-xl bg-[#DC2626] text-white text-sm sm:text-base font-extrabold shadow-xs">
                    <Lock className="w-5 h-5 shrink-0" aria-hidden="true" />
                    <span>Status: Closed</span>
                  </div>
                ) : (
                  <div className="inline-flex items-center gap-2.5 px-4 py-2.5 rounded-xl bg-yellow-300 text-slate-950 text-sm sm:text-base font-extrabold shadow-xs">
                    <CalendarDays className="w-5 h-5 text-[#1D4ED8] shrink-0" aria-hidden="true" />
                    <span>Assignment Due: Sunday, 20 Dec</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          <CountdownBanner
            deadlineIso={publicInfo.deadlineIso}
            tone="dark"
            forceClosed={isAppClosed}
          />
        </motion.section>

        {/* Right: App Closed Notice or Student Login */}
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, delay: 0.06, ease: [0.16, 1, 0.3, 1] }}
          className="lg:col-span-5 flex flex-col justify-center"
        >
          {isAppClosed ? (
            <div
              role="status"
              data-testid="app-closed-card"
              className="bg-white border-2 border-[#DC2626]/35 rounded-2xl p-6 sm:p-8 shadow-sm space-y-5 text-center"
            >
              <div className="w-16 h-16 mx-auto rounded-2xl bg-red-50 border-2 border-[#DC2626]/25 flex items-center justify-center">
                <Lock className="w-8 h-8 text-[#DC2626]" aria-hidden="true" />
              </div>

              <div className="space-y-2">
                <span className="inline-block px-3.5 py-1 rounded-lg bg-[#DC2626] text-white text-xs font-extrabold uppercase tracking-wider">
                  Closed
                </span>
                <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-950">
                  App Closed
                </h2>
              </div>

              <p className="text-base font-bold text-slate-700 leading-relaxed">
                This assignment app is now closed. Student login and group access are closed.
              </p>

              <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-sm font-extrabold text-[#DC2626]">
                Batch 11-A · Access Closed
              </div>
            </div>
          ) : (
            <div className="bg-white border-2 border-[#4189DD]/25 rounded-2xl p-6 sm:p-8 shadow-sm space-y-6">
              <div className="flex items-center justify-between gap-3">
                <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-950">
                  Student Login
                </h2>
                <LockKeyhole className="w-6 h-6 text-[#4189DD]" aria-hidden="true" />
              </div>

              <div
                role="tablist"
                aria-label="Choose sign-in method"
                className="grid grid-cols-2 gap-1.5 p-1.5 bg-blue-50 border border-blue-200 rounded-xl"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={loginMode === 'id'}
                  onClick={() => {
                    setLoginMode('id');
                    setCredential('');
                    setError(null);
                  }}
                  className={`relative flex items-center justify-center gap-2 py-3 px-3 text-sm sm:text-base font-extrabold rounded-lg transition-colors whitespace-nowrap min-h-[46px] ${
                    loginMode === 'id'
                      ? 'text-[#1D4ED8]'
                      : 'text-slate-700 hover:text-[#1D4ED8]'
                  }`}
                >
                  {loginMode === 'id' && (
                    <motion.span
                      layoutId="login-mode-pill"
                      transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                      className="absolute inset-0 bg-white rounded-lg shadow-xs border border-blue-200"
                    />
                  )}
                  <IdCard className="w-5 h-5 relative z-10 text-[#4189DD]" aria-hidden="true" />
                  <span className="relative z-10">Student ID</span>
                </button>

                <button
                  type="button"
                  role="tab"
                  aria-selected={loginMode === 'name'}
                  onClick={() => {
                    setLoginMode('name');
                    setCredential('');
                    setError(null);
                  }}
                  className={`relative flex items-center justify-center gap-2 py-3 px-3 text-sm sm:text-base font-extrabold rounded-lg transition-colors whitespace-nowrap min-h-[46px] ${
                    loginMode === 'name'
                      ? 'text-[#1D4ED8]'
                      : 'text-slate-700 hover:text-[#1D4ED8]'
                  }`}
                >
                  {loginMode === 'name' && (
                    <motion.span
                      layoutId="login-mode-pill"
                      transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                      className="absolute inset-0 bg-white rounded-lg shadow-xs border border-blue-200"
                    />
                  )}
                  <UserCheck className="w-5 h-5 relative z-10 text-[#4189DD]" aria-hidden="true" />
                  <span className="relative z-10">Full Name</span>
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-5">
                <div>
                  <label
                    htmlFor="private-credential-input"
                    className="block text-base font-extrabold text-slate-900 mb-2"
                  >
                    {loginMode === 'id' ? 'Student ID' : 'Full Name'}
                  </label>
                  <input
                    id="private-credential-input"
                    type="text"
                    value={credential}
                    onChange={(e) => {
                      setCredential(e.target.value);
                      if (error) setError(null);
                    }}
                    placeholder={loginMode === 'id' ? 'Student ID' : 'Full Name'}
                    autoComplete="off"
                    spellCheck={false}
                    className="w-full px-4 py-3.5 text-base font-bold bg-blue-50/40 border-2 border-blue-200 rounded-xl text-slate-950 placeholder:text-slate-400 placeholder:font-semibold focus:bg-white focus:outline-none focus:border-[#4189DD] transition-colors min-h-[52px]"
                  />
                </div>

                {error && (
                  <motion.div
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    role="alert"
                    className="text-sm sm:text-base font-extrabold text-white bg-[#DC2626] rounded-xl px-4 py-3.5"
                  >
                    {error}
                  </motion.div>
                )}

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full inline-flex items-center justify-center gap-2.5 px-5 py-3.5 text-base font-extrabold text-white bg-[#4189DD] hover:bg-blue-700 active:scale-[0.99] disabled:opacity-60 rounded-xl transition-all shadow-xs min-h-[52px]"
                >
                  <span>{isSubmitting ? 'Checking...' : 'Enter Group'}</span>
                  <ArrowRight className="w-5 h-5" aria-hidden="true" />
                </button>
              </form>
            </div>
          )}
        </motion.section>
      </div>
    </main>
  );
}
