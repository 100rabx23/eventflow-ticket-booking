import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Mail, ShieldCheck, Smartphone, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

type AuthMode = 'email' | 'mobile';

const DEMO_GOOGLE_ACCOUNTS = [
  { name: 'Rohan Sharma', email: 'rohan.sharma@gmail.com' },
  { name: 'Ananya Iyer', email: 'ananya.iyer@gmail.com' },
];

export function LoginPage() {
  const { login, sendOtp, verifyOtp, googleSignIn } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [mode, setMode] = useState<AuthMode>('email');

  // Email login state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Mobile OTP state
  const [phone, setPhone] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState('');
  const [otpName, setOtpName] = useState('');
  const [demoOtpHint, setDemoOtpHint] = useState<string | null>(null);
  const [resendTimer, setResendTimer] = useState(0);

  // Google picker modal
  const [googleModalOpen, setGoogleModalOpen] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (resendTimer <= 0) return;
    const id = setTimeout(() => setResendTimer((t) => t - 1), 1000);
    return () => clearTimeout(id);
  }, [resendTimer]);

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!email.trim() || !password) {
      setError('Please enter both your email and password.');
      return;
    }

    try {
      setLoading(true);
      await login(email.trim(), password);
      showToast('Signed in successfully!', 'success');
      navigate('/');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in');
    } finally {
      setLoading(false);
    }
  };

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const cleaned = phone.replace(/[\s-]/g, '');
    if (!/^(\+91)?[6-9]\d{9}$/.test(cleaned)) {
      setError('Please enter a valid 10-digit Indian mobile number.');
      return;
    }

    try {
      setLoading(true);
      const res = await sendOtp(cleaned);
      setOtpSent(true);
      setDemoOtpHint(res.demoOtp);
      setResendTimer(30);
      showToast(`Demo OTP sent to ${res.phone}: ${res.demoOtp}`, 'info');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to send OTP');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!/^\d{6}$/.test(otp.trim())) {
      setError('Please enter the 6-digit OTP code.');
      return;
    }

    try {
      setLoading(true);
      await verifyOtp(phone, otp.trim(), otpName.trim() || undefined);
      showToast('Mobile number verified! Welcome to EventFlow.', 'success');
      navigate('/');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid or expired OTP');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleAccountSelect = async (account: {
    name: string;
    email: string;
  }) => {
    setError(null);
    try {
      setLoading(true);
      await googleSignIn(account.email, account.name);
      setGoogleModalOpen(false);
      showToast(`Signed in as ${account.name} via Google`, 'success');
      navigate('/');
    } catch (err) {
      setGoogleModalOpen(false);
      setError(err instanceof Error ? err.message : 'Google Sign-In failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col justify-center bg-[#F5F5F7] px-4 py-10 sm:px-6 lg:px-8">
      <div className="animate-fade-in-up mx-auto w-full max-w-md">
        <div className="mb-7 flex flex-col items-center text-center">
          <img
            src={`${import.meta.env.BASE_URL}logo.jpg`}
            alt="EventFlow logo"
            className="h-14 w-14 rounded-2xl object-cover shadow-md ring-1 ring-slate-200"
          />
          <h1 className="mt-4 text-2xl font-bold tracking-tight text-slate-900">
            Welcome to Event<span className="text-[#F84464]">Flow</span>
          </h1>
          <p className="mt-1.5 text-sm text-slate-500">
            Sign in with Email, Mobile OTP (+91), or Google to book live shows.
          </p>
        </div>

        <div className="rounded-3xl border border-slate-200/90 bg-white p-7 shadow-sm">
          {/* Auth Method Switcher */}
          <div className="mb-6 grid grid-cols-2 gap-1.5 rounded-2xl bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => {
                setMode('email');
                setError(null);
              }}
              className={`flex items-center justify-center gap-2 rounded-xl py-2 text-xs font-semibold transition-all ${
                mode === 'email'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              <Mail className="h-3.5 w-3.5" />
              Email & Password
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('mobile');
                setError(null);
              }}
              className={`flex items-center justify-center gap-2 rounded-xl py-2 text-xs font-semibold transition-all ${
                mode === 'mobile'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              <Smartphone className="h-3.5 w-3.5" />
              Mobile OTP (+91)
            </button>
          </div>

          {mode === 'email' ? (
            <form onSubmit={handleEmailSubmit} className="space-y-4" noValidate>
              <div>
                <label
                  htmlFor="login-email"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Email address
                </label>
                <input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#F84464] focus:outline-none focus:ring-2 focus:ring-[#F84464]/20"
                />
              </div>

              <div>
                <label
                  htmlFor="login-password"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Password
                </label>
                <div className="relative mt-1.5">
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 pr-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#F84464] focus:outline-none focus:ring-2 focus:ring-[#F84464]/20"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              {error && (
                <div
                  role="alert"
                  className="animate-shake rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700"
                >
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-xl bg-[#F84464] px-4 py-2.5 text-sm font-semibold text-white transition-all hover:bg-[#E03454] active:scale-[0.99] disabled:opacity-60"
              >
                {loading ? 'Signing in...' : 'Sign in'}
              </button>

              {/* Quick Demo Account Fillers */}
              <div className="flex items-center justify-between gap-2 pt-1 text-[11px]">
                <button
                  type="button"
                  onClick={() => {
                    setEmail('alex@eventflow.io');
                    setPassword('User@12345');
                    setError(null);
                  }}
                  className="rounded-lg bg-slate-100 px-2.5 py-1 font-medium text-slate-600 hover:bg-slate-200"
                >
                  Demo Customer
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEmail('admin@eventflow.io');
                    setPassword('Admin@12345');
                    setError(null);
                  }}
                  className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 font-medium text-slate-600 hover:bg-slate-200"
                >
                  <ShieldCheck className="h-3 w-3 text-[#F84464]" />
                  Demo Admin
                </button>
              </div>
            </form>
          ) : !otpSent ? (
            <form onSubmit={handleSendOtp} className="space-y-4" noValidate>
              <div>
                <label
                  htmlFor="mobile-number"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Indian Mobile Number
                </label>
                <div className="mt-1.5 flex overflow-hidden rounded-xl border border-slate-200 focus-within:border-[#F84464] focus-within:ring-2 focus-within:ring-[#F84464]/20">
                  <span className="flex items-center bg-slate-50 px-3 text-sm font-semibold text-slate-600 border-r border-slate-200">
                    🇮🇳 +91
                  </span>
                  <input
                    id="mobile-number"
                    type="tel"
                    maxLength={10}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))}
                    placeholder="9876543210"
                    className="w-full px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
                  />
                </div>
              </div>

              {error && (
                <div
                  role="alert"
                  className="animate-shake rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700"
                >
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-xl bg-[#F84464] px-4 py-2.5 text-sm font-semibold text-white transition-all hover:bg-[#E03454] disabled:opacity-60"
              >
                {loading ? 'Sending OTP...' : 'Send 6-Digit OTP'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleVerifyOtp} className="space-y-4" noValidate>
              {demoOtpHint && (
                <div className="rounded-xl border border-blue-200 bg-blue-50 px-3.5 py-2.5 text-xs text-blue-800">
                  Demo SMS OTP for <strong>+91{phone}</strong>:{' '}
                  <code className="rounded bg-white px-1.5 py-0.5 font-mono font-bold">
                    {demoOtpHint}
                  </code>
                </div>
              )}

              <div>
                <label
                  htmlFor="otp-code"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Enter 6-Digit OTP
                </label>
                <input
                  id="otp-code"
                  type="text"
                  maxLength={6}
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                  placeholder="123456"
                  className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-center font-mono text-lg font-bold tracking-[0.4em] text-slate-900 focus:border-[#F84464] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="otp-name"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Your Name (for new users)
                </label>
                <input
                  id="otp-name"
                  type="text"
                  value={otpName}
                  onChange={(e) => setOtpName(e.target.value)}
                  placeholder="Priya Nair"
                  className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-900 focus:border-[#F84464] focus:outline-none"
                />
              </div>

              {error && (
                <div
                  role="alert"
                  className="animate-shake rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700"
                >
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-xl bg-[#F84464] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#E03454] disabled:opacity-60"
              >
                {loading ? 'Verifying...' : 'Verify & Continue'}
              </button>

              <div className="flex items-center justify-between text-xs text-slate-500">
                <button
                  type="button"
                  onClick={() => {
                    setOtpSent(false);
                    setOtp('');
                    setError(null);
                  }}
                  className="hover:text-slate-800"
                >
                  ← Change number
                </button>
                <button
                  type="button"
                  disabled={resendTimer > 0 || loading}
                  onClick={handleSendOtp}
                  className="font-semibold text-[#F84464] disabled:text-slate-400"
                >
                  {resendTimer > 0 ? `Resend in ${resendTimer}s` : 'Resend OTP'}
                </button>
              </div>
            </form>
          )}

          {/* Divider + Google Sign-In */}
          <div className="my-5 flex items-center gap-3">
            <div className="h-px flex-1 bg-slate-200" />
            <span className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
              or continue with
            </span>
            <div className="h-px flex-1 bg-slate-200" />
          </div>

          <button
            type="button"
            onClick={() => setGoogleModalOpen(true)}
            disabled={loading}
            className="flex w-full items-center justify-center gap-2.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50"
          >
            <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#EA4335"
                d="M12 10.2v3.9h5.4c-.2 1.3-1.5 3.9-5.4 3.9-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.7 3.4 14.6 2.5 12 2.5 6.8 2.5 2.5 6.8 2.5 12s4.3 9.5 9.5 9.5c5.5 0 9.1-3.9 9.1-9.3 0-.6-.1-1.1-.2-1.6H12z"
              />
            </svg>
            Continue with Google
          </button>

          <p className="mt-6 text-center text-sm text-slate-500">
            New to EventFlow?{' '}
            <Link
              to="/register"
              className="font-semibold text-[#F84464] hover:text-[#E03454]"
            >
              Create an account
            </Link>
          </p>
        </div>
      </div>

      {/* Google Account Picker Modal */}
      {googleModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <div className="animate-modal-pop w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">
                Choose a Google account
              </h2>
              <button
                type="button"
                onClick={() => setGoogleModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              Demo OAuth sign-in to continue to EventFlow
            </p>
            <div className="mt-4 space-y-2">
              {DEMO_GOOGLE_ACCOUNTS.map((acc) => (
                <button
                  key={acc.email}
                  type="button"
                  onClick={() => handleGoogleAccountSelect(acc)}
                  className="flex w-full items-center gap-3 rounded-xl border border-slate-200 p-3 text-left transition-colors hover:bg-slate-50"
                >
                  <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#F84464]/10 text-sm font-bold text-[#F84464]">
                    {acc.name[0]}
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      {acc.name}
                    </p>
                    <p className="text-xs text-slate-500">{acc.email}</p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
