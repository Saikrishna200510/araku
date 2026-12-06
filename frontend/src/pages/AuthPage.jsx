import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { KeyRound, Lock, Mail, ShieldCheck, UserCheck, UserPlus } from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import GlassCard from '../components/common/GlassCard';
import Modal from '../components/common/Modal';

export default function AuthPage() {
  const { loginWithEmail, loginWithGoogle, register } = useAuth();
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

  const [googleModal, setGoogleModal] = useState(false);
  const [googleEmail, setGoogleEmail] = useState('');
  const [googleName, setGoogleName] = useState('');
  const [googleInvite, setGoogleInvite] = useState('');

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

  const handleGoogleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (config?.useCognito && config?.cognitoDomain && config?.cognitoClientId) {
        const redirectUri = encodeURIComponent(window.location.origin);
        window.location.href = `https://${config.cognitoDomain}/oauth2/authorize?identity_provider=Google&redirect_uri=${redirectUri}&response_type=TOKEN&client_id=${config.cognitoClientId}&scope=email%20openid%20profile`;
        return;
      }
      await loginWithGoogle({
        email: googleEmail,
        name: googleName,
        inviteCode: googleInvite,
      });
      setGoogleModal(false);
      navigate('/');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const isFirstSetup = config && !config.hasUsers;

  return (
    <div className="max-w-lg mx-auto px-4 sm:px-6 py-12">
      <div className="text-center mb-8">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 text-xs font-bold uppercase tracking-wider">
          <Lock className="w-3.5 h-3.5" /> Private Gang Access • AWS Cognito Ready
        </span>
        <h1 className="text-3xl sm:text-4xl font-black font-display mt-3">
          {isFirstSetup ? 'Create Trip Organizer Account' : 'Sign In to Araku Adventure 2026'}
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-300 mt-2">
          {isFirstSetup
            ? 'No accounts exist yet. The first registered account automatically becomes Super Admin.'
            : 'Sign in with your email or Google account, or join using your group invite code.'}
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
            Sign In
          </button>
          <button
            type="button"
            onClick={() => setMode('register')}
            className={`flex-1 py-2 rounded-lg text-sm font-bold transition ${
              mode === 'register' ? 'bg-emerald-700 text-white shadow' : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            Join Private Group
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
                    <label className="block text-xs font-bold mb-1">Private Invite Code</label>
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
            <label className="block text-xs font-bold mb-1">Email Address</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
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
              ? 'Sign In to Gang'
              : isFirstSetup
              ? 'Create Super Admin Account'
              : 'Create Gang Account'}
          </button>
        </form>

        <div className="relative py-1">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-slate-200 dark:border-slate-700" />
          </div>
          <div className="relative flex justify-center text-xs">
            <span className="px-2 bg-white dark:bg-slate-900 text-slate-500">OR</span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setGoogleModal(true)}
          className="w-full py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 font-semibold text-sm flex items-center justify-center gap-2.5 transition"
        >
          <svg className="w-4 h-4" viewBox="0 0 24 24">
            <path fill="#EA4335" d="M12 10.2v3.9h5.4c-.2 1.2-1.4 3.6-5.4 3.6-3.2 0-5.9-2.7-5.9-6s2.7-6 5.9-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.7 3.1 14.6 2.2 12 2.2 6.6 2.2 2.2 6.6 2.2 12s4.4 9.8 9.8 9.8c5.7 0 9.4-4 9.4-9.6 0-.6-.1-1.1-.2-1.6H12z" />
          </svg>
          Continue with Google (Cognito OAuth)
        </button>
      </GlassCard>

      <Modal open={googleModal} onClose={() => setGoogleModal(false)} title="Google Account Sign-In">
        <form onSubmit={handleGoogleSubmit} className="space-y-4">
          <p className="text-xs text-slate-600 dark:text-slate-300">
            When AWS Cognito Hosted UI is configured, this redirects to Google OAuth. Otherwise enter your Google account details to authenticate.
          </p>
          <div>
            <label className="block text-xs font-bold mb-1">Google Display Name</label>
            <input
              required
              value={googleName}
              onChange={(e) => setGoogleName(e.target.value)}
              placeholder="Your name"
              className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">Google Email</label>
            <input
              type="email"
              required
              value={googleEmail}
              onChange={(e) => setGoogleEmail(e.target.value)}
              placeholder="you@gmail.com"
              className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
            />
          </div>
          {!isFirstSetup && (
            <div>
              <label className="block text-xs font-bold mb-1">Private Group Invite Code</label>
              <input
                required
                value={googleInvite}
                onChange={(e) => setGoogleInvite(e.target.value)}
                placeholder="Ask trip admin"
                className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-mono uppercase"
              />
            </div>
          )}
          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 rounded-xl warm-cta text-white font-bold"
          >
            {submitting ? 'Signing in...' : 'Authorize Google Access'}
          </button>
        </form>
      </Modal>
    </div>
  );
}
