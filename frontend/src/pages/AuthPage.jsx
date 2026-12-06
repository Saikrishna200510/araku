import React, { useEffect, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { KeyRound, Lock, Mail, ShieldCheck, UserCheck, UserPlus } from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import GlassCard from '../components/common/GlassCard';

export default function AuthPage() {
  const { isAuthenticated, loginWithEmail, register } = useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState('login');
  const [config, setConfig] = useState(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [nickname, setNickname] = useState('');
  const [inviteCode, setInviteCode] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    api
      .get('/api/auth/config')
      .then((cfg) => {
        setConfig(cfg);
        if (cfg && !cfg.hasUsers) {
          setMode('register');
        }
      })
      .catch(console.error);
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (mode === 'login') {
        await loginWithEmail(email, password);
      } else {
        await register({ name, nickname, email, password, inviteCode });
      }
      navigate('/');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const isFirstSetup = config && !config.hasUsers;

  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  return (
    <div className="max-w-lg mx-auto px-4 sm:px-6 py-12">
      <div className="text-center mb-8">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 text-xs font-bold uppercase tracking-wider">
          <Lock className="w-3.5 h-3.5" /> Trip Members Only • Private Access
        </span>
        <h1 className="text-3xl sm:text-4xl font-black font-display mt-3">
          {isFirstSetup ? 'Create Trip Organizer Account' : 'Join Gang to Enter'}
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-300 mt-2">
          {isFirstSetup
            ? 'No trip members exist yet. The first registered account becomes Super Admin.'
            : 'Sign in or join with your trip invite code before entering the Araku Adventure 2026 homepage.'}
        </p>
      </div>

      <GlassCard className="space-y-5" hover={false}>
        {isFirstSetup && (
          <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 text-xs font-semibold flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 shrink-0" />
            Initial setup: First account registered gets Super Admin permissions.
          </div>
        )}

        <div className="flex rounded-xl bg-slate-100 dark:bg-slate-800 p-1">
          <button
            type="button"
            onClick={() => setMode('login')}
            className={`flex-1 py-2 rounded-lg text-sm font-bold transition ${
              mode === 'login' ? 'bg-emerald-700 text-white shadow' : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            Member Sign In
          </button>
          <button
            type="button"
            onClick={() => setMode('register')}
            className={`flex-1 py-2 rounded-lg text-sm font-bold transition ${
              mode === 'register' ? 'bg-emerald-700 text-white shadow' : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            Join with Invite
          </button>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs font-semibold">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'register' && (
            <>
              <div>
                <label className="block text-xs font-bold mb-1">Full Name</label>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your full name"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
                />
              </div>
              <div className={isFirstSetup ? '' : 'grid grid-cols-2 gap-3'}>
                <div>
                  <label className="block text-xs font-bold mb-1">Gang Nickname</label>
                  <input
                    value={nickname}
                    onChange={(e) => setNickname(e.target.value)}
                    placeholder="Optional nickname"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
                  />
                </div>
                {!isFirstSetup && (
                  <div>
                    <label className="block text-xs font-bold mb-1">Trip Invite Code</label>
                    <input
                      required
                      value={inviteCode}
                      onChange={(e) => setInviteCode(e.target.value)}
                      placeholder="Ask trip admin"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm uppercase font-mono"
                    />
                  </div>
                )}
              </div>
            </>
          )}

          <div>
            <label className="block text-xs font-bold mb-1">Member Email Address</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="member@example.com"
                className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold mb-1">Password</label>
            <div className="relative">
              <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
              />
            </div>
          </div>

          <button
            disabled={submitting}
            className="w-full py-3 rounded-xl warm-cta text-white font-bold shadow-lg hover:opacity-95 transition flex items-center justify-center gap-2 disabled:opacity-60"
          >
            {mode === 'login' ? <UserCheck className="w-4 h-4" /> : <UserPlus className="w-4 h-4" />}
            {submitting
              ? 'Authenticating...'
              : mode === 'login'
              ? 'Sign In as Trip Member'
              : isFirstSetup
              ? 'Create Super Admin Account'
              : 'Activate Member Account'}
          </button>
        </form>
      </GlassCard>
    </div>
  );
}
