import { useEffect, useState } from 'react';
import { X, Eye, EyeOff, ShieldCheck, Loader2, KeyRound } from 'lucide-react';
import { resetUserPassword, signInUser } from '../lib/firebase';

export default function ModeratorModal({ isOpen, onClose, onSuccess }) {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setInfo('');
    if (!identifier.trim() || !password.trim()) {
      setError('Please enter your Roll No. / Email and Password.');
      return;
    }

    setError('');
    setLoading(true);
    try {
      const user = await signInUser(identifier, password);
      onSuccess(user);
      setIdentifier('');
      setPassword('');
      onClose();
    } catch (err) {
      setError(err.message || 'Invalid credentials. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    setError('');
    setInfo('');
    if (!identifier.trim()) {
      setError('Enter your Roll No. or Email first, then click Forgot password.');
      return;
    }
    setResetting(true);
    try {
      const sentTo = await resetUserPassword(identifier);
      setInfo(`Password reset link sent to ${sentTo}. Check your inbox or spam folder.`);
    } catch (err) {
      setError(err.message || 'Could not send reset email.');
    } finally {
      setResetting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="CampusConnect Sign In"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between bg-[#14205a] px-6 py-4 text-white">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="h-5 w-5 text-[#f0c040]" />
            <div>
              <h3 className="font-display text-base font-bold">CampusConnect Sign In</h3>
              <p className="text-xs text-slate-300">
                Admin, Teacher, or Approved Contributor Login
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1 text-slate-300 transition hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-6">
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600">
              University Roll No. / Staff ID / Email
            </label>
            <input
              type="text"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="e.g. 13141516, 2025306001, or email"
              autoComplete="username"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-[#1b2a6b] focus:ring-2 focus:ring-[#1b2a6b]/15"
            />
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600">
                Password
              </label>
              <button
                type="button"
                onClick={handleForgotPassword}
                disabled={resetting}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#1b2a6b] hover:underline disabled:opacity-50"
              >
                <KeyRound className="h-3 w-3" />
                {resetting ? 'Sending...' : 'Forgot password?'}
              </button>
            </div>
            <div className="relative">
              <input
                type={showPass ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your CampusConnect password"
                autoComplete="current-password"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 pr-10 text-sm text-slate-900 outline-none transition focus:border-[#1b2a6b] focus:ring-2 focus:ring-[#1b2a6b]/15"
              />
              <button
                type="button"
                onClick={() => setShowPass((v) => !v)}
                aria-label={showPass ? 'Hide password' : 'Show password'}
                className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:text-slate-700"
              >
                {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
              {error}
            </div>
          )}

          {info && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-800">
              {info}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#1b2a6b] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#14205a] disabled:opacity-60"
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>{loading ? 'Signing in...' : 'Sign In'}</span>
          </button>

          <p className="text-center text-[11px] leading-relaxed text-slate-500">
            Uses your existing CampusConnect Firebase Auth credentials. Students can browse PYQs &amp; Syllabus without signing in.
          </p>
        </form>
      </div>
    </div>
  );
}
