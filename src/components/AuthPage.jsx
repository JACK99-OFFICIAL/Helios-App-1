import { useEffect, useRef, useState } from 'react';
import {
  Calendar,
  Camera,
  CheckCircle2,
  Eye,
  EyeOff,
  Film,
  Lock,
  Mail,
  Server,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import { api, getApiBaseUrl, isNativeApp, setApiBaseUrl } from '../api';
import { HeliosLogo } from './HeliosLogo';

function GoogleLogo() {
  return (
    <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#EA4335"
        d="M12 10.2v3.9h5.4c-.2 1.3-1.5 3.9-5.4 3.9-3.2 0-5.9-2.7-5.9-6s2.7-6 5.9-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.7 3.4 14.6 2.5 12 2.5 6.8 2.5 2.5 6.8 2.5 12s4.3 9.5 9.5 9.5c5.5 0 9.1-3.9 9.1-9.3 0-.6-.1-1.1-.2-1.6H12z"
      />
      <path
        fill="#34A853"
        d="M3.6 7.3l3.2 2.4C7.7 7.7 9.7 6 12 6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.7 3.4 14.6 2.5 12 2.5c-3.7 0-6.9 2.1-8.4 4.8z"
      />
      <path
        fill="#FBBC05"
        d="M12 21.5c2.5 0 4.7-.8 6.3-2.3l-2.9-2.4c-.8.5-1.9.9-3.4.9-2.6 0-4.9-1.8-5.7-4.2l-3.2 2.5c1.5 3 4.7 5.5 8.9 5.5z"
      />
      <path
        fill="#4285F4"
        d="M21.1 12.2c0-.6-.1-1.1-.2-1.6H12v3.9h5.4c-.3 1.4-1.1 2.5-2 3.2l2.9 2.4c1.7-1.6 2.8-4 2.8-7.9z"
      />
    </svg>
  );
}

export function AuthPage({ onAuthenticated }) {
  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [googleConfig, setGoogleConfig] = useState({ googleClientId: '', googleConfigured: false });
  const googleBtnRef = useRef(null);

  // Login form
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPwd, setShowLoginPwd] = useState(false);

  // Register form
  const [name, setName] = useState('');
  const [dob, setDob] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showRegPwd, setShowRegPwd] = useState(false);
  const [isHeliosMember, setIsHeliosMember] = useState(true);

  // Google local dev fallback modal (shown only if GOOGLE_CLIENT_ID is not set in .env)
  const [showGoogleModal, setShowGoogleModal] = useState(false);
  const [devGoogleName, setDevGoogleName] = useState('');
  const [devGoogleEmail, setDevGoogleEmail] = useState('');
  const [devGoogleHelios, setDevGoogleHelios] = useState(true);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [showServerConfig, setShowServerConfig] = useState(() => isNativeApp());
  const [serverUrlInput, setServerUrlInput] = useState(() => getApiBaseUrl());
  const [serverSavedMsg, setServerSavedMsg] = useState('');

  useEffect(() => {
    api
      .getAuthConfig()
      .then((cfg) => setGoogleConfig(cfg))
      .catch((err) => {
        if (isNativeApp()) {
          setShowServerConfig(true);
          setServerSavedMsg(err.message);
        }
      });
  }, []);

  useEffect(() => {
    if (!googleConfig.googleConfigured || !googleConfig.googleClientId) return;

    let cancelled = false;
    const initGsi = () => {
      if (cancelled || !window.google?.accounts?.id || !googleBtnRef.current) return;
      window.google.accounts.id.initialize({
        client_id: googleConfig.googleClientId,
        callback: async (response) => {
          setError('');
          setSubmitting(true);
          try {
            const res = await api.googleSignIn({
              credential: response.credential,
              isHeliosMember,
            });
            onAuthenticated(res.user);
          } catch (err) {
            setError(err.message);
          } finally {
            setSubmitting(false);
          }
        },
      });
      googleBtnRef.current.innerHTML = '';
      window.google.accounts.id.renderButton(googleBtnRef.current, {
        theme: 'outline',
        size: 'large',
        width: 340,
        text: 'continue_with',
        shape: 'pill',
      });
    };

    if (window.google?.accounts?.id) {
      initGsi();
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = initGsi;
    document.head.appendChild(script);

    return () => {
      cancelled = true;
    };
  }, [googleConfig, isHeliosMember, mode, onAuthenticated]);

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await api.login({ email: loginEmail, password: loginPassword });
      onAuthenticated(res.user);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await api.register({
        name,
        dob,
        email,
        password,
        isHeliosMember,
      });
      onAuthenticated(res.user);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDevGoogleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await api.googleSignIn({
        devProfile: {
          name: devGoogleName,
          email: devGoogleEmail,
          isHeliosMember: devGoogleHelios,
        },
      });
      setShowGoogleModal(false);
      onAuthenticated(res.user);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col justify-center bg-gradient-to-br from-slate-950 via-slate-900 to-amber-950 px-4 py-8 sm:px-6">
      <div className="mx-auto grid w-full max-w-5xl overflow-hidden rounded-3xl bg-white shadow-2xl ring-1 ring-white/10 lg:grid-cols-12">
        {/* Brand Showcase Panel */}
        <div className="flex flex-col justify-between bg-gradient-to-br from-slate-900 via-slate-900 to-amber-900/90 p-7 text-white lg:col-span-5 lg:p-9">
          <div>
            <div className="inline-flex items-center gap-2.5 rounded-2xl bg-white/10 px-3 py-1.5 backdrop-blur-xs">
              <div className="flex h-8 w-8 items-center justify-center overflow-hidden rounded-xl border border-white/20 bg-slate-950 p-1">
                <HeliosLogo className="h-full w-full" />
              </div>
              <span className="text-sm font-extrabold tracking-wide">HELIOS STUDIO DB</span>
            </div>

            <h1 className="mt-6 text-2xl font-extrabold leading-tight sm:text-3xl">
              Every Event, Crew Member & Photo Proof in One Place.
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-slate-300">
              Built for HELIOS Videography, Photography, Editing, Documentation & Poster Design
              teams — ready for desktop, iOS, and Android.
            </p>
          </div>

          <div className="mt-8 grid grid-cols-2 gap-3 text-xs">
            <div className="rounded-2xl bg-white/10 p-3 backdrop-blur-xs">
              <Camera className="mb-1.5 h-4 w-4 text-amber-400" />
              <p className="font-semibold">Photo Proofs</p>
              <p className="mt-0.5 text-slate-300">Upload & verify deliverables</p>
            </div>
            <div className="rounded-2xl bg-white/10 p-3 backdrop-blur-xs">
              <Film className="mb-1.5 h-4 w-4 text-amber-400" />
              <p className="font-semibold">Crew Tracking</p>
              <p className="mt-0.5 text-slate-300">Log who attended every shoot</p>
            </div>
          </div>
        </div>

        {/* Auth Form Panel */}
        <div className="p-6 sm:p-8 lg:col-span-7 lg:p-10">
          {/* Switch Tabs */}
          <div className="mb-6 flex rounded-2xl bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError('');
              }}
              className={`flex-1 rounded-xl py-2.5 text-sm font-semibold transition ${
                mode === 'login'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError('');
              }}
              className={`flex-1 rounded-xl py-2.5 text-sm font-semibold transition ${
                mode === 'register'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Register
            </button>
          </div>

          {error && (
            <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
              {error}
            </div>
          )}

          {mode === 'login' ? (
            <form onSubmit={handleLoginSubmit} className="space-y-4">
              <div>
                <h2 className="text-xl font-bold text-slate-900">Welcome back</h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Sign in with your Email ID and password or Google account.
                </p>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Email ID</label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="email"
                    required
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full rounded-xl border border-slate-200 py-3 pl-10 pr-3.5 text-sm outline-none focus:border-amber-400 focus:ring-2 focus:ring-amber-100"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Password</label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type={showLoginPwd ? 'text' : 'password'}
                    required
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full rounded-xl border border-slate-200 py-3 pl-10 pr-10 text-sm outline-none focus:border-amber-400 focus:ring-2 focus:ring-amber-100"
                  />
                  <button
                    type="button"
                    onClick={() => setShowLoginPwd((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    aria-label="Toggle password visibility"
                  >
                    {showLoginPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-xl bg-amber-500 py-3 text-sm font-bold text-slate-950 shadow-xs transition hover:bg-amber-400 disabled:opacity-50"
              >
                {submitting ? 'Signing in...' : 'Sign In'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleRegisterSubmit} className="space-y-3.5">
              <div>
                <h2 className="text-xl font-bold text-slate-900">Create HELIOS Account</h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Register once to save events, crew attendance, and proofs in SQLite.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Name *</label>
                  <div className="relative">
                    <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Your full name"
                      className="w-full rounded-xl border border-slate-200 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-amber-400 focus:ring-2 focus:ring-amber-100"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Date of Birth (DOB) *
                  </label>
                  <div className="relative">
                    <Calendar className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type="date"
                      required
                      value={dob}
                      onChange={(e) => setDob(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-amber-400 focus:ring-2 focus:ring-amber-100"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Mail ID *</label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full rounded-xl border border-slate-200 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-amber-400 focus:ring-2 focus:ring-amber-100"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Password * (min 6 characters)
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type={showRegPwd ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Create a strong password"
                    className="w-full rounded-xl border border-slate-200 py-2.5 pl-9 pr-10 text-sm outline-none focus:border-amber-400 focus:ring-2 focus:ring-amber-100"
                  />
                  <button
                    type="button"
                    onClick={() => setShowRegPwd((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    aria-label="Toggle password visibility"
                  >
                    {showRegPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Are you part of HELIOS? *
                </label>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setIsHeliosMember(true)}
                    className={`flex items-center justify-center gap-2 rounded-xl border py-2.5 text-sm font-semibold transition ${
                      isHeliosMember
                        ? 'border-amber-500 bg-amber-50 text-amber-900 ring-2 ring-amber-200'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <CheckCircle2
                      className={`h-4 w-4 ${isHeliosMember ? 'text-amber-600' : 'text-slate-300'}`}
                    />
                    Yes, HELIOS Member
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsHeliosMember(false)}
                    className={`flex items-center justify-center gap-2 rounded-xl border py-2.5 text-sm font-semibold transition ${
                      !isHeliosMember
                        ? 'border-slate-900 bg-slate-900 text-white ring-2 ring-slate-200'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    No (Guest / Client)
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-xl bg-amber-500 py-3 text-sm font-bold text-slate-950 shadow-xs transition hover:bg-amber-400 disabled:opacity-50"
              >
                {submitting ? 'Creating Account...' : 'Create Account'}
              </button>
            </form>
          )}

          {/* Divider + Direct Google Sign-In */}
          <div className="my-5 flex items-center gap-3">
            <div className="h-px flex-1 bg-slate-200" />
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              or continue with
            </span>
            <div className="h-px flex-1 bg-slate-200" />
          </div>

          {googleConfig.googleConfigured ? (
            <div className="flex justify-center">
              <div ref={googleBtnRef} />
            </div>
          ) : (
            <button
              type="button"
              onClick={() => {
                setError('');
                setShowGoogleModal(true);
              }}
              className="flex w-full items-center justify-center gap-2.5 rounded-xl border border-slate-200 bg-white py-3 text-sm font-semibold text-slate-700 shadow-xs transition hover:bg-slate-50"
            >
              <GoogleLogo />
              Continue with Google
            </button>
          )}

          {/* Mobile / Native App Server URL Configuration */}
          <div className="mt-5 border-t border-slate-100 pt-3">
            <button
              type="button"
              onClick={() => {
                setShowServerConfig((v) => !v);
                setServerSavedMsg('');
              }}
              className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-400 hover:text-slate-700"
            >
              <Server className="h-3.5 w-3.5" />
              {isNativeApp()
                ? `Server: ${getApiBaseUrl() || 'Not set'}`
                : 'Mobile App Server Settings'}
            </button>

            {showServerConfig && (
              <div className="mt-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs">
                <label className="mb-1 block font-semibold text-slate-700">
                  Backend Server URL (for iOS / Android app)
                </label>
                <div className="flex gap-2">
                  <input
                    type="url"
                    value={serverUrlInput}
                    onChange={(e) => setServerUrlInput(e.target.value)}
                    placeholder="http://192.168.1.10:3001 or https://..."
                    className="flex-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-amber-400"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setApiBaseUrl(serverUrlInput);
                      setServerSavedMsg('Saved! Re-checking server...');
                      api
                        .getAuthConfig()
                        .then((cfg) => {
                          setGoogleConfig(cfg);
                          setServerSavedMsg('Connected to HELIOS server.');
                        })
                        .catch(() => {
                          setServerSavedMsg('Saved URL, but could not reach server.');
                        });
                    }}
                    className="rounded-lg bg-slate-900 px-3 py-1.5 font-semibold text-white hover:bg-slate-800"
                  >
                    Save
                  </button>
                </div>
                {serverSavedMsg && (
                  <p className="mt-1.5 text-[11px] text-amber-700">{serverSavedMsg}</p>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Local Google Sign-In Setup / Dev Preview Modal */}
      {showGoogleModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
          onClick={() => setShowGoogleModal(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-2">
                <GoogleLogo />
                <h3 className="text-base font-bold text-slate-900">Google Sign-In</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowGoogleModal(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
              <p className="font-semibold flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5 text-amber-600" />
                Localhost Google OAuth Setup
              </p>
              <p className="mt-1 leading-relaxed">
                To enable live Google Sign-In popup on web, iOS, and Android, add{' '}
                <code className="rounded bg-white px-1 py-0.5 font-mono text-[11px]">
                  GOOGLE_CLIENT_ID=your_client_id
                </code>{' '}
                to <code className="rounded bg-white px-1 py-0.5 font-mono text-[11px]">.env</code>{' '}
                and restart the server. Until then, you can test the Google user flow below in Local
                Dev Preview mode:
              </p>
            </div>

            <form onSubmit={handleDevGoogleSubmit} className="mt-4 space-y-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Google Email *
                </label>
                <input
                  type="email"
                  required
                  value={devGoogleEmail}
                  onChange={(e) => setDevGoogleEmail(e.target.value)}
                  placeholder="yourname@gmail.com"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-amber-400"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Display Name *
                </label>
                <input
                  type="text"
                  required
                  value={devGoogleName}
                  onChange={(e) => setDevGoogleName(e.target.value)}
                  placeholder="Your Name"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-amber-400"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Part of HELIOS?
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setDevGoogleHelios(true)}
                    className={`rounded-xl border py-2 text-xs font-semibold ${
                      devGoogleHelios
                        ? 'border-amber-500 bg-amber-50 text-amber-900'
                        : 'border-slate-200 text-slate-600'
                    }`}
                  >
                    Yes
                  </button>
                  <button
                    type="button"
                    onClick={() => setDevGoogleHelios(false)}
                    className={`rounded-xl border py-2 text-xs font-semibold ${
                      !devGoogleHelios
                        ? 'border-slate-900 bg-slate-900 text-white'
                        : 'border-slate-200 text-slate-600'
                    }`}
                  >
                    No
                  </button>
                </div>
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-xl bg-slate-900 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
              >
                {submitting ? 'Signing in...' : 'Continue in Local Dev Preview'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
