import React, { useState, useEffect } from 'react';
import { supabase, getAuthRedirectUrl, supabaseConfigError } from '../lib/supabase';
import { 
  Briefcase, 
  Lock, 
  Mail, 
  Eye, 
  EyeOff, 
  Loader2, 
  ArrowRight, 
  ArrowLeft,
  CheckCircle2, 
  AlertCircle,
  KeyRound,
  ShieldCheck
} from 'lucide-react';

export default function Auth({ 
  onAuthSuccess, 
  initialMode = 'signin', 
  initialError = '', 
  initialSuccess = '' 
}) {
  const [mode, setMode] = useState(initialMode); // 'signin' | 'signup' | 'reset'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState(initialError);
  const [successMessage, setSuccessMessage] = useState(initialSuccess);

  // Sync external errors/successes if props change
  useEffect(() => {
    if (initialError) {
      setErrorMessage(initialError);
    }
  }, [initialError]);

  useEffect(() => {
    if (initialSuccess) {
      setSuccessMessage(initialSuccess);
    }
  }, [initialSuccess]);

  useEffect(() => {
    if (initialMode) {
      setMode(initialMode);
    }
  }, [initialMode]);

  const switchMode = (newMode) => {
    setMode(newMode);
    setErrorMessage('');
    setSuccessMessage('');
  };

  const formatAuthError = (err, context = 'auth') => {
    const rawMsg = typeof err?.message === 'string' ? err.message : '';
    const msg = rawMsg.toLowerCase();
    const code = (err?.code || '').toLowerCase();
    const status = err?.status;
    const name = err?.name || '';

    // 1. Supabase API / configuration errors
    if (
      status === 401 ||
      msg.includes('invalid api key') ||
      msg.includes('no api key') ||
      msg.includes('project not found')
    ) {
      return 'Supabase configuration error: Invalid project URL or API key. Please verify VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.';
    }

    // 2. Network / Supabase server connection errors (never misreport as bad password)
    if (
      name === 'AuthRetryableFetchError' ||
      status === 0 ||
      (typeof status === 'number' && status >= 500) ||
      msg.includes('failed to fetch') ||
      msg.includes('network') ||
      msg.includes('load failed') ||
      msg.includes('timeout') ||
      rawMsg === '{}'
    ) {
      return 'Connection error: Unable to reach the Supabase authentication server. Please check your internet connection or Supabase project status.';
    }

    // 3. Rate limiting
    if (
      status === 429 ||
      code === 'over_email_send_rate_limit' ||
      code === 'over_request_rate_limit' ||
      msg.includes('rate limit') ||
      msg.includes('security purposes')
    ) {
      return context === 'reset'
        ? 'For security purposes, you can only request a password reset once every 60 seconds. Please wait before trying again.'
        : 'Too many authentication attempts. Please wait a moment before trying again.';
    }

    // 4. Unconfirmed email
    if (code === 'email_not_confirmed' || msg.includes('email not confirmed')) {
      return 'Your email address is not confirmed yet. Please check your inbox for the verification link before signing in.';
    }

    // 5. Explicit invalid credentials from Supabase
    if (code === 'invalid_credentials' || msg.includes('invalid login credentials')) {
      return 'Invalid email or password. Please verify your credentials and try again.';
    }

    return rawMsg || (context === 'reset'
      ? 'Failed to send password reset email. Please verify your email address.'
      : 'An error occurred during authentication.');
  };

  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');

    if (supabaseConfigError) {
      setErrorMessage(supabaseConfigError);
      return;
    }

    if (!email) {
      setErrorMessage('Please enter your email address.');
      return;
    }

    if (mode === 'reset') {
      setLoading(true);
      try {
        const redirectUrl = getAuthRedirectUrl();

        if (import.meta.env.DEV) {
          console.log('[TrackrJob Auth] Requesting password reset email for:', email.trim(), 'with redirect:', redirectUrl);
        }

        const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
          redirectTo: redirectUrl,
        });

        if (error) throw error;

        setSuccessMessage('Password reset link sent! Check your inbox (and spam folder) for the email.');
      } catch (err) {
        console.error('[TrackrJob Auth] resetPasswordForEmail error:', err);
        setErrorMessage(formatAuthError(err, 'reset'));
      } finally {
        setLoading(false);
      }
      return;
    }

    if (!password) {
      setErrorMessage('Please enter your password.');
      return;
    }

    if (password.length < 6) {
      setErrorMessage('Password must be at least 6 characters long.');
      return;
    }

    setLoading(true);

    try {
      if (mode === 'signup') {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            emailRedirectTo: getAuthRedirectUrl(),
          },
        });

        if (error) throw error;

        if (data?.user && !data?.session) {
          setSuccessMessage('Account created! Please check your email for the confirmation link.');
        } else {
          setSuccessMessage('Account created successfully! Logging you in...');
          if (onAuthSuccess) onAuthSuccess(data.session);
        }
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });

        if (error) throw error;

        if (onAuthSuccess) onAuthSuccess(data.session);
      }
    } catch (err) {
      console.error('[TrackrJob Auth] Authentication error:', {
        name: err?.name,
        status: err?.status,
        code: err?.code,
        message: err?.message,
      });
      setErrorMessage(formatAuthError(err, mode));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center p-4 bg-[#F7F8FA] relative">
      {/* Subtle background decorative shapes */}
      <div className="absolute top-0 inset-x-0 h-80 bg-gradient-to-b from-[#EEF3FF]/70 to-transparent pointer-events-none" />

      {/* Auth Card */}
      <div className="w-full max-w-[420px] relative z-10">
        {/* Header Branding */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-[#3867E8] text-white shadow-md shadow-[#3867E8]/20 mb-4 transition-transform hover:scale-105">
            {mode === 'reset' ? (
              <KeyRound className="w-6 h-6 text-white" />
            ) : (
              <Briefcase className="w-6 h-6 text-white" />
            )}
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-[#202938] flex items-center justify-center gap-1.5">
            Trackr<span className="text-[#3867E8]">Job</span>
          </h1>
          <p className="text-[#8490A3] text-xs mt-1.5 font-normal">
            {mode === 'reset'
              ? 'Reset your password to regain access to your pipeline'
              : 'Clean, modern job application pipeline for ambitious professionals'}
          </p>
        </div>

        <div className="p-8 rounded-2xl bg-white border border-[#E9EDF3] shadow-card-hover">
          {/* Segmented Switcher Tabs (Only in signin or signup mode) */}
          {mode !== 'reset' ? (
            <div className="flex bg-[#F7F8FA] p-1 rounded-xl border border-[#E9EDF3] mb-6">
              <button
                type="button"
                onClick={() => switchMode('signin')}
                className={`flex-1 py-1.5 text-xs font-semibold rounded-lg transition-all duration-150 cursor-pointer ${
                  mode === 'signin'
                    ? 'bg-white text-[#202938] shadow-sm'
                    : 'text-[#8490A3] hover:text-[#202938]'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => switchMode('signup')}
                className={`flex-1 py-1.5 text-xs font-semibold rounded-lg transition-all duration-150 cursor-pointer ${
                  mode === 'signup'
                    ? 'bg-white text-[#202938] shadow-sm'
                    : 'text-[#8490A3] hover:text-[#202938]'
                }`}
              >
                Sign Up
              </button>
            </div>
          ) : (
            <div className="mb-6">
              <h2 className="text-sm font-semibold text-[#202938] tracking-tight">Reset your password</h2>
              <p className="text-xs text-[#8490A3] mt-0.5">
                Enter your registered email address to receive a recovery link.
              </p>
            </div>
          )}

          {/* Feedback messages */}
          {errorMessage && (
            <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-start gap-2.5 animate-in fade-in duration-150">
              <AlertCircle className="w-4 h-4 text-rose-600 mt-0.5 shrink-0" />
              <span className="leading-relaxed">{errorMessage}</span>
            </div>
          )}

          {successMessage && (
            <div className="mb-4 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-start gap-2.5 animate-in fade-in duration-150">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
              <span className="leading-relaxed">{successMessage}</span>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleAuthSubmit} className="space-y-4">
            {/* Email Field */}
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#202938] mb-1.5">
                Work Email
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#8490A3] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@company.com"
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-white border border-[#E9EDF3] text-[#202938] placeholder-[#94A3B8] focus:ring-2 focus:ring-[#3867E8]/15 focus:border-[#3867E8] outline-none text-xs transition-all shadow-subtle"
                />
              </div>
            </div>

            {/* Password Field (Only for Sign In & Sign Up) */}
            {mode !== 'reset' && (
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#202938]">
                    Password
                  </label>
                  {mode === 'signin' && (
                    <button
                      type="button"
                      onClick={() => switchMode('reset')}
                      className="text-xs text-[#3867E8] hover:text-[#2954D1] font-medium transition-colors cursor-pointer"
                    >
                      Forgot password?
                    </button>
                  )}
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#8490A3] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-10 pr-10 py-2.5 rounded-xl bg-white border border-[#E9EDF3] text-[#202938] placeholder-[#94A3B8] focus:ring-2 focus:ring-[#3867E8]/15 focus:border-[#3867E8] outline-none text-xs transition-all shadow-subtle"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8490A3] hover:text-[#202938] p-1 cursor-pointer"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {mode === 'signup' && (
                  <p className="text-[11px] text-[#8490A3] mt-1.5">
                    Must be at least 6 characters
                  </p>
                )}
              </div>
            )}

            {/* Submit Action Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full mt-2 py-2.5 px-4 rounded-xl bg-[#3867E8] hover:bg-[#2954D1] text-white font-medium text-xs shadow-sm flex items-center justify-center gap-2 transition-all disabled:opacity-60 cursor-pointer"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-white" />
                  <span>Processing...</span>
                </>
              ) : mode === 'reset' ? (
                <>
                  <span>Send Recovery Link</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              ) : mode === 'signup' ? (
                <>
                  <span>Create Account</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              ) : (
                <>
                  <span>Sign In</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {/* Back to Sign In Link for Reset Mode */}
          {mode === 'reset' && (
            <div className="mt-5 text-center">
              <button
                type="button"
                onClick={() => switchMode('signin')}
                className="inline-flex items-center gap-1.5 text-xs text-[#8490A3] hover:text-[#202938] transition-colors cursor-pointer font-medium"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back to Sign In</span>
              </button>
            </div>
          )}

          {/* Footer note */}
          <div className="mt-6 pt-4 border-t border-[#E9EDF3] flex items-center justify-between text-[11px] text-[#8490A3]">
            <span className="flex items-center gap-1.5 font-medium">
              <ShieldCheck className="w-3.5 h-3.5 text-[#3867E8]" />
              Secured with Supabase
            </span>
            <span>TrackrJob SaaS</span>
          </div>
        </div>
      </div>
    </div>
  );
}
