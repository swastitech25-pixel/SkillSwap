import React, { useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Mail,
  ShieldCheck,
  Sparkles,
  User,
  Users,
  X,
} from 'lucide-react';
import { supabaseBrowser } from '../lib/supabaseClient.ts';
import { api, setApiAccessToken } from '../lib/api.ts';
import { SkillSwapLogo } from './BrandLogo.tsx';

export type AuthMode = 'login' | 'signup' | 'forgot' | 'recovery';

interface AuthViewProps {
  initialMode?: AuthMode;
  supabaseAuthConfigured: boolean;
  onAuthenticated: (memberId: string, message: string) => Promise<void> | void;
  onContinueDemo: () => void;
  onClose?: () => void;
}

const DEPARTMENTS = [
  'Computer Science',
  'Interaction Design',
  'Applied Mathematics',
  'Business & Strategy',
  'Modern Languages & Media',
  'Music & Audio Arts',
  'Engineering',
];

export const AuthView: React.FC<AuthViewProps> = ({
  initialMode = 'login',
  supabaseAuthConfigured,
  onAuthenticated,
  onContinueDemo,
  onClose,
}) => {
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [studentId, setStudentId] = useState('');
  const [department, setDepartment] = useState(DEPARTMENTS[0]);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  const authAvailable = Boolean(supabaseAuthConfigured && supabaseBrowser);

  const clearFeedback = () => {
    setErrorMsg(null);
    setInfoMsg(null);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    clearFeedback();
    if (!authAvailable || !supabaseBrowser) {
      setErrorMsg('Supabase Authentication is not configured in this environment yet.');
      return;
    }
    if (!email.trim() || !password) {
      setErrorMsg('Please enter both your email address and password.');
      return;
    }

    setSubmitting(true);
    try {
      const { data, error } = await supabaseBrowser.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (error) throw error;
      if (!data.session?.access_token) {
        throw new Error('No active session returned. Please verify your email first.');
      }
      setApiAccessToken(data.session.access_token);
      const synced = await api.syncAuthProfile();
      await onAuthenticated(synced.memberId, 'Signed in to your SkillSwap student account.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    clearFeedback();
    if (!authAvailable || !supabaseBrowser) {
      setErrorMsg('Supabase Authentication is not configured in this environment yet.');
      return;
    }
    if (name.trim().length < 2) {
      setErrorMsg('Please enter your full name (at least 2 characters).');
      return;
    }
    if (!email.trim().includes('@')) {
      setErrorMsg('Please enter a valid student email address.');
      return;
    }
    if (studentId.trim().length < 3) {
      setErrorMsg('Please enter your campus Student ID.');
      return;
    }
    if (password.length < 8) {
      setErrorMsg('Password must be at least 8 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const { data, error } = await supabaseBrowser.auth.signUp({
        email: email.trim(),
        password,
        options: {
          emailRedirectTo: window.location.origin,
          data: {
            name: name.trim(),
            student_id: studentId.trim(),
            department,
          },
        },
      });
      if (error) throw error;

      if (data.session?.access_token) {
        setApiAccessToken(data.session.access_token);
        const synced = await api.syncAuthProfile({
          name: name.trim(),
          studentId: studentId.trim(),
          department,
        });
        await onAuthenticated(
          synced.memberId,
          'Account created! You start with 10 time credits.',
        );
      } else {
        setInfoMsg(
          `Confirmation email sent to ${email.trim()}. Verify your inbox link, then log in to finish setting up your profile.`,
        );
        setMode('login');
        setPassword('');
        setConfirmPassword('');
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to register account.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    clearFeedback();
    if (!authAvailable || !supabaseBrowser) {
      setErrorMsg('Supabase Authentication is not configured in this environment yet.');
      return;
    }
    if (!email.trim().includes('@')) {
      setErrorMsg('Enter the email address associated with your account.');
      return;
    }

    setSubmitting(true);
    try {
      const { error } = await supabaseBrowser.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: window.location.origin,
      });
      if (error) throw error;
      setInfoMsg(
        `Password reset instructions sent to ${email.trim()}. Follow the link in your email to choose a new password.`,
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not send password reset email.');
    } finally {
      setSubmitting(false);
    }
  };

  const handlePasswordRecovery = async (e: React.FormEvent) => {
    e.preventDefault();
    clearFeedback();
    if (!supabaseBrowser) return;
    if (password.length < 8) {
      setErrorMsg('New password must be at least 8 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const { data, error } = await supabaseBrowser.auth.updateUser({ password });
      if (error) throw error;
      const { data: sessData } = await supabaseBrowser.auth.getSession();
      if (sessData.session?.access_token) {
        setApiAccessToken(sessData.session.access_token);
        const synced = await api.syncAuthProfile();
        await onAuthenticated(synced.memberId, 'Password updated successfully.');
      } else if (data.user) {
        setInfoMsg('Password updated. You can now sign in with your new password.');
        setMode('login');
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to update password.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1C1C1A]/55 p-4 backdrop-blur-xs overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-dialog-title"
    >
      <div className="relative my-auto grid w-full max-w-4xl overflow-hidden rounded-3xl border border-[#E6E2D8] bg-white shadow-2xl dark:border-[#2E3431] dark:bg-[#1C201E] lg:grid-cols-12">
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close authentication modal"
            className="absolute top-4 right-4 z-10 inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#E6E2D8] bg-white/90 text-[#66645E] transition hover:text-[#1C1C1A] dark:border-[#2E3431] dark:bg-[#242927] dark:text-[#A6A39B] dark:hover:text-[#F3F1EC]"
          >
            <X className="h-4 w-4" />
          </button>
        )}

        {/* Left Editorial Column */}
        <div className="flex flex-col justify-between border-b border-[#E6E2D8] bg-[#FAF8F5] p-7 dark:border-[#2E3431] dark:bg-[#161A18] lg:col-span-5 lg:border-r lg:border-b-0 lg:p-9">
          <div>
            <SkillSwapLogo variant="full" size="lg" showTagline />
            <h2
              id="auth-dialog-title"
              className="mt-8 font-display text-2xl font-semibold tracking-tight text-[#1C1C1A] dark:text-[#F3F1EC] sm:text-3xl"
            >
              Learn together through shared time, not tuition.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#66645E] dark:text-[#A6A39B]">
              Sign in to sync your personal workshops, saved skills, weekly learning goals, and
              time-credit ledger across devices.
            </p>

            <div className="mt-7 space-y-3">
              {[
                {
                  icon: ShieldCheck,
                  title: 'Protected Student Identity',
                  desc: 'Authenticated via Supabase Auth with private per-member preferences.',
                },
                {
                  icon: Sparkles,
                  title: 'Personalized Discovery',
                  desc: 'Recommendations adapt to your favourite topics and availability.',
                },
                {
                  icon: Users,
                  title: 'Instant Demo Exploration',
                  desc: 'Want to preview immediately? Switch into any demo campus member.',
                },
              ].map((item) => (
                <div
                  key={item.title}
                  className="flex items-start gap-3 rounded-2xl border border-[#E6E2D8] bg-white p-3.5 dark:border-[#2E3431] dark:bg-[#1C201E]"
                >
                  <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#1E3F35]/10 text-[#1E3F35] dark:bg-[#7FD1B2]/15 dark:text-[#7FD1B2]">
                    <item.icon className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-[#1C1C1A] dark:text-[#F3F1EC]">
                      {item.title}
                    </p>
                    <p className="mt-0.5 text-xs text-[#66645E] dark:text-[#A6A39B]">
                      {item.desc}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-7 pt-5 border-t border-[#E6E2D8] dark:border-[#2E3431]">
            <button
              type="button"
              onClick={onContinueDemo}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#1E3F35]/25 bg-white px-4 py-2.5 text-sm font-semibold text-[#1E3F35] transition hover:bg-[#1E3F35]/5 dark:border-[#7FD1B2]/30 dark:bg-[#242927] dark:text-[#7FD1B2] dark:hover:bg-[#7FD1B2]/10"
            >
              <Users className="h-4 w-4" />
              Continue as Demo Member
            </button>
            <p className="mt-2 text-center text-[11px] text-[#66645E] dark:text-[#A6A39B]">
              Explores shared demo profiles with zero registration required.
            </p>
          </div>
        </div>

        {/* Right Interactive Auth Form */}
        <div className="p-7 lg:col-span-7 lg:p-9">
          {mode !== 'recovery' && (
            <div className="inline-flex rounded-xl border border-[#E6E2D8] bg-[#FAF8F5] p-1 dark:border-[#2E3431] dark:bg-[#141716]">
              {(
                [
                  { id: 'login', label: 'Log In' },
                  { id: 'signup', label: 'Create Account' },
                  { id: 'forgot', label: 'Reset Password' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setMode(tab.id);
                    clearFeedback();
                  }}
                  className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                    mode === tab.id
                      ? 'bg-[#1E3F35] text-white shadow-xs dark:bg-[#2A584A]'
                      : 'text-[#66645E] hover:text-[#1C1C1A] dark:text-[#A6A39B] dark:hover:text-[#F3F1EC]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          )}

          {!authAvailable && (
            <div className="mt-5 rounded-2xl border border-[#D96B43]/35 bg-[#D96B43]/8 p-4 text-xs text-[#8A3B1E] dark:border-[#E47E58]/40 dark:bg-[#E47E58]/10 dark:text-[#F4B49D]">
              <p className="font-semibold">Supabase Auth Credentials Required for Real Accounts</p>
              <p className="mt-1 leading-relaxed">
                This preview currently runs in persistent demo mode. Add{' '}
                <code className="font-mono">VITE_SUPABASE_URL</code>,{' '}
                <code className="font-mono">VITE_SUPABASE_ANON_KEY</code>,{' '}
                <code className="font-mono">SUPABASE_URL</code>, and{' '}
                <code className="font-mono">SUPABASE_SERVICE_ROLE_KEY</code> to enable real
                registration and sign-in, or click <strong>Continue as Demo Member</strong>.
              </p>
            </div>
          )}

          {errorMsg && (
            <div
              role="alert"
              className="mt-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200"
            >
              {errorMsg}
            </div>
          )}

          {infoMsg && (
            <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-900 dark:border-emerald-900/50 dark:bg-emerald-950/35 dark:text-emerald-200">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{infoMsg}</span>
            </div>
          )}

          {mode === 'login' && (
            <form onSubmit={handleLogin} className="mt-6 space-y-4">
              <div>
                <h3 className="font-display text-xl font-semibold text-[#1C1C1A] dark:text-[#F3F1EC]">
                  Welcome back
                </h3>
                <p className="mt-1 text-xs text-[#66645E] dark:text-[#A6A39B]">
                  Sign in with your verified student email and password.
                </p>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#1C1C1A] dark:text-[#F3F1EC]">
                  Student Email
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute top-3 left-3.5 h-4 w-4 text-[#66645E]" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@university.edu"
                    className="w-full rounded-xl border border-[#E6E2D8] bg-[#FAF8F5] py-2.5 pr-4 pl-10 text-sm text-[#1C1C1A] outline-none focus:border-[#1E3F35] focus:bg-white dark:border-[#2E3431] dark:bg-[#141716] dark:text-[#F3F1EC]"
                  />
                </div>
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label className="text-xs font-semibold text-[#1C1C1A] dark:text-[#F3F1EC]">
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setMode('forgot');
                      clearFeedback();
                    }}
                    className="text-xs font-medium text-[#D96B43] hover:underline"
                  >
                    Forgot password?
                  </button>
                </div>
                <div className="relative">
                  <Lock className="pointer-events-none absolute top-3 left-3.5 h-4 w-4 text-[#66645E]" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full rounded-xl border border-[#E6E2D8] bg-[#FAF8F5] py-2.5 pr-10 pl-10 text-sm text-[#1C1C1A] outline-none focus:border-[#1E3F35] focus:bg-white dark:border-[#2E3431] dark:bg-[#141716] dark:text-[#F3F1EC]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute top-2.5 right-3 text-[#66645E] hover:text-[#1C1C1A] dark:text-[#A6A39B]"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting || !authAvailable}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#1E3F35] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#163028] disabled:cursor-not-allowed disabled:opacity-50 dark:bg-[#2A584A]"
              >
                {submitting ? 'Signing in...' : 'Log In to SkillSwap'}
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>
          )}

          {mode === 'signup' && (
            <form onSubmit={handleSignUp} className="mt-6 space-y-3.5">
              <div>
                <h3 className="font-display text-xl font-semibold text-[#1C1C1A] dark:text-[#F3F1EC]">
                  Create your student account
                </h3>
                <p className="mt-1 text-xs text-[#66645E] dark:text-[#A6A39B]">
                  Start with 10 free time credits to book your first peer sessions.
                </p>
              </div>

              <div className="grid gap-3.5 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#1C1C1A] dark:text-[#F3F1EC]">
                    Full Name
                  </label>
                  <div className="relative">
                    <User className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-[#66645E]" />
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. Maya Patel"
                      className="w-full rounded-xl border border-[#E6E2D8] bg-[#FAF8F5] py-2 pr-3 pl-9 text-sm text-[#1C1C1A] outline-none focus:border-[#1E3F35] focus:bg-white dark:border-[#2E3431] dark:bg-[#141716] dark:text-[#F3F1EC]"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#1C1C1A] dark:text-[#F3F1EC]">
                    Student ID
                  </label>
                  <input
                    type="text"
                    required
                    value={studentId}
                    onChange={(e) => setStudentId(e.target.value)}
                    placeholder="e.g. CS2026-042"
                    className="w-full rounded-xl border border-[#E6E2D8] bg-[#FAF8F5] px-3.5 py-2 text-sm text-[#1C1C1A] outline-none focus:border-[#1E3F35] focus:bg-white dark:border-[#2E3431] dark:bg-[#141716] dark:text-[#F3F1EC]"
                  />
                </div>
              </div>

              <div className="grid gap-3.5 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#1C1C1A] dark:text-[#F3F1EC]">
                    Student Email
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="maya@university.edu"
                    className="w-full rounded-xl border border-[#E6E2D8] bg-[#FAF8F5] px-3.5 py-2 text-sm text-[#1C1C1A] outline-none focus:border-[#1E3F35] focus:bg-white dark:border-[#2E3431] dark:bg-[#141716] dark:text-[#F3F1EC]"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#1C1C1A] dark:text-[#F3F1EC]">
                    Department
                  </label>
                  <select
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    className="w-full rounded-xl border border-[#E6E2D8] bg-[#FAF8F5] px-3 py-2 text-sm text-[#1C1C1A] outline-none focus:border-[#1E3F35] focus:bg-white dark:border-[#2E3431] dark:bg-[#141716] dark:text-[#F3F1EC]"
                  >
                    {DEPARTMENTS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid gap-3.5 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#1C1C1A] dark:text-[#F3F1EC]">
                    Password (min 8 chars)
                  </label>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={8}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Create a strong password"
                    className="w-full rounded-xl border border-[#E6E2D8] bg-[#FAF8F5] px-3.5 py-2 text-sm text-[#1C1C1A] outline-none focus:border-[#1E3F35] focus:bg-white dark:border-[#2E3431] dark:bg-[#141716] dark:text-[#F3F1EC]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#1C1C1A] dark:text-[#F3F1EC]">
                    Confirm Password
                  </label>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={8}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Repeat password"
                    className="w-full rounded-xl border border-[#E6E2D8] bg-[#FAF8F5] px-3.5 py-2 text-sm text-[#1C1C1A] outline-none focus:border-[#1E3F35] focus:bg-white dark:border-[#2E3431] dark:bg-[#141716] dark:text-[#F3F1EC]"
                  />
                </div>
              </div>

              <label className="inline-flex items-center gap-2 text-xs text-[#66645E] dark:text-[#A6A39B]">
                <input
                  type="checkbox"
                  checked={showPassword}
                  onChange={(e) => setShowPassword(e.target.checked)}
                  className="rounded border-[#E6E2D8] accent-[#1E3F35]"
                />
                Show passwords while typing
              </label>

              <button
                type="submit"
                disabled={submitting || !authAvailable}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#D96B43] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#C25A34] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {submitting ? 'Creating Account...' : 'Create Student Account'}
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>
          )}

          {mode === 'forgot' && (
            <form onSubmit={handleForgotPassword} className="mt-6 space-y-4">
              <div>
                <h3 className="font-display text-xl font-semibold text-[#1C1C1A] dark:text-[#F3F1EC]">
                  Reset your password
                </h3>
                <p className="mt-1 text-xs text-[#66645E] dark:text-[#A6A39B]">
                  We will send a secure password recovery link to your registered email address.
                </p>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#1C1C1A] dark:text-[#F3F1EC]">
                  Registered Student Email
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute top-3 left-3.5 h-4 w-4 text-[#66645E]" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@university.edu"
                    className="w-full rounded-xl border border-[#E6E2D8] bg-[#FAF8F5] py-2.5 pr-4 pl-10 text-sm text-[#1C1C1A] outline-none focus:border-[#1E3F35] focus:bg-white dark:border-[#2E3431] dark:bg-[#141716] dark:text-[#F3F1EC]"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting || !authAvailable}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#1E3F35] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#163028] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <KeyRound className="h-4 w-4" />
                {submitting ? 'Sending link...' : 'Send Recovery Email'}
              </button>
            </form>
          )}

          {mode === 'recovery' && (
            <form onSubmit={handlePasswordRecovery} className="mt-6 space-y-4">
              <div>
                <h3 className="font-display text-xl font-semibold text-[#1C1C1A] dark:text-[#F3F1EC]">
                  Choose a new password
                </h3>
                <p className="mt-1 text-xs text-[#66645E] dark:text-[#A6A39B]">
                  Enter a new password (minimum 8 characters) to complete account recovery.
                </p>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#1C1C1A] dark:text-[#F3F1EC]">
                  New Password
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-xl border border-[#E6E2D8] bg-[#FAF8F5] px-3.5 py-2.5 text-sm text-[#1C1C1A] outline-none focus:border-[#1E3F35] dark:border-[#2E3431] dark:bg-[#141716] dark:text-[#F3F1EC]"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#1C1C1A] dark:text-[#F3F1EC]">
                  Confirm New Password
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full rounded-xl border border-[#E6E2D8] bg-[#FAF8F5] px-3.5 py-2.5 text-sm text-[#1C1C1A] outline-none focus:border-[#1E3F35] dark:border-[#2E3431] dark:bg-[#141716] dark:text-[#F3F1EC]"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#1E3F35] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#163028] disabled:opacity-50"
              >
                {submitting ? 'Updating...' : 'Save New Password'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
