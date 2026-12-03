import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { Lock, Eye, EyeOff, Loader2, KeyRound, AlertCircle, X } from 'lucide-react';

export default function UpdatePasswordModal({ isOpen, onClose, onRequestNewLink, onSuccess }) {
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [sessionMissing, setSessionMissing] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    setError('');
    setSessionMissing(false);

    async function verifyRecoverySession() {
      try {
        const { data, error: sessionErr } = await supabase.auth.getSession();
        if (!active) return;
        if (sessionErr || !data?.session) {
          setSessionMissing(true);
          setError('Your password recovery session has expired or is invalid. Please request a new password reset link.');
        }
      } catch {
        // Keep form usable; submit will re-verify
      }
    }

    verifyRecoverySession();
    return () => {
      active = false;
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    // Password validation requirements
    if (!password || !confirmPassword) {
      setError('Please fill in both password fields.');
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match. Please re-enter your new password.');
      return;
    }

    setLoading(true);
    try {
      // Verify active session before calling updateUser (Task 3 & 6)
      const { data: sessionData, error: sessionErr } = await supabase.auth.getSession();
      if (sessionErr || !sessionData?.session) {
        throw new Error('Auth session missing: Your password recovery link has expired or is invalid.');
      }

      if (import.meta.env.DEV) {
        console.log('[TrackrJob Auth] Updating password for authenticated recovery user...');
      }

      // Password update via Supabase (Task 4)
      const { data, error: updateError } = await supabase.auth.updateUser({
        password: password,
      });

      if (updateError) throw updateError;

      if (import.meta.env.DEV) {
        console.log('[TrackrJob Auth] Password updated successfully for:', data?.user?.email);
      }

      if (onSuccess) {
        await onSuccess();
      }
    } catch (err) {
      console.error('[TrackrJob Auth] Password update error:', err);
      const msg = err.message || '';
      
      // Categorize errors (Task 6)
      if (msg.toLowerCase().includes('failed to fetch') || msg.toLowerCase().includes('network')) {
        setError('Network error: Unable to connect to Supabase servers. Please check your internet connection.');
      } else if (msg.includes('Auth session missing') || msg.includes('JWT expired') || msg.toLowerCase().includes('expired')) {
        setError('Your password recovery session has expired or is invalid. Please request a new password reset link.');
      } else if (msg.toLowerCase().includes('same_password') || msg.toLowerCase().includes('different')) {
        setError('New password should be different from your old password.');
      } else {
        setError(msg || 'Failed to update password. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div 
        className="w-full max-w-md rounded-2xl bg-white border border-[#E9EDF3] shadow-modal overflow-hidden animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E9EDF3] bg-[#F7F8FA]">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-blue-50 border border-blue-200 flex items-center justify-center text-[#3867E8]">
              <KeyRound className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-[#202938] tracking-tight">Set New Password</h2>
              <p className="text-xs text-[#8490A3]">Create a secure new password for your account</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-[#8490A3] hover:text-[#202938] hover:bg-slate-100 transition-colors cursor-pointer"
            aria-label="Close dialog"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-start gap-2.5 animate-in fade-in duration-150">
              <AlertCircle className="w-4 h-4 text-rose-600 mt-0.5 shrink-0" />
              <span className="leading-relaxed">{error}</span>
            </div>
          )}

          {/* New Password */}
          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#202938] mb-1.5">
              New Password
            </label>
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
            <p className="text-[11px] text-[#8490A3] mt-1">Must be at least 6 characters</p>
          </div>

          {/* Confirm Password */}
          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#202938] mb-1.5">
              Confirm New Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-[#8490A3] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type={showConfirmPassword ? 'text' : 'password'}
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-10 pr-10 py-2.5 rounded-xl bg-white border border-[#E9EDF3] text-[#202938] placeholder-[#94A3B8] focus:ring-2 focus:ring-[#3867E8]/15 focus:border-[#3867E8] outline-none text-xs transition-all shadow-subtle"
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8490A3] hover:text-[#202938] p-1 cursor-pointer"
                aria-label={showConfirmPassword ? "Hide password" : "Show password"}
              >
                {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[#E9EDF3]">
            {sessionMissing && onRequestNewLink && (
              <button
                type="button"
                onClick={onRequestNewLink}
                className="mr-auto text-xs font-medium text-[#3867E8] hover:text-[#2954D1] transition-colors cursor-pointer"
              >
                Request New Link
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-[#8490A3] hover:text-[#202938] hover:bg-[#F7F8FA] rounded-xl transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading || sessionMissing}
              className="px-4 py-2 rounded-xl bg-[#3867E8] hover:bg-[#2954D1] text-white font-medium text-xs shadow-sm flex items-center gap-1.5 transition-all disabled:opacity-50 cursor-pointer"
            >
              {loading ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Saving...</span>
                </>
              ) : (
                <span>Update Password</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
